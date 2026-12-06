/* =========================================================
   middleware/auth.js — Admin key gate.
   Uses the ADMIN_KEY env var. Clients send an X-Admin-Key header.
   ========================================================= */

module.exports = function requireAdmin(req, res, next) {
  const supplied = req.headers['x-admin-key'];
  if (!supplied || supplied !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};
