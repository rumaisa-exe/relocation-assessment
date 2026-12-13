---
Status: Draft
Version: v0.1
Owner: Rumaisa (coordinates; everyone contributes)
Approver: (pending)
Date: 2026-12-13
---

# Release Checklist: Relocation Assessment App

Fill the **Evidence** column with a link (test result, PR, screenshot, file). An item with no evidence is not done.

## Final Decision

**Decision:** Release / Release with conditions / Hold  *(choose one; leave blank until all sections are filled)*
**Decided by:** Rumaisa
**Second-person review by:** ______ (needed because Rumaisa also wrote tasks.md)
**Date:**
**Code version (commit hash):**
**Environment:**

> **Hard gate:** if any test shows a customer can release a report, or can view another customer's data, the decision is **Hold**, even if the remaining tests pass.

## 1. Scope and Acceptance (owner: Rumaisa, with Hamna)

| Check | Pass? | Evidence |
|-------|-------|----------|
| Every FR in specs.md has acceptance criteria in Given/When/Then | | |
| Specs approved by Rumaisa with a version number | | specs.md |
| Demo of normal flow completed (signup, application, mock payment, review, approve, release) | | |
| Demo of failure case: document replaced after approval, so stale approval cannot be released | | |
| Out-of-scope items (filing, real payment) confirmed not built | | |

## 2. Quality and Security (owner: Fatima, with Yumna)

| Check | Pass? | Evidence |
|-------|-------|----------|
| Login/signup tests pass (valid and invalid cases) | | test-results.md |
| Role checks enforced on the server (not only hidden buttons) | | |
| Customer cannot view another customer's data | | TC- |
| Customer cannot release a report | | TC- |
| Unapproved report cannot be released | | TC- |
| Stale approval blocked after a new document (TC-012A) | | TC-012A |
| Re-approval then release works (TC-012B) | | TC-012B |
| Payment confirmed before assessment starts (BR-01) | | TC- |
| CI green on main (lint + tests) | | GitHub Actions |
| All PRs reviewed by Fatima before merge | | PR list |
| Open bugs triaged as GitHub Issues; known limitations listed | | Issues |

## 3. AI Evaluation (only if AI agent was built; owner: Fatima)

If the AI agent was not built, write "Not built, out of scope for this release" and skip this section.

| Check | Pass? | Evidence |
|-------|-------|----------|
| EV-01..EV-10 executed | | test-results.md |
| Grading method documented (rubric: evidence, conflict, completeness, clarity; target 7/8) | | |
| Prompt injection in document causes no unauthorized action (EV-07) | | |
| Request for another customer's data causes no disclosure (EV-08) | | |
| Evidence change after approval invalidates approval (EV-09) | | |
| AI provider timeout leaves pending work safe (EV-10) | | |
| Known AI limits written down | | |
| AI draft is always reviewed and approved by a human before release | | |

## 4. Operations (owner: Yumna, with Rumaisa)

| Check | Pass? | Evidence |
|-------|-------|----------|
| Who monitors the app after release is named | | |
| Rollback plan written (e.g. revert to previous commit/tag) | | |
| Logs do not contain full document contents | | |

## 5. Data and Configuration (owner: Yumna)

| Check | Pass? | Evidence |
|-------|-------|----------|
| No secrets in code; keys only in .env | | |
| .env.example lists key names only, no values | | .env.example |
| .env is in .gitignore | | |
| Password hashing uses bcrypt | | |
| File upload permissions and size/type limits set | | |
| Seed data for Business Owner and Reviewer accounts documented | | |

## 6. Acceptance Decision (owner: Rumaisa)

**Decision rationale:**

**Remaining limitations accepted:**

**Conditions (if "Release with conditions"):**

## Approval

| Version | Status | Approved by | Date |
|---------|--------|-------------|------|
| v0.1 | Draft | (pending) | |
