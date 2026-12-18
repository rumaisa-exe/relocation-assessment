// FR-014 (SRS Appendix A).
const { calculate } = require('../src/scoring');
const { DEFAULT_WEIGHTS, DEFAULT_COUNTRIES } = require('../src/seed');

const config = { version: 1, weights: DEFAULT_WEIGHTS, countries: DEFAULT_COUNTRIES };
const sources = {};
DEFAULT_COUNTRIES.forEach((c) => { sources[c.sourceId] = { name: 'x', reference: 'y', effectiveUntil: '2027-06-30' }; });
const P1 = { dob: '1998-06-01', education: 'Master', experienceYears: 4, ielts: 7, budget: 22000, preferredRegion: 'Europe' };

test('TC-028 (AC-014.1) profile P1 gives top 3 Germany 81.85, Ireland 81.85, United Kingdom 77.35', () => {
  const r = calculate(P1, config, sources, '2026-12-13');
  expect(r.age).toBe(28);
  expect(r.top3.map((t) => [t.country, t.score])).toEqual([
    ['Germany', 81.85], ['Ireland', 81.85], ['United Kingdom', 77.35],
  ]);
  const all = Object.fromEntries(r.countries.map((c) => [c.country, c.score]));
  expect(all).toMatchObject({ 'New Zealand': 76.85, Australia: 72.35, Canada: 72.35 });
});

test('TC-029 (AC-014.2) IELTS 5.0 excludes countries with a higher minimum, with reason', () => {
  const r = calculate({ ...P1, ielts: 5 }, config, sources, '2026-12-13');
  r.countries.forEach((c) => {
    expect(c.eligible).toBe(false);
    expect(c.reasons.some((x) => x.startsWith('IELTS below'))).toBe(true);
  });
  expect(r.top3).toHaveLength(0);
  expect(r.note).toMatch(/Only 0 eligible/);
});
