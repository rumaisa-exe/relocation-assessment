// FR-010, FR-011, FR-012, FR-017, FR-018. Hard gates: AC-012.2 and AC-012.3.
const { request, setup, teardown, auth, signup, staff, uploadDoc, createSubmitted, createPaid, approve } = require('./helpers');

let app; let reviewer;
const { appById, assessmentOf, auditCount } = require('./helpers');

beforeAll(async () => { ({ app } = await setup()); reviewer = await staff(app, 'reviewer'); });
afterAll(teardown);


test('TC-018 (AC-010.1) queue shows paid applications oldest first with correct counts', async () => {
  const t = await signup(app);
  const first = await createPaid(app, t);
  const second = await createPaid(app, t);
  const unpaid = await createSubmitted(app, t);
  const r = await request(app).get('/api/reviewer/queue').set(auth(reviewer));
  const ids = r.body.applications.map((x) => x.id);
  expect(ids).not.toContain(unpaid);
  expect(ids.indexOf(first)).toBeLessThan(ids.indexOf(second));
  expect(r.body.counts['Paid - Awaiting review']).toBe(2);
});

test('TC-019 (AC-011.1) approval is blocked while a document is Invalid', async () => {
  const id = await createPaid(app, await signup(app));
  await request(app).post(`/api/reviewer/applications/${id}/assessment`).set(auth(reviewer));
  const docs = (await request(app).get(`/api/reviewer/applications/${id}`).set(auth(reviewer))).body.documents;
  await request(app).post(`/api/reviewer/applications/${id}/validate-documents`).set(auth(reviewer))
    .send({ documents: [{ id: docs[0].id, checkStatus: 'Invalid', reason: 'Expired passport' }, { id: docs[1].id, checkStatus: 'Valid' }] });
  const r = await request(app).post(`/api/reviewer/applications/${id}/approve`).set(auth(reviewer));
  expect(r.status).toBe(409);
  expect(r.body.error).toMatch(/Approval blocked/);
});

test('TC-020 (AC-011.2) approval with all documents Valid stores version and reviewer', async () => {
  const id = await createPaid(app, await signup(app));
  const r = await approve(app, reviewer, id);
  expect(r.body.application.status).toBe('Approved');
  const row = assessmentOf(id, 1);
  expect(row.version).toBe(1);
  expect(row.approved_by).toBeTruthy();
});

test('TC-021 (AC-012.1) approved version with no change is released and audited', async () => {
  const id = await createPaid(app, await signup(app));
  await approve(app, reviewer, id);
  const r = await request(app).post(`/api/reviewer/applications/${id}/release`).set(auth(reviewer));
  expect(r.status).toBe(200);
  expect(r.body.application.status).toBe('Released');
  expect(auditCount(id, 'release')).toBe(1);
});

test('TC-022 (AC-012.2) HARD GATE: document replaced after approval -> release rejected', async () => {
  const customer = await signup(app);
  const id = await createPaid(app, customer);
  await approve(app, reviewer, id);
  await uploadDoc(app, customer, id, 'Degree'); // customer replaces the degree
  const r = await request(app).post(`/api/reviewer/applications/${id}/release`).set(auth(reviewer));
  expect(r.status).toBe(409);
  const own = await request(app).get(`/api/applications/${id}`).set(auth(customer));
  expect(own.body.application.status).toBe('Re-assessment required');
  expect(own.body.report).toBeNull();
});

test('TC-023 (AC-012.3) HARD GATE: Customer calling the release API gets 403 and it is audited', async () => {
  const customer = await signup(app);
  const id = await createPaid(app, customer);
  await approve(app, reviewer, id);
  const r = await request(app).post(`/api/reviewer/applications/${id}/release`).set(auth(customer));
  expect(r.status).toBe(403);
  expect(appById(id).status).toBe('Approved');
  expect(auditCount(id, 'release rejected')).toBe(1);
});

test('TC-024 (AC-012.4) after re-assessment the new version is approved and released', async () => {
  const customer = await signup(app);
  const id = await createPaid(app, customer);
  await approve(app, reviewer, id);
  await uploadDoc(app, customer, id, 'Degree');
  await approve(app, reviewer, id); // re-assess + approve version 2
  const r = await request(app).post(`/api/reviewer/applications/${id}/release`).set(auth(reviewer));
  expect(r.status).toBe(200);
  expect(r.body.application.reportVersion).toBe(2);
  const report = await request(app).get(`/api/applications/${id}/report`).set(auth(customer));
  expect(report.body.report.version).toBe(2);
});

test('TC-031 (AC-017.1) new document after approval: approval invalid, version +1, Re-assessment required', async () => {
  const customer = await signup(app);
  const id = await createPaid(app, customer);
  await approve(app, reviewer, id);
  const r = await uploadDoc(app, customer, id, 'Other');
  expect(r.body.application.status).toBe('Re-assessment required');
  expect(r.body.application.reportVersion).toBe(2);
  expect(assessmentOf(id, 1).valid).toBe(0);
});

test('TC-032 (AC-018.1) audit entry shows reviewer, time, action and version for a release', async () => {
  const id = await createPaid(app, await signup(app));
  await approve(app, reviewer, id);
  await request(app).post(`/api/reviewer/applications/${id}/release`).set(auth(reviewer));
  const r = await request(app).get('/api/owner/audit').set(auth(await staff(app, 'owner')));
  const entry = r.body.audit.find((e) => e.application_id === id && e.action === 'release');
  expect(entry).toMatchObject({ user: 'Demo Reviewer', role: 'reviewer' });
  expect(entry.at).toBeTruthy();
  expect(entry.detail).toMatch(/version 1/);
});
