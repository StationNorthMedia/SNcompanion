const { requestUrl, sendJson, readJsonBody, validateOutboundUrl } = require('../http_client');

const DEFAULT_PRESETS = [
  { label: '🎵 Musikvideos', folder: 'Musikvideos', format: 'mp4', quality: 'best' },
  { label: '🎧 Audio (MP3)', folder: 'Audio', format: 'mp3', quality: 'best' },
  { label: '🎬 Filme', folder: 'Filme', format: 'mp4', quality: '1080' }
];

function parsePresets(cfg, remotePresets = []) {
  const raw = String(cfg?.metubePresets || '').trim();
  const list = [];
  if (raw) {
    for (const line of raw.split(/\r?\n/)) {
      const clean = line.trim();
      if (!clean) continue;
      const parts = clean.split('|').map(s => s.trim());
      if (parts.length >= 2) {
        list.push({
          label: parts[0] || parts[1],
          folder: parts[1] || '',
          format: parts[2] || 'mp4',
          quality: parts[3] || 'best'
        });
      }
    }
  }
  if (!list.length && Array.isArray(remotePresets) && remotePresets.length) {
    for (const rp of remotePresets) {
      if (rp && (rp.name || rp.folder)) {
        list.push({
          label: rp.name || rp.folder,
          folder: rp.folder || rp.name || '',
          format: rp.format || 'any',
          quality: rp.quality || 'best'
        });
      }
    }
  }
  return list.length ? list : DEFAULT_PRESETS;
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

async function handleRoutes(req, res, urlObj, cfg) {
  if (urlObj.pathname === '/api/integrations/metube/status' && req.method === 'GET') {
    if (!cfg.metubeUrl) {
      sendJson(res, 200, { configured: false, presets: parsePresets(cfg), queue: [], pending: [], done: [] });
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
        presets: parsePresets(cfg, remotePresets),
        queue: normalizeQueueMap(hist.queue),
        pending: normalizeQueueMap(hist.pending),
        done: normalizeQueueMap(hist.done)
      });
    } catch (e) {
      sendJson(res, 502, { configured: true, error: e.message, presets: parsePresets(cfg), queue: [], pending: [], done: [] });
    }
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
      const result = await addDownload(cfg, parsed.data || {});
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
  if (!/(metube|me\s*tube|runterladen|herunterladen|download|zieh\s+mir|als\s+mp3|als\s+musikvideo)/i.test(t)) {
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
