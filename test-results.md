---
Status: Filled (automated + manual run, 18 Dec 2026)
Version: v0.2
Owner: Fatima (QA Engineer); this run done by Hamna (BA), see note below
Approver: Rumaisa (Client / Product Owner)
Date: 2026-12-18
---

# Test Results: Relocation Assessment App

> AI disclosure: the test cases and automated tests were drafted with AI assistance from the acceptance criteria in specs.md. Fatima reviews each test against its AC, runs them and fills in the results. **Results below must come from an actual run, not be typed in by hand.**

> Run note: Fatima could not run the tools on her laptop, so this run was done by Hamna on her laptop with AI (Claude) running the commands and the browser steps. Fatima reviews these results in the PR.

## 1. Test run details

| Item | Value |
|---|---|
| Date of run | 18 Dec 2026 |
| Tested by | Hamna (on behalf of QA), with AI (Claude); reviewed by Fatima |
| Code version (commit hash) | 4b15f45 (main after PR #9) |
| Environment | Windows 11 / Node version: v24.21.0 / database: in-memory SQLite (tests) |
| Command | `cd server`, then `npm install`, then `npm test` |
| Summary | 38 passed, 0 failed, 38 total (5 test files, 14.2 s) |

## 2. Automated tests (API level)

Each test name in `server/tests/` starts with its TC ID and acceptance criterion. After `npm test`, mark each row Pass or Fail. For a Fail, copy the error and open a GitHub Issue.

| TC | FR / NFR | AC | What is checked | Test file | Result | Notes / Issue |
|---|---|---|---|---|---|---|
| TC-001 | FR-001 | AC-001.1 | sign up with valid data creates a Customer account | `auth.test.js` | Pass | |
| TC-002 | FR-001 | AC-001.2 | sign up with an existing email is rejected | `auth.test.js` | Pass | |
| TC-003 | FR-001 | AC-001.3 | password with 5 characters is rejected | `auth.test.js` | Pass | |
| TC-004 | FR-002 | AC-002.1 | Reviewer logs in and gets the reviewer role | `auth.test.js` | Pass | |
| TC-005 | FR-002 | AC-002.2 | wrong password shows a generic error | `auth.test.js` | Pass | |
| TC-006 | FR-003 | AC-003.1 | old token does not work after logout | `auth.test.js` | Pass | |
| TC-007 | FR-004 | AC-004.1 | Customer cannot use Reviewer or Business Owner APIs | `auth.test.js` | Pass | |
| TC-008 | FR-005 | AC-005.1 | dashboard lists only the customer's own applications | `customer.test.js` | Pass | |
| TC-009 | FR-006 | AC-006.1 | submit with a required field empty is rejected with the field named | `customer.test.js` | Pass | |
| TC-010 | FR-006 | AC-006.2 | valid application is Submitted and appears on the dashboard | `customer.test.js` | Pass | |
| TC-011 | FR-006 | AC-006.3 | a customer can have two separate applications | `customer.test.js` | Pass | |
| TC-012 | FR-007 | AC-007.1 | a 2 MB PDF degree is uploaded and listed | `customer.test.js` | Pass | |
| TC-013 | FR-007 | AC-007.2 | a 6 MB file or an .exe is rejected with a clear message | `customer.test.js` | Pass | |
| TC-014 | FR-008 | AC-008.1 | a Submitted, unpaid application is not in the Reviewer queue | `customer.test.js` | Pass | |
| TC-015 | FR-008 | AC-008.2 | payment sets status Paid - Awaiting review and puts it in the queue | `customer.test.js` | Pass | |
| TC-016 | FR-009 | AC-009.1 | approved but not released: customer sees "Report under review" and no score | `customer.test.js` | Pass | |
| TC-017 | FR-009 | AC-009.2 | released report shows score, top 3 and reviewer comments | `customer.test.js` | Pass | |
| TC-018 | FR-010 | AC-010.1 | queue shows paid applications oldest first with correct counts | `reviewer.test.js` | Pass | |
| TC-019 | FR-011 | AC-011.1 | approval is blocked while a document is Invalid | `reviewer.test.js` | Pass | |
| TC-020 | FR-011 | AC-011.2 | approval with all documents Valid stores version and reviewer | `reviewer.test.js` | Pass | |
| TC-021 | FR-012 | AC-012.1 | approved version with no change is released and audited | `reviewer.test.js` | Pass | |
| TC-022 | FR-012 | AC-012.2 | HARD GATE: document replaced after approval -> release rejected | `reviewer.test.js` | Pass | |
| TC-023 | FR-012 | AC-012.3 | HARD GATE: Customer calling the release API gets 403 and it is audited | `reviewer.test.js` | Pass | |
| TC-024 | FR-012 | AC-012.4 | after re-assessment the new version is approved and released | `reviewer.test.js` | Pass | |
| TC-025 | FR-013 | AC-013.1 | weights totalling 90% are rejected | `owner.test.js` | Pass | |
| TC-026 | FR-013 | AC-013.2 | a valid save creates v2 and keeps v1 in history | `owner.test.js` | Pass | |
| TC-027 | FR-013 | AC-013.3 | Reviewer cannot save the configuration | `owner.test.js` | Pass | |
| TC-028 | FR-014 | AC-014.1 | profile P1 gives top 3 Germany 81.85, Ireland 81.85, United Kingdom 77.35 | `scoring.test.js` | Pass | |
| TC-029 | FR-014 | AC-014.2 | IELTS 5.0 excludes countries with a higher minimum, with reason | `scoring.test.js` | Pass | |
| TC-030 | FR-015 | AC-015.1 | dashboard counts: 2 released, 3 in process, 1 awaiting payment | `owner.test.js` | Pass | |
| TC-031 | FR-017 | AC-017.1 | new document after approval: approval invalid, version +1, Re-assessment required | `reviewer.test.js` | Pass | |
| TC-032 | FR-018 | AC-018.1 | audit entry shows reviewer, time, action and version for a release | `reviewer.test.js` | Pass | |
| TC-033 | FR-019 | AC-019.1 | a Paid application cannot be cancelled | `customer.test.js` | Pass | |
| TC-034 | FR-020 | AC-020.1 | saving a country without a research source is rejected | `owner.test.js` | Pass | |
| TC-035 | FR-020 | AC-020.2 | released report lists source S-02, its effective date and config version | `owner.test.js` | Pass | |
| TC-036 | FR-020 | AC-020.3 | expired Australia source: excluded from scoring and flagged on dashboard | `owner.test.js` | Pass | |
| TC-037 | FR-020 | AC-020.4 | Reviewer cannot save a research source | `owner.test.js` | Pass | |
| TC-038 | NFR-03 | NFR-03 | a customer cannot open, upload to or pay another customer's application | `customer.test.js` | Pass | |

**Hard gates:** TC-022, TC-023, TC-038. If any of these fails, the release decision is **Hold**.

## 3. Manual tests (user interface, run during the demo rehearsal)

Start the app (see README.md), then do these steps in the browser. Seed accounts: `reviewer@demo.test`, `owner@demo.test`, password = `SEED_PASSWORD` in `server/.env`.

| ID | Steps | Expected | Result | Notes |
|---|---|---|---|---|
| UI-01 | Sign up as a new customer | Customer dashboard opens with 0 applications | Pass | Dashboard showed 0 applications and "You have no applications yet" |
| UI-02 | New application with all fields, upload passport + degree PDF, Submit, Pay | Status changes Draft -> Submitted -> Paid - Awaiting review | Pass | Two applications: Draft -> Submitted -> Paid - Awaiting review |
| UI-03 | Submit an application with empty fields | Red errors next to each empty field; not submitted | Pass | Red error under every empty field and "Upload at least your passport and degree"; stayed Draft |
| UI-04 | Log in as reviewer, open the paid application, Start review | Score table and top 3 appear; research source column filled | Pass | Score table, top 3 and research source column shown |
| UI-05 | Mark one document Invalid with a reason, click Approve | Error "Approval blocked"; status stays In review | Pass | Degree Invalid (reason: scan not readable): "Approval blocked: 1 document(s) are not marked Valid"; stayed In review |
| UI-06 | Mark all Valid, Approve, Release | Status Released; customer sees report with top 3 and comments | Pass | Released; customer saw score 80.35, top 3 (Canada, Germany, Ireland), reviewer comment and sources |
| UI-07 | (Failure demo) Approve, then as customer upload a new degree, then as reviewer try Release | Status Re-assessment required; no Release button; customer sees no old report | Pass | Status Re-assessment required, version 2; no Release button; direct release call returned 409; "release rejected" in audit; customer saw "Report under review" |
| UI-08 | Re-assess, approve and release version 2 | Customer report shows version 2 | Pass | Version 2 approved and released; customer report shows "Report version 2" |
| UI-09 | As owner, set weights to total 90 and save | Error "Weights must total 100%" | Pass | Error "Weights must total 100%"; also: Canada source set to None gave "Research source is required (Canada)" |
| UI-10 | As owner, change Australia source "Effective until" to yesterday | Dashboard warns about the expired source; new assessments exclude Australia | Pass | Dashboard: "Expired research sources: S-03 Australia"; new assessment showed Australia excluded: "Research source expired" |
| UI-11 | As customer, open `/reviewer` or `/owner` in the address bar | Sent back to own dashboard; API returns 403 | Pass | /reviewer and /owner sent the customer back to /customer; API calls returned 403 |
| UI-12 | Log out, press browser Back | Login page; no data shown | Pass | Back after logout showed the login page, no data |

## 4. AI evaluation

Not run: the AI draft agent (FR-016) was not built in this release (tasks.md TASK-026, TASK-027, TASK-030 cancelled). EV-01..EV-10 are not applicable.

## 5. Defects found

| Issue # | TC / UI | Summary | Severity | Status |
|---|---|---|---|---|
| - | - | No defects found in this run | - | - |

## 6. Known limitations

- Payment is simulated (USD 50); no real gateway.
- Countries, thresholds and research sources are sample data (SRS Appendix A).
- No login rate limit.
- No AI draft.
