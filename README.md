# ❄️ Lyra North — The Visual Voice-First AI Companion Engine

> **Powered by Station North**  
> *Transforming AI interaction from isolated text chatboxes into an embodied, visual, voice-first digital presence.*

[![Node.js](https://img.shields.io/badge/Node.js-18+-68a063?logo=node.js&logoColor=white)](#getting-started)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero%20(Pure%20Node.js)-5e81ac)](#architecture)
[![Design System](https://img.shields.io/badge/Theme-Nord%20Arctic-88c0d0)](#nord-design-system)
[![Voice First](https://img.shields.io/badge/Audio-Queue%20TTS%20%2B%20WebAudio-a3be8c)](#audio--speech-pipeline)
[![Companion Packages](https://img.shields.io/badge/Architecture-Modular%20Companion%20Pack-b48ead)](#companion-package-specification)

---

## 🌟 Why Lyra North?

Traditional AI assistants are trapped in rectangular chat bubbles. You type, you wait, you read endless paragraphs of text.

**Lyra North** is an open-source proof of concept for the **next generation of personal AI companions**:
1. **Embodied Presence:** Lyra is always visually present on a master 16:9 HD canvas with animated lip-sync visemes, natural eye-blinking, and smooth outfit/scenery shifts.
2. **Voice-First Hands-Free Loop:** Answers are spoken aloud sentence by sentence. Codeblocks and markdown formatting are intelligently skipped so you never hear raw syntax read aloud.
3. **Proactive Agent Tasks:** Lyra isn't just a passive responder. She tracks your reminders, rings a melodic chime, puts on the appropriate outfit (e.g. chef's uniform when the oven timer rings), and provides a seamless **"Done & Return-to-Chat"** flow.
4. **Modular Companion Packages:** The character engine is completely decoupled from the runtime. Anyone—humans or generative AIs—can build and swap custom companion packages (characters, pixel art, realistic avatars, voices, and wardrobes).

---

## 📸 Interface Preview

```
+-----------------------------------------------------------------------------------------+
| [●] Lyra North (Online)            🍳 Fluffige Pfannkuchen [🍳 Küche ▾]      [▶] [🔊] [⛶] |
|     powered by Station North                                                            |
+-----------------------------------------------------------------------------------------+
| ⚡ COMPANION TASKS (2)  |  [User]                                |                      |
|  + New Task             |  How do I make perfect pancakes?       |      [ LYRA NORTH ]  |
|  🍳 Turn off oven 09:58 |                                        |    Embodied 16:9 HD  |
|  📦 Check parcel 24:50  |  [Lyra North]                          |    Canvas with real- |
|                         |  For golden, fluffy pancakes you need  |    time viseme mouth |
| 💬 TOPICS & CHATS (12)  |  200g flour, 2 eggs, and 300ml milk... |    modulation and    |
|  🍳 Fluffy Pancakes     |                                        |    procedural eye-   |
|  🔧 Engine Fault P0300  |                                        |    blinking cadence  |
|  🩺 Health & Headache   |                                        |                      |
|  💻 Dev Console & Code  |                                        |                      |
+-----------------------------------------------------------------------------------------+
| [ ☰ ] | Write or speak with your companion...                         [ 🎙️ ] [ ➤ ]     |
+-----------------------------------------------------------------------------------------+
```

---

## 🚀 Key Features

### 1. Dynamic Wardrobe & Intent Classification
When you ask a question in a new chat, Lyra automatically identifies the context and transforms her wardrobe and scenery:
- **Cooking & Recipes:** Chef's whites & culinary kitchen background.
- **Automotive & Diagnostics:** Mechanic overall & workshop background.
- **Legal & Contracts:** Formal blazer & office library background.
- **Software Development:** Dev hoodie & dual-monitor terminal background.
- **Botany & Gardening:** Gardener apron & botanical sunroom background.
- **12+ predefined personas**, easily expandable with your own assets!

### 2. Proactive Tasks with "Done & Return" Loop
Set timers and reminders by voice ("Remind me in 10 minutes to turn off the oven") or via the UI:
- When the timer expires, Lyra chimes, switches to the task's outfit, and announces the task.
- A floating **Task Alert Banner** appears:
  - `[ ✅ Done & Return to Chat ]`: Marks the task completed, automatically restores your previous chat and previous outfit, and Lyra confirms verbally.
  - `[ ⏱️ +5 Min Snooze ]`: Extends the reminder and returns you to your previous chat.

### 3. Speech & Audio Engine (Zero Timeouts, Zero Codebox Clutter)
- **Codeblock Excision:** Code blocks (` ```...``` `) are stripped from speech synthesis, so Lyra explains code conversationally without reading semicolons and braces.
- **Sentence-Streaming Queue:** Text is split into clean, short sentences (max 180 chars) and queued. This eliminates browser TTS length limits and enables instant Pause (`⏸`), Resume (`▶`), and Replay (`⟲`).
- **Hybrid Lip-Sync:** 
  - Real-time Web Audio Analyser frequency analysis when audio streams are available.
  - Procedural syllable cadence fallback on mobile platforms (Android/iOS) where native synthesis bypasses the Web Audio graph.

### 4. Pure Nord Theme & Multi-Platform Layout
- Designed in strict accordance with the **Nord Design System** (Polar Night, Snow Storm, Frost, Aurora).
- **Desktop:** 3-column workspace with collapsible sidebar and 1-click Fullscreen stage mode.
- **Mobile (Smartphones):** 2-row spacious header (no element collision), top-half companion stage, bottom-half chat stream, and slide-in drawer sidebar.

---

## 🛠️ Architecture & Tech Stack

```
companion-demo/
├── server.js              # Pure Node.js Server (HTTP :3000 + HTTPS :3443) - Zero npm deps!
├── cert.pem / key.pem     # SSL certificates for local HTTPS & mobile microphone access
├── public/
│   ├── index.html         # Semantic HTML5 PWA layout
│   ├── styles.css         # Nord Theme & responsive container grid
│   ├── companion.js       # CompanionEngine runtime & UI controller
│   ├── manifest.json      # Progressive Web App manifest
│   └── assets/
│       ├── backgrounds/   # 16:9 Widescreen environment art (.webp)
│       └── personas/      # Transparent persona sprites (.png)
└── COMPANION_SPEC.md      # Specification for building custom companion packs
```

- **Backend:** 100% standard Node.js libraries (`http`, `https`, `fs`, `path`, `os`, `url`). **No `npm install` required!**
- **Dual Server Mode:**
  - `http://localhost:3000`: Standard local desktop access.
  - `https://localhost:3443`: Secure HTTPS endpoint enabling mobile browsers (Chrome Android, Safari iOS) to access microphone and SpeechRecognition over LAN.
- **AI Backend:** Direct integration with Google Gemini REST API (`gemini-1.5-flash`), with offline rule-based fallback for demo mode.

---

## 📦 How to Build a Custom Companion Package

Lyra North is built around the **Companion Package Pattern**. The entire character, art, voices, and scenarios are decoupled into a clean specification.

### Companion Package Schema

```javascript
class CompanionPackage {
  constructor({ id, name, version, author, scenes, scenarioChats }) {
    this.id = id;                     // e.g. 'cyber_sam_v1'
    this.name = name;                 // Character name, e.g. 'Sam'
    this.version = version;           // Semantic version, e.g. '1.0.0'
    this.author = author;             // Creator / Station North
    this.scenes = scenes;             // Dictionary of wardrobes & backgrounds
    this.scenarioChats = scenarioChats;// Default demo conversations
  }
}
```

### Defining a Scene / Persona

```javascript
const scenes = {
  persona_chef: {
    personaSrc: '/assets/personas/persona_chef.png',     // Transparent sprite (1376x768 or cropped)
    bgSrc: '/assets/backgrounds/bg_kitchen.webp',       // 16:9 Background environment
    title: 'Küche & Rezepte',                           // Display label
    badge: '🍳 Köchin',                                 // Header badge
    icon: '🍳',                                         // Emoji icon
    spoken: 'Küchen-Modus bereit! Was kochen wir heute?' // Greeting speech
  }
};
```

> 💡 **For AI Agents:** You can ask any LLM to generate a complete `CompanionPackage` by referencing [COMPANION_SPEC.md](./COMPANION_SPEC.md).

---

## ⚡ Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/station-north/lyra-north.git
cd lyra-north
```

### 2. Start the Server
No package installation needed!
```bash
node server.js
```

### 3. Open in Browser
- **On this PC:**  
  👉 [http://localhost:3000](http://localhost:3000)
- **On your Smartphone (Same Wi-Fi network):**  
  👉 `https://<YOUR-LAN-IP>:3443`  
  *(Accept the local self-signed certificate warning once to enable the microphone).*

### 4. Optional: Add your Google Gemini API Key
Click on **⚙️ Settings** in the bottom left sidebar and enter your Gemini API key for dynamic multi-turn AI conversations. Without a key, Lyra operates in full offline Demo Mode with 12 rich scenarios.

---

## 🤝 Contributing & Community

Lyra North was created by **Station North** to prove that voice-first AI companions can be lively, beautiful, and modular.

We warmly invite you to:
- 🎨 **Submit new Companion Packages** (Pixel art, anime, realistic 3D, fantasy avatars).
- 🔊 **Improve TTS & STT Pipelines** (Piper TTS, ElevenLabs, Whisper).
- 📱 **Expand Mobile & Native Capabilities** (Capacitor / React Native / Flutter wrappers).
- 💡 **Share Ideas:** Open an Issue or Pull Request!

---

## 📄 License

MIT License — Feel free to use, modify, and build upon Lyra North for your own personal or commercial projects. Created with passion by **Station North**.
