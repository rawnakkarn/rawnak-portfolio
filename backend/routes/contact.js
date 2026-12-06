/* =========================================================
   routes/contact.js — POST /api/contact
   Saves a contact-form submission to the database.
   ========================================================= */

const express = require('express');
const router  = express.Router();
const db      = require('../db/init');

router.post('/', (req, res) => {
  const { name, email, project_type, budget, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email and message are required' });
  }
  try {
    const stmt = db.prepare(`
      INSERT INTO contact_messages
        (name, email, project_type, budget, message, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      name.trim(),
      email.trim(),
      project_type || null,
      budget || null,
      message.trim(),
      req.ip,
      req.get('user-agent') || null
    );
    res.json({ ok: true, id: info.lastInsertRowid });
  } catch (err) {
    console.error('[contact] insert failed:', err);
    res.status(500).json({ error: 'Could not save message' });
  }
});

module.exports = router;
