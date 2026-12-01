const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class CacheManager {
  constructor(storageDir) {
    this.ttsDir = path.join(storageDir, 'cache', 'tts');
    fs.mkdirSync(this.ttsDir, { recursive: true });
  }

  getTtsKey(companion, voice, lang, text) {
    return crypto
      .createHash('sha256')
      .update(`${companion}|${voice}|${lang}|${text}`)
      .digest('hex');
  }

  getTts(companion, voice, lang, text) {
    const key = this.getTtsKey(companion, voice, lang, text);
    const binPath = path.join(this.ttsDir, `${key}.bin`);
    const metaPath = path.join(this.ttsDir, `${key}.json`);
    if (!fs.existsSync(binPath) || !fs.existsSync(metaPath)) return null;
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      const buffer = fs.readFileSync(binPath);
      return { buffer, contentType: meta.contentType || 'audio/mpeg' };
    } catch (e) {
      return null;
    }
  }

  setTts(companion, voice, lang, text, buffer, contentType) {
    if (!buffer || buffer.length === 0) return;
    const key = this.getTtsKey(companion, voice, lang, text);
    try {
      fs.writeFileSync(path.join(this.ttsDir, `${key}.bin`), buffer);
      fs.writeFileSync(
        path.join(this.ttsDir, `${key}.json`),
        JSON.stringify({ contentType, size: buffer.length, createdAt: new Date().toISOString() })
      );
    } catch (e) {
      console.warn('[cache_manager] Write failed:', e.message);
    }
  }
}

module.exports = { CacheManager };
