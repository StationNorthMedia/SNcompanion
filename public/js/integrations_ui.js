// Frontend-Controller für einheitliche Aufgaben-Karte, Checklisten, Integrationen & 24/7 Server-Scheduler (SSE)
(function () {
  function initIntegrationsAndScheduler() {
    // 1. Einheitliche Aufgaben-Karte: 3-Wege-Umschalter (Timer | Datum & Zeit | Ohne Timer)
    const modeInput = document.getElementById('taskScheduleMode');
    const timerSec = document.getElementById('taskTimerSection');
    const dtSec = document.getElementById('taskDatetimeSection');
    document.querySelectorAll('#taskScheduleModeTabs .task-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode');
        if (modeInput) modeInput.value = mode;
        document.querySelectorAll('#taskScheduleModeTabs .task-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        if (timerSec) timerSec.style.display = mode === 'timer' ? 'block' : 'none';
        if (dtSec) dtSec.style.display = mode === 'datetime' ? 'block' : 'none';
      });
    });

    // Standardmäßig heutiges Datum & aktuelle Uhrzeit + 1h vorbelegen
    const dateEl = document.getElementById('taskDateInput');
    const timeEl = document.getElementById('taskTimeInput');
    if (dateEl && !dateEl.value) dateEl.value = new Date().toISOString().slice(0, 10);
    if (timeEl && !timeEl.value) {
      const next = new Date(Date.now() + 3600000);
      timeEl.value = `${String(next.getHours()).padStart(2, '0')}:${String(next.getMinutes()).padStart(2, '0')}`;
    }

    // 2. Checklisten-Unterpunkte im Modal sammeln
    let pendingChecklist = [];
    const newItemInput = document.getElementById('taskChecklistNewItem');
    const addItemBtn = document.getElementById('taskChecklistAddBtn');
    const previewList = document.getElementById('taskChecklistPreview');

    const renderChecklistPreview = () => {
      if (!previewList) return;
      previewList.innerHTML = pendingChecklist.map((txt, idx) =>
        `<li><span>☑️ ${txt}</span><button type="button" data-idx="${idx}" title="Entfernen">✕</button></li>`
      ).join('');
      previewList.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => {
          pendingChecklist.splice(Number(b.getAttribute('data-idx')), 1);
          renderChecklistPreview();
        });
      });
    };

    const addChecklistItem = () => {
      const val = newItemInput?.value?.trim();
      if (!val) return;
      pendingChecklist.push(val);
      newItemInput.value = '';
      renderChecklistPreview();
    };
    if (addItemBtn) addItemBtn.addEventListener('click', addChecklistItem);
    if (newItemInput) {
      newItemInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addChecklistItem(); }
      });
    }

    // 3. Server-Aufgaben & Checklisten in der Seitenleiste unter #taskList rendern
    const renderServerTasksInSidebar = async () => {
      const taskList = document.getElementById('taskList');
      if (!taskList) return;
      let container = document.getElementById('serverTaskBox');
      if (!container) {
        container = document.createElement('div');
        container.id = 'serverTaskBox';
        container.className = 'server-task-box';
        taskList.parentElement?.appendChild(container);
      }
      try {
        const res = await fetch('/api/tasks');
        if (!res.ok) return;
        const { tasks } = await res.json();
        const visible = (tasks || []).filter(t => t.checklist?.length || t.prompt || t.repeat !== 'once' || t.scheduleMode === 'datetime' || t.scheduleMode === 'none');
        if (!visible.length) { container.innerHTML = ''; return; }

        container.innerHTML = visible.map(t => {
          const badge = t.prompt ? '🧠' : (t.checklist?.length ? '☑️' : '📅');
          const repeatTag = t.repeat && t.repeat !== 'once' ? ` · ${t.repeat}` : '';
          const timeInfo = t.targetTime ? new Date(t.targetTime).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
          const checks = (t.checklist || []).map((c, idx) => `
            <li>
              <label class="${c.done ? 'checked' : ''}">
                <input type="checkbox" class="srv-chk-box" data-tid="${t.id}" data-idx="${idx}" ${c.done ? 'checked' : ''}>
                <span>${c.text}</span>
              </label>
            </li>`).join('');
          return `
            <div class="server-task-card">
              <div class="server-task-head">
                <span>${badge} ${t.title}${timeInfo ? ` <small style="opacity:.7">(${timeInfo}${repeatTag})</small>` : ''}</span>
                <button type="button" class="srv-task-del" data-tid="${t.id}" style="background:none;border:none;color:#bf616a;cursor:pointer;">✕</button>
              </div>
              ${checks ? `<ul class="server-task-check-list">${checks}</ul>` : ''}
            </div>`;
        }).join('');

        container.querySelectorAll('.srv-chk-box').forEach(cb => {
          cb.addEventListener('change', async () => {
            await fetch('/api/tasks', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'toggle_item', id: cb.getAttribute('data-tid'), itemIndex: Number(cb.getAttribute('data-idx')) })
            });
            renderServerTasksInSidebar();
          });
        });

        container.querySelectorAll('.srv-task-del').forEach(btn => {
          btn.addEventListener('click', async () => {
            await fetch(`/api/tasks?id=${encodeURIComponent(btn.getAttribute('data-tid'))}`, { method: 'DELETE' });
            renderServerTasksInSidebar();
          });
        });
      } catch (e) {}
    };
    renderServerTasksInSidebar();

    // 4. Aufgabe speichern
    const saveTaskBtn = document.getElementById('saveTaskBtn');
    if (saveTaskBtn) {
      saveTaskBtn.addEventListener('click', async () => {
        const title = document.getElementById('taskTitleInput')?.value?.trim();
        if (!title) return;
        const scheduleMode = modeInput?.value || 'timer';
        const prompt = document.getElementById('taskPromptInput')?.value?.trim() || '';
        const repeat = document.getElementById('taskRepeatSelect')?.value || 'once';
        const dueDate = dateEl?.value || '';
        const timeOfDay = timeEl?.value || '';
        const minutes = parseInt(document.getElementById('taskCustomMinutes')?.value || '10', 10);
        const sceneKey = document.getElementById('taskContextSelect')?.value || 'persona_casual';
        const checklist = pendingChecklist.map(text => ({ text, done: false }));

        await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, scheduleMode, prompt, repeat, dueDate, timeOfDay, minutes, checklist, sceneKey })
        }).catch(() => {});

        pendingChecklist = [];
        renderChecklistPreview();
        if (document.getElementById('taskPromptInput')) document.getElementById('taskPromptInput').value = '';
        renderServerTasksInSidebar();
      });
    }

    // 5. Integrationen in den Settings laden & testen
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
        if (document.getElementById('intHaToken')) document.getElementById('intHaToken').placeholder = integrations.hasHomeAssistantToken ? '•••• (gespeichert)' : 'Long-Lived Access Token';
        if (document.getElementById('intNavUrl')) document.getElementById('intNavUrl').value = integrations.navidromeUrl || '';
        if (document.getElementById('intNavUser')) document.getElementById('intNavUser').value = integrations.navidromeUser || '';
        if (document.getElementById('intNavPass')) document.getElementById('intNavPass').placeholder = integrations.hasNavidromePassword ? '•••• (gespeichert)' : 'Passwort';
        if (document.getElementById('intJfUrl')) document.getElementById('intJfUrl').value = integrations.jellyfinUrl || '';
        if (document.getElementById('intJfKey')) document.getElementById('intJfKey').placeholder = integrations.hasJellyfinApiKey ? '•••• (gespeichert)' : 'Jellyfin API-Key';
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
        if (statusEl) {
          statusEl.className = `int-card-status ${ok ? 'ok' : 'err'}`;
          statusEl.textContent = ok ? '✅ Gespeichert!' : '❌ Fehler beim Speichern';
        }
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

    // 6. SSE Live-Rückkanal für 24/7 Server-Tasks & Geplante Prompts
    if (window.EventSource) {
      const es = new EventSource('/api/tasks/stream');
      es.addEventListener('task_due', (ev) => {
        try {
          const data = JSON.parse(ev.data || '{}');
          const app = window.companionApp;
          renderServerTasksInSidebar();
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
