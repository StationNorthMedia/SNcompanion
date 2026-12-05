const http = require('http');
const https = require('https');
const { requestUrl, sendJson, validateOutboundUrl, COMMON_STOPWORDS } = require('../http_client');

const JELLYFIN_STOPWORDS = new Set([
  ...COMMON_STOPWORDS,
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

async function testConnection(cfg) {
  if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) {
    return { ok: false, message: 'Jellyfin URL oder API-Key fehlt' };
  }
  const r = await requestUrl(`${cfg.jellyfinUrl}/System/Info`, {
    allowPrivate: true,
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
  return { ok: r.status === 200, message: r.status === 200 ? label : `HTTP ${r.status}` };
}

async function searchItems(cfg, q = '', libName = '') {
  if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) return [];
  const authHeaders = { Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"` };
  let parentParam = '';
  const cleanLib = String(libName || '').trim().toLowerCase().replace(/\s+/g, '');
  if (cleanLib) {
    const foldersRes = await requestUrl(`${cfg.jellyfinUrl}/Library/MediaFolders`, { allowPrivate: true, headers: authHeaders });
    const folders = JSON.parse(foldersRes.body || '{}').Items || [];
    const match = folders.find(f => (f.Name || '').toLowerCase().replace(/\s+/g, '') === cleanLib)
      || folders.find(f => (f.Name || '').toLowerCase().replace(/\s+/g, '').includes(cleanLib));
    if (match) parentParam = `&ParentId=${encodeURIComponent(match.Id)}`;
  }
  const endpoint = q
    ? `${cfg.jellyfinUrl}/Items?Recursive=true&IncludeItemTypes=Movie,Series,Episode,Video,MusicVideo&SearchTerm=${encodeURIComponent(q)}${parentParam}&Limit=12`
    : `${cfg.jellyfinUrl}/Items?Recursive=true&IncludeItemTypes=Movie,Series,Episode,Video,MusicVideo${parentParam}&SortBy=Random&Limit=12`;
  const r = await requestUrl(endpoint, { allowPrivate: true, headers: authHeaders });
  const parsed = JSON.parse(r.body || '{}');
  return (parsed.Items || []).map(it => ({
    id: it.Id,
    name: it.Name,
    type: it.Type,
    container: it.Container || 'mp4',
    streamUrl: `/api/integrations/jellyfin/stream?id=${encodeURIComponent(it.Id)}`
  }));
}

async function resolvePlayAction(cfg, query) {
  const items = await searchItems(cfg, query);
  return {
    type: 'jellyfin',
    query,
    items: items.map(it => ({
      id: `jf_${it.id}`,
      name: `🎬 ${it.name}`,
      type: 'video',
      url: it.streamUrl
    }))
  };
}

async function handleRoutes(req, res, urlObj, cfg) {
  if (urlObj.pathname === '/api/integrations/jellyfin/folders' && req.method === 'GET') {
    if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) return sendJson(res, 400, { error: 'Jellyfin nicht konfiguriert' }), true;
    try {
      const r = await requestUrl(`${cfg.jellyfinUrl}/Library/MediaFolders`, {
        allowPrivate: true,
        headers: { Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"` }
      });
      const folders = (JSON.parse(r.body || '{}').Items || []).map(f => ({ id: f.Id, name: f.Name }));
      return sendJson(res, 200, { folders }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (urlObj.pathname === '/api/integrations/jellyfin/search' && req.method === 'GET') {
    if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) return sendJson(res, 400, { error: 'Jellyfin nicht konfiguriert' }), true;
    const q = (urlObj.searchParams.get('q') || '').trim();
    const libName = (urlObj.searchParams.get('library') || '').trim();
    try {
      const items = await searchItems(cfg, q, libName);
      return sendJson(res, 200, { items }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (urlObj.pathname === '/api/integrations/jellyfin/stream' && req.method === 'GET') {
    const id = urlObj.searchParams.get('id') || '';
    if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey || !id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
      if (!res.headersSent) { res.writeHead(404); res.end('Not configured'); }
      return true;
    }
    const urlCheck = validateOutboundUrl(`${cfg.jellyfinUrl}/Videos/${encodeURIComponent(id)}/stream?static=true`, { allowPrivate: true });
    if (!urlCheck.ok) {
      if (!res.headersSent) { res.writeHead(400); res.end(urlCheck.error); }
      return true;
    }
    const target = urlCheck.url;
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
      if (!res.headersSent) res.writeHead(proxyRes.statusCode || 200, outHeaders);
      proxyRes.pipe(res);
    });
    pReq.on('error', () => {
      if (!res.headersSent) { res.writeHead(502); res.end('Jellyfin Stream error'); }
      else res.destroy();
    });
    res.on('close', () => pReq.destroy());
    pReq.end();
    return true;
  }

  return false;
}

async function getChatContext(cfg, promptText, history = []) {
  const t = String(promptText || '').toLowerCase();
  if (!cfg.jellyfinUrl || !cfg.jellyfinApiKey) return null;
  if (!/(jellyfin|jelly\s*finn|jelly\s*film|jenny\s*fin(?:den)?|navigon|videodatenbank|mediathek|musikvideo|musikvideos|film|filme\d*|serie|serien|ordner|genre|vorschlag|empfehl|gucken|schauen|abend)/i.test(t)) {
    return null;
  }

  const recentHistoryText = Array.isArray(history)
    ? history.slice(-4).map(m => String(m && m.text ? m.text : '')).join(' ').toLowerCase()
    : '';

  const normalizeFolderKey = (s) => String(s || '')
    .toLowerCase()
    .replace(/\beins\b/g, '1')
    .replace(/\bzwei\b/g, '2')
    .replace(/\bdrei\b/g, '3')
    .replace(/\bvier\b/g, '4')
    .replace(/\bfünf\b/g, '5')
    .replace(/[^a-z0-9äöüß]/g, '');

  try {
    const authHeaders = { Authorization: `MediaBrowser Token="${cfg.jellyfinApiKey}"` };
    const [fRes, gRes] = await Promise.all([
      requestUrl(`${cfg.jellyfinUrl}/Library/MediaFolders`, { allowPrivate: true, headers: authHeaders }),
      requestUrl(`${cfg.jellyfinUrl}/Genres?Recursive=true&Limit=30`, { allowPrivate: true, headers: authHeaders })
    ]);
    const folderObjects = (JSON.parse(fRes.body || '{}').Items || [])
      .map(f => ({ id: f.Id, name: f.Name }))
      .filter(f => f.id && f.name);
    const folders = folderObjects.map(f => f.name);
    const genres = (JSON.parse(gRes.body || '{}').Items || []).map(g => g.Name).filter(Boolean);
    const matchedGenre = genres.find(g => t.includes(g.toLowerCase()));

    const sortedFolders = [...folderObjects].sort((a, b) => b.name.length - a.name.length);
    const matchFolderIn = (text) => {
      const normText = normalizeFolderKey(text);
      const exact = sortedFolders.find(f => {
        const escaped = f.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'i').test(text)
          || normText.includes(normalizeFolderKey(f.name));
      });
      if (exact) return exact;
      if (/\b(erste[nr]?|1\.)\s+ordner\b/i.test(text) && folderObjects[0]) return folderObjects[0];
      if (/\b(zweite[nr]?|2\.)\s+ordner\b/i.test(text) && folderObjects[1]) return folderObjects[1];
      if (/\b(dritte[nr]?|3\.)\s+ordner\b/i.test(text) && folderObjects[2]) return folderObjects[2];
      return null;
    };

    let matchedFolder = null;
    if (/(ordner|verzeichnis|kategorie|mediathek)/i.test(t) || sortedFolders.some(f => f.name.toLowerCase() !== 'filme' && normalizeFolderKey(t).includes(normalizeFolderKey(f.name)))) {
      matchedFolder = matchFolderIn(t) || matchFolderIn(recentHistoryText);
    } else if (/(diesem ordner|im ordner|den ordner)/i.test(t)) {
      matchedFolder = matchFolderIn(recentHistoryText);
    }

    const parentParam = matchedFolder ? `&ParentId=${encodeURIComponent(matchedFolder.id)}` : '';
    const wantsNewest = /(neu|neuest|aktuell|zuletzt|frisch|latest|recent)/i.test(t);
    const folderTokens = matchedFolder ? new Set([normalizeFolderKey(matchedFolder.name), ...matchedFolder.name.toLowerCase().split(/\s+/)]) : new Set();
    const searchTerms = (matchedGenre || wantsNewest)
      ? []
      : extractJellyfinSearchTerms(promptText).filter(term => !folderTokens.has(normalizeFolderKey(term)));

    let items = [];
    if (searchTerms.length > 0) {
      const searchResponses = await Promise.all(
        searchTerms.map(term =>
          requestUrl(
            `${cfg.jellyfinUrl}/Items?Recursive=true${parentParam}&IncludeItemTypes=Movie,Series,Episode,Video,MusicVideo&SearchTerm=${encodeURIComponent(term)}&Fields=Overview,ProductionYear,Genres&Limit=8`,
            { allowPrivate: true, headers: authHeaders }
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
      const sortParam = wantsNewest ? 'SortBy=DateCreated&SortOrder=Descending' : 'SortBy=Random';
      const itemsUrl = matchedGenre
        ? `${cfg.jellyfinUrl}/Items?Recursive=true${parentParam}&IncludeItemTypes=Movie,Series,Episode,Video,MusicVideo&Genres=${encodeURIComponent(matchedGenre)}&Fields=Overview,ProductionYear,Genres&${sortParam}&Limit=10`
        : `${cfg.jellyfinUrl}/Items?Recursive=true${parentParam}&IncludeItemTypes=Movie,Series,Episode,Video,MusicVideo&Fields=Overview,ProductionYear,Genres&${sortParam}&Limit=10`;
      const iRes = await requestUrl(itemsUrl, { allowPrivate: true, headers: authHeaders });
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
        : (wantsNewest
          ? `Neueste Einträge (${scopeLabel})`
          : (searchTerms.length && items.length
            ? `Suchtreffer für "${searchTerms.join(', ')}" (${scopeLabel})`
            : `Zufällige Auswahl (${scopeLabel})`));
      return (
        `[JELLYFIN DATENBANK-ZUGRIFF LIVE]:\n` +
        `Ordner: ${folders.join(', ')}\n` +
        `Verfügbare Genres: ${genres.join(', ')}\n` +
        `${filterLabel}:\n${titles.length ? titles.join('\n') : '• Keine direkten Treffer gefunden.'}\n` +
        `(Berate den Nutzer anhand dieser echten Server-Daten. Du kannst ihm sagen, dass er jeden Titel direkt per „Mach den Film <Titel> an“ starten kann.)`
      );
    }
  } catch (e) {}
  return null;
}

module.exports = {
  id: 'jellyfin',
  playTag: 'PLAY_JELLYFIN',
  testConnection,
  handleRoutes,
  getChatContext,
  resolvePlayAction
};
