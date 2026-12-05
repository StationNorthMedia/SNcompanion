// Erststart-Assistent (Onboarding-Wizard) für GEMINI2027
(function () {
  class OnboardingWizard {
    constructor(engine) {
      this.engine = engine;
      this.step = 1;
      this.data = {
        language: engine.currentLanguage || 'de',
        apiKey: '',
        companion: engine.currentCompanionId || 'lyra',
        userName: '',
        userBio: ''
      };
    }

    async checkAndRun() {
      try {
        const res = await fetch('/api/setup/status');
        if (!res.ok) return;
        const status = await res.json();
        if (!status.firstRun) return;
        this.renderModal(status.configured);
      } catch (e) {
        console.warn('Onboarding status check skipped:', e);
      }
    }

    renderModal(serverHasKey) {
      let overlay = document.getElementById('onboardingModal');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'onboardingModal';
        overlay.className = 'modal-overlay open';
        document.body.appendChild(overlay);
      } else {
        overlay.classList.add('open');
      }

      const companions = Object.entries(this.engine.packages || {});
      const stepLabels = {
        de: ['1. Sprache', '2. API-Key', '3. Begleiter', '4. Über dich'],
        en: ['1. Language', '2. API Key', '3. Companion', '4. About you']
      };
      const lang = this.data.language === 'en' ? 'en' : 'de';

      overlay.innerHTML = `
        <div class="modal-card onboarding-card">
          <div class="modal-header">
            <h3>✨ ${lang === 'en' ? 'Welcome to GEMINI2027' : 'Willkommen bei GEMINI2027'}</h3>
            <span class="wizard-step-pill">${stepLabels[lang][this.step - 1]}</span>
          </div>
          <div class="modal-body">
            <p class="wizard-hint">${lang === 'en' ? 'Everything can be changed anytime in Settings.' : 'Alles kann jederzeit in den Einstellungen geändert werden.'}</p>
            ${this.renderStepBody(lang, serverHasKey, companions)}
          </div>
          <div class="wizard-footer">
            ${this.step > 1 ? `<button type="button" class="btn-secondary" id="wizPrevBtn">${lang === 'en' ? 'Back' : 'Zurück'}</button>` : '<span></span>'}
            ${this.step < 4
              ? `<button type="button" class="btn-primary" id="wizNextBtn">${lang === 'en' ? 'Next' : 'Weiter'}</button>`
              : `<button type="button" class="btn-primary" id="wizFinishBtn">${lang === 'en' ? 'Start Workspace' : 'Loslegen'}</button>`}
          </div>
        </div>
      `;

      const prevBtn = overlay.querySelector('#wizPrevBtn');
      const nextBtn = overlay.querySelector('#wizNextBtn');
      const finishBtn = overlay.querySelector('#wizFinishBtn');

      if (prevBtn) prevBtn.addEventListener('click', () => { this.collectStep(); this.step--; this.renderModal(serverHasKey); });
      if (nextBtn) nextBtn.addEventListener('click', () => { this.collectStep(); this.step++; this.renderModal(serverHasKey); });
      if (finishBtn) finishBtn.addEventListener('click', () => this.finish(overlay));
    }

    renderStepBody(lang, serverHasKey, companions) {
      if (this.step === 1) {
        return `
          <div class="form-group">
            <label>${lang === 'en' ? 'Choose language' : 'Sprache wählen'}</label>
            <select id="wizLang">
              <option value="de" ${this.data.language === 'de' ? 'selected' : ''}>Deutsch (DE)</option>
              <option value="en" ${this.data.language === 'en' ? 'selected' : ''}>English (EN)</option>
            </select>
          </div>`;
      }
      if (this.step === 2) {
        const isEn = lang === 'en';
        return `
          <div class="form-group">
            <label>${isEn ? 'Your own Gemini API Key (BYOK)' : 'Dein eigener Gemini API-Key (BYOK)'}</label>
            <input type="password" id="wizKey" value="${this.data.apiKey}" placeholder="${serverHasKey ? '•••••••• (bereits in deiner Session aktiv)' : 'AIzaSy... (optional)'}">
            <small class="field-hint" style="display:block; margin-top:6px;">
              ${isEn
                ? 'Bring Your Own Key: Your key is stored privately for your browser session only and never shared with other users.'
                : '<strong>Bring Your Own Key:</strong> Dein Key bleibt privat in deiner eigenen Browser-Sitzung und wird nicht mit anderen Nutzern geteilt.'}
            </small>
          </div>
          <div class="api-key-help-box" style="margin-top:8px;">
            <div class="help-title">🔑 ${isEn ? 'Get your free Gemini API Key in 30s:' : 'Kostenlosen Gemini-Key in 30 Sekunden erstellen:'}</div>
            <p style="margin:6px 0;">
              ${isEn
                ? 'Sign in with any Google account at Google AI Studio and create a free API key (Free Tier included):'
                : 'Einfach mit deinem Google-Konto bei Google AI Studio anmelden und einen kostenlosen Key erstellen (Free Tier inklusive):'}
            </p>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" class="ai-studio-link-btn">
              ${isEn ? 'Open Google AI Studio (aistudio.google.com/apikey) ↗' : 'Key auf aistudio.google.com/apikey erstellen ↗'}
            </a>
            <small class="field-hint" style="display:block; margin-top:6px;">
              ${isEn
                ? 'Tip: Even without a key, you can test all 31 companion roles and Station North Radio & TV right away.'
                : 'Tipp: Auch ohne Key kannst du alle 31 Rollen-Szenen und Station North Radio & TV direkt ausprobieren.'}
            </small>
          </div>`;
      }
      if (this.step === 3) {
        const opts = companions.map(([id, pkg]) =>
          `<option value="${id}" ${this.data.companion === id ? 'selected' : ''}>${pkg.name || id}</option>`
        ).join('');
        return `
          <div class="form-group">
            <label>${lang === 'en' ? 'Choose your default Companion' : 'Standard-Companion wählen'}</label>
            <select id="wizComp">${opts}</select>
          </div>`;
      }
      return `
        <div class="form-group">
          <label>${lang === 'en' ? 'Your Name (optional)' : 'Dein Name (optional)'}</label>
          <input type="text" id="wizName" value="${this.data.userName}" placeholder="z. B. Alex">
        </div>
        <div class="form-group">
          <label>${lang === 'en' ? 'Short note for your companion (optional)' : 'Kurzinfo für das Gedächtnis (optional)'}</label>
          <input type="text" id="wizBio" value="${this.data.userBio}" placeholder="z. B. Fahre einen Audi B6, mag Soul & Coding">
        </div>`;
    }

    collectStep() {
      const langEl = document.getElementById('wizLang');
      if (langEl) this.data.language = langEl.value;
      const keyEl = document.getElementById('wizKey');
      if (keyEl) this.data.apiKey = keyEl.value.trim();
      const compEl = document.getElementById('wizComp');
      if (compEl) this.data.companion = compEl.value;
      const nameEl = document.getElementById('wizName');
      if (nameEl) this.data.userName = nameEl.value.trim();
      const bioEl = document.getElementById('wizBio');
      if (bioEl) this.data.userBio = bioEl.value.trim();
    }

    async finish(overlay) {
      this.collectStep();
      try {
        const res = await fetch('/api/setup/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.data)
        });
        const out = await res.json();
        overlay.classList.remove('open');
        if (this.data.language !== this.engine.currentLanguage) {
          this.engine.currentLanguage = this.data.language;
          localStorage.setItem('lyra_language', this.data.language);
          await this.engine.applyLanguage();
        }
        if (out.configured) {
          this.engine.serverConfigured = true;
          this.engine.updateModelStatus(true);
        }
        if (this.data.companion && typeof this.engine.setCompanion === 'function') {
          this.engine.setCompanion(this.data.companion);
        }
      } catch (e) {
        overlay.classList.remove('open');
      }
    }
  }

  window.OnboardingWizard = OnboardingWizard;
})();
