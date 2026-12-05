// Station North Companion — Premium Onboarding Startseite, Benutzerkonto-Hub & Admin Control Plane
(function () {
  const LS_KEY = 'sn_user_api_key';
  const LS_NAME = 'sn_preferred_name';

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
      this.init();
    }

    async init() {
      this.injectSidebarButtons();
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
    }

    injectSidebarButtons() {
      const footer = document.querySelector('#sidebarPane .sidebar-footer');
      if (!footer || document.getElementById('openUserSpaceBtn')) return;

      const userSpaceBtn = document.createElement('button');
      userSpaceBtn.id = 'openUserSpaceBtn';
      userSpaceBtn.className = 'sidebar-settings-btn sn-sidebar-user-btn';
      userSpaceBtn.style.marginBottom = '6px';
      userSpaceBtn.innerHTML = `
        <span class="btn-icon">👤</span>
        <div class="btn-info">
          <span class="btn-name">Benutzerkonto</span>
          <span class="btn-sub" id="sidebarUserSub">Nicht angemeldet</span>
        </div>
      `;
      userSpaceBtn.addEventListener('click', () => this.openAccountHub('profile'));

      const adminBtn = document.createElement('button');
      adminBtn.id = 'openAdminPanelBtn';
      adminBtn.className = 'sidebar-settings-btn sn-sidebar-admin-btn';
      adminBtn.style.marginBottom = '6px';
      adminBtn.style.display = 'none';
      adminBtn.innerHTML = `
        <span class="btn-icon">🛡️</span>
        <div class="btn-info">
          <span class="btn-name">Admin Control Plane</span>
          <span class="btn-sub">User &amp; Rechte verwalten</span>
        </div>
      `;
      adminBtn.addEventListener('click', () => this.openAccountHub('admin'));

      footer.prepend(adminBtn);
      footer.prepend(userSpaceBtn);
    }

    updateSidebarForUser() {
      const sub = document.getElementById('sidebarUserSub');
      const adminBtn = document.getElementById('openAdminPanelBtn');
      const apiSub = document.getElementById('apiKeyStatusText');
      if (sub) {
        if (this.user) {
          const pref = localStorage.getItem(LS_NAME);
          sub.textContent = `${pref || this.user.username} · ${roleLabel(this.user.role)}`;
        } else {
          sub.textContent = 'Nicht angemeldet';
        }
      }
      if (adminBtn) {
        adminBtn.style.display = this.user && this.user.role === 'admin' ? 'flex' : 'none';
      }
      if (apiSub) {
        const k = localStorage.getItem(LS_KEY);
        apiSub.textContent = k
          ? `DOM-Key: ${maskKey(k)}`
          : (this.user && !this.user.require_byok ? 'Server-Key aktiv' : 'Eigenen API-Key hinterlegen');
      }
    }

    // =========================================================================
    // STUFE 2: HOCHWERTIGE ONBOARDING-STARTSEITE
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
      const savedKey = localStorage.getItem(LS_KEY) || '';
      const savedName = localStorage.getItem(LS_NAME) || '';

      page.innerHTML = `
        <div class="sn-landing-bg-glow"></div>
        <div class="sn-landing-shell">
          <section class="sn-landing-hero">
            <div class="sn-brand-badge">
              <span class="sn-dot-live"></span>
              STATION NORTH · COMPANION SUITE
            </div>
            <h1 class="sn-hero-title">Dein visueller KI-Begleiter.<br><span>Privat im Browser.</span></h1>
            <p class="sn-hero-subtitle">
              Verbinde dich mit deinem persönlichen Companion, verwalte deine Medien-Tools und behalte die volle Kontrolle über deinen eigenen API-Key.
            </p>

            <div class="sn-feature-grid">
              <div class="sn-feature-card">
                <div class="sn-feature-icon">🔐</div>
                <div>
                  <strong>Zero-Trust Key-Trennung (BYOK)</strong>
                  <p>Dein API-Key und deine Wunsch-Anrede bleiben ausschließlich in deinem Browser-DOM – niemals auf dem Server gespeichert.</p>
                </div>
              </div>
              <div class="sn-feature-card">
                <div class="sn-feature-icon">🎛️</div>
                <div>
                  <strong>Saubere Rechte &amp; Rollen</strong>
                  <p>Jeder Account startet isoliert. Medien-Plugins wie Jellyfin, Navidrome &amp; MeTube werden gezielt vom Admin freigeschaltet.</p>
                </div>
              </div>
              <div class="sn-feature-card">
                <div class="sn-feature-icon">📦</div>
                <div>
                  <strong>Portables .snprofile</strong>
                  <p>Exportiere dein Profil als Datei und nimm Name, Key und Chatverlauf auf jedes andere Gerät mit.</p>
                </div>
              </div>
            </div>
          </section>

          <section class="sn-landing-card">
            <div class="sn-card-header">
              <h2>${activeTab === 'login' ? 'Willkommen zurück' : activeTab === 'register' ? 'Neues Konto erstellen' : 'Profil wiederherstellen'}</h2>
              <p>${activeTab === 'login' ? 'Melde dich mit deinem Station-North-Konto an.' : activeTab === 'register' ? 'Lege dein Server-Konto und deinen lokalen Browser-Key an.' : 'Lade eine bestehende .snprofile-Datei hoch.'}</p>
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
                  <input type="text" id="snLoginUser" placeholder="z. B. sn-admin oder armin" autocomplete="username">
                </div>
                <div class="sn-field">
                  <label>Passwort</label>
                  <input type="password" id="snLoginPass" placeholder="••••••••••••" autocomplete="current-password">
                </div>
                <div class="sn-field">
                  <label>Wunsch-Anrede <span class="sn-label-hint">(lokal im Browser)</span></label>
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
                  <label>Dein eigener Gemini API-Key (BYOK)</label>
                  <input type="text" id="snRegApiKey" value="${escapeHtml(savedKey)}" placeholder="AIza...">
                </div>
                <div class="sn-dom-box">
                  <div class="sn-dom-box-top">
                    <span class="sn-dom-badge"><span class="sn-dot-dom"></span> Aktiver Key im Browser-DOM</span>
                    <button type="button" class="sn-mini-btn" id="snDomCopyBtn">Kopieren</button>
                  </div>
                  <code id="snDomPreviewKey">${escapeHtml(maskKey(savedKey))}</code>
                  <small>Start-Rolle auf dem Server: <strong>Wildcard</strong> · Key verlässt nie unkontrolliert deinen Browser.</small>
                </div>
                <div id="snAuthError" class="sn-form-error"></div>
                <button type="button" id="snRegSubmitBtn" class="sn-cta-btn">Konto anlegen &amp; Starten →</button>
              ` : ''}

              ${activeTab === 'import' ? `
                <label class="sn-dropzone" for="snProfileImportInput">
                  <div class="sn-dropzone-icon">📂</div>
                  <strong>.snprofile-Datei auswählen</strong>
                  <span>Stellt Anrede, API-Key, Modell &amp; Chatverlauf in diesem Browser wieder her</span>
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
        keyInput.addEventListener('input', () => {
          previewEl.textContent = maskKey(keyInput.value);
        });
      }
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const val = (keyInput ? keyInput.value.trim() : '') || localStorage.getItem(LS_KEY) || '';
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
        if (!res.ok) {
          errEl.textContent = data.error || 'Anmeldung fehlgeschlagen.';
          return;
        }
        if (prefName) localStorage.setItem(LS_NAME, prefName);
        if (apiKey) localStorage.setItem(LS_KEY, apiKey);
        window.location.reload();
      };

      const loginBtn = page.querySelector('#snLoginSubmitBtn');
      if (loginBtn) {
        loginBtn.addEventListener('click', submitLogin);
        page.querySelector('#snLoginPass').addEventListener('keydown', e => {
          if (e.key === 'Enter') submitLogin();
        });
      }

      const regBtn = page.querySelector('#snRegSubmitBtn');
      if (regBtn) {
        regBtn.addEventListener('click', async () => {
          const username = page.querySelector('#snRegUser').value.trim();
          const password = page.querySelector('#snRegPass').value;
          const prefName = page.querySelector('#snRegPrefName').value.trim();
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
          if (!res.ok) {
            errEl.textContent = data.error || 'Registrierung fehlgeschlagen.';
            return;
          }
          localStorage.setItem(LS_NAME, prefName);
          localStorage.setItem(LS_KEY, apiKey);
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
            if (parsed.preferredName) localStorage.setItem(LS_NAME, parsed.preferredName);
            if (parsed.apiKey) localStorage.setItem(LS_KEY, parsed.apiKey);
            if (parsed.model) localStorage.setItem('gemini_model', parsed.model);
            if (parsed.activeCompanion) localStorage.setItem('active_companion', parsed.activeCompanion);
            if (parsed.language) localStorage.setItem('lyra_language', parsed.language);
            if (parsed.chatSessions) localStorage.setItem('lyra_chat_sessions', JSON.stringify(parsed.chatSessions));
            prevEl.style.display = 'block';
            prevEl.innerHTML = `<strong>Profil wiederhergestellt ✓</strong><br>Anrede: <code>${escapeHtml(parsed.preferredName || '—')}</code> · Key: <code>${escapeHtml(maskKey(parsed.apiKey))}</code><br><small>Wechsle jetzt auf „Anmelden“ und logge dich mit deinem Server-Konto ein.</small>`;
          } catch (e) {
            errEl.textContent = 'Ungültige .snprofile-Datei.';
          }
        });
      }
    }

    // =========================================================================
    // STUFE 3 & 4: VOLLBILD-KONTO-SEITE (USER-SPACE + ADMIN CONTROL PLANE)
    // =========================================================================
    async openAccountHub(tab = 'profile') {
      if (!this.user) return this.showAuthLanding('login');
      if (tab === 'admin' && this.user.role !== 'admin') tab = 'profile';
      this.activeHubTab = tab;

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
      const hub = document.getElementById('snAccountHub');
      if (hub) hub.classList.remove('open');
    }

    async renderAccountHub(hub) {
      const isAdmin = this.user.role === 'admin';
      const initials = (this.user.username || 'SN').slice(0, 2).toUpperCase();
      const prefName = localStorage.getItem(LS_NAME) || '';
      const domKey = localStorage.getItem(LS_KEY) || '';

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
              <h2>Benutzerkonto &amp; Einstellungen</h2>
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
              <span>👤</span> Profil &amp; Anrede
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'domkey' ? 'active' : ''}" data-hub-tab="domkey">
              <span>🔑</span> API-Key (DOM) &amp; Export
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'perms' ? 'active' : ''}" data-hub-tab="perms">
              <span>🔌</span> Freigaben &amp; Speicher
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'security' ? 'active' : ''}" data-hub-tab="security">
              <span>🧹</span> Geräteschutz (Wipe)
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
                <h3>Profil &amp; Persönliche Anrede</h3>
                <p>Verwalte deine Server-Identität und wie dich dein Companion im Gespräch anspricht.</p>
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
                  <label>Wunsch-Anrede <span class="sn-label-hint">(ausschließlich im Browser-DOM gespeichert)</span></label>
                  <input type="text" id="usPrefName" value="${escapeHtml(prefName)}" placeholder="z. B. Chef / Armin">
                </div>
                <div class="sn-card-actions">
                  <button type="button" class="sn-cta-btn" id="usSaveProfileBtn" style="width:auto;">Anrede speichern</button>
                  <span id="usSaveProfileMsg" class="sn-toast-inline"></span>
                </div>
              </div>
            ` : ''}

            ${this.activeHubTab === 'domkey' ? `
              <div class="sn-section-head">
                <h3>API-Key (Client-DOM) &amp; Portables Profil</h3>
                <p>Dein Gemini-Key bleibt strikt lokal in diesem Browser und wird bei Anfragen per Header übertragen.</p>
              </div>
              <div class="sn-settings-card">
                <div class="sn-field">
                  <label>Eigener Gemini API-Key (BYOK)</label>
                  <div class="sn-input-with-btn">
                    <input type="password" id="usApiKey" value="${escapeHtml(domKey)}" placeholder="AIza...">
                    <button type="button" class="sn-mini-btn" id="usCopyKeyBtn">Kopieren</button>
                  </div>
                </div>
                <div class="sn-dom-box">
                  <div class="sn-dom-box-top">
                    <span class="sn-dom-badge"><span class="sn-dot-dom"></span> Aktuell im Browser-DOM</span>
                  </div>
                  <code id="usDomMask">${escapeHtml(maskKey(domKey))}</code>
                </div>
                <div class="sn-card-actions">
                  <button type="button" class="sn-cta-btn" id="usSaveKeyBtn" style="width:auto;">Key im Browser speichern</button>
                  <span id="usSaveKeyMsg" class="sn-toast-inline"></span>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>📦 Profil exportieren (.snprofile)</h4>
                <p class="sn-muted">Sichert deine Anrede, deinen lokalen Key, Modell-Einstellungen und den Chatverlauf als JSON-Datei für den schnellen Umzug auf ein neues Gerät.</p>
                <button type="button" class="sn-mini-btn" id="usExportProfileBtn" style="margin-top:10px;">💾 .snprofile herunterladen</button>
              </div>
            ` : ''}

            ${this.activeHubTab === 'perms' ? `
              <div class="sn-section-head">
                <h3>Maschinen-Freigaben &amp; Speicher-Quota</h3>
                <p>Übersicht über die vom Admin freigegebenen Dienste für dein Konto.</p>
              </div>
              <div class="sn-settings-card">
                <div class="sn-perm-list">
                  <div class="sn-perm-row">
                    <div>
                      <strong>🎬 Jellyfin (Filme &amp; Serien)</strong>
                      <small>Medien suchen und direkt im Companion-Player abspielen</small>
                    </div>
                    <span class="sn-status-pill ${this.user.perm_jellyfin_read ? 'ok' : 'locked'}">${this.user.perm_jellyfin_read ? 'Freigeschaltet' : 'Gesperrt (403)'}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div>
                      <strong>🎵 Navidrome (Musik &amp; Alben)</strong>
                      <small>Musikbibliothek durchsuchen und streamen</small>
                    </div>
                    <span class="sn-status-pill ${this.user.perm_navidrome_read ? 'ok' : 'locked'}">${this.user.perm_navidrome_read ? 'Freigeschaltet' : 'Gesperrt (403)'}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div>
                      <strong>⬇️ MeTube Downloads</strong>
                      <small>Downloads in deinen isolierten User-Ordner anstoßen</small>
                    </div>
                    <span class="sn-status-pill ${this.user.perm_downloader_queue ? 'ok' : 'locked'}">${this.user.perm_downloader_queue ? 'Freigeschaltet' : 'Gesperrt (403)'}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div>
                      <strong>🔑 BYOK-Regel (Eigener KI-Key)</strong>
                      <small>Muss ein eigener API-Key aus dem Browser mitgesendet werden?</small>
                    </div>
                    <span class="sn-status-pill ${this.user.require_byok ? 'warn' : 'ok'}">${this.user.require_byok ? 'Erforderlich' : 'Optional (Server-Fallback)'}</span>
                  </div>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>💾 Dein Speicherplatz</h4>
                <p class="sn-muted">${escapeHtml(quotaLabel)}</p>
                <div class="sn-progress-track">
                  <div class="sn-progress-fill" style="width:${quotaPct}%"></div>
                </div>
              </div>
            ` : ''}

            ${this.activeHubTab === 'security' ? `
              <div class="sn-section-head">
                <h3>Geräteschutz &amp; Browser-Wipe</h3>
                <p>Wenn du an einem fremden Rechner sitzt, kannst du hier alle lokalen Browser-Daten restlos entfernen.</p>
              </div>
              <div class="sn-settings-card sn-danger-card">
                <h4>🧹 Browser-Session &amp; DOM löschen (Wipe)</h4>
                <p class="sn-muted">Löscht <code>localStorage</code> (API-Key, Wunsch-Anrede, Chatverlauf), <code>sessionStorage</code> und meldet deine Server-Session sofort ab.</p>
                <button type="button" class="sn-danger-solid-btn" id="usWipeBtn" style="margin-top:14px;">Browser-Daten jetzt komplett löschen &amp; Abmelden</button>
              </div>
            ` : ''}

            ${this.activeHubTab === 'admin' && isAdmin ? `
              <div class="sn-section-head">
                <h3>🛡️ Admin Control Plane</h3>
                <p>Verwalte alle registrierten Nutzer, Rollen, KI-Key-Regeln, Maschinen-Rechte und Speicher-Quotas.</p>
              </div>
              <div id="snAdminStatsGrid" class="sn-kpi-grid"></div>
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
          const val = hub.querySelector('#usPrefName').value.trim();
          if (val) localStorage.setItem(LS_NAME, val);
          else localStorage.removeItem(LS_NAME);
          this.updateSidebarForUser();
          const msg = hub.querySelector('#usSaveProfileMsg');
          msg.textContent = '✓ Im Browser gespeichert';
          setTimeout(() => { msg.textContent = ''; }, 2000);
        });
      }

      const saveKeyBtn = hub.querySelector('#usSaveKeyBtn');
      if (saveKeyBtn) {
        saveKeyBtn.addEventListener('click', () => {
          const val = hub.querySelector('#usApiKey').value.trim();
          if (val) localStorage.setItem(LS_KEY, val);
          else localStorage.removeItem(LS_KEY);
          hub.querySelector('#usDomMask').textContent = maskKey(val);
          this.updateSidebarForUser();
          const msg = hub.querySelector('#usSaveKeyMsg');
          msg.textContent = '✓ Key im Browser-DOM aktualisiert';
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
          let chatSessions = [];
          try { chatSessions = JSON.parse(localStorage.getItem('lyra_chat_sessions') || '[]'); } catch (e) {}
          const profile = {
            version: 1,
            exportedAt: new Date().toISOString(),
            username: this.user.username,
            preferredName: localStorage.getItem(LS_NAME) || '',
            apiKey: localStorage.getItem(LS_KEY) || '',
            model: localStorage.getItem('gemini_model') || 'gemini-3.5-flash-lite',
            activeCompanion: localStorage.getItem('active_companion') || 'lyra',
            language: localStorage.getItem('lyra_language') || 'de',
            chatSessions
          };
          const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${this.user.username}.snprofile`;
          a.click();
        });
      }

      const wipeBtn = hub.querySelector('#usWipeBtn');
      if (wipeBtn) {
        wipeBtn.addEventListener('click', async () => {
          if (!confirm('Alle lokalen Browser-Daten (API-Key, Anrede, Chatverlauf) löschen und abmelden?')) return;
          try { localStorage.clear(); } catch (e) {}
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
                  <strong>${escapeHtml(u.username)}</strong>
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
              <label class="sn-switch-item">
                <span>Eigener KI-Key (BYOK)</span>
                <input type="checkbox" class="adm-byok" ${u.require_byok ? 'checked' : ''}>
              </label>
              <label class="sn-switch-item">
                <span>Jellyfin lesen</span>
                <input type="checkbox" class="adm-jf" ${u.perm_jellyfin_read ? 'checked' : ''}>
              </label>
              <label class="sn-switch-item">
                <span>Navidrome lesen</span>
                <input type="checkbox" class="adm-nd" ${u.perm_navidrome_read ? 'checked' : ''}>
              </label>
              <label class="sn-switch-item">
                <span>MeTube Downloads</span>
                <input type="checkbox" class="adm-mt" ${u.perm_downloader_queue ? 'checked' : ''}>
              </label>
            </div>

            <div class="sn-admin-card-foot">
              <span class="adm-toast sn-toast-inline"></span>
              <div class="sn-admin-btn-group">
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

          card.querySelector('.adm-del-btn').addEventListener('click', async () => {
            if (!confirm('Diesen User wirklich löschen?')) return;
            const r = await fetch(`/api/admin/users/${encodeURIComponent(uid)}`, {
              method: 'DELETE',
              credentials: 'same-origin'
            });
            const d = await r.json();
            if (!r.ok) return alert(d.error || 'Fehler');
            await loadUsers();
          });
        });
      };

      searchEl.addEventListener('input', loadUsers);
      filterEl.addEventListener('change', loadUsers);
      await loadUsers();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.snAuthPortal = new AuthPortal();
  });
})();
