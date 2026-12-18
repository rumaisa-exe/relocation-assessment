// FR-001..FR-004. Test case IDs match test-results.md and docs/traceability.md.
const { request, setup, teardown, auth, signup, staff } = require('./helpers');

let app;
beforeAll(async () => { ({ app } = await setup()); });
afterAll(teardown);

test('TC-001 (AC-001.1) sign up with valid data creates a Customer account', async () => {
  const r = await request(app).post('/api/auth/signup').send({ name: 'Ali Khan', email: 'ali@test.com', password: 'password123' });
  expect(r.status).toBe(201);
  expect(r.body.user.role).toBe('customer');
  expect(r.body.token).toBeTruthy();
});

test('TC-002 (AC-001.2) sign up with an existing email is rejected', async () => {
  await request(app).post('/api/auth/signup').send({ name: 'Sara', email: 'sara@test.com', password: 'password123' });
  const r = await request(app).post('/api/auth/signup').send({ name: 'Sara 2', email: 'sara@test.com', password: 'password123' });
  expect(r.status).toBe(409);
  expect(r.body.error).toBe('Email already registered');
});

test('TC-003 (AC-001.3) password with 5 characters is rejected', async () => {
  const r = await request(app).post('/api/auth/signup').send({ name: 'Short', email: 'short@test.com', password: '12345' });
  expect(r.status).toBe(400);
  expect(r.body.field).toBe('password');
});

test('TC-004 (AC-002.1) Reviewer logs in and gets the reviewer role', async () => {
  const r = await request(app).post('/api/auth/login').send({ email: 'reviewer@demo.test', password: process.env.SEED_PASSWORD || 'Demo@1234' });
  expect(r.status).toBe(200);
  expect(r.body.user.role).toBe('reviewer');
});

test('TC-005 (AC-002.2) wrong password shows a generic error', async () => {
  const r = await request(app).post('/api/auth/login').send({ email: 'reviewer@demo.test', password: 'wrong-password' });
  expect(r.status).toBe(401);
  expect(r.body.error).toBe('Invalid email or password');
  expect(r.body.token).toBeUndefined();
});

test('TC-006 (AC-003.1) old token does not work after logout', async () => {
  const token = await signup(app);
  expect((await request(app).get('/api/applications').set(auth(token))).status).toBe(200);
  await request(app).post('/api/auth/logout').set(auth(token));
  const r = await request(app).get('/api/applications').set(auth(token));
  expect(r.status).toBe(401);
  expect(r.body.applications).toBeUndefined();
});

test('TC-007 (AC-004.1) Customer cannot use Reviewer or Business Owner APIs', async () => {
  const token = await signup(app);
  expect((await request(app).get('/api/reviewer/queue').set(auth(token))).status).toBe(403);
  expect((await request(app).get('/api/owner/dashboard').set(auth(token))).status).toBe(403);
  const owner = await staff(app, 'owner');
  expect((await request(app).get('/api/reviewer/queue').set(auth(owner))).status).toBe(403);
});
