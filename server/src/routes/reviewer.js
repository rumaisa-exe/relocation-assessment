// Reviewer / Assessor APIs: FR-010, FR-011, FR-012, FR-014, FR-017.
const express = require('express');
const { getDb, tx, now } = require('../db');
const { requireAuth, requireRole } = require('../auth');
const { audit } = require('../audit');
const { HttpError } = require('../errors');
const { calculate } = require('../scoring');
const { STATUS, REVIEWER_VISIBLE, getActiveConfig, sourcesMap, currentDocs, toDto, profileOf } = require('../workflow');

const router = express.Router();
router.use(requireAuth);

const findApp = (id) => getDb().prepare('SELECT * FROM applications WHERE id = ?').get(id);

function visibleApp(req) {
  const a = findApp(Number(req.params.id) || -1);
  if (!a || !REVIEWER_VISIBLE.includes(a.status)) throw new HttpError(404, 'Application not found'); // BR-01: unpaid not visible
  return a;
}

// FR-012 / AC-012.3: release has its own role check so that a refused attempt is audited.
router.post('/applications/:id/release', requireRole('reviewer', 'release rejected'), (req, res) => {
  const a = visibleApp(req);
  const db = getDb();
  const approval = db.prepare('SELECT * FROM assessments WHERE application_id = ? AND version = ? AND valid = 1 AND approved_at IS NOT NULL')
    .get(a.id, a.report_version);
  // Release guard: status Approved AND a valid approval of the CURRENT version.
  if (a.status !== STATUS.APPROVED || !approval) {
    const reason = a.status === STATUS.REASSESS
      ? 'Documents changed after approval. Re-assess and approve the new version first.'
      : 'There is no valid approval for the current report version.';
    audit(req.user, 'release rejected', a.id, `Version ${a.report_version}: ${reason}`);
    throw new HttpError(409, reason);
  }
  tx(() => {
    const t = now();
    db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(STATUS.RELEASED, t, a.id);
    db.prepare('UPDATE assessments SET released_by = ?, released_at = ? WHERE id = ?').run(req.user.id, t, approval.id);
    audit(req.user, 'release', a.id, `Released report version ${a.report_version}`);
  });
  res.json({ application: toDto(findApp(a.id)) });
});

router.use(requireRole('reviewer'));

function assessmentOf(a) {
  const r = getDb().prepare('SELECT * FROM assessments WHERE application_id = ? AND version = ?').get(a.id, a.report_version);
  if (!r) return null;
  return {
    version: r.version, configVersion: r.config_version, result: JSON.parse(r.result_json), comments: r.comments || '',
    approvedAt: r.approved_at || null, valid: !!r.valid, releasedAt: r.released_at || null,
  };
}

// FR-010 queue, oldest paid first, with counts
router.get('/queue', (req, res) => {
  const marks = REVIEWER_VISIBLE.map(() => '?').join(',');
  const rows = getDb().prepare(`SELECT * FROM applications WHERE status IN (${marks}) ORDER BY paid_at, id`).all(...REVIEWER_VISIBLE);
  const counts = {};
  REVIEWER_VISIBLE.forEach((s) => { counts[s] = 0; });
  rows.forEach((r) => { counts[r.status] += 1; });
  res.json({ applications: rows.map(toDto), counts });
});

// FR-020: Reviewer can view sources (read only)
router.get('/research-sources', (req, res) => {
  res.json({ sources: getDb().prepare('SELECT id, country, name, reference, checked_on, effective_until FROM research_sources ORDER BY id').all() });
});

router.get('/applications/:id', (req, res) => {
  const a = visibleApp(req);
  res.json({
    application: toDto(a),
    documents: currentDocs(a.id),
    assessment: assessmentOf(a),
    audit: getDb().prepare('SELECT at, role, action, detail FROM audit WHERE application_id = ? ORDER BY id').all(a.id),
  });
});

// Open for review and calculate score + top 3 (FR-011, FR-014)
router.post('/applications/:id/assessment', (req, res) => {
  const a = visibleApp(req);
  if (![STATUS.PAID, STATUS.REASSESS, STATUS.IN_REVIEW].includes(a.status)) {
    throw new HttpError(409, `Cannot assess an application with status ${a.status}`);
  }
  const config = getActiveConfig();
  const result = calculate(profileOf(a), config, sourcesMap(), new Date().toISOString().slice(0, 10));
  const version = a.report_version || 1;
  const db = getDb();
  tx(() => {
    db.prepare(`INSERT INTO assessments (application_id, version, config_version, result_json, valid, created_at) VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT (application_id, version) DO UPDATE SET config_version = excluded.config_version, result_json = excluded.result_json, valid = 1`)
      .run(a.id, version, config.version, JSON.stringify(result), now());
    db.prepare('UPDATE applications SET status = ?, report_version = ?, updated_at = ? WHERE id = ?').run(STATUS.IN_REVIEW, version, now(), a.id);
  });
  const fresh = findApp(a.id);
  res.json({ application: toDto(fresh), assessment: assessmentOf(fresh) });
});

// FR-011 mark documents Valid / Invalid with reason
router.post('/applications/:id/validate-documents', (req, res) => {
  const a = visibleApp(req);
  if (a.status !== STATUS.IN_REVIEW) throw new HttpError(409, 'Open the application for review first');
  const list = (req.body && req.body.documents) || [];
  list.forEach((d) => {
    if (!['Valid', 'Invalid'].includes(d.checkStatus)) throw new HttpError(400, 'Status must be Valid or Invalid');
    if (d.checkStatus === 'Invalid' && !String(d.reason || '').trim()) throw new HttpError(400, 'Give a reason for an Invalid document');
  });
  const stmt = getDb().prepare('UPDATE documents SET check_status = ?, reason = ? WHERE id = ? AND application_id = ? AND superseded = 0');
  tx(() => list.forEach((d) => {
    const r = stmt.run(d.checkStatus, d.checkStatus === 'Invalid' ? String(d.reason).trim() : null, Number(d.id) || -1, a.id);
    if (!r.changes) throw new HttpError(404, `Document ${d.id} not found`);
  }));
  res.json({ documents: currentDocs(a.id) });
});

// FR-011 approve: blocked while any current document is Invalid or Unchecked
router.post('/applications/:id/approve', (req, res) => {
  const a = visibleApp(req);
  if (a.status !== STATUS.IN_REVIEW) throw new HttpError(409, 'Only an application In review can be approved');
  const blocking = currentDocs(a.id).filter((d) => d.checkStatus !== 'Valid');
  if (blocking.length) throw new HttpError(409, `Approval blocked: ${blocking.length} document(s) are not marked Valid`);
  const db = getDb();
  if (!assessmentOf(a)) throw new HttpError(409, 'Calculate the score first');
  tx(() => {
    db.prepare('UPDATE assessments SET comments = ?, approved_by = ?, approved_at = ?, valid = 1 WHERE application_id = ? AND version = ?')
      .run(String((req.body && req.body.comments) || '').trim(), req.user.id, now(), a.id, a.report_version);
    db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(STATUS.APPROVED, now(), a.id);
    audit(req.user, 'approve', a.id, `Approved report version ${a.report_version}`);
  });
  const fresh = findApp(a.id);
  res.json({ application: toDto(fresh), assessment: assessmentOf(fresh) });
});

module.exports = router;
