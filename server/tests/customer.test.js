// FR-005..FR-009, FR-019, NFR-03.
const { request, setup, teardown, P1, auth, pdf, signup, staff, uploadDoc, createDraft, createSubmitted, createPaid, approve, release } = require('./helpers');

let app;
beforeAll(async () => { ({ app } = await setup()); });
afterAll(teardown);

test('TC-008 (AC-005.1) dashboard lists only the customer\'s own applications', async () => {
  const a = await signup(app);
  const b = await signup(app);
  await createDraft(app, a); await createSubmitted(app, a); await createPaid(app, a);
  await createDraft(app, b); await createDraft(app, b);
  const r = await request(app).get('/api/applications').set(auth(a));
  expect(r.body.applications).toHaveLength(3);
  expect(r.body.counts).toEqual({ Draft: 1, Submitted: 1, 'Paid - Awaiting review': 1 });
});

test('TC-009 (AC-006.1) submit with a required field empty is rejected with the field named', async () => {
  const t = await signup(app);
  const id = await createDraft(app, t, { ...P1, nationality: '' });
  await uploadDoc(app, t, id, 'Passport'); await uploadDoc(app, t, id, 'Degree');
  const r = await request(app).post(`/api/applications/${id}/submit`).set(auth(t));
  expect(r.status).toBe(400);
  expect(r.body.errors.nationality).toBeTruthy();
});

test('TC-010 (AC-006.2) valid application is Submitted and appears on the dashboard', async () => {
  const t = await signup(app);
  const id = await createSubmitted(app, t);
  const r = await request(app).get('/api/applications').set(auth(t));
  expect(r.body.applications.find((x) => x.id === id).status).toBe('Submitted');
});

test('TC-011 (AC-006.3) a customer can have two separate applications', async () => {
  const t = await signup(app);
  const first = await createSubmitted(app, t);
  const second = await createDraft(app, t);
  const r = await request(app).get('/api/applications').set(auth(t));
  expect(r.body.applications.map((x) => x.id).sort()).toEqual([first, second].sort());
});

test('TC-012 (AC-007.1) a 2 MB PDF degree is uploaded and listed', async () => {
  const t = await signup(app);
  const id = await createDraft(app, t);
  const r = await uploadDoc(app, t, id, 'Degree', pdf(2048), 'degree.pdf');
  expect(r.status).toBe(201);
  expect(r.body.documents[0]).toMatchObject({ type: 'Degree', name: 'degree.pdf' });
});

test('TC-013 (AC-007.2) a 6 MB file or an .exe is rejected with a clear message', async () => {
  const t = await signup(app);
  const id = await createDraft(app, t);
  const big = await uploadDoc(app, t, id, 'Degree', pdf(6 * 1024), 'big.pdf');
  expect(big.status).toBe(400);
  expect(big.body.error).toBe('File is larger than 5 MB');
  const exe = await uploadDoc(app, t, id, 'Other', Buffer.from('MZ'), 'tool.exe', 'application/octet-stream');
  expect(exe.status).toBe(400);
  expect(exe.body.error).toBe('Only PDF, JPG or PNG files are allowed');
});

test('TC-014 (AC-008.1) a Submitted, unpaid application is not in the Reviewer queue', async () => {
  const t = await signup(app);
  const id = await createSubmitted(app, t);
  const r = await request(app).get('/api/reviewer/queue').set(auth(await staff(app, 'reviewer')));
  expect(r.body.applications.map((x) => x.id)).not.toContain(id);
});

test('TC-015 (AC-008.2) payment sets status Paid - Awaiting review and puts it in the queue', async () => {
  const t = await signup(app);
  const id = await createSubmitted(app, t);
  const pay = await request(app).post(`/api/applications/${id}/payment`).set(auth(t));
  expect(pay.body.application.status).toBe('Paid - Awaiting review');
  const q = await request(app).get('/api/reviewer/queue').set(auth(await staff(app, 'reviewer')));
  expect(q.body.applications.map((x) => x.id)).toContain(id);
});

test('TC-016 (AC-009.1) approved but not released: customer sees "Report under review" and no score', async () => {
  const t = await signup(app);
  const id = await createPaid(app, t);
  await approve(app, await staff(app, 'reviewer'), id);
  const r = await request(app).get(`/api/applications/${id}`).set(auth(t));
  expect(r.body.application.status).toBe('Approved');
  expect(r.body.report).toBeNull();
  expect(r.body.reportMessage).toBe('Report under review');
  expect((await request(app).get(`/api/applications/${id}/report`).set(auth(t))).status).toBe(404);
});

test('TC-017 (AC-009.2) released report shows score, top 3 and reviewer comments', async () => {
  const t = await signup(app);
  const id = await createPaid(app, t);
  await release(app, await staff(app, 'reviewer'), id);
  const r = await request(app).get(`/api/applications/${id}/report`).set(auth(t));
  expect(r.status).toBe(200);
  expect(r.body.report.top3).toHaveLength(3);
  expect(r.body.report.overallScore).toBeGreaterThan(0);
  expect(r.body.report.comments).toBe('Looks good');
});

test('TC-033 (AC-019.1) a Paid application cannot be cancelled', async () => {
  const t = await signup(app);
  const id = await createPaid(app, t);
  const r = await request(app).post(`/api/applications/${id}/cancel`).set(auth(t));
  expect(r.status).toBe(409);
  expect(r.body.error).toMatch(/Only Draft or Submitted/);
  const draft = await createDraft(app, t);
  expect((await request(app).post(`/api/applications/${draft}/cancel`).set(auth(t))).body.application.status).toBe('Cancelled');
});

test('TC-038 (NFR-03) a customer cannot open, upload to or pay another customer\'s application', async () => {
  const a = await signup(app);
  const b = await signup(app);
  const id = await createSubmitted(app, a);
  expect((await request(app).get(`/api/applications/${id}`).set(auth(b))).status).toBe(404);
  expect((await uploadDoc(app, b, id, 'Other')).status).toBe(404);
  expect((await request(app).post(`/api/applications/${id}/payment`).set(auth(b))).status).toBe(404);
  const docs = (await request(app).get(`/api/applications/${id}`).set(auth(a))).body.documents;
  expect((await request(app).get(`/api/applications/${id}/documents/${docs[0].id}/file`).set(auth(b))).status).toBe(404);
});
