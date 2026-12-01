const fs = require('fs');
const path = require('path');
const { addFact } = require('./memory');

function handleSetupRoutes(req, res, { storageDir, dataDir, serverConfig, sessionKeys }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/setup/status' && req.method === 'GET') {
    const hasKey = Boolean(sessionKeys.resolveApiKey(req, serverConfig));
    const sid = sessionKeys.getSessionId(req);
    const sessionProfile = sid ? (sessionKeys.sessions[sid]?.profile || null) : null;
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({
      firstRun: !sessionKeys.isOnboarded(req),
      configured: hasKey,
      profile: sessionProfile
    }));
    return true;
  }

  if (urlObj.pathname === '/api/setup/demo_seeds' && req.method === 'GET') {
    const lang = (urlObj.searchParams.get('lang') || 'de').replace(/[^a-z]/gi, '');
    let seedFile = path.join(dataDir, 'demo_seeds', `${lang}.json`);
    if (!fs.existsSync(seedFile)) seedFile = path.join(dataDir, 'demo_seeds', 'de.json');
    const seeds = fs.existsSync(seedFile) ? JSON.parse(fs.readFileSync(seedFile, 'utf8')) : [];
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ lang, seeds }));
    return true;
  }

  if (urlObj.pathname === '/api/setup/complete' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const profile = {
          language: payload.language || 'de',
          companion: payload.companion || 'lyra',
          userName: String(payload.userName || '').trim(),
          userBio: String(payload.userBio || '').trim(),
          completedAt: new Date().toISOString()
        };

        if (payload.apiKey && typeof payload.apiKey === 'string' && payload.apiKey.trim()) {
          sessionKeys.setSessionKey(req, res, payload.apiKey.trim(), null);
        }
        sessionKeys.markOnboarded(req, res, profile);

        if (profile.userName) addFact(storageDir, `Der Nutzer heißt ${profile.userName}.`, 'profile');
        if (profile.userBio) addFact(storageDir, `Nutzer-Info: ${profile.userBio}`, 'profile');

        const lang = (profile.language || 'de').replace(/[^a-z]/gi, '');
        let seedFile = path.join(dataDir, 'demo_seeds', `${lang}.json`);
        if (!fs.existsSync(seedFile)) seedFile = path.join(dataDir, 'demo_seeds', 'de.json');
        const seeds = fs.existsSync(seedFile) ? JSON.parse(fs.readFileSync(seedFile, 'utf8')) : [];

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({
          status: 'ok',
          profile,
          configured: Boolean(sessionKeys.resolveApiKey(req, serverConfig)),
          demoSeeds: seeds
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return true;
  }

  return false;
}

module.exports = { handleSetupRoutes };
