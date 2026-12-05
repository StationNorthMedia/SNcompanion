// Station North Companion — Bilingual (EN Default / DE) Onboarding, Account Hub & Admin Control Plane
(function () {
  const LS_KEY = 'sn_user_api_key';
  const LS_NAME = 'sn_preferred_name';
  const LS_BIO = 'sn_user_bio';
  const LS_GLOBAL_LANG = 'sn_ui_lang';

  window.snKey = function (baseKey) {
    const uid = window.snCurrentUser && window.snCurrentUser.id ? window.snCurrentUser.id : 'anon';
    return `sn_${uid}_${baseKey}`;
  };
  function uGet(k) { return localStorage.getItem(window.snKey(k)); }
  function uSet(k, v) { localStorage.setItem(window.snKey(k), v); }
  function uDel(k) { localStorage.removeItem(window.snKey(k)); }

  window.snGetLang = function () {
    const userLang = window.snCurrentUser ? uGet('lyra_language') : null;
    const saved = userLang || localStorage.getItem(LS_GLOBAL_LANG) || 'en';
    return saved.toLowerCase().startsWith('de') ? 'de' : 'en';
  };

  window.snSetLang = function (lang) {
    const norm = String(lang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
    localStorage.setItem(LS_GLOBAL_LANG, norm);
    if (window.snCurrentUser) uSet('lyra_language', norm);
    if (window.companionApp && typeof window.companionApp.setLanguage === 'function') {
      window.companionApp.setLanguage(norm);
    }
    return norm;
  };

  const I18N = {
    en: {
      sidebar_account_btn: 'Account & Settings',
      sidebar_not_logged_in: 'Not signed in',
      key_active: 'DOM key active',
      key_server: 'Server key',
      key_missing: 'Key missing',
      no_dom_key: 'No key stored in browser DOM',
      role_admin: 'Admin',
      role_guest: 'Guest',
      role_wildcard: 'Wildcard',
      hero_badge: 'STATION NORTH · COMPANION SUITE',
      hero_title_1: 'Your visual companion.',
      hero_title_2: 'Private in your browser.',
      hero_subtitle: 'Voice-first AI characters, live media & radio control — with strict browser-only API keys (BYOK) and portable .snprofile.',
      comp_lyra_role: 'Allround AI & Voice',
      comp_boss_role: 'Media & Grid Control',
      comp_queen_role: 'Soul, Radio & Vibes',
      feat_1_title: 'Zero-Trust Key & Context (DOM)',
      feat_1_desc: 'Your API key, preferred name, and personal bio stay local in your browser and can be exported anytime as .snprofile.',
      feat_2_title: 'Free & Managed Plugins',
      feat_2_desc: 'Weather, calendar, navigation, web search & radio work out of the box; local server tools (Jellyfin, Navidrome, MeTube) are unlocked by the admin.',
      feat_3_title: 'Portable .snprofile Keychain',
      feat_3_desc: 'Download your complete profile or restore it in one click on any new device.',
      card_title_login: 'Welcome back',
      card_title_register: 'Create a new account',
      card_title_import: 'Restore profile',
      card_sub_login: 'Sign in with your Station North account.',
      card_sub_register: 'Create your account including name, context & browser key.',
      card_sub_import: 'Upload a saved .snprofile file.',
      tab_login: 'Sign in',
      tab_register: 'Register',
      tab_import: '.snprofile',
      lbl_username: 'Username',
      lbl_password: 'Password',
      lbl_pref_name_opt: 'Preferred name',
      lbl_local_hint: '(local in browser)',
      lbl_api_key_opt: 'Your Gemini API key',
      lbl_optional_byok: '(optional / BYOK)',
      lbl_how_address: 'How should the companion address you?',
      lbl_bio_opt: 'What should the companion know about you?',
      lbl_optional: '(optional)',
      lbl_your_api_key: 'Your Gemini API key (BYOK)',
      ph_username: 'e.g. sn-admin or demo-guest',
      ph_reg_user: 'e.g. alex',
      ph_password: '••••••••••••',
      ph_min_pw: 'Min. 4 chars',
      ph_pref_name: 'How should your companion call you?',
      ph_bio: 'e.g. your interests, music taste, job, or preferences...',
      dom_preview: 'DOM preview (client storage)',
      dom_active: 'Active key in browser DOM',
      dom_note: 'Starting role: Wildcard · Exportable anytime as .snprofile.',
      copy: 'Copy',
      copied: 'Copied ✓',
      btn_login: 'Sign in & Enter Stage →',
      btn_register: 'Create Account & Start →',
      drop_title: 'Select .snprofile file',
      drop_sub: 'Restores name, bio, API key, model, voice, chats & server session',
      err_pref_name: 'Please enter your preferred name.',
      err_api_key: 'Please enter your own Gemini API key (BYOK).',
      err_login: 'Sign in failed.',
      err_register: 'Registration failed.',
      err_invalid_profile: 'Invalid .snprofile file.',
      keychain_found: 'Keychain detected',
      keychain_unlocking: 'Unlocking profile & restoring workspace...',
      token_invalid_pw: 'Profile token invalid or revoked — please unlock with password.',
      hello: 'Hello',
      pw_to_unlock: 'Password to unlock',
      unlock_btn: 'Unlock →',
      err_wrong_pw: 'Incorrect password.',
      back_btn: '← Back to Companion',
      hub_eyebrow: 'STATION NORTH ACCOUNT',
      hub_title: 'Account, Settings & Integrations',
      logout_btn: 'Sign out',
      nav_my_account: 'MY ACCOUNT',
      nav_admin: 'ADMINISTRATION',
      nav_profile: 'Profile & Backup',
      nav_domkey: 'API Key (DOM)',
      nav_companion: 'Companion & Integrations',
      nav_perms: 'Permissions & Storage',
      nav_admin_cp: 'Admin Control Plane',
      sec_profile_h: 'Profile, Name & Personal Context',
      sec_profile_p: 'Set how your companion addresses you and what it should know about you.',
      tile_user: 'Username (Server)',
      tile_id: 'Account ID',
      tile_role: 'Current Role',
      btn_apply: 'Apply changes',
      toast_applied: '✓ Applied',
      backup_title: '📦 Profile Backup (USB Keychain) & Device Wipe',
      backup_desc: 'Save your complete profile (name, bio, API key, model, voice, chats & tasks) as .snprofile. With an embedded auto-login key you can sign in with 1 click on another device.',
      chk_embed_token: 'Embed signed auto-login key (1-click sign-in without password)',
      btn_download_profile: '💾 Download profile (.snprofile)',
      btn_revoke_tokens: '🔑 Revoke old .snprofile tokens',
      btn_wipe: '🧹 Browser Wipe (Clear Session & DOM)',
      confirm_revoke: 'Immediately revoke all previously exported .snprofile login tokens for this account?',
      toast_revoked: '✓ All old .snprofile tokens have been revoked.',
      confirm_wipe: 'Delete all local browser data for this account (API key, name, bio, chats) and sign out?',
      sec_key_h: 'API Key (Client DOM)',
      sec_key_p: 'Your Gemini key stays strictly local in this browser and is never stored on the server.',
      btn_activate_key: 'Activate key',
      toast_key_active: '✓ Key active',
      sec_comp_h: 'Companion, AI Model & Open Integrations',
      sec_comp_p: 'Choose your companion, language, voice, and connect personal services (weather, calendar, media).',
      sec_perms_h: 'All Plugins, Permissions & Storage',
      sec_perms_p: 'Standard plugins are free for everyone. Local server media plugins are unlocked by the admin.',
      perms_free_title: '🌍 Free Standard Plugins',
      perms_admin_title: '🖥️ Admin-Managed Server Plugins',
      p_weather: '☀️ Weather (Open-Meteo)', p_weather_d: 'Live weather forecast for your city',
      p_ical: '📅 Calendar (iCal / .ics)', p_ical_d: 'Events & daily briefings',
      p_nav: '🗺️ Navigation (OpenStreetMap)', p_nav_d: 'Routes & address lookup',
      p_web: '🔍 Web Search & 🏢 Company Lookup (DUNS)', p_web_d: 'Live web & company data',
      p_radio: '📻 Station North Radio', p_radio_d: 'Live stream & jingles in app',
      status_free_all: 'Enabled (All)',
      status_unlocked: 'Unlocked',
      status_locked: 'Locked (403)',
      p_jf: '🎬 Jellyfin (Movies & Series)', p_jf_d: 'Search media & play in companion player',
      p_nd: '🎵 Navidrome (Music & Albums)', p_nd_d: 'Search music library & stream playlists',
      p_mt: '⬇️ MeTube Downloads', p_mt_d: 'Queue downloads into your isolated user folder',
      p_byok: '🔑 BYOK Rule (Own AI Key)', p_byok_d: 'Required for chat & voice requests',
      byok_req: 'Own key required',
      byok_opt: 'Optional (Server fallback)',
      storage_title: '💾 Your Storage',
      unlimited: 'Unlimited',
      used_of: 'of',
      used_lbl: 'used',
      adm_title: '🛡️ Admin Control Plane',
      adm_sub: 'Manage all users, roles, AI key rules, server permissions, and quotas.',
      adm_demo_btn: '+ Create Demo Users',
      adm_search: '🔍 Search username or ID...',
      adm_all_roles: 'All roles',
      kpi_total: 'Total Users',
      kpi_wildcards: 'Wildcards',
      kpi_guests: 'Guests',
      kpi_admins: 'Admins',
      adm_you: 'You',
      adm_byok: 'Own AI Key (BYOK)',
      adm_jf: 'Jellyfin read',
      adm_nd: 'Navidrome read',
      adm_mt: 'MeTube Downloads',
      adm_switch: '⚡ Test as User',
      adm_reset: '🔑 Reset Password',
      adm_del: '🗑️ Delete',
      adm_save: 'Save',
      adm_saved: '✓ Saved',
      adm_pw_prompt: 'New password for this user (min. 4 chars):',
      adm_pw_ok: '✓ Password changed',
      adm_del_confirm: 'Really delete this user?',
      adm_no_users: 'No users found.',
      adm_demo_exists: 'Demo users already exist (demo-wildcard & demo-guest / demo1234).',
      key_help_title: '💡 Where do I get a free Gemini API key?',
      key_help_text: 'With any normal Google account you can create a free key on Google AI Studio in 30 seconds (Free Tier, no credit card needed):',
      key_help_btn: '🔑 Create free key at aistudio.google.com ↗'
    },
    de: {
      sidebar_account_btn: 'Konto & Einstellungen',
      sidebar_not_logged_in: 'Nicht angemeldet',
      key_active: 'DOM-Key aktiv',
      key_server: 'Server-Key',
      key_missing: 'Key fehlt',
      no_dom_key: 'Kein Key im Browser-DOM hinterlegt',
      role_admin: 'Admin',
      role_guest: 'Gast',
      role_wildcard: 'Wildcard',
      hero_badge: 'STATION NORTH · COMPANION SUITE',
      hero_title_1: 'Dein visueller Begleiter.',
      hero_title_2: 'Privat im Browser.',
      hero_subtitle: 'Sprachgesteuerte KI-Begleiter, Medien- & Radio-Steuerung – mit striktem Browser-Key (BYOK) und portablem .snprofile.',
      comp_lyra_role: 'Allround KI & Stimme',
      comp_boss_role: 'Medien & Server-Control',
      comp_queen_role: 'Musik, Radio & Vibes',
      feat_1_title: 'Zero-Trust Key & Kontext (DOM)',
      feat_1_desc: 'API-Key, Wunsch-Anrede und deine persönliche Bio bleiben lokal in deinem Browser und können jederzeit als .snprofile exportiert werden.',
      feat_2_title: 'Freie & verwaltete Plugins',
      feat_2_desc: 'Wetter, Kalender, Navigation, Websuche & Radio sind sofort nutzbar; lokale Server-Tools (Jellyfin, Navidrome, MeTube) schaltet der Admin frei.',
      feat_3_title: 'Portables .snprofile',
      feat_3_desc: 'Lade dein komplettes Profil mit einem Klick herunter oder stelle es auf jedem neuen Gerät wieder her.',
      card_title_login: 'Willkommen zurück',
      card_title_register: 'Neues Konto erstellen',
      card_title_import: 'Profil wiederherstellen',
      card_sub_login: 'Melde dich mit deinem Station-North-Konto an.',
      card_sub_register: 'Erstelle dein Konto inkl. Anrede, Kontext & Browser-Key.',
      card_sub_import: 'Lade eine gespeicherte .snprofile-Datei hoch.',
      tab_login: 'Anmelden',
      tab_register: 'Registrieren',
      tab_import: '.snprofile',
      lbl_username: 'Benutzername',
      lbl_password: 'Passwort',
      lbl_pref_name_opt: 'Wunsch-Anrede',
      lbl_local_hint: '(lokal im Browser)',
      lbl_api_key_opt: 'Eigener Gemini API-Key',
      lbl_optional_byok: '(optional / BYOK)',
      lbl_how_address: 'Wie willst du angesprochen werden?',
      lbl_bio_opt: 'Was soll der Companion über dich wissen?',
      lbl_optional: '(optional)',
      lbl_your_api_key: 'Dein eigener Gemini API-Key (BYOK)',
      ph_username: 'z. B. sn-admin oder demo-guest',
      ph_reg_user: 'z. B. armin',
      ph_password: '••••••••••••',
      ph_min_pw: 'Mind. 4 Zeichen',
      ph_pref_name: 'Wie soll dich dein Companion nennen?',
      ph_bio: 'z. B. Interessen, Musikgeschmack, Beruf oder worauf er achten soll...',
      dom_preview: 'DOM-Vorschau (Client-Speicher)',
      dom_active: 'Aktiver Key im Browser-DOM',
      dom_note: 'Start-Rolle: Wildcard · Jederzeit als .snprofile exportierbar.',
      copy: 'Kopieren',
      copied: 'Kopiert ✓',
      btn_login: 'Anmelden & Bühne betreten →',
      btn_register: 'Konto anlegen & Starten →',
      drop_title: '.snprofile-Datei auswählen',
      drop_sub: 'Stellt Anrede, Bio, API-Key, Modell, Stimme & Chatverlauf wieder her',
      err_pref_name: 'Bitte gib deine gewünschte Anrede an.',
      err_api_key: 'Bitte gib deinen eigenen Gemini API-Key (BYOK) ein.',
      err_login: 'Anmeldung fehlgeschlagen.',
      err_register: 'Registrierung fehlgeschlagen.',
      err_invalid_profile: 'Ungültige .snprofile-Datei.',
      keychain_found: 'Schlüsselbund erkannt',
      keychain_unlocking: 'Entsperre Profil & stelle Workspace wieder her...',
      token_invalid_pw: 'Profil-Token ungültig oder widerrufen – bitte mit Passwort anmelden.',
      hello: 'Hallo',
      pw_to_unlock: 'Passwort zum Entsperren',
      unlock_btn: 'Entsperren →',
      err_wrong_pw: 'Passwort falsch.',
      back_btn: '← Zurück zum Companion',
      hub_eyebrow: 'STATION NORTH ACCOUNT',
      hub_title: 'Konto, Einstellungen & Integrationen',
      logout_btn: 'Abmelden',
      nav_my_account: 'MEIN KONTO',
      nav_admin: 'ADMINISTRATION',
      nav_profile: 'Profil & Sicherung',
      nav_domkey: 'API-Key (DOM)',
      nav_companion: 'Companion & Integrationen',
      nav_perms: 'Freigaben & Speicher',
      nav_admin_cp: 'Admin Control Plane',
      sec_profile_h: 'Profil, Anrede & Persönlicher Kontext',
      sec_profile_p: 'Lege fest, wie dich dein Companion anspricht und was er über dich wissen soll.',
      tile_user: 'Benutzername (Server)',
      tile_id: 'Account-ID',
      tile_role: 'Aktuelle Rolle',
      btn_apply: 'Änderungen übernehmen',
      toast_applied: '✓ Übernommen',
      backup_title: '📦 Profil sichern (USB-Stick Schlüsselbund) & Geräteschutz',
      backup_desc: 'Speichere dein komplettes Profil (inkl. Anrede, Bio, API-Key, Modell, Stimme, Chats & Tasks) als .snprofile. Mit eingebettetem Auto-Login-Schlüssel kannst du dich am anderen Gerät mit 1 Klick einloggen.',
      chk_embed_token: 'Signierten Auto-Login-Schlüssel einbetten (1-Klick-Login ohne Passwort)',
      btn_download_profile: '💾 Profil herunterladen (.snprofile)',
      btn_revoke_tokens: '🔑 Alte .snprofile-Tokens sperren',
      btn_wipe: '🧹 Browser-Wipe (Session & DOM löschen)',
      confirm_revoke: 'Alle bisher exportierten .snprofile-Login-Tokens für dieses Konto sofort sperren?',
      toast_revoked: '✓ Alle alten .snprofile-Tokens wurden gesperrt.',
      confirm_wipe: 'Alle lokalen Browser-Daten dieses Kontos (API-Key, Anrede, Bio, Chatverlauf) löschen und abmelden?',
      sec_key_h: 'API-Key (Client-DOM)',
      sec_key_p: 'Dein Gemini-Key bleibt strikt lokal in diesem Browser und wird niemals auf dem Server gespeichert.',
      btn_activate_key: 'Key aktivieren',
      toast_key_active: '✓ Key aktiv',
      sec_comp_h: 'Companion, KI-Modell & Offene Integrationen',
      sec_comp_p: 'Wähle deinen Begleiter, Sprache, Stimme und verbinde deine persönlichen Dienste (Wetter, Kalender, Medien).',
      sec_perms_h: 'Alle Plugins, Freigaben & Speicher',
      sec_perms_p: 'Freie Standard-Plugins stehen jedem Konto sofort zur Verfügung. Server-Medien-Plugins schaltet der Admin frei.',
      perms_free_title: '🌍 Frei zugängliche Standard-Plugins',
      perms_admin_title: '🖥️ Admin-gesteuerte Maschinen-Plugins',
      p_weather: '☀️ Wetter (Open-Meteo)', p_weather_d: 'Live-Wetterdaten für deine Stadt',
      p_ical: '📅 Kalender (iCal / .ics)', p_ical_d: 'Termine & Tagesbriefings',
      p_nav: '🗺️ Navigation (OpenStreetMap)', p_nav_d: 'Routen & Adresssuche',
      p_web: '🔍 Websuche & 🏢 Firmensuche (DUNS)', p_web_d: 'Aktuelle Web- & Unternehmensdaten',
      p_radio: '📻 Station North Radio', p_radio_d: 'Live-Stream & Jingles direkt in der App',
      status_free_all: 'Freigeschaltet (Alle)',
      status_unlocked: 'Freigeschaltet',
      status_locked: 'Gesperrt (403)',
      p_jf: '🎬 Jellyfin (Filme & Serien)', p_jf_d: 'Medien suchen & im Player abspielen',
      p_nd: '🎵 Navidrome (Musik & Alben)', p_nd_d: 'Musikbibliothek durchsuchen & streamen',
      p_mt: '⬇️ MeTube Downloads', p_mt_d: 'Downloads in deinen isolierten User-Ordner',
      p_byok: '🔑 BYOK-Regel (Eigener KI-Key)', p_byok_d: 'Erforderlich für Chat- & Sprachanfragen',
      byok_req: 'Eigener Key Pflicht',
      byok_opt: 'Optional (Server-Fallback)',
      storage_title: '💾 Dein Speicherplatz',
      unlimited: 'Unbegrenzt',
      used_of: 'von',
      used_lbl: 'belegt',
      adm_title: '🛡️ Admin Control Plane',
      adm_sub: 'Verwalte alle Nutzer, Rollen, KI-Key-Regeln, Maschinen-Rechte und Quotas.',
      adm_demo_btn: '+ Demo-User anlegen',
      adm_search: '🔍 Suche Benutzername oder ID...',
      adm_all_roles: 'Alle Rollen',
      kpi_total: 'Gesamt-User',
      kpi_wildcards: 'Wildcards',
      kpi_guests: 'Gäste',
      kpi_admins: 'Admins',
      adm_you: 'Du',
      adm_byok: 'Eigener KI-Key (BYOK)',
      adm_jf: 'Jellyfin lesen',
      adm_nd: 'Navidrome lesen',
      adm_mt: 'MeTube Downloads',
      adm_switch: '⚡ Als User testen',
      adm_reset: '🔑 Passwort Reset',
      adm_del: '🗑️ Löschen',
      adm_save: 'Speichern',
      adm_saved: '✓ Gespeichert',
      adm_pw_prompt: 'Neues Passwort für diesen User (mind. 4 Zeichen):',
      adm_pw_ok: '✓ Passwort geändert',
      adm_del_confirm: 'Diesen User wirklich löschen?',
      adm_no_users: 'Keine Benutzer gefunden.',
      adm_demo_exists: 'Demo-User existieren bereits (demo-wildcard & demo-guest / demo1234).',
      key_help_title: '💡 Woher bekomme ich einen kostenlosen Gemini API-Key?',
      key_help_text: 'Mit deinem normalen Google-Konto kannst du dir in 30 Sekunden einen kostenlosen Key auf Google AI Studio erstellen (Free Tier, komplett gratis):',
      key_help_btn: '🔑 Kostenlosen Key auf aistudio.google.com erstellen ↗'
    }
  };

  function tr(key) {
    const lang = window.snGetLang();
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  function keyHelpBoxHtml() {
    return `
      <details class="sn-key-help">
        <summary>${escapeHtml(tr('key_help_title'))}</summary>
        <p>${escapeHtml(tr('key_help_text'))}</p>
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" class="sn-mini-btn" style="display:inline-block; text-decoration:none; margin-top:6px;">
          ${escapeHtml(tr('key_help_btn'))}
        </a>
      </details>
    `;
  }

  function langSwitcherHtml(idPrefix) {
    const lang = window.snGetLang();
    return `
      <div class="sn-lang-switch" data-lang-switch="${idPrefix}">
        <button type="button" class="sn-lang-btn ${lang === 'en' ? 'active' : ''}" data-set-lang="en">🇬🇧 EN</button>
        <button type="button" class="sn-lang-btn ${lang === 'de' ? 'active' : ''}" data-set-lang="de">🇩🇪 DE</button>
      </div>
    `;
  }

  function maskKey(k) {
    const s = String(k || '').trim();
    if (!s) return tr('no_dom_key');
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
    if (role === 'admin') return tr('role_admin');
    if (role === 'guest') return tr('role_guest');
    return tr('role_wildcard');
  }

  class LandingCompanionAnimator {
    constructor() {
      this.sprites = {};
      this.rafId = null;
      this.audio = null;
      this.audioCtx = null;
      this.analyser = null;
      this.freqData = null;
      this.speakingId = null;
      this.smoke = [];
    }

    async loadCompanion(cid) {
      if (this.sprites[cid]) return this.sprites[cid];
      try {
        const meta = await fetch(`/companions/${cid}/companion.json`).then(r => r.json());
        const loadImg = (src) => new Promise((res) => {
          if (!src) return res(null);
          const img = new Image();
          img.onload = () => res(img);
          img.onerror = () => res(null);
          img.src = `/companions/${cid}/${src}`;
        });
        const [base, blink, v1, v2, v3, v4] = await Promise.all([
          loadImg('base/avatar.png'),
          loadImg(meta.features?.eyes?.src),
          loadImg(meta.features?.mouth?.visemes?.[1]),
          loadImg(meta.features?.mouth?.visemes?.[2]),
          loadImg(meta.features?.mouth?.visemes?.[3]),
          loadImg(meta.features?.mouth?.visemes?.[4])
        ]);
        this.sprites[cid] = {
          meta,
          base,
          blink,
          visemes: [null, v1, v2, v3, v4],
          nextBlinkAt: performance.now() + 1200 + Math.random() * 2800,
          blinkUntil: 0
        };
        return this.sprites[cid];
      } catch (e) {
        return null;
      }
    }

    start(page) {
      this.stop();
      const ids = ['lyra', 'the_boss', 'the_queen'];
      Promise.all(ids.map(id => this.loadCompanion(id)));

      const tick = (now) => {
        if (!page || !page.classList.contains('open')) {
          this.rafId = null;
          return;
        }
        let amp = 0;
        if (this.speakingId && this.audio && !this.audio.paused) {
          if (this.analyser && this.freqData) {
            this.analyser.getByteFrequencyData(this.freqData);
            let sum = 0;
            for (let i = 0; i < 16; i++) sum += this.freqData[i];
            amp = sum / (16 * 255);
          } else {
            amp = 0.25 + 0.2 * Math.abs(Math.sin(now / 95));
          }
        }

        for (const cid of ids) {
          const canvas = page.querySelector(`canvas[data-comp-canvas="${cid}"]`);
          const sp = this.sprites[cid];
          if (!canvas || !sp || !sp.base) continue;
          const ctx = canvas.getContext('2d');
          const cw = canvas.width;
          const ch = canvas.height;
          ctx.clearRect(0, 0, cw, ch);

          // Crop center-top portrait region from 1376x768 sprite
          const iw = sp.base.width;
          const ih = sp.base.height;
          const cropW = ih * (cw / ch);
          const sx = Math.max(0, (iw - cropW) / 2);
          const scaleX = cw / cropW;
          const scaleY = ch / ih;

          ctx.drawImage(sp.base, sx, 0, cropW, ih, 0, 0, cw, ch);

          // Blink
          if (now >= sp.nextBlinkAt) {
            sp.blinkUntil = now + 140;
            sp.nextBlinkAt = now + 2400 + Math.random() * 3200;
          }
          if (now < sp.blinkUntil && sp.blink && sp.meta.features?.eyes) {
            const ef = sp.meta.features.eyes;
            const dx = (ef.xPct * iw - sx) * scaleX;
            const dy = ef.yPct * ih * scaleY;
            ctx.drawImage(sp.blink, dx, dy, ef.wPct * iw * scaleX, ef.hPct * ih * scaleY);
          }

          // Mouth viseme while speaking
          if (this.speakingId === cid && amp > 0.04 && sp.meta.features?.mouth) {
            const mf = sp.meta.features.mouth;
            const vIdx = amp > 0.42 ? 4 : amp > 0.28 ? 3 : amp > 0.14 ? 2 : 1;
            const vImg = sp.visemes[vIdx];
            if (vImg) {
              const dx = (mf.xPct * iw - sx) * scaleX;
              const dy = mf.yPct * ih * scaleY;
              ctx.drawImage(vImg, dx, dy, mf.wPct * iw * scaleX, mf.hPct * ih * scaleY);
            }
          }

          // Cigarette smoke for The Boss
          if (cid === 'the_boss' && sp.meta.features?.cigarette) {
            const cf = sp.meta.features.cigarette;
            const tipX = (cf.tipXPct * iw - sx) * scaleX;
            const tipY = cf.tipYPct * ih * scaleY;
            if (Math.random() < 0.35) {
              this.smoke.push({
                x: tipX + (Math.random() - 0.5) * 2,
                y: tipY,
                vx: -0.18 + (Math.random() - 0.5) * 0.25,
                vy: -0.55 - Math.random() * 0.45,
                r: 2.2 + Math.random() * 2,
                alpha: 0.45,
                life: 0,
                max: 42 + Math.random() * 20
              });
            }
            for (let i = this.smoke.length - 1; i >= 0; i--) {
              const p = this.smoke[i];
              p.life++;
              if (p.life >= p.max) { this.smoke.splice(i, 1); continue; }
              p.x += p.vx + Math.sin(now / 190 + i) * 0.12;
              p.y += p.vy;
              const prog = p.life / p.max;
              ctx.fillStyle = `rgba(180, 195, 214, ${(p.alpha * (1 - prog)).toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r + prog * 4.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopAudio() {
      if (this.audio) {
        try { this.audio.pause(); this.audio.currentTime = 0; } catch (e) {}
      }
      this.speakingId = null;
    }

    stop() {
      this.stopAudio();
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    async playWelcome(cid, lang) {
      this.stopAudio();
      this.speakingId = cid;
      const audio = new Audio(`/ui/welcome/${cid}_${lang}.mp3?v=3.8`);
      audio.volume = 1.0;
      audio.muted = false;
      this.audio = audio;
      this.analyser = null;
      try {
        if (!this.audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.audioCtx = new AC();
        }
        if (this.audioCtx) {
          if (this.audioCtx.state === 'suspended') {
            await this.audioCtx.resume().catch(() => {});
          }
          if (this.audioCtx.state === 'running') {
            const src = this.audioCtx.createMediaElementSource(audio);
            const analyser = this.audioCtx.createAnalyser();
            analyser.fftSize = 64;
            src.connect(analyser);
            analyser.connect(this.audioCtx.destination);
            this.analyser = analyser;
            this.freqData = new Uint8Array(analyser.frequencyBinCount);
          }
        }
      } catch (e) {
        this.analyser = null;
      }
      audio.addEventListener('ended', () => {
        if (this.speakingId === cid) this.speakingId = null;
      });
      audio.play().catch(() => {
        if (this.speakingId === cid) this.speakingId = null;
      });
    }
  }

  class AuthPortal {
    constructor() {
      this.user = null;
      this.activeHubTab = 'profile';
      this.activeLandingTab = 'login';
      this.animator = new LandingCompanionAnimator();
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

    unifySidebarButton() {
      const btn = document.getElementById('openSettingsBtn');
      if (!btn || btn.dataset.snUnified === '1') return;
      btn.dataset.snUnified = '1';
      const nameEl = btn.querySelector('.btn-name');
      if (nameEl) nameEl.textContent = tr('sidebar_account_btn');
      btn.title = tr('sidebar_account_btn');

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.openAccountHub('profile');
      }, true);
    }

    updateSidebarForUser() {
      const btn = document.getElementById('openSettingsBtn');
      const nameEl = btn?.querySelector('.btn-name');
      const sub = document.getElementById('apiKeyStatusText');
      if (!btn) return;
      if (nameEl) nameEl.textContent = tr('sidebar_account_btn');
      if (!this.user) {
        if (sub) sub.textContent = tr('sidebar_not_logged_in');
        btn.title = `${tr('sidebar_account_btn')} (${tr('sidebar_not_logged_in')})`;
        return;
      }
      const pref = uGet(LS_NAME);
      const k = uGet(LS_KEY);
      const keyTag = k ? tr('key_active') : (!this.user.require_byok ? tr('key_server') : tr('key_missing'));
      const summary = `${pref || this.user.username} · ${roleLabel(this.user.role)} · ${keyTag}`;
      if (sub) sub.textContent = summary;
      btn.title = `${tr('sidebar_account_btn')} · ${summary}`;
    }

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
        language: window.snGetLang(),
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
      if (parsed.language) {
        localStorage.setItem(kFn('lyra_language'), parsed.language);
        localStorage.setItem(LS_GLOBAL_LANG, parsed.language);
      }
      if (Array.isArray(parsed.chatSessions)) localStorage.setItem(kFn('lyra_chat_sessions'), JSON.stringify(parsed.chatSessions));
      if (Array.isArray(parsed.tasks)) {
        localStorage.setItem(kFn('lyra_companion_tasks'), JSON.stringify(parsed.tasks));
        localStorage.setItem(kFn('lyra_tasks_initialized'), '1');
      }
      return parsed;
    }

    showAuthLanding(initialTab = 'login') {
      this.activeLandingTab = initialTab;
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
      this.animator.stop();
      const page = document.getElementById('snAuthOverlay');
      if (page) page.classList.remove('open');
    }

    renderAuthLanding(page, activeTab = 'login') {
      this.activeLandingTab = activeTab;
      const savedKey = uGet(LS_KEY) || '';
      const savedName = uGet(LS_NAME) || '';
      const savedBio = uGet(LS_BIO) || '';
      const chosenComp = this.selectedLandingCompanion || uGet('active_companion') || 'lyra';

      page.innerHTML = `
        <div class="sn-landing-shell">
          <section class="sn-landing-hero">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
              <div class="sn-brand-badge" style="margin-bottom:0;">
                <img src="/ui/sn_logo.png" alt="SN" class="sn-brand-mini-logo">
                <span class="sn-dot-live"></span>
                ${escapeHtml(tr('hero_badge'))}
              </div>
              ${langSwitcherHtml('landing')}
            </div>
            <h1 class="sn-hero-title">${escapeHtml(tr('hero_title_1'))}<br><span>${escapeHtml(tr('hero_title_2'))}</span></h1>
            <p class="sn-hero-subtitle">${escapeHtml(tr('hero_subtitle'))}</p>

            <div class="sn-companion-showcase">
              <div class="sn-comp-card ${chosenComp === 'lyra' ? 'active' : ''}" data-pick-comp="lyra">
                <canvas class="sn-comp-canvas" data-comp-canvas="lyra" width="240" height="320"></canvas>
                <div class="sn-comp-meta">
                  <strong>Lyra North</strong>
                  <span>${escapeHtml(tr('comp_lyra_role'))}</span>
                </div>
              </div>
              <div class="sn-comp-card ${chosenComp === 'the_boss' ? 'active' : ''}" data-pick-comp="the_boss">
                <canvas class="sn-comp-canvas" data-comp-canvas="the_boss" width="240" height="320"></canvas>
                <div class="sn-comp-meta">
                  <strong>The Boss</strong>
                  <span>${escapeHtml(tr('comp_boss_role'))}</span>
                </div>
              </div>
              <div class="sn-comp-card ${chosenComp === 'the_queen' ? 'active' : ''}" data-pick-comp="the_queen">
                <canvas class="sn-comp-canvas" data-comp-canvas="the_queen" width="240" height="320"></canvas>
                <div class="sn-comp-meta">
                  <strong>The Queen</strong>
                  <span>${escapeHtml(tr('comp_queen_role'))}</span>
                </div>
              </div>
            </div>

            <div class="sn-feature-grid">
              <div class="sn-feature-card">
                <div class="sn-feature-icon">🔐</div>
                <div><strong>${escapeHtml(tr('feat_1_title'))}</strong><p>${escapeHtml(tr('feat_1_desc'))}</p></div>
              </div>
              <div class="sn-feature-card">
                <div class="sn-feature-icon">🧩</div>
                <div><strong>${escapeHtml(tr('feat_2_title'))}</strong><p>${escapeHtml(tr('feat_2_desc'))}</p></div>
              </div>
              <div class="sn-feature-card">
                <div class="sn-feature-icon">📦</div>
                <div><strong>${escapeHtml(tr('feat_3_title'))}</strong><p>${escapeHtml(tr('feat_3_desc'))}</p></div>
              </div>
            </div>
          </section>

          <section class="sn-landing-card">
            <div class="sn-card-header">
              <h2>${escapeHtml(activeTab === 'login' ? tr('card_title_login') : activeTab === 'register' ? tr('card_title_register') : tr('card_title_import'))}</h2>
              <p>${escapeHtml(activeTab === 'login' ? tr('card_sub_login') : activeTab === 'register' ? tr('card_sub_register') : tr('card_sub_import'))}</p>
            </div>

            <div class="sn-segmented-tabs">
              <button type="button" class="sn-seg-btn ${activeTab === 'login' ? 'active' : ''}" data-tab="login">${escapeHtml(tr('tab_login'))}</button>
              <button type="button" class="sn-seg-btn ${activeTab === 'register' ? 'active' : ''}" data-tab="register">${escapeHtml(tr('tab_register'))}</button>
              <button type="button" class="sn-seg-btn ${activeTab === 'import' ? 'active' : ''}" data-tab="import">${escapeHtml(tr('tab_import'))}</button>
            </div>

            <div class="sn-form-stack">
              ${activeTab === 'login' ? `
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_username'))}</label>
                  <input type="text" id="snLoginUser" placeholder="${escapeHtml(tr('ph_username'))}" autocomplete="username">
                </div>
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_password'))}</label>
                  <input type="password" id="snLoginPass" placeholder="${escapeHtml(tr('ph_password'))}" autocomplete="current-password">
                </div>
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_pref_name_opt'))} <span class="sn-label-hint">${escapeHtml(tr('lbl_local_hint'))}</span></label>
                  <input type="text" id="snLoginPrefName" value="${escapeHtml(savedName)}" placeholder="${escapeHtml(tr('ph_pref_name'))}">
                </div>
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_api_key_opt'))} <span class="sn-label-hint">${escapeHtml(tr('lbl_optional_byok'))}</span></label>
                  <input type="password" id="snLoginApiKey" value="${escapeHtml(savedKey)}" placeholder="AIza...">
                </div>
                <div class="sn-dom-box">
                  <div class="sn-dom-box-top">
                    <span class="sn-dom-badge"><span class="sn-dot-dom"></span> ${escapeHtml(tr('dom_preview'))}</span>
                    <button type="button" class="sn-mini-btn" id="snDomCopyBtn">${escapeHtml(tr('copy'))}</button>
                  </div>
                  <code id="snDomPreviewKey">${escapeHtml(maskKey(savedKey))}</code>
                </div>
                ${keyHelpBoxHtml()}
                <div id="snAuthError" class="sn-form-error"></div>
                <button type="button" id="snLoginSubmitBtn" class="sn-cta-btn">${escapeHtml(tr('btn_login'))}</button>
              ` : ''}

              ${activeTab === 'register' ? `
                <div class="sn-field-row">
                  <div class="sn-field">
                    <label>${escapeHtml(tr('lbl_username'))}</label>
                    <input type="text" id="snRegUser" placeholder="${escapeHtml(tr('ph_reg_user'))}" autocomplete="username">
                  </div>
                  <div class="sn-field">
                    <label>${escapeHtml(tr('lbl_password'))}</label>
                    <input type="password" id="snRegPass" placeholder="${escapeHtml(tr('ph_min_pw'))}" autocomplete="new-password">
                  </div>
                </div>
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_how_address'))}</label>
                  <input type="text" id="snRegPrefName" value="${escapeHtml(savedName)}" placeholder="${escapeHtml(tr('ph_pref_name'))}">
                </div>
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_bio_opt'))} <span class="sn-label-hint">${escapeHtml(tr('lbl_optional'))}</span></label>
                  <textarea id="snRegBio" rows="2" placeholder="${escapeHtml(tr('ph_bio'))}">${escapeHtml(savedBio)}</textarea>
                </div>
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_your_api_key'))}</label>
                  <input type="text" id="snRegApiKey" value="${escapeHtml(savedKey)}" placeholder="AIza...">
                </div>
                <div class="sn-dom-box">
                  <div class="sn-dom-box-top">
                    <span class="sn-dom-badge"><span class="sn-dot-dom"></span> ${escapeHtml(tr('dom_active'))}</span>
                    <button type="button" class="sn-mini-btn" id="snDomCopyBtn">${escapeHtml(tr('copy'))}</button>
                  </div>
                  <code id="snDomPreviewKey">${escapeHtml(maskKey(savedKey))}</code>
                  <small>${escapeHtml(tr('dom_note'))}</small>
                </div>
                ${keyHelpBoxHtml()}
                <div id="snAuthError" class="sn-form-error"></div>
                <button type="button" id="snRegSubmitBtn" class="sn-cta-btn">${escapeHtml(tr('btn_register'))}</button>
              ` : ''}

              ${activeTab === 'import' ? `
                <label class="sn-dropzone" for="snProfileImportInput">
                  <div class="sn-dropzone-icon">📂</div>
                  <strong>${escapeHtml(tr('drop_title'))}</strong>
                  <span>${escapeHtml(tr('drop_sub'))}</span>
                  <input type="file" id="snProfileImportInput" accept=".snprofile,.json,application/json" hidden>
                </label>
                <div id="snImportPreview" class="sn-dom-box" style="display:none;"></div>
                <div id="snAuthError" class="sn-form-error"></div>
              ` : ''}
            </div>
          </section>
        </div>
      `;

      this.animator.start(page);

      page.querySelectorAll('[data-pick-comp]').forEach(card => {
        card.addEventListener('click', () => {
          this.selectedLandingCompanion = card.dataset.pickComp;
          page.querySelectorAll('[data-pick-comp]').forEach(c => c.classList.toggle('active', c === card));
          this.animator.playWelcome(card.dataset.pickComp, window.snGetLang());
        });
      });

      page.querySelectorAll('[data-set-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          window.snSetLang(btn.dataset.setLang);
          this.renderAuthLanding(page, this.activeLandingTab);
        });
      });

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
          copyBtn.textContent = tr('copied');
          setTimeout(() => { copyBtn.textContent = tr('copy'); }, 1500);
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
        if (!res.ok) return (errEl.textContent = data.error || tr('err_login'));
        const uid = data.user.id;
        localStorage.setItem(`sn_${uid}_lyra_language`, window.snGetLang());
        if (this.selectedLandingCompanion) localStorage.setItem(`sn_${uid}_active_companion`, this.selectedLandingCompanion);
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

          if (!prefName) return (errEl.textContent = tr('err_pref_name'));
          if (!apiKey) return (errEl.textContent = tr('err_api_key'));

          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ username, password })
          });
          const data = await res.json();
          if (!res.ok) return (errEl.textContent = data.error || tr('err_register'));
          const uid = data.user.id;
          localStorage.setItem(`sn_${uid}_lyra_language`, window.snGetLang());
          localStorage.setItem(`sn_${uid}_active_companion`, this.selectedLandingCompanion || 'lyra');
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
            if (parsed.recoveryToken) {
              prevEl.style.display = 'block';
              prevEl.innerHTML = `<strong>${escapeHtml(tr('keychain_found'))} (${escapeHtml(parsed.username || 'User')})</strong><br><small>${escapeHtml(tr('keychain_unlocking'))}</small>`;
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
              errEl.textContent = d.error || tr('token_invalid_pw');
            }

            prevEl.style.display = 'block';
            prevEl.innerHTML = `
              <strong>${escapeHtml(tr('hello'))} ${escapeHtml(parsed.username || 'User')}!</strong>
              <small>${escapeHtml(tr('lbl_pref_name_opt'))}: <code>${escapeHtml(parsed.preferredName || '—')}</code> · Key: <code>${escapeHtml(maskKey(parsed.apiKey))}</code></small>
              <div style="display:flex; gap:8px; margin-top:8px;">
                <input type="password" id="snImportPass" placeholder="${escapeHtml(tr('pw_to_unlock'))}" style="flex:1; padding:8px 10px; border-radius:8px; background:var(--nord0); border:1px solid var(--border-subtle); color:var(--nord6);">
                <button type="button" class="sn-cta-btn" id="snImportUnlockBtn" style="width:auto; padding:8px 14px;">${escapeHtml(tr('unlock_btn'))}</button>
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
              if (!r.ok) return (errEl.textContent = d.error || tr('err_wrong_pw'));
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
            errEl.textContent = tr('err_invalid_profile');
          }
        });
      }
    }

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
      const quotaLabel = usage.quota_mb > 0
        ? `${usage.used_mb} MB ${tr('used_of')} ${usage.quota_mb} MB (${quotaPct}%)`
        : `${usage.used_mb} MB ${tr('used_lbl')} · ${tr('unlimited')}`;

      hub.innerHTML = `
        <header class="sn-hub-topbar">
          <div class="sn-hub-topbar-left">
            <button type="button" class="sn-back-btn" id="snHubBackBtn">${escapeHtml(tr('back_btn'))}</button>
            <div class="sn-hub-title-group">
              <span class="sn-hub-eyebrow">${escapeHtml(tr('hub_eyebrow'))}</span>
              <h2>${escapeHtml(tr('hub_title'))}</h2>
            </div>
          </div>
          <div class="sn-hub-topbar-right">
            ${langSwitcherHtml('hub')}
            <div class="sn-user-pill">
              <span class="sn-avatar">${escapeHtml(initials)}</span>
              <div>
                <strong>${escapeHtml(this.user.username)}</strong>
                <small>${escapeHtml(roleLabel(this.user.role))}</small>
              </div>
            </div>
            <button type="button" class="sn-mini-btn sn-danger-outline" id="snHubLogoutBtn">${escapeHtml(tr('logout_btn'))}</button>
          </div>
        </header>

        <div class="sn-hub-layout">
          <nav class="sn-hub-nav">
            <div class="sn-hub-nav-group">${escapeHtml(tr('nav_my_account'))}</div>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'profile' ? 'active' : ''}" data-hub-tab="profile">
              <span>👤</span> ${escapeHtml(tr('nav_profile'))}
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'domkey' ? 'active' : ''}" data-hub-tab="domkey">
              <span>🔑</span> ${escapeHtml(tr('nav_domkey'))}
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'companion' ? 'active' : ''}" data-hub-tab="companion">
              <span>🤖</span> ${escapeHtml(tr('nav_companion'))}
            </button>
            <button type="button" class="sn-hub-nav-item ${this.activeHubTab === 'perms' ? 'active' : ''}" data-hub-tab="perms">
              <span>🔌</span> ${escapeHtml(tr('nav_perms'))}
            </button>
            ${isAdmin ? `
              <div class="sn-hub-nav-group" style="margin-top:16px;">${escapeHtml(tr('nav_admin'))}</div>
              <button type="button" class="sn-hub-nav-item sn-hub-nav-admin ${this.activeHubTab === 'admin' ? 'active' : ''}" data-hub-tab="admin">
                <span>🛡️</span> ${escapeHtml(tr('nav_admin_cp'))}
              </button>
            ` : ''}
          </nav>

          <main class="sn-hub-content">
            ${this.activeHubTab === 'profile' ? `
              <div class="sn-section-head">
                <h3>${escapeHtml(tr('sec_profile_h'))}</h3>
                <p>${escapeHtml(tr('sec_profile_p'))}</p>
              </div>
              <div class="sn-settings-card">
                <div class="sn-info-grid">
                  <div class="sn-info-tile"><span>${escapeHtml(tr('tile_user'))}</span><strong>${escapeHtml(this.user.username)}</strong></div>
                  <div class="sn-info-tile"><span>${escapeHtml(tr('tile_id'))}</span><strong><code>${escapeHtml(this.user.id)}</code></strong></div>
                  <div class="sn-info-tile"><span>${escapeHtml(tr('tile_role'))}</span><strong><span class="sn-role-badge role-${escapeHtml(this.user.role)}">${escapeHtml(roleLabel(this.user.role))}</span></strong></div>
                </div>
                <div class="sn-field" style="margin-top:18px;">
                  <label>${escapeHtml(tr('lbl_pref_name_opt'))} <span class="sn-label-hint">${escapeHtml(tr('lbl_local_hint'))}</span></label>
                  <input type="text" id="usPrefName" value="${escapeHtml(prefName)}" placeholder="${escapeHtml(tr('ph_pref_name'))}">
                </div>
                <div class="sn-field" style="margin-top:14px;">
                  <label>${escapeHtml(tr('lbl_bio_opt'))} <span class="sn-label-hint">${escapeHtml(tr('lbl_local_hint'))}</span></label>
                  <textarea id="usUserBio" rows="3" placeholder="${escapeHtml(tr('ph_bio'))}">${escapeHtml(userBio)}</textarea>
                </div>
                <div class="sn-card-actions">
                  <button type="button" class="sn-cta-btn" id="usSaveProfileBtn" style="width:auto;">${escapeHtml(tr('btn_apply'))}</button>
                  <span id="usSaveProfileMsg" class="sn-toast-inline"></span>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>${escapeHtml(tr('backup_title'))}</h4>
                <p class="sn-muted">${escapeHtml(tr('backup_desc'))}</p>
                <label style="display:inline-flex; align-items:center; gap:8px; margin-top:10px; font-size:12.5px; color:var(--nord5); cursor:pointer;">
                  <input type="checkbox" id="usIncludeTokenCheck" ${isAdmin ? '' : 'checked'}>
                  <span>${escapeHtml(tr('chk_embed_token'))}</span>
                </label>
                <div class="sn-card-actions" style="flex-wrap:wrap;">
                  <button type="button" class="sn-mini-btn" id="usExportProfileBtn">${escapeHtml(tr('btn_download_profile'))}</button>
                  <button type="button" class="sn-mini-btn" id="usRevokeTokensBtn">${escapeHtml(tr('btn_revoke_tokens'))}</button>
                  <button type="button" class="sn-danger-solid-btn" id="usWipeBtn">${escapeHtml(tr('btn_wipe'))}</button>
                </div>
                <span id="usSecurityToast" class="sn-toast-inline" style="display:block; margin-top:8px;"></span>
              </div>
            ` : ''}

            ${this.activeHubTab === 'domkey' ? `
              <div class="sn-section-head">
                <h3>${escapeHtml(tr('sec_key_h'))}</h3>
                <p>${escapeHtml(tr('sec_key_p'))}</p>
              </div>
              <div class="sn-settings-card">
                <div class="sn-field">
                  <label>${escapeHtml(tr('lbl_your_api_key'))}</label>
                  <div class="sn-input-with-btn">
                    <input type="password" id="usApiKey" value="${escapeHtml(domKey)}" placeholder="AIza...">
                    <button type="button" class="sn-mini-btn" id="usCopyKeyBtn">${escapeHtml(tr('copy'))}</button>
                  </div>
                </div>
                <div class="sn-dom-box" style="margin-top:12px;">
                  <div class="sn-dom-box-top"><span class="sn-dom-badge"><span class="sn-dot-dom"></span> ${escapeHtml(tr('dom_active'))}</span></div>
                  <code id="usDomMask">${escapeHtml(maskKey(domKey))}</code>
                </div>
                <div class="sn-card-actions">
                  <button type="button" class="sn-cta-btn" id="usSaveKeyBtn" style="width:auto;">${escapeHtml(tr('btn_activate_key'))}</button>
                  <span id="usSaveKeyMsg" class="sn-toast-inline"></span>
                </div>
                <div style="margin-top:14px;">${keyHelpBoxHtml()}</div>
              </div>
            ` : ''}

            ${this.activeHubTab === 'companion' ? `
              <div class="sn-section-head">
                <h3>${escapeHtml(tr('sec_comp_h'))}</h3>
                <p>${escapeHtml(tr('sec_comp_p'))}</p>
              </div>
              <div id="snMountedSettingsHost" class="sn-settings-card sn-mounted-settings"></div>
            ` : ''}

            ${this.activeHubTab === 'perms' ? `
              <div class="sn-section-head">
                <h3>${escapeHtml(tr('sec_perms_h'))}</h3>
                <p>${escapeHtml(tr('sec_perms_p'))}</p>
              </div>
              <div class="sn-settings-card">
                <h4>${escapeHtml(tr('perms_free_title'))}</h4>
                <div class="sn-perm-list" style="margin-top:10px;">
                  <div class="sn-perm-row"><div><strong>${escapeHtml(tr('p_weather'))}</strong><small>${escapeHtml(tr('p_weather_d'))}</small></div><span class="sn-status-pill ok">${escapeHtml(tr('status_free_all'))}</span></div>
                  <div class="sn-perm-row"><div><strong>${escapeHtml(tr('p_ical'))}</strong><small>${escapeHtml(tr('p_ical_d'))}</small></div><span class="sn-status-pill ok">${escapeHtml(tr('status_free_all'))}</span></div>
                  <div class="sn-perm-row"><div><strong>${escapeHtml(tr('p_nav'))}</strong><small>${escapeHtml(tr('p_nav_d'))}</small></div><span class="sn-status-pill ok">${escapeHtml(tr('status_free_all'))}</span></div>
                  <div class="sn-perm-row"><div><strong>${escapeHtml(tr('p_web'))}</strong><small>${escapeHtml(tr('p_web_d'))}</small></div><span class="sn-status-pill ok">${escapeHtml(tr('status_free_all'))}</span></div>
                  <div class="sn-perm-row"><div><strong>${escapeHtml(tr('p_radio'))}</strong><small>${escapeHtml(tr('p_radio_d'))}</small></div><span class="sn-status-pill ok">${escapeHtml(tr('status_free_all'))}</span></div>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>${escapeHtml(tr('perms_admin_title'))}</h4>
                <div class="sn-perm-list" style="margin-top:10px;">
                  <div class="sn-perm-row">
                    <div><strong>${escapeHtml(tr('p_jf'))}</strong><small>${escapeHtml(tr('p_jf_d'))}</small></div>
                    <span class="sn-status-pill ${this.user.perm_jellyfin_read ? 'ok' : 'locked'}">${escapeHtml(this.user.perm_jellyfin_read ? tr('status_unlocked') : tr('status_locked'))}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div><strong>${escapeHtml(tr('p_nd'))}</strong><small>${escapeHtml(tr('p_nd_d'))}</small></div>
                    <span class="sn-status-pill ${this.user.perm_navidrome_read ? 'ok' : 'locked'}">${escapeHtml(this.user.perm_navidrome_read ? tr('status_unlocked') : tr('status_locked'))}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div><strong>${escapeHtml(tr('p_mt'))}</strong><small>${escapeHtml(tr('p_mt_d'))}</small></div>
                    <span class="sn-status-pill ${this.user.perm_downloader_queue ? 'ok' : 'locked'}">${escapeHtml(this.user.perm_downloader_queue ? tr('status_unlocked') : tr('status_locked'))}</span>
                  </div>
                  <div class="sn-perm-row">
                    <div><strong>${escapeHtml(tr('p_byok'))}</strong><small>${escapeHtml(tr('p_byok_d'))}</small></div>
                    <span class="sn-status-pill ${this.user.require_byok ? 'warn' : 'ok'}">${escapeHtml(this.user.require_byok ? tr('byok_req') : tr('byok_opt'))}</span>
                  </div>
                </div>
              </div>

              <div class="sn-settings-card" style="margin-top:16px;">
                <h4>${escapeHtml(tr('storage_title'))}</h4>
                <p class="sn-muted">${escapeHtml(quotaLabel)}</p>
                <div class="sn-progress-track"><div class="sn-progress-fill" style="width:${quotaPct}%"></div></div>
              </div>
            ` : ''}

            ${this.activeHubTab === 'admin' && isAdmin ? `
              <div class="sn-section-head">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                  <div>
                    <h3>${escapeHtml(tr('adm_title'))}</h3>
                    <p style="margin-bottom:0;">${escapeHtml(tr('adm_sub'))}</p>
                  </div>
                  <button type="button" class="sn-mini-btn" id="snCreateDemoUserBtn">${escapeHtml(tr('adm_demo_btn'))}</button>
                </div>
              </div>
              <div id="snAdminStatsGrid" class="sn-kpi-grid" style="margin-top:14px;"></div>
              <div class="sn-admin-toolbar">
                <input type="text" id="snAdminSearch" placeholder="${escapeHtml(tr('adm_search'))}">
                <select id="snAdminRoleFilter">
                  <option value="all">${escapeHtml(tr('adm_all_roles'))}</option>
                  <option value="wildcard">${escapeHtml(tr('role_wildcard'))}</option>
                  <option value="guest">${escapeHtml(tr('role_guest'))}</option>
                  <option value="admin">${escapeHtml(tr('role_admin'))}</option>
                </select>
              </div>
              <div id="snAdminUserList" class="sn-admin-cards"></div>
            ` : ''}
          </main>
        </div>
      `;

      if (this.activeHubTab === 'companion') {
        const host = hub.querySelector('#snMountedSettingsHost');
        if (host && this.savedSettingsBody) host.appendChild(this.savedSettingsBody);
        if (host && this.savedSettingsFooter) host.appendChild(this.savedSettingsFooter);
      }

      hub.querySelectorAll('[data-set-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          window.snSetLang(btn.dataset.setLang);
          this.updateSidebarForUser();
          this.renderAccountHub(hub);
        });
      });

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
          msg.textContent = tr('toast_applied');
          setTimeout(() => { msg.textContent = ''; }, 2000);
        });
      }

      const saveKeyBtn = hub.querySelector('#usSaveKeyBtn');
      if (saveKeyBtn) {
        saveKeyBtn.addEventListener('click', () => {
          const val = hub.querySelector('#usApiKey').value.trim();
          if (val) uSet(LS_KEY, val);
          else uDel(LS_KEY);
          hub.querySelector('#usDomMask').textContent = maskKey(val);
          this.updateSidebarForUser();
          const msg = hub.querySelector('#usSaveKeyMsg');
          msg.textContent = tr('toast_key_active');
          setTimeout(() => { msg.textContent = ''; }, 2000);
        });
      }

      const copyKeyBtn = hub.querySelector('#usCopyKeyBtn');
      if (copyKeyBtn) {
        copyKeyBtn.addEventListener('click', async () => {
          const val = hub.querySelector('#usApiKey').value.trim();
          if (!val) return;
          await navigator.clipboard.writeText(val).catch(() => {});
          copyKeyBtn.textContent = tr('copied');
          setTimeout(() => { copyKeyBtn.textContent = tr('copy'); }, 1500);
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
          if (!confirm(tr('confirm_revoke'))) return;
          const r = await fetch('/api/auth/revoke-profile-tokens', { method: 'POST', credentials: 'same-origin' });
          if (r.ok) {
            const t = hub.querySelector('#usSecurityToast');
            if (t) t.textContent = tr('toast_revoked');
          }
        });
      }

      const wipeBtn = hub.querySelector('#usWipeBtn');
      if (wipeBtn) {
        wipeBtn.addEventListener('click', async () => {
          if (!confirm(tr('confirm_wipe'))) return;
          try {
            const prefix = `sn_${this.user.id}_`;
            Object.keys(localStorage).forEach(k => { if (k.startsWith(prefix)) localStorage.removeItem(k); });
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
          <div class="sn-kpi-card"><span>${escapeHtml(tr('kpi_total'))}</span><strong>${st.total || 0}</strong></div>
          <div class="sn-kpi-card"><span>${escapeHtml(tr('kpi_wildcards'))}</span><strong>${st.wildcards || 0}</strong></div>
          <div class="sn-kpi-card"><span>${escapeHtml(tr('kpi_guests'))}</span><strong>${st.guests || 0}</strong></div>
          <div class="sn-kpi-card"><span>${escapeHtml(tr('kpi_admins'))}</span><strong>${st.admins || 0}</strong></div>
        `;

        listEl.innerHTML = (data.users || []).map(u => `
          <div class="sn-admin-card-item" data-uid="${escapeHtml(u.id)}">
            <div class="sn-admin-card-top">
              <div class="sn-admin-identity">
                <span class="sn-avatar">${escapeHtml((u.username || 'U').slice(0, 2).toUpperCase())}</span>
                <div>
                  <strong>${escapeHtml(u.username)} ${u.id === this.user.id ? `<span class="sn-role-badge role-admin">${escapeHtml(tr('adm_you'))}</span>` : ''}</strong>
                  <small>${escapeHtml(u.id)} · ${u.used_mb || 0} MB ${escapeHtml(tr('used_lbl'))}</small>
                </div>
              </div>
              <div class="sn-admin-role-quota">
                <select class="adm-role">
                  <option value="wildcard" ${u.role === 'wildcard' ? 'selected' : ''}>${escapeHtml(tr('role_wildcard'))}</option>
                  <option value="guest" ${u.role === 'guest' ? 'selected' : ''}>${escapeHtml(tr('role_guest'))}</option>
                  <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>${escapeHtml(tr('role_admin'))}</option>
                </select>
                <div class="sn-quota-input">
                  <input type="number" class="adm-quota" value="${Number(u.storage_quota_mb || 0)}" min="0">
                  <span>MB</span>
                </div>
              </div>
            </div>

            <div class="sn-switch-grid">
              <label class="sn-switch-item"><span>${escapeHtml(tr('adm_byok'))}</span><input type="checkbox" class="adm-byok" ${u.require_byok ? 'checked' : ''}></label>
              <label class="sn-switch-item"><span>${escapeHtml(tr('adm_jf'))}</span><input type="checkbox" class="adm-jf" ${u.perm_jellyfin_read ? 'checked' : ''}></label>
              <label class="sn-switch-item"><span>${escapeHtml(tr('adm_nd'))}</span><input type="checkbox" class="adm-nd" ${u.perm_navidrome_read ? 'checked' : ''}></label>
              <label class="sn-switch-item"><span>${escapeHtml(tr('adm_mt'))}</span><input type="checkbox" class="adm-mt" ${u.perm_downloader_queue ? 'checked' : ''}></label>
            </div>

            <div class="sn-admin-card-foot">
              <span class="adm-toast sn-toast-inline"></span>
              <div class="sn-admin-btn-group">
                ${u.id !== this.user.id ? `<button type="button" class="sn-mini-btn adm-switch-btn">${escapeHtml(tr('adm_switch'))}</button>` : ''}
                <button type="button" class="sn-mini-btn adm-reset-btn">${escapeHtml(tr('adm_reset'))}</button>
                <button type="button" class="sn-mini-btn sn-danger-outline adm-del-btn">${escapeHtml(tr('adm_del'))}</button>
                <button type="button" class="sn-cta-btn adm-save-btn" style="width:auto; padding:8px 16px;">${escapeHtml(tr('adm_save'))}</button>
              </div>
            </div>
          </div>
        `).join('') || `<div class="sn-settings-card"><p class="sn-muted">${escapeHtml(tr('adm_no_users'))}</p></div>`;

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
            if (!r.ok) return alert(d.error || 'Error');
            toast.textContent = tr('adm_saved');
            setTimeout(() => { loadUsers(); }, 600);
          });

          card.querySelector('.adm-reset-btn').addEventListener('click', async () => {
            const pw = prompt(tr('adm_pw_prompt'));
            if (!pw) return;
            const r = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/reset-password`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({ password: pw })
            });
            const d = await r.json();
            if (!r.ok) return alert(d.error || 'Error');
            toast.textContent = tr('adm_pw_ok');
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
            if (!confirm(tr('adm_del_confirm'))) return;
            const r = await fetch(`/api/admin/users/${encodeURIComponent(uid)}`, { method: 'DELETE', credentials: 'same-origin' });
            const d = await r.json();
            if (!r.ok) return alert(d.error || 'Error');
            await loadUsers();
          });
        });
      };

      if (demoBtn) {
        demoBtn.addEventListener('click', async () => {
          const r = await fetch('/api/admin/demo-user', { method: 'POST', credentials: 'same-origin' });
          const d = await r.json();
          if (r.ok) {
            if (!d.createdCount) alert(tr('adm_demo_exists'));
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
