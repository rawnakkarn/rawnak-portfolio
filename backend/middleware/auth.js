/* =========================================================
   middleware/auth.js — Admin key gate.
   ========================================================= */

const crypto = require('crypto');

module.exports = function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_KEY || '';
  const supplied = req.get('x-admin-key') || '';
  if (!expected || !supplied) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  if (expectedBuffer.length !== suppliedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};
