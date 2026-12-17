Status: In review | Version: v0.2 | Owner: Yumna (Developer) | Approver: Rumaisa (pending)

# design.md: Relocation Assessment App

> AI disclosure: v0.1 aur v0.2 AI ki madad se banaye gaye. Owner (Yumna) ne code ke saath parh kar verify karna hai. FR IDs `specs.md` v1.0 (approved) se liye gaye hain.

## Change log

| Version | Date | Change |
|---|---|---|
| v0.1 | 13 Dec 2026 | Architecture, schema, APIs, role matrix, release guard, ADR-001..003 |
| v0.2 | 17 Dec 2026 | FR numbers specs.md se match kiye; FR-003 logout, FR-018 audit, FR-019 cancel, FR-020 research sources add kiye; database SQLite final (ADR-004; MongoDB setup team ke liye mushkil tha); reviewer assignment hataya (SRS A-04); schema aur endpoints code ke mutabiq |

## 1. Architecture

```
React (Vite) client  -->  Express 5 API (Node.js 22.13+)  -->  SQLite (node:sqlite, file data/app.db)
   client/                    server/src                        |
                                  +--> File storage: server/uploads (local disk)
```

- **Client** (`client/`): React 19 + React Router. Pages `client/src/pages/<role>/` mein; har page `meta` export karta hai aur `App.jsx` routes khud bana leta hai.
- **API** (`server/src`): Express routes per role: `routes/auth.js`, `customer.js`, `reviewer.js`, `owner.js`.
- **Auth**: JWT + bcrypt (bcryptjs). Token mein role aur session id (jti). Har request par server session aur user DB se verify karta hai.
- **Scoring service** (`scoring.js`): rule-based weighted score, AI nahi. Pure function, unit tests ke saath.
- **AI draft service (FR-016, Could)**: is release mein **nahi banaya** (Q-02: core pehle).

## 2. DB Schema (SQLite tables, `server/src/db.js`)

| Table | Fields |
|---|---|
| users | id, name, email (unique), password_hash, role (customer / reviewer / owner), created_at |
| sessions | jti, user_id, created_at (logout par delete, FR-003) |
| applications | id, customer_id, status, full_name, dob, nationality, education, field_of_study, experience_years, ielts, budget, preferred_region, report_version, created_at, updated_at, submitted_at, paid_at |
| documents | id, application_id, doc_type, original_name, stored_name, mime, size, check_status (Unchecked / Valid / Invalid), reason, superseded, uploaded_at |
| payments | id, application_id, amount (USD 50, mock), created_at |
| assessments | id, application_id, version (unique per application), config_version, result_json (scores per country, top 3, sources), comments, approved_by, approved_at, valid, released_by, released_at |
| config_versions | version, weights_json, countries_json (thresholds + source_id), active, created_by, created_at |
| research_sources | id (S-01..), country, name, reference, checked_on, effective_until, updated_by, updated_at (FR-020) |
| audit | id, at, user_id, role, action, application_id, detail (FR-018) |

Application status flow (SRS section 4):
`Draft -> Submitted -> Paid - Awaiting review -> In review -> Approved -> Released`
- Draft / Submitted -> Cancelled (FR-019)
- Approved / Released -> **Re-assessment required** jab naya ya replaced document aaye (FR-017) -> In review (version + 1)

## 3. API Endpoints

**Auth** (FR-001..003)
- POST /api/auth/signup
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

**Customer** (FR-005..009, FR-019). Har query `customer_id = logged-in user` se filter (NFR-03).
- GET /api/applications (sirf apni + counts)
- POST /api/applications (Draft)
- GET /api/applications/:id (released report sirf Released par)
- PUT /api/applications/:id (sirf Draft)
- POST /api/applications/:id/documents (multipart: docType, file; PDF/JPG/PNG, 5 MB)
- POST /api/applications/:id/submit (passport + degree zaroori)
- POST /api/applications/:id/payment (mock, USD 50)
- POST /api/applications/:id/cancel (Draft / Submitted)
- GET /api/applications/:id/report (sirf Released)
- GET /api/applications/:id/documents/:docId/file (owner customer, ya reviewer paid application par)

**Reviewer** (FR-010..012, FR-014, FR-017)
- GET /api/reviewer/queue (paid, oldest first + counts)
- GET /api/reviewer/applications/:id (profile, documents, assessment, history)
- POST /api/reviewer/applications/:id/assessment (review start + score calculate)
- POST /api/reviewer/applications/:id/validate-documents
- POST /api/reviewer/applications/:id/approve
- POST /api/reviewer/applications/:id/release (release guard)
- GET /api/reviewer/research-sources (view only)

**Business Owner** (FR-013, FR-015, FR-018, FR-020)
- GET /api/owner/dashboard (counts + expired sources)
- GET /api/owner/score-config
- PUT /api/owner/score-config (nayi version banti hai)
- GET /api/owner/research-sources
- PUT /api/owner/research-sources/:id
- GET /api/owner/audit

## 4. Role / Permission Matrix

| Action | Customer | Reviewer | Business Owner |
|---|---|---|---|
| Signup | Yes | No (seed) | No (seed) |
| Login / logout | Yes | Yes | Yes |
| Create / edit / cancel own application | Yes (own only) | No | No |
| Upload documents, mock payment | Yes (own only) | No | No |
| View released report | Yes (own only) | Yes | No |
| View paid application data | No | Yes (all paid, SRS A-04) | No |
| Validate documents, assess, approve, release | No | Yes | No |
| Edit score configuration, research sources | No | View sources only | Yes |
| View dashboard counts, audit | No | Own queue counts | Yes |

Rule: har check server par hota hai (`requireAuth`, `requireRole`, ownership query). Doosre customer ki application par 404 aata hai, taa ke IDs bhi pata na chalein.

## 5. Release Guard Design (FR-012, FR-017)

Release request par server yeh sab check karta hai, warna reject (409) aur audit "release rejected":
1. User role = reviewer. Warna 403 aur audit "release rejected" (AC-012.3).
2. Application status = Approved (Approved sirf paid application se hi ban sakti hai, BR-01).
3. `assessments` mein **current** `report_version` ki row ho jis mein `valid = 1` aur `approved_at` ho.
4. Status aur assessment ek transaction (`tx`) mein update hote hain: ya dono, ya koi nahi.

Naya ya replaced document aane par (customer upload): current version ki approval `valid = 0`, `report_version + 1`, status "Re-assessment required". Is liye purani approval kabhi release nahi ho sakti (ADR-003). v0.1 ka evidence-hash idea is version-counter se replace hua: har document upload version barhata hai, to alag hash ki zaroorat nahi.

## 6. Scoring Logic (FR-014, SRS Appendix A)

Weights (Business Owner configurable, total 100%): Education 25, Work experience 25, Language 20, Age 15, Budget 15.

- Factor points: Education (PhD 100, Master 85, Bachelor 70, Diploma 50, High school 30); experience 10/saal (max 100); IELTS band / 9 x 100; age (18-29: 100, 30-34: 85, 35-39: 70, 40-44: 50, 45+: 30); budget >= 1.5 x minimum: 100, >= minimum: 70.
- `countryScore = sum(weight_i x points_i) / 100 + 5 (preferred region)`, max 100.
- Country exclude hoti hai agar koi minimum (education, IELTS, experience, budget) poora na ho, ya research source missing/expired ho (FR-020), reason ke saath.
- Top 3 = sab se zyada score; barabar score par naam A-Z.
- Har assessment mein `config_version` aur sources save hote hain. Test profile P1: Germany 81.85, Ireland 81.85, United Kingdom 77.35 (TC-028).

## 7. ADRs

**ADR-001: JWT + bcrypt auth**
Decision: JWT, passwords bcrypt se hash. Reason: simple, API ke liye theek. Trade-off: JWT revoke mushkil, is liye `sessions` table rakha (logout par session delete, FR-003).

**ADR-002: Server-side ownership aur role middleware**
Decision: har route par role aur ownership check server par. Reason: candidate isolation (NFR-03).

**ADR-003: Approval ko report version se bind karna**
Decision: approval `assessments(application_id, version)` par store; naya document version barhata hai. Reason: stale approval release na ho. Trade-off: re-assessment ka extra step.

**ADR-004: SQLite via Node built-in `node:sqlite`**
Decision: v0.1 mein MongoDB likha tha; v0.2 mein SQLite. Poora database ek file (`server/data/app.db`), pehli start par khud ban jati hai.
Reason: MongoDB ke liye Atlas account, connection string aur password setup chahiye tha, aur tests ke liye bara download; team ke liye mushkil tha. SQLite Node ke andar hai: kuch install nahi, koi account nahi, har laptop aur CI par same chalta hai. Tests har file ke liye alag in-memory database (`:memory:`) use karte hain.
Trade-off: zyada users ya kai servers ke liye nahi; real deployment mein PostgreSQL par shift karna hoga. Node 22.13+ zaroori. Test runner Vitest + Supertest.

## 8. Security aur Config

- Secrets `.env` mein, `.env.example` mein sirf key names (NFR-04). `.env` `.gitignore` mein.
- Logs mein sirf method, path aur error type; document content ya personal data nahi (NFR-06).
- File upload: PDF/JPG/PNG, max 5 MB, random file name.
- Seed accounts (reviewer@demo.test, owner@demo.test) sirf local demo ke liye; password `SEED_PASSWORD` se.
- Database file (`data/`) aur `uploads/` git mein nahi jati (`.gitignore`).
- Known limitation: login rate limit is release mein nahi.

## 9. Traceability (FR -> Design)

| FR | Design |
|---|---|
| FR-001 Sign up, FR-002 Log in, FR-003 Log out | Auth endpoints, sessions table, ADR-001 |
| FR-004 Role-based access | Section 4, `auth.js`, ADR-002 |
| FR-005 Customer dashboard | GET /api/applications |
| FR-006 Create application | POST/PUT /api/applications, /submit, applications table |
| FR-007 Upload documents | /documents, documents table |
| FR-008 Mock payment | /payment, payments table |
| FR-009 View application and report | GET /api/applications/:id, /report |
| FR-010 Reviewer queue | GET /api/reviewer/queue |
| FR-011 Assess application | /assessment, /validate-documents, /approve |
| FR-012 Release report | Section 5, ADR-003 |
| FR-013 Score configuration | /api/owner/score-config, config_versions |
| FR-014 Score and top 3 | Section 6, `scoring.js` |
| FR-015 Owner dashboard | GET /api/owner/dashboard |
| FR-016 AI draft | Not built in this release |
| FR-017 Invalidate stale approval | Section 5, `workflow.js invalidateIfApproved` |
| FR-018 Audit record | audit table, `audit.js`, GET /api/owner/audit |
| FR-019 Cancel application | POST /api/applications/:id/cancel |
| FR-020 Research sources | research_sources table, /api/owner/research-sources, Section 6 |
