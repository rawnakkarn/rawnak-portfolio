/* =========================================================
   routes/materials.js — Study materials API
     GET    /api/materials             public list
     POST   /api/materials             admin upload
     DELETE /api/materials/:id         admin delete
     POST   /api/materials/:id/download  log a download
   ========================================================= */

const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const db       = require('../db/init');
const requireAdmin = require('../middleware/auth');

const UPLOAD_ROOT = path.resolve(__dirname, '../uploads');

// Pick subfolder based on file_type form field
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const t = (req.body.file_type || 'pdf').toLowerCase();
    const sub = t === 'image' ? 'images' : t === 'video' ? 'videos' : 'pdfs';
    const dest = path.join(UPLOAD_ROOT, sub);
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^\w.\-]+/g, '_');
    cb(null, Date.now() + '_' + safe);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 } // 200 MB
});

/* ---- List materials (public) ---- */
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
router.post('/', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file received' });
  const { title, description, category, file_type } = req.body;
  if (!title)     return res.status(400).json({ error: 'Title required' });
  if (!file_type) return res.status(400).json({ error: 'file_type required' });

  // Store path relative to /uploads (so the frontend builds /uploads/<path>)
  const sub = file_type === 'image' ? 'images' : file_type === 'video' ? 'videos' : 'pdfs';
  const relative = path.posix.join(sub, req.file.filename);

  try {
    const info = db.prepare(`
      INSERT INTO study_materials
        (title, description, category, file_type, file_path, file_size, mime_type)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      title.trim(),
      description || null,
      category || null,
      file_type,
      relative,
      req.file.size,
      req.file.mimetype
    );
    res.json({ ok: true, id: info.lastInsertRowid, file_path: relative });
  } catch (err) {
    console.error('[materials] insert failed:', err);
    // if DB write fails, remove the orphan file
    fs.unlink(req.file.path, () => {});
    res.status(500).json({ error: 'Could not save material' });
  }
});

/* ---- Delete (admin) ---- */
router.delete('/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT file_path FROM study_materials WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Not found' });

  db.prepare('DELETE FROM study_materials WHERE id = ?').run(id);
  const full = path.join(UPLOAD_ROOT, row.file_path);
  fs.unlink(full, (err) => {
    if (err) console.warn('[materials] file remove failed:', err.message);
  });
  res.json({ ok: true });
});

/* ---- Log a download ---- */
router.post('/:id/download', (req, res) => {
  const id = Number(req.params.id);
  const { google_id } = req.body || {};
  const user = google_id ? db.prepare('SELECT id FROM users WHERE google_id = ?').get(google_id) : null;

  try {
    db.prepare('UPDATE study_materials SET downloads = downloads + 1 WHERE id = ?').run(id);
    db.prepare('INSERT INTO download_logs (user_id, material_id) VALUES (?, ?)').run(user?.id || null, id);
    res.json({ ok: true });
  } catch (err) {
    console.error('[materials] log failed:', err);
    res.status(500).json({ error: 'Could not log download' });
  }
});

module.exports = router;
