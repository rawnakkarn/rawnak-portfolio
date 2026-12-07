/* =========================================================
   routes/materials.js — Study materials API
   ========================================================= */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('../db/init');
const requireAdmin = require('../middleware/auth');
const { OAuth2Client } = require('google-auth-library');

const UPLOAD_ROOT = path.resolve(__dirname, '../uploads');
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

const MIME_TYPES = {
  pdf: new Set(['application/pdf']),
  image: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  video: new Set(['video/mp4', 'video/webm', 'video/quicktime'])
};

function folderFor(type) {
  return type === 'image' ? 'images' : type === 'video' ? 'videos' : 'pdfs';
}

function hasValidSignature(filePath, mimeType) {
  const fd = fs.openSync(filePath, 'r');
  const header = Buffer.alloc(16);
  let bytesRead;
  try {
    bytesRead = fs.readSync(fd, header, 0, header.length, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (mimeType === 'application/pdf') return header.subarray(0, 5).toString() === '%PDF-';
  if (mimeType === 'image/jpeg') return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  if (mimeType === 'image/png') return header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimeType === 'image/gif') return ['GIF87a', 'GIF89a'].includes(header.subarray(0, 6).toString());
  if (mimeType === 'image/webp') return bytesRead >= 12 && header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP';
  if (mimeType === 'video/mp4' || mimeType === 'video/quicktime') return bytesRead >= 12 && header.toString('ascii', 4, 8) === 'ftyp';
  if (mimeType === 'video/webm') return header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return false;
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Choose the destination from the actual file MIME type, not a client-
    // supplied form field. The type field is validated after parsing.
    const type = Object.keys(MIME_TYPES).find(key => MIME_TYPES[key].has(file.mimetype));
    if (!type) return cb(new Error('Unsupported file type'));
    const dest = path.join(UPLOAD_ROOT, folderFor(type));
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
    cb(null, `${Date.now()}_${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const supported = Object.values(MIME_TYPES).some(types => types.has(file.mimetype));
    cb(supported ? null : new Error('Only PDF, JPG, PNG, WEBP, GIF, MP4, MOV and WEBM files are allowed'), supported);
  }
});

/* ---- List materials (public metadata) ---- */
router.get('/', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT id, title, description, category, file_type, file_path,
             file_size, mime_type, thumbnail, requires_auth, downloads, created_at
      FROM study_materials
      ORDER BY created_at DESC
    `).all();
    res.json(rows);
  } catch (err) {
    console.error('[materials] list failed:', err);
    res.status(500).json({ error: 'Could not list materials' });
  }
});

/* ---- Upload (admin) ---- */
router.post('/', requireAdmin, (req, res, next) => {
  upload.single('file')(req, res, err => {
    if (err) {
      const status = err instanceof multer.MulterError ? 400 : 415;
      return res.status(status).json({ error: err.message || 'Upload failed' });
    }
    next();
  });
}, (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file received' });

  const title = (req.body.title || '').trim();
  const description = (req.body.description || '').trim();
  const category = (req.body.category || '').trim();
  const fileType = (req.body.file_type || '').toLowerCase();
  const detectedType = Object.keys(MIME_TYPES).find(key => MIME_TYPES[key].has(req.file.mimetype));

  if (!title || title.length > 160 || description.length > 2000 || category.length > 100) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'Title is required; title, description or category is too long' });
  }
  let signatureValid = false;
  try {
    signatureValid = hasValidSignature(req.file.path, req.file.mimetype);
  } catch (err) {
    console.warn('[materials] could not inspect uploaded file:', err.message);
  }
  if (!MIME_TYPES[fileType] || fileType !== detectedType || !signatureValid) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'Selected file type does not match the uploaded file' });
  }

  const relative = path.posix.join(folderFor(fileType), path.basename(req.file.filename));
  try {
    const info = db.prepare(`
      INSERT INTO study_materials
        (title, description, category, file_type, file_path, file_size, mime_type)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(title, description || null, category || null, fileType, relative, req.file.size, req.file.mimetype);
    res.status(201).json({ ok: true, id: info.lastInsertRowid, file_path: relative });
  } catch (err) {
    console.error('[materials] insert failed:', err);
    fs.unlink(req.file.path, () => {});
    res.status(500).json({ error: 'Could not save material' });
  }
});

/* ---- Delete (admin) ---- */
router.delete('/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid material ID' });

  try {
    const row = db.prepare('SELECT file_path FROM study_materials WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Not found' });

    const full = path.resolve(UPLOAD_ROOT, row.file_path);
    if (!full.startsWith(UPLOAD_ROOT + path.sep)) {
      return res.status(400).json({ error: 'Invalid stored file path' });
    }

    db.prepare('DELETE FROM study_materials WHERE id = ?').run(id);
    fs.unlink(full, err => {
      if (err && err.code !== 'ENOENT') console.warn('[materials] file remove failed:', err.message);
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('[materials] delete failed:', err);
    res.status(500).json({ error: 'Could not delete material' });
  }
});


/* ---- Serve a material only to a verified signed-in user ---- */
router.get('/:id/file', async (req, res) => {
  const id = Number(req.params.id);
  const authorization = req.get('authorization') || '';
  const credential = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid material ID' });
  if (!credential || !GOOGLE_CLIENT_ID) return res.status(401).json({ error: 'Please sign in with Google' });

  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload || !payload.email_verified) return res.status(401).json({ error: 'A verified Google account is required' });
    const user = db.prepare('SELECT id FROM users WHERE google_id = ?').get(payload.sub);
    if (!user) return res.status(401).json({ error: 'Please sign in again' });

    const material = db.prepare('SELECT file_path, mime_type, title FROM study_materials WHERE id = ?').get(id);
    if (!material) return res.status(404).json({ error: 'Material not found' });
    const full = path.resolve(UPLOAD_ROOT, material.file_path);
    if (!full.startsWith(UPLOAD_ROOT + path.sep)) return res.status(400).json({ error: 'Invalid stored file path' });

    res.set({
      'Content-Type': material.mime_type || 'application/octet-stream',
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    return res.sendFile(full, err => {
      if (err && !res.headersSent) res.status(err.statusCode || 404).json({ error: 'File unavailable' });
    });
  } catch (err) {
    console.warn('[materials] file authorization failed:', err.message);
    return res.status(401).json({ error: 'Google sign-in expired. Please sign in again.' });
  }
});

/* ---- Log a download using a verified Google ID token ---- */
router.post('/:id/download', async (req, res) => {
  const id = Number(req.params.id);
  const { credential } = req.body || {};
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid material ID' });
  if (!credential || !GOOGLE_CLIENT_ID) {
    return res.status(401).json({ error: 'Please sign in with Google again to download' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload || !payload.email_verified) {
      return res.status(401).json({ error: 'A verified Google account is required' });
    }

    const user = db.prepare('SELECT id FROM users WHERE google_id = ?').get(payload.sub);
    if (!user) return res.status(401).json({ error: 'Please sign in again' });

    const material = db.prepare('SELECT id FROM study_materials WHERE id = ?').get(id);
    if (!material) return res.status(404).json({ error: 'Material not found' });

    const logDownload = db.transaction(() => {
      db.prepare('UPDATE study_materials SET downloads = downloads + 1 WHERE id = ?').run(id);
      db.prepare('INSERT INTO download_logs (user_id, material_id) VALUES (?, ?)').run(user.id, id);
    });
    logDownload();
    res.json({ ok: true });
  } catch (err) {
    console.error('[materials] download verification/log failed:', err.message);
    res.status(401).json({ error: 'Google sign-in expired. Please sign in again.' });
  }
});

module.exports = router;
