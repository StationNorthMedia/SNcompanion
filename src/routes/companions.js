const fs = require('fs');
const path = require('path');

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(data));
}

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

function handleCompanionsRoutes(req, res, publicDir) {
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

  return false;
}

module.exports = { handleCompanionsRoutes, loadCompanions };
