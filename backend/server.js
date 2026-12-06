/* =========================================================
   server.js — Express app entry point
   • serves the /frontend as static files
   • serves /uploads with public read access
   • mounts the API routes under /api
   ========================================================= */

require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const morgan    = require('morgan');
const rateLimit = require('express-rate-limit');
const path      = require('path');

require('./db/init');                       // open/initialize DB

const contactRoutes   = require('./routes/contact');
const materialsRoutes = require('./routes/materials');
const adminRoutes     = require('./routes/admin');
const googleAuthRoute = require('./routes/authGoogle');

const app = express();
const PORT = process.env.PORT || 4000;

/* ---- Middleware ---- */
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false // the frontend loads Google fonts + GSI, simpler without CSP
}));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.set('trust proxy', 1);

/* Light rate limit on write endpoints */
const writeLimiter = rateLimit({ windowMs: 60 * 1000, max: 30 });

/* ---- Static assets ---- */
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads'), {
  maxAge: '7d'
}));
app.use(express.static(path.resolve(__dirname, '../frontend')));

/* ---- API routes ---- */
app.use('/api/contact',   writeLimiter, contactRoutes);
app.use('/api/auth',      writeLimiter, googleAuthRoute);
app.use('/api/materials', materialsRoutes);
app.use('/api/admin',     adminRoutes);

/* ---- Health ---- */
app.get('/api/health', (req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

/* ---- Fallback to index.html for SPA-style routes ---- */
app.get(/^(?!\/api|\/uploads).*/, (req, res) => {
  res.sendFile(path.resolve(__dirname, '../frontend/index.html'));
});

/* ---- Start ---- */
app.listen(PORT, () => {
  console.log(`\n ➜  Raunak Karn Portfolio — backend on http://localhost:${PORT}`);
  console.log(` ➜  Open http://localhost:${PORT}/ to see the site.`);
  console.log(` ➜  Open http://localhost:${PORT}/admin.html for the admin panel.\n`);
});
