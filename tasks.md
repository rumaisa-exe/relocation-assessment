---
Status: In review
Version: v0.2
Owner: Rumaisa (Project Manager)
Second-person reviewer: Hamna (needed because Rumaisa also owns intent.md and the release decision)
Approver: (pending)
Date: 2026-12-16
---

# Tasks: Relocation Assessment App

Status values: `Not started` | `In progress` | `In review` | `Done` | `Blocked`
Evidence = PR, commit or test result proving the task is done. Fill it in as work completes.
FR numbers come from `specs.md` v1.0 (approved). Test case IDs (TC-xxx) are in `test-results.md`; the full chain is in `docs/traceability.md`.

> v0.2 rebuilds v0.1 (removed on 13 Dec) with FR numbers aligned to specs.md and tasks for FR-018, FR-019, FR-020 added.
> **Update Status and Evidence after each PR is merged.**

## Inception

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-001 | Write intent.md | Rumaisa | none | n/a | Done (v0.2, review by Hamna) | intent.md, Issue #2 |
| TASK-002 | Draft SRS: BRD + FRD + NFR + acceptance criteria | Hamna | TASK-001 | all | Done | docs/SRS.pdf, PR #1 |
| TASK-003 | Create specs.md with matching FR/BR IDs | Hamna | TASK-002 | all | Done | specs.md, PR #1 |
| TASK-004 | Approve business rules and specs.md ("Approved v1.0") | Rumaisa | TASK-003 | BR-01..BR-11 | Done (13 Dec 2026) | specs.md header, SRS approval table |
| TASK-005 | Create GitHub repo, add members, protect main, PR template | Rumaisa | none | n/a | In progress (Fatima not added yet) | repo settings |

## Construction: design and setup

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-006 | design.md: architecture, DB schema, API list, role matrix, ADRs | Yumna | TASK-003 | all | In review (v0.2) | design.md, PR #3 |
| TASK-007 | Server project setup (Express, .env, folder layout, SQLite) | Yumna | TASK-006 | NFR-04 | Not started | PR # |
| TASK-008 | Client project setup (React + Vite, routing, API helper, login/signup) | Hamna | TASK-007 | FR-001, FR-002 | Not started | PR # |
| TASK-009 | CI workflow: tests + client build on every PR | Yumna | TASK-007 | NFR | Not started | .github/workflows/ci.yml |

## Construction: auth + customer

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-010 | Signup (email + password, bcrypt) | Yumna (API), Hamna (page) | TASK-007 | FR-001 | Not started | PR # |
| TASK-011 | Login + JWT + logout (session) | Yumna (API), Hamna (page) | TASK-010 | FR-002, FR-003 | Not started | PR # |
| TASK-012 | Role-based access middleware (server-side) | Yumna | TASK-011 | FR-004, NFR-02 | Not started | PR # |
| TASK-013 | Customer: new application form + submit (multiple apps) | Yumna (API), Hamna (page) | TASK-012 | FR-006 | Not started | PR # |
| TASK-014 | Customer: document upload (Multer, type/size limits) | Yumna (API), Hamna (page) | TASK-013 | FR-007 | Not started | PR # |
| TASK-015 | Customer: mock payment | Yumna (API), Hamna (page) | TASK-013 | FR-008, BR-01 | Not started | PR # |
| TASK-016 | Customer: application detail + released report view | Yumna (API), Hamna (page) | TASK-013 | FR-009 | Not started | PR # |
| TASK-017 | Customer dashboard (list + counts) | Hamna | TASK-016 | FR-005 | Not started | PR # |
| TASK-018 | Candidate isolation: customer sees only own data | Yumna | TASK-012 | NFR-03 | Not started | PR # + TC-038 |

## Construction: reviewer + business owner

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-019 | Reviewer: application queue + detail view | Yumna | TASK-013 | FR-010 | Not started | PR # |
| TASK-020 | Reviewer: assessment page (document checks, score, approve) | Yumna | TASK-019, TASK-025 | FR-011, FR-014 | Not started | PR # |
| TASK-021 | Release guard + stale approval invalidation | Yumna | TASK-020 | FR-012, FR-017 | Not started | PR # + TC-021..024, TC-031 |
| TASK-022 | Business Owner: score configuration API | Yumna | TASK-012 | FR-013 | Not started | PR # |
| TASK-023 | Business Owner pages: dashboard + score configuration | Rumaisa | TASK-022 | FR-013, FR-015 | Not started | PR # |
| TASK-024 | Reviewer dashboard (queue counts) | Yumna | TASK-019 | FR-010 | Not started | PR # |
| TASK-025 | Top 3 pathways calculation from country data | Yumna | TASK-022 | FR-014 | Not started | PR # + TC-028, TC-029 |
| TASK-036 | Audit record (submit, payment, approve, release, release rejected, config change) | Yumna | TASK-021 | FR-018 | Not started | PR # + TC-032 |
| TASK-037 | Customer cancels application (Draft / Submitted) | Yumna (API), Hamna (page) | TASK-013 | FR-019 | Not started | PR # + TC-033 |
| TASK-038 | Research sources: API + Owner page + source shown in report | Yumna (API), Rumaisa (page) | TASK-022 | FR-020 | Not started | PR # + TC-034..037 |

## Optional: AI agent

Not built in this release (SRS Q-02: core Must requirements first). TASK-026, TASK-027 and TASK-030 are **cancelled**; listed as a known limitation in release-checklist.md.

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-026 | "Generate draft" button + LLM call with evidence references | Yumna | TASK-021 | FR-016 | Cancelled | release-checklist.md |
| TASK-027 | Reviewer can edit/reject AI draft; conflicts flagged | Yumna | TASK-026 | FR-016 | Cancelled | release-checklist.md |

## Testing and release

| ID | Task | Owner | Depends on | FR / Req | Status | Evidence |
|----|------|-------|------------|----------|--------|----------|
| TASK-028 | Test cases TC-001..TC-038 from acceptance criteria (positive + negative) | Fatima | TASK-003 | all | Not started | server/tests, test-results.md |
| TASK-029 | Security tests: cross-customer access, customer release, unapproved release | Fatima | TASK-018, TASK-021 | NFR-02, NFR-03 | Not started | test-results.md (TC-022, TC-023, TC-038) |
| TASK-030 | AI evaluation EV-01..EV-10 | Fatima | TASK-027 | FR-016 | Cancelled (AI not built) | release-checklist.md |
| TASK-031 | Traceability matrix FR -> TASK -> TC, Result column | Hamna + Fatima | TASK-028 | all | In progress | docs/traceability.md |
| TASK-032 | release-checklist.md filled with evidence | All | TASK-029 | all | Not started | release-checklist.md |
| TASK-033 | Final release decision | Rumaisa (reviewed by Hamna) | TASK-032 | all | Not started | release-checklist.md |
| TASK-034 | Demo: normal flow + stale-approval failure case | All | TASK-021 | FR-012, FR-017 | Not started | demo |
| TASK-035 | Final submission: SRS + repo link + demo slides | Rumaisa | TASK-033 | n/a | Not started | submission |

## Notes

- Frontend split: Hamna = client setup + customer pages; Rumaisa = Business Owner pages; Yumna = Reviewer pages + all backend.
- All PRs are reviewed by Fatima (PR template checklist) before merge.
- Code was drafted with AI assistance; each owner reads, runs and verifies their part before pushing (PR "AI disclosure" section).
