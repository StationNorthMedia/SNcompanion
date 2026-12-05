// Station North Companion — Nord-Theme Onboarding, Einheitlicher Konto-Hub & Admin Control Plane
(function () {
  const LS_KEY = 'sn_user_api_key';
  const LS_NAME = 'sn_preferred_name';
  const LS_BIO = 'sn_user_bio';

  // Strikte User-Kapselung für localStorage: jeder User hat seinen eigenen Namespace sn_<userId>_<key>
  window.snKey = function (baseKey) {
    const uid = window.snCurrentUser && window.snCurrentUser.id ? window.snCurrentUser.id : 'anon';
    return `sn_${uid}_${baseKey}`;
  };
  function uGet(k) { return localStorage.getItem(window.snKey(k)); }
  function uSet(k, v) { localStorage.setItem(window.snKey(k), v); }
  function uDel(k) { localStorage.removeItem(window.snKey(k)); }

  function maskKey(k) {
    const s = String(k || '').trim();
    if (!s) return 'Kein Key im Browser-DOM hinterlegt';
    if (s.length <= 12) return `${s.slice(0, 4)}••••`;
    return `${s.slice(0, 8)}••••••••${s.slice(-4)}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function roleLabel(role) {
    if (role === 'admin') return 'Admin';
    if (role === 'guest') return 'Gast';
    return 'Wildcard';
  }

  class AuthPortal {
    constructor() {
      this.user = null;
      this.activeHubTab = 'profile';
      this.settingsNodesDetached = false;
      this.savedSettingsBody = null;
      this.savedSettingsFooter = null;
      this.initDone = this.init();
    }

    async init() {
      this.unifySidebarButton();
      await this.refreshSession();
    }

    async refreshSession() {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        const data = await res.json();
        if (data && data.authenticated && data.user) {
          this.user = data.user;
          window.snCurrentUser = data.user;
          this.hideAuthLanding();
          this.updateSidebarForUser();
        } else {
          this.user = null;
          window.snCurrentUser = null;
          this.updateSidebarForUser();
          this.showAuthLanding('login');
        }
      } catch (e) {
        console.warn('Auth check failed:', e);
      }
      return this.user;
    }

    // Einziger, einheitlicher Einstieg über das Settings-Rädchen ganz links im Footer
    unifySidebarButton() {
      const btn = document.getElementById('openSettingsBtn');
      if (!btn || btn.dataset.snUnified === '1') return;
      btn.dataset.snUnified = '1';
      btn.title = 'Konto, Einstellungen & Admin-Panel';

      // Capture-Phase: leitet den Klick direkt auf unseren einheitlichen Konto-Hub um
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.openAccountHub('profile');
      }, true);
    }

    updateSidebarForUser() {
      const btn = document.getElementById('openSettingsBtn');
      const sub = document.getElementById('apiKeyStatusText');
      if (!btn) return;
      if (!this.user) {
        if (sub) sub.textContent = 'Nicht angemeldet';
        btn.title = 'Konto & Einstellungen (Nicht angemeldet)';
        return;
      }
      const pref = uGet(LS_NAME);
      const k = uGet(LS_KEY);
      const keyTag = k ? 'DOM-Key aktiv' : (!this.user.require_byok ? 'Server-Key' : 'Key fehlt');
      const summary = `${pref || this.user.username} · ${roleLabel(this.user.role)} · ${keyTag}`;
      if (sub) sub.textContent = summary;
      btn.title = `Konto & Einstellungen · ${summary}`;
    }

    // Export / Import Helper für .snprofile (strikt im aktuellen User-Namespace)
    async exportSnProfile(includeToken = true) {
      let recoveryToken = '';
      if (includeToken) {
        try {
          const r = await fetch('/api/auth/profile-token', { method: 'POST', credentials: 'same-origin' });
          const d = await r.json();
          if (r.ok && d.token) recoveryToken = d.token;
        } catch (e) {}
      }
      let chatSessions = [];
      let tasks = [];
      try {
        const rawSessions = JSON.parse(uGet('lyra_chat_sessions') || '[]');
        chatSessions = Array.isArray(rawSessions) ? rawSessions.filter(s => s && !s.isDemo) : [];
      } catch (e) {}
      try { tasks = JSON.parse(uGet('lyra_companion_tasks') || '[]'); } catch (e) {}
      let serverIntegrations = null;
      if (this.user && this.user.role === 'admin') {
        try {
          const ir = await fetch('/api/admin/export-integrations', { credentials: 'same-origin' });
          const idata = await ir.json();
          if (ir.ok && idata.integrations) serverIntegrations = idata.integrations;
        } catch (e) {}
      }
      const voiceSelect = document.getElementById('voiceSelect');
      const profile = {
        version: 3,
        exportedAt: new Date().toISOString(),
        username: this.user ? this.user.username : '',
        recoveryToken,
        preferredName: uGet(LS_NAME) || '',
        userBio: uGet(LS_BIO) || '',
        apiKey: uGet(LS_KEY) || '',
        model: uGet('gemini_model') || 'gemini-3.5-flash-lite',
        voice: voiceSelect ? voiceSelect.value : (uGet('lyra_voice') || 'auto'),
        activeCompanion: uGet('active_companion') || 'lyra',
        language: uGet('lyra_language') || 'de',
        chatSessions,
        tasks,
        ...(serverIntegrations ? { serverIntegrations } : {})
      };
      const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${(this.user && this.user.username) || 'companion'}.snprofile`;
      a.click();
    }

    applyProfileToNamespace(parsed, targetUid) {
      const kFn = (b) => targetUid ? `sn_${targetUid}_${b}` : window.snKey(b);
      if (parsed.preferredName !== undefined) localStorage.setItem(kFn(LS_NAME), parsed.preferredName || '');
      if (parsed.userBio !== undefined) localStorage.setItem(kFn(LS_BIO), parsed.userBio || '');
      if (parsed.apiKey !== undefined) {
        if (parsed.apiKey) localStorage.setItem(kFn(LS_KEY), parsed.apiKey);
        else localStorage.removeItem(kFn(LS_KEY));
      }
      if (parsed.model) localStorage.setItem(kFn('gemini_model'), parsed.model);
      if (parsed.voice) localStorage.setItem(kFn('lyra_voice'), parsed.voice);
      if (parsed.activeCompanion) localStorage.setItem(kFn('active_companion'), parsed.activeCompanion);
      if (parsed.language) localStorage.setItem(kFn('lyra_language'), parsed.language);
      if (Array.isArray(parsed.chatSessions)) localStorage.setItem(kFn('lyra_chat_sessions'), JSON.stringify(parsed.chatSessions));
      if (Array.isArray(parsed.tasks)) {
        localStorage.setItem(kFn('lyra_companion_tasks'), JSON.stringify(parsed.tasks));
        localStorage.setItem(kFn('lyra_tasks_initialized'), '1');
      }
      return parsed;
    }

    // =========================================================================
    // STUFE 2: STATION NORTH ONBOARDING-STARTSEITE (NORD THEME)
    // =========================================================================
    showAuthLanding(initialTab = 'login') {
      let page = document.getElementById('snAuthOverlay');
      if (!page) {
        page = document.createElement('div');
        page.id = 'snAuthOverlay';
        page.className = 'sn-landing-page open';
        document.body.appendChild(page);
      } else {
        page.classList.add('open');
      }
      this.renderAuthLanding(page, initialTab);
    }

    hideAuthLanding() {
      const page = document.getElementById('snAuthOverlay');
      if (page) page.classList.remove('open');
    }

    renderAuthLanding(page, activeTab = 'login') {
      const savedKey = uGet(LS_KEY) || '';
      const savedName = uGet(LS_NAME) || '';
      const savedBio = uGet(LS_BIO) || '';

      page.innerHTML = `
        <div class="sn-landing-shell">
          <section class="sn-landing-hero">
            <div class="sn-brand-badge">
              <span class="sn-dot-live"></span>
              STATION NORTH · COMPANION SUITE
            </div>
            <h1 class="sn-hero-title">Dein visueller Begleiter.<br><span>Privat im Browser.</span></h1>
            <p class="sn-hero-subtitle">
              Dein persönlicher Companion im Station-North-Look – mit sauberer Account-Trennung, eigenem Browser-Key (BYOK) und portablem Profil.
            </p>

            <div class="sn-feature-grid">
              <div class="sn-feature-card">
                <div class="sn-feature-icon">🔐</div>
                <div>
                  <strong>Zero-Trust Key &amp; Kontext (DOM)</strong>
                  <p>API-Key, Wunsch-Anrede und deine persönliche Bio bleiben lokal in deinem Browser und können jederzeit als <code>.snprofile</code> exportiert werden.</p>
                </div>
              </div>
              <div class="sn-feature-card">
                <div class="sn-feature-icon">🧩</div>
                <div>
                  <strong>Freie &amp; verwaltete Plugins</strong>
                  <p>Wetter, Kalender, Navigation, Websuche &amp; Radio sind sofort nutzbar; lokale Server-Tools (Jellyfin, Navidrome, MeTube) schaltet der Admin frei.</p>
                </div>
              </div>
              <div class="sn-feature-card">
                <div class="sn-feature-icon">📦</div>
                <div>
                  <strong>Portables .snprofile</strong>
                  <p>Lade dein komplettes Profil mit einem Klick herunter oder stelle es auf jedem neuen Gerät wieder her.</p>
                </div>
              </div>
            </div>
          </section>

          <section class="sn-landing-card">
            <div class="sn-card-header">
              <h2>${activeTab === 'login' ? 'Willkommen zurück' : activeTab === 'register' ? 'Neues Konto erstellen' : 'Profil wiederherstellen'}</h2>
              <p>${activeTab === 'login' ? 'Melde dich mit deinem Station-North-Konto an.' : activeTab === 'register' ? 'Erstelle dein Konto inkl. Anrede, Kontext & Browser-Key.' : 'Lade eine gespeicherte .snprofile-Datei hoch.'}</p>
            </div>

            <div class="sn-segmented-tabs">
              <button type="button" class="sn-seg-btn ${activeTab === 'login' ? 'active' : ''}" data-tab="login">Anmelden</button>
              <button type="button" class="sn-seg-btn ${activeTab === 'register' ? 'active' : ''}" data-tab="register">Registrieren</button>
              <button type="button" class="sn-seg-btn ${activeTab === 'import' ? 'active' : ''}" data-tab="import">.snprofile</button>
            </div>

            <div class="sn-form-stack">
              ${activeTab === 'login' ? `
                <div class="sn-field">
                  <label>Benutzername</label>
                  <input type="text" id="snLoginUser" placeholder="z. B. sn-admin oder demo-user" autocomplete="username">
                </div>
                <div class="sn-field">
                  <label>Passwort</label>
                  <input type="password" id="snLoginPass" placeholder="••••••••••••" autocomplete="current-password">
                </div>
                <div class="sn-field">
                  <label>Wunsch-Anrede <span class="sn-label-hint">(optional, lokal)</span></label>
                  <input type="text" id="snLoginPrefName" value="${escapeHtml(savedName)}" placeholder="Wie soll dich dein Companion nennen?">
                </div>
                <div class="sn-field">
                  <label>Eigener Gemini API-Key <span class="sn-label-hint">(optional / BYOK)</span></label>
                  <input type="password" id="snLoginApiKey" value="${escapeHtml(savedKey)}" placeholder="AIza...">
                </div>
                <div class="sn-dom-box">
                  <div class="sn-dom-box-top">
                    <span class="sn-dom-badge"><span class="sn-dot-dom"></span> DOM-Vorschau (Client-Speicher)</span>
                    <button type="button" class="sn-mini-btn" id="snDomCopyBtn">Kopieren</button>
                  </div>
                  <code id="snDomPreviewKey">${escapeHtml(maskKey(savedKey))}</code>
                </div>
                <div id="snAuthError" class="sn-form-error"></div>
                <button type="button" id="snLoginSubmitBtn" class="sn-cta-btn">Anmelden &amp; Bühne betreten →</button>
              ` : ''}

              ${activeTab === 'register' ? `
                <div class="sn-field-row">
                  <div class="sn-field">
                    <label>Benutzername</label>
                    <input type="text" id="snRegUser" placeholder="z. B. armin" autocomplete="username">
                  </div>
                  <div class="sn-field">
                    <label>Passwort</label>
                    <input type="password" id="snRegPass" placeholder="Mind. 4 Zeichen" autocomplete="new-password">
                  </div>
                </div>
                <div class="sn-field">
                  <label>Wie willst du angesprochen werden?</label>
                  <input type="text" id="snRegPrefName" value="${escapeHtml(savedName)}" placeholder="z. B. Chef / Armin">
                </div>
                <div class="sn-field">
                  <label>Was soll der Companion über dich wissen? <span class="sn-label-hint">(optional)</span></label>
                  <textarea id="snRegBio" rows="2" placeholder="z. B. Interessen, Musikgeschmack, Beruf oder worauf er achten soll...">${escapeHtml(savedBio)}</textarea>
                </div>
                <div class="sn-field">
                  <label>Dein eigener Gemini API-Key (BYOK)</label>
                  <input type="text" id="snRegApiKey" value="${escapeHtml(savedKey)}" placeholder="AIza...">
                </div>
                <div class="sn-dom-box">
                  <div class="sn-dom-box-top">
                    <span class="sn-dom-badge"><span class="sn-dot-dom"></span> Aktiver Key im Browser-DOM</span>
                    <button type="button" class="sn-mini-btn" id="snDomCopyBtn">Kopieren</button>
                  </div>
                  <code id="snDomPreviewKey">${escapeHtml(maskKey(savedKey))}</code>
                  <small>Start-Rolle: <strong>Wildcard</strong> · Profil danach jederzeit als <code>.snprofile</code> exportierbar.</small>
                </div>
                <div id="snAuthError" class="sn-form-error"></div>
                <button type="button" id="snRegSubmitBtn" class="sn-cta-btn">Konto anlegen &amp; Starten →</button>
              ` : ''}

              ${activeTab === 'import' ? `
                <label class="sn-dropzone" for="snProfileImportInput">
                  <div class="sn-dropzone-icon">📂</div>
                  <strong>.snprofile-Datei auswählen</strong>
                  <span>Stellt Anrede, Bio, API-Key, Modell &amp; Chatverlauf wieder her</span>
                  <input type="file" id="snProfileImportInput" accept=".snprofile,.json,application/json" hidden>
                </label>
                <div id="snImportPreview" class="sn-dom-box" style="display:none;"></div>
                <div id="snAuthError" class="sn-form-error"></div>
              ` : ''}
            </div>
          </section>
        </div>
      `;

      page.querySelectorAll('.sn-seg-btn').forEach(btn => {
        btn.addEventListener('click', () => this.renderAuthLanding(page, btn.dataset.tab));
      });

      const keyInput = page.querySelector('#snRegApiKey') || page.querySelector('#snLoginApiKey');
      const previewEl = page.querySelector('#snDomPreviewKey');
      const copyBtn = page.querySelector('#snDomCopyBtn');
      if (keyInput && previewEl) {
        keyInput.addEventListener('input', () => { previewEl.textContent = maskKey(keyInput.value); });
      }
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const val = (keyInput ? keyInput.value.trim() : '') || uGet(LS_KEY) || '';
          if (!val) return;
          await navigator.clipboard.writeText(val).catch(() => {});
          copyBtn.textContent = 'Kopiert ✓';
          setTimeout(() => { copyBtn.textContent = 'Kopieren'; }, 1500);
        });
      }

      const submitLogin = async () => {
        const username = page.querySelector('#snLoginUser').value.trim();
        const password = page.querySelector('#snLoginPass').value;
        const prefName = page.querySelector('#snLoginPrefName').value.trim();
        const apiKey = page.querySelector('#snLoginApiKey').value.trim();
        const errEl = page.querySelector('#snAuthError');
        errEl.textContent = '';

        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (!res.ok) return (errEl.textContent = data.error || 'Anmeldung fehlgeschlagen.');
        const uid = data.user.id;
        if (this.pendingImportProfile) {
          const p = this.pendingImportProfile;
          if (p.preferredName !== undefined) localStorage.setItem(`sn_${uid}_${LS_NAME}`, p.preferredName || '');
          if (p.userBio !== undefined) localStorage.setItem(`sn_${uid}_${LS_BIO}`, p.userBio || '');
          if (p.apiKey) localStorage.setItem(`sn_${uid}_${LS_KEY}`, p.apiKey);
          if (p.model) localStorage.setItem(`sn_${uid}_gemini_model`, p.model);
          if (p.activeCompanion) localStorage.setItem(`sn_${uid}_active_companion`, p.activeCompanion);
          if (p.language) localStorage.setItem(`sn_${uid}_lyra_language`, p.language);
          if (p.chatSessions) localStorage.setItem(`sn_${uid}_lyra_chat_sessions`, JSON.stringify(p.chatSessions));
          this.pendingImportProfile = null;
        }
        if (prefName) localStorage.setItem(`sn_${uid}_${LS_NAME}`, prefName);
        if (apiKey) localStorage.setItem(`sn_${uid}_${LS_KEY}`, apiKey);
        window.location.reload();
      };

      const loginBtn = page.querySelector('#snLoginSubmitBtn');
      if (loginBtn) {
        loginBtn.addEventListener('click', submitLogin);
        page.querySelector('#snLoginPass').addEventListener('keydown', e => { if (e.key === 'Enter') submitLogin(); });
      }

      const regBtn = page.querySelector('#snRegSubmitBtn');
      if (regBtn) {
        regBtn.addEventListener('click', async () => {
          const username = page.querySelector('#snRegUser').value.trim();
          const password = page.querySelector('#snRegPass').value;
          const prefName = page.querySelector('#snRegPrefName').value.trim();
          const bio = page.querySelector('#snRegBio').value.trim();
          const apiKey = page.querySelector('#snRegApiKey').value.trim();
          const errEl = page.querySelector('#snAuthError');
          errEl.textContent = '';

          if (!prefName) return (errEl.textContent = 'Bitte gib deine gewünschte Anrede an.');
          if (!apiKey) return (errEl.textContent = 'Bitte gib deinen eigenen Gemini API-Key (BYOK) ein.');

          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ username, password })
          });
          const data = await res.json();
          if (!res.ok) return (errEl.textContent = data.error || 'Registrierung fehlgeschlagen.');
          const uid = data.user.id;
          localStorage.setItem(`sn_${uid}_${LS_NAME}`, prefName);
          if (bio) localStorage.setItem(`sn_${uid}_${LS_BIO}`, bio);
          localStorage.setItem(`sn_${uid}_${LS_KEY}`, apiKey);
          window.location.reload();
        });
      }

      const importInput = page.querySelector('#snProfileImportInput');
      if (importInput) {
        importInput.addEventListener('change', async () => {
          const file = importInput.files?.[0];
          const errEl = page.querySelector('#snAuthError');
          const prevEl = page.querySelector('#snImportPreview');
          errEl.textContent = '';
          if (!file) return;
          try {
            const parsed = JSON.parse(await file.text());
            // 1-Klick-Login per signiertem Recovery-Token (kein Passwort nötig)
            if (parsed.recoveryToken) {
              prevEl.style.display = 'block';
              prevEl.innerHTML = `<strong>Schlüsselbund erkannt (${escapeHtml(parsed.username || 'User')})</strong><br><small>Entsperre Profil &amp; stelle Workspace wieder her...</small>`;
              const r = await fetch('/api/auth/login-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ token: parsed.recoveryToken })
              });
              const d = await r.json();
              if (r.ok && d.user) {
                this.applyProfileToNamespace(parsed, d.user.id);
                if (parsed.serverIntegrations && d.user.role === 'admin') {
                  await fetch('/api/admin/import-integrations', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify({ integrations: parsed.serverIntegrations })
                  }).catch(() => {});
                }
                window.location.reload();
                return;
              }
              errEl.textContent = d.error || 'Profil-Token ungültig – bitte mit Passwort anmelden.';
            }

            // Fallback ohne Token (z. B. Admin ohne eingebetteten Token): Passwort direkt hier abfragen
            this.pendingImportProfile = parsed;
            prevEl.style.display = 'block';
            prevEl.innerHTML = `
              <strong>Hallo ${escapeHtml(parsed.username || 'User')}!</strong>
              <small>Anrede: <code>${escapeHtml(parsed.preferredName || '—')}</code> · Key: <code>${escapeHtml(maskKey(parsed.apiKey))}</code></small>
              <div style="display:flex; gap:8px; margin-top:8px;">
                <input type="password" id="snImportPass" placeholder="Passwort zum Entsperren" style="flex:1; padding:8px 10px; border-radius:8px; background:var(--nord0); border:1px solid var(--border-subtle); color:var(--nord6);">
                <button type="button" class="sn-cta-btn" id="snImportUnlockBtn" style="width:auto; padding:8px 14px;">Entsperren →</button>
              </div>
            `;
            prevEl.querySelector('#snImportUnlockBtn').addEventListener('click', async () => {
              const pw = prevEl.querySelector('#snImportPass').value;
              const r = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ username: parsed.username, password: pw })
              });
              const d = await r.json();
              if (!r.ok) return (errEl.textContent = d.error || 'Passwort falsch.');
              this.applyProfileToNamespace(parsed, d.user.id);
              if (parsed.serverIntegrations && d.user.role === 'admin') {
                await fetch('/api/admin/import-integrations', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'same-origin',
                  body: JSON.stringify({ integrations: parsed.serverIntegrations })
                }).catch(() => {});
              }
              window.location.reload();
            });
          } catch (e) {
            errEl.textContent = 'Ungültige .snprofile-Datei.';
          }
        });
      }
    }

    // =========================================================================
    // STUFE 3 & 4: EINHEITLICHES BENUTZERKONTO-, SETTINGS- & ADMIN-DASHBOARD
    // =========================================================================
    detachSettingsNodesIfNeeded() {
      if (this.settingsNodesDetached) return;
      const modal = document.getElementById('settingsModal');
      if (!modal) return;
      this.savedSettingsBody = modal.querySelector('.modal-body');
      this.savedSettingsFooter = modal.querySelector('.modal-footer');
      const acc = this.savedSettingsBody?.querySelector('#integrationsAccordion');
      if (acc) acc.open = true;
      this.settingsNodesDetached = true;
    }

    restoreSettingsNodesBeforeRender() {
      const modalCard = document.querySelector('#settingsModal .modal-card');
      if (!modalCard) return;
      if (this.savedSettingsBody) modalCard.appendChild(this.savedSettingsBody);
      if (this.savedSettingsFooter) modalCard.appendChild(this.savedSettingsFooter);
    }

    async openAccountHub(tab = 'profile') {
      if (!this.user) return this.showAuthLanding('login');
      if (tab === 'admin' && this.user.role !== 'admin') tab = 'profile';
      this.activeHubTab = tab;
      this.detachSettingsNodesIfNeeded();

      let hub = document.getElementById('snAccountHub');
      if (!hub) {
        hub = document.createElement('div');
        hub.id = 'snAccountHub';
        hub.className = 'sn-hub-page';
        document.body.appendChild(hub);
      }
      hub.classList.add('open');
      await this.renderAccountHub(hub);
    }

    closeAccountHub() {
      this.restoreSettingsNodesBeforeRender();
      const hub = document.getElementById('snAccountHub');
      if (hub) hub.classList.remove('open');
    }

    async renderAccountHub(hub) {
      // Bestehende Settings-Nodes vor Re-Render kurz parken, damit sie nicht zerstört werden
      this.restoreSettingsNodesBeforeRender();

      const isAdmin = this.user.role === 'admin';
      const initials = (this.user.username || 'SN').slice(0, 2).toUpperCase();
      const prefName = uGet(LS_NAME) || '';
      const userBio = uGet(LS_BIO) || '';
      const domKey = uGet(LS_KEY) || '';

      let usage = { used_mb: this.user.used_mb || 0, quota_mb: this.user.storage_quota_mb || 0 };
      try {
        const r = await fetch('/api/auth/storage-usage', { credentials: 'same-origin' });
        if (r.ok) usage = await r.json();
      } catch (e) {}

      const quotaPct = usage.quota_mb > 0 ? Math.min(100, Math.round((usage.used_mb / usage.quota_mb) * 100)) : 0;
      const quotaLabel = usage.quota_mb > 0 ? `${usage.used_mb} MB von ${usage.quota_mb} MB (${quotaPct}%)` : `${usage.used_mb} MB belegt · Unbegrenzt`;

      hub.innerHTML = `
        <header class="sn-hub-topbar">
          <div class="sn-hub-topbar-left">
            <button type="button" class="sn-back-btn" id="snHubBackBtn">← Zurück zum Companion</button>
            <div class="sn-hub-title-group">
              <span class="sn-hub-eyebrow">STATION NORTH ACCOUNT</span>
              <h2>Konto, Einstellungen &amp; Integrationen</h2>
            </div>
          </div>
          <div class="sn-hub-topbar-right">
            <div class="sn-user-pill">
              <span class="sn-avatar">${escapeHtml(initials)}</span>
              <div>
                <strong>${escapeHtml(this.user.username)}</strong>
                <small>${escapeHtml(roleLabel(this.user.role))}</small>
              </div>
            </div>
            <button type="button" class="sn-mini-btn sn-danger-outline" id="snHubLogoutBtn">Abmelden</button>
          </div>
        </header>

        <div class="sn-hub-layout">
          <nav class="sn-hub-nav">
            <div class="sn-hub-nav-group">MEIN KONTO</div>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'profile' ? 'active' : ''}" data-hub-tab="profile">
              <span>👤</span> Profil &amp; Sicherung
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'domkey' ? 'active' : ''}" data-hub-tab="domkey">
              <span>🔑</span> API-Key (DOM)
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'companion' ? 'active' : ''}" data-hub-tab="companion">
              <span>🤖</span> Companion &amp; Integrationen
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'perms' ? 'active' : ''}" data-hub-tab="perms">
              <span>🔌</span> Freigaben &amp; Speicher
            </button>
            ${isAdmin ? `
              <div class="sn-hub-nav-group" style="margin-top:16px;">ADMINISTRATION</div>
              <button type="button" class="sn-hub-nav-item sn-hub-nav-admin ${this.activeHubTab === 'admin' ? 'active' : ''}" data-hub-tab="admin">
                <span>🛡️</span> Admin Control Plane
              </button>
            ` : ''}
          </nav>

          <main class="sn-hub-content">
            ${this.activeHubTab === 'profile' ? `
              <div class="sn-section-head">
                <h3>Profil, Anrede &amp; Persönlicher Kontext</h3>
                <p>Lege fest, wie dich dein Companion anspricht und was er über dich wissen soll.</p>
              </div>
              <div class="sn-settings-card">
                <div class="sn-info-grid">
                  <div class="sn-info-tile">
                    <span>Benutzername (Server)</span>
                    <strong>${escapeHtml(this.user.username)}</strong>
                  </div>
                  <div class="sn-info-tile">
                    <span>Account-ID</span>
                    <strong><code>${escapeHtml(this.user.id)}</code></strong>
                  </div>
                  <div class="sn-info-tile">
                    <span>Aktuelle Rolle</span>
                    <strong><span class="sn-role-badge role-${escapeHtml(this.user.role)}">${escapeHtml(roleLabel(this.user.role))}</span></strong>
                  </div>
                </div>
                <div class="sn-field" style="margin-top:18px;">
                  <label>Wunsch-Anrede <span class="sn-label-hint">(lokal im Browser-DOM)</span></label>
                  <input type="text" id="usPrefName" value="${escapeHtml(prefName)}" placeholder="z. B. Chef / Armin">
                </div>
                <div class="sn-field" style="margin-top:14px;">
                  <label>Was soll der Companion über dich wissen? <span class="sn-label-hint">(persönlicher Kontext im DOM)</span></label>
                  <textarea id="usUserBio" rows="3" placeholder="z. B. Deine Interessen, dein Musikgeschmack, dein Beruf oder worauf der Agent besonders achten soll...">${escapeHtml(userBio)}</textarea>
                </div>
                <div class="sn-card-actions">
                  <button type="button" class="sn-cta-btn" id="usSaveProfileBtn" style="width:auto;">Änderungen übernehmen</button>
                  <span id="usSaveProfileMsg" class="sn-toast-inline"></span>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>📦 Profil sichern (USB-Stick Schlüsselbund) &amp; Geräteschutz</h4>
                <p class="sn-muted">Speichere dein komplettes Profil (inkl. Anrede, Bio, API-Key, Modell, Stimme, Chats &amp; Tasks) als <code>.snprofile</code>. Mit eingebettetem Auto-Login-Schlüssel kannst du dich am anderen Gerät mit 1 Klick einloggen.</p>
                <label style="display:inline-flex; align-items:center; gap:8px; margin-top:10px; font-size:12.5px; color:var(--nord5); cursor:pointer;">
                  <input type="checkbox" id="usIncludeTokenCheck" ${isAdmin ? '' : 'checked'}>
                  <span>Signierten Auto-Login-Schlüssel einbetten (1-Klick-Login ohne Passwort)</span>
                </label>
                <div class="sn-card-actions" style="flex-wrap:wrap;">
                  <button type="button" class="sn-mini-btn" id="usExportProfileBtn">💾 Profil herunterladen (.snprofile)</button>
                  <button type="button" class="sn-mini-btn" id="usRevokeTokensBtn">🔑 Alte .snprofile-Tokens sperren</button>
                  <button type="button" class="sn-danger-solid-btn" id="usWipeBtn">🧹 Browser-Wipe (Session &amp; DOM löschen)</button>
                </div>
                <span id="usSecurityToast" class="sn-toast-inline" style="display:block; margin-top:8px;"></span>
              </div>
            ` : ''}

            ${this.activeHubTab === 'domkey' ? `
              <div class="sn-section-head">
                <h3>API-Key (Client-DOM)</h3>
                <p>Dein Gemini-Key bleibt strikt lokal in diesem Browser und wird niemals auf dem Server gespeichert.</p>
              </div>
              <div class="sn-settings-card">
                <div class="sn-field">
                  <label>Eigener Gemini API-Key (BYOK)</label>
                  <div class="sn-input-with-btn">
                    <input type="password" id="usApiKey" value="${escapeHtml(domKey)}" placeholder="AIza...">
                    <button type="button" class="sn-mini-btn" id="usCopyKeyBtn">Kopieren</button>
                  </div>
                </div>
                <div class="sn-dom-box" style="margin-top:12px;">
                  <div class="sn-dom-box-top">
                    <span class="sn-dom-badge"><span class="sn-dot-dom"></span> Aktuell im Browser-DOM</span>
                  </div>
                  <code id="usDomMask">${escapeHtml(maskKey(domKey))}</code>
                </div>
                <div class="sn-card-actions">
                  <button type="button" class="sn-cta-btn" id="usSaveKeyBtn" style="width:auto;">Key aktivieren</button>
                  <span id="usSaveKeyMsg" class="sn-toast-inline"></span>
                </div>
              </div>
            ` : ''}

            ${this.activeHubTab === 'companion' ? `
              <div class="sn-section-head">
                <h3>Companion, KI-Modell &amp; Offene Integrationen</h3>
                <p>Wähle deinen Begleiter, Sprache, Stimme und verbinde deine persönlichen Dienste (Wetter, Kalender, Medien).</p>
              </div>
              <div id="snMountedSettingsHost" class="sn-settings-card sn-mounted-settings"></div>
            ` : ''}

            ${this.activeHubTab === 'perms' ? `
              <div class="sn-section-head">
                <h3>Alle Plugins, Freigaben &amp; Speicher</h3>
                <p>Freie Standard-Plugins stehen jedem Konto sofort zur Verfügung. Server-Medien-Plugins schaltet der Admin frei.</p>
              </div>
              <div class="sn-settings-card">
                <h4>🌍 Frei zugängliche Standard-Plugins</h4>
                <div class="sn-perm-list" style="margin-top:10px;">
                  <div class="sn-perm-row"><div><strong>☀️ Wetter (Open-Meteo)</strong><small>Live-Wetterdaten für deine Stadt</small></div><span class="sn-status-pill ok">Freigeschaltet (Alle)</span></div>
                  <div class="sn-perm-row"><div><strong>📅 Kalender (iCal / .ics)</strong><small>Termine &amp; Tagesbriefings</small></div><span class="sn-status-pill ok">Freigeschaltet (Alle)</span></div>
                  <div class="sn-perm-row"><div><strong>🗺️ Navigation (OpenStreetMap)</strong><small>Routen &amp; Adresssuche</small></div><span class="sn-status-pill ok">Freigeschaltet (Alle)</span></div>
                  <div class="sn-perm-row"><div><strong>🔍 Websuche &amp; 🏢 Firmensuche (DUNS)</strong><small>Aktuelle Web- &amp; Unternehmensdaten</small></div><span class="sn-status-pill ok">Freigeschaltet (Alle)</span></div>
                  <div class="sn-perm-row"><div><strong>📻 Station North Radio</strong><small>Live-Stream &amp; Jingles direkt in der App</small></div><span class="sn-status-pill ok">Freigeschaltet (Alle)</span></div>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>🖥️ Admin-gesteuerte Maschinen-Plugins</h4>
                <div class="sn-perm-list" style="margin-top:10px;">
                  <div class="sn-perm-row">
                    <div><strong>🎬 Jellyfin (Filme &amp; Serien)</strong><small>Medien suchen &amp; im Player abspielen</small></div>
                    <span class="sn-status-pill ${this.user.perm_jellyfin_read ? 'ok' : 'locked'}">${this.user.perm_jellyfin_read ? 'Freigeschaltet' : 'Gesperrt (403)'}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div><strong>🎵 Navidrome (Musik &amp; Alben)</strong><small>Musikbibliothek durchsuchen &amp; streamen</small></div>
                    <span class="sn-status-pill ${this.user.perm_navidrome_read ? 'ok' : 'locked'}">${this.user.perm_navidrome_read ? 'Freigeschaltet' : 'Gesperrt (403)'}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div><strong>⬇️ MeTube Downloads</strong><small>Downloads in deinen isolierten User-Ordner</small></div>
                    <span class="sn-status-pill ${this.user.perm_downloader_queue ? 'ok' : 'locked'}">${this.user.perm_downloader_queue ? 'Freigeschaltet' : 'Gesperrt (403)'}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div><strong>🔑 BYOK-Regel (Eigener KI-Key)</strong><small>Erforderlich für Chat-Anfragen</small></div>
                    <span class="sn-status-pill ${this.user.require_byok ? 'warn' : 'ok'}">${this.user.require_byok ? 'Eigener Key Pflicht' : 'Optional (Server-Fallback)'}</span>
                  </div>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>💾 Dein Speicherplatz</h4>
                <p class="sn-muted">${escapeHtml(quotaLabel)}</p>
                <div class="sn-progress-track"><div class="sn-progress-fill" style="width:${quotaPct}%"></div></div>
              </div>
            ` : ''}

            ${this.activeHubTab === 'security' ? `
              <div class="sn-section-head">
                <h3>Geräteschutz &amp; Browser-Wipe</h3>
                <p>Entferne an fremden Rechnern alle lokalen Browser-Daten restlos.</p>
              </div>
              <div class="sn-settings-card sn-danger-card">
                <h4>🧹 Browser-Session &amp; DOM löschen (Wipe)</h4>
                <p class="sn-muted">Löscht <code>localStorage</code> (API-Key, Anrede, Bio, Chatverlauf), <code>sessionStorage</code> und meldet deine Server-Session sofort ab.</p>
                <button type="button" class="sn-danger-solid-btn" id="usWipeBtn" style="margin-top:14px;">Browser-Daten jetzt komplett löschen &amp; Abmelden</button>
              </div>
            ` : ''}

            ${this.activeHubTab === 'admin' && isAdmin ? `
              <div class="sn-section-head">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                  <div>
                    <h3>🛡️ Admin Control Plane</h3>
                    <p style="margin-bottom:0;">Verwalte alle Nutzer, Rollen, KI-Key-Regeln, Maschinen-Rechte und Quotas.</p>
                  </div>
                  <button type="button" class="sn-mini-btn" id="snCreateDemoUserBtn">+ Demo-User anlegen</button>
                </div>
              </div>
              <div id="snAdminStatsGrid" class="sn-kpi-grid" style="margin-top:14px;"></div>
              <div class="sn-admin-toolbar">
                <input type="text" id="snAdminSearch" placeholder="🔍 Suche Benutzername oder ID...">
                <select id="snAdminRoleFilter">
                  <option value="all">Alle Rollen</option>
                  <option value="wildcard">Wildcard</option>
                  <option value="guest">Gast</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div id="snAdminUserList" class="sn-admin-cards"></div>
            ` : ''}
          </main>
        </div>
      `;

      // Wenn Tab "companion" aktiv ist, hänge die echten #settingsModal-Elemente dort nahtlos ein
      if (this.activeHubTab === 'companion') {
        const host = hub.querySelector('#snMountedSettingsHost');
        if (host && this.savedSettingsBody) host.appendChild(this.savedSettingsBody);
        if (host && this.savedSettingsFooter) host.appendChild(this.savedSettingsFooter);
      }

      hub.querySelector('#snHubBackBtn').addEventListener('click', () => this.closeAccountHub());
      hub.querySelector('#snHubLogoutBtn').addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        window.location.reload();
      });

      hub.querySelectorAll('.sn-hub-nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
          this.activeHubTab = btn.dataset.hubTab;
          this.renderAccountHub(hub);
        });
      });

      const saveProfBtn = hub.querySelector('#usSaveProfileBtn');
      if (saveProfBtn) {
        saveProfBtn.addEventListener('click', () => {
          const valName = hub.querySelector('#usPrefName').value.trim();
          const valBio = hub.querySelector('#usUserBio').value.trim();
          if (valName) uSet(LS_NAME, valName);
          else uDel(LS_NAME);
          if (valBio) uSet(LS_BIO, valBio);
          else uDel(LS_BIO);
          this.updateSidebarForUser();
          const msg = hub.querySelector('#usSaveProfileMsg');
          msg.textContent = '✓ Übernommen';
          setTimeout(() => { msg.textContent = ''; }, 2000);
        });
      }

      const quickExportBtn = hub.querySelector('#usQuickExportBtn');
      if (quickExportBtn) quickExportBtn.addEventListener('click', () => this.exportSnProfile());

      const saveKeyBtn = hub.querySelector('#usSaveKeyBtn');
      if (saveKeyBtn) {
        saveKeyBtn.addEventListener('click', () => {
          const val = hub.querySelector('#usApiKey').value.trim();
          if (val) uSet(LS_KEY, val);
          else uDel(LS_KEY);
          hub.querySelector('#usDomMask').textContent = maskKey(val);
          this.updateSidebarForUser();
          const msg = hub.querySelector('#usSaveKeyMsg');
          msg.textContent = '✓ Key aktiv';
          setTimeout(() => { msg.textContent = ''; }, 2000);
        });
      }

      const copyKeyBtn = hub.querySelector('#usCopyKeyBtn');
      if (copyKeyBtn) {
        copyKeyBtn.addEventListener('click', async () => {
          const val = hub.querySelector('#usApiKey').value.trim();
          if (!val) return;
          await navigator.clipboard.writeText(val).catch(() => {});
          copyKeyBtn.textContent = 'Kopiert ✓';
          setTimeout(() => { copyKeyBtn.textContent = 'Kopieren'; }, 1500);
        });
      }

      const exportBtn = hub.querySelector('#usExportProfileBtn');
      if (exportBtn) {
        exportBtn.addEventListener('click', () => {
          const inc = hub.querySelector('#usIncludeTokenCheck');
          this.exportSnProfile(inc ? inc.checked : true);
        });
      }

      const revokeBtn = hub.querySelector('#usRevokeTokensBtn');
      if (revokeBtn) {
        revokeBtn.addEventListener('click', async () => {
          if (!confirm('Alle bisher exportierten .snprofile-Login-Tokens für dieses Konto sofort sperren?')) return;
          const r = await fetch('/api/auth/revoke-profile-tokens', { method: 'POST', credentials: 'same-origin' });
          if (r.ok) {
            const t = hub.querySelector('#usSecurityToast');
            if (t) t.textContent = '✓ Alle alten .snprofile-Tokens wurden gesperrt.';
          }
        });
      }

      const importInput = hub.querySelector('#usImportProfileInput');
      if (importInput) {
        importInput.addEventListener('change', async () => {
          const file = importInput.files?.[0];
          const msg = hub.querySelector('#usProfileTransferMsg');
          if (!file) return;
          try {
            await this.importSnProfileFile(file);
            this.updateSidebarForUser();
            msg.textContent = '✓ Profil geladen — lade Seite neu...';
            setTimeout(() => window.location.reload(), 900);
          } catch (e) {
            alert('Ungültige .snprofile-Datei.');
          }
        });
      }

      const wipeBtn = hub.querySelector('#usWipeBtn');
      if (wipeBtn) {
        wipeBtn.addEventListener('click', async () => {
          if (!confirm('Alle lokalen Browser-Daten dieses Kontos (API-Key, Anrede, Bio, Chatverlauf) löschen und abmelden?')) return;
          try {
            const prefix = `sn_${this.user.id}_`;
            Object.keys(localStorage).forEach(k => {
              if (k.startsWith(prefix)) localStorage.removeItem(k);
            });
          } catch (e) {}
          try { sessionStorage.clear(); } catch (e) {}
          await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
          window.location.reload();
        });
      }

      if (this.activeHubTab === 'admin' && isAdmin) {
        await this.bindAdminControlPlane(hub);
      }
    }

    async bindAdminControlPlane(hub) {
      const searchEl = hub.querySelector('#snAdminSearch');
      const filterEl = hub.querySelector('#snAdminRoleFilter');
      const statsEl = hub.querySelector('#snAdminStatsGrid');
      const listEl = hub.querySelector('#snAdminUserList');
      const demoBtn = hub.querySelector('#snCreateDemoUserBtn');

      const loadUsers = async () => {
        const q = encodeURIComponent(searchEl.value.trim());
        const role = encodeURIComponent(filterEl.value);
        const res = await fetch(`/api/admin/users?q=${q}&role=${role}`, { credentials: 'same-origin' });
        const data = await res.json();
        if (!res.ok) return;

        const st = data.stats || {};
        statsEl.innerHTML = `
          <div class="sn-kpi-card"><span>Gesamt-User</span><strong>${st.total || 0}</strong></div>
          <div class="sn-kpi-card"><span>Wildcards</span><strong>${st.wildcards || 0}</strong></div>
          <div class="sn-kpi-card"><span>Gäste</span><strong>${st.guests || 0}</strong></div>
          <div class="sn-kpi-card"><span>Admins</span><strong>${st.admins || 0}</strong></div>
        `;

        listEl.innerHTML = (data.users || []).map(u => `
          <div class="sn-admin-card-item" data-uid="${escapeHtml(u.id)}">
            <div class="sn-admin-card-top">
              <div class="sn-admin-identity">
                <span class="sn-avatar">${escapeHtml((u.username || 'U').slice(0, 2).toUpperCase())}</span>
                <div>
                  <strong>${escapeHtml(u.username)} ${u.id === this.user.id ? '<span class="sn-role-badge role-admin">Du</span>' : ''}</strong>
                  <small>${escapeHtml(u.id)} · ${u.used_mb || 0} MB belegt</small>
                </div>
              </div>
              <div class="sn-admin-role-quota">
                <select class="adm-role">
                  <option value="wildcard" ${u.role === 'wildcard' ? 'selected' : ''}>Wildcard</option>
                  <option value="guest" ${u.role === 'guest' ? 'selected' : ''}>Gast</option>
                  <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                </select>
                <div class="sn-quota-input">
                  <input type="number" class="adm-quota" value="${Number(u.storage_quota_mb || 0)}" min="0">
                  <span>MB</span>
                </div>
              </div>
            </div>

            <div class="sn-switch-grid">
              <label class="sn-switch-item"><span>Eigener KI-Key (BYOK)</span><input type="checkbox" class="adm-byok" ${u.require_byok ? 'checked' : ''}></label>
              <label class="sn-switch-item"><span>Jellyfin lesen</span><input type="checkbox" class="adm-jf" ${u.perm_jellyfin_read ? 'checked' : ''}></label>
              <label class="sn-switch-item"><span>Navidrome lesen</span><input type="checkbox" class="adm-nd" ${u.perm_navidrome_read ? 'checked' : ''}></label>
              <label class="sn-switch-item"><span>MeTube Downloads</span><input type="checkbox" class="adm-mt" ${u.perm_downloader_queue ? 'checked' : ''}></label>
            </div>

            <div class="sn-admin-card-foot">
              <span class="adm-toast sn-toast-inline"></span>
              <div class="sn-admin-btn-group">
                ${u.id !== this.user.id ? `<button type="button" class="sn-mini-btn adm-switch-btn">⚡ Als User testen</button>` : ''}
                <button type="button" class="sn-mini-btn adm-reset-btn">🔑 Passwort Reset</button>
                <button type="button" class="sn-mini-btn sn-danger-outline adm-del-btn">🗑️ Löschen</button>
                <button type="button" class="sn-cta-btn adm-save-btn" style="width:auto; padding:8px 16px;">Speichern</button>
              </div>
            </div>
          </div>
        `).join('') || '<div class="sn-settings-card"><p class="sn-muted">Keine Benutzer gefunden.</p></div>';

        listEl.querySelectorAll('.sn-admin-card-item').forEach(card => {
          const uid = card.dataset.uid;
          const toast = card.querySelector('.adm-toast');

          card.querySelector('.adm-save-btn').addEventListener('click', async () => {
            const body = {
              role: card.querySelector('.adm-role').value,
              storage_quota_mb: Number(card.querySelector('.adm-quota').value || 0),
              require_byok: card.querySelector('.adm-byok').checked,
              perm_jellyfin_read: card.querySelector('.adm-jf').checked,
              perm_navidrome_read: card.querySelector('.adm-nd').checked,
              perm_downloader_queue: card.querySelector('.adm-mt').checked
            };
            const r = await fetch(`/api/admin/users/${encodeURIComponent(uid)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify(body)
            });
            const d = await r.json();
            if (!r.ok) return alert(d.error || 'Fehler beim Speichern');
            toast.textContent = '✓ Gespeichert';
            setTimeout(() => { loadUsers(); }, 600);
          });

          card.querySelector('.adm-reset-btn').addEventListener('click', async () => {
            const pw = prompt('Neues Passwort für diesen User (mind. 4 Zeichen):');
            if (!pw) return;
            const r = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/reset-password`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({ password: pw })
            });
            const d = await r.json();
            if (!r.ok) return alert(d.error || 'Fehler');
            toast.textContent = '✓ Passwort geändert';
            setTimeout(() => { toast.textContent = ''; }, 2000);
          });

          const switchBtn = card.querySelector('.adm-switch-btn');
          if (switchBtn) {
            switchBtn.addEventListener('click', async () => {
              const r = await fetch(`/api/admin/switch-user/${encodeURIComponent(uid)}`, { method: 'POST', credentials: 'same-origin' });
              if (r.ok) window.location.reload();
            });
          }

          card.querySelector('.adm-del-btn').addEventListener('click', async () => {
            if (!confirm('Diesen User wirklich löschen?')) return;
            const r = await fetch(`/api/admin/users/${encodeURIComponent(uid)}`, { method: 'DELETE', credentials: 'same-origin' });
            const d = await r.json();
            if (!r.ok) return alert(d.error || 'Fehler');
            await loadUsers();
          });
        });
      };

      if (demoBtn) {
        demoBtn.addEventListener('click', async () => {
          const r = await fetch('/api/admin/demo-user', { method: 'POST', credentials: 'same-origin' });
          const d = await r.json();
          if (r.ok) {
            if (!d.created) alert('Demo-User existiert bereits (demo-user / demo1234).');
            await loadUsers();
          }
        });
      }

      searchEl.addEventListener('input', loadUsers);
      filterEl.addEventListener('change', loadUsers);
      await loadUsers();
    }
  }

  let resolveAuthReady;
  window.snAuthReady = new Promise(res => { resolveAuthReady = res; });

  window.addEventListener('DOMContentLoaded', async () => {
    window.snAuthPortal = new AuthPortal();
    await window.snAuthPortal.initDone;
    resolveAuthReady(window.snCurrentUser || null);
  });
})();
