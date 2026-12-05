// Auth-Bootstrap, Onboarding (DOM-Key), User-Space & Admin Control Plane für Station North Companion
(function () {
  const LS_KEY = 'sn_user_api_key';
  const LS_NAME = 'sn_preferred_name';

  function maskKey(k) {
    const s = String(k || '').trim();
    if (!s) return '— (kein Key im DOM hinterlegt)';
    if (s.length <= 12) return `${s.slice(0, 4)}••••`;
    return `${s.slice(0, 8)}...${s.slice(-4)}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class AuthPortal {
    constructor() {
      this.user = null;
      this.adminCache = { stats: null, users: [] };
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
          this.hideAuthOverlay();
          this.updateSidebarForUser();
        } else {
          this.user = null;
          window.snCurrentUser = null;
          this.updateSidebarForUser();
          this.showAuthOverlay('login');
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
          <span class="btn-name">User-Space</span>
          <span class="btn-sub" id="sidebarUserSub">Nicht angemeldet</span>
        </div>
      `;
      userSpaceBtn.addEventListener('click', () => this.openUserSpaceModal());

      const adminBtn = document.createElement('button');
      adminBtn.id = 'openAdminPanelBtn';
      adminBtn.className = 'sidebar-settings-btn sn-sidebar-admin-btn';
      adminBtn.style.marginBottom = '6px';
      adminBtn.style.display = 'none';
      adminBtn.innerHTML = `
        <span class="btn-icon">🛡️</span>
        <div class="btn-info">
          <span class="btn-name">Admin-Panel</span>
          <span class="btn-sub">User-Herrschaft &amp; Rechte</span>
        </div>
      `;
      adminBtn.addEventListener('click', () => this.openAdminPanelModal());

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
          sub.textContent = `${pref || this.user.username} (${this.user.role})`;
        } else {
          sub.textContent = 'Nicht angemeldet';
        }
      }
      if (adminBtn) {
        adminBtn.style.display = this.user && this.user.role === 'admin' ? 'flex' : 'none';
      }
      if (apiSub) {
        const k = localStorage.getItem(LS_KEY);
        apiSub.textContent = k ? `DOM-Key: ${maskKey(k)}` : (this.user && !this.user.require_byok ? 'Server-Key aktiv' : 'Eigenen API-Key hinterlegen');
      }
    }

    // --- STUFE 2: ONBOARDING / LOGIN OVERLAY ---
    showAuthOverlay(initialTab = 'login') {
      let overlay = document.getElementById('snAuthOverlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'snAuthOverlay';
        overlay.className = 'modal-overlay open sn-auth-overlay';
        document.body.appendChild(overlay);
      } else {
        overlay.classList.add('open');
      }
      this.renderAuthOverlay(overlay, initialTab);
    }

    hideAuthOverlay() {
      const overlay = document.getElementById('snAuthOverlay');
      if (overlay) overlay.classList.remove('open');
    }

    renderAuthOverlay(overlay, activeTab = 'login') {
      const savedKey = localStorage.getItem(LS_KEY) || '';
      const savedName = localStorage.getItem(LS_NAME) || '';

      overlay.innerHTML = `
        <div class="modal-card sn-auth-card">
          <div class="modal-header">
            <h3>✨ WILLKOMMEN BEI STATION NORTH COMPANION</h3>
          </div>
          <div class="sn-auth-tabs">
            <button type="button" class="sn-tab-btn ${activeTab === 'login' ? 'active' : ''}" data-tab="login">Anmelden</button>
            <button type="button" class="sn-tab-btn ${activeTab === 'register' ? 'active' : ''}" data-tab="register">Neu registrieren</button>
            <button type="button" class="sn-tab-btn ${activeTab === 'import' ? 'active' : ''}" data-tab="import">.snprofile hochladen</button>
          </div>

          <div class="sn-auth-body">
            ${activeTab === 'login' ? `
              <div class="form-group">
                <label>Benutzername</label>
                <input type="text" id="snLoginUser" placeholder="z. B. admin oder armin" autocomplete="username">
              </div>
              <div class="form-group">
                <label>Passwort</label>
                <input type="password" id="snLoginPass" placeholder="••••••••" autocomplete="current-password">
              </div>
              <div class="form-group">
                <label>Wunsch-Anrede (optional, nur lokal im Browser)</label>
                <input type="text" id="snLoginPrefName" value="${escapeHtml(savedName)}" placeholder="Wie willst du angesprochen werden?">
              </div>
              <div class="form-group">
                <label>Eigener Gemini API-Key (optional / BYOK im DOM)</label>
                <input type="password" id="snLoginApiKey" value="${escapeHtml(savedKey)}" placeholder="AIza...">
              </div>
              <div class="sn-dom-preview">
                <div class="sn-dom-preview-row">
                  <span><strong>DOM-Ausgabe:</strong> <code id="snDomPreviewKey">${escapeHtml(maskKey(savedKey))}</code></span>
                  <button type="button" class="api-key-test-btn" id="snDomCopyBtn">Kopieren</button>
                </div>
                <small>Speicherort: Ausschließlich lokal in diesem Browser (localStorage / DOM) — niemals auf dem Server gespeichert.</small>
              </div>
              <div id="snAuthError" class="sn-auth-error"></div>
              <button type="button" id="snLoginSubmitBtn" class="sn-primary-btn">Anmelden &amp; Starten</button>
            ` : ''}

            ${activeTab === 'register' ? `
              <div class="form-group">
                <label>Benutzername (Server-Konto, startet als Wildcard)</label>
                <input type="text" id="snRegUser" placeholder="z. B. armin" autocomplete="username">
              </div>
              <div class="form-group">
                <label>Passwort (mind. 4 Zeichen)</label>
                <input type="password" id="snRegPass" placeholder="••••••••" autocomplete="new-password">
              </div>
              <div class="form-group">
                <label>Wunsch-Anrede ("Wie willst du angesprochen werden?")</label>
                <input type="text" id="snRegPrefName" value="${escapeHtml(savedName)}" placeholder="z. B. Chef / Armin">
              </div>
              <div class="form-group">
                <label>Dein eigener Gemini API-Key (BYOK)</label>
                <input type="text" id="snRegApiKey" value="${escapeHtml(savedKey)}" placeholder="AIza...">
              </div>
              <div class="sn-dom-preview">
                <div class="sn-dom-preview-row">
                  <span><strong>Aktiver Key im DOM:</strong> <code id="snDomPreviewKey">${escapeHtml(maskKey(savedKey))}</code></span>
                  <button type="button" class="api-key-test-btn" id="snDomCopyBtn">Kopieren</button>
                </div>
                <small>Speicherort: Nur lokal in diesem Browser (DOM) — niemals auf dem Server gespeichert oder geloggt.</small>
              </div>
              <div id="snAuthError" class="sn-auth-error"></div>
              <button type="button" id="snRegSubmitBtn" class="sn-primary-btn">Profil anlegen &amp; Starten</button>
            ` : ''}

            ${activeTab === 'import' ? `
              <div class="form-group">
                <label>Bestehendes <code>.snprofile</code> hochladen</label>
                <input type="file" id="snProfileImportInput" accept=".snprofile,.json,application/json">
                <small class="field-hint">Stellt Anrede, API-Key, UI-Einstellungen und deinen lokalen Chatverlauf sofort in diesem Browser wieder her.</small>
              </div>
              <div id="snImportPreview" class="sn-dom-preview" style="display:none;"></div>
              <div id="snAuthError" class="sn-auth-error"></div>
            ` : ''}
          </div>
        </div>
      `;

      overlay.querySelectorAll('.sn-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => this.renderAuthOverlay(overlay, btn.dataset.tab));
      });

      const keyInput = overlay.querySelector('#snRegApiKey') || overlay.querySelector('#snLoginApiKey');
      const previewEl = overlay.querySelector('#snDomPreviewKey');
      const copyBtn = overlay.querySelector('#snDomCopyBtn');
      if (keyInput && previewEl) {
        keyInput.addEventListener('input', () => {
          previewEl.textContent = maskKey(keyInput.value);
        });
      }
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const val = (keyInput ? keyInput.value.trim() : '') || localStorage.getItem(LS_KEY) || '';
          if (!val) return;
          try {
            await navigator.clipboard.writeText(val);
            copyBtn.textContent = 'Kopiert ✓';
            setTimeout(() => { copyBtn.textContent = 'Kopieren'; }, 1500);
          } catch (e) {}
        });
      }

      const loginBtn = overlay.querySelector('#snLoginSubmitBtn');
      if (loginBtn) {
        loginBtn.addEventListener('click', async () => {
          const username = overlay.querySelector('#snLoginUser').value.trim();
          const password = overlay.querySelector('#snLoginPass').value;
          const prefName = overlay.querySelector('#snLoginPrefName').value.trim();
          const apiKey = overlay.querySelector('#snLoginApiKey').value.trim();
          const errEl = overlay.querySelector('#snAuthError');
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
        });
      }

      const regBtn = overlay.querySelector('#snRegSubmitBtn');
      if (regBtn) {
        regBtn.addEventListener('click', async () => {
          const username = overlay.querySelector('#snRegUser').value.trim();
          const password = overlay.querySelector('#snRegPass').value;
          const prefName = overlay.querySelector('#snRegPrefName').value.trim();
          const apiKey = overlay.querySelector('#snRegApiKey').value.trim();
          const errEl = overlay.querySelector('#snAuthError');
          errEl.textContent = '';

          if (!prefName) {
            errEl.textContent = 'Bitte gib deine gewünschte Anrede an.';
            return;
          }
          if (!apiKey) {
            errEl.textContent = 'Bitte gib deinen eigenen Gemini API-Key (BYOK) ein.';
            return;
          }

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

      const importInput = overlay.querySelector('#snProfileImportInput');
      if (importInput) {
        importInput.addEventListener('change', async () => {
          const file = importInput.files?.[0];
          const errEl = overlay.querySelector('#snAuthError');
          const prevEl = overlay.querySelector('#snImportPreview');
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
            prevEl.innerHTML = `<strong>Profil geladen!</strong> Anrede: <code>${escapeHtml(parsed.preferredName || '—')}</code>, Key: <code>${escapeHtml(maskKey(parsed.apiKey))}</code>. Jetzt unter „Anmelden“ mit deinem Server-Konto einloggen.`;
          } catch (e) {
            errEl.textContent = 'Ungültige .snprofile-Datei.';
          }
        });
      }
    }

    // --- STUFE 3: USER-SPACE MODAL ---
    async openUserSpaceModal() {
      if (!this.user) return this.showAuthOverlay('login');
      let modal = document.getElementById('snUserSpaceModal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'snUserSpaceModal';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
      }

      let usage = { used_mb: this.user.used_mb || 0, quota_mb: this.user.storage_quota_mb || 0 };
      try {
        const r = await fetch('/api/auth/storage-usage', { credentials: 'same-origin' });
        if (r.ok) usage = await r.json();
      } catch (e) {}

      const prefName = localStorage.getItem(LS_NAME) || '';
      const domKey = localStorage.getItem(LS_KEY) || '';
      const quotaText = usage.quota_mb > 0 ? `${usage.used_mb} MB / ${usage.quota_mb} MB` : `${usage.used_mb} MB / Unbegrenzt`;

      modal.innerHTML = `
        <div class="modal-card sn-portal-card">
          <div class="modal-header">
            <h3>👤 User-Space: ${escapeHtml(this.user.username)}</h3>
            <button type="button" class="icon-btn" id="closeUserSpaceBtn">✕</button>
          </div>
          <div class="sn-portal-body">
            <div class="sn-badge-row">
              <span class="sn-pill">Rolle: <strong>${escapeHtml(this.user.role.toUpperCase())}</strong></span>
              <span class="sn-pill">BYOK-Pflicht: <strong>${this.user.require_byok ? 'Ja' : 'Nein'}</strong></span>
              <span class="sn-pill">Speicher: <strong>${escapeHtml(quotaText)}</strong></span>
            </div>

            <div class="form-group">
              <label>Wunsch-Anrede (nur im Browser-DOM)</label>
              <input type="text" id="usPrefName" value="${escapeHtml(prefName)}" placeholder="Wie soll dich dein Companion nennen?">
            </div>

            <div class="form-group">
              <label>Eigener Gemini API-Key (nur im Browser-DOM)</label>
              <div style="display:flex; gap:8px;">
                <input type="password" id="usApiKey" value="${escapeHtml(domKey)}" placeholder="AIza..." style="flex:1;">
                <button type="button" class="api-key-test-btn" id="usCopyKeyBtn">Kopieren</button>
              </div>
              <small class="field-hint">Aktuell im DOM: <code id="usDomMask">${escapeHtml(maskKey(domKey))}</code></small>
            </div>

            <button type="button" class="sn-primary-btn" id="usSaveDomBtn">Im Browser (DOM) speichern</button>

            <hr class="settings-divider">
            <div class="sn-perms-box">
              <strong>Freigeschaltete Maschinen-Plugins (Admin-Status):</strong>
              <div class="sn-perm-chips">
                <span class="sn-chip ${this.user.perm_jellyfin_read ? 'ok' : 'locked'}">${this.user.perm_jellyfin_read ? '✓' : '🔒'} Jellyfin</span>
                <span class="sn-chip ${this.user.perm_navidrome_read ? 'ok' : 'locked'}">${this.user.perm_navidrome_read ? '✓' : '🔒'} Navidrome</span>
                <span class="sn-chip ${this.user.perm_downloader_queue ? 'ok' : 'locked'}">${this.user.perm_downloader_queue ? '✓' : '🔒'} MeTube Downloads</span>
              </div>
            </div>

            <hr class="settings-divider">
            <div class="sn-action-row">
              <button type="button" class="api-key-test-btn" id="usExportProfileBtn">💾 Profil herunterladen (.snprofile)</button>
              <button type="button" class="api-key-test-btn" id="usLogoutBtn">🚪 Abmelden</button>
              <button type="button" class="api-key-test-btn sn-danger-btn" id="usWipeBtn">🧹 Browser-Session &amp; DOM löschen (Wipe)</button>
            </div>
          </div>
        </div>
      `;
      modal.classList.add('open');

      modal.querySelector('#closeUserSpaceBtn').addEventListener('click', () => modal.classList.remove('open'));
      modal.querySelector('#usSaveDomBtn').addEventListener('click', () => {
        const nextName = modal.querySelector('#usPrefName').value.trim();
        const nextKey = modal.querySelector('#usApiKey').value.trim();
        localStorage.setItem(LS_NAME, nextName);
        if (nextKey) localStorage.setItem(LS_KEY, nextKey);
        else localStorage.removeItem(LS_KEY);
        modal.querySelector('#usDomMask').textContent = maskKey(nextKey);
        this.updateSidebarForUser();
        alert('Im Browser-DOM gespeichert.');
      });
      modal.querySelector('#usCopyKeyBtn').addEventListener('click', async () => {
        const val = modal.querySelector('#usApiKey').value.trim();
        if (!val) return;
        await navigator.clipboard.writeText(val).catch(() => {});
      });
      modal.querySelector('#usExportProfileBtn').addEventListener('click', () => {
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
      modal.querySelector('#usLogoutBtn').addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        window.location.reload();
      });
      modal.querySelector('#usWipeBtn').addEventListener('click', async () => {
        if (!confirm('Alle lokalen Browser-Daten (API-Key, Anrede, Chatverlauf) löschen und abmelden?')) return;
        try { localStorage.clear(); } catch (e) {}
        try { sessionStorage.clear(); } catch (e) {}
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        window.location.reload();
      });
    }

    // --- STUFE 4: ADMIN CONTROL PLANE ---
    async openAdminPanelModal() {
      if (!this.user || this.user.role !== 'admin') return;
      let modal = document.getElementById('snAdminPanelModal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'snAdminPanelModal';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
      }

      modal.innerHTML = `
        <div class="modal-card sn-portal-card sn-admin-card">
          <div class="modal-header">
            <h3>🛡️ ADMIN CONTROL PLANE</h3>
            <button type="button" class="icon-btn" id="closeAdminPanelBtn">✕</button>
          </div>
          <div class="sn-portal-body">
            <div id="snAdminStats" class="sn-badge-row">Lade Nutzer...</div>
            <div style="display:flex; gap:8px; margin:10px 0;">
              <input type="text" id="snAdminSearch" placeholder="Suche Benutzername / ID..." style="flex:1;">
              <select id="snAdminRoleFilter">
                <option value="all">Alle Rollen</option>
                <option value="wildcard">Wildcard</option>
                <option value="guest">Gast</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div id="snAdminUserList" class="sn-admin-user-list"></div>
          </div>
        </div>
      `;
      modal.classList.add('open');

      modal.querySelector('#closeAdminPanelBtn').addEventListener('click', () => modal.classList.remove('open'));
      const searchEl = modal.querySelector('#snAdminSearch');
      const filterEl = modal.querySelector('#snAdminRoleFilter');

      const loadUsers = async () => {
        const q = encodeURIComponent(searchEl.value.trim());
        const role = encodeURIComponent(filterEl.value);
        const res = await fetch(`/api/admin/users?q=${q}&role=${role}`, { credentials: 'same-origin' });
        const data = await res.json();
        if (!res.ok) return;
        const st = data.stats || {};
        modal.querySelector('#snAdminStats').innerHTML = `
          <span class="sn-pill">Gesamt: <strong>${st.total || 0}</strong></span>
          <span class="sn-pill">Wildcards: <strong>${st.wildcards || 0}</strong></span>
          <span class="sn-pill">Gäste: <strong>${st.guests || 0}</strong></span>
          <span class="sn-pill">Admins: <strong>${st.admins || 0}</strong></span>
        `;
        const listEl = modal.querySelector('#snAdminUserList');
        listEl.innerHTML = (data.users || []).map(u => `
          <div class="sn-admin-user-card" data-uid="${escapeHtml(u.id)}">
            <div class="sn-admin-user-head">
              <strong>${escapeHtml(u.username)}</strong>
              <span class="sn-pill">${escapeHtml(u.id)}</span>
              <span class="sn-pill">${u.used_mb || 0} MB belegt</span>
            </div>
            <div class="sn-admin-grid">
              <label>Rolle:
                <select class="adm-role">
                  <option value="wildcard" ${u.role === 'wildcard' ? 'selected' : ''}>Wildcard</option>
                  <option value="guest" ${u.role === 'guest' ? 'selected' : ''}>Gast</option>
                  <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                </select>
              </label>
              <label>Quota (MB, 0=unbegrenzt):
                <input type="number" class="adm-quota" value="${Number(u.storage_quota_mb || 0)}" min="0" style="width:95px;">
              </label>
            </div>
            <div class="sn-admin-checks">
              <label><input type="checkbox" class="adm-byok" ${u.require_byok ? 'checked' : ''}> Eigener Key Pflicht (BYOK)</label>
              <label><input type="checkbox" class="adm-jf" ${u.perm_jellyfin_read ? 'checked' : ''}> Jellyfin lesen</label>
              <label><input type="checkbox" class="adm-nd" ${u.perm_navidrome_read ? 'checked' : ''}> Navidrome lesen</label>
              <label><input type="checkbox" class="adm-mt" ${u.perm_downloader_queue ? 'checked' : ''}> MeTube Downloads</label>
            </div>
            <div class="sn-action-row" style="margin-top:8px;">
              <button type="button" class="api-key-test-btn adm-save-btn">💾 Speichern</button>
              <button type="button" class="api-key-test-btn adm-reset-btn">🔑 Passwort Reset</button>
              <button type="button" class="api-key-test-btn sn-danger-btn adm-del-btn">🗑️ Löschen</button>
            </div>
          </div>
        `).join('') || '<p class="field-hint">Keine User gefunden.</p>';

        listEl.querySelectorAll('.sn-admin-user-card').forEach(card => {
          const uid = card.dataset.uid;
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
            await loadUsers();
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
            alert(r.ok ? 'Passwort geändert.' : (d.error || 'Fehler'));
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
