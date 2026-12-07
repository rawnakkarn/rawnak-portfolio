/* =========================================================
   routes/admin.js — Admin-only endpoints
     POST /api/admin/verify       check admin key
     GET  /api/admin/messages     all contact messages
     GET  /api/admin/users        all signed-in users
     GET  /api/admin/stats        quick counts
   ========================================================= */

const express = require('express');
const rateLimit = require('express-rate-limit');
const router  = express.Router();
const db      = require('../db/init');
const requireAdmin = require('../middleware/auth');

const verifyLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false });

router.post('/verify', verifyLimiter, requireAdmin, (req, res) => {
  res.json({ ok: true });
});

router.get('/messages', requireAdmin, (req, res) => {
  const rows = db.prepare(`
    SELECT id, name, email, project_type, budget, message, ip_address, created_at
    FROM contact_messages
    ORDER BY created_at DESC
    LIMIT 500
  `).all();
  res.json(rows);
});

router.get('/users', requireAdmin, (req, res) => {
  const rows = db.prepare(`
    SELECT id, google_id, email, name, picture, created_at, last_login
    FROM users
    ORDER BY last_login DESC
    LIMIT 500
  `).all();
  res.json(rows);
});

router.get('/stats', requireAdmin, (req, res) => {
  const counts = {
    users:     db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
    messages:  db.prepare('SELECT COUNT(*) AS n FROM contact_messages').get().n,
    materials: db.prepare('SELECT COUNT(*) AS n FROM study_materials').get().n,
    downloads: db.prepare('SELECT COUNT(*) AS n FROM download_logs').get().n
  };
  res.json(counts);
});

module.exports = router;
