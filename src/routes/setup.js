const fs = require('fs');
const path = require('path');
const { addFact } = require('./memory');
const { sendJson, readJsonBody } = require('../plugins/http_client');

async function handleSetupRoutes(req, res, { storageDir, dataDir, serverConfig, sessionKeys }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/setup/status' && req.method === 'GET') {
    const hasKey = Boolean(sessionKeys.resolveApiKey(req, serverConfig));
    const sid = sessionKeys.getSessionId(req);
    const sessionProfile = sid ? (sessionKeys.sessions[sid]?.profile || null) : null;
    sendJson(res, 200, {
      firstRun: !sessionKeys.isOnboarded(req),
      configured: hasKey,
      profile: sessionProfile
    });
    return true;
  }

  if (urlObj.pathname === '/api/setup/demo_seeds' && req.method === 'GET') {
    const lang = (urlObj.searchParams.get('lang') || 'de').replace(/[^a-z]/gi, '');
    let seedFile = path.join(dataDir, 'demo_seeds', `${lang}.json`);
    if (!fs.existsSync(seedFile)) seedFile = path.join(dataDir, 'demo_seeds', 'de.json');
    let seeds = [];
    try {
      if (fs.existsSync(seedFile)) seeds = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    } catch (e) {}
    sendJson(res, 200, { lang, seeds });
    return true;
  }

  if (urlObj.pathname === '/api/setup/complete' && req.method === 'POST') {
    const parsed = await readJsonBody(req, res, 64 * 1024);
    if (!parsed.ok) return true;

    try {
      const payload = parsed.data || {};
      const profile = {
        language: payload.language || 'de',
        companion: payload.companion || 'lyra',
        userName: String(payload.userName || '').trim().slice(0, 80),
        userBio: String(payload.userBio || '').trim().slice(0, 400),
        completedAt: new Date().toISOString()
      };

      if (payload.apiKey && typeof payload.apiKey === 'string' && payload.apiKey.trim()) {
        sessionKeys.setSessionKey(req, res, payload.apiKey.trim(), null);
      }
      const sid = sessionKeys.markOnboarded(req, res, profile);

      if (profile.userName) addFact(storageDir, `Der Nutzer heißt ${profile.userName}.`, 'profile', sid);
      if (profile.userBio) addFact(storageDir, `Nutzer-Info: ${profile.userBio}`, 'profile', sid);

      const lang = (profile.language || 'de').replace(/[^a-z]/gi, '');
      let seedFile = path.join(dataDir, 'demo_seeds', `${lang}.json`);
      if (!fs.existsSync(seedFile)) seedFile = path.join(dataDir, 'demo_seeds', 'de.json');
      let seeds = [];
      try {
        if (fs.existsSync(seedFile)) seeds = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
      } catch (e) {}

      sendJson(res, 200, {
        status: 'ok',
        profile,
        configured: Boolean(sessionKeys.resolveApiKey(req, serverConfig)),
        demoSeeds: seeds
      });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return true;
  }

  return false;
}

module.exports = { handleSetupRoutes };
