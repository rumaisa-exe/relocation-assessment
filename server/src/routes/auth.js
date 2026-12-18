// FR-001 sign up, FR-002 log in, FR-003 log out.
const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb, now } = require('../db');
const { issueToken, requireAuth, publicUser } = require('../auth');
const { HttpError } = require('../errors');

const router = express.Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || String(name).trim().length < 2) throw new HttpError(400, 'Name is required', 'name');
  if (!email || !EMAIL.test(email)) throw new HttpError(400, 'Enter a valid email', 'email');
  if (!password || String(password).length < 8) throw new HttpError(400, 'Password must be at least 8 characters', 'password');
  const db = getDb();
  const clean = String(email).trim().toLowerCase();
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(clean)) throw new HttpError(409, 'Email already registered', 'email');
  const r = db.prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(String(name).trim(), clean, bcrypt.hashSync(String(password), 10), 'customer', now());
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(r.lastInsertRowid);
  res.status(201).json({ token: issueToken(req, user), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = getDb().prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash)) throw new HttpError(401, 'Invalid email or password');
  res.json({ token: issueToken(req, user), user: publicUser(user) });
});

router.post('/logout', requireAuth, (req, res) => {
  getDb().prepare('DELETE FROM sessions WHERE jti = ?').run(req.jti);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
