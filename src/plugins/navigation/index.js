const { requestUrl, sendJson } = require('../http_client');

const NAV_TRIGGER_RE = /(navigier|navigation|navi\b|route|wegbeschreibung|(?:fahr(?:e|en)?|bring\s+mich|wie\s+komme\s+ich|möchte\s+(?:gerne\s+)?|will\s+)\s*(?:mich\s+)?(?:nach|zu|zum|zur))/i;

function extractOriginFromText(text) {
  const m = String(text || '').match(/\bich\s+(?:bin|stehe|sitze|starte)\s+(?:gerade\s+)?in\s+(.+?)(?:\s+und\s+(?:möchte|will|fahr|muss)|[,.!?]|$)/i);
  if (!m) return null;
  return m[1].replace(/\b(?:in\s+der|am|an\s+der|auf\s+der)\b/ig, ' ').replace(/\s+/g, ' ').trim();
}

function extractDestinationQuery(promptText) {
  let q = String(promptText || '').trim();
  const afterGoal = q.match(/(?:möchte|will|fahr(?:e|en)?|bring(?:e|en)?\s+mich|navigier(?:e|en)?\s+mich|wie\s+komme\s+ich)\s+(?:gerade\s+|gerne\s+)?(?:nach|zu|zum|zur)\s+(.+)$/i);
  if (afterGoal) {
    q = afterGoal[1];
  } else {
    q = q.replace(/^(?:ja|okay|ok|bitte)[,.\s]+/i, '');
    q = q.replace(/^(?:kannst\s+du\s+mich\s+|bitte\s+)?(?:navigier(?:e|en)?|fahr(?:e|en)?|bring(?:e|en)?)\s+(?:mich\s+)?(?:bitte\s+)?/i, '');
    q = q.replace(/^(?:wie\s+komme\s+ich\s+|route\s+|wegbeschreibung\s+)/i, '');
    q = q.replace(/^(?:nach|zu|zum|zur|in\s+richtung)\s+/i, '');
  }
  q = q.replace(/\b(?:bitte|mal|jetzt|schnell|als\s+route|navigieren\??)\b/ig, ' ');
  q = q.replace(/[.!?]+$/g, '').replace(/\s+/g, ' ').trim();
  if (/^(?:dahin|dorthin|da\s*hin|hin)$/i.test(q) || /\b(?:dahin|dorthin|da\s*hin)\b/i.test(q)) return '';
  return q;
}

function buildSearchCandidates(rawQuery) {
  const cleaned = String(rawQuery || '')
    .replace(/rewecenter/ig, 'Rewe Center')
    .replace(/\s+/g, ' ')
    .trim();
  const candidates = [];
  const push = (v) => {
    const s = String(v || '').replace(/\s+/g, ' ').trim();
    if (s && !candidates.includes(s)) candidates.push(s);
  };

  // Case A: "Bonn Beuel zum Rewe Center" -> place + POI
  const placeToPoi = cleaned.match(/^(.+?)\s+(?:zum|zur|zu|beim|bei|ins|in\s+den|in\s+die|an\s+der)\s+(.+)$/i);
  // Case B: "Rewe Center nach Bonn-Beuel" -> POI + place
  const poiToPlace = cleaned.match(/^(.+?)\s+(?:nach|in)\s+(.+)$/i);

  if (placeToPoi) {
    const place = placeToPoi[1].trim();
    const poi = placeToPoi[2].trim();
    const poiShort = poi.replace(/\b(center|markt|filiale|laden|shop)\b/ig, ' ').replace(/\s+/g, ' ').trim();
    push(`${poi}, ${place}`);
    if (poiShort && poiShort !== poi) push(`${poiShort} ${place}`);
    push(`${place} ${poi}`);
    push(place);
  } else if (poiToPlace) {
    const poi = poiToPlace[1].trim();
    const place = poiToPlace[2].trim();
    const poiShort = poi.replace(/\b(center|markt|filiale|laden|shop)\b/ig, ' ').replace(/\s+/g, ' ').trim();
    push(`${poi}, ${place}`);
    if (poiShort && poiShort !== poi) push(`${poiShort} ${place}`);
    push(`${place} ${poi}`);
    push(place);
  } else {
    push(cleaned);
    const noSuffix = cleaned.replace(/\b(center|markt|filiale|laden|shop)\b/ig, ' ').replace(/\s+/g, ' ').trim();
    if (noSuffix && noSuffix !== cleaned) push(noSuffix);
  }
  return candidates;
}

async function geocodeNominatim(query) {
  if (!query) return null;
  const candidates = buildSearchCandidates(query);
  for (const cand of candidates) {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&q=${encodeURIComponent(cand)}`;
    const res = await requestUrl(url, {
      headers: { 'User-Agent': 'SNCompanion/1.0 (https://github.com/StationNorthMedia/SNcompanion)' }
    });
    const list = JSON.parse(res.body || '[]');
    const hit = list[0];
    if (hit) {
      return {
        lat: parseFloat(hit.lat),
        lon: parseFloat(hit.lon),
        label: hit.display_name || cand,
        matchedQuery: cand
      };
    }
  }
  return null;
}

async function fetchOsrmRoute(origin, dest) {
  if (!origin || !Number.isFinite(origin.lat) || !Number.isFinite(origin.lon)) return null;
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${dest.lon},${dest.lat}?overview=false`;
    const res = await requestUrl(url, {
      headers: { 'User-Agent': 'SNCompanion/1.0' }
    });
    const data = JSON.parse(res.body || '{}');
    const route = data.routes && data.routes[0];
    if (!route) return null;
    return {
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      durationMin: Math.max(1, Math.round(route.duration / 60))
    };
  } catch (e) {
    return null;
  }
}

async function resolveNavigation(query, originCoords = null, originText = null) {
  const cleanQuery = extractDestinationQuery(query) || String(query || '').trim();
  const geo = await geocodeNominatim(cleanQuery);
  if (!geo) return null;

  let effectiveOrigin = originCoords;
  if ((!effectiveOrigin || !Number.isFinite(effectiveOrigin.lat)) && originText) {
    const originGeo = await geocodeNominatim(originText).catch(() => null);
    if (originGeo) effectiveOrigin = { lat: originGeo.lat, lon: originGeo.lon };
  }

  const route = await fetchOsrmRoute(effectiveOrigin, geo);
  const pad = 0.008;
  const bbox = `${(geo.lon - pad).toFixed(5)},${(geo.lat - pad).toFixed(5)},${(geo.lon + pad).toFixed(5)},${(geo.lat + pad).toFixed(5)}`;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${geo.lat},${geo.lon}`;
  const osmLinkUrl = `https://www.openstreetmap.org/?mlat=${geo.lat}&mlon=${geo.lon}#map=16/${geo.lat}/${geo.lon}`;

  const originParam = (effectiveOrigin && Number.isFinite(effectiveOrigin.lat) && Number.isFinite(effectiveOrigin.lon))
    ? `&origin=${effectiveOrigin.lat},${effectiveOrigin.lon}`
    : '';
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1${originParam}&destination=${geo.lat},${geo.lon}&travelmode=driving`;

  return {
    query: cleanQuery,
    label: geo.label,
    lat: geo.lat,
    lon: geo.lon,
    distanceKm: route ? route.distanceKm : null,
    durationMin: route ? route.durationMin : null,
    osmEmbedUrl,
    osmLinkUrl,
    googleMapsUrl
  };
}

async function handleRoutes(req, res, urlObj) {
  if (urlObj.pathname === '/api/integrations/navigation/resolve' && req.method === 'GET') {
    const q = (urlObj.searchParams.get('q') || '').trim();
    const lat = parseFloat(urlObj.searchParams.get('lat'));
    const lon = parseFloat(urlObj.searchParams.get('lon'));
    const origin = (Number.isFinite(lat) && Number.isFinite(lon)) ? { lat, lon } : null;
    if (!q) return sendJson(res, 400, { error: 'Ziel fehlt' }), true;
    try {
      const nav = await resolveNavigation(q, origin);
      if (!nav) return sendJson(res, 404, { error: 'Ziel auf OpenStreetMap nicht gefunden' }), true;
      return sendJson(res, 200, { navigation: nav }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }
  return false;
}

async function getChatContext(cfg, promptText, history = [], extra = {}) {
  const recentHistory = Array.isArray(history) ? history.slice(-4) : [];
  const historyText = recentHistory.map(m => String(m && m.text ? m.text : '')).join(' ');
  const isFollowUpNav = NAV_TRIGGER_RE.test(historyText) && /^(?:ja|zum|zur|nach)\b/i.test(String(promptText || '').trim());

  if (!NAV_TRIGGER_RE.test(String(promptText || '')) && !isFollowUpNav) return null;

  let query = extractDestinationQuery(promptText);
  let originText = extractOriginFromText(promptText);

  if (!query || !originText) {
    for (const m of [...recentHistory].reverse()) {
      if (m && m.role === 'user' && m.text) {
        if (!query) query = extractDestinationQuery(m.text);
        if (!originText) originText = extractOriginFromText(m.text);
      }
    }
  }
  if (!query) return null;

  try {
    const nav = await resolveNavigation(query, extra.coords || null, originText);
    if (!nav) {
      return `[NAVIGATION OPENSTREETMAP]: Für "${query}" wurde kein eindeutiger Ort gefunden. Frage den Nutzer kurz nach einer genaueren Adresse oder Stadt.`;
    }
    if (extra && typeof extra === 'object') {
      extra.resolvedNav = nav;
    }
    const routeLine = (nav.distanceKm !== null && nav.durationMin !== null)
      ? `Entfernung ab Startpunkt: ca. ${nav.distanceKm} km (~${nav.durationMin} Min Fahrt).`
      : 'Hinweis: Aktueller GPS-Standort lag nicht vor (Ziel wird direkt auf der Karte markiert).';
    return (
      `[NAVIGATION OPENSTREETMAP LIVE]:\n` +
      `Gefundenes Ziel: ${nav.label}\n` +
      `Koordinaten: ${nav.lat}, ${nav.lon}\n` +
      `${routeLine}\n` +
      `Die OpenStreetMap-Karte wird automatisch im Chat eingeblendet.\n` +
      `WICHTIG: Nenne kurz das gefundene Ziel (und falls vorhanden Entfernung/Fahrzeit), frage den Nutzer genau: „Soll ich dich an meinen Kollegen von Google weiterreichen, welcher als dein Copilot dich navigiert?“ und hänge am Ende zusätzlich das Tag [NAVIGATE:${nav.query}] an.`
    );
  } catch (e) {
    return null;
  }
}

module.exports = {
  id: 'navigation',
  NAV_TRIGGER_RE,
  resolveNavigation,
  handleRoutes,
  getChatContext
};
