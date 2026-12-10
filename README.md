# Sparktech Engineering

Full-stack site, inventory, finance, and workforce management application for **Sparktech Engineering**, built with a React + TypeScript PWA frontend, an Express + Apollo GraphQL API, and Cloudflare D1 (SQLite) persistence.

**Live App:** [https://sparktechengineering.vercel.app/](https://sparktechengineering.vercel.app/)

---

## Repository Structure

```text
sparktech-engineering/
├── app-api/                 # Express 5 + Apollo Server 5 GraphQL API & XLSX/CSV exports
├── app-ui/                  # React 19 + TypeScript + Vite PWA frontend (Vercel-ready)
└── db-scripts/              # MySQL DDL/seed/truncate scripts
    └── d1/                  # Cloudflare D1 (SQLite) scripts + convert.py generator
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`app-ui`)** | React 19, TypeScript, Vite, React Router, Apollo Client, Tailwind CSS v4, shadcn / Base UI, TanStack Table, Recharts, Lucide Icons, Redux |
| **Backend (`app-api`)** | Node.js, Express 5, Apollo Server 5, GraphQL 16, TypeScript (`tsx`), JWT (`jsonwebtoken`), `bcryptjs`, ExcelJS |
| **Database (`db-scripts`)** | Cloudflare D1 via REST API (`db-scripts/d1`), generated from MySQL source scripts (`db-scripts/*.sql`) |
| **Hosting / PWA** | Vercel SPA routing (`app-ui/vercel.json`), Web App Manifest (`app-ui/public/manifest.webmanifest`) |

---

## Features & Modules

| Section | Routes / Capabilities |
| --- | --- |
| **Dashboard** | `/` — Executive summary and operational overview |
| **Operations** | `/operations/inward` (Material Inward), `/operations/outward` (Outward Challans), `/operations/inventory` (Inventory) |
| **Sales & Purchase** | `/sales/sales` (Sales billing), `/sales/purchases` (Purchase billing) with GST & financial year support |
| **Finance** | `/finance/payments` (Labour Payments), `/finance/expenses` (Site Expenses), `/finance/accounting`, `/finance/tally` |
| **Masters** | `/masters/parties`, `/masters/items`, `/masters/sites`, `/masters/gst` |
| **Workforce** | `/workforce/attendance`, `/workforce/employees`, `/workforce/leave` |
| **Administration** | `/administration/users`, `/administration/roles`, `/administration/audit-logs`, `/administration/settings` |
| **Account** | `/login` (JWT auth, 7-day token), `/profile` (User profile & theme/accent preferences) |
| **Exports** | Authenticated `.xlsx` and `.csv` downloads via `/export/*` (`?format=xlsx\|csv`, plus `?layout=flat\|by-fy` on sales/purchases) |

---

## Getting Started

### Prerequisites

- **Node.js** (v20+ recommended) and **npm**
- **Python 3** (only if regenerating D1 SQL scripts via `db-scripts/d1/convert.py`)
- A **Cloudflare D1** database and API token

### 1. Database Setup (Cloudflare D1)

Initialize your D1 database using the SQLite-compatible scripts in [`db-scripts/d1/`](db-scripts/d1/):

- Schema: [`db-scripts/d1/schema.sql`](db-scripts/d1/schema.sql)
- Seed data: [`db-scripts/d1/seed.sql`](db-scripts/d1/seed.sql)
- Reset/truncate: [`db-scripts/d1/truncate.sql`](db-scripts/d1/truncate.sql)

If you modify the MySQL source scripts (`db-scripts/schema.sql`, `seed.sql`, or `truncate.sql`), regenerate the D1 scripts with:

```bash
cd db-scripts/d1
python3 convert.py
```

### 2. API Setup (`app-api`)

```bash
cd app-api
cp .env.example .env
npm install
npm run dev
```

Configure `app-api/.env` with your environment variables:

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | HTTP server port | `8877` |
| `CF_ACCOUNT_ID` | Cloudflare account ID | — |
| `CF_D1_DATABASE_ID` | Cloudflare D1 database ID | — |
| `CF_D1_API_TOKEN` | Cloudflare API token with D1 access | — |
| `JWT_SECRET` | Secret key for signing 7-day JWTs | `sparktech-jwt-secret-dev` |
| `CORS_ORIGIN` | Comma-separated allowed UI origins (`localhost` & private LAN IPs are always allowed) | — |

Available `app-api` scripts:

- `npm run dev` — Run API in watch mode (`tsx watch src/index.ts`)
- `npm run build` — Compile TypeScript to `dist/` (`tsc`)
- `npm start` — Run compiled production server (`node dist/index.js`)

### 3. Frontend Setup (`app-ui`)

```bash
cd app-ui
npm install
npm run dev
```

The Vite dev server binds with `--host` so it is reachable from devices on your local network. By default, the UI derives the API base URL from `window.location.hostname` on port `8877` (`http://<host>:8877`). Set `VITE_API_URL` in `app-ui` when deploying or targeting a different API host.

Available `app-ui` scripts:

- `npm run dev` — Start Vite dev server (`vite --host`)
- `npm run build` — Type-check and build production bundle (`tsc -b && vite build`)
- `npm run lint` — Run ESLint (`eslint .`)
- `npm run preview` — Preview production build (`vite preview`)

---

## API Endpoints

| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /ping` | Public | Plain-text liveness probe (`ok`) |
| `GET /health` | Public | Server readiness, uptime, and env configuration flags |
| `GET /health/db` | Public | Cloudflare D1 reachability check (`SELECT 1 AS ok`) and latency |
| `POST /graphql` | Bearer JWT (except login) | Apollo GraphQL API for all application queries and mutations |
| `GET /export/:resource` | Bearer JWT | XLSX/CSV exports (`sales`, `purchases`, `labour`, `material-inward`, `site-expenses`, `outward-challans`, `parties`, `items`, `sites`, `gst-rates`, `employees`, `attendance`, `leave-requests`) |
