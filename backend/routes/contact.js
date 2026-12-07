/* =========================================================
   routes/contact.js — Validate and save contact submissions.
   ========================================================= */
const express = require('express');
const router = express.Router();
const db = require('../db/init');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/', (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const projectType = typeof body.project_type === 'string' ? body.project_type.trim() : '';
  const budget = typeof body.budget === 'string' ? body.budget.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email and message are required' });
  }
  if (name.length > 120 || email.length > 254 || message.length > 5000 ||
      projectType.length > 120 || budget.length > 80) {
    return res.status(400).json({ error: 'One or more fields are too long' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address' });
  }

  try {
    const info = db.prepare(
      'INSERT INTO contact_messages ' +
      '(name, email, project_type, budget, message, ip_address, user_agent) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(name, email, projectType || null, budget || null, message, req.ip, req.get('user-agent') || null);
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  } catch (err) {
    console.error('[contact] insert failed:', err);
    res.status(500).json({ error: 'Could not save message' });
  }
});

module.exports = router;
