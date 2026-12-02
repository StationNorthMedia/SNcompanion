const { requestUrl, sendJson } = require('../http_client');

const WEBSEARCH_TRIGGER_RE = /(webseite|website|homepage|internetseite|\blink\b|\burl\b|\badresse\b|google|recherchier|raussuchen|herausfinden|öffnungszeiten|telefonnummer|kontakt|nachrichten|\bnews\b|such(?:e|en)?\s+(?:mal\s+)?(?:im\s+netz|online|im\s+internet|nach)|was\s+kostet|aktuell(?:e|er|es)?\s+(?:preis|stand|infos?))/i;

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeDdgUrl(rawHref) {
  const href = decodeHtmlEntities(rawHref);
  try {
    const full = href.startsWith('//') ? `https:${href}` : href;
    const u = new URL(full);
    const uddg = u.searchParams.get('uddg');
    return uddg ? decodeURIComponent(uddg) : full;
  } catch (e) {
    return href;
  }
}

function extractSearchQuery(promptText, history = []) {
  let q = String(promptText || '').trim();
  const hasAnaphora = /\b(diesem|dieser|dieses|dazu|davon|darüber|dessen|deren|dem\s+shop|der\s+firma|dem\s+laden)\b/i.test(q);

  q = q
    .replace(/^(?:kannst|könntest|würdest)\s+du\s+mir\s+(?:bitte\s+)?/i, '')
    .replace(/\b(?:den\s+link\s+(?:zu\s+)?(?:der\s+)?|die\s+)?(?:webseite|website|homepage|internetseite|url|link|öffnungszeiten|telefonnummer|adresse|kontakt)\s*(?:von|zu|für|über)?\b/ig, ' ')
    .replace(/\b(?:diesem\s+shop|dieser\s+firma|diesem\s+laden|dieser\s+seite|dem\s+shop|raussuchen|herausfinden|recherchier(?:e|en)?|google(?:n)?|such(?:e|en)?|im\s+internet|im\s+netz|online|bitte|mal|mir|einmal)\b/ig, ' ')
    .replace(/[?!.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (q.length >= 3 && !hasAnaphora) return q;

  // Fallback to recent user context when referring to "diesem Shop" etc.
  const recentUsers = Array.isArray(history)
    ? [...history].reverse().filter(m => m && m.role === 'user' && m.text)
    : [];
  for (const m of recentUsers) {
    const candidate = String(m.text).replace(/[?!.]+$/g, '').trim();
    if (candidate.length >= 3 && !WEBSEARCH_TRIGGER_RE.test(candidate)) {
      return q ? `${candidate} ${q}`.trim() : candidate;
    }
  }
  return q;
}

async function searchWeb(query, limit = 5) {
  if (!query) return [];
  const res = await requestUrl(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8'
    }
  });
  const html = res.body || '';
  const links = [...html.matchAll(/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
  const snippets = [...html.matchAll(/<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi)];

  const results = [];
  for (let i = 0; i < links.length && results.length < limit; i++) {
    const url = decodeDdgUrl(links[i][1]);
    const title = decodeHtmlEntities(links[i][2]);
    const snippet = snippets[i] ? decodeHtmlEntities(snippets[i][1]) : '';
    if (url && title && /^https?:\/\//i.test(url) && !/duckduckgo\.com\/y\.js|bing\.com\/aclick/i.test(url)) {
      results.push({ title, url, snippet });
    }
  }
  return results;
}

async function handleRoutes(req, res, urlObj) {
  if (urlObj.pathname === '/api/integrations/websearch' && req.method === 'GET') {
    const q = (urlObj.searchParams.get('q') || '').trim();
    if (!q) return sendJson(res, 400, { error: 'Suchbegriff fehlt' }), true;
    try {
      const results = await searchWeb(q, 5);
      return sendJson(res, 200, { query: q, results }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }
  return false;
}

async function getChatContext(cfg, promptText, history = []) {
  const t = String(promptText || '').toLowerCase();
  if (!WEBSEARCH_TRIGGER_RE.test(t)) return null;
  if (/\b(jellyfin|navidrome)\b/i.test(t)) return null;

  const query = extractSearchQuery(promptText, history);
  if (!query || query.length < 3) return null;

  try {
    const hits = await searchWeb(query, 5);
    if (!hits.length) return null;
    const formatted = hits.map((h, idx) =>
      `${idx + 1}. ${h.title}\n   URL: ${h.url}${h.snippet ? `\n   Info: ${h.snippet}` : ''}`
    ).join('\n');
    return (
      `[WEBSUCHE LIVE (DUCKDUCKGO / WEB) für "${query}"]:\n` +
      `${formatted}\n` +
      `(Beantworte die Frage anhand dieser echten Suchergebnisse und gib dem Nutzer die passenden direkten URLs im Text mit an.)`
    );
  } catch (e) {
    return null;
  }
}

module.exports = {
  id: 'websearch',
  searchWeb,
  handleRoutes,
  getChatContext
};
