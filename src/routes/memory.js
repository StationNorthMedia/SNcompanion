const fs = require('fs');
const path = require('path');

function getMemoryFile(storageDir) {
  const dir = path.join(storageDir, 'memory');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'facts.json');
}

function readFacts(storageDir) {
  const file = getMemoryFile(storageDir);
  if (!fs.existsSync(file)) return [];
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeFacts(storageDir, facts) {
  fs.writeFileSync(getMemoryFile(storageDir), JSON.stringify(facts, null, 2), 'utf8');
}

function addFact(storageDir, factText, category = 'general') {
  const clean = String(factText || '').trim();
  if (!clean) return null;
  const facts = readFacts(storageDir);
  if (facts.some(f => f.text.toLowerCase() === clean.toLowerCase())) return null;
  const item = {
    id: `fact_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    text: clean,
    category,
    createdAt: new Date().toISOString()
  };
  facts.push(item);
  writeFacts(storageDir, facts);
  return item;
}

function getMemoryPromptBlock(storageDir) {
  const facts = readFacts(storageDir);
  if (!facts.length) return '';
  const lines = facts.slice(-20).map(f => `- ${f.text}`);
  return `\n\nBEKANNTE FAKTEN ÜBER DEN NUTZER (Langzeit-Gedächtnis):\n${lines.join('\n')}`;
}

function handleMemoryRoutes(req, res, storageDir) {
  const urlObj = new URL(req.url, 'http://localhost');
  if (urlObj.pathname !== '/api/memory') return false;

  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ facts: readFacts(storageDir) }));
    return true;
  }

  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const item = addFact(storageDir, payload.text || payload.fact, payload.category || 'user');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ status: 'ok', item, facts: readFacts(storageDir) }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return true;
  }

  if (req.method === 'DELETE') {
    const id = urlObj.searchParams.get('id');
    const facts = readFacts(storageDir).filter(f => f.id !== id);
    writeFacts(storageDir, facts);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ status: 'ok', facts }));
    return true;
  }

  return false;
}

module.exports = { handleMemoryRoutes, addFact, getMemoryPromptBlock };
