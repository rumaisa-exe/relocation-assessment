// Seed data (SRS A-03, Appendix A): Reviewer and Business Owner accounts,
// scoring configuration v1 and the permitted research sources register.
// Seed passwords are for local demo/testing only (SEED_PASSWORD in .env).
const bcrypt = require('bcryptjs');

const DEFAULT_WEIGHTS = { education: 25, experience: 25, language: 20, age: 15, budget: 15 };

const DEFAULT_COUNTRIES = [
  { name: 'Canada', region: 'North America', minEducation: 'Bachelor', minIelts: 6.5, minExperience: 1, minBudget: 15000, sourceId: 'S-01' },
  { name: 'Germany', region: 'Europe', minEducation: 'Bachelor', minIelts: 6.0, minExperience: 2, minBudget: 12000, sourceId: 'S-02' },
  { name: 'Australia', region: 'Oceania', minEducation: 'Bachelor', minIelts: 7.0, minExperience: 3, minBudget: 20000, sourceId: 'S-03' },
  { name: 'United Kingdom', region: 'Europe', minEducation: 'Bachelor', minIelts: 6.5, minExperience: 2, minBudget: 18000, sourceId: 'S-04' },
  { name: 'Ireland', region: 'Europe', minEducation: 'Diploma', minIelts: 6.0, minExperience: 1, minBudget: 10000, sourceId: 'S-05' },
  { name: 'New Zealand', region: 'Oceania', minEducation: 'Diploma', minIelts: 6.5, minExperience: 2, minBudget: 14000, sourceId: 'S-06' },
];

const PLACEHOLDER = 'Official immigration authority website (placeholder reference)';

function seed() {
  const { getDb, now } = require('./db');
  const db = getDb();
  const pw = process.env.SEED_PASSWORD || 'Demo@1234';
  if (!db.prepare("SELECT COUNT(*) AS n FROM users WHERE role != 'customer'").get().n) {
    const hash = bcrypt.hashSync(pw, 10);
    const add = db.prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)');
    add.run('Demo Reviewer', 'reviewer@demo.test', hash, 'reviewer', now());
    add.run('Demo Owner', 'owner@demo.test', hash, 'owner', now());
  }
  if (!db.prepare('SELECT COUNT(*) AS n FROM research_sources').get().n) {
    const add = db.prepare('INSERT INTO research_sources (id, country, name, reference, checked_on, effective_until, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    DEFAULT_COUNTRIES.forEach((c) => add.run(c.sourceId, c.name, PLACEHOLDER, 'To be replaced with the official page link', '2026-12-01', '2027-06-30', now()));
  }
  if (!db.prepare('SELECT COUNT(*) AS n FROM config_versions').get().n) {
    db.prepare('INSERT INTO config_versions (version, weights_json, countries_json, active, created_at) VALUES (1, ?, ?, 1, ?)')
      .run(JSON.stringify(DEFAULT_WEIGHTS), JSON.stringify(DEFAULT_COUNTRIES), now());
  }
}

module.exports = { seed, DEFAULT_WEIGHTS, DEFAULT_COUNTRIES };
