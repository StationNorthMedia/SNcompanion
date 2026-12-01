// Frontend-Controller für offene Integrationen & 24/7 Server-Task-Scheduler (SSE)
(function () {
  function initIntegrationsAndScheduler() {
    const typeSelect = document.getElementById('taskTypeSelect');
    const promptGroup = document.getElementById('taskPromptGroup');
    const timingGroup = document.getElementById('taskTimingGroup');
    if (typeSelect) {
      const syncTaskTypeUi = () => {
        const t = typeSelect.value;
        if (promptGroup) promptGroup.style.display = (t === 'prompt') ? 'block' : 'none';
        if (timingGroup) timingGroup.style.display = (t === 'checklist') ? 'none' : 'block';
      };
      typeSelect.addEventListener('change', syncTaskTypeUi);
      syncTaskTypeUi();
    }

    // Erweiterte Aufgabe beim Klick auf #saveTaskBtn zusätzlich am Server (24/7 Scheduler) speichern
    const saveTaskBtn = document.getElementById('saveTaskBtn');
    if (saveTaskBtn) {
      saveTaskBtn.addEventListener('click', () => {
        const title = document.getElementById('taskTitleInput')?.value?.trim();
        if (!title) return;
        const type = typeSelect?.value || 'reminder';
        const prompt = document.getElementById('taskPromptInput')?.value?.trim() || '';
        const repeat = document.getElementById('taskRepeatSelect')?.value || 'once';
        const timeOfDay = document.getElementById('taskTimeInput')?.value || '';
        const mins = parseInt(document.getElementById('taskCustomMinutes')?.value || '10', 10);
        const sceneKey = document.getElementById('taskContextSelect')?.value || 'persona_casual';
        const targetTime = timeOfDay ? null : (Date.now() + (isNaN(mins) ? 10 : mins) * 60000);

        fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, type, prompt, repeat, timeOfDay, targetTime, sceneKey })
        }).catch(() => {});
      });
    }

    // Integrationen in den Settings laden & speichern
    const acc = document.getElementById('integrationsAccordion');
    const statusEl = document.getElementById('integrationsStatus');
    const fields = {
      weatherCity: 'intWeatherCity',
      icalUrl: 'intIcalUrl',
      homeAssistantUrl: 'intHaUrl',
      homeAssistantToken: 'intHaToken',
      navidromeUrl: 'intNavUrl',
      navidromeUser: 'intNavUser',
      navidromePassword: 'intNavPass',
      jellyfinUrl: 'intJfUrl',
      jellyfinApiKey: 'intJfKey',
      webhookUrl: 'intWebhookUrl'
    };

    const loadIntegrations = async () => {
      try {
        const res = await fetch('/api/integrations');
        if (!res.ok) return;
        const { integrations } = await res.json();
        if (!integrations) return;
        if (document.getElementById('intWeatherCity')) document.getElementById('intWeatherCity').value = integrations.weatherCity || '';
        if (document.getElementById('intIcalUrl')) document.getElementById('intIcalUrl').placeholder = integrations.hasIcal ? '•••• (gespeichert)' : 'https://.../basic.ics';
        if (document.getElementById('intHaUrl')) document.getElementById('intHaUrl').value = integrations.homeAssistantUrl || '';
        if (document.getElementById('intHaToken')) document.getElementById('intHaToken').placeholder = integrations.hasHomeAssistantToken ? '•••• (gespeichert)' : 'Token';
        if (document.getElementById('intNavUrl')) document.getElementById('intNavUrl').value = integrations.navidromeUrl || '';
        if (document.getElementById('intNavUser')) document.getElementById('intNavUser').value = integrations.navidromeUser || '';
        if (document.getElementById('intNavPass')) document.getElementById('intNavPass').placeholder = integrations.hasNavidromePassword ? '•••• (gespeichert)' : 'Pass';
        if (document.getElementById('intJfUrl')) document.getElementById('intJfUrl').value = integrations.jellyfinUrl || '';
        if (document.getElementById('intJfKey')) document.getElementById('intJfKey').placeholder = integrations.hasJellyfinApiKey ? '•••• (gespeichert)' : 'API-Key';
        if (document.getElementById('intWebhookUrl')) document.getElementById('intWebhookUrl').placeholder = integrations.hasWebhook ? '•••• (gespeichert)' : 'https://ntfy.sh/mein-topic';
      } catch (e) {}
    };

    if (acc) acc.addEventListener('toggle', () => { if (acc.open) loadIntegrations(); });

    const saveIntegrations = async () => {
      const payload = {};
      Object.entries(fields).forEach(([k, id]) => {
        const val = document.getElementById(id)?.value?.trim();
        if (val !== undefined && val !== '') payload[k] = val;
      });
      const res = await fetch('/api/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return res.ok;
    };

    const saveBtn = document.getElementById('saveIntegrationsBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        const ok = await saveIntegrations();
        if (statusEl) statusEl.textContent = ok ? '✅ Gespeichert!' : '❌ Fehler beim Speichern';
      });
    }

    document.querySelectorAll('.int-test-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const type = btn.getAttribute('data-int');
        const cardStatus = document.getElementById(`intStatus_${type}`) || statusEl;
        if (cardStatus) {
          cardStatus.className = 'int-card-status';
          cardStatus.textContent = '⏳ Teste...';
        }
        await saveIntegrations();
        try {
          const res = await fetch('/api/integrations/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type })
          });
          const data = await res.json();
          if (cardStatus) {
            cardStatus.className = `int-card-status ${data.ok ? 'ok' : 'err'}`;
            cardStatus.textContent = data.ok ? `✅ ${data.message}` : `❌ ${data.message}`;
          }
        } catch (err) {
          if (cardStatus) {
            cardStatus.className = 'int-card-status err';
            cardStatus.textContent = `❌ ${err.message}`;
          }
        }
      });
    });

    // SSE Live-Rückkanal für 24/7 Server-Tasks & Geplante Prompts
    if (window.EventSource) {
      const es = new EventSource('/api/tasks/stream');
      es.addEventListener('task_due', (ev) => {
        try {
          const data = JSON.parse(ev.data || '{}');
          const app = window.companionApp;
          if (!app) return;
          if (data.type === 'prompt' && data.generatedText) {
            if (data.sceneKey && app.switchScene) app.switchScene(data.sceneKey, null);
            const t = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
            app.appendMessageToDOM('model', `🧠 **${data.title}:**\n${data.generatedText}`, t, data.sceneKey, data.generatedText, app.currentCompanionId);
            app.speak(data.generatedText);
          } else if (app.triggerTaskAlert) {
            app.triggerTaskAlert({ id: data.id, title: data.title, sceneKey: data.sceneKey || 'persona_casual' });
          }
        } catch (e) {}
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initIntegrationsAndScheduler);
  } else {
    initIntegrationsAndScheduler();
  }
})();
