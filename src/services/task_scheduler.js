const fs = require('fs');
const path = require('path');
const https = require('https');
const { getUserIntegrations, fetchWeatherSummary, fetchCalendarSummary, triggerWebhook } = require('../routes/integrations');

function getTasksFile(storageDir) {
  const dir = path.join(storageDir, 'tasks');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'tasks.json');
}

function readTasks(storageDir) {
  const file = getTasksFile(storageDir);
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return []; }
}

function writeTasks(storageDir, tasks) {
  fs.writeFileSync(getTasksFile(storageDir), JSON.stringify(tasks, null, 2), 'utf8');
}

function computeNextTargetTime(task) {
  const base = new Date(task.targetTime || Date.now());
  if (task.repeat === 'daily') {
    base.setDate(base.getDate() + 1);
    return base.getTime();
  }
  if (task.repeat === 'weekdays') {
    do { base.setDate(base.getDate() + 1); } while (base.getDay() === 0 || base.getDay() === 6);
    return base.getTime();
  }
  if (task.repeat === 'weekly') {
    base.setDate(base.getDate() + 7);
    return base.getTime();
  }
  return null;
}

function runGeminiPrompt(apiKey, promptText, model = 'gemini-3.5-flash-lite') {
  return new Promise((resolve) => {
    if (!apiKey) return resolve(null);
    const targetModel = String(model || 'gemini-3.5-flash-lite').trim();
    const body = JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 350 }
    });
    const req = https.request(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${apiKey}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
      (res) => {
        let d = '';
        res.on('data', c => d += c);
        res.on('end', () => {
          try {
            const p = JSON.parse(d);
            resolve(p.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null);
          } catch (e) { resolve(null); }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.write(body);
    req.end();
  });
}

class TaskScheduler {
  constructor({ storageDir, serverConfig, sessionKeys }) {
    this.storageDir = storageDir;
    this.serverConfig = serverConfig;
    this.sessionKeys = sessionKeys;
    this.clients = new Set();
    this.timer = null;
  }

  addSseClient(res, sid) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.write(': connected\n\n');
    const client = { res, sid: sid || 'default' };
    this.clients.add(client);
    res.on('close', () => this.clients.delete(client));
  }

  broadcastEvent(sid, eventName, payload) {
    const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const c of this.clients) {
      if (!sid || sid === 'default' || c.sid === sid || c.sid === 'default') {
        try { c.res.write(msg); } catch (e) {}
      }
    }
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 15000);
  }

  async tick() {
    const tasks = readTasks(this.storageDir);
    if (!tasks.length) return;
    const now = Date.now();
    let changed = false;

    for (const task of tasks) {
      if (task.done || task.type === 'checklist' || !task.targetTime) continue;
      if (task.targetTime > now) continue;

      changed = true;
      const sid = task.sessionId || 'default';
      const cfg = getUserIntegrations(this.storageDir, sid);
      let generatedText = null;

      if (task.type === 'prompt' && task.prompt) {
        const apiKey = (sid && this.sessionKeys?.sessions?.[sid]?.apiKey) || this.serverConfig.apiKey || process.env.GEMINI_API_KEY || '';
        const model = (sid && this.sessionKeys?.sessions?.[sid]?.model) || this.serverConfig.model || 'gemini-3.5-flash-lite';
        let context = '';
        if (cfg.weatherCity) {
          try { const w = await fetchWeatherSummary(cfg.weatherCity); if (w) context += `\nWetter (${cfg.weatherCity}): ${w}`; } catch (e) {}
        }
        if (cfg.icalUrl) {
          try { const ev = await fetchCalendarSummary(cfg.icalUrl); if (ev.length) context += `\nTermine:\n${ev.join('\n')}`; } catch (e) {}
        }
        const fullPrompt = `${task.prompt}${context ? `\n\nAktuelle Daten:\n${context}` : ''}\n(Halte die Antwort kurz, freundlich und gut vorlesbar.)`;
        generatedText = await runGeminiPrompt(apiKey, fullPrompt, model);
      }

      const eventPayload = {
        id: task.id,
        title: task.title,
        type: task.type || 'reminder',
        sceneKey: task.sceneKey || 'persona_casual',
        generatedText
      };

      this.broadcastEvent(sid, 'task_due', eventPayload);
      if (cfg.webhookUrl) {
        triggerWebhook(cfg.webhookUrl, `⏰ ${task.title}`, generatedText || `Erinnerung: ${task.title}`);
      }

      const nextTime = computeNextTargetTime(task);
      if (nextTime) {
        task.targetTime = nextTime;
      } else {
        task.done = true;
      }
    }

    if (changed) writeTasks(this.storageDir, tasks);
  }
}

module.exports = { TaskScheduler, readTasks, writeTasks };
