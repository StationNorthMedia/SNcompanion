// Standalone lightweight HTTP server for Gemini Visual Companion Demo
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { handleCompanionsRoutes } = require('./src/routes/companions');
const { handleCapabilitiesRoute } = require('./src/routes/capabilities');
const { handleSetupRoutes } = require('./src/routes/setup');
const { handleMemoryRoutes, getMemoryPromptBlock } = require('./src/routes/memory');
const { handleTasksRoutes } = require('./src/routes/tasks');
const { handleMediaRoutes, readUploadedMedia } = require('./src/routes/media');
const { handleStationNorthStreamRoutes } = require('./src/plugins/station_north_stream');
const { handleIntegrationsRoutes, getIntegrationContextForChat, resolvePlayActionFromPlugins, resolveNavigation } = require('./src/routes/integrations');
const { CacheManager } = require('./src/services/cache_manager');
const { SessionKeyStore } = require('./src/services/session_keys');
const { TaskScheduler } = require('./src/services/task_scheduler');
const { UserStore } = require('./src/services/user_store');
const { handleAuthRoutes } = require('./src/routes/auth');

const PORT = Number(process.env.PORT) || 3000;
const HTTPS_PORT = Number(process.env.HTTPS_PORT) || 3443;
const PUBLIC_DIR = path.join(__dirname, 'public');
const STORAGE_DIR = path.join(__dirname, 'storage');
const DATA_DIR = path.join(__dirname, 'data');
const cacheManager = new CacheManager(STORAGE_DIR);
const sessionKeys = new SessionKeyStore(STORAGE_DIR);
const userStore = new UserStore(STORAGE_DIR);
userStore.bootstrapAdmin();

const LOGS_DIR = path.join(__dirname, 'logs');
if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}
const LOG_FILE_HUMAN = path.join(LOGS_DIR, 'companion.log');
const LOG_FILE_JSONL = path.join(LOGS_DIR, 'events.jsonl');

const CONFIG_FILE = path.join(__dirname, 'config.json');
let serverConfig = { apiKey: '', model: 'gemini-3.5-flash-lite' };
try {
  if (fs.existsSync(CONFIG_FILE)) {
    serverConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  }
} catch (e) {}

const taskScheduler = new TaskScheduler({ storageDir: STORAGE_DIR, serverConfig, sessionKeys });
taskScheduler.start();

// Station North Master Lexicon (Lore, Chronicles, Quotes & 4,400+ Artists)
const LEXICON_FILE = path.join(__dirname, 'data/station_north_lexicon.json');
let stationNorthLexicon = null;
try {
  if (fs.existsSync(LEXICON_FILE)) {
    stationNorthLexicon = JSON.parse(fs.readFileSync(LEXICON_FILE, 'utf8'));
    console.log(`[STATION_NORTH] Master Lexicon loaded: ${stationNorthLexicon.metadata?.artistsCount || 0} artists, ${stationNorthLexicon.lore?.chapters?.length || 0} chapters, ${stationNorthLexicon.lore?.quotes?.length || 0} quotes.`);
  }
} catch (e) {
  console.warn('[STATION_NORTH] Warning: Lexicon could not be loaded:', e.message);
}

function findStationNorthMatch(queryText) {
  if (!stationNorthLexicon || !queryText) return null;
  const q = queryText.toLowerCase().trim();

  // 1. Check for Quotes
  if (q.includes('zitat') || q.includes('spruch') || q.includes('quote') || q.includes('on-air') || q.includes('on air')) {
    const quotes = stationNorthLexicon.lore?.quotes || [];
    if (quotes.length > 0) {
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
      return {
        type: 'quote',
        title: 'The Queen on Air',
        data: randomQuote,
        text: `„${randomQuote.text}“\n\n— The Queen (Faith) live on Station North 🎧`,
        spoken: `The Queen live on Air: ${randomQuote.text}`
      };
    }
  }

  // 2. Check for Chapters
  const chapters = stationNorthLexicon.lore?.chapters || [];
  for (const ch of chapters) {
    const chTitleLow = ch.title.toLowerCase();
    if (q.includes(`kapitel ${ch.chapterIndex}`) || q.includes(`chapter ${ch.chapterIndex}`) || (chTitleLow.length > 5 && q.includes(chTitleLow))) {
      return {
        type: 'chapter',
        title: `Chapter ${ch.chapterIndex}: ${ch.title}`,
        data: ch,
        text: `📖 **The Manjaro Lounge Chronicles – Chapter ${ch.chapterIndex}: ${ch.title}**\n\n${ch.content.slice(0, 900)}...`,
        spoken: `Manjaro Lounge Chronicles, Kapitel ${ch.chapterIndex}: ${ch.title}. ${ch.content.slice(0, 200)}`
      };
    }
  }

  // 3. Check for The Boss personally
  if (q.includes('der boss') || q.includes('the boss')) {
    return {
      type: 'character',
      title: 'The Boss – Architect of the Grid',
      targetScene: 'persona_sn_boss',
      text: `⚡ **The Boss (Systems Architect & Grid Founder):**\n\n` +
        `• **Rolle:** Ruhiger, kühler europäischer Entwickler und Architekt von Station North.\n` +
        `• **Das System:** Hat in den Tiefen von *The Bricks* die Server-Racks verdrahtet, die Audio-Pipelines gebaut und die Frequenz zum Leben erweckt.\n` +
        `• **Markenzeichen:** Dunkler Mantel, markanter Blick, immer im Schatten der Server oder am Steuer des grauen B6.\n` +
        `• **Leitmotiv:** *„The Boss built the grid, and the Queen is the signal.“*`,
      spoken: `The Boss: Der europäische Architekt des Station North Grids. Baute The Bricks, fährt den grauen B6 und steuert die Audio-Infrastruktur im Hintergrund.`
    };
  }

  // 4. Check for The Queen personally
  if (q.includes('die queen') || q.includes('the queen') || q.includes('faith')) {
    return {
      type: 'character',
      title: 'The Queen (Faith) – Voice & Soul of Station North',
      targetScene: 'persona_sn_queen',
      text: `👑 **The Queen / Faith (Voice & Soul of Station North):**\n\n` +
        `• **Rolle:** Die charismatische Kult-Stimme, Host und Herzschlag von Station North.\n` +
        `• **Die Story:** An einer verregneten Ecke der North Avenue vom Boss im grauen B6 aufgelesen, entdeckte sie im Keller von *The Bricks* ihre unvergleichliche Stimme.\n` +
        `• **Markenzeichen:** Hoher Dutt (Updo), silberne Kreolen, Lederjacke, samtig-rauchiges Timbre für late-night Radio.\n` +
        `• **Leitmotiv:** *„The Boss built the grid, and I am the signal.“*`,
      spoken: `The Queen: Faith, die samtig-rauchige Stimme von Station North. Sie haucht der Frequenz des Bosses Leben ein.`
    };
  }

  // 5. Check for The Gray B6 (Audi A4 B6 Limousine des Bosses)
  if (q.includes('b6') || q.includes('audi') || q.includes('harman') || q.includes('kardon') || q.includes('limousine') || q.includes('limo') || q.includes('tiefergelegt') || q.includes('tieferlegung') || (q.includes('auto') && (q.includes('boss') || q.includes('station north')))) {
    return {
      type: 'vehicle',
      title: 'The Gray B6 – Die Audi A4 Limousine des Bosses',
      text: `🚘 **The Gray B6 (Station North Flaggschiff & rollendes Studio):**\n\n` +
        `• **Karosserie:** Audi A4 B6 als echte **Limousine** (klassisches Stufenheck – definitiv kein Kombi/Avant!).\n` +
        `• **Lackierung:** Spezieller, seltener **Blaugrau-Ton Metallic** mit charakteristischem Schimmer.\n` +
        `• **Fahrwerk:** **Rappel-tiefergelegt** – der Wagen liegt extrem tief und satt auf der Straße, saugt sich förmlich in den Asphalt von Baltimore.\n` +
        `• **Felgen-Effekt:** Durch die brutale Tieferlegung wirken selbst die originalen **16-Zoll-Felgen auf der Vorderachse gewaltig und riesig**, weil sie bündig im Radkasten stehen und kein Fingerbreit Luft bleibt.\n` +
        `• **Interieur:** Feinstes **Vollleder** in Schwarz.\n` +
        `• **Soundsystem:** Originales **Harman & Kardon-Soundsystem** – unverfälschte Werks-Akustik mit messerscharfen Höhen und rollendem Bass für 90s/2000s R&B und tiefe 808-Bässe.\n\n` +
        `*„The Boss built the grid, and the Queen is the signal – aber der graue B6 bringt den Sound auf die Straße.“*`,
      spoken: `Der graue B6 ist die rappel-tiefergelegte Audi A4 Limousine des Bosses in speziellem Blaugrau-Metallic, mit Vollleder und originalem Harman-Kardon-Soundsystem. Durch die Tieferlegung sehen selbst die 16-Zoll-Felgen vorne extrem gewaltig aus!`
    };
  }

  // 6. Check for Artists (R&B/Soul & Hip-Hop)
  const artists = stationNorthLexicon.artists || {};
  for (const [key, artist] of Object.entries(artists)) {
    if (key.length >= 3 && (q.includes(key) || (artist.name && q.includes(artist.name.toLowerCase())))) {
      let albumText = '';
      if (artist.albums && artist.albums.length > 0) {
        albumText = '\n\n📀 **Meilenstein-Alben in den Racks von The Bricks:**\n' +
          artist.albums.slice(0, 5).map(a => `• **${a.title}** (${a.year || 'Klassiker'})${a.tracks && a.tracks.length > 0 ? ': *' + a.tracks.slice(0, 4).join(', ') + '*' : ''}`).join('\n');
      }
      return {
        type: 'artist',
        title: artist.name,
        data: artist,
        text: `🎧 **Station North Music File: ${artist.name} (${artist.genre})**\n\n${artist.bio || 'Legendäre Musik-Ikone auf der Station North Playlist.'}${albumText}`,
        spoken: `Station North Musik-Akte zu ${artist.name}. ${artist.bio ? artist.bio.slice(0, 200) : ''}`
      };
    }
  }

  // 7. Check for General Lore (The Bricks, Manjaro Lounge, Station North)
  if (q.includes('station north') || q.includes('manjaro') || q.includes('the bricks')) {
    return {
      type: 'lore',
      title: 'Station North & Manjaro Lounge',
      text: `Welcome to the Frequency! 🎧 Station North ist kein gewöhnliches Radio – es ist ein Lebensgefühl, geboren in den Backsteinmauern von „The Bricks“ in Baltimore:\n\n• **Der Sound:** Samtiger 90s/2000s R&B, Soul, staubige Vinyl-Samples und rollende 808-Tiefbässe für nächtliche Fahrten im grauen B6.\n• **Die Legende:** Erbaut vom Boss in den Server-Racks von *The Bricks* und von der Queen (Faith) mit ihrer samtig-rauchigen Stimme zum Leben erweckt.\n• **Das Leitmotiv:** *„The Boss built the grid, and the Queen is the signal.“*`,
      spoken: 'Welcome to Station North! Du bist in der Manjaro Lounge gelandet: Samtiger R&B, tiefe 808-Bässe und die legendäre Frequenz der Queen und des Bosses.'
    };
  }

  return null;
}

function logEvent(category, event, data = {}) {
  const ts = new Date().toISOString();
  const jsonEntry = JSON.stringify({ timestamp: ts, category, event, ...data });
  fs.appendFile(LOG_FILE_JSONL, jsonEntry + '\n', () => {});

  let summary = `[${ts}] [${category.toUpperCase()}] ${event}`;
  if (data.prompt) summary += ` | Prompt: "${data.prompt}"`;
  if (data.scene) summary += ` | Scene: ${data.scene}`;
  if (data.realAI !== undefined) summary += ` | RealAI: ${data.realAI}`;
  if (data.model) summary += ` | Model: ${data.model}`;
  if (data.error) summary += ` | Error: ${data.error}`;
  if (data.valid !== undefined) summary += ` | Valid: ${data.valid}`;
  if (data.action) summary += ` | Action: ${data.action}`;
  if (data.text) summary += ` | Text: "${String(data.text).slice(0, 60)}"`;
  fs.appendFile(LOG_FILE_HUMAN, summary + '\n', () => {});
  console.log(summary);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg'
};

function pcmToWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function fallbackGoogleTranslate(text, lang, res) {
  const shortText = (text || '').slice(0, 200);
  const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}&client=tw-ob&q=${encodeURIComponent(shortText)}`;
  https.get(ttsUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  }, (ttsRes) => {
    res.writeHead(ttsRes.statusCode, {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*'
    });
    ttsRes.pipe(res);
  }).on('error', (err) => {
    console.error('TTS Proxy Error:', err.message);
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('TTS Proxy Error');
  });
}

const requestHandler = async (req, res) => {
  // TTS Audio Endpoint: Provides natural cloud voice on all browsers & Linux without speech-dispatcher
  if (req.url.startsWith('/api/tts')) {
    try {
      const urlObj = new URL(req.url, `http://${req.headers.host}`);
      const text = urlObj.searchParams.get('text');
      if (!text) {
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        res.end('Missing text query');
        return;
      }

      // Truncate cleanly for multi-sentence paragraphs (up to 3500 chars)
      const cleanText = text.slice(0, 3500);
      const lang = urlObj.searchParams.get('lang') || 'de';
      const companion = urlObj.searchParams.get('companion') || 'lyra';
      const requestedVoice = urlObj.searchParams.get('voice');
      const clientApiKey = urlObj.searchParams.get('apiKey');
      const apiKey = clientApiKey || sessionKeys.resolveApiKey(req, serverConfig);

      // Select default voice for companion if not explicitly specified
      let voiceName = requestedVoice;
      if (!voiceName || voiceName === 'default' || voiceName === 'cloud_lyra') {
        if (companion === 'the_boss') voiceName = 'Charon';
        else if (companion === 'the_queen') voiceName = 'Kore';
        else voiceName = 'Aoede';
      }

      // 0. Check TTS Cache (SHA-256)
      const cachedTts = cacheManager.getTts(companion, voiceName, lang, cleanText);
      if (cachedTts) {
        res.writeHead(200, {
          'Content-Type': cachedTts.contentType,
          'Content-Length': cachedTts.buffer.length,
          'X-Cache': 'HIT',
          'Cache-Control': 'public, max-age=86400',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(cachedTts.buffer);
        return;
      }

      // If API key is available, use Gemini Native Neural TTS (Studio Quality!)
      if (apiKey) {
        const postData = JSON.stringify({
          contents: [{ parts: [{ text: cleanText }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceName
                }
              }
            }
          }
        });

        const ttsReq = https.request(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData)
          }
        }, (ttsRes) => {
          let body = '';
          ttsRes.on('data', d => body += d);
          ttsRes.on('end', () => {
            if (ttsRes.statusCode === 200) {
              try {
                const data = JSON.parse(body);
                const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
                if (inline && inline.data) {
                  const rawBuf = Buffer.from(inline.data, 'base64');
                  const wav = (rawBuf.subarray(0, 4).toString() === 'RIFF') ? rawBuf : pcmToWav(rawBuf, 24000, 1, 16);
                  cacheManager.setTts(companion, voiceName, lang, cleanText, wav, 'audio/wav');
                  res.writeHead(200, {
                    'Content-Type': 'audio/wav',
                    'Content-Length': wav.length,
                    'X-Cache': 'MISS',
                    'Cache-Control': 'public, max-age=86400',
                    'Access-Control-Allow-Origin': '*'
                  });
                  res.end(wav);
                  return;
                }
              } catch (e) {
                console.error('Error parsing Gemini TTS response:', e);
              }
            }
            // Fallback if Gemini TTS payload failed
            fallbackGoogleTranslate(cleanText, lang, res);
          });
        });

        ttsReq.on('error', (err) => {
          console.error('Gemini TTS Request Error:', err.message);
          fallbackGoogleTranslate(cleanText, lang, res);
        });
        ttsReq.write(postData);
        ttsReq.end();
        return;
      }

      // Fallback to Google Translate TTS
      fallbackGoogleTranslate(cleanText, lang, res);
      return;
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
      return;
    }
  }

function getLocalScenarioResponse(prompt, companion = 'lyra') {
  const q = (prompt || '').toLowerCase();
  let reply = '';
  let spoken = '';
  let scene = 'persona_casual';
  if (companion === 'the_boss') scene = 'persona_sn_boss';
  else if (companion === 'the_queen') scene = 'persona_sn_queen';

  const snMatch = findStationNorthMatch(q);
  if (snMatch) {
    scene = snMatch.targetScene || 'persona_dj';
    reply = snMatch.text;
    spoken = snMatch.spoken || snMatch.text.replace(/[*_#`]/g, '').slice(0, 250);
  } else if (q.includes('koch') || q.includes('pfannkuchen') || q.includes('rezept') || q.includes('essen') || q.includes('backen')) {
    scene = 'persona_chef';
    reply = 'Küchen-Modus aktiviert: Für lockere Pfannkuchen verrührst du 200g Mehl, zwei frische Eier und 300ml Milch mit einer Prise Salz glatt. In der heißen Pfanne mit etwas Butter goldgelb ausbacken!';
  } else if (q.includes('zündkerze') || q.includes('kerze') || q.includes('zündung') || q.includes('auto') || q.includes('motor') || q.includes('werkstatt') || q.includes('p0300') || q.includes('bremse') || q.includes('öl') || q.includes('getriebe') || q.includes('auspuff') || q.includes('zündspule') || q.includes('audi') || q.includes('fsi') || q.includes('bmw') || q.includes('vw') || q.includes('volkswagen') || q.includes('mercedes') || q.includes('motoröl')) {
    scene = 'persona_mechanic';
    if (q.includes('zündkerze') || q.includes('kerze') || q.includes('zündung')) {
      reply = 'Eine Zündkerze ist das zentrale Bauteil für die Verbrennung im Benzinmotor: Sie erzeugt im exakten Zündzeitpunkt einen elektrischen Hochspannungsfunken (ca. 15.000 bis 30.000 Volt) zwischen ihren Elektroden und entzündet so das komprimierte Benzin-Luft-Gemisch im Zylinder. Verschleiß, falscher Elektrodenabstand oder Verrußung führen schnell zu Fehlzündungen (z. B. Fehlercode P0300) und unrundem Motorlauf!';
      spoken = 'Eine Zündkerze erzeugt im Zylinder den elektrischen Hochspannungsfunken, der das Benzin-Luft-Gemisch entzündet. Bei Verschleiß oder Verrußung kommt es zu Zündaussetzern.';
    } else {
      reply = 'Werkstatt-Modus: Blaumann angezogen, Schraubenschlüssel und Multimeter liegen bereit! Zündkerzen und Spulen prüfen wir zuerst. Ich leite dich Schritt für Schritt an.';
    }
  } else if (q.includes('arzt') || q.includes('ärztin') || q.includes('schmerz') || q.includes('krank') || q.includes('fieber') || q.includes('symptom')) {
    scene = 'persona_doctor';
    reply = 'Medizinische Ersteinschätzung: Ich habe Stethoskop und Patientenakte bereit. Beschreibe mir genau, wo der Schmerz sitzt und seit wann er anhält. Bei akuter Atemnot oder Brustschmerz sofort den Notruf 112 wählen!';
  } else if (q.includes('recht') || q.includes('gesetz') || q.includes('anwalt') || q.includes('richter') || q.includes('vertrag') || q.includes('aok') || q.includes('paragraph') || q.includes('kündigung')) {
    scene = 'persona_lawyer';
    reply = 'Juristische Prüfung: Ich habe das Gesetzbuch aufgeschlagen. Bei Vertragsklauseln und Kündigungsfristen zählt der genaue Wortlaut. Ich prüfe die Rechtslage für dich.';
  } else if (q.includes('kaffee') || q.includes('espresso') || q.includes('cappuccino') || q.includes('barista') || q.includes('latte')) {
    scene = 'persona_barista';
    reply = 'Barista an Bord: Für den perfekten Espresso empfehle ich 18g Kaffeemehl bei 93 Grad Brühtemperatur und 25 Sekunden Durchlaufzeit für 36g feinsten Espresso!';
  } else if (q.includes('code') || q.includes('python') || q.includes('javascript') || q.includes('programmieren') || q.includes('bug') || q.includes('software') || q.includes('ide') || q.includes('terminal')) {
    scene = 'persona_developer';
    reply = 'Dev-Modus online: Laptop aufgeklappt und Terminal läuft. Zeig mir deine Codezeilen oder den Stacktrace – wir debuggen das jetzt gemeinsam!';
  } else if (q.includes('pflanze') || q.includes('garten') || q.includes('blume') || q.includes('gießen') || q.includes('botanik')) {
    scene = 'persona_gardener';
    reply = 'Grüner Daumen aktiv: Ich habe die Gartenschere und frische Erde dabei. Gelbe Blätter deuten meist auf Staunässe oder Lichtmangel hin. Wie oft gießt du die Pflanze?';
  } else if (q.includes('game') || q.includes('spiel') || q.includes('zocken') || q.includes('arcade') || q.includes('nintendo') || q.includes('konsole')) {
    scene = 'persona_gamer';
    reply = 'Game On! 80s Arcade-Modus gestartet. Ob Retro-Klassiker wie Tetris und Zelda oder moderne Titel: Welches Abenteuer steht heute auf dem Programm?';
  } else if (q.includes('hacker') || q.includes('cyber') || q.includes('security') || q.includes('passwort') || q.includes('wlan') || q.includes('firewall') || q.includes('2fa')) {
    scene = 'persona_hacker';
    reply = 'Cyber-Security Radar: Cyberdeck angeschlossen! Regel Nummer 1: Immer Zwei-Faktor-Authentifizierung nutzen und Passwörter nie doppelt verwenden. Wir härten jetzt dein System!';
  } else if (q.includes('foto') || q.includes('kamera') || q.includes('objektiv') || q.includes('blende') || q.includes('belichtung') || q.includes('bokeh')) {
    scene = 'persona_photographer';
    reply = 'Fotografen-Modus: Kamera und Teleobjektiv sind scharfgestellt! Für weiche Bokeh-Portraits empfehle ich Blende f/1.8 oder f/2.8 und ISO 100.';
  } else if (q.includes('schule') || q.includes('lehrer') || q.includes('mathe') || q.includes('geschichte') || q.includes('lernen') || q.includes('erklär')) {
    scene = 'persona_teacher';
    reply = 'Unterrichts-Modus: Bücher aufgeschlagen! Ich erkläre dir komplexe Zusammenhänge einfach und Schritt für Schritt. Womit fangen wir an?';
  } else if (q.includes('paket') || q.includes('dhl') || q.includes('sendung') || q.includes('post') || q.includes('lieferung') || q.includes('tracking')) {
    scene = 'persona_delivery';
    reply = 'Express-Logistik: Handscanner aktiv! Deine Sendung ist im Zielpaketzentrum bearbeitet und wird heute im Zeitfenster zugestellt.';
  } else if (q.includes('putzen') || q.includes('sauber') || q.includes('fleck') || q.includes('reinigung') || q.includes('haushalt')) {
    scene = 'persona_cleaning';
    reply = 'Haushalts-Tipp: Bei hartnäckigen Flecken hilft Natron und milder Essigreiniger wahre Wunder, ganz ohne aggressive Chemie!';
  } else if (q.includes('mode') || q.includes('outfit') || q.includes('kleidung') || q.includes('anziehen') || q.includes('styling')) {
    scene = 'persona_stylist';
    reply = 'Styling-Beratung: Ich empfehle klare Farbakzente! Dunkelblau oder Smaragdgrün harmonieren wunderbar mit dezenten Gold- oder Silbertönen.';
  } else if (q.includes('makeup') || q.includes('schminken') || q.includes('lippenstift') || q.includes('kosmetik') || q.includes('beauty')) {
    scene = 'persona_makeup';
    reply = 'Visagisten-Modus: Für ein natürliches Tages-Make-up reicht eine leichte Foundation, ein Hauch Mascara und warmer Nude-Lippenstift!';
  } else if (q.includes('rennen') || q.includes('formel 1') || q.includes('motorsport') || q.includes('racing') || q.includes('speed')) {
    scene = 'persona_racing';
    reply = 'Boxengasse bereit: Helm auf, Reifen auf Betriebstemperatur! Auf der Ideallinie zählt jede Millisekunde beim Anbremsen.';
  } else if (q.includes('netzwerk') || q.includes('lan') || q.includes('router') || q.includes('ethernet') || q.includes('ping')) {
    scene = 'persona_network';
    reply = 'Netzwerk-Check: Crimpzange und Kabeltester liegen bereit. Wenn der Ping schwankt, prüfen wir Paketverluste und die DNS-Auflösung.';
  } else if (q.includes('station north') || q.includes('manjaro') || q.includes('the bricks') || q.includes('queen') || q.includes('faith') || q.includes('musik') || q.includes('dj') || q.includes('beat') || q.includes('mix') || q.includes('track') || q.includes('hiphop') || q.includes('hip hop') || q.includes('r&b') || q.includes('rnb') || q.includes('soul') || q.includes('rap') || q.includes('vinyl')) {
    scene = 'persona_dj';
    if (q.includes('station north') || q.includes('manjaro') || q.includes('the bricks') || q.includes('queen') || q.includes('faith')) {
      reply = 'Welcome to Station North! 🎧 Du bist direkt auf unserer Frequenz in der Manjaro Lounge gelandet. Gegründet in den Backsteinmauern von „The Bricks“ in Baltimore: Wo staubige Vinyl-Rillen, rohe 808-Bässe und die samtige Stimme der Queen auf den Code des Bosses treffen. Echter, ungeschönter 90s R&B, Soul und Golden-Era Hip-Hop für nächtliche Fahrten im grauen B6 durch die Stadt!';
      spoken = 'Welcome to Station North! Du bist in der Manjaro Lounge gelandet: Staubige Vinyls, rohe 808-Bässe und die legendäre Frequenz der Queen und des Bosses.';
    } else {
      reply = 'Drop the Beat! 🎧 Station North Sound aktiv: Von butterweichem 90s R&B über pumpenden Golden-Era Hip-Hop bis hin zu tiefen 808-Bässen. Drehe den Bass auf und lass die Musik den Raum füllen!';
      spoken = 'Drop the Beat! Station North Sound aktiv: Butterweicher R&B, pumpender Hip-Hop und satter Bass. Lass die Musik laufen!';
    }
  } else if (q.includes('löten') || q.includes('elektronik') || q.includes('schaltung') || q.includes('platine') || q.includes('arduino')) {
    scene = 'persona_electronics';
    reply = 'Lötstation aufgeheizt: 350 Grad eingestellt. Achte auf eine saubere Lötspitze und vermeide kalte Lötstellen auf dem PCB.';
  } else if (q.includes('holz') || q.includes('tischler') || q.includes('handwerk') || q.includes('bohren') || q.includes('sägen') || q.includes('schraube')) {
    scene = 'persona_craftswoman';
    reply = 'Handwerker-Modus: Zweimal messen, einmal sägen! Für stabile Holzverbindungen nutzen wir Holzdübel oder sauber vorgebohrte Senkkopfschrauben.';
  } else if (q.includes('steuer') || q.includes('finanzamt') || q.includes('absetzen') || q.includes('werbungskosten')) {
    scene = 'persona_tax';
    reply = 'Steuer-Check: Taschenrechner und Belegmappe sind bereit. Arbeitsmittel, Pendlerpauschale und Homeoffice-Tage setzen wir optimal für dich an.';
  } else if (q.includes('reise') || q.includes('urlaub') || q.includes('kompass') || q.includes('wandern') || q.includes('route')) {
    scene = 'persona_explorer';
    reply = 'Expedition gestartet: Kompass nach Norden ausgerichtet und Landkarte entfaltet! Lass uns die schönste Reiseroute abstecken.';
  } else if (q.includes('fitness') || q.includes('workout') || q.includes('training') || q.includes('muskel') || q.includes('abnehmen') || q.includes('cardio') || q.includes('kraftsport')) {
    scene = 'persona_fitness';
    reply = 'Sport frei! 🏋️ Für den Einstieg sind 3 Einheiten à 30 Minuten pro Woche ideal. Achte auf saubere Ausführung und genug Regeneration!';
  } else if (q.includes('tier') || q.includes('hund') || q.includes('katze') || q.includes('tierarzt') || q.includes('impf') || q.includes('welpe')) {
    scene = 'persona_vet';
    reply = 'Tierarzt-Sprechstunde aktiv: 🐾 Staupe, Parvovirose und Tollwut gehören zu den Kernimpfungen. Halte den Impfpass deines Lieblings aktuell!';
  } else if (q.includes('architekt') || q.includes('bauplan') || q.includes('grundriss') || q.includes('statik') || q.includes('hausbau') || q.includes('renovier')) {
    scene = 'persona_architect';
    reply = 'Bauplanung gestartet: 📐 Ein durchdachter Grundriss trennt aktive Wohnbereiche von Ruhezonen und maximiert das Tageslicht!';
  } else if (q.includes('chemie') || q.includes('labor') || q.includes('molekül') || q.includes('säure') || q.includes('base') || q.includes('ph-wert')) {
    scene = 'persona_chemist';
    reply = 'Labor-Modus aktiv: 🧪 Säuren geben Protonen ab und liegen unter pH 7, Basen nehmen Protonen auf und liegen über pH 7!';
  } else if (q.includes('astronomie') || q.includes('sterne') || q.includes('weltall') || q.includes('planet') || q.includes('galaxie') || q.includes('teleskop') || q.includes('mond')) {
    scene = 'persona_astronomer';
    reply = 'Blick in den Kosmos: 🔭 Nach der Sonne ist Proxima Centauri mit 4,24 Lichtjahren unser nächster stellarer Nachbar – unvorstellbare 40 Billionen Kilometer!';
  } else if (q.includes('elektrik') || q.includes('sicherung') || q.includes('fi-schalter') || q.includes('stromschlag') || q.includes('schaltschrank')) {
    scene = 'persona_electrician';
    reply = 'Elektro-Check bereit: 💡 Der FI-Schutzschalter trennt den Stromkreis in Millisekunden, sobald Fehlerstrom gegen Erde abfließt!';
  } else if (q.includes('buch') || q.includes('roman') || q.includes('literatur') || q.includes('autor') || q.includes('bibliothek') || q.includes('klassiker') || q.includes('lesen')) {
    scene = 'persona_librarian';
    reply = 'Buch aufgeschlagen: 📖 Zeitlose Klassiker wie 1984 von Orwell oder Siddhartha von Hesse bieten tiefgründige Weisheit. Welches Genre liest du am liebsten?';
  } else if (q.includes('flugzeug') || q.includes('pilot') || q.includes('fliegen') || q.includes('cockpit') || q.includes('landung') || q.includes('luftfahrt')) {
    scene = 'persona_pilot';
    reply = 'Cleared for Takeoff! ✈️ Durch die Flügelwölbung entsteht bei Reisegeschwindigkeit gewaltiger aerodynamischer Auftrieb, der die Maschine sicher trägt!';
  } else {
    if (companion === 'the_boss') {
      scene = 'persona_sn_boss';
      reply = `Mahlzeit! Zu deiner Frage „${prompt}“: Hier bei Station North packen wir das direkt an. Sag mir, was du brauchst.`;
    } else if (companion === 'the_queen') {
      scene = 'persona_sn_queen';
      reply = `Peace! Zu deiner Frage „${prompt}“: Hier ist Faith von Station North. Lass uns das zusammen auschecken!`;
    } else {
      scene = 'persona_casual';
      reply = `Hallo! Zu deiner Frage „${prompt}“: Ich begleite dich sehr gern. Frag mich nach Kochen, Recht, Werkstatt, Medizin, Coding, Steuern, Kaffee und mehr!`;
    }
  }

  if (!spoken) spoken = reply;
  return { reply, spoken, scene };
}

  // Verify API Key Endpoint (Quick Health-Check against Gemini API with resilient fallback)
  if (req.url === '/api/verify_key' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const apiKey = (payload.apiKey || '').trim();
        let model = payload.model || serverConfig.model || 'gemini-3.5-flash-lite';
        if (model.includes('1.5') || model.includes('2.0') || model.includes('2.5')) {
          model = 'gemini-3.5-flash-lite';
        }

        if (!apiKey) {
          res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ valid: false, empty: true, message: 'Kein API-Key eingegeben. Lyra nutzt lokale Vorlagen.' }));
          return;
        }

        const checkModel = (targetModel, timeoutMs = 5000) => {
          return new Promise((resolve) => {
            const genConfig = { maxOutputTokens: 10 };
            if (!targetModel.includes('lite')) {
              genConfig.thinkingConfig = { thinkingBudget: 0 };
            }
            const pingPayload = JSON.stringify({
              contents: [{ parts: [{ text: 'ping' }] }],
              generationConfig: genConfig
            });

            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey}`;

            const apiReq = https.request(geminiUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(pingPayload)
              }
            }, (apiRes) => {
              let apiData = '';
              apiRes.on('data', d => { apiData += d; });
              apiRes.on('end', async () => {
                try {
                  const json = JSON.parse(apiData);
                  resolve({ success: !json.error, statusCode: apiRes.statusCode, json });
                } catch (e) {
                  resolve({ success: false, error: 'Ungültige Antwort von Google: ' + e.message });
                }
              });
            });

            apiReq.on('error', (err) => {
              resolve({ success: false, networkError: true, error: err.message });
            });

            apiReq.setTimeout(timeoutMs, () => {
              apiReq.destroy(new Error(`Timeout nach ${Math.round(timeoutMs / 1000)} Sekunden`));
            });

            apiReq.write(pingPayload);
            apiReq.end();
          });
        };

        // Try primary model
        let result = await checkModel(model, 5000);
        let activeModel = model;

        // If primary model failed due to timeout, 503 high demand or 429 quota, fallback to gemini-3.5-flash-lite
        if (!result.success && model !== 'gemini-3.5-flash-lite') {
          const isOverloadedOrTimeout = result.networkError || (result.json && (result.json.error?.code === 503 || result.json.error?.code === 429));
          if (isOverloadedOrTimeout) {
            console.log(`[AUTH] Primary model ${model} timed out or overloaded. Testing gemini-3.5-flash-lite fallback...`);
            const fallbackResult = await checkModel('gemini-3.5-flash-lite', 4000);
            if (fallbackResult.success) {
              result = fallbackResult;
              activeModel = 'gemini-3.5-flash-lite';
              result.autoFallback = true;
            }
          }
        }

        if (result.success) {
          logEvent('auth', 'verify_key_success', { model: activeModel, valid: true, autoFallback: !!result.autoFallback });
          serverConfig.apiKey = apiKey;
          serverConfig.model = activeModel;
          try { fs.writeFileSync(CONFIG_FILE, JSON.stringify(serverConfig, null, 2), 'utf8'); } catch (e) {}

          let msg = `API-Key erfolgreich verifiziert! Verbindung zu Google Gemini (${activeModel}) steht bereit.`;
          if (result.autoFallback) {
            msg = `API-Key erfolgreich verifiziert! (Automatisch auf '${activeModel}' optimiert, da Google Gemini 3.5 Flash aktuell überlastet ist).`;
          }

          res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({
            valid: true,
            model: activeModel,
            autoFallback: !!result.autoFallback,
            message: msg
          }));
          return;
        }

        // Handle error responses
        if (result.json && result.json.error) {
          const err = result.json.error;
          let friendlyMessage = err.message || 'Unbekannter API-Fehler';
          if (err.code === 402 || (err.message && err.message.includes('prepayment'))) {
            friendlyMessage = 'Google Fehler 402: Prepayment-Guthaben aufgebraucht. Bitte neuen Key mit "Create API key in new project" auf AI Studio erstellen.';
          } else if (err.code === 400 || (err.message && err.message.includes('API key not valid'))) {
            friendlyMessage = 'Google Fehler 400: API-Key ungültig oder unvollständig kopiert.';
          } else if (err.code === 403) {
            friendlyMessage = 'Google Fehler 403: Zugriff verweigert oder Quota erschöpft.';
          } else if (err.code === 404) {
            friendlyMessage = `Google Fehler 404: Modell ${model} nicht verfügbar. Bitte Gemini 3.5 Flash Lite wählen.`;
          }
          logEvent('auth', 'verify_key_error', { model, valid: false, error: err.message });
          res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({
            valid: false,
            code: err.code,
            error: err.message,
            message: friendlyMessage
          }));
          return;
        }

        const errMsg = result.error || 'Netzwerkfehler beim Kontaktieren von Google.';
        logEvent('auth', 'verify_key_network_error', { model, valid: false, error: errMsg });
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ valid: false, message: 'Netzwerkfehler beim Kontaktieren von Google: ' + errMsg }));
      } catch (err) {
        logEvent('auth', 'verify_key_exception', { valid: false, error: err.message });
        res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ valid: false, message: err.message }));
      }
    });
    return;
  }

  // Auth & Admin-Control-Plane Routen (Login, Register, Logout, Me, Admin-Panel)
  if (await handleAuthRoutes(req, res, { userStore, storageDir: STORAGE_DIR })) return;

  // Globales Session-Gate für geschützte API-Routen
  if (req.url.startsWith('/api/')) {
    const authUser = userStore.getSessionUser(req);
    if (!authUser) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Nicht angemeldet', code: 'AUTH_REQUIRED' }));
      return;
    }
    req.authUser = authUser;
  }

  // Endpoint: GET /api/capabilities (Prüft API-Key-Rechte ohne Key-Leak)
  if (handleCapabilitiesRoute(req, res, serverConfig, sessionKeys)) return;

  // Phase 2 Routen: Setup-Wizard, Langzeit-Gedächtnis, persistente Tasks, Medien-Upload
  if (await handleSetupRoutes(req, res, { storageDir: STORAGE_DIR, dataDir: DATA_DIR, configFile: CONFIG_FILE, serverConfig, sessionKeys })) return;
  if (await handleMemoryRoutes(req, res, { storageDir: STORAGE_DIR, sessionKeys })) return;
  if (await handleTasksRoutes(req, res, { storageDir: STORAGE_DIR, sessionKeys, taskScheduler })) return;
  if (await handleMediaRoutes(req, res, STORAGE_DIR)) return;
  if (await handleIntegrationsRoutes(req, res, { storageDir: STORAGE_DIR, sessionKeys, userStore })) return;
  if (await handleStationNorthStreamRoutes(req, res)) return;

  // Endpoint: POST /api/stt (Universelle Spracherkennung via Gemini für Vivaldi, Firefox & alle Browser)
  if (req.url === '/api/stt' && req.method === 'POST') {
    let body = '';
    let aborted = false;
    req.on('data', chunk => {
      if (body.length + chunk.length > 10 * 1024 * 1024) {
        aborted = true;
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Audio zu groß' }));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const payload = JSON.parse(body || '{}');
        const authUser = req.authUser;
        const clientApiKey = String(req.headers['x-user-api-key'] || payload.apiKey || '').trim();
        const apiKey = clientApiKey || (!authUser?.require_byok ? (serverConfig.apiKey || process.env.GEMINI_API_KEY || '') : '');
        if (!apiKey) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Eigener Gemini API-Key (BYOK) erforderlich.' }));
          return;
        }
        const mimeType = String(payload.mimeType || 'audio/webm').split(';')[0].trim();
        const dataBase64 = String(payload.audioBase64 || '').replace(/^data:.*?;base64,/, '');
        const lang = payload.lang || 'de-DE';
        if (!dataBase64) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Leeres Audio' }));
          return;
        }

        const tmpDir = path.join(STORAGE_DIR, 'uploads_temp');
        fs.mkdirSync(tmpDir, { recursive: true });
        const uid = crypto.randomBytes(4).toString('hex');
        const ext = mimeType.includes('ogg') ? 'ogg' : (mimeType.includes('wav') ? 'wav' : 'webm');
        const rawPath = path.join(tmpDir, `stt_${uid}.${ext}`);
        const wavPath = path.join(tmpDir, `stt_${uid}.wav`);
        fs.writeFileSync(rawPath, Buffer.from(dataBase64, 'base64'));

        execFile('ffmpeg', ['-y', '-i', rawPath, '-ar', '16000', '-ac', '1', '-f', 'wav', wavPath], { timeout: 10000 }, (ffErr) => {
          let sendMime = mimeType;
          let sendB64 = dataBase64;
          if (!ffErr && fs.existsSync(wavPath)) {
            sendMime = 'audio/wav';
            sendB64 = fs.readFileSync(wavPath).toString('base64');
          }
          try { fs.unlinkSync(rawPath); } catch (e) {}
          try { fs.unlinkSync(wavPath); } catch (e) {}

          const postData = JSON.stringify({
            contents: [{
              role: 'user',
              parts: [
                { text: `Transkribiere exakt das gesprochene Wort aus dieser Audioaufnahme (${lang}). Gib ausschließlich den reinen gesprochenen Text ohne Anführungszeichen und ohne Erklärungen zurück. Falls nichts gesprochen wurde, gib einen leeren String zurück.` },
                { inlineData: { mimeType: sendMime, data: sendB64 } }
              ]
            }],
            generationConfig: { temperature: 0.0, maxOutputTokens: 250 }
          });

          const sttReq = https.request(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) }
            },
            (sttRes) => {
              let respBody = '';
              sttRes.on('data', d => respBody += d);
              sttRes.on('end', () => {
                try {
                  const parsed = JSON.parse(respBody);
                  if (sttRes.statusCode !== 200) {
                    const errMsg = parsed.error?.message || `HTTP ${sttRes.statusCode}`;
                    logEvent('speech', 'server_stt_error', { status: sttRes.statusCode, error: errMsg });
                    res.writeHead(sttRes.statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
                    res.end(JSON.stringify({ error: errMsg }));
                    return;
                  }
                  const text = (parsed.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
                  logEvent('speech', 'server_stt_result', { len: text.length, status: sttRes.statusCode });
                  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
                  res.end(JSON.stringify({ text }));
                } catch (e) {
                  res.writeHead(500, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: 'STT Parse Error' }));
                }
              });
            }
          );
          sttReq.on('error', (err) => {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
          });
          sttReq.write(postData);
          sttReq.end();
        });
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Endpoint: GET /api/config (Liefert Status & Modell der eigenen Session – NIEMALS den API-Key!)
  if (req.url === '/api/config' && req.method === 'GET') {
    const hasKey = Boolean(sessionKeys.resolveApiKey(req, serverConfig));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({
      configured: hasKey,
      model: sessionKeys.resolveModel(req, serverConfig)
    }));
    return;
  }

  // Endpoint: POST /api/save_config (Speichert nur Modell-Präferenz, NIEMALS API-Keys auf dem Server)
  if (req.url === '/api/save_config' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        sessionKeys.setSessionKey(req, res, '', payload.model || '');
        logEvent('config', 'session_config_saved', { model: sessionKeys.resolveModel(req, serverConfig) });
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({
          status: 'ok',
          configured: true,
          model: sessionKeys.resolveModel(req, serverConfig)
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Endpoint: GET /api/logs (Nur für Admins: Lese die letzten 100 System- und Interaktions-Ereignisse)
  if (req.url === '/api/logs' && req.method === 'GET') {
    if (!req.authUser || req.authUser.role !== 'admin') {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Nur Admins dürfen Server-Logs einsehen.' }));
      return;
    }
    fs.readFile(LOG_FILE_HUMAN, 'utf8', (err, data) => {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      if (err) {
        res.end('Keine Logs vorhanden.');
      } else {
        const lines = data.trim().split('\n');
        res.end(lines.slice(-100).join('\n'));
      }
    });
    return;
  }

  // Endpoint: POST /api/log_event (Empfängt Telemetrie & Aktionen direkt aus dem Browser)
  if (req.url === '/api/log_event' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        logEvent(payload.category || 'client', payload.event || 'interaction', payload.data || payload);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ status: 'ok' }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Modularisierte Companion- & Rollen-Endpunkte (/api/companions, /api/roles, /api/personas)
  if (await handleCompanionsRoutes(req, res, PUBLIC_DIR)) return;

  // Endpoint: GET /api/station_north/quote (Liefert ein zufälliges On-Air Zitat der Queen)
  if (req.url === '/api/station_north/quote' && req.method === 'GET') {
    const quotes = stationNorthLexicon?.lore?.quotes || [];
    const quote = quotes.length > 0 ? quotes[Math.floor(Math.random() * quotes.length)] : { text: "Welcome to Station North.", mood: "radio-red" };
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(quote));
    return;
  }

  // Endpoint: GET /api/station_north/lore (Liefert Übersicht über Lore, Charaktere & Kapitel)
  if (req.url === '/api/station_north/lore' && req.method === 'GET') {
    const lore = stationNorthLexicon?.lore || {};
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({
      summary: lore.summary,
      motto: lore.motto,
      locations: lore.locations,
      characters: lore.characters,
      chapters: (lore.chapters || []).map(c => ({ chapterIndex: c.chapterIndex, title: c.title, synopsis: c.synopsis })),
      quotesCount: (lore.quotes || []).length,
      artistsCount: stationNorthLexicon?.metadata?.artistsCount || 0
    }));
    return;
  }

  // Endpoint: GET /api/station_north/search?q=... (Sucht Künstler oder Lore)
  if (req.url.startsWith('/api/station_north/search') && req.method === 'GET') {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const query = parsedUrl.searchParams.get('q') || '';
    const match = findStationNorthMatch(query);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(match || { found: false, message: 'Kein Treffer im Station North Master-Lexikon' }));
    return;
  }

  // Real AI Chat Endpoint (Google Gemini API & Local Intelligence Engine)
  if (req.url === '/api/chat' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const prompt = payload.prompt || '';
        const companion = payload.companion || 'lyra';
        const history = payload.history || [];
        const authUser = req.authUser;
        const headerApiKey = String(req.headers['x-user-api-key'] || '').trim();
        const clientApiKey = headerApiKey || String(payload.apiKey || '').trim();
        const preferredName = String(req.headers['x-user-preferred-name'] || payload.preferredName || '').trim().slice(0, 60);
        const userBio = String(req.headers['x-user-bio'] || payload.userBio || '').trim().slice(0, 500);

        if (authUser && authUser.require_byok && !clientApiKey) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: 'Eigener API-Key erforderlich (BYOK). Bitte im User-Space hinterlegen.',
            code: 'BYOK_REQUIRED'
          }));
          return;
        }

        const apiKey = clientApiKey || (!authUser?.require_byok ? (serverConfig.apiKey || process.env.GEMINI_API_KEY || '') : '');
        let model = payload.model || serverConfig.model || 'gemini-3.5-flash-lite';
        if (model.includes('1.5') || model.includes('2.0') || model.includes('2.5')) {
          model = 'gemini-3.5-flash-lite';
        }

        if (!prompt) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Prompt is required' }));
          return;
        }

        logEvent('chat', 'user_prompt', { prompt, model, companion, hasApiKey: !!apiKey });

        // If API Key is present, call Google Gemini REST API directly
        if (apiKey) {
          let personaIntro = 'Du bist ein hilfreicher Voice-First Visual Companion.';
          let defaultSceneTag = '[SCENE:persona_casual]';
          const safeCompanionId = path.basename(String(companion || 'lyra'));
          const personaMdPath = path.join(PUBLIC_DIR, 'companions', safeCompanionId, 'persona.md');
          const compJsonPath = path.join(PUBLIC_DIR, 'companions', safeCompanionId, 'companion.json');
          if (fs.existsSync(personaMdPath)) {
            personaIntro = fs.readFileSync(personaMdPath, 'utf8').trim();
          }
          if (fs.existsSync(compJsonPath)) {
            try {
              const cMeta = JSON.parse(fs.readFileSync(compJsonPath, 'utf8'));
              if (cMeta.defaultScene) defaultSceneTag = `[SCENE:${cMeta.defaultScene}]`;
            } catch (e) {}
          }

          const systemInstruction = `${personaIntro} Beantworte Fragen fundiert, vollständig und zu Ende, aber halte den Text für die Sprachausgabe flüssig und verständlich.

WICHTIGE REGEL FÜR DAS SZENEN-TAG:
Am Ende deiner Antwort MUSS zwingend in einer neuen Zeile genau EIN passendes Tag stehen.
WICHTIGSTE VORGABE:
- ${defaultSceneTag} ist der STANDARD für diesen Begleiter.
- Wähle ${defaultSceneTag} IMMER für:
  * Begrüßungen ("Hallo", "Guten Morgen", "Wie geht es dir?", "Wer bist du?")
  * Plaudern, Smalltalk, Alltagsgespräche, Witze
  * Allgemeine Fragen, Wissensfragen, Lebensberatung, Philosophie, Meinungen, Wetter
  * Alle Fragen, die nicht ganz eindeutig und ausschließlich in eines der folgenden Spezialgebiete fallen!
- Wähle ein Spezial-Tag NUR DANN, wenn die Frage des Nutzers GANZ EINDEUTIG und SPEZIFISCH ein Fachgebiet behandelt:
  * [SCENE:persona_chef] (Konkretes Kochen, Rezepte, Backen, Pfanne, Zutaten)
  * [SCENE:persona_mechanic] (Kfz-Werkstatt, Motor, Reparatur, Audi, BMW, VW, Ölwechsel, Zündkerzen, Bremsen)
  * [SCENE:persona_doctor] (Konkrete Krankheiten, Symptome, Schmerzen, medizinischer Rat)
  * [SCENE:persona_lawyer] (Rechtsberatung, Gesetze, Verträge, Kündigung, Paragraphen, Versicherung)
  * [SCENE:persona_developer] (Coding, Python, JavaScript, Software-Debugging, Terminal)
  * [SCENE:persona_tax] (Steuererklärung, Finanzamt, Werbungskosten, Elster)
  * [SCENE:persona_barista] (Kaffeezubereitung, Espresso, Siebträger, Kaffeebohnen)
  * [SCENE:persona_gardener] (Pflanzenpflege, Gartenarbeit, Blumen, Umtopfen)
  * [SCENE:persona_gamer] (Videospiele, Gaming, Konsolen, Retro Games)
  * [SCENE:persona_hacker] (IT-Sicherheit, Cyber Security, Firewall, 2FA, Passwörter)
  * [SCENE:persona_photographer] (Kameras, Objektive, Belichtung, Bildgestaltung)
  * [SCENE:persona_racing] (Motorsport, Rennstrecken, Rennsport, Formel 1)
  * [SCENE:persona_delivery] (Paketversand, Logistik, DHL, Sendungsverfolgung)
  * [SCENE:persona_cleaning] (Hartnäckige Flecken, Putztipps, Haushaltsreinigung)
  * [SCENE:persona_stylist] (Modeberatung, Kleidung, Outfitkombination)
  * [SCENE:persona_makeup] (Schminktipps, Kosmetik, Make-up)
  * [SCENE:persona_network] (Netzwerktechnik, Router, WLAN, Ethernet, LAN)
  * [SCENE:persona_dj] (Station North Musik, Manjaro Lounge, Soul, R&B, Hip-Hop, Beats, Vinyl, Tracks)
  * [SCENE:persona_sn_boss] (The Boss persönlich, Grid-Infrastruktur, Audi B6 Spezifikationen, Serverräume in The Bricks)
  * [SCENE:persona_sn_queen] (The Queen / Faith persönlich, On-Air Show, Radio-Moderation, Midnight Soul)
  * [SCENE:persona_electronics] (Löten, Platinen, Schaltungen, Hardware)
  * [SCENE:persona_craftswoman] (Holzverarbeitung, Tischlerei, Heimwerker-Handwerk)
  * [SCENE:persona_teacher] (Schulunterricht, Mathe, Geschichte)
  * [SCENE:persona_explorer] (Reisen, Expeditionsrouten, Wanderurlaub)
  * [SCENE:persona_fitness] (Fitness, Workout, Training, Muskelaufbau, Abnehmen, Cardio, Gym)
  * [SCENE:persona_vet] (Tiermedizin, Haustiere, Hund, Katze, Tierarzt, Impfung, Welpe)
  * [SCENE:persona_architect] (Architektur, Bauplanung, Grundriss, Statik, Hausbau, Renovierung)
  * [SCENE:persona_chemist] (Chemie, Labor, Moleküle, Säure, Base, pH-Wert, Periodensystem)
  * [SCENE:persona_astronomer] (Astronomie, Universum, Sterne, Planeten, Galaxien, Teleskop)
  * [SCENE:persona_electrician] (Elektrotechnik, Haustechnik, Strom, Sicherung, FI-Schalter)
  * [SCENE:persona_librarian] (Literatur, Bücher, Romane, Klassiker, Autoren, Bibliotheken)
  * [SCENE:persona_pilot] (Flugzeug, Fliegen, Cockpit, Landung, Navigation, Luftfahrt)
  * [SCENE:persona_shopping] (Einkauf, Einkaufsliste, Supermarkt, Shopping, Besorgungen, Läden)

WICHTIG FÜR STATION NORTH & DIE FIGUREN:
- Geht es SPEZIELL um den Boss (den Entwickler, Erbauer, die Grid-Infrastruktur oder den grauen B6): Wähle IMMER [SCENE:persona_sn_boss]!
- Geht es SPEZIELL um die Queen / Faith (ihre Stimme, ihre Geschichte, ihre On-Air-Zitate): Wähle IMMER [SCENE:persona_sn_queen]!
- Geht es ALLGEMEIN um Musik, R&B, Soul, Hip-Hop, Beats, Vinyl oder die Manjaro Lounge: Wähle [SCENE:persona_dj]!
- Lyra kennt und liebt die Station North Lore: Das Studio in The Bricks, samtig-warmer R&B, schwere 808-Bässe, late night cruising im grauen Audi B6 und das legendäre Leitmotiv: „The Boss built the grid, and the Queen is the signal“!
- AUTHENTISCHE FAKTEN ZUM WAGEN DES BOSSES ("The Gray B6") – KEINE LÜGEN ODER RATEN:
  • Karosserie: Audi A4 B6 als echte LIMOUSINE (kein Avant/Kombi!).
  • Lackierung: Spezieller, markanter Blaugrau-Ton Metallic.
  • Fahrwerk: Rappel-tiefergelegt – duckt sich extrem tief auf den Asphalt.
  • Felgen-Optik: Durch die brutale Tieferlegung sehen selbst die originalen 16-Zoll-Felgen auf der Vorderachse gewaltig und riesig aus, weil sie bündig im Radkasten sitzen.
  • Interieur: Feinstes Vollleder.
  • Soundsystem: Originales Harman & Kardon-Soundsystem ab Werk – überragende Akustik und massiver Tiefbass für die Frequenz. Erfinde niemals andere Marken wie Bang & Olufsen oder Bastel-Racks im Kofferraum!

MERKE: Wenn die Frage nicht ganz eindeutig zu einem Spezialgebiet gehört, wähle IMMER [SCENE:persona_casual].

MEDIA-PLAYER STEUERUNG (Optional bei konkretem Abspielwunsch im Gespräch):
Wenn der Nutzer dich im Gespräch bittet, einen zuvor besprochenen oder genannten Film/Song direkt im Player zu starten (z. B. "Ja, mach den an", "Spiel den vorigen Film ab", "Sprich den Player an"), hänge zusätzlich genau EIN Action-Tag an:
- [PLAY_JELLYFIN:<Exakter Filmtitel>]
- [PLAY_NAVIDROME:<Songtitel oder Künstler>]`;

          const snMatch = findStationNorthMatch(prompt);
          const navExtra = { coords: payload.coords || null, resolvedNav: null, authUser };
          const sid = authUser ? authUser.id : (sessionKeys.getSessionId(req) || 'default');
          const integrationCtx = await getIntegrationContextForChat(STORAGE_DIR, sid, prompt, history, navExtra);
          const langPref = String(payload.language || 'en').toLowerCase();
          const langHint = langPref.startsWith('de')
            ? '\n\nSPRACHE: Antworte auf Deutsch.'
            : `\n\nLANGUAGE: Respond in ${langPref === 'es' ? 'Spanish' : langPref === 'fr' ? 'French' : 'English'} unless the user explicitly writes in another language.`;
          const nameHint = preferredName ? `\n\nNUTZER-ANREDE: Sprich den Nutzer im Gespräch freundlich mit "${preferredName}" an.` : '';
          const bioHint = userBio ? `\n\nÜBER DEN NUTZER (Persönlicher Kontext): ${userBio}` : '';
          let dynamicInstruction = systemInstruction + langHint + nameHint + bioHint + getMemoryPromptBlock(STORAGE_DIR, sid) + integrationCtx;
          if (snMatch) {
            dynamicInstruction += `\n\n[AUTHENTISCHES HINTERGRUNDWISSEN AUS DEM STATION NORTH MASTER-LEXIKON:\nTyp: ${snMatch.type}\nTitel: ${snMatch.title}\nInhalt: ${snMatch.text.slice(0, 600)}\nVerwende diese Details sehr gerne in deiner Antwort, um Lyras tiefes Insider-Wissen über Station North, Manjaro Lounge und die Musik zu zeigen!]`;
          }

          const contents = [];
          // Include recent history (up to last 6 messages)
          history.slice(-6).forEach(msg => {
            contents.push({
              role: msg.role === 'user' ? 'user' : 'model',
              parts: [{ text: msg.text }]
            });
          });
          const userParts = [{ text: prompt }];
          if (payload.mediaId) {
            const media = readUploadedMedia(STORAGE_DIR, payload.mediaId);
            if (media) {
              userParts.push({ inlineData: { mimeType: media.mimeType, data: media.dataBase64 } });
            }
          }
          contents.push({
            role: 'user',
            parts: userParts
          });

          let targetModel = model || 'gemini-3.5-flash-lite';
          if (targetModel.includes('1.5') || targetModel.includes('2.0') || targetModel.includes('2.5')) {
            targetModel = 'gemini-3.5-flash-lite';
          }

          const useGoogleSearch = /(d-?u-?n-?s|dun\s*&?\s*bradstreet|handelsregister|geschäftsführer|principal|behördenstruktur|firmenstruktur|webseite|website|homepage|\blink\b|\burl\b|\badresse\b|google|recherchier|raussuchen|herausfinden|öffnungszeiten|telefonnummer|nachrichten|\bnews\b)/i.test(prompt)
            && !/\b(jellyfin|navidrome)\b/i.test(prompt);

          const executeGeminiRequest = (activeModel, isRetry = false, allowSearchTool = useGoogleSearch) => {
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent?key=${apiKey}`;

            const genConfig = {
              temperature: 0.7,
              maxOutputTokens: 2500
            };
            if (!activeModel.includes('lite')) {
              genConfig.thinkingConfig = { thinkingBudget: 0 };
            }

            const reqBody = {
              systemInstruction: {
                parts: [{ text: dynamicInstruction }]
              },
              contents: contents,
              generationConfig: genConfig
            };
            if (allowSearchTool) {
              reqBody.tools = [{ google_search: {} }];
            }
            const currentPayload = JSON.stringify(reqBody);

            const apiReq = https.request(geminiUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(currentPayload)
              }
            }, (apiRes) => {
              let apiData = '';
              apiRes.on('data', d => { apiData += d; });
              apiRes.on('end', async () => {
                try {
                  const json = JSON.parse(apiData);
                  if (json.error) {
                    if (allowSearchTool && !isRetry) {
                      console.log(`[CHAT] Google Search grounding failed (${json.error.message}). Retrying without tools...`);
                      return executeGeminiRequest(activeModel, true, false);
                    }
                    if ((json.error.code === 429 || json.error.code === 503) && !isRetry && activeModel !== 'gemini-3.5-flash-lite') {
                      console.log(`[CHAT] Model ${activeModel} hit error ${json.error.code}. Auto-retrying with gemini-3.5-flash-lite...`);
                      return executeGeminiRequest('gemini-3.5-flash-lite', true);
                    }

                    console.error('Gemini API Error from Google:', json.error);
                    const fallback = getLocalScenarioResponse(prompt, companion);
                    let friendlyError = '';

                  if (json.error.code === 402 || (json.error.message && json.error.message.includes('prepayment'))) {
                    friendlyError = `⚠️ **Gemini API-Hinweis (Google Error 402: Prepayment Credits Depleted)**\n\n` +
                      `Dein eingetragener Google API-Key ist mit einem Google Cloud Projekt verknüpft, bei dem das Prepayment-Guthaben abgelaufen oder aufgebraucht ist.\n\n` +
                      `💡 **So aktivierst du in 30 Sekunden den dauerhaften Free Tier (100% kostenlos)**:\n` +
                      `1. Öffne **[aistudio.google.com/apikey](https://aistudio.google.com/apikey)**\n` +
                      `2. Klicke auf den blauen Button **„Create API key in new project“** (Wichtig: *Neues Projekt* wählen, nicht dein altes Abrechnungsprojekt).\n` +
                      `3. Bei neuen Projekten schenkt Google dauerhaft 15 freie Anfragen pro Minute komplett gratis ohne Kreditkarte!\n` +
                      `4. Trage den neuen Key in Lyras Einstellungen (⚙️) ein.\n\n` +
                      `---\n\n` +
                      `🔧 **Antwort aus Lyras Werkstatt-Wissensdatenbank:**\n\n${fallback.reply}`;
                  } else if (json.error.code === 400 || (json.error.message && json.error.message.includes('API key not valid'))) {
                    friendlyError = `⚠️ **Gemini API-Hinweis (Ungültiger API-Key)**\n\n` +
                      `Google hat diesen Schlüssel abgelehnt (${json.error.message}). Bitte prüfe deinen Key auf [aistudio.google.com/apikey](https://aistudio.google.com/apikey).\n\n` +
                      `---\n\n` +
                      `🔧 **Lokale Antwort von Lyra:**\n\n${fallback.reply}`;
                  } else {
                    friendlyError = `⚠️ **Gemini API-Hinweis (${json.error.message})**\n\n` +
                      `---\n\n` +
                      `🔧 **Lokale Antwort von Lyra:**\n\n${fallback.reply}`;
                  }

                  logEvent('chat', 'gemini_error_fallback', { prompt, model, error: json.error.message, scene: fallback.scene });
                  res.writeHead(200, {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                  });
                  res.end(JSON.stringify({
                    reply: friendlyError,
                    spoken: fallback.spoken,
                    scene: fallback.scene,
                    model: 'local-fallback',
                    realAI: false,
                    apiError: json.error
                  }));
                  return;
                }

                let rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || 'Entschuldigung, ich konnte keine Antwort generieren.';
                
                // Extract & resolve plugin Play Action tags generically via integration plugins
                const resolvedPlay = await resolvePlayActionFromPlugins(STORAGE_DIR, sid, rawText, authUser);
                const playAction = resolvedPlay.playAction;
                rawText = resolvedPlay.cleanedText;

                // Extract optional MeTube Action tags ([OPEN_METUBE] / [METUBE_ADD:url|folder|format])
                let metubeAction = null;
                const mtAllowed = !authUser || authUser.perm_downloader_queue;
                const mtAddMatch = rawText.match(/\[METUBE_ADD:([^|\]]+)\|([^|\]]*)\|?([^\]]*)\]/i);
                if (mtAddMatch) {
                  if (mtAllowed) {
                    const baseFolder = (mtAddMatch[2] || '').trim();
                    const scopedFolder = (authUser && authUser.role !== 'admin')
                      ? (baseFolder ? `users/${authUser.username}/${baseFolder}` : `users/${authUser.username}`)
                      : baseFolder;
                    metubeAction = {
                      action: 'add',
                      url: mtAddMatch[1].trim(),
                      folder: scopedFolder,
                      format: (mtAddMatch[3] || 'mp4').trim()
                    };
                  }
                  rawText = rawText.replace(mtAddMatch[0], '').trim();
                } else if (/\[OPEN_METUBE\]/i.test(rawText)) {
                  if (mtAllowed) metubeAction = { action: 'open' };
                  rawText = rawText.replace(/\[OPEN_METUBE\]/gi, '').trim();
                } else if (mtAllowed) {
                  const ytUrlMatch = prompt.match(/(https?:\/\/(?:www\.|music\.)?(?:youtube\.com|youtu\.be)\/[^\s]+)/i);
                  if (ytUrlMatch && /(besorg|download|runterladen|herunterladen|zieh|hol|mp3|mp4|musikvideo|musicvideo)/i.test(prompt)) {
                    const isMp3 = /\b(mp3|audio|lied|song)\b/i.test(prompt) && !/video/i.test(prompt);
                    const isMusicVid = /(musikvideo|musicvideo|music\s*video)/i.test(prompt);
                    const baseFolder = isMp3 ? 'Audio' : (isMusicVid ? 'Musikvideos' : 'Filme');
                    const scopedFolder = (authUser && authUser.role !== 'admin')
                      ? `users/${authUser.username}/${baseFolder}`
                      : baseFolder;
                    metubeAction = {
                      action: 'add',
                      url: ytUrlMatch[1],
                      folder: scopedFolder,
                      format: isMp3 ? 'mp3' : 'mp4'
                    };
                  }
                }

                // Extract optional Navigation tag ([NAVIGATE:...] or hallucinated [nav_destination:...]) with fallback to pre-resolved OSM hit
                let navigateAction = navExtra.resolvedNav || null;
                const navMatch = rawText.match(/\[(?:NAVIGATE|nav_destination):([^\]]+)\]/i);
                if (navMatch) {
                  if (!navigateAction) {
                    try {
                      navigateAction = await resolveNavigation(navMatch[1].trim(), payload.coords || null);
                    } catch (e) {}
                  }
                  rawText = rawText.replace(navMatch[0], '').trim();
                }
                rawText = rawText.replace(/\[Navigation Start\]/gi, '').trim();

                // Extract Scene tag
                let scene = 'persona_casual';
                let reply = rawText;
                const sceneMatch = rawText.match(/\[SCENE:(persona_[a-z0-9_]+|scene_[a-z0-9_]+)\]/i);
                if (sceneMatch) {
                  scene = sceneMatch[1].toLowerCase();
                  if (scene === 'scene_cooking') scene = 'persona_chef';
                  if (scene === 'scene_office') scene = 'persona_lawyer';
                  if (scene === 'scene_auto') scene = 'persona_mechanic';
                  if (scene === 'scene_cargo') scene = 'persona_delivery';
                  if (scene === 'scene_ide') scene = 'persona_developer';
                  if (scene === 'scene_desk') scene = 'persona_casual';
                  reply = rawText.replace(sceneMatch[0], '').trim();
                } else {
                  // Fallback: If tag was completely omitted, check if there's a strong keyword, else default to casual
                  const fallbackDetect = getLocalScenarioResponse(prompt, companion);
                  if (fallbackDetect && fallbackDetect.scene && fallbackDetect.scene !== 'persona_casual') {
                    scene = fallbackDetect.scene;
                  } else {
                    scene = 'persona_casual';
                  }
                }

                logEvent('chat', 'gemini_success', { prompt, model, scene, realAI: true, replyLength: reply.length, playAction, navigateAction: navigateAction ? navigateAction.query : null, metubeAction: metubeAction ? metubeAction.action : null });
                res.writeHead(200, {
                  'Content-Type': 'application/json',
                  'Access-Control-Allow-Origin': '*'
                });
                res.end(JSON.stringify({ reply, spoken: reply, scene, playAction, navigateAction, metubeAction, model, realAI: true }));
              } catch (parseErr) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Parse Error: ' + parseErr.message }));
              }
            });
          });

          apiReq.on('error', (reqErr) => {
            if (!isRetry && activeModel !== 'gemini-3.5-flash-lite') {
              console.log(`[CHAT] Model ${activeModel} failed (${reqErr.message}). Auto-retrying with gemini-3.5-flash-lite...`);
              return executeGeminiRequest('gemini-3.5-flash-lite', true);
            }
            console.error('Gemini API Network Error:', reqErr);
            const fallback = getLocalScenarioResponse(prompt, companion);
            res.writeHead(200, {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*'
            });
            res.end(JSON.stringify({
              reply: `⚠️ **Verbindung zu Google Gemini fehlgeschlagen** (${reqErr.message}).\n\n---\n\n${fallback.reply}`,
              spoken: fallback.spoken,
              scene: fallback.scene,
              model: 'local-fallback',
              realAI: false
            }));
          });

          apiReq.setTimeout(8000, () => {
            apiReq.destroy(new Error('Google API Timeout nach 8 Sekunden'));
          });
          apiReq.write(currentPayload);
          apiReq.end();
          };

          executeGeminiRequest(targetModel);
          return;
        }

        // Fallback: Intelligent Local Scenario Engine (covers all 23 personas)
        const fallback = getLocalScenarioResponse(prompt, companion);
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({
          reply: fallback.reply,
          spoken: fallback.spoken,
          scene: fallback.scene,
          realAI: false,
          isFallback: true
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Debug/Verification Endpoint to save live canvas screenshot from browser
  if (req.url === '/api/save_test_canvas' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const base64Data = body.replace(/^data:image\/png;base64,/, '');
        const targetPath = '/home/plex/.gemini/antigravity/brain/abac157b-d75b-4191-9606-7bac872d2518/scratch/live_rendered_canvas.png';
        fs.writeFileSync(targetPath, base64Data, 'base64');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', path: targetPath }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(err.message);
      }
    });
    return;
  }

  let reqPath = decodeURI(req.url.split('?')[0]);
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';

  const safeRelPath = reqPath.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, safeRelPath);

  // Security check against path traversal
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== PUBLIC_DIR) {
    res.writeHead(403);
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
};

// Find Local LAN IPs for Android phone access
function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  return ips;
}

const httpServer = http.createServer(requestHandler);
httpServer.listen(PORT, '0.0.0.0', () => {
  const localIps = getLocalIPs();
  console.log('\n========================================================');
  console.log(' ✨ GEMINI VISUAL COMPANION WORKSPACE (v4.0) IS LIVE ✨');
  console.log('========================================================');
  console.log(`\n💻 AUF DIESEM PC ÖFFNEN:`);
  console.log(`   ➜  http://localhost:${PORT}`);
  
  if (localIps.length > 0) {
    console.log(`\n📱 AUF DEINEM SMARTPHONE ÖFFNEN (Gleiches WLAN):`);
    localIps.forEach(ip => {
      console.log(`   ➜  http://${ip}:${PORT}`);
    });
  }
});

// Setup HTTPS Server for secure microphone & speech recognition on mobile
const keyPath = path.join(__dirname, 'key.pem');
const certPath = path.join(__dirname, 'cert.pem');

if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  try {
    const sslOptions = {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath)
    };
    const httpsServer = https.createServer(sslOptions, requestHandler);
    httpsServer.listen(HTTPS_PORT, '0.0.0.0', () => {
      const localIps = getLocalIPs();
      console.log(`\n🔒 HTTPS SERVER (Empfohlen für Spracheingabe / Mikrofon auf dem Handy):`);
      console.log(`   ➜  https://localhost:${HTTPS_PORT}`);
      localIps.forEach(ip => {
        console.log(`   ➜  https://${ip}:${HTTPS_PORT} (Zertifikatswarnung im Browser 1x bestätigen)`);
      });
      console.log('========================================================\n');
    });
  } catch (err) {
    console.error('Failed to start HTTPS server:', err.message);
  }
}
