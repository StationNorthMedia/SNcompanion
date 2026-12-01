const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SessionKeyStore {
  constructor(storageDir) {
    this.file = path.join(storageDir, 'config', 'session_keys.json');
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    this.sessions = {};
    try {
      if (fs.existsSync(this.file)) {
        this.sessions = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      }
    } catch (e) {
      this.sessions = {};
    }
  }

  save() {
    try {
      fs.writeFileSync(this.file, JSON.stringify(this.sessions, null, 2), 'utf8');
    } catch (e) {}
  }

  parseCookies(req) {
    const raw = req.headers?.cookie || '';
    const out = {};
    raw.split(';').forEach(part => {
      const idx = part.indexOf('=');
      if (idx > 0) {
        const k = part.slice(0, idx).trim();
        const v = decodeURIComponent(part.slice(idx + 1).trim());
        out[k] = v;
      }
    });
    return out;
  }

  getSessionId(req) {
    const cookies = this.parseCookies(req);
    const sid = cookies.sn_sid || '';
    return /^[a-f0-9]{32}$/.test(sid) ? sid : null;
  }

  ensureSessionId(req, res) {
    let sid = this.getSessionId(req);
    if (!sid) {
      sid = crypto.randomBytes(16).toString('hex');
      const prev = res.getHeader('Set-Cookie');
      const cookie = `sn_sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
      if (prev) {
        res.setHeader('Set-Cookie', Array.isArray(prev) ? [...prev, cookie] : [prev, cookie]);
      } else {
        res.setHeader('Set-Cookie', cookie);
      }
    }
    return sid;
  }

  setSessionKey(req, res, apiKey, model) {
    const sid = this.ensureSessionId(req, res);
    if (!this.sessions[sid]) this.sessions[sid] = {};
    if (apiKey && !apiKey.includes('••')) {
      this.sessions[sid].apiKey = apiKey.trim();
    }
    if (model) this.sessions[sid].model = model;
    this.sessions[sid].onboarded = true;
    this.sessions[sid].updatedAt = new Date().toISOString();
    this.save();
    return sid;
  }

  markOnboarded(req, res, profile) {
    const sid = this.ensureSessionId(req, res);
    if (!this.sessions[sid]) this.sessions[sid] = {};
    this.sessions[sid].onboarded = true;
    this.sessions[sid].profile = profile;
    this.sessions[sid].updatedAt = new Date().toISOString();
    this.save();
    return sid;
  }

  isOnboarded(req) {
    const sid = this.getSessionId(req);
    return Boolean(sid && this.sessions[sid]?.onboarded);
  }

  resolveApiKey(req, serverConfig) {
    const sid = this.getSessionId(req);
    const sessionKey = sid ? this.sessions[sid]?.apiKey : '';
    return sessionKey || serverConfig.apiKey || process.env.GEMINI_API_KEY || '';
  }

  resolveModel(req, serverConfig) {
    const sid = this.getSessionId(req);
    return (sid && this.sessions[sid]?.model) || serverConfig.model || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  }
}

module.exports = { SessionKeyStore };
