const fs = require('fs');
const path = require('path');
const { requestUrl, sendJson, readJsonBody, validateOutboundUrl } = require('../plugins/http_client');

const weatherPlugin = require('../plugins/weather');
const icalPlugin = require('../plugins/ical');
const jellyfinPlugin = require('../plugins/jellyfin');
const navidromePlugin = require('../plugins/navidrome');
const navigationPlugin = require('../plugins/navigation');
const websearchPlugin = require('../plugins/websearch');
const dunsPlugin = require('../plugins/duns_lookup');
const metubePlugin = require('../plugins/metube');

const INTEGRATION_PLUGINS = [
  weatherPlugin,
  icalPlugin,
  jellyfinPlugin,
  navidromePlugin,
  navigationPlugin,
  websearchPlugin,
  dunsPlugin,
  metubePlugin
];

function getStoreFile(storageDir) {
  const dir = path.join(storageDir, 'config');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'integrations.json');
}

function readAllIntegrations(storageDir) {
  const file = getStoreFile(storageDir);
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return {}; }
}

function getUserIntegrations(storageDir, sid) {
  const all = readAllIntegrations(storageDir);
  return all[sid || 'default'] || {};
}

function saveUserIntegrations(storageDir, sid, cfg) {
  const all = readAllIntegrations(storageDir);
  all[sid || 'default'] = cfg;
  fs.writeFileSync(getStoreFile(storageDir), JSON.stringify(all, null, 2), 'utf8');
}

function resolveSecretUpdate(incoming, previous) {
  if (incoming === undefined) return previous || '';
  const val = String(incoming);
  if (val === '') return '';
  if (val.includes('••')) return previous || '';
  return val.trim();
}

function resolveUrlUpdate(incoming, previous, { allowPrivate = false } = {}) {
  if (incoming === undefined) return previous || '';
  const raw = String(incoming).trim();
  if (raw === '') return '';
  if (raw.includes('••')) return previous || '';
  const cleaned = raw.replace(/\/+$/, '');
  const check = validateOutboundUrl(cleaned, { allowPrivate });
  if (!check.ok) throw new Error(`Ungültige URL (${cleaned}): ${check.error}`);
  return cleaned;
}

async function triggerWebhook(webhookUrl, title, message) {
  if (!webhookUrl) return false;
  const check = validateOutboundUrl(webhookUrl, { allowPrivate: false });
  if (!check.ok) return false;
  try {
    const isNtfy = /ntfy\.sh|ntfy/i.test(webhookUrl);
    if (isNtfy) {
      await requestUrl(webhookUrl, { method: 'POST', headers: { Title: title || 'SN Companion' } }, String(message || ''));
    } else {
      const payload = JSON.stringify({ title, message, content: `**${title}**\n${message}`, timestamp: new Date().toISOString() });
      await requestUrl(webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } }, payload);
    }
    return true;
  } catch (e) {
    return false;
  }
}

function maskConfig(cfg) {
  return {
    weatherCity: cfg.weatherCity || '',
    icalUrl: cfg.icalUrl ? '•••• (konfiguriert)' : '',
    hasIcal: Boolean(cfg.icalUrl),
    homeAssistantUrl: cfg.homeAssistantUrl || '',
    hasHomeAssistantToken: Boolean(cfg.homeAssistantToken),
    navidromeUrl: cfg.navidromeUrl || '',
    navidromeUser: cfg.navidromeUser || '',
    hasNavidromePassword: Boolean(cfg.navidromePassword),
    jellyfinUrl: cfg.jellyfinUrl || '',
    hasJellyfinApiKey: Boolean(cfg.jellyfinApiKey),
    metubeUrl: cfg.metubeUrl || '',
    metubeDefaultFormat: cfg.metubeDefaultFormat || 'mp4',
    metubeDefaultQuality: cfg.metubeDefaultQuality || 'best',
    metubeCustomFolders: cfg.metubeCustomFolders || '',
    metubePresets: cfg.metubePresets || '',
    webhookUrl: cfg.webhookUrl ? '•••• (konfiguriert)' : '',
    hasWebhook: Boolean(cfg.webhookUrl)
  };
}

async function handleIntegrationsRoutes(req, res, { storageDir, sessionKeys }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/integrations' && req.method === 'GET') {
    const sid = sessionKeys.ensureSessionId(req, res);
    sendJson(res, 200, { integrations: maskConfig(getUserIntegrations(storageDir, sid)) });
    return true;
  }

  if (urlObj.pathname === '/api/integrations' && req.method === 'POST') {
    const parsed = await readJsonBody(req, res, 64 * 1024);
    if (!parsed.ok) return true;

    try {
      const sid = sessionKeys.ensureSessionId(req, res);
      const prev = getUserIntegrations(storageDir, sid);
      const p = parsed.data || {};
      const next = {
        weatherCity: p.weatherCity !== undefined ? String(p.weatherCity).trim().slice(0, 120) : (prev.weatherCity || ''),
        icalUrl: resolveUrlUpdate(p.icalUrl, prev.icalUrl, { allowPrivate: false }),
        homeAssistantUrl: resolveUrlUpdate(p.homeAssistantUrl, prev.homeAssistantUrl, { allowPrivate: true }),
        homeAssistantToken: resolveSecretUpdate(p.homeAssistantToken, prev.homeAssistantToken),
        navidromeUrl: resolveUrlUpdate(p.navidromeUrl, prev.navidromeUrl, { allowPrivate: true }),
        navidromeUser: p.navidromeUser !== undefined ? String(p.navidromeUser).trim().slice(0, 120) : (prev.navidromeUser || ''),
        navidromePassword: resolveSecretUpdate(p.navidromePassword, prev.navidromePassword),
        jellyfinUrl: resolveUrlUpdate(p.jellyfinUrl, prev.jellyfinUrl, { allowPrivate: true }),
        jellyfinApiKey: resolveSecretUpdate(p.jellyfinApiKey, prev.jellyfinApiKey),
        metubeUrl: resolveUrlUpdate(p.metubeUrl, prev.metubeUrl, { allowPrivate: true }),
        metubeDefaultFormat: p.metubeDefaultFormat !== undefined ? String(p.metubeDefaultFormat).trim().slice(0, 20) : (prev.metubeDefaultFormat || 'mp4'),
        metubeDefaultQuality: p.metubeDefaultQuality !== undefined ? String(p.metubeDefaultQuality).trim().slice(0, 20) : (prev.metubeDefaultQuality || 'best'),
        metubeCustomFolders: p.metubeCustomFolders !== undefined ? String(p.metubeCustomFolders).trim().slice(0, 500) : (prev.metubeCustomFolders || ''),
        metubePresets: p.metubePresets !== undefined ? String(p.metubePresets).trim().slice(0, 2000) : (prev.metubePresets || ''),
        webhookUrl: resolveUrlUpdate(p.webhookUrl, prev.webhookUrl, { allowPrivate: false })
      };
      saveUserIntegrations(storageDir, sid, next);
      sendJson(res, 200, { status: 'ok', integrations: maskConfig(next) });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return true;
  }

  if (urlObj.pathname === '/api/integrations/test' && req.method === 'POST') {
    const parsed = await readJsonBody(req, res, 16 * 1024);
    if (!parsed.ok) return true;

    try {
      const sid = sessionKeys.ensureSessionId(req, res);
      const cfg = getUserIntegrations(storageDir, sid);
      const { type } = parsed.data || {};

      const plugin = INTEGRATION_PLUGINS.find(p => p.id === type);
      if (plugin && typeof plugin.testConnection === 'function') {
        const result = await plugin.testConnection(cfg);
        sendJson(res, result.ok ? 200 : 400, result);
        return true;
      }
      if (type === 'homeAssistant') {
        if (!cfg.homeAssistantUrl || !cfg.homeAssistantToken) {
          sendJson(res, 400, { ok: false, message: 'URL oder Token fehlt' });
          return true;
        }
        const r = await requestUrl(`${cfg.homeAssistantUrl}/api/`, {
          allowPrivate: true,
          headers: { Authorization: `Bearer ${cfg.homeAssistantToken}` }
        });
        sendJson(res, r.status === 200 ? 200 : 400, { ok: r.status === 200, message: r.status === 200 ? 'Home Assistant API verbunden!' : `HTTP ${r.status}` });
        return true;
      }
      if (type === 'webhook') {
        if (!cfg.webhookUrl) {
          sendJson(res, 400, { ok: false, message: 'Webhook-URL fehlt' });
          return true;
        }
        const ok = await triggerWebhook(cfg.webhookUrl, 'SN Companion Test', 'Test-Nachricht erfolgreich zugestellt!');
        sendJson(res, ok ? 200 : 400, { ok, message: ok ? 'Test-Push gesendet!' : 'Webhook fehlgeschlagen' });
        return true;
      }
      sendJson(res, 400, { ok: false, message: 'Unbekannter Typ' });
    } catch (err) {
      sendJson(res, 400, { ok: false, message: err.message });
    }
    return true;
  }

  if (urlObj.pathname.startsWith('/api/integrations/')) {
    const sid = sessionKeys.ensureSessionId(req, res);
    const cfg = getUserIntegrations(storageDir, sid);
    for (const plugin of INTEGRATION_PLUGINS) {
      if (typeof plugin.handleRoutes === 'function') {
        const handled = await plugin.handleRoutes(req, res, urlObj, cfg);
        if (handled) return true;
      }
    }
  }

  return false;
}

async function getIntegrationContextForChat(storageDir, sid, promptText, history = [], extra = {}) {
  const cfg = getUserIntegrations(storageDir, sid);
  const results = await Promise.all(
    INTEGRATION_PLUGINS.map(plugin =>
      typeof plugin.getChatContext === 'function'
        ? plugin.getChatContext(cfg, promptText, history, extra).catch(() => null)
        : Promise.resolve(null)
    )
  );
  const parts = results.filter(Boolean);
  return parts.length ? `\n\n${parts.join('\n')}` : '';
}

module.exports = {
  handleIntegrationsRoutes,
  getIntegrationContextForChat,
  getUserIntegrations,
  fetchWeatherSummary: weatherPlugin.fetchWeatherSummary,
  fetchCalendarSummary: icalPlugin.fetchCalendarSummary,
  resolveNavigation: navigationPlugin.resolveNavigation,
  triggerWebhook
};
