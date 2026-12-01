const { requestUrl } = require('../http_client');

async function fetchWeatherSummary(city) {
  if (!city) return null;
  const geo = await requestUrl(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=de`);
  const gJson = JSON.parse(geo.body || '{}');
  const place = gJson.results?.[0];
  if (!place) return null;
  const wx = await requestUrl(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
  );
  const wJson = JSON.parse(wx.body || '{}');
  const cur = wJson.current;
  if (!cur) return null;
  return `${place.name} (${place.country_code || ''}): ${cur.temperature_2m}°C (gefühlt ${cur.apparent_temperature}°C), Wind ${cur.wind_speed_10m} km/h, Min/Max ${wJson.daily?.temperature_2m_min?.[0]}°C / ${wJson.daily?.temperature_2m_max?.[0]}°C.`;
}

async function testConnection(cfg) {
  const info = await fetchWeatherSummary(cfg.weatherCity);
  return info ? { ok: true, message: info } : { ok: false, message: 'Stadt nicht gefunden' };
}

async function getChatContext(cfg, promptText) {
  const t = String(promptText || '').toLowerCase();
  if (!cfg.weatherCity || !/(wetter|weather|temperatur|regen|regnet|sonne|kalt|warm|forecast|briefing)/i.test(t)) {
    return null;
  }
  try {
    const w = await fetchWeatherSummary(cfg.weatherCity);
    return w ? `[AKTUELLES WETTER FÜR ${cfg.weatherCity.toUpperCase()}]: ${w}` : null;
  } catch (e) {
    return null;
  }
}

module.exports = {
  id: 'weather',
  fetchWeatherSummary,
  testConnection,
  getChatContext
};
