---
Status: Results filled from test-results.md v0.2 (18 Dec 2026)
Version: v0.3
Owner: Hamna (Business Analyst), with Fatima (QA) for test results
Approver: Rumaisa (Client / Product Owner)
Date: 2026-12-18
---

# Traceability Matrix: Relocation Assessment App

Chain: **Business rule -> FR -> user story -> TASK -> test case -> result.**

- FR, BR and US IDs: `specs.md` / `docs/SRS.pdf` v1.0 (approved by Rumaisa, 13 Dec 2026).
- TASK IDs: `tasks.md` v0.2.
- TC IDs: automated tests in `server/tests/*.test.js` (test names start with the TC ID) and `test-results.md`.
- **Result**: copy from `test-results.md` after Fatima runs the tests (Pass / Fail / Not run). Do not fill it from memory.

## Matrix

| FR / NFR | Requirement | Priority | Business rule | Story | TASK | Test cases | Result |
|---|---|---|---|---|---|---|---|
| FR-001 | Sign up | Must | - | US-01 | TASK-010 | TC-001, TC-002, TC-003 | Pass |
| FR-002 | Log in | Must | - | US-01 | TASK-011 | TC-004, TC-005 | Pass |
| FR-003 | Log out | Must | - | US-01 | TASK-011 | TC-006 | Pass |
| FR-004 | Role-based access (server-side) | Must | BR-10 | - | TASK-012 | TC-007 | Pass |
| FR-005 | Customer dashboard | Must | BR-02 | US-04 | TASK-017 | TC-008 | Pass |
| FR-006 | Create application (multiple per customer) | Must | - | US-02 | TASK-013 | TC-009, TC-010, TC-011 | Pass |
| FR-007 | Upload documents | Must | BR-04 | US-02 | TASK-014 | TC-012, TC-013 | Pass |
| FR-008 | Mock payment | Must | BR-01 | US-03 | TASK-015 | TC-014, TC-015 | Pass |
| FR-009 | View application and report | Must | BR-03 | US-04 | TASK-016 | TC-016, TC-017 | Pass |
| FR-010 | Reviewer dashboard and queue | Must | BR-01 | US-05 | TASK-019, TASK-024 | TC-018 | Pass |
| FR-011 | Assess application | Must | - | US-06 | TASK-020 | TC-019, TC-020 | Pass |
| FR-012 | Release report (approved current version only) | Must | BR-03, BR-10 | US-07 | TASK-021 | TC-021, TC-022, TC-023, TC-024 | Pass |
| FR-013 | Score configuration | Must | BR-05 | US-09 | TASK-022, TASK-023 | TC-025, TC-026, TC-027 | Pass |
| FR-014 | Calculate score and top 3 | Must | BR-06, BR-07 | US-06 | TASK-020, TASK-025 | TC-028, TC-029 | Pass |
| FR-015 | Business Owner dashboard | Must | - | US-10 | TASK-023 | TC-030 | Pass |
| FR-016 | AI draft (optional) | Could | BR-08 | US-08 | TASK-026, TASK-027 (cancelled) | EV-01..EV-10 (not run: not built) | Not built |
| FR-017 | Invalidate stale approval | Must | BR-04 | US-07 | TASK-021 | TC-031 | Pass |
| FR-018 | Audit record | Must | - | - | TASK-036 | TC-032 | Pass |
| FR-019 | Cancel application | Should | BR-09 | US-04 | TASK-037 | TC-033 | Pass |
| FR-020 | Permitted research sources | Must | BR-11 | US-11 | TASK-038 | TC-034, TC-035, TC-036, TC-037 | Pass |
| NFR-03 | No access to another customer's data | Must | - | - | TASK-018 | TC-038 | Pass |

**Hard gates** (release-checklist.md): TC-022 and TC-023 (no unauthorized or stale release) and TC-038 (candidate isolation). If any of these fails, the decision is Hold.

## Notes

- SRS NFR-03 says "Isolation tests (TC-020)"; TC-020 is used for AC-011.2, so isolation is tested as **TC-038**. To be corrected in the next SRS version.
- tasks.md v0.1 referred to "TC-012A/B" for the release guard; these are TC-022 and TC-024.

## Change log

| Version | Date | Author | Change | Approved by |
|---|---|---|---|---|
| v0.1 | 13 Dec 2026 | Hamna | TASK IDs aligned with tasks.md v0.1; gaps listed | (pending) |
| v0.2 | 16 Dec 2026 | Hamna | Aligned with tasks.md v0.2 (TASK-036..038 added, AI tasks cancelled); NFR-03 row added; gaps resolved. Prepared with AI assistance, checked by the BA. | (pending) |
| v0.3 | 18 Dec 2026 | Hamna | Result column filled from test-results.md v0.2 (npm test 38/38 Pass on commit 4b15f45; hard gates TC-022, TC-023, TC-038 Pass). FR-016 stays Not built. Prepared with AI assistance, checked by the BA. | (pending) |
