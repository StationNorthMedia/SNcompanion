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
    .replace(/\b(?:die\s+|den\s+|der\s+|das\s+)?(?:d-?u-?n-?s(?:-?nummer)?|dun\s*&?\s*bradstreet|eintrag|daten|geschäftsführer|boss|leitung|principal|struktur|handelsregister|infos?|nummer)\b/ig, ' ')
    .replace(/\b(?:mir|mal|bitte|und|von|für|zu|über|bei|raus|raussuchen|herausfinden|nachschlagen|suchen|zeigen|gib)\b/ig, ' ')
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

// 2. D&B Business Directory + Register-Websuche (ohne API-Key)
async function queryDnbWeb(entityName) {
  const queries = [
    `site:dnb.com/business-directory "${entityName}"`,
    `"${entityName}" ("D-U-N-S" OR "Principal" OR "Geschäftsführer" OR "Handelsregister")`
  ];
  const results = [];
  const seen = new Set();

  for (const q of queries) {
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

      for (let i = 0; i < links.length && results.length < 6; i++) {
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
  }
  return results;
}

async function lookupEntity(entityName) {
  const [gleif, dnbWeb] = await Promise.all([
    queryGleif(entityName),
    queryDnbWeb(entityName)
  ]);
  return { query: entityName, gleif, dnbWeb };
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
    if (!data.gleif.length && !data.dnbWeb.length) return null;

    const lines = [`[D-U-N-S & REGISTER-LOOKUP LIVE für "${entity}"]:`];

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
