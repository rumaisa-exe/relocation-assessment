Status: In review | Version: v0.1 | Owner: Yumna | Approver: Rumaisa (pending)

# design.md: Relocation Assessment App

> AI disclosure: Draft AI ki madad se banaya gaya. Owner (Yumna) ne parh kar verify karna hai aur FR IDs specs.md se match karne hain.

## 1. Architecture

```
React (Vite) client  -->  Express API (Node.js)  -->  Database (MongoDB Atlas / PostgreSQL)
                               |
                               +--> File storage (Multer local / Cloudinary)
                               +--> Mock payment service (internal)
                               +--> (Optional) AI draft service (LLM API, key in .env)
```

Components:
- **client/**: pages by role (Customer, Reviewer, Business Owner), route guards (UX only).
- **server/**: routes, controllers, middleware (auth, role check, ownership check, release guard), scoring service.
- **Auth**: JWT + bcrypt. Role token mein hota hai, lekin har request par server DB se verify karta hai.
- **Scoring service**: rule-based weighted score, AI nahi.
- **AI draft service (optional)**: sirf draft explanation, final score reviewer/rules ka.

## 2. DB Schema

| Table | Fields |
|---|---|
| Users | id, name, email (unique), passwordHash, role (customer / reviewer / owner), createdAt |
| Applications | id, customerId, profile (education, experience, languageScore, age, budget), status, version, createdAt |
| Documents | id, applicationId, fileUrl, type, hash, uploadedAt, isCurrent |
| Payments | id, applicationId, amount, status (mock: pending / confirmed), confirmedAt |
| ScoreConfig | id, ownerId, weights (education, experience, language, age, budget), countryRules, version, active |
| Assessments | id, applicationId, reviewerId, scoreConfigVersion, scoresPerCountry, top3, notes, status (draft / approved), approvedVersion, evidenceHash |
| Reports | id, applicationId, assessmentId, version, status (draft / approved / released / invalid), releasedBy, releasedAt |

Application status flow:
`Submitted -> Paid -> In Review -> Assessed -> Approved -> Released`
Naya document aane par: `Approved -> Reassessment required`.

## 3. API Endpoints

**Auth**
- POST /api/auth/signup
- POST /api/auth/login

**Customer**
- POST /api/applications (new application)
- GET /api/applications (sirf apni)
- GET /api/applications/:id (ownership check)
- POST /api/applications/:id/documents
- POST /api/applications/:id/payment (mock)
- GET /api/applications/:id/report (sirf released)

**Reviewer**
- GET /api/reviewer/queue
- GET /api/reviewer/applications/:id
- POST /api/reviewer/applications/:id/validate-documents
- POST /api/reviewer/applications/:id/assessment (score calculate)
- POST /api/reviewer/applications/:id/approve
- POST /api/reviewer/applications/:id/release (release guard)
- POST /api/reviewer/applications/:id/ai-draft (optional)

**Business Owner**
- GET /api/owner/score-config
- PUT /api/owner/score-config
- GET /api/owner/dashboard (done / in process counts)

## 4. Role / Permission Matrix

| Action | Customer | Reviewer | Business Owner |
|---|---|---|---|
| Signup / Login | Yes | Yes | Yes |
| Create / view own applications | Yes (own only) | No | No |
| Upload documents, mock payment | Yes (own only) | No | No |
| View released report | Yes (own only) | Yes | No |
| View assigned application data | No | Yes (assigned) | No |
| Validate documents, assess, score | No | Yes | No |
| Approve and release report | No | Yes | No |
| Edit score configuration | No | No | Yes |
| View dashboard counts | No | No | Yes |

Rule: har check server par hota hai (middleware), sirf button chhupana kaafi nahi.

## 5. Release Guard Design

Release request par server ye sab check karta hai, warna reject:
1. User role = reviewer aur application assigned hai.
2. Payment status = confirmed (BR-01).
3. Assessment status = approved.
4. `assessment.approvedVersion` == current report version.
5. `assessment.evidenceHash` == current documents ka hash (koi naya/replaced document nahi).

Agar 4 ya 5 fail ho: release reject, status "Reassessment required", purani approval invalid.

## 6. Scoring Logic

Weights (Business Owner configurable, total 100%): Education 25, Work experience 25, Language 20, Age 15, Budget 15.

`countryScore = sum(weight_i * factorScore_i(profile, countryRule))`

Sab se zyada score wali top 3 countries recommend hoti hain. Har assessment mein `scoreConfigVersion` save hota hai.

## 7. ADRs

**ADR-001: JWT + bcrypt auth**
Decision: stateless JWT, passwords bcrypt se hash. Reason: simple, student-friendly, API ke liye theek. Trade-off: token revoke mushkil, isliye expiry chhoti rakhi.

**ADR-002: Server-side ownership aur role middleware**
Decision: har route par role aur ownership check server par. Reason: candidate isolation (Customer A, Customer B ka data na dekhe).

**ADR-003: Approval ko report + evidence version se bind karna**
Decision: approval ke saath version aur evidence hash store. Reason: naya document aane par stale approval release na ho. Trade-off: reassessment ka extra step.

## 8. Security aur Config

- Secrets `.env` mein, `.env.example` mein sirf key names.
- Logs mein poora document content nahi.
- File upload: type aur size limit.
- Rate limit login par.

## 9. Traceability (FR -> Design)

| FR | Design section |
|---|---|
| FR-001 Signup, FR-002 Login | Auth endpoints, ADR-001 |
| FR-005 Submit Application | Customer endpoints, Applications table |
| FR-012 Release Report | Section 5, ADR-003 |

Baqi FR IDs specs.md final hone ke baad add honge.
