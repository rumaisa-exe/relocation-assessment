// Rule-based scoring (FR-014, SRS Appendix A). Pure functions: easy to test.
const EDUCATION_LEVELS = ['High school', 'Diploma', 'Bachelor', 'Master', 'PhD'];
const EDUCATION_POINTS = { 'High school': 30, Diploma: 50, Bachelor: 70, Master: 85, PhD: 100 };
const REGION_BONUS = 5;

function ageOn(dob, today) {
  const b = new Date(dob);
  const t = new Date(today);
  let age = t.getUTCFullYear() - b.getUTCFullYear();
  const m = t.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && t.getUTCDate() < b.getUTCDate())) age -= 1;
  return age;
}

function agePoints(age) {
  if (age < 18) return 0;
  if (age <= 29) return 100;
  if (age <= 34) return 85;
  if (age <= 39) return 70;
  if (age <= 44) return 50;
  return 30;
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * @param profile  { dob, education, experienceYears, ielts, budget, preferredRegion }
 * @param config   { version, weights, countries }
 * @param sources  map sourceId -> { effectiveUntil, name, reference }
 * @param today    'YYYY-MM-DD'
 */
function calculate(profile, config, sources, today) {
  const w = config.weights;
  const age = ageOn(profile.dob, today);
  const points = {
    education: EDUCATION_POINTS[profile.education] || 0,
    experience: Math.min(100, Number(profile.experienceYears) * 10),
    language: Math.round((Number(profile.ielts) / 9) * 100),
    age: agePoints(age),
  };
  const base = (w.education * points.education + w.experience * points.experience
    + w.language * points.language + w.age * points.age) / 100;

  const countries = config.countries.map((c) => {
    const reasons = [];
    const src = sources[c.sourceId];
    if (!src) reasons.push('No research source');
    else if (src.effectiveUntil < today) reasons.push('Research source expired');
    if (EDUCATION_LEVELS.indexOf(profile.education) < EDUCATION_LEVELS.indexOf(c.minEducation)) reasons.push(`Education below ${c.minEducation}`);
    if (Number(profile.ielts) < c.minIelts) reasons.push(`IELTS below ${c.minIelts}`);
    if (Number(profile.experienceYears) < c.minExperience) reasons.push(`Experience below ${c.minExperience} years`);
    if (Number(profile.budget) < c.minBudget) reasons.push(`Budget below USD ${c.minBudget}`);
    const budgetPoints = Number(profile.budget) >= 1.5 * c.minBudget ? 100 : 70;
    const bonus = profile.preferredRegion && profile.preferredRegion === c.region ? REGION_BONUS : 0;
    const score = Math.min(100, round2(base + (w.budget * budgetPoints) / 100 + bonus));
    return {
      country: c.name, region: c.region, eligible: reasons.length === 0, reasons,
      score: reasons.length === 0 ? score : null,
      breakdown: { ...points, budget: budgetPoints, regionBonus: bonus },
      source: src ? { id: c.sourceId, name: src.name, reference: src.reference, effectiveUntil: src.effectiveUntil } : null,
    };
  });

  const ranked = countries.filter((c) => c.eligible)
    .sort((a, b) => b.score - a.score || a.country.localeCompare(b.country));
  const top3 = ranked.slice(0, 3).map((c, i) => ({ rank: i + 1, country: c.country, score: c.score, source: c.source }));
  const note = top3.length < 3
    ? `Only ${top3.length} eligible ${top3.length === 1 ? 'country' : 'countries'}: the others do not meet the minimum requirements.`
    : null;
  return { configVersion: config.version, age, overallScore: top3.length ? top3[0].score : 0, top3, countries, note };
}

module.exports = { calculate, ageOn, EDUCATION_LEVELS };
