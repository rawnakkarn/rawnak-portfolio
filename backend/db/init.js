/* =========================================================
   db/init.js — Create and open the SQLite database.
   Reads schema.sql on first run and executes it.
   ========================================================= */

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.resolve(__dirname, '../../database.sqlite');
const SCHEMA  = path.join(__dirname, 'schema.sql');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Run schema (idempotent — uses CREATE TABLE IF NOT EXISTS)
db.exec(fs.readFileSync(SCHEMA, 'utf8'));

console.log(`[db] SQLite ready at ${DB_PATH}`);

module.exports = db;
