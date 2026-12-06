/* =========================================================
   routes/authGoogle.js — POST /api/auth/google
   Verifies the Google ID token from the frontend, upserts the
   user in the database, returns a safe user profile.
   ========================================================= */

const express = require('express');
const router  = express.Router();
const db      = require('../db/init');
const { OAuth2Client } = require('google-auth-library');

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const client = new OAuth2Client(CLIENT_ID);

router.post('/google', async (req, res) => {
  const { credential } = req.body || {};
  if (!credential) return res.status(400).json({ error: 'missing credential' });
  if (!CLIENT_ID)   return res.status(500).json({ error: 'GOOGLE_CLIENT_ID not configured' });

  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: CLIENT_ID
    });
    const payload = ticket.getPayload();
    // payload has: sub (google id), email, email_verified, name, picture, ...
    const googleId = payload.sub;

    const upsert = db.prepare(`
      INSERT INTO users (google_id, email, name, picture, last_login)
      VALUES (@google_id, @email, @name, @picture, CURRENT_TIMESTAMP)
      ON CONFLICT(google_id) DO UPDATE SET
        email = excluded.email,
        name = excluded.name,
        picture = excluded.picture,
        last_login = CURRENT_TIMESTAMP
    `);
    upsert.run({
      google_id: googleId,
      email: payload.email,
      name: payload.name,
      picture: payload.picture
    });

    res.json({
      google_id: googleId,
      email: payload.email,
      name: payload.name,
      picture: payload.picture
    });
  } catch (err) {
    console.error('[google-auth]', err);
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
