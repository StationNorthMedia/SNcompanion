// Visual Companion AI Workspace (v4.3) Engine
// Architecture: Header (Brand/Status/Fullscreen), Body (Sidebar/Chat/Stage), Footer (Menu/Input/Mic)
// Companion Encapsulation: CompanionPackage decouples persona assets, outfits and dialog from runtime

/**
 * CompanionPackage: Kapselung für austauschbare Companion-Pakete
 */
class CompanionPackage {
  constructor(config = {}) {
    this.id = config.id || 'lyra_companion_v4';
    this.name = config.name || 'Lyra';
    this.version = config.version || '4.3';
    this.author = config.author || 'Antigravity AI Studio';
    this.description = config.description || 'Intelligente, lebendige Begleiterin mit visueller Garderobe und proaktiven Aufgaben';
    this.avatar = config.avatar || '/companions/lyra/base/avatar.png';
    this.avatar_portrait = config.avatar_portrait || '/companions/lyra/base/avatar_portrait.png';
    this.defaultScene = config.defaultScene || 'persona_casual';
    this.voice = config.voice || { gender: 'female', pitch: 1.05, rate: 1.0 };
    this.features = config.features || null;
    this.scenes = config.scenes || {};
    this.scenarioChats = config.scenarioChats || {};
  }
}


function buildCompanionPackage(id, raw) {
  const basePath = `/companions/${id}`;
  const featRaw = raw.features || {};
  const eyes = featRaw.eyes ? {
    src: `${basePath}/${featRaw.eyes.src || 'face/blink.png'}`,
    key: `blink_${id}`,
    x: featRaw.eyes.x, y: featRaw.eyes.y, w: featRaw.eyes.w, h: featRaw.eyes.h
  } : null;

  const visemes = (featRaw.mouth && Array.isArray(featRaw.mouth.visemes))
    ? featRaw.mouth.visemes.map((v, idx) => v ? ({ key: `viseme_${id}_${idx}`, src: `${basePath}/${v}` }) : null)
    : [null];

  const mouth = featRaw.mouth ? {
    x: featRaw.mouth.x, y: featRaw.mouth.y, w: featRaw.mouth.w, h: featRaw.mouth.h,
    visemes
  } : null;

  const scenes = {};
  Object.entries(raw.scenes || {}).forEach(([k, s]) => {
    scenes[k] = {
      ...s,
      personaSrc: `${basePath}/wardrobe/${k}.png`,
      bgSrc: s.bgSrc || `${basePath}/base/background.webp`
    };
  });

  const pkg = new CompanionPackage({
    id: raw.packageId || id,
    name: raw.name || id,
    version: raw.version || '5.0',
    author: raw.author || 'Station North Media',
    description: raw.description || '',
    avatar: `${basePath}/${raw.files?.avatar || 'base/avatar.png'}`,
    avatar_portrait: `${basePath}/${raw.files?.avatar_portrait || 'base/avatar_portrait.png'}`,
    defaultScene: raw.defaultScene || 'persona_casual',
    voice: raw.voice || { gender: 'female', pitch: 1.0, rate: 1.0 },
    features: { eyes, mouth, cigarette: featRaw.cigarette || null },
    scenes,
    scenarioChats: raw.scenarioChats || {}
  });
  pkg.defaultBg = `${basePath}/${raw.files?.background || 'base/background.webp'}`;
  return pkg;
}


/**
 * CompanionEngine: Kern-Laufzeitumgebung für Visual Companion AI
 */
class CompanionEngine {
  constructor() {
    this.canvas = document.getElementById('companionCanvas');
    this.ctx = this.canvas.getContext('2d');
    
    // Master 16:9 widescreen canvas resolution (1376 x 768)
    this.canvas.width = 1376;
    this.canvas.height = 768;

    // Kapselung: Companion-Pakete werden dynamisch aus /api/companions geladen
    this.packages = {};
    const savedComp = localStorage.getItem(window.snKey ? window.snKey('active_companion') : 'active_companion') || 'lyra';
    this.currentCompanionId = savedComp;
    this.companionPackage = new CompanionPackage({ id: savedComp });
    this.scenes = {};
    this.scenarioChats = {};

    // Assets repository
    this.images = {};
    this.headStreamFrames = [];
    this.headStreamMeta = null;
    this.headStreamIndex = 0;

    this.currentSceneKey = 'persona_casual';
    this.visemeIndex = 0; // 0=resting, 1..4=speaking
    this.isBlinking = false;
    this.isSpeaking = false;
    this.isMuted = false;
    
    // Animation timing & anti-jitter smoothing
    this.lastBlinkTime = Date.now();
    this.nextBlinkInterval = 2800 + Math.random() * 3000;
    this.blinkDuration = 130; // ms
    this.smoothedVolume = 0;
    this.lastVisemeChangeTime = 0;
    this.visemeHoldDuration = 120; // ms minimum hold time to prevent high-frequency flickering

    // Web Audio API
    this.audioCtx = null;
    this.analyser = null;
    this.dataArray = null;
    this.speechAudio = null;
    this.audioSourceNode = null;
    this.audioUnlocked = false;
    this.synthUnlocked = false;

    // Speech synthesis & settings
    this.synth = window.speechSynthesis;
    this.voice = null;
    this.autoSpeak = true;
    let storedModel = localStorage.getItem(window.snKey ? window.snKey('gemini_model') : 'gemini_model') || 'gemini-3.5-flash-lite';
    if (storedModel.includes('1.5') || storedModel.includes('2.0') || storedModel.includes('2.5') || storedModel === 'gemini-3.5-flash') {
      storedModel = 'gemini-3.5-flash-lite';
      localStorage.setItem(window.snKey ? window.snKey('gemini_model') : 'gemini_model', storedModel);
    }
    this.model = storedModel;
    localStorage.removeItem('gemini_api_key');
    this.apiKey = '';
    this.serverConfigured = false;
    this.speechQueue = [];
    this.speechQueueIndex = 0;
    this.speechPrefetchMap = new Map();
    this.speechGeneration = 0;
    this.isPaused = false;
    this.lastSpokenText = '';

    // Sessions & Chat History
    this.sessions = [];
    this.currentSessionId = null;
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlLang = urlParams ? urlParams.get('lang') : null;
    const browserDefaultLang = (typeof navigator !== 'undefined' && (navigator.language || '').toLowerCase().startsWith('en')) ? 'en' : 'de';
    this.currentLanguage = urlLang || localStorage.getItem(window.snKey ? window.snKey('lyra_language') : 'lyra_language') || browserDefaultLang;
    this.i18nData = {};
    this.showDemoChats = localStorage.getItem(window.snKey ? window.snKey('lyra_show_demo_chats') : 'lyra_show_demo_chats') === 'true';

    // Companion-Aufgaben (Proaktive Agenten-Workflows)
    this.tasks = [];
    this.taskTimerInterval = null;
    this.preAlertSessionId = null;
    this.preAlertSceneKey = null;
    this.activeAlertTask = null;

    this.init();
  }

  logEvent(category, event, data = {}) {
    try {
      const payload = {
        category,
        event,
        data,
        scene: this.currentSceneKey,
        lang: this.currentLanguage,
        url: window.location.href,
        timestamp: new Date().toISOString()
      };
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        navigator.sendBeacon('/api/log_event', JSON.stringify(payload));
      } else {
        fetch('/api/log_event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).catch(() => {});
      }
    } catch (e) {}
  }

  loadLocaleSync(lang = 'de') {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', `/locales/${lang}.json`, false);
      xhr.send(null);
      if (xhr.status === 200) {
        this.i18nData = JSON.parse(xhr.responseText);
        return this.i18nData;
      }
    } catch (e) {
      console.warn(`Sync locale load failed for ${lang}:`, e);
    }
    return null;
  }

  async loadLocale(lang = 'de') {
    if (this.loadLocaleSync(lang)) {
      return this.i18nData;
    }
    try {
      const res = await fetch(`/locales/${lang}.json`);
      if (res.ok) {
        this.i18nData = await res.json();
        return this.i18nData;
      }
    } catch (e) {
      console.warn(`Locale ${lang} not found, falling back to de:`, e);
    }
    try {
      const fb = await fetch('/locales/de.json');
      if (fb.ok) this.i18nData = await fb.json();
    } catch (e) {}
    return this.i18nData;
  }

  t(key, section = 'ui') {
    if (this.i18nData && this.i18nData[section] && this.i18nData[section][key]) {
      return this.i18nData[section][key];
    }
    return key;
  }

  getLocaleCode() {
    switch (this.currentLanguage) {
      case 'en': return 'en-US';
      case 'es': return 'es-ES';
      case 'fr': return 'fr-FR';
      default: return 'de-DE';
    }
  }

  async applyLanguage(newLang) {
    if (newLang) {
      this.currentLanguage = newLang;
      localStorage.setItem(window.snKey ? window.snKey('lyra_language') : 'lyra_language', this.currentLanguage);
    }
    await this.loadLocale(this.currentLanguage);

    const languageSelect = document.getElementById('languageSelect');
    if (languageSelect) languageSelect.value = this.currentLanguage;

    // 1. Statische DOM-Labels mit data-i18n übersetzen
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      const val = this.t(k, 'ui');
      if (val && val !== k) {
        el.innerHTML = val;
      }
    });

    // 2. Eingabe-Platzhalter übersetzen
    const userInput = document.getElementById('userInput');
    if (userInput) {
      userInput.placeholder = this.t('placeholder_input', 'ui');
    }

    // 3. Sprachausgabe & Spracherkennung aktualisieren
    if (this.recognition) {
      this.recognition.lang = this.getLocaleCode();
    }
    this.voice = null;
    this.setupSpeech();

    // 4. Companion-Aufgaben übersetzen
    if (this.tasks && this.tasks.length > 0) {
      this.tasks.forEach(task => {
        if (task.id === 'task_default_1') {
          task.title = this.t('task_default_1', 'tasks') || 'Ofen ausstellen';
        } else if (task.id === 'task_default_2') {
          task.title = this.t('task_default_2', 'tasks') || 'DHL Paket prüfen';
        }
      });
      this.saveTasks();
      this.renderTaskList();
    }

    // 5. Alle Demo-Sessions in die Zielsprache übersetzen
    if (this.sessions && this.i18nData.scenarios) {
      this.sessions.forEach(session => {
        if (!session.isDemo) {
          if (session.messages && session.messages.length === 1 && session.messages[0].role === 'model') {
            const g = this.getCompanionGreeting(session.companionId || this.currentCompanionId);
            session.title = this.currentLanguage === 'en' ? '✨ New Chat' : '✨ Neuer Chat';
            session.messages[0].text = g.text;
            session.messages[0].spoken = g.spoken;
          }
          return;
        }
        if (session.sceneKey && this.i18nData.scenarios[session.sceneKey]) {
          const sc = this.i18nData.scenarios[session.sceneKey];
          const scene = this.scenes[session.sceneKey] || {};
          const icon = scene.icon || '💬';
          session.title = `${icon} ${sc.title}`;
          if (session.messages && session.messages.length >= 2) {
            session.messages[0].text = sc.question;
            session.messages[1].text = sc.reply;
            session.messages[1].spoken = sc.spoken;
          }
        }
      });
      this.saveSessions();
      this.renderSessionList();
      this.renderCurrentChat();
    }
  }

  async loadCompanions() {
    try {
      const res = await fetch('/api/companions');
      if (!res.ok) return;
      const data = await res.json();
      Object.entries(data).forEach(([id, raw]) => {
        this.packages[id] = buildCompanionPackage(id, raw);
      });
      if (!this.packages[this.currentCompanionId]) {
        this.currentCompanionId = this.packages.lyra ? 'lyra' : Object.keys(this.packages)[0];
      }
      if (this.currentCompanionId && this.packages[this.currentCompanionId]) {
        this.companionPackage = this.packages[this.currentCompanionId];
        this.scenes = this.companionPackage.scenes;
        this.scenarioChats = this.companionPackage.scenarioChats;
        this.currentSceneKey = this.scenes[this.currentSceneKey]
          ? this.currentSceneKey
          : (this.companionPackage.defaultScene || 'persona_casual');
      }
    } catch (e) {
      console.warn('Companion loading error:', e);
    }
  }

  async init() {
    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang');
    if (langParam) {
      this.currentLanguage = langParam;
    }
    this.loadLocaleSync(this.currentLanguage);
    await this.loadCompanions();
    this.setupAudioPipeline();
    this.loadTasks();
    this.loadSessions();
    this.setupUI();
    this.setupMediaAndImport();
    
    // Server-Status, Capabilities & Modell abrufen (Keys bleiben ausschließlich auf dem Server)
    fetch('/api/capabilities').then(r => r.json()).then(cap => {
      if (cap) {
        this.capabilities = cap.capabilities || {};
        this.serverConfigured = Boolean(cap.configured);
        if (cap.model) {
          this.model = cap.model;
          localStorage.setItem(window.snKey ? window.snKey('gemini_model') : 'gemini_model', this.model);
        }
        this.updateModelStatus(this.serverConfigured);
      }
    }).catch(() => {});

    if (window.OnboardingWizard) {
      new window.OnboardingWizard(this).checkAndRun();
    }

    this.setupSpeech();
    this.applyLanguage(this.currentLanguage);
    this.setupPWA();
    this.startTaskTimer();
    this.draw();
    this.renderLoop();
    this.loadAssets();

    const sceneParam = params.get('scene');
    if (sceneParam && this.scenes[sceneParam]) {
      this.openScenarioChat(sceneParam);
    }

    if (params.get('fullscreen') === '1') {
      const app = document.querySelector('.app-workspace');
      if (app) app.classList.add('lyra-fullscreen');
    }

    if (params.get('settings') === '1') {
      const modal = document.getElementById('settingsModal');
      const apiKeyInput = document.getElementById('apiKeyInput');
      if (apiKeyInput) {
        apiKeyInput.value = '';
        apiKeyInput.type = 'password';
      }
      if (modal) modal.classList.add('open');
    }

    if (params.get('sidebarClosed') === '1') {
      const app = document.querySelector('.app-workspace');
      if (app) app.classList.add('sidebar-closed');
    }

    if (params.get('sidebar') === '1') {
      const sidebarPane = document.getElementById('sidebarPane');
      const sidebarBackdrop = document.getElementById('sidebarBackdrop');
      if (sidebarPane) sidebarPane.classList.add('open');
      if (sidebarBackdrop) sidebarBackdrop.classList.add('active');
      if (params.get('scrollBottom') === '1' && sidebarPane) {
        sidebarPane.scrollTop = 9999;
      }
    }

    if (params.get('taskModal') === '1') {
      const taskModal = document.getElementById('taskModal');
      if (taskModal) taskModal.classList.add('open');
    }

    if (params.get('alert') === '1') {
      const dummyTask = (this.tasks && this.tasks[0]) || {
        id: 'test_alert',
        title: 'Ofen ausstellen',
        sceneKey: 'persona_chef',
        targetTime: Date.now()
      };
      this.triggerTaskAlert(dummyTask);
    }

    if (params.get('chatFullscreen') === '1') {
      const app = document.querySelector('.app-workspace');
      const chatFsBtn = document.getElementById('chatFullscreenBtn');
      if (app) app.classList.add('chat-fullscreen');
      if (chatFsBtn) chatFsBtn.classList.add('active');
    }

    if (params.get('hideDemo') === '1') {
      this.showDemoChats = false;
      this.renderSessionList();
    }

    if (params.get('openSettings') === '1' || params.get('settings') === '1') {
      const modal = document.getElementById('settingsModal');
      const apiKeyInput = document.getElementById('apiKeyInput');
      const modelSelect = document.getElementById('modelSelect');
      const languageSelect = document.getElementById('languageSelect');
      const showDemoChatsToggle = document.getElementById('showDemoChatsToggle');
      if (apiKeyInput) apiKeyInput.value = this.apiKey;
      if (modelSelect) modelSelect.value = this.model;
      if (languageSelect) languageSelect.value = this.currentLanguage;
      if (showDemoChatsToggle) showDemoChatsToggle.checked = this.showDemoChats;
      if (modal) modal.classList.add('open');
    }

    const testPrompt = params.get('testPrompt');
    if (testPrompt) {
      setTimeout(() => {
        const input = document.getElementById('userInput');
        if (input) input.value = testPrompt;
        this.handleUserSend();
      }, 500);
    }
  }

  // Load visual assets into memory (16:9 master system)
  async loadAssets() {
    const assetList = [];
    const activeScene = this.scenes[this.currentSceneKey] || this.scenes['persona_casual'] || {};
    if (activeScene.personaSrc) assetList.push({ key: activeScene.personaSrc, src: activeScene.personaSrc });
    if (activeScene.bgSrc) assetList.push({ key: activeScene.bgSrc, src: activeScene.bgSrc });

    const loadedPaths = new Set([activeScene.personaSrc, activeScene.bgSrc]);
    if (this.packages) {
      Object.values(this.packages).forEach(pkg => {
        if (pkg.avatar && !loadedPaths.has(pkg.avatar)) {
          loadedPaths.add(pkg.avatar);
          assetList.push({ key: pkg.avatar, src: pkg.avatar });
        }
        if (pkg.avatar_portrait && !loadedPaths.has(pkg.avatar_portrait)) {
          loadedPaths.add(pkg.avatar_portrait);
          assetList.push({ key: pkg.avatar_portrait, src: pkg.avatar_portrait });
        }
        if (pkg.defaultBg && !loadedPaths.has(pkg.defaultBg)) {
          loadedPaths.add(pkg.defaultBg);
          assetList.push({ key: pkg.defaultBg, src: pkg.defaultBg });
        }
        Object.keys(pkg.scenes).forEach(k => {
          const s = pkg.scenes[k];
          if (s.personaSrc && !loadedPaths.has(s.personaSrc)) {
            loadedPaths.add(s.personaSrc);
            assetList.push({ key: s.personaSrc, src: s.personaSrc });
          }
          if (s.bgSrc && !loadedPaths.has(s.bgSrc)) {
            loadedPaths.add(s.bgSrc);
            assetList.push({ key: s.bgSrc, src: s.bgSrc });
          }
        });
        if (pkg.features) {
          if (pkg.features.eyes && pkg.features.eyes.src) {
            assetList.push({ key: pkg.features.eyes.key, src: pkg.features.eyes.src });
          }
          if (pkg.features.mouth && pkg.features.mouth.visemes) {
            pkg.features.mouth.visemes.forEach(v => {
              if (v && v.src) assetList.push({ key: v.key, src: v.src });
            });
          }
        }
      });
    } else {
      Object.keys(this.scenes).forEach(k => {
        const s = this.scenes[k];
        if (s.personaSrc && !loadedPaths.has(s.personaSrc)) {
          loadedPaths.add(s.personaSrc);
          assetList.push({ key: s.personaSrc, src: s.personaSrc });
        }
        if (s.bgSrc && !loadedPaths.has(s.bgSrc)) {
          loadedPaths.add(s.bgSrc);
          assetList.push({ key: s.bgSrc, src: s.bgSrc });
        }
      });
    }

    const promises = assetList.map((item) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = item.src;
        img.onload = () => {
          this.images[item.key] = img;
          this.draw();
          resolve();
        };
        img.onerror = () => {
          resolve();
        };
      });
    });

    await Promise.all(promises);

    this.draw();
  }

  // =========================================================================
  // COMPANION-AUFGABEN (Agent Workflows & Live Countdowns)
  // =========================================================================
  getDefaultTasks() {
    const title1 = this.t('task_default_1', 'tasks') || 'Ofen ausstellen';
    const title2 = this.t('task_default_2', 'tasks') || 'DHL Paket prüfen';
    return [
      {
        id: 'task_default_1',
        title: title1,
        minutes: 10,
        targetTime: Date.now() + 10 * 60 * 1000,
        sceneKey: 'persona_chef',
        completed: false,
        alertTriggered: false
      },
      {
        id: 'task_default_2',
        title: title2,
        minutes: 25,
        targetTime: Date.now() + 25 * 60 * 1000,
        sceneKey: 'persona_delivery',
        completed: false,
        alertTriggered: false
      }
    ];
  }

  loadTasks() {
    let stored = null;
    try {
      stored = localStorage.getItem(window.snKey ? window.snKey('lyra_companion_tasks') : 'lyra_companion_tasks');
      if (stored) {
        this.tasks = JSON.parse(stored);
      } else {
        this.tasks = [];
      }
    } catch (e) {
      this.tasks = [];
    }

    // Standard-Demo-Aufgaben nur ein einziges Mal beim allerersten Besuch anlegen
    const initialized = localStorage.getItem(window.snKey ? window.snKey('lyra_tasks_initialized') : 'lyra_tasks_initialized') === '1';
    if (stored === null && !initialized) {
      this.tasks = this.getDefaultTasks();
      this.saveTasks();
      try { localStorage.setItem(window.snKey ? window.snKey('lyra_tasks_initialized') : 'lyra_tasks_initialized', '1'); } catch (e) {}
    } else if (!initialized) {
      try { localStorage.setItem(window.snKey ? window.snKey('lyra_tasks_initialized') : 'lyra_tasks_initialized', '1'); } catch (e) {}
    }

    this.renderTaskList();
  }

  saveTasks() {
    try {
      localStorage.setItem(window.snKey ? window.snKey('lyra_companion_tasks') : 'lyra_companion_tasks', JSON.stringify(this.tasks));
    } catch (e) {}
  }

  createTask(title, minutes = 10, sceneKey = 'persona_casual') {
    const cleanTitle = (title || 'Aufgabe').trim();
    const duration = Math.max(1, parseInt(minutes, 10) || 10);
    const newTask = {
      id: 'task_' + Date.now(),
      title: cleanTitle,
      minutes: duration,
      targetTime: Date.now() + duration * 60 * 1000,
      sceneKey: sceneKey,
      completed: false,
      alertTriggered: false
    };

    this.tasks.unshift(newTask);
    this.saveTasks();
    this.renderTaskList();
    return newTask;
  }

  deleteTask(taskId) {
    this.tasks = this.tasks.filter(t => t.id !== taskId);
    this.saveTasks();
    this.renderTaskList();
  }

  startTaskTimer() {
    if (this.taskTimerInterval) clearInterval(this.taskTimerInterval);
    this.taskTimerInterval = setInterval(() => {
      this.updateTaskCountdowns();
    }, 1000);
  }

  updateTaskCountdowns() {
    const now = Date.now();
    let hasAlert = false;

    this.tasks.forEach(task => {
      if (!task.completed && task.targetTime <= now && !task.alertTriggered) {
        task.alertTriggered = true;
        task.completed = true;
        hasAlert = true;
        this.triggerTaskAlert(task);
      }
    });

    if (hasAlert) {
      this.saveTasks();
    }

    this.renderTaskList();
  }

  // Proaktiver Agenten-Alert bei Ablauf der Aufgabe
  triggerTaskAlert(task) {
    this.activeAlertTask = task;
    // 1. Merke dir vorherigen Chat und vorheriges Outfit für die Rückkehr-Aktion
    if (!this.preAlertSessionId) {
      this.preAlertSessionId = this.currentSessionId;
      this.preAlertSceneKey = this.currentSceneKey;
    }

    // 2. Hinweiston / Melodischer Gong abspielen
    this.playNotificationChime();

    const compId = this.currentCompanionId || 'lyra';
    const compMeta = this.getCompanionMeta(compId);

    // 3. Garderobe anpassen:
    // Lyra wechselt thematische Outfits (Küche, Werkstatt etc.)
    // The Boss und The Queen behalten unverändert ihren eigenen Charakter-Avatar!
    if (task.sceneKey && this.scenes[task.sceneKey]) {
      this.switchScene(task.sceneKey, null);
    }

    // 4. Proaktive Nachricht passend zur Persönlichkeit des aktiven Begleiters
    let alertMsg = '';
    let spokenAlert = '';

    if (compId === 'the_boss') {
      alertMsg = `🕶️ **THE BOSS // ERINNERUNG:** Hör mal, Zeit für deine Aufgabe: **${task.title}**! Nicht vergessen, ich hab dir Bescheid gegeben.`;
      spokenAlert = `Hör mal! Wichtige Erinnerung von The Boss: Zeit für deine Aufgabe: ${task.title}!`;
    } else if (compId === 'the_queen') {
      alertMsg = `👑 **THE QUEEN // SIGNAL-ALERT:** Check mal das Signal: Zeit für deine Aufgabe: **${task.title}**! Queen hält dir wie versprochen den Rücken frei.`;
      spokenAlert = `Check mal das Signal! Wichtige Erinnerung von The Queen: Zeit für deine Aufgabe: ${task.title}!`;
    } else {
      const prefix = this.t('task_alert_chat_prefix', 'ui') || '⚡ **COMPANION-ERINNERUNG:** Zeit für deine Aufgabe:';
      const suffix = this.t('task_alert_chat_suffix', 'ui') || 'Wie besprochen gebe ich dir jetzt Bescheid.';
      alertMsg = `${prefix} **${task.title}**! ${suffix}`;
      const spokenPrefix = this.t('task_alert_spoken_prefix', 'ui') || 'Achtung, wichtige Erinnerung! Zeit für deine Aufgabe:';
      spokenAlert = `${spokenPrefix} ${task.title}!`;
    }

    const alertTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    this.appendMessageToDOM('model', alertMsg, alertTime, task.sceneKey, spokenAlert, compId);

    // 5. Stimmwellen-HUD & neuronale Sprachausgabe
    this.showSignalWaveOverlay('synthesize', spokenAlert);
    this.speak(spokenAlert);

    // 6. Interaktiven Floating Banner anzeigen (Erledigt & Zurück zum vorherigen Chat)
    this.showTaskAlertBanner(task);
  }

  showTaskAlertBanner(task) {
    const banner = document.getElementById('taskAlertBanner');
    if (!banner) return;

    const iconEl = document.getElementById('taskAlertIcon');
    const titleEl = document.getElementById('taskAlertTitle');
    const subtitleEl = document.getElementById('taskAlertSubtitle');
    const doneLabel = document.getElementById('taskAlertDoneLabel');

    const scene = (task.sceneKey && this.scenes[task.sceneKey]) || {};
    const alertTitlePrefix = this.t('task_alert_title', 'ui') || 'Aufgabe fällig:';
    const compMeta = this.getCompanionMeta(this.currentCompanionId);
    const alertSub = `${compMeta.name} erinnert dich wie besprochen.`;
    const alertDone = this.t('task_alert_done', 'ui') || 'Erledigt & Zurück';

    if (iconEl) iconEl.textContent = scene.icon || '⚡';
    if (titleEl) titleEl.textContent = `${alertTitlePrefix} ${task.title}!`;
    if (subtitleEl) subtitleEl.textContent = alertSub;
    if (doneLabel) doneLabel.textContent = alertDone;

    banner.style.display = 'flex';
  }

  dismissTaskAlertBanner() {
    const banner = document.getElementById('taskAlertBanner');
    if (banner) banner.style.display = 'none';
  }

  // Angenehmer, melodischer Benachrichtigungston über native Web Audio API
  playNotificationChime() {
    try {
      const ctx = this.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
        gain.gain.setValueAtTime(0.22, ctx.currentTime + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.12);
        osc.stop(ctx.currentTime + idx * 0.12 + 0.5);
      });
    } catch (e) {
      console.warn('Notification chime error:', e);
    }
  }

  renderTaskList() {
    const listEl = document.getElementById('taskList');
    const headerBadge = document.getElementById('taskCountText');
    const sectionBadge = document.getElementById('taskSectionCount');

    const activeTasks = this.tasks.filter(t => !t.completed);
    if (headerBadge) headerBadge.textContent = activeTasks.length;
    if (sectionBadge) sectionBadge.textContent = activeTasks.length;

    if (!listEl) return;
    listEl.innerHTML = '';

    if (activeTasks.length === 0) {
      listEl.innerHTML = `
        <div style="font-size:0.8rem; color:var(--nord4); opacity:0.8; padding:8px 4px; text-align:center;">
          ${this.t('no_active_tasks', 'ui')}
          <div style="margin-top:8px;">
            <button id="resetDemoTasksBtn" class="mini-btn" style="padding:4px 10px; font-size:0.75rem; border-radius:6px; cursor:pointer;">⟲ Demo-Aufgaben erneuern</button>
          </div>
        </div>
      `;
      const resetBtn = document.getElementById('resetDemoTasksBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.tasks = this.getDefaultTasks();
          this.saveTasks();
          this.renderTaskList();
        });
      }
      return;
    }

    const now = Date.now();
    activeTasks.forEach(task => {
      const diff = Math.max(0, task.targetTime - now);
      const totalSec = Math.floor(diff / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      const isUrgent = diff < 60000;

      const item = document.createElement('div');
      item.className = 'task-item';
      
      const icon = (this.scenes[task.sceneKey] && this.scenes[task.sceneKey].icon) || '⏱️';

      item.innerHTML = `
        <div class="task-info">
          <span class="task-icon">${icon}</span>
          <div class="task-text-group">
            <span class="task-title">${this.escapeHtml(task.title)}</span>
            <span class="task-timer ${isUrgent ? 'urgent' : ''}">${timeStr}</span>
          </div>
        </div>
        <button class="task-del-btn" title="Aufgabe löschen">✕</button>
      `;

      item.querySelector('.task-info').addEventListener('click', () => {
        if (task.sceneKey && this.scenes[task.sceneKey]) {
          this.switchScene(task.sceneKey, null);
        }
      });

      item.querySelector('.task-del-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.deleteTask(task.id);
      });

      listEl.appendChild(item);
    });
  }

  // Erkennung natürlicher Sprache für Timer und Erinnerungen
  guessTaskSceneKey(combinedText) {
    const combined = String(combinedText || '').toLowerCase();
    if (/ofen|kochen|pizza|nudeln|kuchen|essen|tee|kaffee|suppe|herd|backen/i.test(combined)) {
      return 'persona_chef';
    }
    if (/paket|päckchen|dhl|lieferung|kurier|post/i.test(combined)) {
      return 'persona_delivery';
    }
    if (/auto|werkstatt|öl|reifen|motor|p0300|bremse|felge/i.test(combined)) {
      return 'persona_mechanic';
    }
    if (/arzt|medizin|tablette|pille|gesundheit|kopfschmerz/i.test(combined)) {
      return 'persona_doctor';
    }
    if (/code|bug|server|terminal|deploy|git/i.test(combined)) {
      return 'persona_developer';
    }
    if (/einkauf|supermarkt|shopping|besorgen/i.test(combined)) {
      return 'persona_shopping';
    }
    return 'persona_casual';
  }

  parseTaskCommand(text) {
    if (!text) return null;
    const lower = text.toLowerCase().trim();

    // 1. Relative Zeitangaben ("Erinnere mich in 10 Minuten an den Ofen", "Timer 15 Min Pizza")
    const pattern = /(?:erinner(?:e|n)?\s+(?:mich\s+)?|sag\s+(?:mir\s+)?|stell(?:e)?\s+(?:einen?\s+)?timer\s+(?:auf\s+)?|timer\s+)(?:in\s+|auf\s+)?(\d+)\s*(?:minuten?|min|m|stunden?|h|sekunden?|sek|s)?\s*(?:bescheid,?\s*(?:dass\s+ich\s+)?)?(?:an|für|wegen|dass)?\s*(.*)/i;
    const match = lower.match(pattern);

    if (match) {
      let minutes = parseInt(match[1], 10);
      const unitMatch = lower.match(/(\d+)\s*(minuten?|min|m|stunden?|h|sekunden?|sek|s)/i);
      if (unitMatch) {
        const unit = unitMatch[2].toLowerCase();
        if (unit.startsWith('h') || unit.startsWith('stunde')) {
          minutes = minutes * 60;
        } else if (unit.startsWith('s')) {
          minutes = Math.max(1, Math.round(minutes / 60));
        }
      }
      if (!minutes || isNaN(minutes)) minutes = 10;

      let title = (match[2] || '').trim();
      title = title.replace(/^(den|das|die|ein|eine|einen|dem|meine?|mein)\s+/i, '');
      title = title.replace(/\s+(ausstellen|ausschalten|abschalten|abstellen)\s+muss$/i, ' $1');
      if (!title) title = 'Erinnerung';
      title = title.charAt(0).toUpperCase() + title.slice(1);

      return { title, minutes, sceneKey: this.guessTaskSceneKey(`${title} ${lower}`) };
    }

    // 2. Absolute Uhrzeiten ("um 10 Uhr muss ich beim Reifen wechseln ... musst du mich daran erinnern")
    const hasReminderCue = /(erinner|bescheid|termin|wecker|timer|aufgabe|merk(?:e|st)?\s+dir)/i.test(lower);
    const timeMatch = lower.match(/\bum\s+(\d{1,2})(?::(\d{2}))?\s*(?:uhr)?\b/i);
    if (hasReminderCue && timeMatch) {
      const hour = parseInt(timeMatch[1], 10);
      const minute = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        const now = new Date();
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
        if (target.getTime() <= now.getTime()) {
          target.setDate(target.getDate() + 1);
        }
        const minutes = Math.max(1, Math.round((target.getTime() - now.getTime()) / 60000));
        const clockLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

        let title = String(text)
          .replace(/\bum\s+\d{1,2}(?::\d{2})?\s*(?:uhr)?\b/ig, ' ')
          .replace(/(?:kannst|musst|sollst|wirst)\s+du\s+mich\s+(?:bitte\s+)?(?:daran\s+)?erinnern\??/ig, ' ')
          .replace(/(?:erinnere|erinnern)\s+(?:du\s+)?mich\s*(?:bitte\s+)?(?:daran|an|wegen)?/ig, ' ')
          .replace(/(?:sag|gib)\s+mir\s+(?:bitte\s+)?bescheid(?:\s*,?\s*dass)?/ig, ' ')
          .replace(/\b(?:muss|soll)\s+ich\b/ig, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .replace(/^[,.\s]+|[,.\s]+$/g, '');
        if (!title) title = `Termin um ${clockLabel} Uhr`;
        title = title.charAt(0).toUpperCase() + title.slice(1);

        return { title, minutes, clockLabel, sceneKey: this.guessTaskSceneKey(`${title} ${lower}`) };
      }
    }

    return null;
  }

  // =========================================================================
  // MULTI-SESSION CHATS & THEMEN
  // =========================================================================
  loadSessions() {
    let hasStored = false;
    try {
      const stored = localStorage.getItem(window.snKey ? window.snKey('lyra_chat_sessions') : 'lyra_chat_sessions');
      if (stored !== null) {
        this.sessions = JSON.parse(stored);
        hasStored = true;
      }
    } catch (e) {
      this.sessions = [];
    }

    if (!hasStored) {
      this.initDefaultSessions();
    } else if (!this.sessions || this.sessions.length === 0) {
      this.createNewSession('Neuer Chat');
      return;
    }

    if (!this.currentSessionId || !this.sessions.some(s => s.id === this.currentSessionId)) {
      this.currentSessionId = this.sessions[0].id;
    }

    this.renderSessionList();
    this.renderCurrentChat();
    const cur = this.sessions.find(s => s.id === this.currentSessionId);
    if (cur && cur.sceneKey && this.scenes[cur.sceneKey]) {
      this.switchScene(cur.sceneKey, null);
    } else {
      this.switchScene('persona_casual', null);
    }
  }

  getCompanionGreeting(companionId = this.currentCompanionId) {
    const isEn = this.currentLanguage === 'en';
    const tourDe = `\n\n**✨ Kurz-Tour – Was hier alles geht:**\n• **🎭 31 Outfits & Themen:** Ich passe Kleidung & Hintergrund automatisch an (z. B. *„Wie mache ich Pfannkuchen?“*, *„Mein Audi B6 ruckelt“*, *„Prüf diesen Vertrag“*).\n• **📻 Station North Live Radio & TV:** Sag oder schreib einfach *„Mach Musik an“*, *„Mach Fernseher an“* oder *„Mach Musik aus“* – der Player öffnet sich als verschiebbares Pop-up und regelt beim Sprechen automatisch leiser.\n• **🎙️ Sprache & ➕ Medien-Upload:** Unten über **🎙️** direkt reinsprechen, über **＋** Bilder oder MP3s zur Analyse anhängen.\n• **⏰ Aufgaben & Chats (☰):** Links im Menü findest du Timer/Aufgaben sowie fertige Demo-Szenarien.\n• **⚙️ Einstellungen (in der Seitenleiste ☰ ganz unten):** Eigenen Gemini API-Key hinterlegen/ändern, Stimme & Sprache wählen oder eigene **Companions als .zip** importieren!`;
    const tourEn = `\n\n**✨ Quick Tour – What you can do here:**\n• **🎭 31 Outfits & Roles:** My outfit and background adapt automatically to your topic (cooking, garage, law, coding, DJ, etc.).\n• **📻 Station North Live Radio & TV:** Just say or type *"Turn on the music"*, *"Turn on TV"*, or *"Turn off the music"* – the floating player auto-ducks whenever we talk.\n• **🎙️ Voice & ➕ Media Upload:** Tap **🎙️** to speak or **＋** to attach images or MP3 files.\n• **⏰ Tasks & Chats (☰):** Open the left sidebar for reminders and ready-made demo chats.\n• **⚙️ Settings (bottom of the left sidebar ☰):** Manage your own Gemini API key (BYOK), voice, language, or import custom **Companion .zip packages**!`;
    const tour = isEn ? tourEn : tourDe;

    if (companionId === 'the_boss') {
      return {
        text: (isEn ? 'Hey! This is The Boss from Station North. What are we tackling today?' : 'Mahlzeit! Hier ist The Boss von Station North. Was gibt es heute zu regeln?') + tour,
        spoken: isEn ? 'Hey! This is The Boss from Station North. What are we tackling today?' : 'Mahlzeit! Hier ist The Boss von Station North. Was gibt es heute zu regeln?',
        sceneKey: 'persona_sn_boss'
      };
    }
    if (companionId === 'the_queen') {
      return {
        text: (isEn ? 'Peace! This is Faith, The Queen of Station North – live from the Manjaro Lounge. How can I help you today?' : 'Peace! Hier ist Faith, The Queen von Station North. Am Mic für Musik, Kultur und echte Stories. Wie kann ich dir heute helfen?') + tour,
        spoken: isEn ? 'Peace! This is Faith, The Queen of Station North. How can I help you today?' : 'Peace! Hier ist Faith, The Queen von Station North. Wie kann ich dir heute helfen?',
        sceneKey: 'persona_sn_queen'
      };
    }
    return {
      text: (isEn ? 'Hi! I am Lyra, your Visual Companion. Welcome to Station North AI!' : 'Hallo! Ich bin deine Visual Companion Begleiterin **Lyra**. Schön, dass du da bist!') + tour,
      spoken: isEn ? 'Hi! I am Lyra, your Visual Companion. Welcome to Station North AI!' : 'Hallo! Ich bin deine Visual Companion Begleiterin Lyra. Schön, dass du da bist!',
      sceneKey: 'persona_casual'
    };
  }

  getCompanionMeta(companionId) {
    if (companionId === 'the_boss') {
      return { id: 'the_boss', name: 'The Boss', icon: '🕶️', badgeClass: 'comp-boss' };
    }
    if (companionId === 'the_queen') {
      return { id: 'the_queen', name: 'The Queen', icon: '👑', badgeClass: 'comp-queen' };
    }
    return { id: 'lyra', name: 'Lyra', icon: '👱‍♀️', badgeClass: 'comp-lyra' };
  }

  initDefaultSessions() {
    this.sessions = [];
    const greeting = this.getCompanionGreeting();
    // 1. Initialer Standard-Chat für den aktiven Begleiter ganz oben als aktiver Chat
    const initialSession = {
      id: 'session_' + Date.now(),
      title: this.currentLanguage === 'en' ? '✨ New Chat' : '✨ Neuer Chat',
      sceneKey: greeting.sceneKey,
      companionId: this.currentCompanionId,
      isDemo: false,
      createdAt: new Date().toISOString(),
      messages: [
        {
          role: 'model',
          text: greeting.text,
          spoken: greeting.spoken,
          sceneKey: greeting.sceneKey,
          companionId: this.currentCompanionId,
          time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    this.sessions.push(initialSession);

    // 2. Demo-Szenarien
    const keys = Object.keys(this.scenarioChats);
    keys.forEach(k => {
      const sc = (this.i18nData && this.i18nData.scenarios && this.i18nData.scenarios[k]) || this.scenarioChats[k];
      const scene = this.scenes[k] || {};
      const icon = scene.icon || '💬';
      this.sessions.push({
        id: 'session_' + k,
        sceneKey: k,
        companionId: 'lyra',
        isDemo: true,
        title: `${icon} ${sc.title}`,
        createdAt: new Date().toISOString(),
        messages: [
          {
            role: 'user',
            text: sc.question,
            sceneKey: k,
            companionId: 'lyra',
            time: '10:00'
          },
          {
            role: 'model',
            text: sc.reply,
            spoken: sc.spoken,
            sceneKey: k,
            companionId: 'lyra',
            time: '10:01'
          }
        ]
      });
    });

    this.currentSessionId = initialSession.id;
    this.saveSessions();
  }

  saveSessions() {
    try {
      localStorage.setItem(window.snKey ? window.snKey('lyra_chat_sessions') : 'lyra_chat_sessions', JSON.stringify(this.sessions));
    } catch (e) {}
  }

  createNewSession(title = 'Neuer Chat') {
    const greeting = this.getCompanionGreeting();
    const newSession = {
      id: 'session_' + Date.now(),
      title: title,
      sceneKey: greeting.sceneKey,
      companionId: this.currentCompanionId,
      isDemo: false,
      createdAt: new Date().toISOString(),
      messages: [
        {
          role: 'model',
          text: greeting.text,
          spoken: greeting.spoken,
          sceneKey: greeting.sceneKey,
          companionId: this.currentCompanionId,
          time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    this.sessions.unshift(newSession);
    this.currentSessionId = newSession.id;
    this.saveSessions();
    this.renderSessionList();
    this.renderCurrentChat();
    this.switchScene(greeting.sceneKey, null);
  }

  openScenarioChat(sceneKey) {
    if (!this.scenes[sceneKey]) return;
    const scenario = this.scenarioChats[sceneKey] || {
      title: this.scenes[sceneKey].title,
      question: this.scenes[sceneKey].title,
      reply: this.scenes[sceneKey].spoken,
      spoken: this.scenes[sceneKey].spoken
    };

    let session = this.sessions.find(s => s.sceneKey === sceneKey);
    if (!session) {
      session = {
        id: 'session_' + sceneKey,
        sceneKey: sceneKey,
        title: `${this.scenes[sceneKey].icon || '💬'} ${scenario.title}`,
        createdAt: new Date().toISOString(),
        messages: [
          {
            role: 'user',
            text: scenario.question,
            companionId: 'lyra',
            time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
          },
          {
            role: 'model',
            text: scenario.reply,
            companionId: 'lyra',
            time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
          }
        ]
      };
      this.sessions.unshift(session);
      this.saveSessions();
    }

    this.currentSessionId = session.id;
    this.renderSessionList();
    this.renderCurrentChat();
    this.switchScene(sceneKey, null);

    // Kompletten Text vorlesen (Codeboxen werden automatisch übersprungen)
    if (scenario.reply) {
      this.speak(scenario.reply);
    } else if (scenario.spoken) {
      this.speak(scenario.spoken);
    }

    // Close sidebar drawer if open
    const sidebarPane = document.getElementById('sidebarPane');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
    if (sidebarPane && sidebarPane.classList.contains('open')) {
      sidebarPane.classList.remove('open');
      if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
      if (toggleSidebarBtn) {
        toggleSidebarBtn.textContent = '☰';
        toggleSidebarBtn.classList.remove('active');
      }
    }
  }

  isDemoSession(s) {
    return Boolean(s && (s.isDemo === true || (s.isDemo !== false && String(s.id || '').startsWith('session_persona_'))));
  }

  updateSessionTitleAndScene(session, promptText, sceneKey) {
    if (!session) return;
    const isDefaultTitle = /^(?:✨\s*)?(?:Neuer Chat|New Chat)(?:\s|$)/i.test(String(session.title || '').trim());
    if (isDefaultTitle && promptText) {
      const sceneData = (sceneKey && sceneKey !== 'persona_casual') ? (this.scenes[sceneKey] || {}) : {};
      const icon = sceneData.icon || '💬';
      const cleanPrompt = String(promptText).replace(/[*_#`]/g, '').trim();
      const shortTitle = cleanPrompt.length > 25 ? cleanPrompt.slice(0, 23).trim() + '...' : cleanPrompt;
      if (shortTitle) session.title = `${icon} ${shortTitle}`;
    }
    if (sceneKey) session.sceneKey = sceneKey;
    this.saveSessions();
    this.renderSessionList();
    const chatTitleEl = document.getElementById('currentChatTitle');
    if (chatTitleEl) chatTitleEl.textContent = session.title;
  }

  renderSessionList() {
    const listEl = document.getElementById('sessionList');
    if (!listEl) return;
    listEl.innerHTML = '';

    const visibleSessions = this.sessions.filter(s => {
      if (!this.showDemoChats) {
        return !this.isDemoSession(s);
      }
      return true;
    });

    if (visibleSessions.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'session-empty-hint';
      emptyDiv.style.cssText = 'padding: 14px 10px; font-size: 11.5px; color: var(--text-dim); text-align: center; line-height: 1.45;';
      emptyDiv.innerHTML = 'Keine eigenen Unterhaltungen.<br><span style="color:var(--nord8);">Klicke auf ＋ Neuer Chat</span>';
      listEl.appendChild(emptyDiv);
      return;
    }

    visibleSessions.forEach((s) => {
      const item = document.createElement('div');
      item.className = `session-item ${s.id === this.currentSessionId ? 'active' : ''}`;
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.innerHTML = `
        <span class="session-title-text" title="${this.escapeHtml(s.title)}">${this.escapeHtml(s.title)}</span>
        <button class="session-delete-btn" title="Chat löschen" aria-label="Chat löschen">✕</button>
      `;

      // Chat löschen
      const deleteBtn = item.querySelector('.session-delete-btn');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.deleteSession(s.id);
        });
      }

      item.addEventListener('click', () => {
        this.currentSessionId = s.id;
        this.renderSessionList();
        this.renderCurrentChat();
        if (s.sceneKey && this.scenes[s.sceneKey]) {
          this.switchScene(s.sceneKey, null);
        }
        // Kompletten letzten Antworttext vorlesen (ohne Codeboxen)!
        const lastModelMsg = [...s.messages].reverse().find(m => m.role === 'model');
        if (lastModelMsg && (lastModelMsg.spoken || lastModelMsg.text)) {
          this.speak(lastModelMsg.spoken || lastModelMsg.text);
        }
        // Mobile / Fullscreen Drawer schließen
        const sidebarPane = document.getElementById('sidebarPane');
        const sidebarBackdrop = document.getElementById('sidebarBackdrop');
        const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
        if (sidebarPane && sidebarPane.classList.contains('open')) {
          sidebarPane.classList.remove('open');
          if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
          if (toggleSidebarBtn) {
            toggleSidebarBtn.textContent = '☰';
            toggleSidebarBtn.classList.remove('active');
          }
        }
      });
      listEl.appendChild(item);
    });
  }

  deleteSession(sessionId) {
    const targetSession = this.sessions.find(s => s.id === sessionId);
    const title = targetSession ? targetSession.title : 'diesen Chat';
    if (!confirm(`Möchtest du die Unterhaltung "${title}" wirklich löschen?`)) {
      return;
    }

    this.sessions = this.sessions.filter(s => s.id !== sessionId);
    this.saveSessions();
    this.logEvent('user', 'delete_session', { sessionId, title });

    if (this.currentSessionId === sessionId) {
      const visibleSessions = this.sessions.filter(s => this.showDemoChats ? true : !this.isDemoSession(s));
      if (visibleSessions.length > 0) {
        this.currentSessionId = visibleSessions[0].id;
        const newActive = this.sessions.find(s => s.id === this.currentSessionId);
        if (newActive && newActive.sceneKey && this.scenes[newActive.sceneKey]) {
          this.switchScene(newActive.sceneKey, null);
        }
      } else {
        this.createNewSession('Neuer Chat');
        return;
      }
    }

    this.renderSessionList();
    this.renderCurrentChat();
  }

  detectSceneFromText(text) {
    if (!text) return 'persona_casual';
    // Begrüßungen und Willkommenstexte bleiben IMMER persona_casual (Pullover)
    if (text.includes('Visual Companion') || text.includes('Wie kann ich dir heute helfen?') || text.includes('Hallo!') || text.includes('Guten Tag') || text.includes('Guten Morgen')) {
      return 'persona_casual';
    }
    const t = text.toLowerCase();
    // Nur bei eindeutigen, spezifischen Fachfragen Spezial-Personas aktivieren:
    if (t.includes('zündkerze') || t.includes('motoröl') || t.includes('audi a6') || t.includes('ölwechsel') || t.includes('bremsscheibe') || t.includes('zündspule') || t.includes('p0300')) return 'persona_mechanic';
    if (t.includes('pfannkuchen') || t.includes('kuchen backen') || t.includes('backrezept') || t.includes('kochtipp')) return 'persona_chef';
    if (t.includes('stethoskop') || t.includes('krankheit') || t.includes('blutdruck') || t.includes('symptom')) return 'persona_doctor';
    if (t.includes('steuererklärung') || t.includes('finanzamt') || t.includes('werbungskosten')) return 'persona_tax';
    if (t.includes('rechtsanwalt') || t.includes('kündigungsfrist') || t.includes('paragraf')) return 'persona_lawyer';
    if (t.includes('formel 1') || t.includes('motorsport') || t.includes('rennstrecke')) return 'persona_racing';
    return 'persona_casual';
  }

  renderCurrentChat() {
    const current = this.sessions.find(s => s.id === this.currentSessionId);
    if (!current) return;

    const titleEl = document.getElementById('currentChatTitle');
    if (titleEl) titleEl.textContent = current.title;

    const chatFeed = document.getElementById('chatFeed');
    if (!chatFeed) return;
    chatFeed.innerHTML = '';

    for (let i = 0; i < current.messages.length; i++) {
      const msg = current.messages[i];
      let sceneKey = msg.sceneKey;
      let replyToSpeak = msg.spoken || msg.text;

      if (msg.role === 'user') {
        const nextModel = current.messages.slice(i + 1).find(m => m.role === 'model');
        if (nextModel) {
          sceneKey = msg.sceneKey || nextModel.sceneKey;
          replyToSpeak = nextModel.spoken || nextModel.text;
        } else {
          sceneKey = msg.sceneKey || current.sceneKey || 'persona_casual';
        }
      }

      if (!sceneKey) {
        sceneKey = (msg.role === 'model' && i === 0) ? 'persona_casual' : (this.detectSceneFromText(msg.text) || current.sceneKey || 'persona_casual');
      }

      this.appendMessageToDOM(msg.role, msg.text, msg.time, sceneKey, replyToSpeak, msg.companionId, msg.navigateAction ? { navigateAction: msg.navigateAction } : null);
    }

    chatFeed.scrollTop = chatFeed.scrollHeight;
  }

  getPersonaBadgeLabel(sceneData) {
    if (!sceneData) return '';
    const badgeText = (sceneData.badge || sceneData.title || sceneData.name || '').trim();
    const icon = (sceneData.icon || '').trim();
    if (!icon) return badgeText || '✨ Persona';
    // If the badge string already starts with the icon, do not duplicate it!
    if (badgeText.startsWith(icon)) {
      return badgeText;
    }
    return `${icon} ${badgeText}`;
  }

  appendMessageToDOM(role, text, timeStr, sceneKey, spokenText, companionId = this.currentCompanionId, extra = null) {
    const chatFeed = document.getElementById('chatFeed');
    if (!chatFeed) return;

    const compMeta = this.getCompanionMeta(companionId || this.currentCompanionId);
    const compPkg = (this.packages && this.packages[compMeta.id]) ? this.packages[compMeta.id] : this.companionPackage;
    const scenesPool = (compPkg && compPkg.scenes) ? compPkg.scenes : this.scenes;

    const isSpecialist = sceneKey && sceneKey !== 'persona_casual';
    const sceneData = isSpecialist ? (scenesPool[sceneKey] || this.scenes[sceneKey]) : null;

    if (role === 'user') {
      const msg = document.createElement('div');
      msg.className = 'chat-message user-message clickable-replay';
      if (sceneKey) msg.dataset.sceneKey = sceneKey;
      msg.dataset.companionId = compMeta.id;
      const userAuthor = this.t('author_user', 'ui') || 'Du';
      const personaPill = sceneData ? `<span class="user-msg-persona-tag" title="Zu dieser Persona (${sceneData.title}) wechseln">${this.getPersonaBadgeLabel(sceneData)}</span>` : '';
      msg.innerHTML = `
        <div class="msg-author">${userAuthor} ${personaPill}</div>
        <div class="msg-text">${this.escapeHtml(text)}</div>
      `;

      // Klick auf die Frage: Zur passenden Persona wechseln & Antwort vorlesen
      msg.addEventListener('click', () => {
        const sel = window.getSelection();
        if (sel && sel.toString().length > 0) return;
        const targetComp = msg.dataset.companionId;
        if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
          this.setCompanion(targetComp);
        }
        const targetScene = msg.dataset.sceneKey || sceneKey || 'persona_casual';
        if (targetScene && this.scenes[targetScene]) {
          this.switchScene(targetScene, null);
          const cur = this.sessions.find(s => s.id === this.currentSessionId);
          if (cur) cur.sceneKey = targetScene;
        }
        if (spokenText) {
          this.speak(spokenText);
        }
      });

      chatFeed.appendChild(msg);
      chatFeed.scrollTop = chatFeed.scrollHeight;
      return msg;
    } else {
      const msg = document.createElement('div');
      msg.className = 'chat-message ai-message clickable-replay';
      if (sceneKey) msg.dataset.sceneKey = sceneKey;
      msg.dataset.companionId = compMeta.id;
      const aiTag = this.t('tag_ai', 'ui') || 'KI-Antwort';
      const speakAgainTitle = this.t('speak_again', 'ui') || 'Nochmal vorlesen';
      const personaBadgeHtml = sceneData ? `<span class="msg-persona-badge" title="Zu dieser Persona (${sceneData.title}) wechseln">${this.getPersonaBadgeLabel(sceneData)}</span>` : '';
      const compBadgeHtml = `<span class="msg-companion-tag ${compMeta.badgeClass}" title="Zu ${compMeta.name} wechseln & vorlesen">${compMeta.icon} ${compMeta.name}</span>`;

      msg.innerHTML = `
        <div class="msg-header">
          <div class="msg-author-group">
            ${compBadgeHtml}
            ${personaBadgeHtml}
            <span class="msg-tag">${aiTag}</span>
          </div>
          <div class="msg-actions">
            <button class="msg-action-btn speak-again-btn" title="${speakAgainTitle}">🔊</button>
          </div>
        </div>
        <div class="msg-body">${this.formatMarkdown(text)}</div>
      `;

      if (extra && extra.navigateAction && extra.navigateAction.osmEmbedUrl) {
        const nav = extra.navigateAction;
        const bodyEl = msg.querySelector('.msg-body');
        if (bodyEl) {
          const routeMeta = (nav.distanceKm !== null && nav.durationMin !== null)
            ? `<span class="nav-map-meta">🚗 ${this.escapeHtml(String(nav.distanceKm))} km · ca. ${this.escapeHtml(String(nav.durationMin))} Min.</span>`
            : '';
          const card = document.createElement('div');
          card.className = 'nav-map-card';
          card.innerHTML = `
            <div class="nav-map-header">
              <span class="nav-map-title">📍 ${this.escapeHtml(nav.label || nav.query || 'Ziel')}</span>
              ${routeMeta}
            </div>
            <iframe class="nav-map-frame" src="${this.escapeHtml(nav.osmEmbedUrl)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="OpenStreetMap Zielkarte"></iframe>
            <div class="nav-map-actions">
              <a class="nav-map-btn primary" href="${this.escapeHtml(nav.googleMapsUrl)}" target="_blank" rel="noopener">🧭 An Google Maps (Copilot) übergeben</a>
              <a class="nav-map-btn secondary" href="${this.escapeHtml(nav.osmLinkUrl || nav.osmEmbedUrl)}" target="_blank" rel="noopener">🗺️ OpenStreetMap</a>
            </div>
          `;
          bodyEl.appendChild(card);
        }
      }

      // 1. Klick auf den Begleiter-Badge: Sofort zu diesem Begleiter wechseln
      const compBadgeEl = msg.querySelector('.msg-companion-tag');
      if (compBadgeEl) {
        compBadgeEl.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetComp = msg.dataset.companionId || compMeta.id;
          if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
            this.setCompanion(targetComp);
          }
          const targetScene = msg.dataset.sceneKey || sceneKey;
          if (targetScene && this.scenes[targetScene]) {
            this.switchScene(targetScene, null);
          }
        });
      }

      // 2. Klick auf den Persona-Badge: Outfit und Szene sofort anziehen
      const badgeEl = msg.querySelector('.msg-persona-badge');
      if (badgeEl) {
        badgeEl.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetComp = msg.dataset.companionId || compMeta.id;
          if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
            this.setCompanion(targetComp);
          }
          const targetScene = msg.dataset.sceneKey || sceneKey;
          if (targetScene && this.scenes[targetScene]) {
            this.switchScene(targetScene, null);
            const cur = this.sessions.find(s => s.id === this.currentSessionId);
            if (cur) cur.sceneKey = targetScene;
          }
        });
      }

      // 3. Replay-Aktion: Zu Begleiter & Persona wechseln UND laut vorlesen!
      const replayAction = () => {
        const targetComp = msg.dataset.companionId || compMeta.id;
        if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
          this.setCompanion(targetComp);
        }
        const targetScene = msg.dataset.sceneKey || sceneKey;
        if (targetScene && this.scenes[targetScene]) {
          this.switchScene(targetScene, null);
          const cur = this.sessions.find(s => s.id === this.currentSessionId);
          if (cur) cur.sceneKey = targetScene;
        }
        this.showSignalWaveOverlay('synthesize', spokenText || text);
        this.speak(spokenText || text);
      };

      msg.querySelector('.speak-again-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        replayAction();
      });

      // 4. Klick auf Antwortkarte: Replay auslösen
      msg.addEventListener('click', (e) => {
        const sel = window.getSelection();
        if (sel && sel.toString().length > 0) return;
        if (e.target.tagName === 'A' || e.target.tagName === 'BUTTON' || e.target.closest('button') || e.target.closest('.msg-companion-tag') || e.target.closest('.msg-persona-badge') || e.target.closest('.nav-map-card')) return;
        replayAction();
      });

      chatFeed.appendChild(msg);
      chatFeed.scrollTop = chatFeed.scrollHeight;
      return msg;
    }
  }

  formatMarkdown(str) {
    if (!str) return '';
    let html = this.escapeHtml(str);
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"')]+)/g, (match, mdLabel, mdUrl, bareUrl) => {
      if (mdLabel && mdUrl) {
        return `<a class="chat-link" href="${mdUrl}" target="_blank" rel="noopener">🔗 ${mdLabel}</a>`;
      }
      const cleanUrl = bareUrl.replace(/[.,;:!?]+$/, '');
      const trail = bareUrl.slice(cleanUrl.length);
      return `<a class="chat-link" href="${cleanUrl}" target="_blank" rel="noopener">🔗 ${cleanUrl}</a>${trail}`;
    });
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/^\s*•\s+(.*$)/gim, '<li>$1</li>');
    html = html.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    html = html.replace(/\n\n/g, '<p></p>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // =========================================================================
  // SETUP DOM, HEADER, FOOTER & WORKSPACE EVENTS
  // =========================================================================
  setupUI() {
    const appWorkspace = document.getElementById('appWorkspace') || document.querySelector('.app-workspace');
    const sidebarPane = document.getElementById('sidebarPane');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    const closeSidebarBtn = document.getElementById('closeSidebarBtn');

    // 1. FOOTER: Hamburger-Menü (Immer unten links!)
    const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
    const updateMenuButtonIcon = (isOpen) => {
      if (toggleSidebarBtn) {
        toggleSidebarBtn.textContent = isOpen ? '✕' : '☰';
        toggleSidebarBtn.classList.toggle('active', isOpen);
      }
    };

    if (toggleSidebarBtn) {
      toggleSidebarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isFullscreen = appWorkspace && appWorkspace.classList.contains('lyra-fullscreen');
        const isMobile = window.innerWidth <= 850;
        if (isMobile || isFullscreen) {
          if (sidebarPane) {
            const isOpen = sidebarPane.classList.toggle('open');
            if (sidebarBackdrop) sidebarBackdrop.classList.toggle('active', isOpen);
            updateMenuButtonIcon(isOpen);
          }
        } else {
          if (appWorkspace) {
            const isClosed = appWorkspace.classList.toggle('sidebar-closed');
            toggleSidebarBtn.classList.toggle('active', isClosed);
          }
        }
      });
    }

    const closeSidebarDrawer = () => {
      if (sidebarPane) sidebarPane.classList.remove('open');
      if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
      updateMenuButtonIcon(false);
    };

    if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeSidebarDrawer);
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeSidebarDrawer);

    // 2. HEADER: Play / Pause / Repeat Sprachsteuerung & Fullscreen Toggle
    const speechControlBtn = document.getElementById('speechControlBtn') || document.getElementById('replayBtn');
    if (speechControlBtn) {
      speechControlBtn.addEventListener('click', () => {
        this.togglePlayPauseSpeech();
      });
    }

    // Click on Lyra's canvas directly to toggle speech / replay
    if (this.canvas) {
      this.canvas.addEventListener('click', () => {
        this.togglePlayPauseSpeech();
      });
    }

    const appFullscreenBtn = document.getElementById('appFullscreenBtn');
    const chatFullscreenBtn = document.getElementById('chatFullscreenBtn');

    if (chatFullscreenBtn) {
      chatFullscreenBtn.addEventListener('click', () => {
        if (appWorkspace) {
          const isChatFs = appWorkspace.classList.toggle('chat-fullscreen');
          chatFullscreenBtn.classList.toggle('active', isChatFs);
          if (isChatFs) {
            appWorkspace.classList.remove('lyra-fullscreen');
            if (appFullscreenBtn) appFullscreenBtn.classList.remove('active');
          }
        }
      });
    }

    if (appFullscreenBtn) {
      appFullscreenBtn.addEventListener('click', () => {
        if (appWorkspace) {
          if (appWorkspace.classList.contains('chat-fullscreen')) {
            appWorkspace.classList.remove('chat-fullscreen');
            if (chatFullscreenBtn) chatFullscreenBtn.classList.remove('active');
          }
          const isFull = appWorkspace.classList.toggle('lyra-fullscreen');
          appFullscreenBtn.classList.toggle('active', isFull);
          if (isFull) {
            if (document.documentElement.requestFullscreen) {
              document.documentElement.requestFullscreen().catch(() => {});
            }
          } else {
            if (document.fullscreenElement) {
              document.exitFullscreen().catch(() => {});
            }
          }
        }
      });
    }

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && appWorkspace) {
        appWorkspace.classList.remove('lyra-fullscreen');
        if (appFullscreenBtn) appFullscreenBtn.classList.remove('active');
      }
    });

    // Multi-Companion Switcher Cards in Settings Modal & Brand Toggle
    document.querySelectorAll('.companion-btn, .companion-choice-card').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const compId = el.getAttribute('data-companion');
        if (compId) {
          this.setCompanion(compId);
        }
      });
    });

    const brandToggle = document.getElementById('brandPackageToggle');
    if (brandToggle) {
      brandToggle.addEventListener('click', () => {
        const settingsModal = document.getElementById('settingsModal');
        if (settingsModal) {
          settingsModal.classList.add('open');
        }
      });
    }

    this.updateCompanionUI();

    // 3. COMPANION-AUFGABEN MODAL & CONTROLS
    const newTaskBtn = document.getElementById('newTaskBtn');
    const headerTaskBadge = document.getElementById('headerTaskBadge');
    const taskModal = document.getElementById('taskModal');
    const closeTaskModalBtn = document.getElementById('closeTaskModalBtn');
    const saveTaskBtn = document.getElementById('saveTaskBtn');
    const taskTitleInput = document.getElementById('taskTitleInput');
    const taskCustomMinutes = document.getElementById('taskCustomMinutes');
    const taskContextSelect = document.getElementById('taskContextSelect');
    const presetBtns = document.querySelectorAll('.task-preset-row .preset-btn');

    const openTaskModal = () => {
      if (taskTitleInput) taskTitleInput.value = '';
      if (taskCustomMinutes) taskCustomMinutes.value = 10;
      presetBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-min') === '10'));
      if (taskModal) taskModal.classList.add('open');
      if (taskTitleInput) setTimeout(() => taskTitleInput.focus(), 100);
    };

    if (newTaskBtn) newTaskBtn.addEventListener('click', openTaskModal);
    if (headerTaskBadge) headerTaskBadge.addEventListener('click', openTaskModal);

    if (closeTaskModalBtn && taskModal) {
      closeTaskModalBtn.addEventListener('click', () => taskModal.classList.remove('open'));
    }

    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const min = btn.getAttribute('data-min');
        if (taskCustomMinutes) taskCustomMinutes.value = min;
      });
    });

    if (saveTaskBtn) {
      saveTaskBtn.addEventListener('click', () => {
        const title = (taskTitleInput ? taskTitleInput.value : '').trim();
        if (!title) {
          alert('Bitte gib an, woran Lyra dich erinnern soll (z.B. Ofen ausstellen).');
          return;
        }
        const minutes = parseInt(taskCustomMinutes ? taskCustomMinutes.value : '10', 10) || 10;
        const sceneKey = taskContextSelect ? taskContextSelect.value : 'persona_casual';

        this.createTask(title, minutes, sceneKey);
        if (taskModal) taskModal.classList.remove('open');

        // Bestätigung im Chat und per Audio
        const compPkg = (this.packages && this.packages[this.currentCompanionId]) ? this.packages[this.currentCompanionId] : this.companionPackage;
        const compName = (compPkg && compPkg.name) ? compPkg.name : 'Dein Begleiter';
        const confirmSpoken = `Alles klar! Ich stelle den Timer auf ${minutes} Minuten für ${title}. Ich gebe dir rechtzeitig Bescheid!`;
        this.appendMessageToDOM('model', `⏱️ **Aufgabe gestartet:** "${this.escapeHtml(title)}" (${minutes} Min.)\n${compName} gibt dir Bescheid, sobald die Zeit um ist!`, null, null, null, this.currentCompanionId);
        this.speak(confirmSpoken);
      });
    }

    // 3.1 TASK ALERT BANNER ACTIONS (Erledigt & Zurück zum vorherigen Chat)
    const taskAlertDoneBtn = document.getElementById('taskAlertDoneBtn');
    if (taskAlertDoneBtn) {
      taskAlertDoneBtn.addEventListener('click', () => {
        const task = this.activeAlertTask;
        if (task) {
          task.completed = true;
          this.saveTasks();
          this.renderTaskList();
        }
        this.dismissTaskAlertBanner();

        // Zurück zum vorherigen Chat und Outfit springen!
        if (this.preAlertSessionId) {
          this.currentSessionId = this.preAlertSessionId;
          this.renderSessionList();
          this.renderCurrentChat();
        }
        if (this.preAlertSceneKey && this.scenes[this.preAlertSceneKey]) {
          this.switchScene(this.preAlertSceneKey, null);
        }

        const taskTitle = task ? task.title : 'Aufgabe';
        const doneNote = `✅ **Aufgabe erledigt:** "${taskTitle}". Wir sind zurück im Chat!`;
        this.appendMessageToDOM('model', doneNote, null, null, null, this.currentCompanionId);

        const cur = this.sessions.find(s => s.id === this.currentSessionId);
        if (cur) {
          cur.messages.push({
            role: 'model',
            text: doneNote,
            companionId: this.currentCompanionId,
            time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
          });
          this.saveSessions();
        }

        this.speak('Super, Aufgabe erledigt! Zurück zu unserem vorherigen Gespräch.');
        this.preAlertSessionId = null;
        this.preAlertSceneKey = null;
        this.activeAlertTask = null;
      });
    }

    const taskAlertSnoozeBtn = document.getElementById('taskAlertSnoozeBtn');
    if (taskAlertSnoozeBtn) {
      taskAlertSnoozeBtn.addEventListener('click', () => {
        const task = this.activeAlertTask;
        if (task) {
          task.targetTime = Date.now() + 5 * 60 * 1000;
          task.completed = false;
          task.notified = false;
          this.saveTasks();
          this.renderTaskList();
        }
        this.dismissTaskAlertBanner();

        // Zurück zum vorherigen Chat und Outfit
        if (this.preAlertSessionId) {
          this.currentSessionId = this.preAlertSessionId;
          this.renderSessionList();
          this.renderCurrentChat();
        }
        if (this.preAlertSceneKey && this.scenes[this.preAlertSceneKey]) {
          this.switchScene(this.preAlertSceneKey, null);
        }

        this.speak('Alles klar! Ich erinnere dich in fünf Minuten noch einmal.');
        this.preAlertSessionId = null;
        this.preAlertSceneKey = null;
        this.activeAlertTask = null;
      });
    }

    // 4. CHAT ACTIONS
    const newChatBtn = document.getElementById('newChatBtn');
    if (newChatBtn) {
      newChatBtn.addEventListener('click', () => {
        this.createNewSession();
      });
    }

    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    if (clearHistoryBtn) {
      clearHistoryBtn.addEventListener('click', () => {
        if (confirm('Möchtest du alle bisherigen Unterhaltungen wirklich löschen und von vorne beginnen?')) {
          this.sessions = [];
          localStorage.removeItem(window.snKey ? window.snKey('lyra_chat_sessions') : 'lyra_chat_sessions');
          this.createNewSession('Neuer Chat');
          this.switchScene('persona_casual', null);
        }
      });
    }

    // 5. SEND BUTTON & INPUT
    const sendBtn = document.getElementById('sendBtn');
    const userInput = document.getElementById('userInput');

    if (sendBtn && userInput) {
      sendBtn.addEventListener('click', () => this.handleUserSend());
      userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.handleUserSend();
        }
      });
    }

    // 6. SPRACHEINGABE (Reinschnacken)
    const micBtn = document.getElementById('micBtn');
    if (userInput) {
      this.setupSpeechRecognition([micBtn], userInput, () => this.handleUserSend());
    }

    // 7. MUTE BUTTON
    const voiceMuteBtn = document.getElementById('voiceMuteBtn');
    if (voiceMuteBtn) {
      voiceMuteBtn.addEventListener('click', () => {
        this.isMuted = !this.isMuted;
        voiceMuteBtn.textContent = this.isMuted ? '🔇' : '🔊';
        voiceMuteBtn.classList.toggle('muted', this.isMuted);
        voiceMuteBtn.title = this.isMuted ? 'Ton aktivieren' : 'Ton stummschalten';
        if (this.isMuted) this.stopSpeech();
      });
    }



    // 9. SETTINGS MODAL
    const openSettingsBtn = document.getElementById('openSettingsBtn');
    const headerSettingsBtn = document.getElementById('headerSettingsBtn');
    const closeSettingsModalBtn = document.getElementById('closeSettingsModalBtn');
    const settingsModal = document.getElementById('settingsModal');
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const modelSelect = document.getElementById('modelSelect');
    const languageSelect = document.getElementById('languageSelect');
    const showDemoChatsToggle = document.getElementById('showDemoChatsToggle');
    const toggleApiKeyVisibilityBtn = document.getElementById('toggleApiKeyVisibilityBtn');
    const testApiKeyBtn = document.getElementById('testApiKeyBtn');
    const apiKeyTestResult = document.getElementById('apiKeyTestResult');

    if (toggleApiKeyVisibilityBtn && apiKeyInput) {
      toggleApiKeyVisibilityBtn.addEventListener('click', () => {
        const isPass = apiKeyInput.type === 'password';
        apiKeyInput.type = isPass ? 'text' : 'password';
        toggleApiKeyVisibilityBtn.textContent = isPass ? '🔒' : '👁️';
      });
    }

    const testApiKey = async (silent = false) => {
      const key = apiKeyInput ? apiKeyInput.value.trim() : '';
      const chosenModel = modelSelect ? modelSelect.value : (this.model || 'gemini-3.5-flash-lite');

      if (!key) {
        if (!silent && apiKeyTestResult) {
          apiKeyTestResult.className = 'api-key-test-feedback testing';
          apiKeyTestResult.textContent = this.t('key_empty', 'ui') || 'Kein Key eingetragen – Lyra nutzt Offline-Modus.';
          apiKeyTestResult.style.display = 'block';
        }
        return false;
      }

      if (apiKeyTestResult) {
        apiKeyTestResult.className = 'api-key-test-feedback testing';
        apiKeyTestResult.textContent = this.t('testing_key', 'ui') || '⏳ Prüfe Verbindung zu Google Gemini...';
        apiKeyTestResult.style.display = 'block';
      }
      if (testApiKeyBtn) testApiKeyBtn.disabled = true;

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);
        const res = await fetch('/api/verify_key', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: key, model: chosenModel }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        const data = await res.json();
        if (data.valid) {
          this.apiKey = key;
          this.model = data.model || chosenModel;
          if (modelSelect && data.model) {
            modelSelect.value = data.model;
          }
                    localStorage.setItem(window.snKey ? window.snKey('gemini_model') : 'gemini_model', this.model);
          fetch('/api/save_config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: this.apiKey, model: this.model })
          }).catch(() => {});

          if (apiKeyTestResult) {
            apiKeyTestResult.className = 'api-key-test-feedback success';
            apiKeyTestResult.textContent = `✅ ${data.message || 'API-Key gültig! Google Gemini verbunden.'}`;
          }
          this.updateModelStatus(true);
          return true;
        } else {
          if (apiKeyTestResult) {
            apiKeyTestResult.className = 'api-key-test-feedback error';
            apiKeyTestResult.textContent = `❌ ${data.message || 'Verbindung fehlgeschlagen.'}`;
          }
          this.updateModelStatus(false);
          return false;
        }
      } catch (err) {
        if (apiKeyTestResult) {
          apiKeyTestResult.className = 'api-key-test-feedback error';
          const isAbort = err.name === 'AbortError';
          apiKeyTestResult.textContent = isAbort
            ? '❌ Zeitüberschreitung: Google antwortet derzeit zu langsam. Bitte "Gemini 3.5 Flash Lite" wählen.'
            : `❌ Netzwerkfehler: ${err.message}`;
        }
        this.updateModelStatus(false);
        return false;
      } finally {
        if (testApiKeyBtn) testApiKeyBtn.disabled = false;
      }
    };

    if (testApiKeyBtn) {
      testApiKeyBtn.addEventListener('click', () => testApiKey(false));
    }

    if (apiKeyInput) {
      apiKeyInput.addEventListener('input', () => {
        const val = apiKeyInput.value.trim();
        if (val) {
          this.apiKey = val;
                  }
      });
    }

    const openModal = () => {
      if (apiKeyInput) {
        apiKeyInput.value = '';
        apiKeyInput.placeholder = this.serverConfigured
          ? '•••••••• (auf Server gespeichert)'
          : 'Gemini API-Key eingeben...';
        apiKeyInput.type = 'password';
      }
      if (toggleApiKeyVisibilityBtn) toggleApiKeyVisibilityBtn.textContent = '👁️';
      if (apiKeyTestResult) {
        apiKeyTestResult.style.display = 'none';
        apiKeyTestResult.className = 'api-key-test-feedback';
      }
      if (modelSelect) modelSelect.value = this.model || 'gemini-3.5-flash-lite';
      if (languageSelect) languageSelect.value = this.currentLanguage;
      if (showDemoChatsToggle) showDemoChatsToggle.checked = this.showDemoChats;
      if (settingsModal) settingsModal.classList.add('open');
    };

    if (openSettingsBtn) openSettingsBtn.addEventListener('click', openModal);
    if (headerSettingsBtn) headerSettingsBtn.addEventListener('click', openModal);
    if (closeSettingsModalBtn && settingsModal) {
      closeSettingsModalBtn.addEventListener('click', () => settingsModal.classList.remove('open'));
    }

    if (saveSettingsBtn) {
      saveSettingsBtn.addEventListener('click', async () => {
        this.apiKey = apiKeyInput ? apiKeyInput.value.trim() : '';
        this.model = modelSelect ? modelSelect.value : (this.model || 'gemini-3.5-flash-lite');
                localStorage.setItem(window.snKey ? window.snKey('gemini_model') : 'gemini_model', this.model);
        fetch('/api/save_config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: this.apiKey, model: this.model })
        }).catch(() => {});

        if (languageSelect && languageSelect.value !== this.currentLanguage) {
          this.currentLanguage = languageSelect.value;
          localStorage.setItem(window.snKey ? window.snKey('lyra_language') : 'lyra_language', this.currentLanguage);
          await this.applyLanguage();
        }

        if (showDemoChatsToggle) {
          const newShow = showDemoChatsToggle.checked;
          if (newShow !== this.showDemoChats) {
            this.showDemoChats = newShow;
            localStorage.setItem(window.snKey ? window.snKey('lyra_show_demo_chats') : 'lyra_show_demo_chats', this.showDemoChats ? 'true' : 'false');
            this.renderSessionList();
            if (!this.showDemoChats) {
              const current = this.sessions.find(s => s.id === this.currentSessionId);
              if (current && this.isDemoSession(current)) {
                const userSession = this.sessions.find(s => !this.isDemoSession(s));
                if (userSession) {
                  this.currentSessionId = userSession.id;
                } else {
                  this.createNewSession('Neuer Chat');
                }
                this.renderCurrentChat();
              }
            }
          }
        }

        this.updateModelStatus();
        if (settingsModal) settingsModal.classList.remove('open');
      });
    }

    this.updateModelStatus();
  }

  setupMediaAndImport() {
    this.pendingMedia = null;
    const attachBtn = document.getElementById('attachMediaBtn');
    const fileInput = document.getElementById('mediaFileInput');
    const previewBar = document.getElementById('mediaPreviewBar');

    const renderMediaChip = () => {
      if (!previewBar) return;
      if (!this.pendingMedia) {
        previewBar.style.display = 'none';
        previewBar.innerHTML = '';
        return;
      }
      const icon = this.pendingMedia.mimeType.startsWith('audio/') ? '🎵' : '🖼️';
      previewBar.style.display = 'flex';
      previewBar.innerHTML = `<span>${icon} ${this.pendingMedia.filename}</span><button type="button" class="media-chip-remove" title="Entfernen">✕</button>`;
      previewBar.querySelector('.media-chip-remove')?.addEventListener('click', () => {
        this.pendingMedia = null;
        renderMediaChip();
      });
    };

    if (attachBtn && fileInput) {
      attachBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        fileInput.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const res = await fetch('/api/media/upload', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                filename: file.name,
                mimeType: file.type || 'application/octet-stream',
                dataBase64: reader.result
              })
            });
            const data = await res.json();
            if (res.ok && data.mediaId) {
              this.pendingMedia = data;
              renderMediaChip();
            } else {
              alert(data.error || 'Upload fehlgeschlagen');
            }
          } catch (err) {
            alert('Upload-Fehler: ' + err.message);
          }
        };
        reader.readAsDataURL(file);
      });
    }
    this._clearPendingMedia = () => {
      this.pendingMedia = null;
      renderMediaChip();
    };

    // ZIP-Import für neue Companions in den Einstellungen
    const zipInput = document.getElementById('companionZipInput');
    const importBtn = document.getElementById('importCompanionBtn');
    const importStatus = document.getElementById('importCompanionStatus');
    if (importBtn && zipInput) {
      importBtn.addEventListener('click', () => {
        const file = zipInput.files?.[0];
        if (!file) {
          if (importStatus) {
            importStatus.style.display = 'block';
            importStatus.className = 'api-key-test-feedback error';
            importStatus.textContent = 'Bitte zuerst eine .zip-Datei auswählen.';
          }
          return;
        }
        importBtn.disabled = true;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const res = await fetch('/api/companions/import', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ dataBase64: reader.result })
            });
            const out = await res.json();
            if (res.ok) {
              await this.loadCompanions();
              await this.loadAssets();
              if (importStatus) {
                importStatus.style.display = 'block';
                importStatus.className = 'api-key-test-feedback success';
                importStatus.textContent = `✅ Companion "${out.name || out.id}" importiert und bereit!`;
              }
              zipInput.value = '';
            } else {
              throw new Error(out.error || 'Import fehlgeschlagen');
            }
          } catch (err) {
            if (importStatus) {
              importStatus.style.display = 'block';
              importStatus.className = 'api-key-test-feedback error';
              importStatus.textContent = `❌ ${err.message}`;
            }
          } finally {
            importBtn.disabled = false;
          }
        };
        reader.readAsDataURL(file);
      });
    }
  }

  updateModelStatus(isValid = null) {
    const statusText = document.getElementById('apiKeyStatusText');
    if (!statusText) return;
    if (this.serverConfigured || this.apiKey) {
      if (isValid === false) {
        statusText.textContent = `API Key prüfen 🔴 (${this.model})`;
      } else {
        statusText.textContent = `Gemini aktiv 🟢 (${this.model})`;
      }
    } else {
      statusText.textContent = 'Gemini API Key hinterlegen';
    }
  }

  async handleStationNorthMediaCommand(text, currentSession, timeStr) {
    if (!window.snPlayer) return false;
    const t = text.toLowerCase();
    if (/(metube|me\s*tube)/i.test(t) && !/https?:\/\//i.test(t) && !/\?/i.test(t) && /(auf|öffne|zeig|start|an\b|zu\b|schließ|aus\b)/i.test(t) && window.snMetubeUI) {
      const closeMt = /(zu\b|schließ|aus\b|beend|weg)/i.test(t);
      if (closeMt) window.snMetubeUI.close();
      else window.snMetubeUI.open();
      const reply = closeMt ? 'Alles klar, ich habe das MeTube-Fenster geschlossen.' : 'Alles klar, das Station-North MeTube-Fenster ist offen!';
      const replyTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      if (currentSession) {
        currentSession.messages.push({ role: 'ai', text: reply, spoken: reply, sceneKey: this.currentSceneKey, companionId: this.currentCompanionId, time: replyTime });
        this.updateSessionTitleAndScene(currentSession, text, this.currentSceneKey || 'persona_casual');
      }
      this.appendMessageToDOM('ai', reply, replyTime, this.currentSceneKey, reply, this.currentCompanionId);
      this.speak(reply);
      return true;
    }
    const isOff = /(ausmachen|ausschalten|abstellen|abschalten|stoppen|beenden|turn\s*off|switch\s*off|stop\s+(the\s+)?(music|radio|tv|television|film|video)|\baus\b|\bstopp\b|\bstop\b)/i.test(t) && !/(anmachen|anschalten|einschalten|turn\s*on|\ban\b|\bein\b|\bstart)/i.test(t);
    const isOn = /(anmachen|anschalten|einschalten|anstellen|starten|hören|schauen|gucken|sehen|abspielen|turn\s*on|switch\s*on|play\s+(some\s+|the\s+)?(music|radio|tv|movie|film)|listen\s+to|\ban\b|\bein\b|\bstart|\bmach|\bschalt|\bspiel|\bmöchte|\bwill\b)/i.test(t);
    const isQuestionOrBrowse = /(\?|welche|was\s+gibts|was\s+gibt|was\s+liegt|was\s+habe|ordnerstruktur|vorschlag|empfehl|zeig\s+mir\s+alle)/i.test(t);
    const mentionsJellyfin = /(jellyfin|jelly\s*finn|jelly\s*film|videodatenbank|\bfilme?\b|\bmovie\b|\bclip\b|\bvideo\b)/i.test(t);
    const mentionsNavidrome = /(navidrome|subsonic|musikbibliothek)/i.test(t);
    const mentionsTv = /(fernseher|fernsehen|television|\btv\b|glucke|station north tv)/i.test(t);
    const mentionsRadio = /(musik|music|radio|manjaro|devran|mucke|sender)/i.test(t);

    if (!mentionsTv && !mentionsRadio && !mentionsJellyfin && !mentionsNavidrome) return false;
    if (isQuestionOrBrowse && !isOff) return false;
    if (!isOff && !isOn) return false;

    const isEn = this.currentLanguage === 'en';
    let reply = '';
    if (isOff) {
      if (mentionsTv || mentionsJellyfin) {
        window.snPlayer.stop();
        reply = isEn ? 'Got it, I turned off the video.' : 'Alles klar, ich habe das Video ausgeschaltet.';
      } else {
        window.snPlayer.stop('radio');
        reply = isEn ? 'Got it, the music is off.' : 'Alles klar, die Musik ist aus.';
      }
    } else if (mentionsJellyfin) {
      try {
        const trailingEmptyFolder = /\b(ordner|bereich|bibliothek)\s*$/i.test(t);
        if (trailingEmptyFolder) {
          const fRes = await fetch('/api/integrations/jellyfin/folders');
          const fData = await fRes.json();
          const names = (fData.folders || []).map(f => f.name).filter(Boolean);
          reply = names.length
            ? `Welchen Ordner auf Jellyfin soll ich starten? Ich sehe dort: **${names.join(', ')}**.`
            : 'Welchen Ordner auf Jellyfin meinst du?';
        } else {
          const libMatch = text.match(/(?:ordner|bereich|bibliothek|folder|library)\s+([a-z0-9äöüß _-]+?)(?:\s+(?:an|ab|auf|start|bitte)|$)/i);
          const libParam = libMatch ? `?library=${encodeURIComponent(libMatch[1].trim())}` : '';
          const res = await fetch(`/api/integrations/jellyfin/search${libParam}`);
          const data = await res.json();
          const item = data.items && data.items[0];
          if (!item) {
            reply = isEn ? 'No movies found in Jellyfin (or Jellyfin not configured yet in Settings).' : 'Ich habe keinen Film in deinem Jellyfin gefunden (oder Jellyfin ist noch nicht in den Einstellungen gespeichert).';
          } else {
            await window.snPlayer.playChannel({ id: `jf_${item.id}`, name: `🎬 ${item.name}`, type: 'video', url: item.streamUrl });
            reply = isEn ? `Starting "${item.name}" from your Jellyfin server!` : `Alles klar, ich starte „${item.name}“ direkt aus deinem Jellyfin!`;
          }
        }
      } catch (e) {
        reply = isEn ? 'Could not reach Jellyfin.' : 'Ich konnte deinen Jellyfin-Server gerade nicht erreichen.';
      }
    } else if (mentionsNavidrome) {
      try {
        const res = await fetch('/api/integrations/navidrome/search?q=');
        const data = await res.json();
        const song = data.songs && data.songs[0];
        if (!song) {
          reply = isEn ? 'No songs found in Navidrome (check Settings).' : 'Keine Songs in Navidrome gefunden (prüfe die Einstellungen).';
        } else {
          await window.snPlayer.playChannel({ id: `nav_${song.id}`, name: `🎵 ${song.artist ? song.artist + ' – ' : ''}${song.title}`, type: 'radio', url: song.streamUrl });
          reply = isEn ? `Playing "${song.title}" from Navidrome.` : `Ich spiele „${song.title}“ aus deinem Navidrome!`;
        }
      } catch (e) {
        reply = isEn ? 'Could not reach Navidrome.' : 'Ich konnte Navidrome nicht erreichen.';
      }
    } else if (mentionsTv) {
      const ch = await window.snPlayer.playType('tv', 'sn-tv');
      reply = isEn
        ? `Station North TV is now live in the popup (${ch?.name || 'Live'}).`
        : `Station North TV läuft jetzt im Pop-up (${ch?.name || 'Live'}).`;
    } else {
      const pref = t.includes('devran') ? 'devran' : 'manjaro-lounge';
      const ch = await window.snPlayer.playType('radio', pref);
      if (this.scenes && this.scenes['persona_dj']) {
        this.switchScene('persona_dj', false);
      }
      reply = isEn
        ? `Starting ${ch?.name || 'Station North Radio'}. Volume will duck automatically whenever we talk.`
        : `Alles klar, ich starte ${ch?.name || 'Station North Radio'}. Wenn du sprichst, regele ich die Musik automatisch leiser.`;
    }

    const replyTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    if (currentSession) {
      currentSession.messages.push({ role: 'ai', text: reply, spoken: reply, sceneKey: this.currentSceneKey, companionId: this.currentCompanionId, time: replyTime });
      this.updateSessionTitleAndScene(currentSession, text, this.currentSceneKey || 'persona_casual');
    }
    this.appendMessageToDOM('ai', reply, replyTime, this.currentSceneKey, reply, this.currentCompanionId);
    this.speak(reply);
    return true;
  }

  // =========================================================================
  // NAVIGATION (GPS-Standort + Google-Maps-Copilot-Übergabe)
  // =========================================================================
  getQuickGeolocation(timeoutMs = 2500) {
    if (this.lastCoords && (Date.now() - this.lastCoords.ts) < 120000) {
      return Promise.resolve({ lat: this.lastCoords.lat, lon: this.lastCoords.lon });
    }
    if (!navigator.geolocation) return Promise.resolve(null);
    return new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; resolve(null); }
      }, timeoutMs);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
          this.lastCoords = { ...coords, ts: Date.now() };
          resolve(coords);
        },
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 60000 }
      );
    });
  }

  handlePendingNavigationConfirmation(text, currentSession) {
    if (!this.pendingNavigation) return false;
    const t = String(text || '').trim().toLowerCase();
    if (/\b(nein|nicht|abbrechen|stop|stopp|egal|lass)\b/i.test(t)) {
      this.pendingNavigation = null;
      return false;
    }
    if (!/(^|\b)(ja|jup|klar|gerne|mach|weiterreichen|weiter|kollegen|google|starten|navigier|los|okay|ok)(\b|$)/i.test(t)) {
      return false;
    }
    const nav = this.pendingNavigation;
    this.pendingNavigation = null;
    try { window.open(nav.googleMapsUrl, '_blank', 'noopener'); } catch (e) {}
    const reply = `🧭 Alles klar! Ich übergebe dich an meinen Kollegen von Google Maps (**${nav.query || 'Ziel'}**) – gute Fahrt!`;
    const spoken = `Alles klar! Ich übergebe dich an meinen Kollegen von Google Maps. Gute Fahrt!`;
    const replyTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    if (currentSession) {
      currentSession.messages.push({ role: 'model', text: reply, spoken, sceneKey: this.currentSceneKey, companionId: this.currentCompanionId, time: replyTime, navigateAction: nav });
      this.updateSessionTitleAndScene(currentSession, text, this.currentSceneKey || 'persona_casual');
    }
    this.appendMessageToDOM('model', reply, replyTime, this.currentSceneKey, spoken, this.currentCompanionId, { navigateAction: nav });
    this.speak(spoken);
    return true;
  }

  // =========================================================================
  // BENUTZER-EINGABE & ANTWORT-VERARBEITUNG
  // =========================================================================
  async handleUserSend() {
    const input = document.getElementById('userInput');
    if (!input) return;
    let text = input.value.trim();
    const attachedMediaId = this.pendingMedia ? this.pendingMedia.mediaId : null;
    if (!text && !attachedMediaId) return;
    if (!text && attachedMediaId) {
      text = `Analysiere bitte diese angehängte Datei (${this.pendingMedia.filename}).`;
    }
    input.value = '';
    if (this._clearPendingMedia) this._clearPendingMedia();

    const timeStr = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const current = this.sessions.find(s => s.id === this.currentSessionId);
    let userMsgObj = null;
    if (current) {
      userMsgObj = {
        role: 'user',
        text: text,
        companionId: this.currentCompanionId,
        time: timeStr
      };
      current.messages.push(userMsgObj);
      if (current.messages.length === 2) {
        current.title = text.slice(0, 28) + (text.length > 28 ? '...' : '');
        const titleEl = document.getElementById('currentChatTitle');
        if (titleEl) titleEl.textContent = current.title;
        this.renderSessionList();
      }
      this.saveSessions();
    }

    const userDomEl = this.appendMessageToDOM('user', text, timeStr, null, null, this.currentCompanionId);
    this.logEvent('user', 'send_message', { text, sessionId: this.currentSessionId });

    // 0. STATION NORTH RADIO & TV STEUERUNG (Mach Musik/Fernseher an/aus)
    const mediaCmdHandled = await this.handleStationNorthMediaCommand(text, current, timeStr);
    if (mediaCmdHandled) return;

    // 0b. NAVIGATION COPILOT BESTÄTIGUNG ("Ja, weiterreichen an Google")
    if (this.handlePendingNavigationConfirmation(text, current)) return;

    // 0. SIGNAL & WAVE HUD OVERLAY AKTIVIEREN
    this.showSignalWaveOverlay('transmit');

    // Mini-Wave Placeholder im Chat anzeigen
    const chatFeed = document.getElementById('chatFeed');
    if (chatFeed && !document.getElementById('signalChatPlaceholder')) {
      const ph = document.createElement('div');
      ph.id = 'signalChatPlaceholder';
      ph.className = 'chat-message ai-message signal-chat-placeholder';
      const compMeta = this.getCompanionMeta(this.currentCompanionId);
      ph.innerHTML = `
        <div class="msg-header">
          <div class="msg-author-group">
            <span class="msg-companion-tag ${compMeta.badgeClass}">
              ${compMeta.icon} ${compMeta.name}
            </span>
            <span class="msg-tag">Signal</span>
          </div>
        </div>
        <div class="signal-chat-body">
          <div class="signal-chat-mini-wave">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          <span class="signal-chat-label">Signal wird empfangen...</span>
        </div>
      `;
      chatFeed.appendChild(ph);
      chatFeed.scrollTop = chatFeed.scrollHeight;
    }

    // 1. Prüfen auf proaktiven Task-Befehl (z. B. "Erinnere mich in 10 Min an den Ofen")
    const taskInfo = this.parseTaskCommand(text);
    if (taskInfo) {
      this.createTask(taskInfo.title, taskInfo.minutes, taskInfo.sceneKey);
      if (taskInfo.sceneKey && this.scenes[taskInfo.sceneKey]) {
        this.switchScene(taskInfo.sceneKey, null);
      }
      const timeInfoMd = taskInfo.clockLabel
        ? `um **${taskInfo.clockLabel} Uhr** (in ca. **${taskInfo.minutes} Minuten**)`
        : `in **${taskInfo.minutes} Minuten**`;
      const timeInfoSpoken = taskInfo.clockLabel
        ? `um ${taskInfo.clockLabel} Uhr`
        : `in ${taskInfo.minutes} Minuten`;
      const replyText = `⏱️ **Aufgabe notiert:** "${taskInfo.title}" ${timeInfoMd}.\nIch gebe dir lautstark Bescheid, sobald der Termin fällig ist!`;
      const spokenText = `Alles klar! Ich habe mir die Aufgabe notiert: ${taskInfo.title} ${timeInfoSpoken}. Ich gebe dir Bescheid!`;
      const taskTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      if (userMsgObj) userMsgObj.sceneKey = taskInfo.sceneKey;
      if (userDomEl) {
        userDomEl.dataset.sceneKey = taskInfo.sceneKey;
        const sceneData = this.scenes[taskInfo.sceneKey];
        if (sceneData) {
          const authorEl = userDomEl.querySelector('.msg-author');
          if (authorEl && !authorEl.querySelector('.user-msg-persona-tag')) {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'user-msg-persona-tag';
            tagSpan.title = `Zu dieser Persona (${sceneData.title}) wechseln`;
            tagSpan.innerHTML = this.getPersonaBadgeLabel(sceneData);
            authorEl.appendChild(tagSpan);
          }
        }
      }

      if (current) {
        current.messages.push({
          role: 'model',
          text: replyText,
          spoken: spokenText,
          sceneKey: taskInfo.sceneKey,
          companionId: this.currentCompanionId,
          time: taskTime
        });
        this.updateSessionTitleAndScene(current, text, taskInfo.sceneKey);
      }

      const ph = document.getElementById('signalChatPlaceholder');
      if (ph) ph.remove();

      this.appendMessageToDOM('model', replyText, taskTime, taskInfo.sceneKey, spokenText, this.currentCompanionId);
      this.showSignalWaveOverlay('synthesize', spokenText);
      this.speak(spokenText);
      return;
    }

    // 2. Reguläre KI-Antwort über Node Backend /api/chat
    try {
      const history = current ? current.messages.slice(-6) : [];
      const needsNavGps = /(navigier|navigation|navi\b|route|wegbeschreibung|fahr|bring mich|wie komme ich)/i.test(text);
      const coords = needsNavGps ? await this.getQuickGeolocation() : null;
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Api-Key': localStorage.getItem(window.snKey ? window.snKey('sn_user_api_key') : 'sn_user_api_key') || '',
          'X-User-Preferred-Name': localStorage.getItem(window.snKey ? window.snKey('sn_preferred_name') : 'sn_preferred_name') || '',
          'X-User-Bio': localStorage.getItem(window.snKey ? window.snKey('sn_user_bio') : 'sn_user_bio') || ''
        },
        body: JSON.stringify({
          prompt: text,
          history: history,
          mediaId: attachedMediaId,
          coords: coords,
          model: this.model,
          companion: this.currentCompanionId,
          preferredName: localStorage.getItem(window.snKey ? window.snKey('sn_preferred_name') : 'sn_preferred_name') || '',
          userBio: localStorage.getItem(window.snKey ? window.snKey('sn_user_bio') : 'sn_user_bio') || ''
        })
      });

      const data = await res.json();
      const reply = data.reply || (data.error ? `⚠️ API-Fehler: ${data.error}` : 'Entschuldigung, ich konnte keine Antwort verarbeiten.');
      const spokenText = data.spoken || reply;
      const targetScene = data.scene || 'persona_casual';
      const replyTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      if (data.playAction && window.snPlayer) {
        const { type, query } = data.playAction;
        if (type === 'jellyfin') {
          fetch(`/api/integrations/jellyfin/search?q=${encodeURIComponent(query || '')}`)
            .then(r => r.json())
            .then(j => {
              const items = (j.items || []).map(item => ({
                id: `jf_${item.id}`,
                name: `🎬 ${item.name}`,
                type: 'video',
                url: item.streamUrl
              }));
              if (items.length > 1) window.snPlayer.playPlaylist(items);
              else if (items[0]) window.snPlayer.playChannel(items[0]);
            }).catch(() => {});
        } else if (type === 'navidrome') {
          fetch(`/api/integrations/navidrome/search?q=${encodeURIComponent(query || '')}`)
            .then(r => r.json())
            .then(n => {
              const tracks = (n.songs || []).map(song => ({
                id: `nav_${song.id}`,
                name: `🎵 ${song.artist ? song.artist + ' – ' : ''}${song.title}`,
                type: 'radio',
                url: song.streamUrl
              }));
              if (tracks.length > 1) window.snPlayer.playPlaylist(tracks);
              else if (tracks[0]) window.snPlayer.playChannel(tracks[0]);
            }).catch(() => {});
        }
      }

      // Verknüpfe die Frage mit der erkannten Persona
      if (userMsgObj) {
        userMsgObj.sceneKey = targetScene;
      }
      if (userDomEl) {
        userDomEl.dataset.sceneKey = targetScene;
        if (targetScene !== 'persona_casual' && this.scenes[targetScene]) {
          const sceneData = this.scenes[targetScene];
          const authorEl = userDomEl.querySelector('.msg-author');
          if (authorEl && !authorEl.querySelector('.user-msg-persona-tag')) {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'user-msg-persona-tag';
            tagSpan.title = `Zu dieser Persona (${sceneData.title}) wechseln`;
            tagSpan.innerHTML = this.getPersonaBadgeLabel(sceneData);
            authorEl.appendChild(tagSpan);
          }
        }
      }

      if (data.navigateAction) {
        this.pendingNavigation = data.navigateAction;
      }
      if (data.metubeAction && window.snMetubeUI) {
        window.snMetubeUI.open();
        if (data.metubeAction.action === 'add' && data.metubeAction.url) {
          window.snMetubeUI.add(data.metubeAction.url, data.metubeAction.folder || '', data.metubeAction.format || 'mp4');
        }
      }

      if (current) {
        current.messages.push({
          role: 'model',
          text: reply,
          spoken: spokenText,
          sceneKey: targetScene,
          companionId: this.currentCompanionId,
          time: replyTime,
          navigateAction: data.navigateAction || null
        });

        // Automatische Thementitel-Generierung & Garderoben-Speicherung für neue Chats!
        this.updateSessionTitleAndScene(current, text, targetScene);
      }

      const ph = document.getElementById('signalChatPlaceholder');
      if (ph) ph.remove();

      this.appendMessageToDOM('model', reply, replyTime, targetScene, spokenText, this.currentCompanionId, data.navigateAction ? { navigateAction: data.navigateAction } : null);

      // Passende Garderobe auswählen
      this.switchScene(targetScene, null);

      // Stimmwellen-Generierung signalisieren
      this.showSignalWaveOverlay('synthesize', spokenText);

      // Immer laut vorlesen! (Hands-free Voice-First)
      this.speak(spokenText);

    } catch (err) {
      console.error('Chat API Error:', err);
      const ph = document.getElementById('signalChatPlaceholder');
      if (ph) ph.remove();
      this.hideSignalWaveOverlay();
      const fallbackReply = 'Entschuldigung, es gab ein Verbindungsproblem zum Server.';
      const errTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      this.appendMessageToDOM('model', fallbackReply, errTime, 'persona_casual', fallbackReply, this.currentCompanionId);
      this.speak(fallbackReply);
    }
  }

  // =========================================================================
  // SPRACHEINGABE (Microphone & Mobile Fallback)
  // =========================================================================
  setupSpeechRecognition(micBtns, userInput, onSend) {
    const btns = Array.isArray(micBtns) ? micBtns.filter(Boolean) : (micBtns ? [micBtns] : []);
    const toast = document.getElementById('speechStatusToast');
    const toastText = document.getElementById('speechStatusText');

    const showToast = (text, duration = 3000) => {
      if (!toast) return;
      if (toastText) toastText.textContent = text;
      toast.classList.add('visible');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      if (duration > 0) {
        this.toastTimer = setTimeout(() => {
          toast.classList.remove('visible');
        }, duration);
      }
    };

    const hideToast = () => {
      if (toast) toast.classList.remove('visible');
    };

    const triggerFallbackInput = () => {
      const isHttpOnLan = location.protocol === 'http:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1';
      if (isHttpOnLan) {
        const httpsUrl = `https://${location.hostname}:3443`;
        const proceed = confirm(`🎙️ Spracheingabe auf Mobilgeräten:\nChrome & Safari sperren das Mikrofon über unverschlüsseltes HTTP im Heimnetzwerk.\n\nMöchtest du zur sicheren HTTPS-Version (${httpsUrl}) wechseln, um dein Mikrofon direkt freizuschalten?`);
        if (proceed) {
          location.href = httpsUrl;
          return;
        }
      }

      const spokenText = prompt("🎙️ Reinschnacken:\nSprich jetzt deine Nachricht über das Mikrofon-Symbol deiner Handytastatur ein (oder tippe sie hier ein):", "");
      if (spokenText && spokenText.trim()) {
        userInput.value = spokenText.trim();
        showToast(`✓ Verstanden: "${spokenText.trim()}"`, 2000);
        onSend();
      }
    };

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    let isRecording = false;
    let latestTranscript = '';
    let sentThisSession = false;
    let hadErrorToast = false;
    let mediaRecorder = null;
    let mediaStream = null;
    let mediaChunks = [];

    const setRecordingState = (rec) => {
      isRecording = rec;
      if (window.snPlayer) window.snPlayer.setDucking(rec, 'mic');
      if (rec) this.updateDocumentTitle('🎙️ Listening...');
      else this.updateDocumentTitle();
      btns.forEach(b => {
        if (rec) b.classList.add('recording');
        else b.classList.remove('recording');
      });
    };

    const submitTranscript = (text) => {
      const clean = String(text || '').trim();
      if (!clean || sentThisSession) return;
      sentThisSession = true;
      this.logEvent('speech', 'submit_transcript', { text: clean, lang: this.getLocaleCode() });
      userInput.value = clean;
      showToast(`✓ Verstanden: "${clean}"`, 2200);
      try { this.showSignalWaveOverlay('voice'); } catch (e) {}
      onSend();
    };

    const stopMediaRecorder = () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        try { mediaRecorder.stop(); } catch (e) {}
      }
      setRecordingState(false);
    };

    const startMediaRecorder = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        triggerFallbackInput();
        return;
      }
      try {
        sentThisSession = false;
        mediaChunks = [];
        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : (MediaRecorder.isTypeSupported('audio/ogg') ? 'audio/ogg' : '');
        mediaRecorder = mimeType ? new MediaRecorder(mediaStream, { mimeType }) : new MediaRecorder(mediaStream);

        mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) mediaChunks.push(ev.data);
        };

        mediaRecorder.onstop = async () => {
          setRecordingState(false);
          if (mediaStream) {
            mediaStream.getTracks().forEach(t => t.stop());
            mediaStream = null;
          }
          if (!mediaChunks.length) { hideToast(); return; }
          const blob = new Blob(mediaChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
          showToast('⏳ Verarbeite Sprache...', 0);
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              const res = await fetch('/api/stt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  audioBase64: reader.result,
                  mimeType: blob.type || 'audio/webm',
                  lang: this.getLocaleCode()
                })
              });
              const data = await res.json();
              if (res.ok && data.text) {
                submitTranscript(data.text);
              } else {
                showToast(data.error ? `⚠️ ${data.error}` : 'Kein Text erkannt', 3000);
              }
            } catch (err) {
              showToast(`⚠️ Sprach-Upload: ${err.message}`, 3000);
            }
          };
          reader.readAsDataURL(blob);
        };

        mediaRecorder.start(250);
        setRecordingState(true);
        showToast('🎙️ Aufnahme läuft... (zum Senden erneut klicken)', 0);
      } catch (err) {
        setRecordingState(false);
        showToast('⚠️ Mikrofon-Zugriff blockiert oder nicht gefunden', 3500);
      }
    };

    let recognition = null;
    if (SpeechRecognition) {
      try {
        recognition = new SpeechRecognition();
        recognition.lang = this.getLocaleCode();
        recognition.continuous = false;
        recognition.interimResults = true;
        this.recognition = recognition;
      } catch (err) {
        recognition = null;
      }
    }

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const useServerStt = !recognition || localStorage.getItem('prefer_media_recorder') === '1';
        if (useServerStt) {
          if (!isRecording) startMediaRecorder();
          else stopMediaRecorder();
          return;
        }
        if (!isRecording) {
          try {
            latestTranscript = '';
            sentThisSession = false;
            hadErrorToast = false;
            recognition.lang = this.getLocaleCode();
            this.logEvent('speech', 'recognition_start', { lang: recognition.lang });
            recognition.start();
            setRecordingState(true);
            showToast('🎙️ Ich höre dir zu... sprich jetzt!', 0);
          } catch (e) {
            this.logEvent('speech', 'recognition_start_failed', { error: e.message });
            setRecordingState(false);
            startMediaRecorder();
          }
        } else {
          try { recognition.stop(); } catch (e) {}
          setRecordingState(false);
        }
      });
    });

    if (!recognition) return;

    recognition.onresult = (e) => {
      let combined = '';
      let hasFinal = false;
      for (let i = 0; i < e.results.length; i++) {
        combined += e.results[i][0]?.transcript || '';
        if (e.results[i].isFinal) hasFinal = true;
      }
      latestTranscript = combined.trim();
      this.logEvent('speech', 'recognition_result', { len: latestTranscript.length, hasFinal });
      if (latestTranscript) {
        userInput.value = latestTranscript;
      }
      if (hasFinal && latestTranscript) {
        setRecordingState(false);
        submitTranscript(latestTranscript);
      }
    };

    recognition.onnomatch = () => {
      this.logEvent('speech', 'recognition_nomatch', {});
      showToast('⚠️ Sprache nicht verstanden – bitte erneut versuchen', 2500);
    };

    recognition.onerror = (e) => {
      this.logEvent('speech', 'recognition_error', { error: e.error });
      console.warn('SpeechRecognition error:', e.error);
      setRecordingState(false);
      hadErrorToast = true;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        showToast('⚠️ Mikrofon-Zugriff im Browser blockiert (in Adressleiste freigeben)', 4000);
      } else if (e.error === 'no-speech') {
        showToast('Kein Ton erkannt – bitte noch einmal versuchen', 2500);
      } else if (e.error === 'network') {
        localStorage.setItem('prefer_media_recorder', '1');
        startMediaRecorder();
      } else {
        showToast(`⚠️ Mikrofon: ${e.error}`, 3000);
      }
    };

    recognition.onend = () => {
      this.logEvent('speech', 'recognition_end', { sent: sentThisSession, len: latestTranscript.length });
      setRecordingState(false);
      if (!sentThisSession && latestTranscript) {
        submitTranscript(latestTranscript);
      } else if (!sentThisSession && !hadErrorToast) {
        hideToast();
      }
    };
  }

  // =========================================================================
  // SIGNAL & WAVE HUD OVERLAY (Visualisiert Übertragung & Stimmwellen)
  // =========================================================================
  showSignalWaveOverlay(stage = 'transmit', textSnippet = '') {
    const overlay = document.getElementById('signalWaveOverlay');
    if (!overlay) return;

    const compId = this.currentCompanionId || 'lyra';
    overlay.className = `signal-wave-overlay active ${compId}`;

    const channelNameEl = document.getElementById('signalChannelName');
    const freqBadgeEl = document.getElementById('signalFreqBadge');
    const statusIconEl = document.getElementById('signalStatusIcon');
    const statusTextEl = document.getElementById('signalStatusText');
    const previewQuoteEl = document.getElementById('signalPreviewQuote');

    let channelText = 'STATION NORTH // SIGNAL';
    let freqText = '98.4 MHz';
    let statusMsg = 'Empfange Signal...';
    let icon = '⚡';

    if (compId === 'the_boss') {
      channelText = 'THE BRICKS // 104.2 FM • THE BOSS';
      freqText = '104.2 MHz';
      if (stage === 'voice') {
        icon = '🎙️';
        statusMsg = 'Sprachsignal empfangen • Grid kalkuliert...';
      } else if (stage === 'synthesize') {
        icon = '🕶️';
        statusMsg = 'The Boss schaltet auf Sendung...';
      } else {
        icon = '⚡';
        statusMsg = 'Signal empfangen • Grid verarbeitet Antwort...';
      }
    } else if (compId === 'the_queen') {
      channelText = 'STATION NORTH // 98.4 FM • THE QUEEN';
      freqText = '98.4 MHz';
      if (stage === 'voice') {
        icon = '🎙️';
        statusMsg = 'Stimme empfangen • Queen stimmt sich ein...';
      } else if (stage === 'synthesize') {
        icon = '👑';
        statusMsg = 'The Queen übernimmt das Mikrofon...';
      } else {
        icon = '⚡';
        statusMsg = 'Suche Radio-Frequenz • Signal vibriert...';
      }
    } else { // lyra
      channelText = 'NEURAL FREQUENCY // LYRA';
      freqText = '88.5 MHz';
      if (stage === 'voice') {
        icon = '🎙️';
        statusMsg = 'Sprachimpuls erfasst • Neurale Synapsen aktiv...';
      } else if (stage === 'synthesize') {
        icon = '〰️';
        statusMsg = 'Stimmwelle formt sich...';
      } else {
        icon = '⚡';
        statusMsg = 'Empfange Neurale Welle...';
      }
    }

    if (channelNameEl) channelNameEl.textContent = channelText;
    if (freqBadgeEl) freqBadgeEl.textContent = freqText;
    if (statusIconEl) statusIconEl.textContent = icon;
    if (statusTextEl) statusTextEl.textContent = statusMsg;

    if (previewQuoteEl) {
      if (textSnippet && textSnippet.trim()) {
        const cleanSnippet = textSnippet.replace(/[*_#`\[\]]/g, '').trim();
        const short = cleanSnippet.length > 85 ? cleanSnippet.slice(0, 82).trim() + '...' : cleanSnippet;
        previewQuoteEl.textContent = `„${short}“`;
        previewQuoteEl.style.display = 'block';
      } else {
        previewQuoteEl.textContent = '';
        previewQuoteEl.style.display = 'none';
      }
    }

    if (this.signalWaveTimeout) clearTimeout(this.signalWaveTimeout);
    this.signalWaveTimeout = setTimeout(() => {
      this.hideSignalWaveOverlay();
    }, 30000); // 30s safety timeout
  }

  hideSignalWaveOverlay() {
    const overlay = document.getElementById('signalWaveOverlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
    if (this.signalWaveTimeout) {
      clearTimeout(this.signalWaveTimeout);
      this.signalWaveTimeout = null;
    }
    const ph = document.getElementById('signalChatPlaceholder');
    if (ph) {
      ph.remove();
    }
  }

  // =========================================================================
  // AUDIO PIPELINE & SYNTHESIS
  // =========================================================================
  setupAudioPipeline() {
    this.speechAudio = new Audio();
    this.speechAudio.crossOrigin = 'anonymous';

    this.speechAudio.addEventListener('play', () => {
      // Audio-Abfrage gestartet, buffert aber noch über das Netzwerk!
      this.isSpeaking = true;
      this.isPaused = false;
      this.updateSpeechButtonState('playing');
      const dot = document.querySelector('.status-dot');
      if (dot) dot.classList.add('speaking');
    });

    this.speechAudio.addEventListener('playing', () => {
      // ERST HIER: Ton kommt wirklich aus den Boxen! Jetzt Overlay sanft ausblenden!
      this.hideSignalWaveOverlay();
    });

    this.speechAudio.addEventListener('error', () => {
      this.hideSignalWaveOverlay();
    });

    this.speechAudio.addEventListener('ended', () => {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      if (this.speechMode === 'cloud') {
        this.speechQueueIndex++;
        if (this.speechQueueIndex < this.speechQueue.length) {
          this.playNextChunkInQueue();
        } else {
          this.stopSpeech();
        }
      }
    });

    this.speechAudio.addEventListener('waiting', () => {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      // Falls Audio puffert: Signal Wave wieder anzeigen
      if (this.speechMode === 'cloud' && this.isSpeaking) {
        this.showSignalWaveOverlay('synthesize');
      }
    });

    this.speechAudio.addEventListener('pause', () => {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      if (this.isPaused) {
        this.isSpeaking = false;
        this.updateSpeechButtonState('paused');
        const dot = document.querySelector('.status-dot');
        if (dot) dot.classList.remove('speaking');
      }
    });

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      this.audioCtx = new AudioContextClass();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.25;
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      if (this.speechAudio) {
        try {
          this.audioSourceNode = this.audioCtx.createMediaElementSource(this.speechAudio);
          this.audioSourceNode.connect(this.analyser);
          this.analyser.connect(this.audioCtx.destination);
        } catch (e) {
          console.warn('createMediaElementSource note:', e);
        }
      }
    }

    // Global Audio Unlocker: Stellt sicher, dass AudioContext bei Klick/Touch sofort aktiv ist
    const unlockAudio = () => {
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (this.speechAudio && !this.audioUnlocked) {
        this.speechAudio.load();
        this.audioUnlocked = true;
      }
      if (!this.useCloudVoice && window.speechSynthesis && !this.synthUnlocked) {
        try {
          const dummy = new SpeechSynthesisUtterance(' ');
          dummy.volume = 0.01;
          window.speechSynthesis.speak(dummy);
          this.synthUnlocked = true;
        } catch (e) {}
      }
    };
    document.addEventListener('touchstart', unlockAudio, { passive: true });
    document.addEventListener('touchend', unlockAudio, { passive: true });
    document.addEventListener('pointerdown', unlockAudio, { passive: true });
    document.addEventListener('click', unlockAudio, { passive: true });
  }

  setupSpeech() {
    this.useCloudVoice = true;
    this.chosenCloudVoice = 'auto';
    const voiceSelect = document.getElementById('voiceSelect');
    if (!voiceSelect) return;

    const renderVoiceOptions = () => {
      const currentVal = voiceSelect.value || 'auto';
      let autoText = '✨ Automatisch passend zum Companion (Empfohlen)';
      if (this.currentCompanionId === 'the_boss') {
        autoText = '✨ The Boss (Charon - Tief & Souverän)';
      } else if (this.currentCompanionId === 'the_queen') {
        autoText = '✨ The Queen (Kore - Soul & Warm)';
      } else {
        autoText = '✨ Lyra (Aoede - Natürlich & Warm)';
      }

      let html = `
        <optgroup label="🌟 Google Neural Stimmen (Studio-Qualität für Handy & Desktop)">
          <option value="auto">${autoText}</option>
          <option value="Charon">🕶️ The Boss: Charon (Tief, ruhig & souverän)</option>
          <option value="Fenrir">🕶️ The Boss: Fenrir (Rau & markant)</option>
          <option value="Aoede">🌟 Lyra: Aoede (Natürlich, warm & klar)</option>
          <option value="Kore">👑 The Queen: Kore (Soul & ausdrucksstark)</option>
          <option value="Puck">⚡ Puck (Dynamisch & frisch)</option>
        </optgroup>
      `;

      if (this.synth) {
        const voices = this.synth.getVoices();
        if (voices && voices.length > 0) {
          html += `<optgroup label="🌐 Lokale Browser-Stimmen (System)">`;
          voices.forEach(v => {
            const isFemale = /(female|weiblich|anna|hedda|zira|samantha|monica|amelie|katja|victoria|helena|laura|karen|alice|susan|fiona|veena|tessa|yuna|mei|elena|clara)/i.test(v.name);
            const isMale = /(male|männlich|david|stefan|george|yannick|daniel|markus|martin|alex|fred|thomas|jorge|juan|diego|reed|rishi|oliver)/i.test(v.name);
            const genderBadge = isFemale ? '👩 Weiblich' : (isMale ? '👨 Männlich' : '🗣️ Stimme');
            html += `<option value="native:${v.name}">${genderBadge}: ${v.name} (${v.lang})</option>`;
          });
          html += `</optgroup>`;
        }
      }

      voiceSelect.innerHTML = html;
      voiceSelect.value = currentVal;
    };

    renderVoiceOptions();
    if (this.synth && this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = renderVoiceOptions;
    }

    voiceSelect.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val.startsWith('native:')) {
        this.useCloudVoice = false;
        const vName = val.replace('native:', '');
        this.voice = this.synth ? this.synth.getVoices().find(v => v.name === vName) || null : null;
      } else {
        this.useCloudVoice = true;
        this.chosenCloudVoice = val;
      }
    });
  }

  // Filtert Text für natürliche Sprachausgabe: Codeboxen werden VOLLSTÄNDIG übersprungen!
  cleanTextForSpeech(text) {
    if (!text) return '';
    let cleaned = text;

    // 1. Code-Blöcke (```...```) restlos überspringen (kein Quelltext vorlesen!)
    cleaned = cleaned.replace(/```[\s\S]*?```/g, '');

    // 2. Szenen-Tags [SCENE:...] entfernen
    cleaned = cleaned.replace(/\[SCENE:[^\]]*\]/g, '');

    // 3. Inline-Code (`...`) Backticks entfernen
    cleaned = cleaned.replace(/`([^`]+)`/g, '$1');

    // 4. Markdown Links [Text](url) -> Text
    cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // 5. Markdown Formatierungen: fett, kursiv, Überschriften
    cleaned = cleaned.replace(/^#+\s+/gm, '');
    cleaned = cleaned.replace(/[*_~]{1,3}/g, '');

    // 6. Emojis und grafische Symbole entfernen für flüssige Aussprache
    cleaned = cleaned.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F000}-\u{1F2FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}]/gu, '');

    // 7. Aufzählungspunkte bereinigen
    cleaned = cleaned.replace(/^[•\-\*]\s+/gm, '');

    // 8. Mehrfache Leerzeilen normalisieren
    cleaned = cleaned.replace(/\n{2,}/g, '\n').trim();

    return cleaned;
  }

  // Bereitet Sprachblöcke optimal vor:
  // - Für Google Neural Cloud TTS: Zusammenhängende Absätze (bis ~1400 Zeichen) in einem Guss ohne Pausen!
  // - Für Native Browser TTS: Kürzere Sätze (bis ~180 Zeichen), um Chrome-Abbrüche zu verhindern.
  prepareSpeechChunks(text) {
    if (!text) return [];

    if (this.useCloudVoice) {
      const trimmed = text.trim();
      // Wenn der Text unter 1400 Zeichen ist (99% aller Antworten), als EIN einziger flüssiger Block!
      if (trimmed.length <= 1400) {
        return [trimmed];
      }

      // Bei sehr langen Texten: Nach Absätzen oder Satzenden trennen (~1000 Zeichen pro Block)
      const rawParagraphs = trimmed.split(/\n{2,}|\n(?=[A-ZÄÖÜ])/);
      const chunks = [];
      let currentChunk = '';

      for (let p of rawParagraphs) {
        p = p.trim();
        if (!p) continue;

        if ((currentChunk.length + p.length + 1) <= 1200) {
          currentChunk = currentChunk ? (currentChunk + '\n' + p) : p;
        } else {
          if (currentChunk) chunks.push(currentChunk);

          if (p.length <= 1200) {
            currentChunk = p;
          } else {
            // Absätze über 1200 Zeichen nach Sätzen trennen
            const sents = p.split(/(?<=[.!?])\s+/);
            let subChunk = '';
            for (let s of sents) {
              s = s.trim();
              if (!s) continue;
              if ((subChunk.length + s.length + 1) <= 1200) {
                subChunk = subChunk ? (subChunk + ' ' + s) : s;
              } else {
                if (subChunk) chunks.push(subChunk);
                subChunk = s;
              }
            }
            if (subChunk) currentChunk = subChunk;
            else currentChunk = '';
          }
        }
      }
      if (currentChunk) chunks.push(currentChunk);
      return chunks.filter(c => c && c.trim().length > 0);
    } else {
      return this.splitIntoSentences(text);
    }
  }

  // Teilt lange Antworten in gut portionierte Sätze (max ~180 Zeichen) für flüssiges Vorlesen (Fallback)
  splitIntoSentences(text) {
    if (!text) return [];
    const rawParts = text.split(/(?<=[.!?])\s+|\n+/);
    const sentences = [];

    for (let part of rawParts) {
      let p = part.trim();
      if (!p) continue;

      while (p.length > 180) {
        let splitIdx = p.lastIndexOf(' ', 180);
        if (splitIdx === -1) splitIdx = 180;
        const sub = p.slice(0, splitIdx).trim();
        if (sub) sentences.push(sub);
        p = p.slice(splitIdx).trim();
      }
      if (p.length > 0) {
        sentences.push(p);
      }
    }

    return sentences;
  }

  // Aktualisiert das Aussehen des Play / Pause / Repeat Buttons
  updateSpeechButtonState(state) {
    const btn = document.getElementById('speechControlBtn') || document.getElementById('replayBtn');
    if (!btn) return;

    if (state === 'playing') {
      btn.textContent = '⏸';
      btn.title = 'Vorlesen anhalten (Pause)';
      btn.classList.add('playing');
    } else if (state === 'paused') {
      btn.textContent = '▶';
      btn.title = 'Vorlesen fortsetzen (Play)';
      btn.classList.remove('playing');
    } else { // idle / repeat
      btn.textContent = this.lastSpokenText ? '⟲' : '▶';
      btn.title = this.lastSpokenText ? 'Erneut vorlesen (Repeat)' : 'Vorlesen starten';
      btn.classList.remove('playing');
    }
  }

  // Zentrale Steuerung: Play / Pause / Repeat
  togglePlayPauseSpeech() {
    if (this.isSpeaking && !this.isPaused) {
      this.pauseSpeech();
    } else if (this.isPaused) {
      this.resumeSpeech();
    } else {
      if (this.lastSpokenText) {
        this.speak(this.lastSpokenText);
      } else if (this.currentSessionId) {
        const cur = this.sessions.find(s => s.id === this.currentSessionId);
        if (cur && cur.messages) {
          const lastModelMsg = [...cur.messages].reverse().find(m => m.role === 'model');
          if (lastModelMsg) {
            this.speak(lastModelMsg.spoken || lastModelMsg.text);
          }
        }
      }
    }
  }

  pauseSpeech() {
    this.hideSignalWaveOverlay();
    this.isPaused = true;
    this.isSpeaking = false;
    this.visemeIndex = 0;
    this.smoothedVolume = 0;

    if (this.speechMode === 'cloud' && this.speechAudio) {
      this.speechAudio.pause();
    } else if (this.speechMode === 'native' && window.speechSynthesis) {
      window.speechSynthesis.pause();
    }

    const dot = document.querySelector('.status-dot');
    if (dot) dot.classList.remove('speaking');
    this.updateSpeechButtonState('paused');
  }

  resumeSpeech() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.isSpeaking = true;

    if (this.speechMode === 'cloud' && this.speechAudio) {
      this.speechAudio.play().catch(() => {
        this.playNextSentenceInQueue();
      });
    } else if (this.speechMode === 'native' && window.speechSynthesis) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else {
        this.playNextSentenceInQueue();
      }
    }

    const dot = document.querySelector('.status-dot');
    if (dot) dot.classList.add('speaking');
    this.updateSpeechButtonState('playing');
  }

  getCloudTTSUrl(text) {
    const voiceParam = (this.chosenCloudVoice && this.chosenCloudVoice !== 'auto') ? this.chosenCloudVoice : '';
    const compParam = this.currentCompanionId || 'lyra';
    return `/api/tts?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(this.currentLanguage || 'de')}&companion=${encodeURIComponent(compParam)}&voice=${encodeURIComponent(voiceParam)}`;
  }

  prefetchNextChunk(nextIndex, genId) {
    if (!this.useCloudVoice || nextIndex >= this.speechQueue.length) return;
    if (this.speechPrefetchMap.has(nextIndex)) return;

    const nextChunk = this.speechQueue[nextIndex];
    if (!nextChunk) return;

    const url = this.getCloudTTSUrl(nextChunk);
    const p = fetch(url)
      .then(r => {
        if (!r.ok) throw new Error('TTS fetch status ' + r.status);
        return r.blob();
      })
      .then(blob => {
        if (this.speechGeneration !== genId) return null;
        return URL.createObjectURL(blob);
      })
      .catch(err => {
        console.warn('TTS prefetch warning:', err.message);
        return null;
      });

    this.speechPrefetchMap.set(nextIndex, p);
  }

  playNextChunkInQueue() {
    if (this.speechQueueIndex >= this.speechQueue.length) {
      this.stopSpeech();
      return;
    }

    const chunk = this.speechQueue[this.speechQueueIndex];
    if (!chunk) {
      this.speechQueueIndex++;
      this.playNextChunkInQueue();
      return;
    }

    if (this.useCloudVoice) {
      this.speechMode = 'cloud';
      // Verhindert verlässlich jede Überschneidung mit der alten Browser-Stimme!
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }

      const myGen = ++this.speechGeneration;

      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }

      // Signal Wave Overlay aktiv halten während Cloud-TTS abruft/puffert
      this.showSignalWaveOverlay('synthesize', chunk);

      const playAudioUrl = (url) => {
        if (this.speechGeneration !== myGen) return;
        this.speechAudio.pause();
        this.speechAudio.currentTime = 0;
        this.speechAudio.src = url;
        const playPromise = this.speechAudio.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            // Beabsichtigte Abbrüche (neuer Klick, Pause etc.) ignorieren
            if (this.speechGeneration !== myGen || err.name === 'AbortError') return;
            console.warn('Cloud TTS playback warning:', err);
            this.hideSignalWaveOverlay();
          });
        }
        // Pipeline: Nächsten Absatz sofort im Hintergrund laden (0ms Latenz zwischen Absätzen!)
        this.prefetchNextChunk(this.speechQueueIndex + 1, myGen);
      };

      // Prüfen, ob der Block schon im Speicher bereitliegt
      if (this.speechPrefetchMap && this.speechPrefetchMap.has(this.speechQueueIndex)) {
        const prefetchedPromise = this.speechPrefetchMap.get(this.speechQueueIndex);
        this.speechPrefetchMap.delete(this.speechQueueIndex);
        prefetchedPromise.then((url) => {
          if (url) {
            playAudioUrl(url);
          } else {
            playAudioUrl(this.getCloudTTSUrl(chunk));
          }
        }).catch(() => {
          playAudioUrl(this.getCloudTTSUrl(chunk));
        });
      } else {
        playAudioUrl(this.getCloudTTSUrl(chunk));
      }
    } else {
      this.speechMode = 'native';
      this.speakSentenceNative(chunk);
    }
  }

  playNextSentenceInQueue() {
    this.playNextChunkInQueue();
  }

  speakSentenceNative(sentence) {
    if (!window.speechSynthesis) {
      this.stopSpeech();
      return;
    }

    try {
      const utt = new SpeechSynthesisUtterance(sentence);
      const langPrefix = this.currentLanguage || 'de';
      const voiceConfig = (this.companionPackage && this.companionPackage.voice) ? this.companionPackage.voice : { gender: 'female', pitch: 1.05, rate: 1.0 };
      const voices = window.speechSynthesis.getVoices();
      
      if (voiceConfig.gender === 'male') {
        const maleVoice = voices.find(v => v.lang.startsWith(langPrefix) && (v.name.includes('Male') || v.name.includes('Stefan') || v.name.includes('Martin') || v.name.includes('Yannick') || v.name.includes('Markus'))) || voices.find(v => v.lang.startsWith(langPrefix));
        if (maleVoice) utt.voice = maleVoice;
      } else {
        const femaleVoice = voices.find(v => v.lang.startsWith(langPrefix) && (v.name.includes('Female') || v.name.includes('Anna') || v.name.includes('Samantha') || v.name.includes('Monica') || v.name.includes('Amelie') || v.name.includes('Google') || v.name.includes('Natural'))) || voices.find(v => v.lang.startsWith(langPrefix));
        if (femaleVoice) utt.voice = femaleVoice;
      }

      utt.lang = this.getLocaleCode();
      utt.rate = voiceConfig.rate || 1.0;
      utt.pitch = voiceConfig.pitch || 1.0;

      utt.onstart = () => {
        this.hideSignalWaveOverlay();
        this.isSpeaking = true;
        this.isPaused = false;
        this.updateSpeechButtonState('playing');
        const dot = document.querySelector('.status-dot');
        if (dot) dot.classList.add('speaking');
      };

      utt.onend = () => {
        if (this.speechMode === 'native' && !this.isPaused) {
          this.speechQueueIndex++;
          if (this.speechQueueIndex < this.speechQueue.length) {
            this.playNextChunkInQueue();
          } else {
            this.stopSpeech();
          }
        }
      };

      utt.onerror = (e) => {
        console.warn('SpeechSynthesis error:', e);
        if (this.speechMode === 'native' && !this.isPaused) {
          this.speechQueueIndex++;
          if (this.speechQueueIndex < this.speechQueue.length) {
            this.playNextChunkInQueue();
          } else {
            this.stopSpeech();
          }
        }
      };

      window.speechSynthesis.speak(utt);
    } catch (e) {
      console.warn('speakSentenceNative exception:', e);
      this.stopSpeech();
    }
  }

  speak(text) {
    if (!this.autoSpeak || this.isMuted || !text) {
      this.hideSignalWaveOverlay();
      return;
    }
    this.lastSpokenText = text;

    // keepOverlay = true verhindert vorzeitiges Ausblenden des Overlays beim Vorbereiten der Sprache
    this.stopSpeech(true);

    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    const cleaned = this.cleanTextForSpeech(text);
    if (!cleaned) {
      this.hideSignalWaveOverlay();
      return;
    }

    // Zeige das Overlay mit Voransichts-Zitat an, bis der Ton aus den Boxen schallt
    if (window.snPlayer) window.snPlayer.setDucking(true, 'tts');
    this.updateDocumentTitle(`🔊 ${this.companionPackage?.name || 'Companion'}`);
    this.showSignalWaveOverlay('synthesize', cleaned);

    this.speechQueue = this.prepareSpeechChunks(cleaned);
    this.speechQueueIndex = 0;
    this.isPaused = false;

    if (this.speechQueue.length > 0) {
      this.playNextChunkInQueue();
    } else {
      this.hideSignalWaveOverlay();
    }
  }

  stopSpeech(keepOverlay = false) {
    if (!keepOverlay) {
      this.hideSignalWaveOverlay();
      if (window.snPlayer) window.snPlayer.setDucking(false, 'tts');
      this.updateDocumentTitle();
    }
    this.speechGeneration = (this.speechGeneration || 0) + 1;
    this.isSpeaking = false;
    this.isPaused = false;
    this.speechQueue = [];
    this.speechQueueIndex = 0;
    this.visemeIndex = 0;
    this.smoothedVolume = 0;

    // Prefetch Blob-URLs freigeben gegen Speicherlecks
    if (this.speechPrefetchMap) {
      this.speechPrefetchMap.forEach(p => {
        if (p && typeof p.then === 'function') {
          p.then(url => {
            if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
          }).catch(() => {});
        }
      });
      this.speechPrefetchMap.clear();
    }

    if (this.speechAudio) {
      this.speechAudio.pause();
      this.speechAudio.currentTime = 0;
      this.speechAudio.removeAttribute('src');
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    const dot = document.querySelector('.status-dot');
    if (dot) dot.classList.remove('speaking');
    this.updateSpeechButtonState('idle');
  }

  // =========================================================================
  // MUNDBEWEGUNG & VISEME-MODULATION (Mit Smartphone-Audio-Fix!)
  // =========================================================================
  updateAudioViseme() {
    if (!this.isSpeaking) {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      return;
    }

    const now = Date.now();

    // 1. ECHTE CLOUD-STIMME MIT WEB AUDIO ANALYSER
    if (this.speechMode === 'cloud' && this.analyser && this.dataArray) {
      // Wenn der Audioplayer pausiert ist, puffert oder zwischen Sätzen lädt: Mund SOFORT zu!
      if (!this.speechAudio || this.speechAudio.paused || this.speechAudio.ended || this.speechAudio.readyState < 2) {
        this.visemeIndex = 0;
        this.smoothedVolume = 0;
        return;
      }

      this.analyser.getByteFrequencyData(this.dataArray);
      let sum = 0;
      let count = 0;
      // Bei fftSize=256 decken Bins 1 bis 20 genau 172 Hz bis 3440 Hz ab (Stimm-Grundton & Formanten F1/F2)
      for (let i = 1; i < 20; i++) {
        sum += this.dataArray[i];
        count++;
      }
      const rawVolume = count > 0 ? (sum / count) : 0;

      // Echte Sprechpause / Stille zwischen Wörtern (Pegel unter Rauschgrenze)
      if (rawVolume < 5) {
        this.smoothedVolume = this.smoothedVolume * 0.25;
        // Sofort Mund schließen, ohne künstliche Verzögerung!
        if (this.smoothedVolume < 6) {
          this.visemeIndex = 0;
          this.lastVisemeChangeTime = now;
        }
        return;
      }

      // Echte Sprachaktivität: Reaktive Glättung
      this.smoothedVolume = this.smoothedVolume * 0.35 + rawVolume * 0.65;

      if (now - this.lastVisemeChangeTime > 65) {
        let targetIndex = 1;
        if (this.smoothedVolume < 16) {
          targetIndex = 1; // Konsonant / leichte Lippenöffnung
        } else if (this.smoothedVolume < 45) {
          targetIndex = 2; // Mittlere Vokalöffnung
        } else if (this.smoothedVolume < 75) {
          targetIndex = 4; // Gerundetes O/U
        } else {
          targetIndex = 3; // Weit geöffnetes A/E
        }

        if (targetIndex !== this.visemeIndex) {
          this.visemeIndex = targetIndex;
          this.lastVisemeChangeTime = now;
        }
      }
      return;
    }

    // 2. NATIVE SPRACHAUSGABE (SpeechSynthesis Fallback ohne rohen Web-Audio-Stream)
    if (now - this.lastVisemeChangeTime > 90) {
      const syllableCadence = [1, 2, 0, 3, 2, 1, 0, 4, 2, 0, 3, 1];
      const step = Math.floor(now / 90) % syllableCadence.length;
      this.visemeIndex = syllableCadence[step];
      this.lastVisemeChangeTime = now;
    }
  }

  // =========================================================================
  // MULTI-COMPANION WECHSELN (Lyra / The Boss / The Queen)
  // =========================================================================
  setCompanion(companionId) {
    if (!this.packages || !this.packages[companionId]) return;
    this.currentCompanionId = companionId;
    localStorage.setItem(window.snKey ? window.snKey('active_companion') : 'active_companion', companionId);
    this.companionPackage = this.packages[companionId];
    this.scenes = this.companionPackage.scenes;
    this.scenarioChats = this.companionPackage.scenarioChats;

    // Preload missing images for newly selected companion
    Object.keys(this.scenes).forEach(k => {
      const s = this.scenes[k];
      if (s.personaSrc && !this.images[s.personaSrc]) {
        const img = new Image();
        img.src = s.personaSrc;
        img.onload = () => { this.images[s.personaSrc] = img; };
      }
      if (s.bgSrc && !this.images[s.bgSrc]) {
        const img = new Image();
        img.src = s.bgSrc;
        img.onload = () => { this.images[s.bgSrc] = img; };
      }
    });

    // Preload companion facial feature overlays (eyes / mouth)
    if (this.companionPackage.features) {
      const feat = this.companionPackage.features;
      if (feat.eyes && feat.eyes.src && !this.images[feat.eyes.key]) {
        const img = new Image();
        img.src = feat.eyes.src;
        img.onload = () => { this.images[feat.eyes.key] = img; };
      }
      if (feat.mouth && feat.mouth.visemes) {
        feat.mouth.visemes.forEach(v => {
          if (v && v.src && !this.images[v.key]) {
            const img = new Image();
            img.src = v.src;
            img.onload = () => { this.images[v.key] = img; };
          }
        });
      }
    }

    this.updateCompanionUI();

    // Scene anpassen: Beim Wechsel sofort den passenden Default-Look des Begleiters aktivieren!
    const targetScene = (this.companionPackage && this.companionPackage.defaultScene) ? this.companionPackage.defaultScene : 'persona_casual';
    this.switchScene(targetScene);

    // Falls die aktuelle Unterhaltung ein unberührter neuer Chat ist, Begrüßung sofort anpassen
    const current = this.sessions.find(s => s.id === this.currentSessionId);
    if (current && current.messages && current.messages.length === 1 && current.messages[0].role === 'model') {
      const greeting = this.getCompanionGreeting(companionId);
      current.messages[0].text = greeting.text;
      current.messages[0].spoken = greeting.spoken;
      current.messages[0].sceneKey = greeting.sceneKey;
      current.messages[0].companionId = companionId;
      current.sceneKey = greeting.sceneKey;
      current.companionId = companionId;
      this.saveSessions();
      this.renderCurrentChat();
    }

    this.logEvent('engine', 'switch_companion', { companionId, name: this.companionPackage.name });
  }

  updateCompanionUI() {
    const pkg = this.companionPackage;
    if (!pkg) return;
    const titleEl = document.getElementById('activeCompanionName');
    const roleEl = document.getElementById('activeCompanionRole');
    if (titleEl) titleEl.textContent = pkg.name;
    if (roleEl) {
      if (pkg.id === 'sn_boss_package') {
        roleEl.textContent = 'Station North Patron';
      } else if (pkg.id === 'sn_queen_package') {
        roleEl.textContent = 'Voice of Station North';
      } else {
        roleEl.textContent = 'Allround-Begleiterin';
      }
    }

    const userInput = document.getElementById('userInput');
    if (userInput) {
      userInput.placeholder = `Schreib oder sprich mit ${pkg.name}...`;
    }

    const voiceSelect = document.getElementById('voiceSelect');
    if (voiceSelect) {
      const autoOpt = voiceSelect.querySelector('option[value="auto"]');
      if (autoOpt) {
        if (this.currentCompanionId === 'the_boss') {
          autoOpt.textContent = '✨ Automatisch: The Boss (Charon - Tief & Souverän)';
        } else if (this.currentCompanionId === 'the_queen') {
          autoOpt.textContent = '✨ Automatisch: The Queen (Kore - Soul & Warm)';
        } else {
          autoOpt.textContent = '✨ Automatisch: Lyra (Aoede - Natürlich & Warm)';
        }
      }
    }

    document.querySelectorAll('.companion-btn, .companion-choice-card').forEach(el => {
      if (el.dataset.companion === this.currentCompanionId) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });
  }

  // =========================================================================
  // SZENEN & GARDEROBE WECHSELN
  // =========================================================================
  switchScene(sceneKey, promptText) {
    if (!this.scenes[sceneKey]) return;
    this.currentSceneKey = sceneKey;
    const scene = this.scenes[sceneKey];
    this.logEvent('engine', 'switch_scene', { sceneKey, badge: scene.badge, promptText: promptText || null });

    const badge = document.getElementById('sceneBadge');
    if (badge) badge.textContent = `${scene.badge} ▾`;

    const video = document.getElementById('companionVideo');
    const canvas = document.getElementById('companionCanvas');

    if (scene.isVideo) {
      this.stopSpeech();
      if (video) {
        video.classList.add('active');
        video.currentTime = 0;
        video.play().catch(() => {});
      }
      if (canvas) canvas.style.opacity = '0';
    } else {
      if (video) {
        video.pause();
        video.classList.remove('active');
      }
      if (canvas) canvas.style.opacity = '1';
      this.draw();
      if (promptText) {
        this.speak(scene.spoken);
      }
    }
    this.updateDocumentTitle();
  }

  updateDocumentTitle(overrideText = null) {
    if (typeof document === 'undefined') return;
    if (overrideText) {
      document.title = `${overrideText} — SN Companion`;
      return;
    }
    const compName = this.companionPackage?.name || 'Lyra';
    const sceneTitle = this.scenes?.[this.currentSceneKey]?.title || '';
    let prefix = compName;
    if (this.isSpeaking) {
      prefix = `🔊 ${compName}`;
    } else if (window.snPlayer && window.snPlayer.isPlaying && window.snPlayer.currentChannel) {
      prefix = window.snPlayer.currentChannel.type === 'tv' ? '📺 SN TV' : '📻 SN Radio';
    }
    document.title = sceneTitle ? `${prefix} • ${sceneTitle} — SN Companion` : `${prefix} — SN Companion`;
  }

  // =========================================================================
  // RENDER LOOP & CANVAS ZEICHNEN (16:9 Widescreen)
  // =========================================================================
  renderLoop() {
    const render = () => {
      this.draw();
      requestAnimationFrame(render);
    };
    requestAnimationFrame(render);
  }

  draw() {
    const ctx = this.ctx;
    const now = Date.now();

    ctx.clearRect(0, 0, 1376, 768);

    // 1. Sanfte, lebendige Atembewegung
    const breathOffset = Math.sin(now / 700) * 1.5;

    // 2. Aktuelle Szene & Garderobe
    const scene = this.scenes[this.currentSceneKey] || this.scenes['persona_casual'];
    
    // Hintergrund zeichnen mit Fallback
    const bgImg = (scene && scene.bgSrc && this.images[scene.bgSrc]) ||
                  (this.companionPackage && this.companionPackage.defaultBg && this.images[this.companionPackage.defaultBg]) ||
                  this.images[`/companions/${this.currentCompanionId}/base/background.webp`];
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, 1376, 768);
    }

    // Outfit zeichnen mit robustem Multi-Tier-Fallback
    const personaImg = (scene && scene.personaSrc && this.images[scene.personaSrc]) ||
                       (this.companionPackage && this.companionPackage.avatar && this.images[this.companionPackage.avatar]) ||
                       this.images[`/companions/${this.currentCompanionId}/base/avatar.png`];
    if (personaImg) {
      ctx.drawImage(personaImg, 0, breathOffset, 1376, 768);
    }

    // 3. Optionaler Veo Head Stream (falls Frames vorhanden)
    if (this.headStreamFrames && this.headStreamFrames.length > 0 && this.headStreamMeta) {
      const frameIdx = Math.floor((now / 1000) * (this.headStreamMeta.fps || 24)) % this.headStreamFrames.length;
      const headImg = this.headStreamFrames[frameIdx];
      if (headImg) {
        ctx.drawImage(
          headImg,
          this.headStreamMeta.anchor_x || 540,
          (this.headStreamMeta.anchor_y || 40) + breathOffset,
          this.headStreamMeta.width || 296,
          this.headStreamMeta.height || 300
        );
      }
      return;
    }

    // 4. Natürliches Augenblinzeln (Companion-spezifisch)
    const feat = (this.companionPackage && this.companionPackage.features) ? this.companionPackage.features : null;
    const eyeBox = (feat && feat.eyes) ? feat.eyes : { key: 'blink_169', x: 615, y: 130, w: 150, h: 45 };
    const mouthBox = (feat && feat.mouth) ? feat.mouth : { x: 650, y: 195, w: 80, h: 35 };

    if (!this.isBlinking && now - this.lastBlinkTime > this.nextBlinkInterval) {
      this.isBlinking = true;
      this.lastBlinkTime = now;
      this.nextBlinkInterval = 2800 + Math.random() * 3200;
      setTimeout(() => {
        this.isBlinking = false;
      }, this.blinkDuration);
    }

    if (this.isBlinking && eyeBox && this.images[eyeBox.key]) {
      ctx.drawImage(this.images[eyeBox.key], eyeBox.x, eyeBox.y + breathOffset, eyeBox.w, eyeBox.h);
    }

    // 5. Lippen-Animation (Companion-spezifisch)
    this.updateAudioViseme();

    if (this.visemeIndex > 0 && mouthBox) {
      let visemeImg = null;
      if (mouthBox.visemes && mouthBox.visemes[this.visemeIndex]) {
        visemeImg = this.images[mouthBox.visemes[this.visemeIndex].key];
      } else {
        visemeImg = this.images[`viseme_${this.visemeIndex}_169`];
      }
      if (visemeImg) {
        ctx.drawImage(visemeImg, mouthBox.x, mouthBox.y + breathOffset, mouthBox.w, mouthBox.h);
      }
    }

    // 6. Signature Feature: The Boss Cigarette Ember Glow & Live Pixel Smoke
    if (this.currentCompanionId === 'the_boss' && feat && feat.cigarette) {
      this.updateAndRenderBossCigarette(ctx, feat.cigarette, breathOffset, now);
    }
  }

  updateAndRenderBossCigarette(ctx, cigMeta, breathOffset, now) {
    if (!this.smokeParticles) this.smokeParticles = [];

    // Drop tip slightly if mouth opens wide (visemes)
    const jawDrop = (this.visemeIndex === 3 ? 2 : (this.visemeIndex === 2 ? 1 : (this.visemeIndex === 4 ? 1 : 0)));
    const tipX = cigMeta.tipX || 623;
    const tipY = (cigMeta.tipY || 229) + breathOffset + jawDrop;

    // 1. Glow intensity based on speech volume (dynamisch beim Reden!)
    // Im Ruhezustand sanftes Glimmen (0.20 .. 0.30)
    let glow = 0.22 + Math.sin(now / 380) * 0.08;
    if (this.isSpeaking && this.smoothedVolume > 4) {
      // Beim Sprechen helles Aufglimmen gekoppelt an die Audio-Amplitude!
      const audioBoost = Math.min(1.0, (this.smoothedVolume - 4) / 45);
      glow = 0.52 + audioBoost * 0.48; // Bis zu 1.0 intensiv!
    }

    // 2. Glut & Heißer Kern rendern (skaliert für die anatomisch kalibrierte Zigarette)
    ctx.save();
    const rad = 3.2 + glow * 6.0;
    const grad = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, rad);
    grad.addColorStop(0, `rgba(255, 240, 170, ${0.9 * glow})`);
    grad.addColorStop(0.35, `rgba(255, 110, 20, ${0.7 * glow})`);
    grad.addColorStop(1, 'rgba(255, 40, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(tipX, tipY, rad, 0, Math.PI * 2);
    ctx.fill();

    // Heißer Pixel-Kern (4x4 Block passend zur 6px Zigarettendicke)
    ctx.fillStyle = glow > 0.65 ? '#FFF8DC' : '#FF6600';
    ctx.fillRect(Math.round(tipX - 2), Math.round(tipY - 2), 4, 4);
    ctx.restore();

    // 3. Aufsteigende, feine Zigaretten-Rauchschwaden (weich, rauchblau und ohne Schneegestöber!)
    const spawnChance = this.isSpeaking ? 0.42 : 0.22;
    if (Math.random() < spawnChance) {
      this.smokeParticles.push({
        id: Math.random(),
        x: tipX - 1 + (Math.random() - 0.5) * 1.5,
        y: tipY - 2,
        vx: -0.32 - Math.random() * 0.38, // Sanfter natürlicher Drift nach links weg vom Gesicht
        vy: -1.25 - Math.random() * 0.65, // Zügiger thermischer Auftrieb nach oben
        size: 1.4,
        maxSize: 4.8 + Math.random() * 2.8,
        alpha: 0.35 + (this.isSpeaking ? 0.15 : 0),
        life: 0,
        maxLife: 44 + Math.random() * 26
      });
    }

    // 4. Rauchpartikel bewegen & als weiche, durchscheinende Schwaden zeichnen
    ctx.save();
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life++;
      if (p.life >= p.maxLife) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx + Math.sin((now / 180) + (p.id * 10)) * 0.16;
      p.y += p.vy;
      p.vy *= 0.985; // Sanfte Ausdehnung in der Höhe

      const progress = p.life / p.maxLife;
      const curRadius = Math.max(0.8, (p.size + (p.maxSize - p.size) * progress) / 2);
      const curAlpha = p.alpha * (1 - progress);

      // Rauchiges Schieferblau / Aschgrau statt weißem Schneefall
      ctx.fillStyle = `rgba(160, 175, 196, ${curAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, curRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  setupPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }
}

// Start Engine
window.addEventListener('DOMContentLoaded', async () => {
  if (window.snAuthReady) await window.snAuthReady;
  if (!window.snCurrentUser) return;
  window.companionApp = new CompanionEngine();
});
