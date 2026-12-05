const http = require('http');
const https = require('https');
const net = require('net');

const DEFAULT_MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MB

function isMetadataHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'metadata.google.internal' || h === 'metadata' || h === '169.254.169.254') return true;
  if (h.startsWith('169.254.') || h.startsWith('::ffff:169.254.')) return true;
  return false;
}

function isPrivateOrLoopbackHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) {
    return true;
  }
  const ipType = net.isIP(h);
  if (ipType === 4) {
    const parts = h.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }
  if (ipType === 6) {
    if (h === '::1' || h === '::') return true;
    if (h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true;
    if (h.startsWith('::ffff:')) {
      return isPrivateOrLoopbackHost(h.slice(7));
    }
    return false;
  }
  return false;
}

/**
 * Validates outbound URLs against SSRF.
 * - Only http: and https: protocols are allowed.
 * - Cloud metadata hosts (169.254.169.254, metadata.google.internal) are always blocked.
 * - Private/loopback IPs are blocked by default; set allowPrivate=true only for explicit LAN homelab services.
 */
function validateOutboundUrl(rawUrl, { allowPrivate = false } = {}) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, error: `Unsicheres Protokoll nicht erlaubt: ${u.protocol}` };
    }
    if (isMetadataHost(u.hostname)) {
      return { ok: false, error: 'Ziel-Host (Metadata/Link-Local) ist blockiert' };
    }
    if (!allowPrivate && isPrivateOrLoopbackHost(u.hostname)) {
      return { ok: false, error: 'Lokale oder private Ziel-Adressen sind für diesen Dienst nicht erlaubt' };
    }
    return { ok: true, url: u };
  } catch (e) {
    return { ok: false, error: 'Ungültige URL' };
  }
}

function requestUrl(targetUrl, options = {}, bodyStr = null) {
  return new Promise((resolve, reject) => {
    const {
      allowPrivate = false,
      maxBytes = DEFAULT_MAX_RESPONSE_BYTES,
      ...httpOpts
    } = options || {};

    const check = validateOutboundUrl(targetUrl, { allowPrivate });
    if (!check.ok) {
      return reject(new Error(check.error));
    }

    try {
      const u = check.url;
      const lib = u.protocol === 'https:' ? https : http;
      let settled = false;
      const done = (fn, val) => {
        if (settled) return;
        settled = true;
        fn(val);
      };

      const req = lib.request(u, { timeout: 8000, ...httpOpts }, (res) => {
        const chunks = [];
        let totalBytes = 0;

        res.on('data', (chunk) => {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          totalBytes += buf.length;
          if (totalBytes > maxBytes) {
            res.destroy();
            req.destroy();
            return done(reject, new Error(`Antwort überschreitet Limit (${maxBytes} Bytes)`));
          }
          chunks.push(buf);
        });
        res.on('end', () => {
          done(resolve, {
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8')
          });
        });
        res.on('error', (err) => done(reject, err));
      });
      req.on('error', (err) => done(reject, err));
      req.on('timeout', () => {
        req.destroy();
        done(reject, new Error('Timeout'));
      });
      if (bodyStr) req.write(bodyStr);
      req.end();
    } catch (e) {
      reject(e);
    }
  });
}

function sendJson(res, status, data) {
  if (!res || res.headersSent || res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, res, maxBytes = 64 * 1024) {
  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;

    req.on('data', (chunk) => {
      if (aborted) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        aborted = true;
        sendJson(res, 413, { error: `Payload zu groß (max. ${Math.round(maxBytes / 1024)} KB)` });
        req.destroy();
        return resolve({ ok: false });
      }
      chunks.push(buf);
    });

    req.on('error', (err) => {
      if (aborted) return;
      aborted = true;
      sendJson(res, 400, { error: err.message || 'Request-Fehler' });
      resolve({ ok: false });
    });

    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const data = JSON.parse(raw || '{}');
        resolve({ ok: true, data });
      } catch (err) {
        sendJson(res, 400, { error: 'Ungültiges JSON: ' + err.message });
        resolve({ ok: false });
      }
    });
  });
}

const COMMON_STOPWORDS = new Set([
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
  'ja', 'nein', 'okay', 'ok', 'ah', 'oh', 'hey', 'hi', 'hallo'
]);

module.exports = {
  requestUrl,
  sendJson,
  readJsonBody,
  validateOutboundUrl,
  isPrivateOrLoopbackHost,
  isMetadataHost,
  DEFAULT_MAX_RESPONSE_BYTES,
  COMMON_STOPWORDS
};
