const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const VALID_ROLES = ['wildcard', 'guest', 'admin'];
const COOKIE_NAME = 'sn_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 Tage

function sanitizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 40);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hashHex] = stored.split(':');
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch (e) {
    return false;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function dirSizeBytes(dirPath) {
  if (!fs.existsSync(dirPath)) return 0;
  let total = 0;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        total += dirSizeBytes(full);
      } else if (entry.isFile()) {
        total += fs.statSync(full).size;
      }
    }
  } catch (e) {}
  return total;
}

class UserStore {
  constructor(storageDir) {
    this.storageDir = storageDir;
    this.dbFile = path.join(storageDir, 'users.json');
    this.secretFile = path.join(storageDir, '.session_secret');
    this.userStorageRoot = process.env.SN_USER_STORAGE_ROOT
      ? path.resolve(process.env.SN_USER_STORAGE_ROOT)
      : path.join(storageDir, 'users');

    fs.mkdirSync(this.storageDir, { recursive: true });
    fs.mkdirSync(this.userStorageRoot, { recursive: true });

    this.jwtSecret = this._resolveSecret();
    this.data = this._load();
  }

  _resolveSecret() {
    if (process.env.SN_JWT_SECRET && process.env.SN_JWT_SECRET.trim().length >= 16) {
      return process.env.SN_JWT_SECRET.trim();
    }
    try {
      if (fs.existsSync(this.secretFile)) {
        const existing = fs.readFileSync(this.secretFile, 'utf8').trim();
        if (existing.length >= 16) return existing;
      }
    } catch (e) {}
    const generated = crypto.randomBytes(32).toString('hex');
    try {
      fs.writeFileSync(this.secretFile, generated, { mode: 0o600 });
    } catch (e) {}
    return generated;
  }

  _load() {
    if (!fs.existsSync(this.dbFile)) return { users: [] };
    try {
      const parsed = JSON.parse(fs.readFileSync(this.dbFile, 'utf8'));
      return Array.isArray(parsed.users) ? parsed : { users: [] };
    } catch (e) {
      return { users: [] };
    }
  }

  _save() {
    const tmp = `${this.dbFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.dbFile);
  }

  publicUser(u) {
    if (!u) return null;
    return {
      id: u.id,
      username: u.username,
      role: u.role,
      require_byok: Boolean(u.require_byok),
      perm_jellyfin_read: Boolean(u.perm_jellyfin_read),
      perm_navidrome_read: Boolean(u.perm_navidrome_read),
      perm_downloader_queue: Boolean(u.perm_downloader_queue),
      storage_quota_mb: Number(u.storage_quota_mb || 0),
      used_mb: this.getUserStorageUsageMb(u.username),
      token_version: Number(u.token_version || 1),
      created_at: u.created_at
    };
  }

  bootstrapAdmin() {
    const seedDemos = String(process.env.SN_SEED_DEMO_USERS ?? 'true').toLowerCase() !== 'false';
    const existingAdmin = this.data.users.find(u => u.role === 'admin');
    if (existingAdmin) {
      if (seedDemos) this.ensureDemoUsers();
      return { created: false, username: existingAdmin.username };
    }

    const adminUser = sanitizeUsername(process.env.SN_ADMIN_USER || 'admin') || 'admin';
    let adminPass = (process.env.SN_ADMIN_PASSWORD || '').trim();
    let generatedPass = false;
    if (!adminPass) {
      adminPass = crypto.randomBytes(9).toString('base64url');
      generatedPass = true;
    }

    // Falls ein Nicht-Admin mit demselben Namen existiert, zum Admin befördern oder neu anlegen
    const collision = this.data.users.find(u => u.username === adminUser);
    if (collision) {
      collision.role = 'admin';
      collision.password_hash = hashPassword(adminPass);
      collision.require_byok = false;
      collision.perm_jellyfin_read = true;
      collision.perm_navidrome_read = true;
      collision.perm_downloader_queue = true;
      this._save();
    } else {
      const now = new Date().toISOString();
      const userObj = {
        id: `u_${crypto.randomBytes(4).toString('hex')}`,
        username: adminUser,
        password_hash: hashPassword(adminPass),
        role: 'admin',
        require_byok: false,
        perm_jellyfin_read: true,
        perm_navidrome_read: true,
        perm_downloader_queue: true,
        storage_quota_mb: 0, // 0 = unbegrenzt für Admin
        created_at: now
      };
      this.data.users.push(userObj);
      this._save();
      fs.mkdirSync(this.getUserStorageDir(adminUser), { recursive: true });
    }

    if (generatedPass) {
      console.log(`[BOOTSTRAP] Root-Admin "${adminUser}" angelegt. Einmaliges Initial-Passwort: ${adminPass}`);
    } else {
      console.log(`[BOOTSTRAP] Root-Admin "${adminUser}" aus SN_ADMIN_USER/SN_ADMIN_PASSWORD angelegt.`);
    }
    if (seedDemos) this.ensureDemoUsers();
    return { created: true, username: adminUser };
  }

  ensureDemoUsers() {
    const demoPass = (process.env.SN_DEMO_PASSWORD || 'demo1234').trim();
    const wildcardName = sanitizeUsername(process.env.SN_DEMO_WILDCARD_USER || 'demo-wildcard') || 'demo-wildcard';
    const guestName = sanitizeUsername(process.env.SN_DEMO_GUEST_USER || 'demo-guest') || 'demo-guest';
    const created = [];
    const specs = [
      {
        username: wildcardName,
        role: 'wildcard',
        require_byok: true,
        perm_jellyfin_read: false,
        perm_navidrome_read: false,
        perm_downloader_queue: false,
        storage_quota_mb: 0
      },
      {
        username: guestName,
        role: 'guest',
        require_byok: false,
        perm_jellyfin_read: true,
        perm_navidrome_read: true,
        perm_downloader_queue: true,
        storage_quota_mb: 5120
      }
    ];
    for (const spec of specs) {
      if (this.findByUsername(spec.username)) continue;
      const u = {
        id: `u_${crypto.randomBytes(4).toString('hex')}`,
        username: spec.username,
        password_hash: hashPassword(demoPass),
        role: spec.role,
        require_byok: spec.require_byok,
        perm_jellyfin_read: spec.perm_jellyfin_read,
        perm_navidrome_read: spec.perm_navidrome_read,
        perm_downloader_queue: spec.perm_downloader_queue,
        storage_quota_mb: spec.storage_quota_mb,
        created_at: new Date().toISOString()
      };
      this.data.users.push(u);
      fs.mkdirSync(this.getUserStorageDir(spec.username), { recursive: true });
      created.push(this.publicUser(u));
    }
    if (created.length) this._save();
    return created;
  }

  getUserStorageDir(username) {
    const safe = sanitizeUsername(username) || 'unknown';
    return path.join(this.userStorageRoot, safe);
  }

  getUserStorageUsageMb(username) {
    const bytes = dirSizeBytes(this.getUserStorageDir(username));
    return Math.round((bytes / (1024 * 1024)) * 100) / 100;
  }

  findById(id) {
    return this.data.users.find(u => u.id === id) || null;
  }

  findByUsername(username) {
    const safe = sanitizeUsername(username);
    return this.data.users.find(u => u.username === safe) || null;
  }

  registerUser({ username, password }) {
    const safe = sanitizeUsername(username);
    if (!safe || safe.length < 2) {
      throw new Error('Benutzername muss mindestens 2 erlaubte Zeichen (a-z, 0-9, ., _, -) enthalten.');
    }
    if (!password || String(password).length < 4) {
      throw new Error('Passwort muss mindestens 4 Zeichen lang sein.');
    }
    if (this.findByUsername(safe)) {
      throw new Error('Dieser Benutzername ist bereits vergeben.');
    }

    const userObj = {
      id: `u_${crypto.randomBytes(4).toString('hex')}`,
      username: safe,
      password_hash: hashPassword(password),
      role: 'wildcard',
      require_byok: true,
      perm_jellyfin_read: false,
      perm_navidrome_read: false,
      perm_downloader_queue: false,
      storage_quota_mb: 0,
      created_at: new Date().toISOString()
    };
    this.data.users.push(userObj);
    this._save();
    fs.mkdirSync(this.getUserStorageDir(safe), { recursive: true });
    return this.publicUser(userObj);
  }

  authenticate(username, password) {
    const user = this.findByUsername(username);
    if (!user) return null;
    if (!verifyPassword(password, user.password_hash)) return null;
    return this.publicUser(user);
  }

  signSessionToken(user) {
    const payload = {
      uid: user.id,
      username: user.username,
      exp: Date.now() + SESSION_TTL_MS
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', this.jwtSecret).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifySessionToken(token) {
    if (!token || !token.includes('.')) return null;
    const [encoded, sig] = token.split('.');
    try {
      const expectedSig = crypto.createHmac('sha256', this.jwtSecret).update(encoded).digest('base64url');
      const a = Buffer.from(sig);
      const b = Buffer.from(expectedSig);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (!payload.uid || !payload.exp || Date.now() > payload.exp) return null;
      const user = this.findById(payload.uid);
      return user ? this.publicUser(user) : null;
    } catch (e) {
      return null;
    }
  }

  setSessionCookie(res, user, req) {
    const token = this.signSessionToken(user);
    const isHttps = Boolean(req?.socket?.encrypted || req?.headers?.['x-forwarded-proto'] === 'https');
    const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
    const cookie = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      `Max-Age=${maxAgeSec}`,
      'HttpOnly',
      'SameSite=Lax',
      isHttps ? 'Secure' : ''
    ].filter(Boolean).join('; ');
    const prev = res.getHeader('Set-Cookie');
    const next = Array.isArray(prev) ? [...prev, cookie] : prev ? [prev, cookie] : [cookie];
    res.setHeader('Set-Cookie', next);
  }

  clearSessionCookie(res) {
    const cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
    const prev = res.getHeader('Set-Cookie');
    const next = Array.isArray(prev) ? [...prev, cookie] : prev ? [prev, cookie] : [cookie];
    res.setHeader('Set-Cookie', next);
  }

  getSessionUser(req) {
    const cookies = parseCookies(req);
    const token = cookies[COOKIE_NAME];
    return this.verifySessionToken(token);
  }

  listUsers() {
    return this.data.users.map(u => this.publicUser(u));
  }

  getStats() {
    const users = this.data.users;
    return {
      total: users.length,
      wildcards: users.filter(u => u.role === 'wildcard').length,
      guests: users.filter(u => u.role === 'guest').length,
      admins: users.filter(u => u.role === 'admin').length
    };
  }

  updateUser(id, patch, actorId) {
    const user = this.findById(id);
    if (!user) throw new Error('User nicht gefunden.');

    if (patch.role !== undefined) {
      if (!VALID_ROLES.includes(patch.role)) {
        throw new Error('Ungültige Rolle.');
      }
      if (user.role === 'admin' && patch.role !== 'admin') {
        const adminCount = this.data.users.filter(u => u.role === 'admin').length;
        if (adminCount <= 1) {
          throw new Error('Der letzte Admin darf nicht herabgestuft werden.');
        }
        if (user.id === actorId) {
          throw new Error('Du kannst dich nicht selbst als Admin entfernen.');
        }
      }
      user.role = patch.role;
    }

    if (patch.require_byok !== undefined) user.require_byok = Boolean(patch.require_byok);
    if (patch.perm_jellyfin_read !== undefined) user.perm_jellyfin_read = Boolean(patch.perm_jellyfin_read);
    if (patch.perm_navidrome_read !== undefined) user.perm_navidrome_read = Boolean(patch.perm_navidrome_read);
    if (patch.perm_downloader_queue !== undefined) user.perm_downloader_queue = Boolean(patch.perm_downloader_queue);
    if (patch.storage_quota_mb !== undefined) {
      const mb = Math.max(0, Math.round(Number(patch.storage_quota_mb) || 0));
      user.storage_quota_mb = mb;
    }

    this._save();
    return this.publicUser(user);
  }

  resetUserPassword(id, newPassword) {
    const user = this.findById(id);
    if (!user) throw new Error('User nicht gefunden.');
    if (!newPassword || String(newPassword).length < 4) {
      throw new Error('Neues Passwort muss mindestens 4 Zeichen lang sein.');
    }
    user.password_hash = hashPassword(newPassword);
    user.token_version = Number(user.token_version || 1) + 1;
    this._save();
    return true;
  }

  signProfileRecoveryToken(user) {
    const u = this.findById(user.id);
    if (!u) throw new Error('User nicht gefunden.');
    const payload = {
      uid: u.id,
      tv: Number(u.token_version || 1),
      type: 'snprofile',
      iat: Date.now()
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', this.jwtSecret).update(encoded).digest('base64url');
    return `sn_pt_${encoded}.${sig}`;
  }

  verifyProfileRecoveryToken(token) {
    if (!token || !String(token).startsWith('sn_pt_')) return null;
    const raw = String(token).slice(6);
    if (!raw.includes('.')) return null;
    const [encoded, sig] = raw.split('.');
    try {
      const expectedSig = crypto.createHmac('sha256', this.jwtSecret).update(encoded).digest('base64url');
      const a = Buffer.from(sig);
      const b = Buffer.from(expectedSig);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (payload.type !== 'snprofile' || !payload.uid) return null;
      const user = this.findById(payload.uid);
      if (!user) return null;
      if (Number(payload.tv || 1) !== Number(user.token_version || 1)) return null;
      return this.publicUser(user);
    } catch (e) {
      return null;
    }
  }

  revokeProfileTokens(id) {
    const user = this.findById(id);
    if (!user) throw new Error('User nicht gefunden.');
    user.token_version = Number(user.token_version || 1) + 1;
    this._save();
    return Number(user.token_version);
  }

  deleteUser(id, actorId) {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx === -1) throw new Error('User nicht gefunden.');
    if (this.data.users[idx].id === actorId) {
      throw new Error('Du kannst deinen eigenen Admin-Account nicht löschen.');
    }
    if (this.data.users[idx].role === 'admin') {
      const adminCount = this.data.users.filter(u => u.role === 'admin').length;
      if (adminCount <= 1) {
        throw new Error('Der letzte Admin kann nicht gelöscht werden.');
      }
    }
    this.data.users.splice(idx, 1);
    this._save();
    return true;
  }
}

module.exports = { UserStore, sanitizeUsername };
