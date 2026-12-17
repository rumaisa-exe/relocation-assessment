# Relocation Assessment App

Web app where a customer submits a relocation profile and documents, pays (simulated), and receives a report with the **3 best relocation pathways** after an authorized Reviewer approves and releases it. A Business Owner configures the scoring rules and research sources.

| Document | Owner |
|---|---|
| [intent.md](intent.md) | Rumaisa (Client) |
| [specs.md](specs.md), [docs/SRS.pdf](docs/SRS.pdf), [docs/traceability.md](docs/traceability.md) | Hamna (BA) |
| [design.md](design.md) | Yumna (Developer) |
| [tasks.md](tasks.md) | Rumaisa (PM) |
| [test-results.md](test-results.md) | Fatima (QA) |
| [release-checklist.md](release-checklist.md) | Rumaisa, everyone contributes |

## Run it locally

Needs **Node.js 22.13 or newer** (`node --version`). Nothing else to install: the database is SQLite, built into Node. It is one file, `server/data/app.db`, created on the first start.

```bash
# 1. API (terminal 1)
cd server
npm install
copy .env.example .env      # Mac/Linux: cp .env.example .env
# open server/.env and set JWT_SECRET (any long random text) and SEED_PASSWORD
npm start                   # http://localhost:4000

# 2. Web app (terminal 2)
cd client
npm install
npm run dev                 # open http://localhost:5173
```

Demo accounts (created automatically on first start, local use only):

| Role | Email | Password |
|---|---|---|
| Reviewer | reviewer@demo.test | value of `SEED_PASSWORD` in server/.env |
| Business Owner | owner@demo.test | value of `SEED_PASSWORD` in server/.env |
| Customer | sign up on the website | |

Reset all data: stop the API and delete `server/data/` and `server/uploads/`. Demo accounts are created again on the next start.

## Tests

```bash
cd server
npm test
```

38 automated tests (TC-001..TC-038), mapped to acceptance criteria in `test-results.md` and `docs/traceability.md`.
Each test file uses its own in-memory database, so tests never touch `data/app.db`.

## Structure

```
server/src/        Express API: database (db.js), routes per role, scoring, workflow rules, audit
server/tests/      Automated API tests (Vitest + Supertest, in-memory SQLite)
client/src/pages/  React pages: customer/, reviewer/, owner/ (routes found automatically)
docs/              SRS and traceability
```

AI disclosure: code and documents were drafted with AI assistance; each owner reviewed, ran and verified their part (see each PR).
