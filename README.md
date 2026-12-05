<p align="center">
  <img src="public/ui/sn_logo.png" alt="Station North Logo" width="140">
</p>

<h1 align="center">Station North — Visual Voice-First AI Companion</h1>

<p align="center">
  <strong>An embodied, voice-first AI companion workspace with 32 dynamic outfits, live lip-sync, neural cloud TTS, multimodal file uploads, integrated live Radio &amp; TV with automatic audio ducking, and 1-click <code>.zip</code> companion imports.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Project%20in%20Progress-f59e0b?style=for-the-badge" alt="Project in Progress">
  <img src="https://img.shields.io/badge/Docker-Ready%20(Alpine%20%2B%20FFmpeg)-2496ED?logo=docker&logoColor=white" alt="Docker Ready">
  <img src="https://img.shields.io/badge/Backend-Zero--Dependency%20Node.js-68a063?logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Privacy-BYOK%20Per--Session%20Cookies-a3be8c" alt="BYOK Privacy">
  <img src="https://img.shields.io/badge/Companions-Modular%20.zip%20Packages-b48ead" alt="Modular Companions">
</p>

> **🚧 Project in Progress / Noch im Aufbau:** This project (including the new **SN Companion + SNfetchPLAYER Android 2-in-1 Standalone App** in [`companion-android/`](companion-android/)) is actively being developed and tested. Features, UI layouts, voice controls, and plugin APIs are evolving rapidly as new integrations and companion personas are added.

### 📱 Android 2-in-1 Standalone App (`companion-android/`) — Noch im Aufbau
- **Standalone AI Companion:** Bundled companion assets (`lyra`, `the_boss`, `the_queen`), direct Gemini chat & neural TTS with live lip-sync, local tasks/history, native Android device control, and direct in-app voice input (`SpeechRecognizer`).
- **Embedded `SNfetchPLAYER` (`:fetchplayer`):** Integrated `SN-TV`, `SN-RADIO` & `ON AIR` engine with live audio ducking, automatic pause/resume on voice input, `"What's playing?"` awareness, and an animated Nord-Aurora companion avatar button to jump seamlessly back to the chat.
- **Pre-built APKs:** Available under [GitHub Releases](https://github.com/StationNorthMedia/SNcompanion/releases).

---

## 📸 Interface Showcase (Desktop 16:9 & Mobile 9:16)

### Desktop 16:9 — Visual-First / Voice-First Fullscreen Stage
Collapse both the sidebar and the chat text panel (`⛶` button) for a pure, distraction-free **Visual-First & Voice-First** experience where your companion takes the full stage (including proactive task alerts).

![Desktop 16:9 Visual-First Fullscreen Stage](docs/screenshots/desktop_16x9_fullscreen.png)

### Desktop 16:9 — 4-Step BYOK Onboarding Wizard
Every new visitor starts with a compact 4-step setup wizard explaining the **Bring Your Own Key (BYOK)** privacy model with a direct link to Google AI Studio.

![Desktop 16:9 Onboarding Wizard](docs/screenshots/desktop_16x9_onboarding.png)

### Desktop 16:9 — Sidebar Open & Welcome Tour
The left sidebar gives you instant access to proactive **Companion Tasks / Timers**, **Demo Topics**, and **Settings** (bottom of the sidebar). On first launch, your companion greets you with an interactive quick tour.

![Desktop 16:9 with Sidebar Open](docs/screenshots/desktop_16x9_sidebar_open.png)

### Desktop 16:9 — Collapsed Sidebar, Live Radio Pop-up & Audio Ducking
Collapse the sidebar for maximum chat and stage space. Saying *"Turn on the music"* or *"Turn on TV"* opens the **draggable, minimizable Station North Media Pop-up** (`HLS` Live TV + `MP3` Radio). Whenever you speak or your companion replies, stream volume automatically ducks to 12% (`Ducking` badge).

![Desktop 16:9 with Collapsed Sidebar and Radio Popup](docs/screenshots/desktop_16x9_radio_popup.png)

### Desktop 16:9 — Settings, Companion Switcher & `.zip` Import
Switch between built-in companions, change voice/language, test your personal Gemini API key, or import custom `.zip` companion packages.

![Desktop 16:9 Settings Modal](docs/screenshots/desktop_16x9_settings.png)

### Mobile 9:16 — Portrait Stage, Fullscreen Voice-First & Slide-Out Drawer
Fully responsive on phones and tablets with a pure **Visual-First Fullscreen** mode (`⛶`), a clean vertical stage + chat layout, and a slide-out navigation drawer.

| Mobile Portrait (Visual-First Fullscreen) | Mobile Portrait (Main View) | Mobile Portrait (Sidebar Open) |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile_9x16_fullscreen.png" width="240" alt="Mobile 9:16 Fullscreen Stage"> | <img src="docs/screenshots/mobile_9x16_radio_popup.png" width="240" alt="Mobile 9:16 Main View"> | <img src="docs/screenshots/mobile_9x16_sidebar.png" width="240" alt="Mobile 9:16 Sidebar Open"> |

---

## 👥 Meet the Built-in Companions

Each companion has its own voice profile, system prompt (`persona.md`), calibrated facial anchors (eyes, mouth visemes, and signature effects like The Boss's glowing cigarette ember & animated pixel smoke), and **32 thematic outfits** that switch automatically to match the conversation topic.

| **Lyra** | **The Boss** | **The Queen (Faith)** |
| :---: | :---: | :---: |
| <img src="public/companions/lyra/preview.png" width="220" alt="Lyra"> | <img src="public/companions/the_boss/preview.png" width="220" alt="The Boss"> | <img src="public/companions/the_queen/preview.png" width="220" alt="The Queen"> |
| *Warm, versatile AI companion* | *Industrial Patron & Grid Architect* | *Voice & Soul of Station North* |
| <img src="public/companions/lyra/wardrobe/persona_chef.png" width="220" alt="Lyra Chef"> | <img src="public/companions/the_boss/wardrobe/persona_mechanic.png" width="220" alt="Boss Mechanic"> | <img src="public/companions/the_queen/wardrobe/persona_gamer.png" width="220" alt="Queen Gamer"> |

---

## ✨ Key Features

- **🎭 32 Dynamic Roles & Wardrobes:** Talk about cooking, car diagnostics, legal contracts, coding, medicine, or music — your companion automatically switches into the matching outfit and background.
- **🎙️ Universal Voice Input (Chrome, Vivaldi, Firefox & Mobile):**
  - Uses native browser `SpeechRecognition` where available (e.g., Android Chrome).
  - Automatically falls back to direct microphone recording (`MediaRecorder` → server-side `ffmpeg` 16 kHz WAV conversion → Gemini transcription) on browsers without built-in Google Speech (such as Vivaldi or Firefox on Linux).
- **🔊 Neural Cloud TTS + SHA-256 Cache:** Sentence-by-sentence voice output synced with mouth visemes, natural blinking, breathing, and server-side audio caching (`storage/cache/tts/`) to eliminate duplicate API calls.
- **📻 Integrated Live Radio & TV Pop-up:** Say or type *"Turn on the music"*, *"Turn on TV"*, or *"Turn off the music"* to launch the floating player (`play.m3u` HLS + MP3) with automatic voice ducking.
- **➕ Multimodal Uploads:** Click the **`+`** button next to the input box to attach images (`PNG`, `JPG`, `WEBP`) or audio files (`MP3`, `WAV`, `OGG`) for AI analysis.
- **🧠 Long-Term Memory & Unified Task/List Card:** Remembers user facts (`storage/memory/`) and includes a unified task modal for scheduled reminders, recurring timers, AI prompt jobs, and interactive checkable to-do/shopping lists.
- **🔌 Modular Plugin Architecture (`src/plugins/`):** Self-contained backend plugins for external services (`jellyfin`, `navidrome`, `navigation`, `websearch`, `duns_lookup`, `weather`, `ical`, `station_north_stream`) so each integration can be updated or debugged independently.
- **🧭 Navigation & OpenStreetMap Co-Pilot:** Resolves spoken destinations via OpenStreetMap Nominatim + OSRM driving distance/ETA (using optional browser GPS), embeds a **Nord-styled OpenStreetMap card** in the chat, and hands off turn-by-turn guidance to **Google Maps** on confirmation.
- **🌐 Live Web Search (`websearch`):** Looks up live websites, opening hours, addresses, and clickable Nord link pills directly in chat (with conversation-context fallback, no extra API key required).
- **🎬 Jellyfin Media Server Integration:** Live library browsing with folder filtering (`ParentId`), genre matching, keyword search (`SearchTerm`), and a built-in HTTP `Range`-capable video stream proxy (triggered naturally via chat or `[PLAY_JELLYFIN:<Title>]`).
- **🎵 Navidrome / Subsonic Music Integration:** Supports both Subsonic MD5 token auth and Navidrome `nds_...` API keys, live artist/album/song search (`search3.view`), `byGenre` filtering, and an audio stream proxy (`[PLAY_NAVIDROME:<Query>]`).
- **🌦️ Live Weather, Calendar & Webhooks:** Open-Meteo weather summaries, iCal schedule lookups, Home Assistant API check, and ntfy/Discord webhook notifications.
- **📦 1-Click Companion `.zip` Import:** Upload new custom companions directly in **Settings** (at the bottom of the left sidebar `☰`).

---

## 🐳 Step-by-Step Docker Guide (Beginner Friendly)

You **do not** need Node.js, FFmpeg, or Python installed on your host machine. The Docker image includes everything out of the box.

### Option 1: Docker Compose (Terminal)

1. Make sure **Docker** and **Docker Compose** are installed on your server or PC.
2. Clone this repository and start the container:

```bash
git clone https://github.com/StationNorthMedia/SNcompanion.git
cd SNcompanion
docker compose up -d --build
```

3. Open **`http://localhost:8443`** (or `http://<your-server-ip>:8443`) in your browser.

> Want a different port? Set `HOST_PORT=9000 docker compose up -d --build`.

---

### Option 2: Portainer Stack (Web UI, Copy & Paste)

If you manage your server with **Portainer**:

1. Open Portainer and go to **Stacks → Add stack**.
2. Give the stack a name (e.g. `sncompanion`) and select **Web editor**.
3. Create two empty folders on your server for persistent data (or adjust the paths below to match your server):

```bash
mkdir -p /path/to/docker/sncompanion/storage /path/to/docker/sncompanion/logs
```

4. Paste this configuration into the Portainer **Web editor** (replace `/path/to/docker/sncompanion` with your actual server folder path, or use `./sncompanion/...`):

```yaml
services:
  companion:
    build: https://github.com/StationNorthMedia/SNcompanion.git#main
    container_name: sncompanion
    ports:
      - "8443:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - GEMINI_API_KEY=${GEMINI_API_KEY:-}
      - GEMINI_MODEL=${GEMINI_MODEL:-gemini-3.5-flash-lite}
    volumes:
      - /path/to/docker/sncompanion/storage:/app/storage
      - /path/to/docker/sncompanion/logs:/app/logs
      - companions_data:/app/public/companions
    restart: unless-stopped

volumes:
  companions_data:
```

> **Why is `companions_data` a named volume?**
> Mapping an empty host folder directly onto `/app/public/companions` would hide the built-in companions (Lyra, The Boss, The Queen) on first boot. A named volume automatically copies the built-in companions from the image on first start while keeping any `.zip` companions you import later across updates.

5. Click **Deploy the stack**. Portainer will download the repository, build the image, and start the container on port `8443`.

---

### 🌐 Important: HTTPS for Microphone & Mobile Access

Modern browsers **block the microphone** on plain `http://` URLs (except `localhost`). To use voice input from phones, tablets, or remote browsers:

- **Use a Reverse Proxy or Tunnel with HTTPS** pointing to port `8443` of your server:
  - **Cloudflare Tunnel:** Add a Public Hostname (e.g., `ai.yourdomain.com`) → Service `HTTP` → `http://<server-ip>:8443`.
  - **Nginx Proxy Manager / Caddy / Traefik:** Proxy a subdomain to port `8443` with Let's Encrypt SSL enabled.
  - **Tailscale Serve (Private Network):** Run `tailscale serve --bg 8443` on the host for instant zero-config HTTPS inside your tailnet.
- **Always use a dedicated subdomain** (e.g. `https://ai.yourdomain.com`), **not** a subfolder path (`/companion/`), because the app and PWA Service Worker use root-relative API paths (`/api/...`).

---

## 🔑 Privacy & "Bring Your Own Key" (BYOK)

If you host this app for friends or public users, **leave `GEMINI_API_KEY` empty** in your Docker configuration:

1. Every first-time visitor is greeted by a **4-step Onboarding Wizard**.
2. Users enter **their own free Google Gemini API key** (created in 30 seconds at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)).
3. The key is stored **exclusively on the server per browser session** using an `HttpOnly` cookie (`sn_sid`) — it is never written to `localStorage`, URLs, or shared with other visitors.
4. Even without an API key, visitors can still explore all 32 companion roles and stream Station North Radio & TV.

---

## 💻 Running Without Docker (Bare Metal)

Requires **Node.js 18+** (optional: `ffmpeg` for Vivaldi/Firefox audio transcription and `python3` for `.zip` companion imports):

```bash
git clone https://github.com/StationNorthMedia/SNcompanion.git
cd SNcompanion
node server.js
```

Open `http://localhost:3000` (or `https://localhost:3443` if local `cert.pem` and `key.pem` exist).

---

## 📦 Modular Companion `.zip` Format

Every companion in `public/companions/<id>/` uses the exact same self-contained layout. You can create your own character, zip the folder, and import it directly in **Settings**:

```text
<id>/
├── companion.json      # Name, voice config, canvas size (1376x768), eye/mouth/fx anchors (px & %)
├── persona.md          # System prompt, personality, tone & rules
├── roles.json          # Texts, badges & demo scenarios for all 32 roles
├── preview.png         # Thumbnail for companion selector
├── base/
│   ├── avatar.png      # 16:9 default outfit (1376x768)
│   ├── avatar_portrait.png
│   └── background.webp
├── face/
│   ├── blink.png
│   └── viseme_1.png .. viseme_4.png
├── motion/ · fx/ · sfx/
└── wardrobe/
    └── persona_<role>.png  # Per-role outfits (falls back to base/avatar.png)
```

Validate all companion packages anytime with:
```bash
node tools/validate_companion.js
```

---

## 🗂️ Repository Structure

```text
├── server.js               # Lightweight Node.js HTTP/HTTPS entrypoint
├── Dockerfile & docker-compose.yml
├── src/
│   ├── routes/             # companions, capabilities, setup, memory, tasks, media, integrations
│   ├── services/           # cache_manager (SHA-256 TTS), session_keys (BYOK)
│   └── plugins/            # Modular plugins: jellyfin/, navidrome/, navigation/, websearch/, duns_lookup/, weather/, ical/, station_north_stream.js
├── data/
│   ├── station_north_lexicon.json
│   └── demo_seeds/         # Localized starter chats (de.json, en.json)
├── tools/                  # validate_companion.js, import_companion_zip.py, wardrobe_process.py
├── docs/screenshots/       # Desktop 16:9 & Mobile 9:16 documentation screenshots
└── public/
    ├── index.html · sw.js · manifest.json
    ├── css/ · js/ · locales/ · ui/ · roles/
    └── companions/         # Portable companion packages (lyra, the_boss, the_queen)
```

---

## 🤝 Contributing — Pull Requests & Ideas Welcome!

This is an open, actively growing **Project in Progress** — contributions of all kinds are warmly welcome! Whether you want to fix a bug, propose a new feature, or build an entire integration plugin for future releases, feel free to jump in:

- **🔌 New Plugins (`src/plugins/<name>/`):** Self-contained integrations (e.g. smart home, media servers, RSS/news, Home Assistant actions, shopping/to-do sync) are easy to add without touching core files.
- **🎭 Custom Companions & Personas:** Share new `.zip` companion packages, wardrobe sprites, or creative role prompts.
- **💡 Feature Ideas, UI Improvements & Bug Fixes:** Open an **Issue** to discuss ideas or submit a **Pull Request** directly.

### 🌟 Wanted Plugin Idea: D-U-N-S (Dun & Bradstreet) & Public Registry Lookup
We'd love to add a **`src/plugins/duns_lookup/`** plugin that can look up **D-U-N-S numbers**, company/branch structures, registered managing directors (*Geschäftsführer* / principals), and even public/government entities (including legal entity forms like GmbHs) via D&B Direct+ (BYOK) or open company registries. If you have ideas or experience with D&B / OpenCorporates / public registry APIs, please open an Issue or PR!

### How to Contribute
1. **Fork** this repository on GitHub.
2. Create a feature branch (`git checkout -b feat/my-plugin`).
3. Make and test your changes locally (`node --check server.js` & `node tools/validate_companion.js`).
4. **Open a Pull Request** against `main` with a short description of what it does — we review every PR before merging!

---

<p align="center">
  Built by <strong>Station North Media</strong> • <a href="LICENSE">MIT License</a>
</p>
