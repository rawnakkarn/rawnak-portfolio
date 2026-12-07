/* =========================================================
   server.js — Express app entry point
   ========================================================= */

require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const morgan    = require('morgan');
const rateLimit = require('express-rate-limit');
const path      = require('path');

require('./db/init');

const contactRoutes   = require('./routes/contact');
const materialsRoutes = require('./routes/materials');
const adminRoutes     = require('./routes/admin');
const googleAuthRoute = require('./routes/authGoogle');

const app = express();
const PORT = process.env.PORT || 4000;

/* ---- Middleware ---- */
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false
}));

// Never reflect arbitrary origins. Add your deployed frontend origin(s) to
// CORS_ORIGINS as a comma-separated list in the production environment.
const allowedOrigins = new Set([
  'https://raunakkarn.com',
  'https://www.raunakkarn.com',
  'http://localhost:4000',
  'http://127.0.0.1:4000',
  ...(process.env.CORS_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)
]);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan('dev'));
app.set('trust proxy', 1);

/* Light rate limit on write endpoints */
const writeLimiter = rateLimit({ windowMs: 60 * 1000, max: 30 });

/* ---- Static assets ---- */
// Uploaded files are intentionally not exposed as a public static directory.
// They are streamed only after Google token verification.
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
