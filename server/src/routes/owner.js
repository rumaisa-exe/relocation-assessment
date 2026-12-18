// Business Owner APIs: FR-013 score configuration, FR-015 dashboard, FR-020 research sources, FR-018 audit view.
const express = require('express');
const { getDb, tx, now } = require('../db');
const { requireAuth, requireRole } = require('../auth');
const { audit } = require('../audit');
const { HttpError } = require('../errors');
const { STATUS, getActiveConfig } = require('../workflow');
const { EDUCATION_LEVELS } = require('../scoring');

const router = express.Router();
router.use(requireAuth, requireRole('owner'));
const WEIGHT_KEYS = ['education', 'experience', 'language', 'age', 'budget'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toISOString().slice(0, 10);
const sourceDto = (s) => ({
  id: s.id, country: s.country, name: s.name, reference: s.reference,
  checked_on: s.checked_on, effective_until: s.effective_until, expired: s.effective_until < today(),
});

// FR-015
router.get('/dashboard', (req, res) => {
  const db = getDb();
  const byStatus = {};
  db.prepare('SELECT status, COUNT(*) AS n FROM applications GROUP BY status').all().forEach((r) => { byStatus[r.status] = r.n; });
  const get = (s) => byStatus[s] || 0;
  res.json({
    total: Object.values(byStatus).reduce((x, y) => x + y, 0),
    completed: get(STATUS.RELEASED),
    inProcess: get(STATUS.PAID) + get(STATUS.IN_REVIEW) + get(STATUS.APPROVED) + get(STATUS.REASSESS),
    awaitingPayment: get(STATUS.SUBMITTED),
    drafts: get(STATUS.DRAFT),
    cancelled: get(STATUS.CANCELLED),
    activeConfigVersion: getActiveConfig().version,
    expiredSources: db.prepare('SELECT id, country, effective_until FROM research_sources WHERE effective_until < ? ORDER BY id').all(today()), // FR-020 flag
  });
});

// FR-013
router.get('/score-config', (req, res) => {
  const history = getDb().prepare(`SELECT c.version, c.active, c.created_at, u.name AS created_by
    FROM config_versions c LEFT JOIN users u ON u.id = c.created_by ORDER BY c.version DESC`).all()
    .map((h) => ({ ...h, active: !!h.active }));
  res.json({ active: getActiveConfig(), history, educationLevels: EDUCATION_LEVELS });
});

router.put('/score-config', (req, res) => {
  const { weights, countries } = req.body || {};
  if (!weights || WEIGHT_KEYS.some((k) => typeof weights[k] !== 'number' || weights[k] < 0)) throw new HttpError(400, 'Every weight must be a number', 'weights');
  const total = WEIGHT_KEYS.reduce((s, k) => s + weights[k], 0);
  if (Math.abs(total - 100) > 0.001) throw new HttpError(400, 'Weights must total 100%', 'weights');
  if (!Array.isArray(countries) || !countries.length) throw new HttpError(400, 'Add at least one country', 'countries');
  const db = getDb();
  const sourceIds = new Set(db.prepare('SELECT id FROM research_sources').all().map((s) => s.id));
  countries.forEach((c) => {
    if (!c.name) throw new HttpError(400, 'Country name is required', 'countries');
    if (!c.sourceId || !sourceIds.has(c.sourceId)) throw new HttpError(400, `Research source is required (${c.name})`, 'sourceId'); // AC-020.1
    if (!EDUCATION_LEVELS.includes(c.minEducation)) throw new HttpError(400, `Minimum education is invalid (${c.name})`, 'countries');
    ['minIelts', 'minExperience', 'minBudget'].forEach((k) => {
      if (typeof c[k] !== 'number' || c[k] < 0) throw new HttpError(400, `${k} must be a number (${c.name})`, 'countries');
    });
  });
  const cleanWeights = Object.fromEntries(WEIGHT_KEYS.map((k) => [k, weights[k]]));
  const cleanCountries = countries.map((c) => ({
    name: c.name, region: c.region || '', minEducation: c.minEducation, minIelts: c.minIelts,
    minExperience: c.minExperience, minBudget: c.minBudget, sourceId: c.sourceId,
  }));
  const version = tx(() => {
    const v = db.prepare('SELECT MAX(version) AS v FROM config_versions').get().v + 1;
    db.prepare('UPDATE config_versions SET active = 0').run();
    db.prepare('INSERT INTO config_versions (version, weights_json, countries_json, active, created_by, created_at) VALUES (?, ?, ?, 1, ?, ?)')
      .run(v, JSON.stringify(cleanWeights), JSON.stringify(cleanCountries), req.user.id, now());
    audit(req.user, 'configuration change', null, `Configuration version ${v} activated`);
    return v;
  });
  res.json({ active: getActiveConfig(), version });
});

// FR-020 research sources register
router.get('/research-sources', (req, res) => {
  res.json({ sources: getDb().prepare('SELECT * FROM research_sources ORDER BY id').all().map(sourceDto) });
});

router.put('/research-sources/:id', (req, res) => {
  const id = String(req.params.id).trim();
  const { country, name, reference, checkedOn, effectiveUntil } = req.body || {};
  if (!/^S-\d{2,3}$/.test(id)) throw new HttpError(400, 'Source ID must look like S-07', 'id');
  if (!country) throw new HttpError(400, 'Country is required', 'country');
  if (!name || !String(name).trim()) throw new HttpError(400, 'Research source is required', 'name');
  if (!reference || !String(reference).trim()) throw new HttpError(400, 'Link or reference is required', 'reference');
  if (!DATE.test(checkedOn || '')) throw new HttpError(400, 'Checked-on date is required', 'checkedOn');
  if (!DATE.test(effectiveUntil || '')) throw new HttpError(400, 'Effective-until date is required', 'effectiveUntil');
  const db = getDb();
  db.prepare(`INSERT INTO research_sources (id, country, name, reference, checked_on, effective_until, updated_by, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET country = excluded.country, name = excluded.name,
    reference = excluded.reference, checked_on = excluded.checked_on, effective_until = excluded.effective_until,
    updated_by = excluded.updated_by, updated_at = excluded.updated_at`)
    .run(id, country, String(name).trim(), String(reference).trim(), checkedOn, effectiveUntil, req.user.id, now());
  audit(req.user, 'research source change', null, `Source ${id} (${country}) saved`);
  res.json({ source: sourceDto(db.prepare('SELECT * FROM research_sources WHERE id = ?').get(id)) });
});

// FR-018 audit view
router.get('/audit', (req, res) => {
  res.json({
    audit: getDb().prepare(`SELECT a.at, a.action, a.application_id, a.detail, a.role, u.name AS user
      FROM audit a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 200`).all(),
  });
});

module.exports = router;
