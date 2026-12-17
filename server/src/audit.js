// Audit record (FR-018). Stores IDs and the event only, no document contents (NFR-06).
const { getDb, now } = require('./db');

function audit(user, action, applicationId, detail) {
  getDb().prepare('INSERT INTO audit (at, user_id, role, action, application_id, detail) VALUES (?, ?, ?, ?, ?, ?)')
    .run(now(), user ? user.id : null, user ? user.role : null, action, applicationId ?? null, detail ?? null);
}

module.exports = { audit };
