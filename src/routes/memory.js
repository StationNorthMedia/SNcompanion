const fs = require('fs');
const path = require('path');
const { sendJson, readJsonBody } = require('../plugins/http_client');

function normalizeSid(sid) {
  const s = String(sid || '').trim();
  return /^[a-f0-9]{32}$/.test(s) ? s : 'default';
}

function getMemoryFile(storageDir, sid = 'default') {
  const dir = path.join(storageDir, 'memory');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `facts_${normalizeSid(sid)}.json`);
}

function readFacts(storageDir, sid = 'default') {
  const file = getMemoryFile(storageDir, sid);
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function writeFacts(storageDir, facts, sid = 'default') {
  fs.writeFileSync(getMemoryFile(storageDir, sid), JSON.stringify(facts, null, 2), 'utf8');
}

function addFact(storageDir, factText, category = 'general', sid = 'default') {
  const clean = String(factText || '').trim().slice(0, 500);
  if (!clean) return null;
  const facts = readFacts(storageDir, sid);
  if (facts.some(f => f.text.toLowerCase() === clean.toLowerCase())) return null;
  const item = {
    id: `fact_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    text: clean,
    category: String(category || 'general').slice(0, 40),
    createdAt: new Date().toISOString()
  };
  facts.push(item);
  writeFacts(storageDir, facts, sid);
  return item;
}

function getMemoryPromptBlock(storageDir, sid = 'default') {
  const facts = readFacts(storageDir, sid);
  if (!facts.length) return '';
  const lines = facts.slice(-20).map(f => `- ${f.text}`);
  return `\n\nBEKANNTE FAKTEN ÜBER DEN NUTZER (Langzeit-Gedächtnis):\n${lines.join('\n')}`;
}

async function handleMemoryRoutes(req, res, opts) {
  const storageDir = typeof opts === 'string' ? opts : opts.storageDir;
  const sessionKeys = typeof opts === 'object' ? opts.sessionKeys : null;

  const urlObj = new URL(req.url, 'http://localhost');
  if (urlObj.pathname !== '/api/memory') return false;

  if (req.method === 'GET') {
    const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
    sendJson(res, 200, { facts: readFacts(storageDir, sid) });
    return true;
  }

  if (req.method === 'POST') {
    const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
    const parsed = await readJsonBody(req, res, 32 * 1024);
    if (!parsed.ok) return true;

    const payload = parsed.data || {};
    const text = String(payload.text || payload.fact || '').trim();
    if (!text) {
      sendJson(res, 400, { error: 'Fakt-Text fehlt' });
      return true;
    }
    const item = addFact(storageDir, text, payload.category || 'user', sid);
    sendJson(res, 200, { status: 'ok', item, facts: readFacts(storageDir, sid) });
    return true;
  }

  if (req.method === 'DELETE') {
    const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
    const id = urlObj.searchParams.get('id');
    if (!id) {
      sendJson(res, 400, { error: 'Fact ID fehlt' });
      return true;
    }
    const facts = readFacts(storageDir, sid);
    const idx = facts.findIndex(f => f.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Eintrag nicht gefunden' });
      return true;
    }
    facts.splice(idx, 1);
    writeFacts(storageDir, facts, sid);
    sendJson(res, 200, { status: 'ok', facts });
    return true;
  }

  return false;
}

module.exports = { handleMemoryRoutes, addFact, getMemoryPromptBlock };
