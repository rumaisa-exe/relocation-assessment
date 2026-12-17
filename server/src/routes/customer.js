// Customer APIs: FR-005, FR-006, FR-007, FR-008, FR-009, FR-019.
// Every query is filtered by customer_id = logged-in user (NFR-03 candidate isolation).
const express = require('express');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { getDb, tx, now } = require('../db');
const { requireAuth, requireRole } = require('../auth');
const { audit } = require('../audit');
const { HttpError } = require('../errors');
const { STATUS, REVIEWER_VISIBLE, currentDocs, toDto, invalidateIfApproved, releasedReport } = require('../workflow');
const { EDUCATION_LEVELS } = require('../scoring');

const router = express.Router();
const FEE_USD = 50; // SRS Q-01
const DOC_TYPES = ['Passport', 'Degree', 'Experience letter', 'Language result', 'Other'];
const REGIONS = ['Europe', 'North America', 'Oceania', 'No preference'];
const ALLOWED = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, req.app.locals.uploadDir),
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED[ext] && ALLOWED[ext] === file.mimetype) return cb(null, true);
    return cb(new HttpError(400, 'Only PDF, JPG or PNG files are allowed', 'file'));
  },
});

const findApp = (id) => getDb().prepare('SELECT * FROM applications WHERE id = ?').get(Number(id) || -1);

// Document download: owner customer, or a Reviewer once the application is paid.
router.get('/:id/documents/:docId/file', requireAuth, (req, res) => {
  const a = findApp(req.params.id);
  const allowed = a && ((req.user.role === 'customer' && a.customer_id === req.user.id)
    || (req.user.role === 'reviewer' && REVIEWER_VISIBLE.includes(a.status)));
  if (!allowed) throw new HttpError(404, 'Not found');
  const d = getDb().prepare('SELECT * FROM documents WHERE id = ? AND application_id = ?').get(Number(req.params.docId) || -1, a.id);
  if (!d) throw new HttpError(404, 'Not found');
  res.type(d.mime);
  res.sendFile(path.join(req.app.locals.uploadDir, d.stored_name));
});

router.use(requireAuth, requireRole('customer'));

function ownApp(req) {
  const a = getDb().prepare('SELECT * FROM applications WHERE id = ? AND customer_id = ?').get(Number(req.params.id) || -1, req.user.id);
  if (!a) throw new HttpError(404, 'Application not found'); // 404, not 403: do not reveal other customers' IDs
  return a;
}

const num = (v) => (v === '' || v == null ? null : Number(v));
function readProfile(body) {
  const p = body || {};
  return {
    fullName: p.fullName || null, dob: p.dob || null, nationality: p.nationality || null,
    education: p.education || null, fieldOfStudy: p.fieldOfStudy || null,
    experienceYears: num(p.experienceYears), ielts: num(p.ielts), budget: num(p.budget),
    preferredRegion: p.preferredRegion || null,
  };
}
const profileArgs = (p) => [p.fullName, p.dob, p.nationality, p.education, p.fieldOfStudy, p.experienceYears, p.ielts, p.budget, p.preferredRegion];

// Appendix B validation. Returns { field: message }.
function validateProfile(p) {
  const e = {};
  if (!p.fullName || p.fullName.trim().length < 2 || p.fullName.length > 100) e.fullName = 'Full name is required (2-100 characters)';
  if (!p.dob || Number.isNaN(Date.parse(p.dob))) e.dob = 'Date of birth is required';
  else {
    const age = (Date.now() - Date.parse(p.dob)) / (365.25 * 24 * 3600 * 1000);
    if (age < 18 || age > 70) e.dob = 'Age must be between 18 and 70';
  }
  if (!p.nationality) e.nationality = 'Nationality is required';
  if (!EDUCATION_LEVELS.includes(p.education)) e.education = 'Choose your highest education';
  if (p.experienceYears == null || Number.isNaN(p.experienceYears) || p.experienceYears < 0 || p.experienceYears > 50) e.experienceYears = 'Experience must be 0-50 years';
  if (p.ielts == null || Number.isNaN(p.ielts) || p.ielts < 0 || p.ielts > 9 || (p.ielts * 2) % 1 !== 0) e.ielts = 'IELTS band must be 0-9 in steps of 0.5';
  if (p.budget == null || Number.isNaN(p.budget) || p.budget <= 0) e.budget = 'Budget must be more than 0';
  if (p.preferredRegion && !REGIONS.includes(p.preferredRegion)) e.preferredRegion = 'Choose a region from the list';
  return e;
}

// FR-005 dashboard list + counts
router.get('/', (req, res) => {
  const rows = getDb().prepare('SELECT * FROM applications WHERE customer_id = ? ORDER BY id DESC').all(req.user.id);
  const counts = {};
  rows.forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1; });
  res.json({ applications: rows.map(toDto), counts });
});

// FR-006 create (saved as Draft; partial data allowed until submit)
router.post('/', (req, res) => {
  const t = now();
  const r = getDb().prepare(`INSERT INTO applications (customer_id, status, full_name, dob, nationality, education, field_of_study,
    experience_years, ielts, budget, preferred_region, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(req.user.id, STATUS.DRAFT, ...profileArgs(readProfile(req.body)), t, t);
  res.status(201).json({ application: toDto(findApp(r.lastInsertRowid)) });
});

router.get('/:id', (req, res) => {
  const a = ownApp(req);
  res.json({
    application: toDto(a),
    documents: currentDocs(a.id),
    feeUsd: FEE_USD,
    report: releasedReport(a), // FR-009: null until Released
    reportMessage: a.status === STATUS.RELEASED ? null : 'Report under review',
  });
});

// Edit profile while Draft (BR-09)
router.put('/:id', (req, res) => {
  const a = ownApp(req);
  if (a.status !== STATUS.DRAFT) throw new HttpError(409, 'Only a Draft application can be edited');
  getDb().prepare(`UPDATE applications SET full_name = ?, dob = ?, nationality = ?, education = ?, field_of_study = ?,
    experience_years = ?, ielts = ?, budget = ?, preferred_region = ?, updated_at = ? WHERE id = ?`)
    .run(...profileArgs(readProfile(req.body)), now(), a.id);
  res.json({ application: toDto(findApp(a.id)) });
});

// FR-007 upload; FR-017 invalidates an approval
router.post('/:id/documents', (req, res, next) => {
  const a = ownApp(req);
  if (a.status === STATUS.CANCELLED) throw new HttpError(409, 'Application is cancelled');
  upload.single('file')(req, res, (err) => {
    try {
      if (err) throw err;
      if (!req.file) throw new HttpError(400, 'Choose a file', 'file');
      const type = req.body.docType;
      if (!DOC_TYPES.includes(type)) {
        fs.unlink(req.file.path, () => {});
        throw new HttpError(400, 'Choose a document type', 'docType');
      }
      const db = getDb();
      const docId = tx(() => {
        if (type !== 'Other') db.prepare('UPDATE documents SET superseded = 1 WHERE application_id = ? AND doc_type = ? AND superseded = 0').run(a.id, type);
        const r = db.prepare(`INSERT INTO documents (application_id, doc_type, original_name, stored_name, mime, size, uploaded_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`).run(a.id, type, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size, now());
        invalidateIfApproved(a, req.user);
        return Number(r.lastInsertRowid);
      });
      res.status(201).json({ documentId: docId, application: toDto(findApp(a.id)), documents: currentDocs(a.id) });
    } catch (e) { next(e); }
  });
});

// FR-006 submit: all required fields + passport and degree (Appendix B)
router.post('/:id/submit', (req, res) => {
  const a = ownApp(req);
  if (a.status !== STATUS.DRAFT) throw new HttpError(409, 'Only a Draft application can be submitted');
  const errors = validateProfile({
    fullName: a.full_name, dob: a.dob, nationality: a.nationality, education: a.education,
    experienceYears: a.experience_years, ielts: a.ielts, budget: a.budget, preferredRegion: a.preferred_region,
  });
  const types = currentDocs(a.id).map((d) => d.type);
  if (!types.includes('Passport') || !types.includes('Degree')) errors.documents = 'Upload at least your passport and degree';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields', errors });
  const t = now();
  getDb().prepare('UPDATE applications SET status = ?, submitted_at = ?, updated_at = ? WHERE id = ?').run(STATUS.SUBMITTED, t, t, a.id);
  audit(req.user, 'submit', a.id);
  return res.json({ application: toDto(findApp(a.id)) });
});

// FR-008 mock payment (BR-01). Status check and update together, so a double click pays once.
router.post('/:id/payment', (req, res) => {
  const a = ownApp(req);
  const db = getDb();
  tx(() => {
    const t = now();
    const r = db.prepare('UPDATE applications SET status = ?, paid_at = ?, updated_at = ? WHERE id = ? AND status = ?')
      .run(STATUS.PAID, t, t, a.id, STATUS.SUBMITTED);
    if (!r.changes) throw new HttpError(409, 'Only a Submitted application can be paid');
    db.prepare('INSERT INTO payments (application_id, amount, created_at) VALUES (?, ?, ?)').run(a.id, FEE_USD, t);
    audit(req.user, 'payment', a.id, `Mock payment USD ${FEE_USD}`);
  });
  res.json({ application: toDto(findApp(a.id)) });
});

// FR-019 cancel (Draft or Submitted only)
router.post('/:id/cancel', (req, res) => {
  const a = ownApp(req);
  if (![STATUS.DRAFT, STATUS.SUBMITTED].includes(a.status)) throw new HttpError(409, 'Only Draft or Submitted applications can be cancelled');
  getDb().prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(STATUS.CANCELLED, now(), a.id);
  audit(req.user, 'cancel', a.id);
  res.json({ application: toDto(findApp(a.id)) });
});

// FR-009 report (only Released)
router.get('/:id/report', (req, res) => {
  const report = releasedReport(ownApp(req));
  if (!report) return res.status(404).json({ error: 'Report under review' });
  return res.json({ report });
});

module.exports = router;
