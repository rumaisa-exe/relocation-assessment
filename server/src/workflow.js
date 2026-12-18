// Shared rules for the application life cycle (SRS section 4).
const { getDb } = require('./db');
const { audit } = require('./audit');

const STATUS = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  PAID: 'Paid - Awaiting review',
  IN_REVIEW: 'In review',
  APPROVED: 'Approved',
  RELEASED: 'Released',
  REASSESS: 'Re-assessment required',
  CANCELLED: 'Cancelled',
};
// Statuses a Reviewer may see (BR-01: only paid applications).
const REVIEWER_VISIBLE = [STATUS.PAID, STATUS.IN_REVIEW, STATUS.APPROVED, STATUS.RELEASED, STATUS.REASSESS];

function getActiveConfig() {
  const c = getDb().prepare('SELECT * FROM config_versions WHERE active = 1').get();
  return { version: c.version, weights: JSON.parse(c.weights_json), countries: JSON.parse(c.countries_json), createdAt: c.created_at };
}

function sourcesMap() {
  const map = {};
  getDb().prepare('SELECT * FROM research_sources').all().forEach((s) => {
    map[s.id] = { id: s.id, country: s.country, name: s.name, reference: s.reference, checkedOn: s.checked_on, effectiveUntil: s.effective_until };
  });
  return map;
}

function currentDocs(appId) {
  return getDb().prepare('SELECT * FROM documents WHERE application_id = ? AND superseded = 0 ORDER BY id').all(appId).map((d) => ({
    id: d.id, type: d.doc_type, name: d.original_name, mime: d.mime, size: d.size,
    checkStatus: d.check_status, reason: d.reason || null, uploadedAt: d.uploaded_at,
  }));
}

function toDto(a) {
  return {
    id: a.id, status: a.status, reportVersion: a.report_version,
    createdAt: a.created_at, updatedAt: a.updated_at, submittedAt: a.submitted_at || null, paidAt: a.paid_at || null,
    profile: {
      fullName: a.full_name, dob: a.dob, nationality: a.nationality, education: a.education,
      fieldOfStudy: a.field_of_study, experienceYears: a.experience_years, ielts: a.ielts,
      budget: a.budget, preferredRegion: a.preferred_region,
    },
  };
}

const profileOf = (a) => ({ dob: a.dob, education: a.education, experienceYears: a.experience_years, ielts: a.ielts, budget: a.budget, preferredRegion: a.preferred_region });

// FR-017: new or replaced evidence after approval makes the approval invalid.
function invalidateIfApproved(app, user) {
  if (app.status !== STATUS.APPROVED && app.status !== STATUS.RELEASED) return false;
  const db = getDb();
  db.prepare('UPDATE assessments SET valid = 0 WHERE application_id = ? AND version = ?').run(app.id, app.report_version);
  db.prepare('UPDATE applications SET status = ?, report_version = report_version + 1, updated_at = ? WHERE id = ?')
    .run(STATUS.REASSESS, new Date().toISOString(), app.id);
  audit(user, 're-assessment required', app.id, `Approval of version ${app.report_version} invalidated by new document`);
  return true;
}

function releasedReport(a) {
  if (a.status !== STATUS.RELEASED) return null;
  const r = getDb().prepare('SELECT * FROM assessments WHERE application_id = ? AND version = ? AND valid = 1 AND released_at IS NOT NULL')
    .get(a.id, a.report_version);
  if (!r) return null;
  const result = JSON.parse(r.result_json);
  return {
    version: r.version, configVersion: r.config_version, overallScore: result.overallScore,
    top3: result.top3, note: result.note, comments: r.comments || '', releasedAt: r.released_at,
    sources: result.top3.map((t) => t.source).filter(Boolean),
  };
}

module.exports = { STATUS, REVIEWER_VISIBLE, getActiveConfig, sourcesMap, currentDocs, toDto, profileOf, invalidateIfApproved, releasedReport };
