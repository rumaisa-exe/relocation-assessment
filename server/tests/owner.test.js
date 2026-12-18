// FR-013, FR-015, FR-020.
const { request, setup, teardown, auth, signup, staff, createDraft, createSubmitted, createPaid, approve, release } = require('./helpers');

let app; let owner;
const { reset } = require('./helpers');

beforeAll(async () => { ({ app } = await setup()); owner = await staff(app, 'owner'); });
afterAll(teardown);
beforeEach(async () => { owner = await staff(app, 'owner'); }); // fresh token (reset() clears sessions)

const activeConfig = async () => (await request(app).get('/api/owner/score-config').set(auth(owner))).body.active;

test('TC-025 (AC-013.1) weights totalling 90% are rejected', async () => {
  const c = await activeConfig();
  const r = await request(app).put('/api/owner/score-config').set(auth(owner))
    .send({ weights: { ...c.weights, budget: 5 }, countries: c.countries });
  expect(r.status).toBe(400);
  expect(r.body.error).toBe('Weights must total 100%');
});

test('TC-026 (AC-013.2) a valid save creates v2 and keeps v1 in history', async () => {
  const c = await activeConfig();
  const r = await request(app).put('/api/owner/score-config').set(auth(owner))
    .send({ weights: { education: 30, experience: 20, language: 20, age: 15, budget: 15 }, countries: c.countries });
  expect(r.status).toBe(200);
  expect(r.body.version).toBe(c.version + 1);
  const all = await request(app).get('/api/owner/score-config').set(auth(owner));
  expect(all.body.history.map((h) => h.version)).toContain(c.version);
  expect(all.body.active.version).toBe(c.version + 1);
});

test('TC-027 (AC-013.3) Reviewer cannot save the configuration', async () => {
  const c = await activeConfig();
  const r = await request(app).put('/api/owner/score-config').set(auth(await staff(app, 'reviewer')))
    .send({ weights: c.weights, countries: c.countries });
  expect(r.status).toBe(403);
});

test('TC-030 (AC-015.1) dashboard counts: 2 released, 3 in process, 1 awaiting payment', async () => {
  await reset();
  const fresh = app;
  const o = await staff(fresh, 'owner');
  const r1 = await staff(fresh, 'reviewer');
  const t = await signup(fresh);
  await release(fresh, r1, await createPaid(fresh, t));
  await release(fresh, r1, await createPaid(fresh, t));
  await createPaid(fresh, t);
  await createPaid(fresh, t);
  await approve(fresh, r1, await createPaid(fresh, t));
  await createSubmitted(fresh, t);
  await createDraft(fresh, t);
  const d = (await request(fresh).get('/api/owner/dashboard').set(auth(o))).body;
  expect(d).toMatchObject({ completed: 2, inProcess: 3, awaitingPayment: 1 });
});

test('TC-034 (AC-020.1) saving a country without a research source is rejected', async () => {
  const c = await activeConfig();
  const countries = c.countries.map((x) => (x.name === 'Canada' ? { ...x, sourceId: '' } : x));
  const r = await request(app).put('/api/owner/score-config').set(auth(owner)).send({ weights: c.weights, countries });
  expect(r.status).toBe(400);
  expect(r.body.error).toMatch(/^Research source is required/);
});

test('TC-035 (AC-020.2) released report lists source S-02, its effective date and config version', async () => {
  await reset();
  const fresh = app;
  const t = await signup(fresh);
  const id = await createPaid(fresh, t);
  await release(fresh, await staff(fresh, 'reviewer'), id);
  const report = (await request(fresh).get(`/api/applications/${id}/report`).set(auth(t))).body.report;
  const germany = report.sources.find((s) => s.id === 'S-02');
  expect(germany.effectiveUntil).toBe('2027-06-30');
  expect(report.configVersion).toBe(1);
});

test('TC-036 (AC-020.3) expired Australia source: excluded from scoring and flagged on dashboard', async () => {
  await reset();
  const fresh = app;
  const o = await staff(fresh, 'owner');
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  await request(fresh).put('/api/owner/research-sources/S-03').set(auth(o)).send({
    country: 'Australia', name: 'Official immigration authority website', reference: 'placeholder', checkedOn: '2026-01-01', effectiveUntil: yesterday,
  });
  const rv = await staff(fresh, 'reviewer');
  const id = await createPaid(fresh, await signup(fresh));
  const a = (await request(fresh).post(`/api/reviewer/applications/${id}/assessment`).set(auth(rv))).body.assessment;
  const australia = a.result.countries.find((c) => c.country === 'Australia');
  expect(australia.eligible).toBe(false);
  expect(australia.reasons).toContain('Research source expired');
  const d = (await request(fresh).get('/api/owner/dashboard').set(auth(o))).body;
  expect(d.expiredSources.map((s) => s.id)).toContain('S-03');
});

test('TC-037 (AC-020.4) Reviewer cannot save a research source', async () => {
  const before = (await request(app).get('/api/owner/research-sources').set(auth(owner))).body.sources.find((s) => s.id === 'S-02');
  const r = await request(app).put('/api/owner/research-sources/S-02').set(auth(await staff(app, 'reviewer')))
    .send({ country: 'Germany', name: 'Changed', reference: 'x', checkedOn: '2026-01-01', effectiveUntil: '2030-01-01' });
  expect(r.status).toBe(403);
  const after = (await request(app).get('/api/owner/research-sources').set(auth(owner))).body.sources.find((s) => s.id === 'S-02');
  expect(after.name).toBe(before.name);
});
