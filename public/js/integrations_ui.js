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
      metubeUrl: 'intMetubeUrl',
      metubeDefaultFormat: 'intMetubeFormat',
      metubeDefaultQuality: 'intMetubeQuality',
      metubeCustomFolders: 'intMetubeCustomFolders',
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
        if (document.getElementById('intMetubeUrl')) document.getElementById('intMetubeUrl').value = integrations.metubeUrl || '';
        if (document.getElementById('intMetubeFormat')) document.getElementById('intMetubeFormat').value = integrations.metubeDefaultFormat || 'mp4';
        if (document.getElementById('intMetubeQuality')) document.getElementById('intMetubeQuality').value = integrations.metubeDefaultQuality || 'best';
        if (document.getElementById('intMetubeCustomFolders')) document.getElementById('intMetubeCustomFolders').value = integrations.metubeCustomFolders || '';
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
    // 7. Station North MeTube Pop-up Controller
    const mtPopup = document.getElementById('snMetubePopup');
    const mtOpenBtn = document.getElementById('openMetubeBtn');
    const mtCloseBtn = document.getElementById('metubeCloseBtn');
    const mtRefreshBtn = document.getElementById('metubeRefreshBtn');
    const mtUrlInput = document.getElementById('metubeUrlInput');
    const mtPopFormat = document.getElementById('mtPopFormat');
    const mtPopQuality = document.getElementById('mtPopQuality');
    const mtPresetsRow = document.getElementById('metubePresetsRow');
    const mtStatusMsg = document.getElementById('metubeStatusMsg');
    const mtPlayerBox = document.getElementById('metubePlayerBox');
    const mtPlayerTitle = document.getElementById('metubePlayerTitle');
    const mtPlayerCloseBtn = document.getElementById('metubePlayerCloseBtn');
    const mtVideoPlayer = document.getElementById('metubeVideoPlayer');
    const mtAudioPlayer = document.getElementById('metubeAudioPlayer');
    const mtQueueList = document.getElementById('metubeQueueList');
    const mtDoneList = document.getElementById('metubeDoneList');
    let mtPollTimer = null;

    const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const stopInlinePlayer = () => {
      if (mtVideoPlayer) { mtVideoPlayer.pause(); mtVideoPlayer.removeAttribute('src'); mtVideoPlayer.style.display = 'none'; }
      if (mtAudioPlayer) { mtAudioPlayer.pause(); mtAudioPlayer.removeAttribute('src'); mtAudioPlayer.style.display = 'none'; }
      if (mtPlayerBox) mtPlayerBox.style.display = 'none';
    };

    const playMeTubeItem = (filename, folder, format, title) => {
      if (!filename || !mtPlayerBox) return;
      const streamUrl = `/api/integrations/metube/stream?filename=${encodeURIComponent(filename)}&folder=${encodeURIComponent(folder || '')}&format=${encodeURIComponent(format || '')}`;
      const isAudio = /^(mp3|m4a|opus|wav|flac)$/i.test(format || '') || /\.(mp3|m4a|opus|wav|flac)$/i.test(filename);
      stopInlinePlayer();
      mtPlayerBox.style.display = 'block';
      if (mtPlayerTitle) mtPlayerTitle.textContent = `▶ ${title || filename}`;
      if (mtStatusMsg) mtStatusMsg.textContent = '';
      if (isAudio && mtAudioPlayer) {
        mtAudioPlayer.src = streamUrl;
        mtAudioPlayer.style.display = 'block';
        mtAudioPlayer.onerror = () => { if (mtStatusMsg) mtStatusMsg.textContent = '❌ Audio-Stream konnte nicht geladen werden.'; };
        mtAudioPlayer.load();
        mtAudioPlayer.play().catch(() => {});
      } else if (mtVideoPlayer) {
        mtVideoPlayer.src = streamUrl;
        mtVideoPlayer.style.display = 'block';
        mtVideoPlayer.onerror = () => { if (mtStatusMsg) mtStatusMsg.textContent = '❌ Video-Stream konnte nicht geladen werden.'; };
        mtVideoPlayer.load();
        mtVideoPlayer.play().catch(() => {});
      }
    };

    if (mtPlayerCloseBtn) mtPlayerCloseBtn.addEventListener('click', stopInlinePlayer);

    const refreshMetube = async () => {
      if (!mtPopup) return;
      try {
        const res = await fetch('/api/integrations/metube/status');
        const data = await res.json();
        if (mtPresetsRow) {
          mtPresetsRow.innerHTML = (data.presets || []).map((p, idx) =>
            `<button type="button" class="sn-metube-preset-btn" data-idx="${idx}">${esc(p.label)}</button>`
          ).join('');
          mtPresetsRow.querySelectorAll('.sn-metube-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              const p = (data.presets || [])[Number(btn.dataset.idx)];
              const rawUrl = mtUrlInput?.value?.trim();
              if (!rawUrl) {
                if (mtStatusMsg) mtStatusMsg.textContent = '⚠️ Bitte erst eine Video-URL einfügen.';
                mtUrlInput?.focus();
                return;
              }
              if (p) {
                const fmt = (mtPopFormat?.value || '').trim() || p.format;
                const qual = (mtPopQuality?.value || '').trim() || p.quality;
                snMetubeUI.add(rawUrl, p.folder, fmt, qual);
              }
            });
          });
        }
        if (!data.configured) {
          if (mtStatusMsg) mtStatusMsg.textContent = '⚙️ Bitte MeTube-URL in den Einstellungen (⚙️ → Integrationen) hinterlegen.';
          if (mtQueueList) mtQueueList.innerHTML = '<div class="sn-metube-empty">Nicht konfiguriert</div>';
          if (mtDoneList) mtDoneList.innerHTML = '';
          return;
        }
        if (mtStatusMsg && data.error) {
          mtStatusMsg.textContent = `❌ ${data.error}`;
        } else if (mtStatusMsg && mtStatusMsg.textContent.startsWith('⚙️')) {
          mtStatusMsg.textContent = '';
        }

        if (mtQueueList) {
          const q = data.queue || [];
          mtQueueList.innerHTML = q.length ? q.map(it => {
            const pct = Math.min(100, Math.max(0, Math.round(it.percent || 0)));
            return `<div class="sn-metube-item">
              <div class="sn-metube-item-top">
                <span class="sn-metube-item-title">${esc(it.title || it.url)}</span>
                <button type="button" class="sn-metube-del" data-id="${esc(it.id)}" data-where="queue">✕</button>
              </div>
              <div class="sn-metube-bar"><div class="sn-metube-bar-fill" style="width:${pct}%"></div></div>
              <div class="sn-metube-meta">${esc(it.status || 'Lädt')} · ${pct}%${it.folder ? ` · 📁 ${esc(it.folder)}` : ''}</div>
            </div>`;
          }).join('') : '<div class="sn-metube-empty">Keine laufenden Downloads</div>';
        }

        if (mtDoneList) {
          const d = (data.done || []).slice(-6).reverse();
          mtDoneList.innerHTML = d.length ? d.map(it => {
            const fname = it.filename || '';
            const playBtn = fname
              ? `<button type="button" class="sn-metube-play" data-file="${esc(fname)}" data-folder="${esc(it.folder || '')}" data-format="${esc(it.format || '')}" data-title="${esc(it.title || fname)}" title="Direkt abspielen">▶</button>`
              : '';
            return `<div class="sn-metube-item done">
              <div class="sn-metube-item-top">
                <span class="sn-metube-item-title">✅ ${esc(it.title || fname || it.url)}</span>
                <div class="sn-metube-item-btns">
                  ${playBtn}
                  <button type="button" class="sn-metube-del" data-id="${esc(it.id)}" data-where="done">✕</button>
                </div>
              </div>
              <div class="sn-metube-meta">${it.folder ? `📁 ${esc(it.folder)}` : 'Standard-Ordner'}</div>
            </div>`;
          }).join('') : '<div class="sn-metube-empty">Noch keine abgeschlossenen Downloads</div>';
        }

        mtPopup.querySelectorAll('.sn-metube-play').forEach(btn => {
          btn.addEventListener('click', () => {
            playMeTubeItem(btn.dataset.file, btn.dataset.folder, btn.dataset.format, btn.dataset.title);
          });
        });

        mtPopup.querySelectorAll('.sn-metube-del').forEach(btn => {
          btn.addEventListener('click', async () => {
            await fetch('/api/integrations/metube/delete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: [btn.dataset.id], where: btn.dataset.where })
            });
            refreshMetube();
          });
        });
      } catch (e) {}
    };

    const snMetubeUI = {
      open() {
        if (!mtPopup) return;
        mtPopup.classList.add('open');
        mtPopup.setAttribute('aria-hidden', 'false');
        refreshMetube();
        if (mtPollTimer) clearInterval(mtPollTimer);
        mtPollTimer = setInterval(refreshMetube, 3000);
      },
      close() {
        if (!mtPopup) return;
        mtPopup.classList.remove('open');
        mtPopup.setAttribute('aria-hidden', 'true');
        if (mtPollTimer) { clearInterval(mtPollTimer); mtPollTimer = null; }
      },
      refresh: refreshMetube,
      async add(url, folder = '', format = 'mp4', quality = 'best') {
        if (mtStatusMsg) mtStatusMsg.textContent = '⏳ Sende Download an MeTube...';
        try {
          const res = await fetch('/api/integrations/metube/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, folder, format, quality, autoStart: true })
          });
          const data = await res.json();
          if (res.ok) {
            if (mtUrlInput) mtUrlInput.value = '';
            if (mtStatusMsg) mtStatusMsg.textContent = `✅ Gestartet (${folder || 'Standard'} · ${format})`;
            refreshMetube();
          } else {
            if (mtStatusMsg) mtStatusMsg.textContent = `❌ ${data.error || 'Fehler'}`;
          }
        } catch (err) {
          if (mtStatusMsg) mtStatusMsg.textContent = `❌ ${err.message}`;
        }
      }
    };
    window.snMetubeUI = snMetubeUI;

    if (mtOpenBtn) mtOpenBtn.addEventListener('click', () => {
      if (mtPopup?.classList.contains('open')) snMetubeUI.close();
      else snMetubeUI.open();
    });
    if (mtCloseBtn) mtCloseBtn.addEventListener('click', () => snMetubeUI.close());
    if (mtRefreshBtn) mtRefreshBtn.addEventListener('click', () => snMetubeUI.refresh());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initIntegrationsAndScheduler);
  } else {
    initIntegrationsAndScheduler();
  }
})();
