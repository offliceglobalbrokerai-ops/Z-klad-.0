# GLOBAL BROKER AI – WORLD CORE X (Foundation 1.0)

**WORLD CORE X** is the Foundation 1.0 core platform for **GLOBAL BROKER AI** — a modular business intelligence, entity registry, knowledge graph, provenance tracking, opportunity management, human governance, and verifiable audit system designed to be extended by external applications (Bolt.new, Lovable, Emergent, Macaly, and custom services).

> **Honest Scope Notice:** This is **Foundation 1.0**. All pre-loaded entities, relationships, evidence records, and business opportunities are clearly labelled **synthetic demonstration data**. External data connectors, autonomous AI agents, and future ecosystem modules are cataloged transparently in the 90-module registry as `DESIGNED` or `IN_PROGRESS`.

---

## Architecture & Directory Structure

```text
/
├── server.ts                          # Express + Vite dev/prod entry point (Port 3000)
├── src/
│   ├── shared/
│   │   ├── types.ts                   # Shared TypeScript interfaces, enums, API envelopes
│   │   └── i18n.ts                    # Czech (default) & English dictionary
│   ├── database/
│   │   ├── schema.ts                  # Portable SQLite schema (9 tables)
│   │   ├── db.ts                      # SQLite connection lifecycle (node:sqlite)
│   │   ├── repository.ts              # Parameterized Data Access Layer (DAL)
│   │   └── seed.ts                    # 90-module blueprint & synthetic demo seed
│   ├── backend/
│   │   ├── apiRouter.ts               # Version-ready REST API endpoints (/api/*)
│   │   └── securityFoundation.ts      # Scrypt bootstrap claim, Bearer sessions, RBAC matrix
│   ├── api/
│   │   └── client.ts                  # Typed frontend REST API client
│   ├── components/                    # Reusable UI primitives (Sidebar, Modal, StatusText)
│   ├── modules/                       # 9 functional workspace modules
│   ├── App.tsx                        # Main workspace shell + bilingual switcher
│   └── index.css                      # Tailwind CSS v4 dark navy enterprise theme
├── docs/
│   ├── API_INTEGRATION.md             # Guide for connecting external apps to WORLD CORE X
│   └── DATABASE_SCHEMA.md             # Complete relational schema & DAL portability notes
└── tests/
    └── foundation.test.ts             # Automated API, approval, & audit-chain test suite
```

---

## Quick Start & Local Setup

### Prerequisites
- **Node.js 22+** (uses native `node:sqlite` and `node:test`, zero C++ build toolchain required)
- **npm** (or bun/pnpm)

### 1. Configure Environment Variables
Copy `.env.example` to `.env` (optional for local preview):
```bash
cp .env.example .env
```
Variables:
- `PORT=3000`
- `DATABASE_PATH="./data/world_core_x.db"`
- `ADMIN_PASSCODE=` (optional; if empty, claim your initial Admin password inside the **Security Foundation** screen)
- `APP_URL="http://localhost:3000"`

### 2. Install Dependencies
```bash
npm install
```

### 3. Run in Development Mode
```bash
npm run dev
```
The Express backend and Vite frontend run together on `http://localhost:3000`.

### 4. Build & Run in Production Mode
```bash
npm run build
npm start
```

### 5. Run Type Check & Automated Tests
```bash
npm run lint
npm test
```

---

## Implemented vs. Prepared Features (Foundation 1.0)

### Implemented & Working
- Executive Dashboard backed by live SQLite aggregates
- 90-Module Registry across all 20 ecosystem categories with honest lifecycle statuses
- Full Entity Registry CRUD (`COMPANY`, `PERSON`, `PRODUCT`, `TECHNOLOGY`, `RESEARCH_INSTITUTION`, `INVESTOR`, `ORGANIZATION`)
- Knowledge Graph Foundation with interactive SVG topology + filterable relationship table
- Evidence & Data Provenance registry separating `VERIFIED`, `UNVERIFIED`, and `SYNTHETIC`
- Business Opportunity Engine with mandatory human approval gating
- Human Approval Center recording reviewer, decision date, and notes
- Append-only Audit Log with SHA-256 hash chain + live integrity verification endpoint
- Czech default UI with English language toggle
- Security Foundation with zero hardcoded passwords, scrypt bootstrap claim, and HMAC-SHA256 Bearer sessions

### Prepared / Planned (Not Yet Active)
- Mandatory RBAC route enforcement for multi-tenant deployments (matrix defined in `SecurityFoundationModule`)
- External OIDC/SSO federation and scoped external module API keys
- Live external company/patent/tender discovery connectors
- Autonomous AI research synthesis agents (sandbox policy enforced; runtime deferred)
- External WORM audit log replication / cryptographic anchoring
