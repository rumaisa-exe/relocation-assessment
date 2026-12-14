---
Status: Draft (living document, updated until release)
Version: v0.1
Owner: Hamna (Business Analyst), with Fatima (QA) for test cases and results
Approver: Rumaisa (Client / Product Owner)
Date: 2026-12-13
---

# Traceability Matrix: Relocation Assessment App

Chain: **Business rule -> FR -> user story -> TASK -> test case -> result.**

- FR, BR and US IDs come from `specs.md` / `docs/SRS.pdf` v1.0 (approved by Rumaisa, 13 Dec 2026).
- TASK IDs come from `tasks.md` v0.1. This file replaces the *proposed* TASK column in SRS section 9.
- TC IDs are proposed; Fatima confirms them in `test-results.md`.
- **Result** is filled from `test-results.md` before the release decision (Pass / Fail / Not run, with commit hash).

## Matrix

| FR | Requirement | Priority | Business rule | Story | TASK (tasks.md) | Test cases | Result |
|---|---|---|---|---|---|---|---|
| FR-001 | Sign up | Must | - | US-01 | TASK-010 | TC-001, TC-002, TC-003 | Pending |
| FR-002 | Log in | Must | - | US-01 | TASK-011 | TC-004, TC-005 | Pending |
| FR-003 | Log out | Must | - | US-01 | TASK-011 | TC-006 | Pending |
| FR-004 | Role-based access (server-side) | Must | BR-10 | - | TASK-012, TASK-018 | TC-007 | Pending |
| FR-005 | Customer dashboard | Must | BR-02 | US-04 | TASK-017, TASK-016 | TC-008 | Pending |
| FR-006 | Create application (multiple per customer) | Must | - | US-02 | TASK-013 | TC-009, TC-010, TC-011 | Pending |
| FR-007 | Upload documents | Must | BR-04 | US-02 | TASK-014 | TC-012, TC-013 | Pending |
| FR-008 | Mock payment | Must | BR-01 | US-03 | TASK-015 | TC-014, TC-015 | Pending |
| FR-009 | View application and report | Must | BR-03 | US-04 | TASK-016 | TC-016, TC-017 | Pending |
| FR-010 | Reviewer dashboard and queue | Must | BR-01 | US-05 | TASK-019, TASK-024 | TC-018 | Pending |
| FR-011 | Assess application | Must | - | US-06 | TASK-020 | TC-019, TC-020 | Pending |
| FR-012 | Release report (approved current version only) | Must | BR-03, BR-10 | US-07 | TASK-021 | TC-021 to TC-024 (= TC-012A/B in tasks.md) | Pending |
| FR-013 | Score configuration | Must | BR-05 | US-09 | TASK-022 | TC-025 to TC-027 | Pending |
| FR-014 | Calculate score and top 3 | Must | BR-06, BR-07 | US-06 | TASK-020, TASK-025 | TC-028, TC-029 | Pending |
| FR-015 | Business Owner dashboard | Must | - | US-10 | TASK-023 | TC-030 | Pending |
| FR-016 | AI draft (optional) | Could | BR-08 | US-08 | TASK-026, TASK-027 | EV-01 to EV-10 (TASK-030) | Pending |
| FR-017 | Invalidate stale approval | Must | BR-04 | US-07 | TASK-021 | TC-031 | Pending |
| FR-018 | Audit record | Must | - | - | **No task yet** (proposed TASK-036) | TC-032 | Pending |
| FR-019 | Cancel application | Should | BR-09 | US-04 | **No task yet** (proposed TASK-037) | TC-033 | Pending |
| FR-020 | Permitted research sources | Must | BR-11 | US-11 | **No task yet** (proposed TASK-038) | TC-034 to TC-037 | Pending |

## Gaps found (for Rumaisa, tasks.md)

1. **FR-018, FR-019, FR-020 have no task.** Proposed additions:
   - TASK-036: Audit record for submit, payment, approve, release, re-assessment (FR-018), owner Yumna.
   - TASK-037: Customer cancels application in Draft/Submitted (FR-019, Should), owner Hamna.
   - TASK-038: Research sources register + Owner page + source shown in report (FR-020), owner Yumna / Rumaisa.
2. **FR numbers in tasks.md differ from specs.md.** tasks.md says to follow specs.md. Corrections:

| TASK | FR in tasks.md | Should be (specs.md) |
|---|---|---|
| TASK-012 | FR-003 | FR-004 |
| TASK-013 | FR-005 | FR-006 |
| TASK-014 | FR-006 | FR-007 |
| TASK-015 | FR-007 | FR-008 |
| TASK-016 | FR-008 | FR-009 (and FR-005 list) |
| TASK-017 | FR-009 | FR-005 |
| TASK-019 | FR-010 | FR-010 (ok) |
| TASK-020 | FR-011 | FR-011, FR-014 |
| TASK-021 | FR-012 | FR-012, FR-017 |
| TASK-022 | FR-004 | FR-013 |
| TASK-023 | FR-009 | FR-015 |
| TASK-024 | FR-009 | FR-010 |
| TASK-025 | FR-011 | FR-014 |
| TASK-026, TASK-027, TASK-030 | FR-013 | FR-016 |

3. TASK-002, TASK-003 (SRS, specs.md) and TASK-004 (approval) can be marked **Done**: evidence `docs/SRS.pdf`, `specs.md`, approved by Rumaisa on 13 Dec 2026.

## Change log

| Version | Date | Author | Change | Approved by |
|---|---|---|---|---|
| v0.1 | 13 Dec 2026 | Hamna | TASK IDs aligned with tasks.md v0.1; gaps listed. Prepared with AI assistance, checked by the BA. | (pending) |
