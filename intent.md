---
Status: In review
Version: v0.2
Owner: Rumaisa (Client / Product Owner)
Reviewed by: Hamna (second-person review, 2026-12-13)
Approver: (pending, Rumaisa after changes)
Date: 2026-12-13
---

# Intent: Relocation Assessment App

## 1. Purpose

People who want to migrate often do not know which country best fits their profile (education, work experience, language score, budget, age). We want a web application where a customer pays for a structured relocation assessment, submits their profile and supporting documents, and receives a report recommending the **3 best relocation pathways**. A report reaches the customer only after an authorized Reviewer/Assessor has checked and approved it.

## 2. Problem Statement

Customers cannot easily compare countries against their own profile. Existing advice is inconsistent, opaque, and hard to trust. Our system performs the assessment in a structured, rule-based, and reviewable way, so every released report has a human approval behind it.

## 3. Users

| Role | Needs | Main pages |
|------|-------|-----------|
| Customer | Sign up and log in, submit profile and documents, pay, track multiple applications, view released reports | Dashboard, New Application, My Applications, Report View |
| Reviewer / Assessor | See assigned applications, validate documents, perform assessment and give score, approve and release the report | Dashboard, Application Queue, Assessment Page, (Optional) AI Draft |
| Business Owner | Configure scoring rules and weights, see total assessments done and in process | Dashboard, Score Configuration |

Roles are fixed (three roles only).

## 4. Desired Outcome

A customer can submit an application, pay (mock payment), and later receive an approved report listing the 3 best-scoring relocation pathways with a clear explanation. The Business Owner controls how scoring works, and the Reviewer remains the final authority before any report is released.

## 5. Success Measures

- A customer can complete and submit an application in **10 minutes or less**.
- Every released report has a recorded Reviewer approval (who, when, which version).
- No customer can view another customer's data (candidate isolation).
- Only the approved version of a report can be released; new or replaced documents invalidate prior approval.
- Each role sees its own dashboard with relevant counts and data.

## 6. Scope (In)

- Email and password signup/login with role-based access (Customer, Business Owner, Reviewer)
- Customer profile submission, document upload, multiple applications per customer
- Mock payment confirmation (assessment starts only after payment is confirmed)
- Information and document validation by the Reviewer
- Rule-based weighted scoring (for example Education 25%, Work experience 25%, Language 20%, Age 15%, Budget 15%), configurable by the Business Owner
- Top 3 pathway recommendation per application
- Country rules maintained from permitted research sources, with source and effective date shown in the report
- Reviewer assessment, score, approval and report release (server-side release guard)
- Role-specific dashboards
- **Optional:** AI agent that reads customer data and drafts an assessment report for the Reviewer, with evidence references; the Reviewer can edit or reject it

## 7. Exclusions (Out of Scope)

- Visa or application filing
- Real payment gateway (mock payment is enough)
- Any guarantee of real immigration outcomes or legal advice
- Real immigration law data: countries and rules are classroom examples (fictional data)
- Additional roles beyond the three fixed roles

## 8. Key Business Rules (to be confirmed in specs.md)

- Assessment happens only after payment is confirmed.
- A report is released only for the version that was approved; if a new document arrives after approval, the approval becomes invalid and reassessment is required.
- Scoring is rule-based; AI may only draft explanations. The final score and decision belong to the rules and the Reviewer.
- Permissions are enforced on the server, not only by hiding buttons.
- A customer can only access their own data.

## 9. Constraints

- Deadline: 15 Dec 2026.
- 5 roles, 4 members: Client/Product Owner, Project Manager, Business Analyst, Developer, QA. Rumaisa is both Client and Project Manager, so her artifacts get a second-person review.
- The AI agent is built only if the core modules are working by 13 Dec.
- API keys are stored in `.env`, never in code; logs must not contain full document contents.

## 10. Assumptions

- Mock payment is acceptable for the assessment.
- Country list and scoring factors are fictional examples for this project.
- Reviewers are created or assigned by the system, not self-registered.

## 11. Open Questions

1. How are Reviewers assigned to applications? **Answered:** there are no assignment rules; any authorized Reviewer takes paid applications from the queue, oldest first (SRS A-04, FR-010).
2. How are Reviewer and Business Owner accounts created? **Answered:** seed data, no self-registration (SRS A-03).
3. Which documents are mandatory per application? **Open.** FR-007 lists the document types (Passport, Degree, Experience letter, Language result, Other) but not which are mandatory. Client decision needed (for example Passport and Degree mandatory).
4. How many countries are in the initial dataset, and what are their per-factor requirements? **Answered:** 6 countries; thresholds and sources are in SRS Appendix A.
5. Should a customer be able to edit an application after payment, and what happens to the approval then? **Answered:** a new or replaced document after approval invalidates it and requires re-assessment (FR-017, BR-04).

## 12. Approval

| Version | Status | Approved by | Date |
|---------|--------|-------------|------|
| v0.1 | Superseded | n/a | 2026-12-13 |
| v0.2 | In review | Reviewed by Hamna, 13 Dec 2026. Final approval by Rumaisa: pending | |
