// Authentication and server-side authorization (FR-002, FR-003, FR-004, NFR-02).
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { getDb, now } = require('./db');
const { audit } = require('./audit');

function issueToken(req, user) {
  const jti = crypto.randomUUID();
  getDb().prepare('INSERT INTO sessions (jti, user_id, created_at) VALUES (?, ?, ?)').run(jti, user.id, now());
  return jwt.sign({ sub: user.id, role: user.role, jti }, req.app.locals.jwtSecret, { expiresIn: '8h' });
}

// Valid token AND session not logged out (FR-003).
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in' });
  let payload;
  try { payload = jwt.verify(token, req.app.locals.jwtSecret); } catch { return res.status(401).json({ error: 'Session expired, please log in again' }); }
  const db = getDb();
  if (!db.prepare('SELECT 1 FROM sessions WHERE jti = ?').get(payload.jti)) return res.status(401).json({ error: 'Session ended, please log in again' });
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(payload.sub);
  if (!user) return res.status(401).json({ error: 'Please log in' });
  req.user = user;
  req.jti = payload.jti;
  return next();
}

// Role check on the server. auditAction: record refused attempts (e.g. 'release rejected', AC-012.3).
function requireRole(role, auditAction) {
  return (req, res, next) => {
    if (req.user.role === role) return next();
    if (auditAction) audit(req.user, auditAction, Number(req.params.id) || null, `Refused: role ${req.user.role} is not ${role}`);
    return res.status(403).json({ error: 'Access denied' });
  };
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

module.exports = { issueToken, requireAuth, requireRole, publicUser };
