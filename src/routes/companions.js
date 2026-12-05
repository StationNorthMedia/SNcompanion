const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { sendJson, readJsonBody } = require('../plugins/http_client');

function loadCompanions(publicDir) {
  const root = path.join(publicDir, 'companions');
  const companions = {};
  if (!fs.existsSync(root)) return companions;

  const dirs = fs.readdirSync(root, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort();

  for (const id of dirs) {
    const cDir = path.join(root, id);
    const compFile = path.join(cDir, 'companion.json');
    if (!fs.existsSync(compFile)) continue;
    try {
      const meta = JSON.parse(fs.readFileSync(compFile, 'utf8'));
      const rolesFile = path.join(cDir, 'roles.json');
      const personaFile = path.join(cDir, 'persona.md');
      const rolesData = fs.existsSync(rolesFile)
        ? JSON.parse(fs.readFileSync(rolesFile, 'utf8'))
        : { scenes: {}, scenarioChats: {} };
      const personaPrompt = fs.existsSync(personaFile)
        ? fs.readFileSync(personaFile, 'utf8')
        : '';

      companions[id] = {
        ...meta,
        personaPrompt,
        scenes: rolesData.scenes || {},
        scenarioChats: rolesData.scenarioChats || {}
      };
    } catch (err) {
      console.error(`[companions] Failed to load ${id}:`, err.message);
    }
  }
  return companions;
}

async function handleCompanionsRoutes(req, res, publicDir) {
  if (req.url === '/api/companions' && req.method === 'GET') {
    const companions = loadCompanions(publicDir);
    sendJson(res, 200, companions);
    return true;
  }

  if (req.url === '/api/roles' && req.method === 'GET') {
    const rolesFile = path.join(publicDir, 'roles', 'roles.json');
    if (!fs.existsSync(rolesFile)) {
      sendJson(res, 200, {});
      return true;
    }
    try {
      const roles = JSON.parse(fs.readFileSync(rolesFile, 'utf8'));
      sendJson(res, 200, roles);
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return true;
  }

  // Legacy-Kompatibilität: liefert Rollenliste aus public/roles/roles.json
  if (req.url === '/api/personas' && req.method === 'GET') {
    const rolesFile = path.join(publicDir, 'roles', 'roles.json');
    if (!fs.existsSync(rolesFile)) {
      sendJson(res, 200, []);
      return true;
    }
    try {
      const roles = JSON.parse(fs.readFileSync(rolesFile, 'utf8'));
      sendJson(res, 200, Object.values(roles));
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return true;
  }

  // ZIP-Import: POST /api/companions/import
  if (req.url === '/api/companions/import' && req.method === 'POST') {
    const MAX_ZIP_B64 = 68 * 1024 * 1024;
    const parsed = await readJsonBody(req, res, MAX_ZIP_B64);
    if (!parsed.ok) return true;

    try {
      const payload = parsed.data || {};
      const rawB64 = String(payload.dataBase64 || '').replace(/^data:.*?;base64,/, '');
      const buf = Buffer.from(rawB64, 'base64');
      if (!buf.length || buf.length > 50 * 1024 * 1024) {
        sendJson(res, 400, { error: 'Leere oder zu große ZIP-Datei (max. 50 MB)' });
        return true;
      }

      const tmpDir = path.join(publicDir, '..', 'storage', 'uploads_temp');
      fs.mkdirSync(tmpDir, { recursive: true });
      const zipFile = path.join(tmpDir, `import_${crypto.randomBytes(4).toString('hex')}.zip`);
      fs.writeFileSync(zipFile, buf);

      const pyScript = path.join(publicDir, '..', 'tools', 'import_companion_zip.py');
      const companionsRoot = path.join(publicDir, 'companions');
      execFile('python3', [pyScript, zipFile, companionsRoot], { timeout: 15000 }, (err, stdout, stderr) => {
        try { fs.unlinkSync(zipFile); } catch (e) {}
        if (err) {
          sendJson(res, 400, { error: (stderr || err.message || 'ZIP-Import fehlgeschlagen').trim() });
          return;
        }
        try {
          const info = JSON.parse(stdout.trim());
          sendJson(res, 200, { status: 'ok', ...info });
        } catch (e) {
          sendJson(res, 200, { status: 'ok' });
        }
      });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return true;
  }

  return false;
}

module.exports = { handleCompanionsRoutes, loadCompanions };
