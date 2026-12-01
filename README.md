<p align="center">
  <img src="public/ui/sn_logo.png" alt="Station North Logo" width="140">
</p>

<h1 align="center">Station North — Visual Voice-First AI Companion</h1>

<p align="center">
  <strong>An embodied, voice-first AI companion workspace with 31 dynamic outfits, live lip-sync, neural TTS, multimodal uploads, integrated live Radio/TV with audio ducking, and 1-click <code>.zip</code> companion imports.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Docker-Ready%20(Alpine%20%2B%20FFmpeg)-2496ED?logo=docker&logoColor=white" alt="Docker Ready">
  <img src="https://img.shields.io/badge/Backend-Zero--Dependency%20Node.js-68a063?logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Privacy-BYOK%20Per--Session%20Cookies-a3be8c" alt="BYOK Privacy">
  <img src="https://img.shields.io/badge/Companions-Modular%20.zip%20Packages-b48ead" alt="Modular Companions">
</p>

---

## 👥 Meet the Built-in Companions

Each companion has a unique voice, personality (`persona.md`), custom facial anchors (eyes, mouth visemes, signature effects like The Boss's glowing cigarette & pixel smoke), and **31 thematic outfits** that switch automatically based on what you talk about.

| **Lyra** | **The Boss** | **The Queen (Faith)** |
| :---: | :---: | :---: |
| <img src="public/companions/lyra/preview.png" width="220" alt="Lyra"> | <img src="public/companions/the_boss/preview.png" width="220" alt="The Boss"> | <img src="public/companions/the_queen/preview.png" width="220" alt="The Queen"> |
| *Warm, versatile AI companion* | *Ruhrpott Patron & Grid Architect* | *Voice & Soul of Station North* |
| <img src="public/companions/lyra/wardrobe/persona_chef.png" width="220" alt="Lyra Chef"> | <img src="public/companions/the_boss/wardrobe/persona_mechanic.png" width="220" alt="Boss Mechanic"> | <img src="public/companions/the_queen/wardrobe/persona_gamer.png" width="220" alt="Queen Gamer"> |

---

## ✨ What This App Can Do

- **🎭 31 Dynamic Roles & Wardrobes:** Ask about cooking, car repairs, contracts, coding, medicine, or music — your companion automatically changes clothes and background to match.
- **🎙️ Universal Voice Input (Works in Chrome, Vivaldi, Firefox & Mobile):**
  - Uses native browser `SpeechRecognition` where available (e.g., Android Chrome).
  - Automatically falls back to direct microphone recording (`MediaRecorder` → `ffmpeg` 16 kHz WAV → Gemini STT) on browsers without Google Speech (such as Vivaldi or Firefox on Linux).
- **🔊 Neural Cloud TTS + SHA-256 Cache:** Sentence-by-sentence voice output with real-time mouth visemes, blinking, breathing, and server-side audio caching (`storage/cache/tts/`) to save API credits.
- **📻 Station North Live Radio & TV Pop-up:** Say or type *"Mach Musik an"*, *"Mach Fernseher an"*, or *"Mach Musik aus"* to open a draggable, minimizable live Radio/TV player (`play.m3u` HLS + MP3) with **automatic audio ducking** whenever you speak or the companion replies.
- **➕ Multimodal Uploads:** Attach images (`PNG`, `JPG`, `WEBP`) or audio files (`MP3`, `WAV`, `OGG`) directly in the chat bar.
- **🧠 Long-Term Memory & Proactive Tasks:** Remembers user facts (`storage/memory/`) and triggers scheduled reminders with voice alerts.
- **📦 1-Click Companion `.zip` Import:** Upload new custom companions directly in **Settings** (bottom of the left sidebar `☰`).

---

## 🐳 Quick Start with Docker (Recommended)

You don't need Node.js, FFmpeg, or Python installed on your host — the Docker image bundles everything automatically.

### Option A: Docker Compose (CLI)

```bash
git clone https://github.com/StationNorthMedia/SNcompanion.git
cd SNcompanion
docker compose up -d --build
```

Then open **`http://localhost:8443`** (or `http://<your-server-ip>:8443`).

### Option B: Portainer Stack (Copy & Paste)

1. In Portainer, go to **Stacks → Add stack** and choose **Web editor** (or **Repository** pointing to `https://github.com/StationNorthMedia/SNcompanion.git`).
2. Paste this stack:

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
      - /home/plex/Docker/sncompanion/storage:/app/storage
      - /home/plex/Docker/sncompanion/logs:/app/logs
      - companions_data:/app/public/companions
    restart: unless-stopped

volumes:
  companions_data:
```

3. Click **Deploy the stack**.

> [!IMPORTANT]
> **Microphone requires HTTPS (unless on `localhost`)**:
> Browsers block microphone access over plain `http://` on LAN/Internet IPs. Put this container behind **Cloudflare Tunnel**, **Nginx Proxy Manager**, **Caddy**, or **Tailscale Serve** (`tailscale serve --bg 8443`) so users access it via `https://`.
> Also, use a **subdomain** (e.g., `https://ai.yourdomain.com`), not a subfolder (`/companion/`).

---

## 🔑 Privacy & "Bring Your Own Key" (BYOK)

If you host this app publicly for friends or users, **leave `GEMINI_API_KEY` empty** in your Docker configuration:

1. Every new visitor gets a **4-step Onboarding Wizard** on first visit.
2. Users enter **their own free Gemini API key** (created in 30 seconds at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)).
3. The key is stored **strictly server-side per browser session** via an `HttpOnly` cookie (`sn_sid`) — it is never exposed in `localStorage`, URLs, or shared between users.
4. Even without an API key, visitors can test all 31 companion roles and Station North Radio & TV.

---

## 💻 Running Without Docker (Bare Metal)

Requires **Node.js 18+** (optional: `ffmpeg` for Vivaldi/Firefox STT and `python3` for `.zip` companion imports):

```bash
git clone https://github.com/StationNorthMedia/SNcompanion.git
cd SNcompanion
node server.js
```

Open `http://localhost:3000` (or `https://localhost:3443` if local `cert.pem`/`key.pem` are present).

---

## 📦 Modular Companion `.zip` Format

Every companion in `public/companions/<id>/` follows the exact same portable structure (ready to zip and import via **Settings → Import Companion `.zip`**):

```text
<id>/
├── companion.json      # Name, voice config, canvas size (1376x768), eye/mouth/fx anchors (px & %)
├── persona.md          # System prompt, personality, tone & rules
├── roles.json          # Texts, badges & demo scenarios for all 31 roles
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

Validate all installed companion packages anytime with:
```bash
node tools/validate_companion.js
```

---

## 🗂️ Repository Structure

```text
├── server.js               # Lightweight Node.js HTTP/HTTPS entrypoint
├── Dockerfile & docker-compose.yml
├── src/
│   ├── routes/             # companions, capabilities, setup, memory, tasks, media
│   ├── services/           # cache_manager (SHA-256 TTS), session_keys (BYOK)
│   └── plugins/            # station_north_stream (play.m3u parser)
├── data/
│   ├── station_north_lexicon.json
│   └── demo_seeds/         # Localized starter chats (de.json, en.json)
├── tools/                  # validate_companion.js, import_companion_zip.py, wardrobe_process.py
└── public/
    ├── index.html · sw.js · manifest.json
    ├── css/ · js/ · locales/ · ui/ · roles/
    └── companions/         # Portable companion packages (lyra, the_boss, the_queen)
```

---

<p align="center">
  Built by <strong>Station North Media</strong> • <a href="LICENSE">MIT License</a>
</p>
