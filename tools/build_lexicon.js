/**
 * build_lexicon.js
 *
 * Aggregates, cleans, and builds the unified Station North & Music Master Lexicon:
 * - Station North & Manjaro Lounge Chronicles
 * - On-Air Radio Quotes from The Queen (Faith)
 * - Complete Lore & Character Backgrounds
 * - Curated R&B, Soul & Hip-Hop Artists with Bios & Key Discographies
 *
 * Configure source paths via CLI flags or environment variables:
 *   --docs-dir <dir>   (or SN_DOCS_DIR)
 *   --quotes <file>    (or SN_LORE_QUOTES_PATH)
 *   --chronicles <file>(or SN_CHRONICLES_PATH)
 *   --rnb <file>       (or SN_RNB_LEXICON_PATH)
 *   --hiphop <file>    (or SN_HIPHOP_LEXICON_PATH)
 *   --out <file>       (or SN_LEXICON_OUT)
 *   --force            Overwrite output even if no external source files are present
 */

const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--force') {
      opts.force = true;
    } else if (arg.startsWith('--') && i + 1 < argv.length) {
      opts[arg.slice(2)] = argv[++i];
    }
  }
  return opts;
}

const args = parseArgs(process.argv.slice(2));
const DEFAULT_DOCS_DIR = path.resolve(__dirname, '../..');
const ROOT_DOCS = path.resolve(args['docs-dir'] || process.env.SN_DOCS_DIR || DEFAULT_DOCS_DIR);

const LORE_QUOTES_PATH = path.resolve(
  args.quotes || process.env.SN_LORE_QUOTES_PATH || path.join(ROOT_DOCS, 'dArkOS SNfetchPlayer/SNfetchPLAYER-Universal/lore_quotes.json')
);
const CHRONICLES_PATH = path.resolve(
  args.chronicles || process.env.SN_CHRONICLES_PATH || path.join(ROOT_DOCS, 'SNfetchPLAYER21.25/Comic/chronicles_script.txt')
);
const RNB_LEXICON_PATH = path.resolve(
  args.rnb || process.env.SN_RNB_LEXICON_PATH || path.join(ROOT_DOCS, 'SNartists/lexicon.json')
);
const HIPHOP_LEXICON_PATH = path.resolve(
  args.hiphop || process.env.SN_HIPHOP_LEXICON_PATH || path.join(ROOT_DOCS, 'SNartists/hiphop_lexicon.json')
);
const OUTPUT_PATH = path.resolve(
  args.out || process.env.SN_LEXICON_OUT || path.join(__dirname, '../data/station_north_lexicon.json')
);

console.log('🚀 Starting Station North Master Lexicon Builder...');
console.log(`📂 Docs root: ${ROOT_DOCS}`);

const sourcesFound = [LORE_QUOTES_PATH, CHRONICLES_PATH, RNB_LEXICON_PATH, HIPHOP_LEXICON_PATH].filter(p => fs.existsSync(p));
if (sourcesFound.length === 0 && fs.existsSync(OUTPUT_PATH) && !args.force) {
  console.log(`ℹ️ Keine externen Quelldateien unter ${ROOT_DOCS} gefunden. Bestehendes Lexikon (${OUTPUT_PATH}) bleibt unverändert (nutze --force zum Überschreiben).`);
  process.exit(0);
}

// 1. Parse Lore Quotes
let quotes = [];
try {
  if (fs.existsSync(LORE_QUOTES_PATH)) {
    const rawQuotes = JSON.parse(fs.readFileSync(LORE_QUOTES_PATH, 'utf8'));
    quotes = rawQuotes.map((q, idx) => ({
      id: idx + 1,
      text: q.text ? q.text.trim() : '',
      mood: q.class || 'radio-red',
      speaker: 'The Queen (Faith)'
    })).filter(q => q.text.length > 0);
    console.log(`✅ Loaded ${quotes.length} on-air quotes.`);
  } else {
    console.warn(`⚠️ Lore quotes not found (skipping): ${LORE_QUOTES_PATH}`);
  }
} catch (e) {
  console.warn('⚠️ Error loading lore quotes:', e.message);
}

// 2. Parse Chronicles Script
let chapters = [];
try {
  if (fs.existsSync(CHRONICLES_PATH)) {
    const rawText = fs.readFileSync(CHRONICLES_PATH, 'utf8');
    const rawBlocks = rawText.split(/^Chapter\s+/m);
    for (let i = 1; i < rawBlocks.length; i++) {
      const block = rawBlocks[i].trim();
      const firstLineEnd = block.indexOf('\n');
      const titleLine = firstLineEnd !== -1 ? block.slice(0, firstLineEnd).trim() : block;
      const cleanTitle = titleLine.replace(/^[\d.]+:\s*/, '').trim();
      const body = (firstLineEnd !== -1 ? block.slice(firstLineEnd) : '')
        .replace(/\[IMAGE:[^\]]+\]/g, '')
        .replace(/\r/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      chapters.push({
        chapterIndex: i,
        title: cleanTitle,
        synopsis: body.slice(0, 240).replace(/\n/g, ' ').trim() + '...',
        content: body
      });
    }
    console.log(`✅ Loaded ${chapters.length} chronicle chapters.`);
  } else {
    console.warn(`⚠️ Chronicles script not found (skipping): ${CHRONICLES_PATH}`);
  }
} catch (e) {
  console.warn('⚠️ Error loading chronicles:', e.message);
}

// 3. VIP Station North Curated Artists
const VIP_ARTISTS = [
  {
    name: 'Sade',
    genre: 'R&B / Soul',
    bio: 'Sade Adu CBE is a British-Nigerian singer, songwriter, and lead vocalist of her eponymous band. Revered as the timeless high priestess of sophisti-pop, smooth soul, and quiet storm, her sultry, velvet vocal texture defines late-night intimate radio.',
    albums: [
      { title: 'Diamond Life', year: '1984', tracks: ['Smooth Operator', 'Your Love Is King', 'Hang On to Your Love', 'Cherry Pie'] },
      { title: 'Promise', year: '1985', tracks: ['The Sweetest Taboo', 'Is It a Crime?', 'Never as Good as the First Time', 'Jezebel'] },
      { title: 'Stronger Than Pride', year: '1988', tracks: ['Paradise', 'Nothing Can Come Between Us', 'Keep Looking', 'Give It Up'] },
      { title: 'Love Deluxe', year: '1992', tracks: ['No Ordinary Love', 'Cherish the Day', 'Kiss of Life', 'Feel No Pain', 'Pearls'] },
      { title: 'Lovers Rock', year: '2000', tracks: ['By Your Side', 'King of Sorrow', 'Flow', 'All About Our Love'] },
      { title: 'Soldier of Love', year: '2010', tracks: ['Soldier of Love', 'The Moon and the Sky', 'Babyfather', 'In Another Time'] }
    ]
  },
  {
    name: 'Nas',
    genre: 'Hip-Hop',
    bio: 'Nas (Nasir Jones) is an American rapper from Queensbridge, New York City. Rooted in poetic realism, his 1994 debut Illmatic is universally hailed as the magnum opus of East Coast Golden-Era Hip-Hop.',
    albums: [
      { title: 'Illmatic', year: '1994', tracks: ['N.Y. State of Mind', 'Life\'s a Bitch', 'The World Is Yours', 'One Love', 'Memory Lane', 'It Ain\'t Hard to Tell'] },
      { title: 'It Was Written', year: '1996', tracks: ['If I Ruled the World (Imagine That)', 'The Message', 'Street Dreams', 'I Gave You Power'] },
      { title: 'Stillmatic', year: '2001', tracks: ['Ether', 'Got Ur Self A...', 'One Mic', 'You\'re Da Man'] },
      { title: 'God\'s Son', year: '2002', tracks: ['Made You Look', 'I Can', 'Get Down', 'Dance'] },
      { title: 'King\'s Disease', year: '2020', tracks: ['Ultra Black', 'Blue Benz', 'Car #85', 'All Bad'] }
    ]
  }
];

const artistsMap = {};
let count = 0;

for (const vip of VIP_ARTISTS) {
  artistsMap[vip.name.toLowerCase()] = vip;
  count++;
}

function cleanArtistData(rawArtist, defaultGenre) {
  if (!rawArtist || !rawArtist.name) return null;
  const name = rawArtist.name.trim();
  if (name.length < 2) return null;

  const key = name.toLowerCase();
  if (artistsMap[key]) return null;

  let bio = (rawArtist.bio || '').replace(/\r/g, '').replace(/\s+/g, ' ').trim();
  if (bio.length > 500) {
    bio = bio.slice(0, 497).trim() + '...';
  }

  const rawAlbums = Array.isArray(rawArtist.discography) ? rawArtist.discography : [];
  const albums = [];
  const seenTitles = new Set();

  for (const a of rawAlbums) {
    if (!a.title) continue;
    const cleanTitle = a.title.trim();
    const lowTitle = cleanTitle.toLowerCase();
    if (seenTitles.has(lowTitle)) continue;
    seenTitles.add(lowTitle);

    const tracks = Array.isArray(a.tracks)
      ? a.tracks.map(t => typeof t === 'string' ? t.trim() : (t.title || '')).filter(Boolean).slice(0, 6)
      : [];

    albums.push({
      title: cleanTitle,
      year: a.year || '',
      tracks
    });

    if (albums.length >= 8) break;
  }

  return {
    name,
    genre: rawArtist.genre || defaultGenre,
    bio: bio || null,
    albums
  };
}

try {
  if (fs.existsSync(RNB_LEXICON_PATH)) {
    const rawRnb = JSON.parse(fs.readFileSync(RNB_LEXICON_PATH, 'utf8'));
    for (const a of Object.values(rawRnb)) {
      const cleaned = cleanArtistData(a, 'R&B / Soul');
      if (cleaned) {
        artistsMap[cleaned.name.toLowerCase()] = cleaned;
        count++;
      }
    }
    console.log(`✅ Added R&B/Soul artists. Current total: ${count}`);
  } else {
    console.warn(`⚠️ R&B lexicon not found (skipping): ${RNB_LEXICON_PATH}`);
  }
} catch (e) {
  console.warn('⚠️ Error loading R&B lexicon:', e.message);
}

try {
  if (fs.existsSync(HIPHOP_LEXICON_PATH)) {
    const rawHiphop = JSON.parse(fs.readFileSync(HIPHOP_LEXICON_PATH, 'utf8'));
    for (const a of Object.values(rawHiphop)) {
      const cleaned = cleanArtistData(a, 'Hip-Hop');
      if (cleaned) {
        artistsMap[cleaned.name.toLowerCase()] = cleaned;
        count++;
      }
    }
    console.log(`✅ Added Hip-Hop artists. Current total: ${count}`);
  } else {
    console.warn(`⚠️ Hip-Hop lexicon not found (skipping): ${HIPHOP_LEXICON_PATH}`);
  }
} catch (e) {
  console.warn('⚠️ Error loading Hip-Hop lexicon:', e.message);
}

const masterDoc = {
  metadata: {
    title: 'Station North & Manjaro Lounge Master Lexicon',
    description: 'Unified knowledge base for Station North lore, characters, chronicles, on-air drops, and curated R&B/Hip-Hop discographies.',
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    artistsCount: Object.keys(artistsMap).length,
    chaptersCount: chapters.length,
    quotesCount: quotes.length
  },
  lore: {
    summary: 'Station North & Manjaro Lounge: The late-night audio sanctuary born within the brick walls of "The Bricks" in Baltimore. A sonic sanctuary bridging 90s/2000s velvet R&B, dusty vinyl boom-bap, heavy 808s, and the partnership of The Boss and The Queen.',
    motto: 'The Boss built the grid, and the Queen is the signal.',
    locations: [
      {
        name: 'The Bricks',
        city: 'Baltimore',
        description: 'An industrial warehouse fortress housing server racks, cooling infrastructure, and the underground vinyl sanctuary with the broadcast booth.'
      },
      {
        name: 'North Avenue',
        city: 'Baltimore',
        description: 'The rain-slicked boulevard where the Boss first stopped his Audi B6 and met Faith on a midnight crossing.'
      },
      {
        name: 'The Gray B6',
        city: 'Baltimore',
        description: 'The Boss\'s personal Audi A4 B6 Limousine in a distinctive metallic blue-gray (Blaugrau-Metallic). Features full black leather interior, original Harman & Kardon sound system for flawless late-night acoustic mastering, and a brutal slam-lowering (rappel-tiefergelegt) making even 16-inch rims look massive on the front axle.'
      }
    ],
    characters: {
      queen: {
        name: 'The Queen (Faith)',
        role: 'Host, Voice & Soul of Station North',
        voiceInfo: 'Faith - Gentle, Tender and Sweet (ElevenLabs: bIQlQ61Q7WgbyZAL7IWj)',
        description: 'Commanding, velvety, unshakeable. Rescued from the street into The Bricks, where her voice became the legendary heartbeat of Baltimore night owls.'
      },
      boss: {
        name: 'The Boss',
        role: 'Founder, Systems Architect & Code Engineer',
        description: 'Silent, calculated European engineer and developer. Drives the gray Audi B6, built the broadcast server infrastructure, and controls the audio transmission grid.'
      }
    },
    chapters,
    quotes
  },
  artists: artistsMap
};

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.writeFileSync(OUTPUT_PATH, JSON.stringify(masterDoc, null, 2), 'utf8');
const stats = fs.statSync(OUTPUT_PATH);
const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

console.log('\n🎉 MASTER LEXICON SUCCESSFULLY BUILT!');
console.log(`📁 File: ${OUTPUT_PATH}`);
console.log(`📊 Size: ${sizeMb} MB`);
console.log(`🎙️ Quotes: ${quotes.length}`);
console.log(`📖 Chapters: ${chapters.length}`);
console.log(`🎵 Artists: ${Object.keys(artistsMap).length}`);
