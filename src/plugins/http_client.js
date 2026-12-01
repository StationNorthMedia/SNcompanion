const http = require('http');
const https = require('https');

function requestUrl(targetUrl, options = {}, bodyStr = null) {
  return new Promise((resolve, reject) => {
    try {
      const u = new URL(targetUrl);
      const lib = u.protocol === 'https:' ? https : http;
      const req = lib.request(u, { timeout: 8000, ...options }, (res) => {
        let data = '';
        res.on('data', d => { data += d; });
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

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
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
  COMMON_STOPWORDS
};
