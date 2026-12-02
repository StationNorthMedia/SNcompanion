const { requestUrl, sendJson } = require('../http_client');

const DUNS_TRIGGER_RE = /(d-?u-?n-?s|dun\s*&?\s*bradstreet|upik|handelsregister|geschäftsführer|principal|behördenstruktur|firmenstruktur|registerauszug|steuernummer|hrb\b|hra\b)/i;

function decodeHtml(str) {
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
  const href = decodeHtml(rawHref);
  try {
    const full = href.startsWith('//') ? `https:${href}` : href;
    const u = new URL(full);
    const uddg = u.searchParams.get('uddg');
    return uddg ? decodeURIComponent(uddg) : full;
  } catch (e) {
    return href;
  }
}

function extractEntityQuery(promptText) {
  let q = String(promptText || '').trim();
  q = q
    .replace(/^(?:kannst\s+du\s+mir\s+|wer\s+ist\s+(?:der\s+|die\s+)?|was\s+ist\s+|bitte\s+|such(?:e|en)?\s+(?:mal\s+)?|prüf(?:e|en)?\s+|check(?:e|en)?\s+)/i, '')
    .replace(/\b(?:die\s+|den\s+|der\s+|das\s+)?(?:d-?u-?n-?s(?:-?nummer)?|dun\s*&?\s*bradstreet|eintrag|daten|geschäftsführer|boss|leitung|principal|behördenstruktur|firmenstruktur|struktur|handelsregister|registerauszug|infos?|nummer)\b/ig, ' ')
    .replace(/\b(?:mir|mal|bitte|und|oder|aus|von|für|zu|über|bei|raus|raussuchen|herausfinden|nachschlagen|suchen|zeigen|gib)\b/ig, ' ')
    .replace(/[?!.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return q;
}

// 1. Kostenlose GLEIF API (Global Legal Entity Identifier Foundation) – liefert offizielle Rechtsform, Leitung, Mutter/Tochter
async function queryGleif(entityName) {
  try {
    const url = `https://api.gleif.org/api/v1/lei-records?filter[fulltext]=${encodeURIComponent(entityName)}&page[size]=5`;
    const res = await requestUrl(url, {
      headers: { Accept: 'application/vnd.api+json', 'User-Agent': 'SNCompanion/1.0' }
    });
    const json = JSON.parse(res.body || '{}');
    const records = json.data || [];
    return records.map(r => {
      const attr = r.attributes || {};
      const ent = attr.entity || {};
      const addr = ent.legalAddress || {};
      const reg = ent.registeredAt || {};
      return {
        source: 'GLEIF',
        lei: attr.lei,
        legalName: ent.legalName?.name || '',
        legalForm: ent.legalForm?.id || '',
        status: ent.status || '',
        registryId: reg.other || reg.id || '',
        registrationNumber: ent.registeredAs || '',
        address: [
          ...(addr.addressLines || []),
          `${addr.postalCode || ''} ${addr.city || ''}`.trim(),
          addr.country || ''
        ].filter(Boolean).join(', ')
      };
    });
  } catch (e) {
    return [];
  }
}

// 2. Wikipedia Infobox Lookup (Leitung, Geschäftsführer, Präsident, Rechtsform, Eigentümer)
function cleanWikiValue(val) {
  return String(val || '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\{\{DEU\}\}/gi, 'Deutschland')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/^\s*[*•]\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function queryWikipedia(entityName) {
  try {
    const searchUrl = `https://de.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(entityName)}&srlimit=1&format=json`;
    const sRes = await requestUrl(searchUrl, { headers: { 'User-Agent': 'SNCompanion/1.0' } });
    const hit = JSON.parse(sRes.body || '{}').query?.search?.[0];
    if (!hit) return null;

    const revUrl = `https://de.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvsection=0&titles=${encodeURIComponent(hit.title)}&format=json`;
    const rRes = await requestUrl(revUrl, { headers: { 'User-Agent': 'SNCompanion/1.0' } });
    const pages = JSON.parse(rRes.body || '{}').query?.pages || {};
    const page = Object.values(pages)[0];
    const wikitext = page?.revisions?.[0]?.['*'] || '';
    if (!wikitext) return null;

    const fields = {};
    const wanted = /^(Name|Rechtsform|Sitz|Leitung|Geschäftsführung|Geschäftsführer|Präsident|Vorstand|Eigentümer|Unternehmensform|Behördenleitung|Mitarbeiterzahl)$/i;
    for (const line of wikitext.split('\n')) {
      const m = line.match(/^\|\s*([A-Za-zÄÖÜäöüß_-]+)\s*=\s*(.+)$/);
      if (m && wanted.test(m[1])) {
        const cleaned = cleanWikiValue(m[2]);
        if (cleaned) fields[m[1]] = cleaned;
      }
    }
    return {
      title: hit.title,
      url: `https://de.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, '_'))}`,
      fields
    };
  } catch (e) {
    return null;
  }
}

// 3. D&B / Register-Websuche (einzelne saubere Query ohne site:-Operator gegen 202-Rate-Limit)
async function queryDnbWeb(entityName) {
  const results = [];
  const seen = new Set();
  const q = `"${entityName}" D-U-N-S Geschäftsführer`;

  try {
    const res = await requestUrl(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8'
      }
    });
    const html = res.body || '';
    const links = [...html.matchAll(/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
    const snippets = [...html.matchAll(/<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi)];

    for (let i = 0; i < links.length && results.length < 5; i++) {
      const url = decodeDdgUrl(links[i][1]);
      const title = decodeHtml(links[i][2]);
      const snippet = snippets[i] ? decodeHtml(snippets[i][1]) : '';
      if (url && !seen.has(url) && /^https?:\/\//i.test(url) && !/duckduckgo\.com\/y\.js|bing\.com\/aclick/i.test(url)) {
        seen.add(url);
        const dunsMatch = `${title} ${snippet}`.match(/\b(\d{2}-\d{3}-\d{4}|\d{9})\b/);
        results.push({
          title,
          url,
          snippet,
          detectedDuns: dunsMatch ? dunsMatch[1] : null
        });
      }
    }
  } catch (e) {}
  return results;
}

async function lookupEntity(entityName) {
  const [gleif, wiki, dnbWeb] = await Promise.all([
    queryGleif(entityName),
    queryWikipedia(entityName),
    queryDnbWeb(entityName)
  ]);
  return { query: entityName, gleif, wiki, dnbWeb };
}

async function handleRoutes(req, res, urlObj) {
  if (urlObj.pathname === '/api/integrations/duns/lookup' && req.method === 'GET') {
    const q = (urlObj.searchParams.get('q') || '').trim();
    if (!q) return sendJson(res, 400, { error: 'Suchbegriff (Firma/Behörde) fehlt' }), true;
    try {
      const data = await lookupEntity(q);
      return sendJson(res, 200, data), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }
  return false;
}

async function getChatContext(cfg, promptText) {
  const t = String(promptText || '');
  if (!DUNS_TRIGGER_RE.test(t)) return null;

  const entity = extractEntityQuery(t);
  if (!entity || entity.length < 2) return null;

  try {
    const data = await lookupEntity(entity);
    const hasWiki = Boolean(data.wiki && Object.keys(data.wiki.fields || {}).length);
    if (!data.gleif.length && !hasWiki && !data.dnbWeb.length) return null;

    const lines = [`[D-U-N-S & REGISTER-LOOKUP LIVE für "${entity}"]:`];

    if (hasWiki) {
      lines.push(`Leitung & Struktur (${data.wiki.title} – ${data.wiki.url}):`);
      for (const [k, v] of Object.entries(data.wiki.fields)) {
        lines.push(`• ${k}: ${v}`);
      }
    }

    if (data.gleif.length) {
      lines.push('Offizielle Register-/LEI-Treffer:');
      for (const g of data.gleif) {
        lines.push(`• ${g.legalName} | Status: ${g.status} | Reg-Nr: ${g.registrationNumber || 'k.A.'} | Adresse: ${g.address}`);
      }
    }

    if (data.dnbWeb.length) {
      lines.push('Dun & Bradstreet / Verzeichnis-Treffer:');
      for (const w of data.dnbWeb) {
        const dunsTag = w.detectedDuns ? ` [D-U-N-S: ${w.detectedDuns}]` : '';
        lines.push(`• ${w.title}${dunsTag}\n  URL: ${w.url}${w.snippet ? `\n  Details: ${w.snippet}` : ''}`);
      }
    }

    lines.push('(Fasse gefundene D-U-N-S-Nummern, eingetragene Leitungspersonen/Principals, Adressen und Verknüpfungen direkt und ungeschönt zusammen.)');
    return lines.join('\n');
  } catch (e) {
    return null;
  }
}

module.exports = {
  id: 'duns_lookup',
  lookupEntity,
  handleRoutes,
  getChatContext
};
