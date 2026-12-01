const fs = require('fs');
const path = require('path');
const { addFact } = require('./memory');

function handleSetupRoutes(req, res, { storageDir, dataDir, configFile, serverConfig }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/setup/status' && req.method === 'GET') {
    const profileFile = path.join(storageDir, 'config', 'profile.json');
    let profile = null;
    if (fs.existsSync(profileFile)) {
      try { profile = JSON.parse(fs.readFileSync(profileFile, 'utf8')); } catch (e) {}
    }
    const hasKey = Boolean(serverConfig.apiKey || process.env.GEMINI_API_KEY);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({
      firstRun: !profile,
      configured: hasKey,
      profile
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
        const configDir = path.join(storageDir, 'config');
        fs.mkdirSync(configDir, { recursive: true });

        if (payload.apiKey && typeof payload.apiKey === 'string' && payload.apiKey.trim()) {
          serverConfig.apiKey = payload.apiKey.trim();
          fs.writeFileSync(configFile, JSON.stringify(serverConfig, null, 2), 'utf8');
        }

        const profile = {
          language: payload.language || 'de',
          companion: payload.companion || 'lyra',
          userName: String(payload.userName || '').trim(),
          userBio: String(payload.userBio || '').trim(),
          completedAt: new Date().toISOString()
        };
        fs.writeFileSync(path.join(configDir, 'profile.json'), JSON.stringify(profile, null, 2), 'utf8');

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
          configured: Boolean(serverConfig.apiKey || process.env.GEMINI_API_KEY),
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
