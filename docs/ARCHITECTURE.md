# Station North Companion – Architektur & ASCII-Übersicht

Diese Datei ist die zentrale Orientierungskarte für Code, Datenfluss, Rechte-Trennung und Plugins.

---

## 1. Projektbaum (Dateien & Zuständigkeiten)

```text
companion-demo/
├── Dockerfile & docker-compose.yml   # Zero-Dependency Node 20 Alpine + ffmpeg + python3
├── .env.example                      # SN_ADMIN_USER/PASSWORD, SN_SEED_DEMO_USERS, GEMINI_API_KEY
├── server.js                         # HTTP/HTTPS Server, Session-Gate (/api/*), /api/chat & /api/stt
│
├── src/
│   ├── services/
│   │   ├── user_store.js             # User-DB (storage/users.json), scrypt, HMAC-Cookies, .snprofile-Tokens
│   │   ├── task_scheduler.js         # Wiederkehrende Aufgaben & SSE-Erinnerungen
│   │   ├── cache_manager.js          # Cache-Verwaltung
│   │   └── session_keys.js           # Modell-Präferenz & anonyme Legacy-Session-Hilfen
│   │
│   ├── routes/
│   │   ├── auth.js                   # /api/auth/* (Login, Register, .snprofile-Login) & /api/admin/*
│   │   ├── integrations.js           # Zentraler Plugin-Router + Permission-Middleware (403) + Play-Dispatcher
│   │   ├── memory.js                 # Langzeit-Fakten pro User (facts_<userId>.json)
│   │   ├── tasks.js                  # Persistente Aufgaben pro User (sessionId = userId)
│   │   ├── media.js                  # Upload/Download angehängter Chat-Medien
│   │   ├── companions.js             # .zip Companion-Import & Auflistung
│   │   ├── capabilities.js           # API-Key Fähigkeitsprüfung
│   │   └── setup.js                  # Demo-Seeds & Setup-Status
│   │
│   └── plugins/                      # Jedes Plugin kapselt API, Chat-Kontext, Routen & Play-Action
│       ├── http_client.js            # SSRF-sicherer HTTP-Client & JSON-Helper
│       ├── station_north_stream.js   # Radio & TV Stream-Liste
│       ├── jellyfin/                 # Filme, Serien, Musikvideos (SortBy=DateCreated, MusicVideo, PLAY_JELLYFIN)
│       ├── navidrome/                # Subsonic Musiksuche & Streaming (PLAY_NAVIDROME)
│       ├── metube/                   # YouTube/Video Downloader, Queue, Stream-Proxy & User-Quota
│       ├── weather/                  # Frei: Open-Meteo Live-Wetter
│       ├── ical/                     # Frei: iCal / .ics Kalender-Feeds
│       ├── navigation/               # Frei: OpenStreetMap Routen & Adressen
│       ├── websearch/                # Frei: Websuche
│       └── duns_lookup/              # Frei: Firmensuche
│
├── public/
│   ├── index.html                    # Haupt-App (Sidebar-Header -> Konto-Button, Bühne, Footer, Modals)
│   ├── css/styles.css                # Nord Theme (--nord0 bis --nord14) + Landing- & Konto-Hub-Styles
│   └── js/
│       ├── auth_portal.js            # Onboarding-Startseite, Konto-Hub, Admin Control Plane, .snprofile v3
│       ├── companion.js              # Chat-Engine, Voice/STT/TTS, Szenen-Wechsel, user-gescopte localStorage
│       ├── sn_player.js              # Popup-Player für Radio, TV, Jellyfin & Navidrome inkl. Playlist-Queue
│       └── integrations_ui.js        # UI für Integrations-Settings & MeTube-Download-Manager
│
├── data/                             # Station North Lexikon & Demo-Seeds
└── tools/                            # Companion-ZIP-Importer, Wardrobe- & Lexikon-Tools
```

---

## 2. Datenfluss & Kapselung (Client-DOM vs. Server)

```text
+-----------------------------------------------------------------------------------+
|  BROWSER (Client-DOM, strikt pro User gekapselt: localStorage["sn_<userId>_*"])   |
|                                                                                   |
|  - sn_user_api_key   (BYOK Gemini Key — wird NIE auf dem Server gespeichert)      |
|  - sn_preferred_name (Wunsch-Anrede)                                              |
|  - sn_user_bio       ("Was soll der Companion über dich wissen?")                 |
|  - lyra_chat_sessions, lyra_companion_tasks, model, voice, active_companion       |
|                                                                                   |
|  ---> Sendet bei /api/chat & /api/stt:                                            |
|       Header: X-User-Api-Key, X-User-Preferred-Name, X-User-Bio + HttpOnly Cookie |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|  SERVER (Node.js, /app/storage/ — gebunden an req.authUser.id aus sn_session)     |
|                                                                                   |
|  1. Session-Gate (/api/*): Ohne Cookie -> 401 AUTH_REQUIRED                       |
|  2. BYOK-Prüfung: require_byok === true & kein X-User-Api-Key -> 403 BYOK_REQUIRED|
|  3. User-Isolation:                                                               |
|     - storage/users.json             (Accounts, Rollen, Permissions, Quota)       |
|     - storage/config/integrations.json[userId]                                    |
|     - storage/memory/facts_<userId>.json                                          |
|     - storage/tasks.json             (gefiltert nach sessionId === userId)        |
|     - storage/users/<username>/      (isolierte MeTube-Downloads & Quota)         |
+-----------------------------------------------------------------------------------+
```

---

## 3. `.snprofile` (USB-Stick-Schlüsselbund, Version 3)

- **Normale User (`wildcard` / `guest`):**
  - Export enthält: `username`, `recoveryToken` (`sn_pt_...`), `preferredName`, `userBio`, `apiKey`, `model`, `voice`, `activeCompanion`, `language`, `chatSessions` *(ohne `isDemo`-Chats)*, `tasks`.
  - Upload auf neuem Gerät: 1-Klick-Login über `POST /api/auth/login-profile` → alles wird in `sn_<userId>_*` wiederhergestellt.
- **Admin (`role === 'admin'`):**
  - Derselbe Export-Button packt zusätzlich `serverIntegrations` (Jellyfin, Navidrome, MeTube, HA, iCal, Wetter, Webhook) mit ein und stellt sie beim Upload auf einem neuen Server automatisch per `POST /api/admin/import-integrations` wieder her.

---

## 4. Rollen- & Rechte-Matrix

| Feature / Plugin | `wildcard` (Standard) | `guest` (Freigeschaltet) | `admin` (Root) |
| :--- | :---: | :---: | :---: |
| Wetter, iCal, Navi, Web, DUNS, Radio | ✅ Frei | ✅ Frei | ✅ Frei |
| Eigener Key Pflicht (`require_byok`) | ✅ Ja | ⚙️ Konfigurierbar | ❌ Optional (Server-Key Fallback) |
| Jellyfin (`perm_jellyfin_read`) | 🔒 403 | ⚙️ Konfigurierbar | ✅ Voll |
| Navidrome (`perm_navidrome_read`) | 🔒 403 | ⚙️ Konfigurierbar | ✅ Voll |
| MeTube (`perm_downloader_queue`) | 🔒 403 | ⚙️ Konfigurierbar | ✅ Voll |
| Server-Logs (`/api/logs`) & Admin-Panel | 🔒 403 | 🔒 403 | ✅ Voll |
