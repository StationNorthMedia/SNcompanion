const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const crypto = require('crypto');

function requestUrl(targetUrl, options = {}, bodyStr = null) {
  return new Promise((resolve, reject) => {
    try {
      const u = new URL(targetUrl);
      const lib = u.protocol === 'https:' ? https : http;
      const req = lib.request(u, { timeout: 8000, ...options }, (res) => {
        let data = '';
        res.on('data', d => data += d);
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
      if (bodyStr) req.write(bodyStr);
      req.end();
    } catch (e) {
      reject(e);
    }
  });
}

function getStoreFile(storageDir) {
  const dir = path.join(storageDir, 'config');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'integrations.json');
}

function readAllIntegrations(storageDir) {
  const file = getStoreFile(storageDir);
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return {}; }
}

function getUserIntegrations(storageDir, sid) {
  const all = readAllIntegrations(storageDir);
  return all[sid || 'default'] || {};
}

function saveUserIntegrations(storageDir, sid, cfg) {
  const all = readAllIntegrations(storageDir);
  all[sid || 'default'] = cfg;
  fs.writeFileSync(getStoreFile(storageDir), JSON.stringify(all, null, 2), 'utf8');
}

async function fetchWeatherSummary(city) {
  if (!city) return null;
  const geo = await requestUrl(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=de`);
  const gJson = JSON.parse(geo.body || '{}');
  const place = gJson.results?.[0];
  if (!place) return null;
  const wx = await requestUrl(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
  );
  const wJson = JSON.parse(wx.body || '{}');
  const cur = wJson.current;
  if (!cur) return null;
  return `${place.name} (${place.country_code || ''}): ${cur.temperature_2m}°C (gefühlt ${cur.apparent_temperature}°C), Wind ${cur.wind_speed_10m} km/h, Min/Max ${wJson.daily?.temperature_2m_min?.[0]}°C / ${wJson.daily?.temperature_2m_max?.[0]}°C.`;
}

function parseIcalEvents(icsText) {
  const lines = String(icsText || '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const events = [];
  let cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') cur = {};
    else if (line === 'END:VEVENT' && cur) {
      if (cur.summary && cur.dtstart) events.push(cur);
      cur = null;
    } else if (cur) {
      if (line.startsWith('SUMMARY:')) cur.summary = line.slice(8).trim();
      else if (line.startsWith('DTSTART')) cur.dtstart = line.split(':').slice(1).join(':').trim();
    }
  }
  const todayPrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  return events
    .filter(e => e.dtstart.startsWith(todayPrefix) || e.dtstart.startsWith(tomorrow))
    .slice(0, 8)
    .map(e => `${e.dtstart.slice(0, 8)} ${e.dtstart.includes('T') ? e.dtstart.slice(9, 13).replace(/(\d{2})(\d{2})/, '$1:$2') : 'Ganztägig'}: ${e.summary}`);
}

async function fetchCalendarSummary(icalUrl) {
  if (!icalUrl) return [];
  const res = await requestUrl(icalUrl);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return parseIcalEvents(res.body);
}

function buildSubsonicAuth(user, password) {
  const pass = String(password || '').trim();
  if (pass.startsWith('nds_')) {
    return `apiKey=${encodeURIComponent(pass)}&v=1.16.1&c=SNCompanion&f=json`;
  }
  const salt = crypto.randomBytes(4).toString('hex');
  const token = crypto.createHash('md5').update(`${pass}${salt}`).digest('hex');
  return `u=${encodeURIComponent(user)}&t=${token}&s=${salt}&v=1.16.1&c=SNCompanion&f=json`;
}

async function triggerWebhook(webhookUrl, title, message) {
  if (!webhookUrl) return false;
  try {
    const isNtfy = /ntfy\.sh|ntfy/i.test(webhookUrl);
    if (isNtfy) {
      await requestUrl(webhookUrl, { method: 'POST', headers: { Title: title || 'SN Companion' } }, String(message || ''));
    } else {
      const payload = JSON.stringify({ title, message, content: `**${title}**\n${message}`, timestamp: new Date().toISOString() });
      await requestUrl(webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } }, payload);
    }
    return true;
  } catch (e) {
    return false;
  }
}

function maskConfig(cfg) {
  return {
    weatherCity: cfg.weatherCity || '',
    icalUrl: cfg.icalUrl ? '•••• (konfiguriert)' : '',
    hasIcal: Boolean(cfg.icalUrl),
    homeAssistantUrl: cfg.homeAssistantUrl || '',
    hasHomeAssistantToken: Boolean(cfg.homeAssistantToken),
    navidromeUrl: cfg.navidromeUrl || '',
    navidromeUser: cfg.navidromeUser || '',
    hasNavidromePassword: Boolean(cfg.navidromePassword),
    jellyfinUrl: cfg.jellyfinUrl || '',
    hasJellyfinApiKey: Boolean(cfg.jellyfinApiKey),
    webhookUrl: cfg.webhookUrl ? '•••• (konfiguriert)' : '',
    hasWebhook: Boolean(cfg.webhookUrl)
  };
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

async function handleIntegrationsRoutes(req, res, { storageDir, sessionKeys }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/integrations' && req.method === 'GET') {
    const sid = sessionKeys.getSessionId(req) || 'default';
    return sendJson(res, 200, { integrations: maskConfig(getUserIntegrations(storageDir, sid)) }), true;
  }

  if (urlObj.pathname === '/api/integrations' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const sid = sessionKeys.ensureSessionId(req, res);
        const prev = getUserIntegrations(storageDir, sid);
        const p = JSON.parse(body || '{}');
        const next = {
          weatherCity: p.weatherCity !== undefined ? String(p.weatherCity).trim() : (prev.weatherCity || ''),
          icalUrl: (p.icalUrl && !p.icalUrl.includes('••')) ? String(p.icalUrl).trim() : (p.icalUrl === '' ? '' : (prev.icalUrl || '')),
          homeAssistantUrl: p.homeAssistantUrl !== undefined ? String(p.homeAssistantUrl).trim().replace(/\/+$/, '') : (prev.homeAssistantUrl || ''),
          homeAssistantToken: (p.homeAssistantToken && !p.homeAssistantToken.includes('••')) ? String(p.homeAssistantToken).trim() : (prev.homeAssistantToken || ''),
          navidromeUrl: p.navidromeUrl !== undefined ? String(p.navidromeUrl).trim().replace(/\/+$/, '') : (prev.navidromeUrl || ''),
          navidromeUser: p.navidromeUser !== undefined ? String(p.navidromeUser).trim() : (prev.navidromeUser || ''),
          navidromePassword: (p.navidromePassword && !p.navidromePassword.includes('••')) ? String(p.navidromePassword) : (prev.navidromePassword || ''),
          jellyfinUrl: p.jellyfinUrl !== undefined ? String(p.jellyfinUrl).trim().replace(/\/+$/, '') : (prev.jellyfinUrl || ''),
          jellyfinApiKey: (p.jellyfinApiKey && !p.jellyfinApiKey.includes('••')) ? String(p.jellyfinApiKey).trim() : (prev.jellyfinApiKey || ''),
          webhookUrl: (p.webhookUrl && !p.webhookUrl.includes('••')) ? String(p.webhookUrl).trim() : (p.webhookUrl === '' ? '' : (prev.webhookUrl || ''))
        };
        saveUserIntegrations(storageDir, sid, next);
        sendJson(res, 200, { status: 'ok', integrations: maskConfig(next) });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
    });
    return true;
  }

  if (urlObj.pathname === '/api/integrations/test' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      try {
        const sid = sessionKeys.getSessionId(req) || 'default';
        const cfg = getUserIntegrations(storageDir, sid);
        const { type } = JSON.parse(body || '{}');

        if (type === 'weather') {
          const info = await fetchWeatherSummary(cfg.weatherCity);
          return sendJson(res, info ? 200 : 400, info ? { ok: true, message: info } : { ok: false, message: 'Stadt nicht gefunden' });
        }
        if (type === 'ical') {
          const ev = await fetchCalendarSummary(cfg.icalUrl);
          return sendJson(res, 200, { ok: true, message: `Kalender OK (${ev.length} Termine heute/morgen)` });
        }
        if (type === 'homeAssistant') {
          if (!cfg.homeAssistantUrl || !cfg.homeAssistantToken) return sendJson(res, 400, { ok: false, message: 'URL oder Token fehlt' });
          const r = await requestUrl(`${cfg.homeAssistantUrl}/api/`, { headers: { Authorization: `Bearer ${cfg.homeAssistantToken}` } });
          return sendJson(res, r.status === 200 ? 200 : 400, { ok: r.status === 200, message: r.status === 200 ? 'Home Assistant API verbunden!' : `HTTP ${r.status}` });
        }
        if (type === 'navidrome') {
          if (!cfg.navidromeUrl || !cfg.navidromeUser) return sendJson(res, 400, { ok: false, message: 'Navidrome URL oder User fehlt' });
          const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
          const r = await requestUrl(`${cfg.navidromeUrl}/rest/ping.view?${auth}`);
          const ok = r.status === 200 && r.body.includes('"status":"ok"');
          return sendJson(res, ok ? 200 : 400, { ok, message: ok ? 'Navidrome / Subsonic API verbunden!' : `Fehler: HTTP ${r.status}` });
        }
        if (type === 'jellyfin') {
          if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) return sendJson(res, 400, { ok: false, message: 'Jellyfin URL oder API-Key fehlt' });
          const r = await requestUrl(`${cfg.jellyfinUrl}/System/Info`, {
            headers: {
              Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"`,
              'X-Emby-Token': cfg.jellyfinApiKey
            }
          });
          let label = 'Jellyfin verbunden!';
          if (r.status === 200) {
            try {
              const info = JSON.parse(r.body || '{}');
              if (info.ServerName) label = `Jellyfin verbunden (${info.ServerName} v${info.Version || ''})!`;
            } catch (e) {}
          }
          return sendJson(res, r.status === 200 ? 200 : 400, { ok: r.status === 200, message: r.status === 200 ? label : `HTTP ${r.status}` });
        }
        if (type === 'webhook') {
          if (!cfg.webhookUrl) return sendJson(res, 400, { ok: false, message: 'Webhook-URL fehlt' });
          const ok = await triggerWebhook(cfg.webhookUrl, 'SN Companion Test', 'Test-Nachricht erfolgreich zugestellt!');
          return sendJson(res, ok ? 200 : 400, { ok, message: ok ? 'Test-Push gesendet!' : 'Webhook fehlgeschlagen' });
        }
        sendJson(res, 400, { ok: false, message: 'Unbekannter Typ' });
      } catch (err) {
        sendJson(res, 400, { ok: false, message: err.message });
      }
    });
    return true;
  }

  // Navidrome Suche & Stream-Proxy (Credentials bleiben auf dem Server)
  if (urlObj.pathname === '/api/integrations/navidrome/search' && req.method === 'GET') {
    const sid = sessionKeys.getSessionId(req) || 'default';
    const cfg = getUserIntegrations(storageDir, sid);
    if (!cfg.navidromeUrl || !cfg.navidromeUser) return sendJson(res, 400, { error: 'Navidrome nicht konfiguriert' }), true;
    const q = urlObj.searchParams.get('q') || '';
    try {
      const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
      const r = await requestUrl(`${cfg.navidromeUrl}/rest/search3.view?${auth}&query=${encodeURIComponent(q)}&songCount=8`);
      const parsed = JSON.parse(r.body || '{}');
      const songs = (parsed['subsonic-response']?.searchResult3?.song || []).map(s => ({
        id: s.id,
        title: s.title,
        artist: s.artist || '',
        album: s.album || '',
        streamUrl: `/api/integrations/navidrome/stream?id=${encodeURIComponent(s.id)}`
      }));
      return sendJson(res, 200, { songs }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (urlObj.pathname === '/api/integrations/navidrome/stream' && req.method === 'GET') {
    const sid = sessionKeys.getSessionId(req) || 'default';
    const cfg = getUserIntegrations(storageDir, sid);
    const id = urlObj.searchParams.get('id') || '';
    if (!cfg.navidromeUrl || !id) { res.writeHead(404); res.end('Not configured'); return true; }
    const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
    const target = new URL(`${cfg.navidromeUrl}/rest/stream.view?${auth}&id=${encodeURIComponent(id)}`);
    const lib = target.protocol === 'https:' ? https : http;
    lib.get(target, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 200, {
        'Content-Type': proxyRes.headers['content-type'] || 'audio/mpeg',
        'Access-Control-Allow-Origin': '*'
      });
      proxyRes.pipe(res);
    }).on('error', () => { res.writeHead(502); res.end('Stream error'); });
    return true;
  }

  // Jellyfin Ordner/Bibliotheken auflisten
  if (urlObj.pathname === '/api/integrations/jellyfin/folders' && req.method === 'GET') {
    const sid = sessionKeys.getSessionId(req) || 'default';
    const cfg = getUserIntegrations(storageDir, sid);
    if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) return sendJson(res, 400, { error: 'Jellyfin nicht konfiguriert' }), true;
    try {
      const r = await requestUrl(`${cfg.jellyfinUrl}/Library/MediaFolders`, {
        headers: { Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"` }
      });
      const folders = (JSON.parse(r.body || '{}').Items || []).map(f => ({ id: f.Id, name: f.Name }));
      return sendJson(res, 200, { folders }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  // Jellyfin Suche & Stream-Proxy (inkl. Bibliotheks-/Ordner-Filter & Range-Forwarding)
  if (urlObj.pathname === '/api/integrations/jellyfin/search' && req.method === 'GET') {
    const sid = sessionKeys.getSessionId(req) || 'default';
    const cfg = getUserIntegrations(storageDir, sid);
    if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) return sendJson(res, 400, { error: 'Jellyfin nicht konfiguriert' }), true;
    const q = (urlObj.searchParams.get('q') || '').trim();
    const libName = (urlObj.searchParams.get('library') || '').trim().toLowerCase().replace(/\s+/g, '');
    const authHeaders = { Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"` };
    try {
      let parentParam = '';
      if (libName) {
        const foldersRes = await requestUrl(`${cfg.jellyfinUrl}/Library/MediaFolders`, { headers: authHeaders });
        const folders = JSON.parse(foldersRes.body || '{}').Items || [];
        const match = folders.find(f => (f.Name || '').toLowerCase().replace(/\s+/g, '') === libName)
          || folders.find(f => (f.Name || '').toLowerCase().replace(/\s+/g, '').includes(libName));
        if (match) parentParam = `&ParentId=${encodeURIComponent(match.Id)}`;
      }
      const endpoint = q
        ? `${cfg.jellyfinUrl}/Items?Recursive=true&IncludeItemTypes=Movie,Episode,Video&SearchTerm=${encodeURIComponent(q)}${parentParam}&Limit=8`
        : `${cfg.jellyfinUrl}/Items?Recursive=true&IncludeItemTypes=Movie,Episode,Video${parentParam}&SortBy=Random&Limit=8`;
      const r = await requestUrl(endpoint, { headers: authHeaders });
      const parsed = JSON.parse(r.body || '{}');
      const items = (parsed.Items || []).map(it => ({
        id: it.Id,
        name: it.Name,
        type: it.Type,
        container: it.Container || 'mp4',
        streamUrl: `/api/integrations/jellyfin/stream?id=${encodeURIComponent(it.Id)}`
      }));
      return sendJson(res, 200, { items }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (urlObj.pathname === '/api/integrations/jellyfin/stream' && req.method === 'GET') {
    const sid = sessionKeys.getSessionId(req) || 'default';
    const cfg = getUserIntegrations(storageDir, sid);
    const id = urlObj.searchParams.get('id') || '';
    if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey || !id) { res.writeHead(404); res.end('Not configured'); return true; }
    const target = new URL(`${cfg.jellyfinUrl}/Videos/${encodeURIComponent(id)}/stream?static=true`);
    const lib = target.protocol === 'https:' ? https : http;
    const fwdHeaders = { Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"` };
    if (req.headers.range) fwdHeaders.Range = req.headers.range;
    const pReq = lib.request(target, { headers: fwdHeaders }, (proxyRes) => {
      const outHeaders = {
        'Content-Type': proxyRes.headers['content-type'] || 'video/mp4',
        'Accept-Ranges': proxyRes.headers['accept-ranges'] || 'bytes',
        'Access-Control-Allow-Origin': '*'
      };
      if (proxyRes.headers['content-length']) outHeaders['Content-Length'] = proxyRes.headers['content-length'];
      if (proxyRes.headers['content-range']) outHeaders['Content-Range'] = proxyRes.headers['content-range'];
      res.writeHead(proxyRes.statusCode || 200, outHeaders);
      proxyRes.pipe(res);
    });
    pReq.on('error', () => { res.writeHead(502); res.end('Jellyfin Stream error'); });
    pReq.end();
    return true;
  }

  return false;
}

const JELLYFIN_STOPWORDS = new Set([
  'ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'mir', 'mich', 'dir', 'dich', 'uns', 'euch',
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
  'und', 'oder', 'aber', 'denn', 'weil', 'dass', 'wenn', 'als', 'wie', 'was', 'wer', 'wo',
  'mit', 'von', 'zu', 'zum', 'zur', 'in', 'im', 'an', 'am', 'auf', 'aus', 'bei', 'nach', 'über', 'um', 'für',
  'ist', 'sind', 'war', 'waren', 'bin', 'bist', 'seid', 'hat', 'haben', 'hab', 'hast', 'wird', 'werden',
  'kann', 'kannst', 'können', 'will', 'willst', 'wollen', 'möchte', 'mag', 'soll', 'sollen', 'muss', 'müssen',
  'gibt', 'geben', 'geht', 'gehen', 'mach', 'machen', 'guck', 'gucken', 'schau', 'schauen', 'stöber', 'stöbern',
  'nachgucken', 'finden', 'suche', 'suchen', 'zeig', 'zeigen', 'empfehl', 'empfehlen', 'vorschlag', 'vorschlagen',
  'hier', 'da', 'dort', 'noch', 'schon', 'mal', 'bitte', 'auch', 'nur', 'halt', 'einfach', 'eigentlich',
  'genau', 'bestimmt', 'vielleicht', 'gerne', 'sehr', 'ganz', 'echt', 'sowas', 'etwas', 'nichts', 'alles', 'alle',
  'welche', 'welcher', 'welches', 'diesem', 'dieser', 'dieses', 'diese', 'denen', 'drin', 'drinne', 'heißt',
  'ja', 'nein', 'okay', 'ok', 'ah', 'oh', 'hey', 'hi', 'hallo',
  'jellyfin', 'jenny', 'mediathek', 'videodatenbank', 'ordner', 'film', 'filme', 'serie', 'serien', 'genre', 'genres', 'abend'
]);

function extractJellyfinSearchTerms(promptText) {
  const words = String(promptText || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3 && !JELLYFIN_STOPWORDS.has(w));
  const terms = [];
  for (const w of words) {
    if (!terms.includes(w)) terms.push(w);
    if (w.length >= 5 && w.endsWith('s')) {
      const stem = w.slice(0, -1);
      if (!JELLYFIN_STOPWORDS.has(stem) && !terms.includes(stem)) terms.push(stem);
    } else if (w.length >= 6 && w.endsWith('en')) {
      const stem = w.slice(0, -2);
      if (!JELLYFIN_STOPWORDS.has(stem) && !terms.includes(stem)) terms.push(stem);
    }
    if (terms.length >= 4) break;
  }
  return terms.slice(0, 4);
}

async function getIntegrationContextForChat(storageDir, sid, promptText, history = []) {
  const cfg = getUserIntegrations(storageDir, sid);
  const parts = [];
  const t = String(promptText || '').toLowerCase();
  const recentHistoryText = Array.isArray(history)
    ? history.slice(-4).map(m => String(m && m.text ? m.text : '')).join(' ').toLowerCase()
    : '';

  if (cfg.weatherCity && /(wetter|weather|temperatur|regen|regnet|sonne|kalt|warm|forecast|briefing)/i.test(t)) {
    try {
      const w = await fetchWeatherSummary(cfg.weatherCity);
      if (w) parts.push(`[AKTUELLES WETTER FÜR ${cfg.weatherCity.toUpperCase()}]: ${w}`);
    } catch (e) {}
  }
  if (cfg.icalUrl && /(kalender|termin|termine|heute|morgen|schedule|calendar|event|briefing)/i.test(t)) {
    try {
      const evs = await fetchCalendarSummary(cfg.icalUrl);
      parts.push(evs.length
        ? `[KALENDER-TERMINE HEUTE/MORGEN]:\n${evs.map(e => '- ' + e).join('\n')}`
        : '[KALENDER-TERMINE HEUTE/MORGEN]: Keine Termine eingetragen.');
    } catch (e) {}
  }
  if (cfg.jellyfinUrl && cfg.jellyfinApiKey && /(jellyfin|jelly\s*finn|jelly\s*film|jenny\s*fin(?:den)?|videodatenbank|mediathek|film|filme|serie|serien|ordner|genre|vorschlag|empfehl|gucken|schauen|abend)/i.test(t)) {
    try {
      const authHeaders = { Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"` };
      const [fRes, gRes] = await Promise.all([
        requestUrl(`${cfg.jellyfinUrl}/Library/MediaFolders`, { headers: authHeaders }),
        requestUrl(`${cfg.jellyfinUrl}/Genres?Recursive=true&Limit=30`, { headers: authHeaders })
      ]);
      const folderObjects = (JSON.parse(fRes.body || '{}').Items || [])
        .map(f => ({ id: f.Id, name: f.Name }))
        .filter(f => f.id && f.name);
      const folders = folderObjects.map(f => f.name);
      const genres = (JSON.parse(gRes.body || '{}').Items || []).map(g => g.Name).filter(Boolean);
      const matchedGenre = genres.find(g => t.includes(g.toLowerCase()));

      // Match explicit folder in current prompt or recent context (longest folder name first so Filme2 matches before Filme)
      const sortedFolders = [...folderObjects].sort((a, b) => b.name.length - a.name.length);
      const matchFolderIn = (text) => sortedFolders.find(f => {
        const escaped = f.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'i').test(text);
      });
      // Only match "filme" as a folder when user explicitly refers to a folder/ordner or exact folder name
      let matchedFolder = null;
      if (/(ordner|verzeichnis|kategorie|mediathek)/i.test(t) || sortedFolders.some(f => f.name.toLowerCase() !== 'filme' && t.includes(f.name.toLowerCase()))) {
        matchedFolder = matchFolderIn(t) || matchFolderIn(recentHistoryText);
      } else if (/(diesem ordner|im ordner|den ordner)/i.test(t)) {
        matchedFolder = matchFolderIn(recentHistoryText);
      }

      const parentParam = matchedFolder ? `&ParentId=${encodeURIComponent(matchedFolder.id)}` : '';
      const searchTerms = matchedGenre ? [] : extractJellyfinSearchTerms(promptText);

      let items = [];
      if (searchTerms.length > 0) {
        const searchResponses = await Promise.all(
          searchTerms.map(term =>
            requestUrl(
              `${cfg.jellyfinUrl}/Items?Recursive=true${parentParam}&IncludeItemTypes=Movie,Series&SearchTerm=${encodeURIComponent(term)}&Fields=Overview,ProductionYear,Genres&Limit=8`,
              { headers: authHeaders }
            ).catch(() => ({ body: '{}' }))
          )
        );
        const seenIds = new Set();
        for (const sr of searchResponses) {
          for (const it of (JSON.parse(sr.body || '{}').Items || [])) {
            if (it.Id && !seenIds.has(it.Id)) {
              seenIds.add(it.Id);
              items.push(it);
            }
          }
        }
      }

      if (items.length === 0) {
        const itemsUrl = matchedGenre
          ? `${cfg.jellyfinUrl}/Items?Recursive=true${parentParam}&IncludeItemTypes=Movie,Series&Genres=${encodeURIComponent(matchedGenre)}&Fields=Overview,ProductionYear,Genres&SortBy=Random&Limit=10`
          : `${cfg.jellyfinUrl}/Items?Recursive=true${parentParam}&IncludeItemTypes=Movie,Series&Fields=Overview,ProductionYear,Genres&SortBy=Random&Limit=10`;
        const iRes = await requestUrl(itemsUrl, { headers: authHeaders });
        items = JSON.parse(iRes.body || '{}').Items || [];
      }

      const titles = items.slice(0, 12).map(it => {
        const yr = it.ProductionYear ? ` (${it.ProductionYear})` : '';
        const ov = it.Overview ? ` – ${String(it.Overview).slice(0, 90).replace(/\s+/g, ' ')}...` : '';
        return `• ${it.Name}${yr} [${it.Type}]${ov}`;
      });
      if (folders.length || genres.length || titles.length) {
        const scopeLabel = matchedFolder ? `Ordner "${matchedFolder.name}"` : 'Alle Ordner';
        const filterLabel = matchedGenre
          ? `Treffer für Genre "${matchedGenre}" (${scopeLabel})`
          : (searchTerms.length && items.length
            ? `Suchtreffer für "${searchTerms.join(', ')}" (${scopeLabel})`
            : `Zufällige Auswahl (${scopeLabel})`);
        parts.push(
          `[JELLYFIN DATENBANK-ZUGRIFF LIVE]:\n` +
          `Ordner: ${folders.join(', ')}\n` +
          `Verfügbare Genres: ${genres.join(', ')}\n` +
          `${filterLabel}:\n${titles.length ? titles.join('\n') : '• Keine direkten Treffer gefunden.'}\n` +
          `(Berate den Nutzer anhand dieser echten Server-Daten. Du kannst ihm sagen, dass er jeden Titel direkt per „Mach den Film <Titel> an“ starten kann.)`
        );
      }
    } catch (e) {}
  }
  if (cfg.navidromeUrl && cfg.navidromeUser && /(navidrome|musik|album|alben|genre|song|songs|lied|lieder|track|tracks|künstler|künstlerin|artist|interpret|band|speicher|mediathek|playlist|hören|hip\s*hop|rap|soul|r&b|jazz|rock|pop|electronic|house|metal|reggae|schlager)/i.test(t)) {
    try {
      const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
      const gRes = await requestUrl(`${cfg.navidromeUrl}/rest/getGenres.view?${auth}`);
      const allGenres = (JSON.parse(gRes.body || '{}')['subsonic-response']?.genres?.genre || [])
        .map(g => g.value)
        .filter(Boolean);
      const genres = allGenres.slice(0, 25);
      const matchedGenre = [...allGenres]
        .sort((a, b) => b.length - a.length)
        .find(g => t.includes(g.toLowerCase()));

      const navStop = new Set([
        ...JELLYFIN_STOPWORDS,
        'navidrome', 'musik', 'album', 'alben', 'song', 'songs', 'lied', 'lieder', 'track', 'tracks',
        'künstler', 'künstlerin', 'artist', 'artists', 'interpret', 'band', 'speicher', 'playlist',
        'hören', 'spiel', 'spiele', 'abspielen', 'hip', 'hop', 'rap', 'soul', 'jazz', 'rock', 'pop'
      ]);
      const rawWords = String(promptText || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s&-]/gu, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 2 && !navStop.has(w) && !(matchedGenre && matchedGenre.toLowerCase().split(/\s+/).includes(w)));
      const searchQueries = [];
      if (rawWords.length >= 2) searchQueries.push(rawWords.slice(0, 3).join(' '));
      for (const w of rawWords.slice(0, 3)) {
        if (w.length >= 3 && !searchQueries.includes(w)) searchQueries.push(w);
      }

      const reqs = [];
      if (matchedGenre) {
        reqs.push(
          requestUrl(`${cfg.navidromeUrl}/rest/getAlbumList2.view?${auth}&type=byGenre&genre=${encodeURIComponent(matchedGenre)}&size=12`)
            .then(r => ({ kind: 'genreAlbums', data: JSON.parse(r.body || '{}')['subsonic-response']?.albumList2?.album || [] }))
            .catch(() => ({ kind: 'genreAlbums', data: [] }))
        );
      }
      for (const q of searchQueries.slice(0, 2)) {
        reqs.push(
          requestUrl(`${cfg.navidromeUrl}/rest/search3.view?${auth}&query=${encodeURIComponent(q)}&artistCount=6&albumCount=8&songCount=12`)
            .then(r => ({ kind: 'search', data: JSON.parse(r.body || '{}')['subsonic-response']?.searchResult3 || {} }))
            .catch(() => ({ kind: 'search', data: {} }))
        );
      }
      if (!matchedGenre && searchQueries.length === 0) {
        reqs.push(
          requestUrl(`${cfg.navidromeUrl}/rest/getAlbumList2.view?${auth}&type=random&size=10`)
            .then(r => ({ kind: 'randomAlbums', data: JSON.parse(r.body || '{}')['subsonic-response']?.albumList2?.album || [] }))
            .catch(() => ({ kind: 'randomAlbums', data: [] }))
        );
      }

      const results = await Promise.all(reqs);
      const artists = [];
      const albums = [];
      const songs = [];
      const seenA = new Set(), seenAl = new Set(), seenS = new Set();

      for (const resItem of results) {
        if (resItem.kind === 'genreAlbums' || resItem.kind === 'randomAlbums') {
          for (const al of resItem.data) {
            const label = `${al.artist || ''} – ${al.name}`.trim();
            if (label && !seenAl.has(label)) { seenAl.add(label); albums.push(label); }
          }
        } else if (resItem.kind === 'search') {
          for (const ar of (resItem.data.artist || [])) {
            if (ar.name && !seenA.has(ar.name)) { seenA.add(ar.name); artists.push(ar.name); }
          }
          for (const al of (resItem.data.album || [])) {
            const label = `${al.artist || ''} – ${al.name}`.trim();
            if (label && !seenAl.has(label)) { seenAl.add(label); albums.push(label); }
          }
          for (const s of (resItem.data.song || [])) {
            const label = `${s.artist || ''} – ${s.title}${s.album ? ` (${s.album})` : ''}`.trim();
            if (label && !seenS.has(label)) { seenS.add(label); songs.push(label); }
          }
        }
      }

      if (genres.length || artists.length || albums.length || songs.length) {
        const lines = [`[NAVIDROME DATENBANK-ZUGRIFF LIVE]:`, `Genres: ${genres.join(', ')}`];
        if (matchedGenre) lines.push(`Gefiltertes Genre: ${matchedGenre}`);
        if (artists.length) lines.push(`Gefundene Künstler: ${artists.slice(0, 8).join(', ')}`);
        if (albums.length) lines.push(`Alben (${matchedGenre || (searchQueries.length ? 'Suche' : 'Zufällig')}): ${albums.slice(0, 10).join(' | ')}`);
        if (songs.length) lines.push(`Gefundene Songs:\n${songs.slice(0, 10).map(s => `• ${s}`).join('\n')}`);
        lines.push(`(Berate den Nutzer anhand dieser echten Navidrome-Daten. Du kannst ihm sagen, dass er jeden Künstler, jedes Album oder jeden Song direkt per „Spiel <Name> ab“ starten kann.)`);
        parts.push(lines.join('\n'));
      }
    } catch (e) {}
  }
  return parts.length ? `\n\n${parts.join('\n')}` : '';
}

module.exports = {
  handleIntegrationsRoutes,
  getIntegrationContextForChat,
  getUserIntegrations,
  fetchWeatherSummary,
  fetchCalendarSummary,
  triggerWebhook
};
