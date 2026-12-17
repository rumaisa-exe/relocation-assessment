// Database (ADR-004): SQLite, built into Node.js (node:sqlite). Nothing to install.
// The whole database is one file (DB_FILE, default data/app.db). Tests use ':memory:'.
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer','reviewer','owner')),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  jti TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL,
  full_name TEXT, dob TEXT, nationality TEXT, education TEXT, field_of_study TEXT,
  experience_years REAL, ielts REAL, budget REAL, preferred_region TEXT,
  report_version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  submitted_at TEXT, paid_at TEXT
);
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  doc_type TEXT NOT NULL,
  original_name TEXT, stored_name TEXT, mime TEXT, size INTEGER,
  check_status TEXT NOT NULL DEFAULT 'Unchecked',
  reason TEXT,
  superseded INTEGER NOT NULL DEFAULT 0,
  uploaded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  amount REAL NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  version INTEGER NOT NULL,
  config_version INTEGER,
  result_json TEXT,
  comments TEXT,
  approved_by INTEGER, approved_at TEXT,
  valid INTEGER NOT NULL DEFAULT 1,
  released_by INTEGER, released_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (application_id, version)
);
CREATE TABLE IF NOT EXISTS config_versions (
  version INTEGER PRIMARY KEY,
  weights_json TEXT NOT NULL,
  countries_json TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS research_sources (
  id TEXT PRIMARY KEY,
  country TEXT NOT NULL, name TEXT NOT NULL, reference TEXT NOT NULL,
  checked_on TEXT NOT NULL, effective_until TEXT NOT NULL,
  updated_by INTEGER, updated_at TEXT
);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  user_id INTEGER, role TEXT,
  action TEXT NOT NULL,
  application_id INTEGER,
  detail TEXT
);
`;

let db = null;

// Open (and create if needed) the database, then add demo data.
function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  require('./seed').seed();
  return db;
}

// The open database. Every route uses this.
function getDb() {
  if (!db) throw new Error('Database is not open');
  return db;
}

function closeDb() {
  if (db) { db.close(); db = null; }
}

// Run several statements as one unit: all succeed or none (e.g. release, payment).
function tx(fn) {
  const d = getDb();
  d.exec('BEGIN');
  try { const r = fn(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; }
}

const now = () => new Date().toISOString();

module.exports = { openDb, getDb, closeDb, tx, now };
