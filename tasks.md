---
Status: Draft
Version: v0.1
Owner: Rumaisa (Project Manager)
Second-person reviewer: Hamna (needed because Rumaisa also owns intent.md and the release decision)
Approver: (pending)
Date: 2026-12-13
---

# Tasks: Relocation Assessment App

Status values: `Not started` | `In progress` | `In review` | `Done` | `Blocked`
Evidence link = PR, commit, or test result proving the task is done. Fill it in as work completes.
IDs trace to FR numbers in `specs.md` and to test cases (TC-xxx) in `test-results.md`.

> **Update these statuses on 13 Dec before committing. The statuses below are placeholders and must reflect what the team has actually done.**

## Inception

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-001 | Write intent.md | Rumaisa | none | n/a | Done (v0.1 draft) | intent.md |
| TASK-002 | Draft SRS: BRD + FRD + NFR + acceptance criteria | Hamna | TASK-001 | all | Not started | docs/SRS.pdf |
| TASK-003 | Create specs.md with matching FR/BR IDs | Hamna | TASK-002 | all | Not started | specs.md |
| TASK-004 | Approve business rules and specs.md ("Approved v1.0") | Rumaisa | TASK-003 | BR-01.. | Not started | specs.md approval table |
| TASK-005 | Create GitHub repo, add members, protect main, PR template | Rumaisa | none | n/a | Not started | repo settings |

## Construction: design

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-006 | design.md: architecture, DB schema, API list, role matrix, 2-3 ADRs | Yumna | TASK-001 | all | Not started | design.md |
| TASK-007 | Server project setup (Express, .env, folder layout) | Yumna | TASK-005 | NFR | Not started | PR # |
| TASK-008 | Client project setup (React + Vite) | Hamna or Rumaisa | TASK-005 | n/a | Not started | PR # |
| TASK-009 | CI workflow: lint + tests on every PR | Yumna | TASK-007 | NFR | Not started | .github/workflows/ci.yml |

## Construction: Sprint 1 (auth + customer)

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-010 | Signup (email + password, bcrypt) | Yumna | TASK-004, TASK-007 | FR-001 | Not started | PR # |
| TASK-011 | Login + JWT + role in token | Yumna | TASK-010 | FR-002 | Not started | PR # |
| TASK-012 | Role-based access middleware (server-side) | Yumna | TASK-011 | FR-003 | Not started | PR # |
| TASK-013 | Customer: new application form + submit (multiple apps) | Yumna / Hamna | TASK-012 | FR-005 | Not started | PR # |
| TASK-014 | Customer: document upload (Multer) | Yumna | TASK-013 | FR-006 | Not started | PR # |
| TASK-015 | Customer: mock payment | Yumna | TASK-013 | FR-007 | Not started | PR # |
| TASK-016 | Customer: My Applications list + report view | Hamna / Rumaisa | TASK-013 | FR-008 | Not started | PR # |
| TASK-017 | Customer dashboard | Hamna / Rumaisa | TASK-016 | FR-009 | Not started | PR # |
| TASK-018 | Candidate isolation: customer sees only own data | Yumna | TASK-012 | NFR | Not started | PR # + TC |

## Construction: Sprint 2 (reviewer + business owner)

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-019 | Reviewer: application queue + detail view | Yumna / Hamna | TASK-013 | FR-010 | Not started | PR # |
| TASK-020 | Reviewer: assessment form + score calculation (weighted rules) | Yumna | TASK-019, TASK-022 | FR-011 | Not started | PR # |
| TASK-021 | Release guard: only approved version, approval invalid after new doc | Yumna | TASK-020 | FR-012 | Not started | PR # + TC-012A/B |
| TASK-022 | Business Owner: score configuration page + API | Yumna / Rumaisa | TASK-012 | FR-004 | Not started | PR # |
| TASK-023 | Business Owner dashboard (done / in process counts) | Hamna / Rumaisa | TASK-022 | FR-009 | Not started | PR # |
| TASK-024 | Reviewer dashboard | Hamna | TASK-019 | FR-009 | Not started | PR # |
| TASK-025 | Top 3 pathways calculation from country data | Yumna | TASK-020 | FR-011 | Not started | PR # |

## Optional: AI agent (only if core modules work by 13 Dec)

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-026 | "Generate draft" button + LLM call with evidence references | Yumna | TASK-021 | FR-013 | Not started | PR # |
| TASK-027 | Reviewer can edit/reject AI draft; conflicts flagged | Yumna | TASK-026 | FR-013 | Not started | PR # |

## Testing and release

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-028 | Test cases TC-001.. from acceptance criteria (positive + negative) | Fatima | TASK-003 | all | Not started | test-results.md |
| TASK-029 | Security tests: cross-customer access, customer release, unapproved release | Fatima | TASK-018, TASK-021 | NFR | Not started | test-results.md |
| TASK-030 | AI evaluation EV-01..EV-10 (only if AI agent built) | Fatima | TASK-027 | FR-013 | Not started | test-results.md |
| TASK-031 | Traceability matrix FR -> TASK -> TC | Hamna + Fatima | TASK-028 | all | Not started | specs.md or docs/ |
| TASK-032 | release-checklist.md filled with evidence | All | TASK-029 | all | Not started | release-checklist.md |
| TASK-033 | Final release decision | Rumaisa (reviewed by another member) | TASK-032 | all | Not started | release-checklist.md |
| TASK-034 | Demo: normal flow + stale-approval failure case | All | TASK-021 | FR-012 | Not started | demo slides |
| TASK-035 | Final submission: SRS + repo link + demo slides | Rumaisa | TASK-033 | n/a | Not started | submission |

## Notes

- The FR numbers above (FR-001..FR-013) are proposed. Align them with the numbering Hamna uses in specs.md and update this file if they differ.
- Dependencies marked with Rumaisa or Hamna on frontend work reflect the plan to help Yumna from 10 Dec.
