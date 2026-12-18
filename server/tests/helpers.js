// Test helpers (owner: Fatima, QA). Each test file gets its own fresh in-memory SQLite database,
// so tests never touch the real data/app.db.
const request = require('supertest');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { openDb, closeDb, getDb } = require('../src/db');
const { createApp } = require('../src/app');

const SEED_PASSWORD = process.env.SEED_PASSWORD || 'Demo@1234';

// Call inside beforeAll.
async function setup() {
  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ra-test-'));
  const db = openDb(':memory:');
  const app = createApp({ jwtSecret: 'test-secret', uploadDir });
  return { app, db };
}

async function teardown() {
  closeDb();
}

// Empty all tables and re-seed (for tests that need exact counts).
async function reset() {
  const db = getDb();
  ['audit', 'payments', 'assessments', 'documents', 'applications', 'sessions', 'users', 'config_versions', 'research_sources']
    .forEach((t) => db.exec(`DELETE FROM ${t}`));
  require('../src/seed').seed();
}

// Date of birth for someone who is `years` old today.
function dobForAge(years) {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - years);
  d.setUTCDate(d.getUTCDate() - 30);
  return d.toISOString().slice(0, 10);
}

// SRS Appendix A.3 test profile P1
const P1 = {
  fullName: 'Profile P1', dob: dobForAge(28), nationality: 'Pakistan', education: 'Master',
  experienceYears: 4, ielts: 7, budget: 22000, preferredRegion: 'Europe',
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const pdf = (kb = 2) => Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(kb * 1024, 'a')]);

let counter = 0;
async function signup(app, email = `c${Date.now()}${(counter += 1)}@test.com`) {
  const r = await request(app).post('/api/auth/signup').send({ name: 'Test Customer', email, password: 'password123' });
  return r.body.token;
}

async function staff(app, role) {
  const r = await request(app).post('/api/auth/login').send({ email: `${role}@demo.test`, password: SEED_PASSWORD });
  return r.body.token;
}

function uploadDoc(app, token, id, docType, file = pdf(), filename = 'doc.pdf', contentType = 'application/pdf') {
  return request(app).post(`/api/applications/${id}/documents`).set(auth(token))
    .field('docType', docType).attach('file', file, { filename, contentType });
}

async function createDraft(app, token, profile = P1) {
  const r = await request(app).post('/api/applications').set(auth(token)).send(profile);
  return r.body.application.id;
}

async function createSubmitted(app, token, profile = P1) {
  const id = await createDraft(app, token, profile);
  await uploadDoc(app, token, id, 'Passport');
  await uploadDoc(app, token, id, 'Degree');
  await request(app).post(`/api/applications/${id}/submit`).set(auth(token));
  return id;
}

async function createPaid(app, token, profile = P1) {
  const id = await createSubmitted(app, token, profile);
  await request(app).post(`/api/applications/${id}/payment`).set(auth(token));
  return id;
}

// Reviewer: open, mark all documents Valid, approve.
async function approve(app, rToken, id, comments = 'Looks good') {
  await request(app).post(`/api/reviewer/applications/${id}/assessment`).set(auth(rToken));
  const detail = await request(app).get(`/api/reviewer/applications/${id}`).set(auth(rToken));
  const documents = detail.body.documents.map((d) => ({ id: d.id, checkStatus: 'Valid' }));
  await request(app).post(`/api/reviewer/applications/${id}/validate-documents`).set(auth(rToken)).send({ documents });
  return request(app).post(`/api/reviewer/applications/${id}/approve`).set(auth(rToken)).send({ comments });
}

async function release(app, rToken, id) {
  await approve(app, rToken, id);
  return request(app).post(`/api/reviewer/applications/${id}/release`).set(auth(rToken));
}

// Read rows straight from the database (for checks the API does not show).
const appById = (id) => getDb().prepare('SELECT * FROM applications WHERE id = ?').get(id);
const assessmentOf = (id, version) => getDb().prepare('SELECT * FROM assessments WHERE application_id = ? AND version = ?').get(id, version);
const auditCount = (id, action) => getDb().prepare('SELECT COUNT(*) AS n FROM audit WHERE application_id = ? AND action = ?').get(id, action).n;

module.exports = { request, setup, teardown, reset, appById, assessmentOf, auditCount, P1, dobForAge, auth, pdf, signup, staff, uploadDoc, createDraft, createSubmitted, createPaid, approve, release };
