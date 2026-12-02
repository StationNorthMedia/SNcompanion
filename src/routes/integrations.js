const fs = require('fs');
const path = require('path');
const { requestUrl, sendJson } = require('../plugins/http_client');

const weatherPlugin = require('../plugins/weather');
const icalPlugin = require('../plugins/ical');
const jellyfinPlugin = require('../plugins/jellyfin');
const navidromePlugin = require('../plugins/navidrome');
const navigationPlugin = require('../plugins/navigation');
const websearchPlugin = require('../plugins/websearch');
const dunsPlugin = require('../plugins/duns_lookup');

const INTEGRATION_PLUGINS = [
  weatherPlugin,
  icalPlugin,
  jellyfinPlugin,
  navidromePlugin,
  navigationPlugin,
  websearchPlugin,
  dunsPlugin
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

async function triggerWebhook(webhookUrl, title, message) {
  if (!webhookUrl) return false;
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
    webhookUrl: cfg.webhookUrl ? '•••• (konfiguriert)' : '',
    hasWebhook: Boolean(cfg.webhookUrl)
  };
}

async function handleIntegrationsRoutes(req, res, { storageDir, sessionKeys }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/integrations' && req.method === 'GET') {
    const sid = sessionKeys.getSessionId(req) || 'default';
    return sendJson(res, 200, { integrations: maskConfig(getUserIntegrations(storageDir, sid)) }), true;
  }

  if (urlObj.pathname === '/api/integrations' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const sid = sessionKeys.ensureSessionId(req, res);
        const prev = getUserIntegrations(storageDir, sid);
        const p = JSON.parse(body || '{}');
        const next = {
          weatherCity: p.weatherCity !== undefined ? String(p.weatherCity).trim() : (prev.weatherCity || ''),
          icalUrl: (p.icalUrl && !p.icalUrl.includes('••')) ? String(p.icalUrl).trim() : (p.icalUrl === '' ? '' : (prev.icalUrl || '')),
          homeAssistantUrl: p.homeAssistantUrl !== undefined ? String(p.homeAssistantUrl).trim().replace(/\/+$/, '') : (prev.homeAssistantUrl || ''),
          homeAssistantToken: (p.homeAssistantToken && !p.homeAssistantToken.includes('••')) ? String(p.homeAssistantToken).trim() : (prev.homeAssistantToken || ''),
          navidromeUrl: p.navidromeUrl !== undefined ? String(p.navidromeUrl).trim().replace(/\/+$/, '') : (prev.navidromeUrl || ''),
          navidromeUser: p.navidromeUser !== undefined ? String(p.navidromeUser).trim() : (prev.navidromeUser || ''),
          navidromePassword: (p.navidromePassword && !p.navidromePassword.includes('••')) ? String(p.navidromePassword) : (prev.navidromePassword || ''),
          jellyfinUrl: p.jellyfinUrl !== undefined ? String(p.jellyfinUrl).trim().replace(/\/+$/, '') : (prev.jellyfinUrl || ''),
          jellyfinApiKey: (p.jellyfinApiKey && !p.jellyfinApiKey.includes('••')) ? String(p.jellyfinApiKey).trim() : (prev.jellyfinApiKey || ''),
          webhookUrl: (p.webhookUrl && !p.webhookUrl.includes('••')) ? String(p.webhookUrl).trim() : (p.webhookUrl === '' ? '' : (prev.webhookUrl || ''))
        };
        saveUserIntegrations(storageDir, sid, next);
        sendJson(res, 200, { status: 'ok', integrations: maskConfig(next) });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
    });
    return true;
  }

  if (urlObj.pathname === '/api/integrations/test' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      try {
        const sid = sessionKeys.getSessionId(req) || 'default';
        const cfg = getUserIntegrations(storageDir, sid);
        const { type } = JSON.parse(body || '{}');

        const plugin = INTEGRATION_PLUGINS.find(p => p.id === type);
        if (plugin && typeof plugin.testConnection === 'function') {
          const result = await plugin.testConnection(cfg);
          return sendJson(res, result.ok ? 200 : 400, result);
        }
        if (type === 'homeAssistant') {
          if (!cfg.homeAssistantUrl || !cfg.homeAssistantToken) return sendJson(res, 400, { ok: false, message: 'URL oder Token fehlt' });
          const r = await requestUrl(`${cfg.homeAssistantUrl}/api/`, { headers: { Authorization: `Bearer ${cfg.homeAssistantToken}` } });
          return sendJson(res, r.status === 200 ? 200 : 400, { ok: r.status === 200, message: r.status === 200 ? 'Home Assistant API verbunden!' : `HTTP ${r.status}` });
        }
        if (type === 'webhook') {
          if (!cfg.webhookUrl) return sendJson(res, 400, { ok: false, message: 'Webhook-URL fehlt' });
          const ok = await triggerWebhook(cfg.webhookUrl, 'SN Companion Test', 'Test-Nachricht erfolgreich zugestellt!');
          return sendJson(res, ok ? 200 : 400, { ok, message: ok ? 'Test-Push gesendet!' : 'Webhook fehlgeschlagen' });
        }
        sendJson(res, 400, { ok: false, message: 'Unbekannter Typ' });
      } catch (err) {
        sendJson(res, 400, { ok: false, message: err.message });
      }
    });
    return true;
  }

  if (urlObj.pathname.startsWith('/api/integrations/')) {
    const sid = sessionKeys.getSessionId(req) || 'default';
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
