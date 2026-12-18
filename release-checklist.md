---
Status: Final
Version: v0.3
Owner: Rumaisa (coordinates; everyone contributes)
Approver: Rumaisa (Client / Product Owner)
Date: 2026-12-18
---

# Release Checklist: Relocation Assessment App

Fill the **Evidence** column with a link (test result, PR, screenshot, file). An item with no evidence is not done. Fill this file **last**, after `test-results.md` has real results.

## Final Decision

**Decision:** Release with conditions
**Decided by:** Rumaisa
**Second-person review by:** Hamna (needed because Rumaisa also wrote tasks.md)
**Date:** 2026-12-18
**Code version (commit hash):** 452f16e
**Environment:** Local (Windows, Node 22.13+), SQLite

> **Hard gate:** if any test shows a customer can release a report, an outdated approval can be released, or a customer can view another customer's data (TC-022, TC-023, TC-038), the decision is **Hold**, even if every other test passes.

## 1. Scope and Acceptance (owner: Hamna, with Rumaisa)

| Check | Pass? | Evidence |
|-------|-------|----------|
| Approved requirements: specs.md / docs/SRS.pdf v1.0, approved by Rumaisa on 13 Dec 2026 | Yes | specs.md header: Status Approved, Version 1.0, approved by Rumaisa on 13 Dec 2026 (PR #1) |
| Every FR in specs.md has acceptance criteria in Given/When/Then | Yes | specs.md AC table (Given / When / Then): FR-001..FR-020 each have at least one AC (39 ACs) |
| Every Must FR (FR-001..FR-015, FR-017, FR-018, FR-020) has a passing test | Yes | docs/traceability.md v0.3 Result column: all Pass (PR #11); test-results.md: npm test 38/38 on commit 4b15f45 (PR #10) |
| Should / Could: FR-019 Cancel built; FR-016 AI draft not built (accepted, Q-02) | Yes | FR-019: TASK-037, TC-033 Pass, Cancel button on customer page. FR-016: TASK-026, TASK-027 Cancelled in tasks.md |
| Demo of normal flow (signup, application, mock payment, review, approve, release, customer sees top 3) | Yes | test-results.md UI-01..UI-06 all Pass (18 Dec 2026) |
| Demo of failure case: document replaced after approval, stale approval cannot be released | Yes | test-results.md UI-07 Pass (Re-assessment required, release returned 409 and was audited), UI-08 Pass (version 2 released); TC-022 Pass |
| Out-of-scope items (filing, real payment) confirmed not built | Yes | specs.md "Out of scope"; payment is simulated (server/src/routes/customer.js "Mock payment"); no filing feature; test-results.md section 6 |

## 2. Quality and Security (owner: Fatima, with Yumna)

| Check | Pass? | Evidence |
|-------|-------|----------|
| Login/signup tests pass (valid and invalid cases) | Yes | test-results.md: TC-001..TC-006 Pass |
| Role checks enforced on the server (not only hidden buttons) | Yes | TC-007, TC-027, TC-037 Pass; UI-11 Pass (customer gets 403 from reviewer and owner APIs) |
| Customer cannot view another customer's data | Yes | TC-038 Pass (hard gate) |
| Customer cannot release a report | Yes | TC-023 Pass (hard gate): 403 and audited |
| Stale approval blocked after a new document | Yes | TC-022 Pass (hard gate), TC-031 Pass; UI-07 Pass (release returned 409, audited as "release rejected") |
| Re-approval then release works | Yes | TC-024 Pass; UI-08 Pass (customer sees report version 2) |
| Payment confirmed before assessment starts (BR-01) | Yes | TC-014, TC-015 Pass |
| CI green on main (tests + client build) | Yes | GitHub Actions: server (38 tests) and client build pass on main after PR #13 |
| All PRs reviewed by Fatima before merge | Partly | Code, test and checklist PRs #6..#13: approved by Fatima before merge. Early document PRs: #1, #3 reviewed by Rumaisa and #4, #5 by Hamna (Fatima joined the repo on 17 Dec); #4 was merged 28 seconds before its approval |
| Open bugs logged as GitHub Issues; known limitations listed | Yes | No defects found (test-results.md section 5), no open Issues; limitations in test-results.md section 6 |
## 3. AI Evaluation (owner: Fatima)

Not built, out of scope for this release (FR-016 is "Could"; SRS Q-02). EV-01..EV-10 not run.

## 4. Operations (owner: Yumna, with Rumaisa)

| Check | Pass? | Evidence |
|-------|-------|----------|
| Who monitors the app after release is named | Yes | Yumna monitors the app after release |
| Rollback plan: revert to the previous commit/tag; copy of the database file `server/data/app.db` | Yes | Revert the merge commit on main (git revert) or redeploy the last good commit; keep a copy of server/data/app.db before each release |
| Logs do not contain document contents or personal data | Yes | server/src/app.js line 31: logs only method, path and error name |

## 5. Data and Configuration (owner: Yumna)

| Check | Pass? | Evidence |
|-------|-------|----------|
| No secrets in code; keys only in .env | Yes | JWT_SECRET and SEED_PASSWORD read from process.env; server stops if JWT_SECRET is missing (server/src/app.js line 7) |
| .env.example lists key names only, no values | Yes | server/.env.example: JWT_SECRET= and SEED_PASSWORD= are empty |
| .env, data/ and uploads/ are in .gitignore | Yes | .gitignore |
| Password hashing uses bcrypt | Yes | server/src/routes/auth.js line 20 (bcrypt.hashSync, cost 10) |
| File upload limits: PDF/JPG/PNG, 5 MB | Yes | server/src/routes/customer.js lines 19 and 26; TC-012, TC-013 Pass |
| Seed data for Business Owner and Reviewer accounts documented | Yes | README.md (reviewer@demo.test, owner@demo.test) |

## 6. Acceptance Decision (owner: Rumaisa)

**Decision rationale:** All Must requirements pass (traceability v0.3). npm test 38/38 and manual UI-01..UI-12 pass. Hard gates TC-022, TC-023 and TC-038 pass. Remaining items are known limitations of a student demo, not defects.

**Conditions (if "Release with conditions"):**
Demo/local use only. Before any real use: real payment gateway, official research sources instead of placeholders, login rate limit. Early document PRs were not reviewed by QA; all code PRs were.

**Remaining limitations accepted:**
- Simulated payment; sample countries and research sources; no AI draft; no login rate limit.


## Approval

| Version | Status | Approved by | Date |
|---------|--------|-------------|------|
| v0.1 | Superseded (removed 13 Dec) | n/a | 2026-12-13 |
| v0.2 | Superseded | n/a | 2026-12-16 |
| v0.3 | Release with conditions | Rumaisa | 2026-12-18 |
