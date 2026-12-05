const http = require('http');
const https = require('https');
const { requestUrl, sendJson, readJsonBody, validateOutboundUrl } = require('../http_client');

const DEFAULT_PRESETS = [
  { label: '🎵 Musikvideos', folder: 'Musikvideos', format: 'mp4', quality: 'best' },
  { label: '🎬 Filme', folder: 'Filme', format: 'mp4', quality: '1080' },
  { label: '📺 Clips', folder: 'Clips', format: 'mp4', quality: '720' },
  { label: '🎧 Audio', folder: 'Audio', format: 'mp3', quality: 'best' }
];

const AUDIO_FORMATS = new Set(['mp3', 'm4a', 'opus', 'wav', 'flac']);

function parsePresets(cfg, remotePresets = []) {
  const defFmt = String(cfg?.metubeDefaultFormat || '').trim();
  const defQual = String(cfg?.metubeDefaultQuality || '').trim();
  const list = DEFAULT_PRESETS.map(p => ({
    ...p,
    format: (p.folder === 'Audio' && (!defFmt || !AUDIO_FORMATS.has(defFmt))) ? p.format : (defFmt || p.format),
    quality: defQual || p.quality
  }));

  const customRaw = String(cfg?.metubeCustomFolders || '').trim();
  if (customRaw) {
    for (const entry of customRaw.split(/[,;\r\n]+/)) {
      const folder = entry.trim().replace(/[^a-zA-Z0-9äöüÄÖÜß _-]/g, '');
      if (folder && !list.some(p => p.folder.toLowerCase() === folder.toLowerCase())) {
        list.push({
          label: `📁 ${folder}`,
          folder,
          format: defFmt || 'mp4',
          quality: defQual || '1080'
        });
      }
    }
  }

  if (Array.isArray(remotePresets) && remotePresets.length) {
    for (const rp of remotePresets) {
      if (rp && (rp.name || rp.folder)) {
        const folder = rp.folder || rp.name || '';
        if (!list.some(p => p.folder.toLowerCase() === folder.toLowerCase())) {
          list.push({
            label: `📁 ${rp.name || folder}`,
            folder,
            format: rp.format || defFmt || 'mp4',
            quality: rp.quality || defQual || 'best'
          });
        }
      }
    }
  }
  return list;
}

function normalizeQueueMap(obj) {
  if (!obj) return [];
  if (Array.isArray(obj)) return obj;
  return Object.entries(obj).map(([id, item]) => ({ id, ...(item || {}) }));
}

async function testConnection(cfg) {
  if (!cfg.metubeUrl) {
    return { ok: false, message: 'MeTube URL fehlt' };
  }
  const r = await requestUrl(`${cfg.metubeUrl}/version`, { allowPrivate: true });
  if (r.status === 200) {
    let ver = '';
    try {
      const j = JSON.parse(r.body || '{}');
      if (j.version) ver = ` (v${j.version})`;
    } catch (e) {}
    return { ok: true, message: `MeTube verbunden${ver}!` };
  }
  return { ok: false, message: `Fehler: HTTP ${r.status}` };
}

async function addDownload(cfg, { url, folder = '', format = 'mp4', quality = 'best', autoStart = true }) {
  const urlCheck = validateOutboundUrl(url, { allowPrivate: false });
  if (!urlCheck.ok) {
    throw new Error(`Ungültige Download-URL: ${urlCheck.error}`);
  }
  const body = JSON.stringify({
    url: urlCheck.url.toString(),
    quality: String(quality || 'best'),
    format: String(format || 'mp4'),
    folder: String(folder || ''),
    auto_start: autoStart !== false
  });
  const r = await requestUrl(`${cfg.metubeUrl}/add`, {
    allowPrivate: true,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);
  if (r.status >= 400) {
    throw new Error(`MeTube HTTP ${r.status}: ${r.body}`);
  }
  try { return JSON.parse(r.body || '{}'); } catch (e) { return { status: 'ok' }; }
}

function safeRelPath(raw) {
  const clean = String(raw || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!clean || clean.includes('..')) return '';
  return clean.split('/').filter(Boolean).map(seg => encodeURIComponent(seg)).join('/');
}

function proxyMeTubeFile(req, res, targetUrl, fallbackUrl = null) {
  const check = validateOutboundUrl(targetUrl, { allowPrivate: true });
  if (!check.ok) {
    if (!res.headersSent) { res.writeHead(400); res.end(check.error); }
    return;
  }
  const target = check.url;
  const lib = target.protocol === 'https:' ? https : http;
  const fwdHeaders = {};
  if (req.headers.range) fwdHeaders.Range = req.headers.range;

  const pReq = lib.request(target, { headers: fwdHeaders }, (proxyRes) => {
    if (proxyRes.statusCode === 404 && fallbackUrl) {
      proxyRes.resume();
      return proxyMeTubeFile(req, res, fallbackUrl, null);
    }
    const outHeaders = {
      'Content-Type': proxyRes.headers['content-type'] || 'application/octet-stream',
      'Accept-Ranges': proxyRes.headers['accept-ranges'] || 'bytes',
      'Access-Control-Allow-Origin': '*'
    };
    if (proxyRes.headers['content-length']) outHeaders['Content-Length'] = proxyRes.headers['content-length'];
    if (proxyRes.headers['content-range']) outHeaders['Content-Range'] = proxyRes.headers['content-range'];
    if (!res.headersSent) res.writeHead(proxyRes.statusCode || 200, outHeaders);
    proxyRes.pipe(res);
  });
  pReq.on('error', () => {
    if (!res.headersSent) { res.writeHead(502); res.end('MeTube Stream error'); }
    else res.destroy();
  });
  res.on('close', () => pReq.destroy());
  pReq.end();
}

async function handleRoutes(req, res, urlObj, cfg, extra = {}) {
  if (urlObj.pathname === '/api/integrations/metube/status' && req.method === 'GET') {
    if (!cfg.metubeUrl) {
      sendJson(res, 200, {
        configured: false,
        defaultFormat: cfg.metubeDefaultFormat || 'mp4',
        defaultQuality: cfg.metubeDefaultQuality || 'best',
        presets: parsePresets(cfg),
        queue: [],
        pending: [],
        done: []
      });
      return true;
    }
    try {
      const [hRes, pRes, vRes] = await Promise.all([
        requestUrl(`${cfg.metubeUrl}/history`, { allowPrivate: true }),
        requestUrl(`${cfg.metubeUrl}/presets`, { allowPrivate: true }).catch(() => ({ body: '[]' })),
        requestUrl(`${cfg.metubeUrl}/version`, { allowPrivate: true }).catch(() => ({ body: '{}' }))
      ]);
      const hist = JSON.parse(hRes.body || '{}');
      const remotePresets = JSON.parse(pRes.body || '[]');
      const ver = JSON.parse(vRes.body || '{}');
      sendJson(res, 200, {
        configured: true,
        version: ver.version || '',
        ytdlVersion: ver.ytdlp_version || ver['yt-dlp'] || '',
        defaultFormat: cfg.metubeDefaultFormat || 'mp4',
        defaultQuality: cfg.metubeDefaultQuality || 'best',
        presets: parsePresets(cfg, remotePresets),
        queue: normalizeQueueMap(hist.queue),
        pending: normalizeQueueMap(hist.pending),
        done: normalizeQueueMap(hist.done)
      });
    } catch (e) {
      sendJson(res, 502, {
        configured: true,
        error: e.message,
        defaultFormat: cfg.metubeDefaultFormat || 'mp4',
        defaultQuality: cfg.metubeDefaultQuality || 'best',
        presets: parsePresets(cfg),
        queue: [],
        pending: [],
        done: []
      });
    }
    return true;
  }

  if (urlObj.pathname === '/api/integrations/metube/stream' && req.method === 'GET') {
    if (!cfg.metubeUrl) {
      if (!res.headersSent) { res.writeHead(404); res.end('Not configured'); }
      return true;
    }
    const filename = safeRelPath(urlObj.searchParams.get('filename') || '');
    const folder = safeRelPath(urlObj.searchParams.get('folder') || '');
    const fmt = String(urlObj.searchParams.get('format') || '').toLowerCase();
    if (!filename) {
      if (!res.headersSent) { res.writeHead(400); res.end('Invalid filename'); }
      return true;
    }
    const rel = folder ? `${folder}/${filename}` : filename;
    const isAudio = AUDIO_FORMATS.has(fmt) || /\.(mp3|m4a|opus|wav|flac)$/i.test(filename);
    const videoUrl = `${cfg.metubeUrl}/download/${rel}`;
    const audioUrl = `${cfg.metubeUrl}/audio_download/${rel}`;
    proxyMeTubeFile(req, res, isAudio ? audioUrl : videoUrl, isAudio ? videoUrl : audioUrl);
    return true;
  }

  if (urlObj.pathname === '/api/integrations/metube/add' && req.method === 'POST') {
    if (!cfg.metubeUrl) {
      sendJson(res, 400, { error: 'MeTube nicht konfiguriert' });
      return true;
    }
    const parsed = await readJsonBody(req, res, 16 * 1024);
    if (!parsed.ok) return true;
    try {
      const addPayload = { ...(parsed.data || {}) };
      if (extra?.authUser && extra.authUser.role !== 'admin') {
        const sub = String(addPayload.folder || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.\./g, '');
        addPayload.folder = sub ? `users/${extra.authUser.username}/${sub}` : `users/${extra.authUser.username}`;
      }
      const result = await addDownload(cfg, addPayload);
      sendJson(res, 200, { status: 'ok', result });
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return true;
  }

  if (urlObj.pathname === '/api/integrations/metube/delete' && req.method === 'POST') {
    if (!cfg.metubeUrl) {
      sendJson(res, 400, { error: 'MeTube nicht konfiguriert' });
      return true;
    }
    const parsed = await readJsonBody(req, res, 16 * 1024);
    if (!parsed.ok) return true;
    try {
      const p = parsed.data || {};
      const body = JSON.stringify({
        ids: Array.isArray(p.ids) ? p.ids : [],
        where: p.where === 'done' ? 'done' : 'queue'
      });
      await requestUrl(`${cfg.metubeUrl}/delete`, {
        allowPrivate: true,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }, body);
      sendJson(res, 200, { status: 'ok' });
    } catch (e) {
      sendJson(res, 500, { error: e.message });
    }
    return true;
  }

  if (urlObj.pathname === '/api/integrations/metube/start' && req.method === 'POST') {
    if (!cfg.metubeUrl) {
      sendJson(res, 400, { error: 'MeTube nicht konfiguriert' });
      return true;
    }
    const parsed = await readJsonBody(req, res, 16 * 1024);
    if (!parsed.ok) return true;
    try {
      const p = parsed.data || {};
      const body = JSON.stringify({ ids: Array.isArray(p.ids) ? p.ids : [] });
      await requestUrl(`${cfg.metubeUrl}/start`, {
        allowPrivate: true,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }, body);
      sendJson(res, 200, { status: 'ok' });
    } catch (e) {
      sendJson(res, 500, { error: e.message });
    }
    return true;
  }

  return false;
}

async function getChatContext(cfg, promptText) {
  const t = String(promptText || '').toLowerCase();
  if (!cfg.metubeUrl) return null;
  if (!/(metube|me\s*tube|runterladen|herunterladen|download|zieh\s+mir|besorg|hol\s+mir|als\s+mp3|als\s+musikvideo|als\s+musicvideo|https?:\/\/(?:www\.|music\.)?(?:youtube\.com|youtu\.be)\/)/i.test(t)) {
    return null;
  }
  try {
    const [hRes, pRes] = await Promise.all([
      requestUrl(`${cfg.metubeUrl}/history`, { allowPrivate: true }),
      requestUrl(`${cfg.metubeUrl}/presets`, { allowPrivate: true }).catch(() => ({ body: '[]' }))
    ]);
    const hist = JSON.parse(hRes.body || '{}');
    const presets = parsePresets(cfg, JSON.parse(pRes.body || '[]'));
    const queue = normalizeQueueMap(hist.queue);
    const done = normalizeQueueMap(hist.done).slice(-6);

    const presetDesc = presets.map(p => `${p.label} (Ordner="${p.folder}", Format=${p.format}, Quali=${p.quality})`).join(' | ');
    const queueDesc = queue.length
      ? queue.map(q => `• ${q.title || q.url} [${q.status || 'lädt'}${q.percent ? ` ${Math.round(q.percent)}%` : ''}]`).join('\n')
      : '• Keine aktiven Downloads.';
    const doneDesc = done.length
      ? done.map(d => `• ${d.title || d.filename || d.url} (${d.folder || 'Standard'})`).join('\n')
      : '• Noch keine fertigen Downloads.';

    return (
      `[METUBE DOWNLOAD-MANAGER LIVE]:\n` +
      `Konfigurierte Pfad-Presets: ${presetDesc}\n` +
      `Aktive Queue:\n${queueDesc}\n` +
      `Zuletzt fertig:\n${doneDesc}\n` +
      `STEUERUNG:\n` +
      `- Wenn der Nutzer das MeTube-Fenster öffnen/sehen will, hänge [OPEN_METUBE] an.\n` +
      `- Wenn der Nutzer eine konkrete URL herunterladen will, hänge [METUBE_ADD:<URL>|<Ordner>|<mp4 oder mp3>] an.`
    );
  } catch (e) {
    return null;
  }
}

module.exports = {
  id: 'metube',
  parsePresets,
  testConnection,
  addDownload,
  handleRoutes,
  getChatContext
};
