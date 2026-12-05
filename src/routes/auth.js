const { sendJson, readJsonBody } = require('../plugins/http_client');
const { getUserIntegrations, saveUserIntegrations } = require('./integrations');

async function handleAuthRoutes(req, res, { userStore, storageDir }) {
  const urlObj = new URL(req.url, 'http://localhost');
  const p = urlObj.pathname;

  if (p === '/api/auth/me' && req.method === 'GET') {
    const user = userStore.getSessionUser(req);
    sendJson(res, 200, {
      authenticated: Boolean(user),
      user: user || null
    });
    return true;
  }

  if (p === '/api/auth/login' && req.method === 'POST') {
    const parsed = await readJsonBody(req, res, 16 * 1024);
    if (!parsed.ok) return true;
    const { username, password } = parsed.data || {};
    const user = userStore.authenticate(username, password);
    if (!user) {
      sendJson(res, 401, { error: 'Benutzername oder Passwort falsch.' });
      return true;
    }
    userStore.setSessionCookie(res, user, req);
    sendJson(res, 200, { ok: true, user });
    return true;
  }

  if (p === '/api/auth/register' && req.method === 'POST') {
    const parsed = await readJsonBody(req, res, 16 * 1024);
    if (!parsed.ok) return true;
    try {
      const { username, password } = parsed.data || {};
      const user = userStore.registerUser({ username, password });
      userStore.setSessionCookie(res, user, req);
      sendJson(res, 201, { ok: true, user });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return true;
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    userStore.clearSessionCookie(res);
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (p === '/api/auth/profile-token' && req.method === 'POST') {
    const user = userStore.getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: 'Nicht angemeldet', code: 'AUTH_REQUIRED' });
      return true;
    }
    try {
      const token = userStore.signProfileRecoveryToken(user);
      sendJson(res, 200, { ok: true, token });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return true;
  }

  if (p === '/api/auth/login-profile' && req.method === 'POST') {
    const parsed = await readJsonBody(req, res, 16 * 1024);
    if (!parsed.ok) return true;
    const token = parsed.data?.token;
    const user = userStore.verifyProfileRecoveryToken(token);
    if (!user) {
      sendJson(res, 401, { error: 'Profil-Token ungültig oder widerrufen.' });
      return true;
    }
    userStore.setSessionCookie(res, user, req);
    sendJson(res, 200, { ok: true, user });
    return true;
  }

  if (p === '/api/auth/revoke-profile-tokens' && req.method === 'POST') {
    const user = userStore.getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: 'Nicht angemeldet', code: 'AUTH_REQUIRED' });
      return true;
    }
    const tv = userStore.revokeProfileTokens(user.id);
    sendJson(res, 200, { ok: true, token_version: tv });
    return true;
  }

  if (p === '/api/auth/storage-usage' && req.method === 'GET') {
    const user = userStore.getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: 'Nicht angemeldet', code: 'AUTH_REQUIRED' });
      return true;
    }
    sendJson(res, 200, {
      used_mb: userStore.getUserStorageUsageMb(user.username),
      quota_mb: user.storage_quota_mb || 0,
      storage_dir: userStore.getUserStorageDir(user.username)
    });
    return true;
  }

  // --- ADMIN CONTROL PLANE ---
  if (p.startsWith('/api/admin/')) {
    const actor = userStore.getSessionUser(req);
    if (!actor) {
      sendJson(res, 401, { error: 'Nicht angemeldet', code: 'AUTH_REQUIRED' });
      return true;
    }
    if (actor.role !== 'admin') {
      sendJson(res, 403, { error: 'Nur Admins haben Zugriff auf das Admin-Panel.' });
      return true;
    }

    if (p === '/api/admin/users' && req.method === 'GET') {
      const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
      const roleFilter = (urlObj.searchParams.get('role') || '').trim().toLowerCase();
      let users = userStore.listUsers();
      if (q) users = users.filter(u => u.username.toLowerCase().includes(q) || u.id.toLowerCase().includes(q));
      if (roleFilter && roleFilter !== 'all') users = users.filter(u => u.role === roleFilter);
      sendJson(res, 200, {
        stats: userStore.getStats(),
        users
      });
      return true;
    }

    if (p === '/api/admin/demo-user' && req.method === 'POST') {
      const created = userStore.ensureDemoUsers();
      sendJson(res, 200, { ok: true, createdCount: created.length, created, stats: userStore.getStats() });
      return true;
    }

    if (p === '/api/admin/export-integrations' && req.method === 'GET') {
      const cfg = storageDir ? getUserIntegrations(storageDir, actor.id, { fallbackAdminDefault: true }) : {};
      sendJson(res, 200, { ok: true, integrations: cfg });
      return true;
    }

    if (p === '/api/admin/import-integrations' && req.method === 'POST') {
      if (!storageDir) {
        sendJson(res, 500, { error: 'StorageDir fehlt.' });
        return true;
      }
      const parsed = await readJsonBody(req, res, 64 * 1024);
      if (!parsed.ok) return true;
      const incoming = parsed.data?.integrations || parsed.data || {};
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        sendJson(res, 400, { error: 'Ungültiges Integrations-Format.' });
        return true;
      }
      saveUserIntegrations(storageDir, actor.id, incoming);
      sendJson(res, 200, { ok: true });
      return true;
    }

    const switchMatch = p.match(/^\/api\/admin\/switch-user\/([^/]+)$/);
    if (switchMatch && req.method === 'POST') {
      const targetId = decodeURIComponent(switchMatch[1]);
      const target = userStore.findById(targetId);
      if (!target) {
        sendJson(res, 404, { error: 'User nicht gefunden.' });
        return true;
      }
      const pub = userStore.publicUser(target);
      userStore.setSessionCookie(res, pub, req);
      sendJson(res, 200, { ok: true, user: pub });
      return true;
    }

    const patchMatch = p.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (patchMatch && req.method === 'PATCH') {
      const targetId = decodeURIComponent(patchMatch[1]);
      const parsed = await readJsonBody(req, res, 16 * 1024);
      if (!parsed.ok) return true;
      try {
        const updated = userStore.updateUser(targetId, parsed.data || {}, actor.id);
        sendJson(res, 200, { ok: true, user: updated, stats: userStore.getStats() });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    if (patchMatch && req.method === 'DELETE') {
      const targetId = decodeURIComponent(patchMatch[1]);
      try {
        userStore.deleteUser(targetId, actor.id);
        sendJson(res, 200, { ok: true, stats: userStore.getStats() });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    const resetMatch = p.match(/^\/api\/admin\/users\/([^/]+)\/reset-password$/);
    if (resetMatch && req.method === 'POST') {
      const targetId = decodeURIComponent(resetMatch[1]);
      const parsed = await readJsonBody(req, res, 16 * 1024);
      if (!parsed.ok) return true;
      try {
        userStore.resetUserPassword(targetId, parsed.data?.password);
        sendJson(res, 200, { ok: true });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    const revokeMatch = p.match(/^\/api\/admin\/users\/([^/]+)\/revoke-tokens$/);
    if (revokeMatch && req.method === 'POST') {
      const targetId = decodeURIComponent(revokeMatch[1]);
      try {
        const tv = userStore.revokeProfileTokens(targetId);
        sendJson(res, 200, { ok: true, token_version: tv });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    sendJson(res, 404, { error: 'Admin-Route nicht gefunden.' });
    return true;
  }

  return false;
}

module.exports = { handleAuthRoutes };
