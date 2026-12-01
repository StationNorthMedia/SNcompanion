const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ALLOWED_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm'
]);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB

function getUploadDir(storageDir) {
  const dir = path.join(storageDir, 'uploads_temp');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function readUploadedMedia(storageDir, mediaId) {
  if (!mediaId || !/^[a-zA-Z0-9_-]+$/.test(mediaId)) return null;
  const dir = getUploadDir(storageDir);
  const metaPath = path.join(dir, `${mediaId}.json`);
  const binPath = path.join(dir, `${mediaId}.bin`);
  if (!fs.existsSync(metaPath) || !fs.existsSync(binPath)) return null;
  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const dataBase64 = fs.readFileSync(binPath).toString('base64');
    return { ...meta, dataBase64 };
  } catch (e) {
    return null;
  }
}

function handleMediaRoutes(req, res, storageDir) {
  if (req.url !== '/api/media/upload' || req.method !== 'POST') return false;

  let body = '';
  let size = 0;
  let aborted = false;

  req.on('data', chunk => {
    size += chunk.length;
    if (size > MAX_UPLOAD_BYTES * 1.4) {
      aborted = true;
      res.writeHead(413, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Datei zu groß (max. 12 MB)' }));
      req.destroy();
      return;
    }
    body += chunk;
  });

  req.on('end', () => {
    if (aborted) return;
    try {
      const payload = JSON.parse(body || '{}');
      const mimeType = String(payload.mimeType || '').toLowerCase().split(';')[0].trim();
      const filename = path.basename(String(payload.filename || 'upload.bin')).replace(/[^a-zA-Z0-9._-]/g, '_');
      const rawB64 = String(payload.dataBase64 || '').replace(/^data:[^;]+;base64,/, '');

      if (!ALLOWED_MIMES.has(mimeType)) {
        res.writeHead(415, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: `Dateityp nicht erlaubt: ${mimeType}` }));
        return;
      }

      const buf = Buffer.from(rawB64, 'base64');
      if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Ungültige Dateigröße (max. 12 MB)' }));
        return;
      }

      const mediaId = `m_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const dir = getUploadDir(storageDir);
      fs.writeFileSync(path.join(dir, `${mediaId}.bin`), buf);
      fs.writeFileSync(
        path.join(dir, `${mediaId}.json`),
        JSON.stringify({ mediaId, filename, mimeType, size: buf.length, createdAt: new Date().toISOString() })
      );

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ status: 'ok', mediaId, filename, mimeType, size: buf.length }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
  });
  return true;
}

module.exports = { handleMediaRoutes, readUploadedMedia };
