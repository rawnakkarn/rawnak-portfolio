/* =========================================================
   routes/authGoogle.js — Verify Google ID tokens.
   ========================================================= */

const express = require('express');
const router = express.Router();
const db = require('../db/init');
const { OAuth2Client } = require('google-auth-library');

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const client = new OAuth2Client(CLIENT_ID);

router.post('/google', async (req, res) => {
  const credential = req.body && req.body.credential;
  if (typeof credential !== 'string' || !credential) {
    return res.status(400).json({ error: 'missing credential' });
  }
  if (!CLIENT_ID) return res.status(503).json({ error: 'Google sign-in is not configured' });

  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({ error: 'A verified Google account is required' });
    }

    db.prepare(\`
      INSERT INTO users (google_id, email, name, picture, last_login)
      VALUES (@google_id, @email, @name, @picture, CURRENT_TIMESTAMP)
      ON CONFLICT(google_id) DO UPDATE SET
        email = excluded.email,
        name = excluded.name,
        picture = excluded.picture,
        last_login = CURRENT_TIMESTAMP
    \`).run({
      google_id: payload.sub,
      email: payload.email,
      name: payload.name || '',
      picture: payload.picture || ''
    });

    res.json({
      google_id: payload.sub,
      email: payload.email,
      name: payload.name || '',
      picture: payload.picture || ''
    });
  } catch (err) {
    console.warn('[google-auth] token verification failed:', err.message);
    res.status(401).json({ error: 'Invalid or expired Google token' });
  }
});

module.exports = router;
