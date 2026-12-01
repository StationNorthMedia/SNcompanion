const { requestUrl } = require('../http_client');

function parseIcalEvents(icsText) {
  const lines = String(icsText || '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const events = [];
  let cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') cur = {};
    else if (line === 'END:VEVENT' && cur) {
      if (cur.summary && cur.dtstart) events.push(cur);
      cur = null;
    } else if (cur) {
      if (line.startsWith('SUMMARY:')) cur.summary = line.slice(8).trim();
      else if (line.startsWith('DTSTART')) cur.dtstart = line.split(':').slice(1).join(':').trim();
    }
  }
  const todayPrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  return events
    .filter(e => e.dtstart.startsWith(todayPrefix) || e.dtstart.startsWith(tomorrow))
    .slice(0, 8)
    .map(e => `${e.dtstart.slice(0, 8)} ${e.dtstart.includes('T') ? e.dtstart.slice(9, 13).replace(/(\d{2})(\d{2})/, '$1:$2') : 'Ganztägig'}: ${e.summary}`);
}

async function fetchCalendarSummary(icalUrl) {
  if (!icalUrl) return [];
  const res = await requestUrl(icalUrl);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return parseIcalEvents(res.body);
}

async function testConnection(cfg) {
  const ev = await fetchCalendarSummary(cfg.icalUrl);
  return { ok: true, message: `Kalender OK (${ev.length} Termine heute/morgen)` };
}

async function getChatContext(cfg, promptText) {
  const t = String(promptText || '').toLowerCase();
  if (!cfg.icalUrl || !/(kalender|termin|termine|heute|morgen|schedule|calendar|event|briefing)/i.test(t)) {
    return null;
  }
  try {
    const evs = await fetchCalendarSummary(cfg.icalUrl);
    return evs.length
      ? `[KALENDER-TERMINE HEUTE/MORGEN]:\n${evs.map(e => '- ' + e).join('\n')}`
      : '[KALENDER-TERMINE HEUTE/MORGEN]: Keine Termine eingetragen.';
  } catch (e) {
    return null;
  }
}

module.exports = {
  id: 'ical',
  fetchCalendarSummary,
  testConnection,
  getChatContext
};
