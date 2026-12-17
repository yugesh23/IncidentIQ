# IncidentIQ

**Resolve faster. Remember everything.**

IncidentIQ is a memory-powered AI incident response platform built for SRE, DevOps, and IT operations teams (developed for Hack With Hyderabad 4.0).

---

## Problem Statement

Engineering and SRE teams repeatedly lose critical minutes during production incidents re-investigating failure modes they already diagnosed months earlier. Traditional observability dashboards show current symptoms (5xx spikes, latency, resource saturation), while postmortems and prior failed remediation attempts stay buried in chat threads or stale wiki documents.

IncidentIQ pairs evidence-first AI investigation with **persistent operational memory** and mandatory human verification, turning every confirmed resolution—including failed attempts to avoid—into actionable institutional memory for future incidents.

---

## Key Features

- **Command Center (`/app/dashboard`)**: Actionable KPI cards, prioritized active incident queue, service health status, telemetry trend charts, and recent audit activity.
- **Incident Management (`/app/incidents`)**: Filterable, sortable incident table and quick-view drawer, structured creation with safe log file attachment (`.log`, `.txt`, `.json`), editing, and Admin-only deletion confirmation.
- **AI Investigator (`/app/investigate/:id`)**: 4-stage workflow (`Collect Evidence`, `Recall Experience`, `Generate Recommendations`, `Verify Resolution`) separating observed facts, historical memories, and unverified ranked Groq AI hypotheses with mandatory human sign-off.
- **Operational Memory (`/app/memory`)**: Hindsight Cloud **Retain**, **Recall**, and **Reflect** workspace with searchable memory history, source incident cross-links, failed-attempt warnings, and on-demand Markdown intelligence synthesis.
- **Memory Comparison (`/app/comparison`) & Demo Lab (`/demo`, `/app/simulator`)**: Runs two separate fresh incidents from identical synthetic telemetry—stateless (`memoryEnabled=false`) versus Hindsight-assisted (`memoryEnabled=true`)—preserving both outputs independently with observed API durations, recalled memories, and AI hypotheses vs. verified root cause separation.
- **Operations & Governance**: Service Dependency Map (`/app/services`), Alerts (`/app/alerts`), Playbooks (`/app/playbooks`), editable Postmortems with Markdown export (`/app/reports`), chronological Analytics with CSV export (`/app/analytics`), Activity Log (`/app/activity`), honest Integration Health (`/app/integrations`), and Settings (`/app/settings`).
- **Role-Based Access Control (RBAC)**: Argon2id password hashing + JWT bearer authentication supporting **Admin**, **Responder**, and **Viewer** roles enforced on both FastAPI endpoints and React UI controls.

---

## Technology Stack

- **Frontend**: React 19, TypeScript (strict), Vite, Tailwind CSS v4, shadcn/ui (Radix UI), React Router, TanStack Query, Recharts, React Hook Form, Zod, Sonner, Lucide React, Vitest, Playwright.
- **Backend**: FastAPI, SQLAlchemy 2, Alembic, PostgreSQL (`psycopg`), Pydantic v2, Argon2 (`argon2-cffi`), PyJWT, `groq`, `hindsight-client`, Uvicorn, Pytest.

---

## System Architecture

```mermaid
flowchart LR
    User["Engineer / SRE Browser"] --> ReactApp["React + TypeScript + TanStack Query"]
    ReactApp -->|"HTTPS + JWT Bearer"| FastAPI["FastAPI API + RBAC"]
    FastAPI -->|"Argon2id + SQLAlchemy"| Postgres[("PostgreSQL (users, incidents, workspace_state)")]
    FastAPI -->|"Structured Telemetry + Memories"| Groq["Groq Inference API"]
    FastAPI -->|"Retain / Recall / Reflect"| Hindsight["Hindsight Cloud Memory Bank"]
```

---

## Hindsight Memory Workflow (Retain · Recall · Reflect)

1. **Retain (`POST /api/v1/incidents/{id}/resolve` & `/retain`)**: Only after an engineer confirms the root cause, recovery notes, and successful actions does IncidentIQ persist a structured verified record (including failed attempts) into Hindsight Cloud via `retain_verified_incident`. Unverified AI hypotheses are never retained.
2. **Recall (`POST /api/v1/incidents/{id}/investigate` with `memoryEnabled=true`)**: Queries Hindsight Cloud for verified historical experiences (excluding the current incident ID), filters on verified metadata, and supplies them alongside current logs/metrics to Groq while tracking `relatedMemoryIds`, `usedMemoryIds`, and `memoryInfluence`.
3. **Reflect (`POST /api/v1/memories/reflect`)**: Synthesizes recurring incident patterns, effective fixes, failed attempts to avoid, and preventive recommendations across verified historical memory as Markdown rendered safely in the Operational Memory **Lessons Learned** tab.

---

## Local Setup Instructions

### 1. Frontend Setup

```bash
npm install
cp .env.example .env.local
```

Run the Vite development server:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`. Set `VITE_USE_LIVE_API=false` in `.env.local` for offline synthetic demo mode, or `VITE_USE_LIVE_API=true` to connect to FastAPI.

### 2. Backend Setup (FastAPI + PostgreSQL)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL `DATABASE_URL`, a strong random `JWT_SECRET_KEY` (minimum 16 characters; 32+ recommended), and optional `GROQ_API_KEY` / `HINDSIGHT_*` values.

### 3. Database Configuration & Migrations

Ensure PostgreSQL is running and the target database exists (for example `incidentiq` on port `5433` or `5432`), then run Alembic migrations:

```bash
cd backend
alembic upgrade head
```

Verify current migration head (`bb2db9ea3520`):

```bash
alembic current
```

### 4. Initialize an Administrator Account

Public registration (`/register` -> `POST /api/v1/auth/register`) assigns read-only **Viewer** access only. Create the initial **Admin** account securely via CLI (reads password interactively via `getpass`, or from a named environment variable—no hardcoded credentials exist in source code):

```bash
cd backend
python init_admin.py --email admin@example.com --name "Platform Admin"
```

Start the FastAPI server:

```bash
cd backend
uvicorn main:app --reload --port 8000
```

---

## Environment Variables

### Frontend (`.env.example`)

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | FastAPI base URL | `http://localhost:8000/api/v1` |
| `VITE_WS_BASE_URL` | WebSocket base URL placeholder | `ws://localhost:8000/ws` |
| `VITE_USE_LIVE_API` | `"true"` for live FastAPI backend, `"false"` for local mock adapter | `false` |

> Never store API keys, database passwords, or JWT signing secrets in `VITE_*` variables.

### Backend (`backend/.env.example`)

| Variable | Description | Required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL SQLAlchemy connection URL (`postgresql+psycopg://...`) | Yes |
| `JWT_SECRET_KEY` | Random HS256 JWT signing secret (min 16 chars) | Yes |
| `JWT_ALGORITHM` | JWT signing algorithm (`HS256`) | Optional (default `HS256`) |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime in minutes | Optional (default `60`) |
| `GROQ_API_KEY` | Groq API key for live AI investigation | For live AI runs |
| `GROQ_MODEL` | Groq model identifier (e.g. `openai/gpt-oss-120b`) | Optional |
| `HINDSIGHT_API_KEY` | Hindsight Cloud API key | For live memory sync |
| `HINDSIGHT_BASE_URL` | Hindsight API endpoint | For live memory sync |
| `HINDSIGHT_BANK_ID` | Target Hindsight memory bank ID | For live memory sync |

---

## Demo Workflow

1. **Authenticate**: Sign in via `/login` as an **Admin** or **Responder** (or register a **Viewer** at `/register` and promote via **Settings → User Access & Roles** as Admin).
2. **Baseline vs. Memory Comparison (`/app/comparison`)**: Select a failure scenario (such as *Database connection pool exhaustion*) and click **Run Comparison**. IncidentIQ creates two separate fresh incidents (`INC-...`), runs Groq with `memoryEnabled=false` on the baseline incident, then runs Groq + Hindsight recall (`memoryEnabled=true`) on the second fresh incident and displays recalled memories, AI hypotheses, safety-checked recommendations, and observed execution durations side by side.
3. **Human Verification & Retain (`/app/investigate/:id`)**: Record an ineffective attempt, approve a candidate hypothesis, confirm recovery, and retain the verified outcome to Hindsight Cloud.
4. **Reflect (`/app/memory` → Lessons Learned)**: Run **Generate Reflection** to synthesize patterns and failed attempts across retained operational history.

---

## Verification Scripts

```bash
# Frontend checks
npm run typecheck
npm run lint
npm test
npm run build

# Backend checks (inside backend/)
pytest -v tests/
```

---

## Known Limitations

- Telemetry charts, alert signals, and simulator failures use synthetic infrastructure payloads rather than live Prometheus/Kubernetes exporters.
- Automated remediation execution is intentionally omitted; IncidentIQ requires manual engineer verification and approval before resolving incidents or retaining memories.
- Playwright E2E specs (`tests/e2e/incidentiq.spec.ts`) target the offline demo mode (`VITE_USE_LIVE_API=false`) without login credentials; when `VITE_USE_LIVE_API=true` is active, routes under `/app/*` and `/demo` require a verified JWT session.
- Production Vite bundle builds cleanly (`dist/`) with a single-chunk size notice (>500 kB) because route-level code splitting is not yet enabled.
