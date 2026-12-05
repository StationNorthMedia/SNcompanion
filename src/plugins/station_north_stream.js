const https = require('https');

const M3U_URL = 'https://station-north.net/play.m3u';
const IPTV_M3U_URL = 'https://tv.station-north.net/iptv/channels.m3u';
const FALLBACK_CHANNELS = [
  {
    id: 'manjaro-lounge',
    name: 'STATION NORTH RADIO - Manjaro Lounge (Live)',
    type: 'radio',
    logo: 'https://station-north.net/img/logo.png',
    url: 'https://radio.station-north.net/live.mp3'
  },
  {
    id: 'devran',
    name: 'SN - DEVRAN Restaurant (Radio)',
    type: 'radio',
    logo: 'https://station-north.net/img/logo.png',
    url: 'https://radio.station-north.net/devran.mp3'
  },
  {
    id: 'sn-tv',
    name: 'STATION NORTH TV (Live)',
    type: 'tv',
    logo: 'https://station-north.net/img/logo.png',
    url: 'https://tv.station-north.net/iptv/channel/1.m3u8?mode=segmenter'
  }
];

let cachedChannels = null;
let cacheTimestamp = 0;

function parseM3U(text) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const channels = [];
  let current = null;
  for (const line of lines) {
    if (line.startsWith('#EXTINF')) {
      const idMatch = line.match(/tvg-id="([^"]+)"/i);
      const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
      const isRadio = /radio="true"/i.test(line);
      const namePart = line.includes(',') ? line.split(',').slice(1).join(',').trim() : 'Station North';
      current = {
        id: idMatch ? idMatch[1] : `ch_${channels.length + 1}`,
        name: namePart,
        type: isRadio ? 'radio' : 'tv',
        logo: logoMatch ? logoMatch[1] : ''
      };
    } else if (!line.startsWith('#') && current) {
      current.url = line;
      channels.push(current);
      current = null;
    }
  }
  return channels;
}

function fetchM3U(targetUrl = M3U_URL) {
  return new Promise((resolve) => {
    const req = https.get(targetUrl, { timeout: 5000 }, (res) => {
      if (res.statusCode !== 200) return resolve(null);
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        const parsed = parseM3U(body);
        resolve(parsed.length ? parsed : null);
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

async function handleStationNorthStreamRoutes(req, res) {
  if (req.url !== '/api/plugins/station_north/channels' || req.method !== 'GET') return false;

  const now = Date.now();
  if (!cachedChannels || now - cacheTimestamp > 5 * 60 * 1000) {
    const [radioList, iptvList] = await Promise.all([
      fetchM3U(M3U_URL),
      fetchM3U(IPTV_M3U_URL)
    ]);
    const baseRadios = (radioList || FALLBACK_CHANNELS).filter(c => c.type === 'radio');
    const tvChannels = (iptvList && iptvList.length)
      ? iptvList.map(c => ({ ...c, type: 'tv' }))
      : FALLBACK_CHANNELS.filter(c => c.type === 'tv');
    cachedChannels = [...baseRadios, ...tvChannels];
    cacheTimestamp = now;
  }

  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify({ channels: cachedChannels }));
  return true;
}

module.exports = { handleStationNorthStreamRoutes };
