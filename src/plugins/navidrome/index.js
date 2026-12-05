const http = require('http');
const https = require('https');
const crypto = require('crypto');
const { requestUrl, sendJson, validateOutboundUrl, COMMON_STOPWORDS } = require('../http_client');

const NAVIDROME_STOPWORDS = new Set([
  ...COMMON_STOPWORDS,
  'navidrome', 'musik', 'album', 'alben', 'song', 'songs', 'lied', 'lieder', 'track', 'tracks',
  'künstler', 'künstlerin', 'artist', 'artists', 'interpret', 'band', 'speicher', 'playlist',
  'hören', 'spiel', 'spiele', 'abspielen', 'hip', 'hop', 'rap', 'soul', 'jazz', 'rock', 'pop'
]);

function buildSubsonicAuth(user, password) {
  const pass = String(password || '').trim();
  if (pass.startsWith('nds_')) {
    return `apiKey=${encodeURIComponent(pass)}&v=1.16.1&c=SNCompanion&f=json`;
  }
  const salt = crypto.randomBytes(4).toString('hex');
  const token = crypto.createHash('md5').update(`${pass}${salt}`).digest('hex');
  return `u=${encodeURIComponent(user)}&t=${token}&s=${salt}&v=1.16.1&c=SNCompanion&f=json`;
}

async function testConnection(cfg) {
  if (!cfg.navidromeUrl || !cfg.navidromeUser) {
    return { ok: false, message: 'Navidrome URL oder User fehlt' };
  }
  const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
  const r = await requestUrl(`${cfg.navidromeUrl}/rest/ping.view?${auth}`, { allowPrivate: true });
  const ok = r.status === 200 && r.body.includes('"status":"ok"');
  return { ok, message: ok ? 'Navidrome / Subsonic API verbunden!' : `Fehler: HTTP ${r.status}` };
}

async function searchSongs(cfg, q = '') {
  if (!cfg.navidromeUrl || !cfg.navidromeUser) return [];
  const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
  const r = await requestUrl(`${cfg.navidromeUrl}/rest/search3.view?${auth}&query=${encodeURIComponent(q)}&songCount=12`, { allowPrivate: true });
  const parsed = JSON.parse(r.body || '{}');
  return (parsed['subsonic-response']?.searchResult3?.song || []).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist || '',
    album: s.album || '',
    streamUrl: `/api/integrations/navidrome/stream?id=${encodeURIComponent(s.id)}`
  }));
}

async function resolvePlayAction(cfg, query) {
  const songs = await searchSongs(cfg, query);
  return {
    type: 'navidrome',
    query,
    items: songs.map(s => ({
      id: `nav_${s.id}`,
      name: `🎵 ${s.artist ? s.artist + ' – ' : ''}${s.title}`,
      type: 'radio',
      url: s.streamUrl
    }))
  };
}

async function handleRoutes(req, res, urlObj, cfg) {
  if (urlObj.pathname === '/api/integrations/navidrome/search' && req.method === 'GET') {
    if (!cfg.navidromeUrl || !cfg.navidromeUser) return sendJson(res, 400, { error: 'Navidrome nicht konfiguriert' }), true;
    const q = urlObj.searchParams.get('q') || '';
    try {
      const songs = await searchSongs(cfg, q);
      return sendJson(res, 200, { songs }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (urlObj.pathname === '/api/integrations/navidrome/stream' && req.method === 'GET') {
    const id = urlObj.searchParams.get('id') || '';
    if (!cfg.navidromeUrl || !id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
      if (!res.headersSent) { res.writeHead(404); res.end('Not configured'); }
      return true;
    }
    const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
    const urlCheck = validateOutboundUrl(`${cfg.navidromeUrl}/rest/stream.view?${auth}&id=${encodeURIComponent(id)}`, { allowPrivate: true });
    if (!urlCheck.ok) {
      if (!res.headersSent) { res.writeHead(400); res.end(urlCheck.error); }
      return true;
    }
    const target = urlCheck.url;
    const lib = target.protocol === 'https:' ? https : http;
    const pReq = lib.get(target, (proxyRes) => {
      if (!res.headersSent) {
        res.writeHead(proxyRes.statusCode || 200, {
          'Content-Type': proxyRes.headers['content-type'] || 'audio/mpeg',
          'Access-Control-Allow-Origin': '*'
        });
      }
      proxyRes.pipe(res);
    });
    pReq.on('error', () => {
      if (!res.headersSent) { res.writeHead(502); res.end('Stream error'); }
      else res.destroy();
    });
    res.on('close', () => pReq.destroy());
    return true;
  }

  return false;
}

async function getChatContext(cfg, promptText) {
  const t = String(promptText || '').toLowerCase();
  if (!cfg.navidromeUrl || !cfg.navidromeUser) return null;
  if (!/(navidrome|musik|album|alben|genre|song|songs|lied|lieder|track|tracks|künstler|künstlerin|artist|interpret|band|speicher|mediathek|playlist|hören|hip\s*hop|rap|soul|r&b|jazz|rock|pop|electronic|house|metal|reggae|schlager)/i.test(t)) {
    return null;
  }

  try {
    const auth = buildSubsonicAuth(cfg.navidromeUser, cfg.navidromePassword || '');
    const gRes = await requestUrl(`${cfg.navidromeUrl}/rest/getGenres.view?${auth}`, { allowPrivate: true });
    const allGenres = (JSON.parse(gRes.body || '{}')['subsonic-response']?.genres?.genre || [])
      .map(g => g.value)
      .filter(Boolean);
    const genres = allGenres.slice(0, 25);
    const matchedGenre = [...allGenres]
      .sort((a, b) => b.length - a.length)
      .find(g => t.includes(g.toLowerCase()));

    const rawWords = String(promptText || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s&-]/gu, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2 && !NAVIDROME_STOPWORDS.has(w) && !(matchedGenre && matchedGenre.toLowerCase().split(/\s+/).includes(w)));
    const searchQueries = [];
    if (rawWords.length >= 2) searchQueries.push(rawWords.slice(0, 3).join(' '));
    for (const w of rawWords.slice(0, 3)) {
      if (w.length >= 3 && !searchQueries.includes(w)) searchQueries.push(w);
    }

    const reqs = [];
    if (matchedGenre) {
      reqs.push(
        requestUrl(`${cfg.navidromeUrl}/rest/getAlbumList2.view?${auth}&type=byGenre&genre=${encodeURIComponent(matchedGenre)}&size=12`, { allowPrivate: true })
          .then(r => ({ kind: 'genreAlbums', data: JSON.parse(r.body || '{}')['subsonic-response']?.albumList2?.album || [] }))
          .catch(() => ({ kind: 'genreAlbums', data: [] }))
      );
    }
    for (const q of searchQueries.slice(0, 2)) {
      reqs.push(
        requestUrl(`${cfg.navidromeUrl}/rest/search3.view?${auth}&query=${encodeURIComponent(q)}&artistCount=6&albumCount=8&songCount=12`, { allowPrivate: true })
          .then(r => ({ kind: 'search', data: JSON.parse(r.body || '{}')['subsonic-response']?.searchResult3 || {} }))
          .catch(() => ({ kind: 'search', data: {} }))
      );
    }
    if (!matchedGenre && searchQueries.length === 0) {
      reqs.push(
        requestUrl(`${cfg.navidromeUrl}/rest/getAlbumList2.view?${auth}&type=random&size=10`, { allowPrivate: true })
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
      return lines.join('\n');
    }
  } catch (e) {}
  return null;
}

module.exports = {
  id: 'navidrome',
  playTag: 'PLAY_NAVIDROME',
  buildSubsonicAuth,
  testConnection,
  handleRoutes,
  getChatContext,
  resolvePlayAction
};
