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
        return `
          <div class="form-group">
            <label>${lang === 'en' ? 'Gemini API Key (saved on server only)' : 'Gemini API-Key (wird nur auf dem Server gespeichert)'}</label>
            <input type="password" id="wizKey" value="${this.data.apiKey}" placeholder="${serverHasKey ? '•••••••• (bereits auf Server aktiv)' : 'AIzaSy... (optional)'}">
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
        if (this.data.companion && this.engine.switchCompanion) {
          this.engine.switchCompanion(this.data.companion);
        }
      } catch (e) {
        overlay.classList.remove('open');
      }
    }
  }

  window.OnboardingWizard = OnboardingWizard;
})();
