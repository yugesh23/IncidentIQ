# IncidentIQ

**Resolve faster. Remember everything.**

IncidentIQ is a memory-powered AI incident response frontend built for SRE, DevOps, and IT operations teams (developed for Hack With Hyderabad 4.0).

## Key Capabilities

- **Command Center (`/app/dashboard`)**: Actionable KPI cards, prioritized incident investigation queue, service health indicators, telemetry charts, and recent activity timeline.
- **Incident Management (`/app/incidents`)**: Filterable, sortable incident table + quick-view drawer, structured creation with safe text-file log upload (`.log`, `.txt`, `.json`), editing, and deletion confirmation.
- **AI Investigator (`/app/investigate/:id`)**: 4-stage workflow (`Collect Evidence`, `Recall Experience`, `Generate Recommendations`, `Verify Resolution`) separating observed facts, historical memories, and unverified ranked AI hypotheses with human approval controls.
- **Operational Memory (`/app/memory`)**: Hindsight-inspired `Retain`, `Recall`, and `Reflect` cycle storing human-verified incident outcomes, failed attempts, and recurring patterns.
- **Memory Impact Lab (`/demo`, `/app/simulator`, `/app/comparison`)**: Side-by-side comparison (`Without Memory` vs. `With Memory`), memory lifecycle timeline, 10 synthetic failure scenarios, and a 9-step guided judge demonstration.
- **Analytics (`/app/analytics`)**: Chronological trends, severity & service breakdowns, cohort comparisons, and CSV export.
- **Service Dependency Map (`/app/services`)**: Interactive directional topology highlighting Healthy, Degraded, and Unavailable services.
- **Secondary Operations**: Alerts, Playbooks (with step outcome recording), editable Postmortems (with Markdown export), Activity Log, honest Integration Health, and 6-section Settings.

## Frontend-Only Mode & Backend Readiness

- Runs offline with deterministic synthetic telemetry and `localStorage` persistence (`incidentiq_demo_v1`).
- Centralized API boundary in `src/services/api/`:
  - `mockClient.ts` — active deterministic local adapter.
  - `liveClient.ts` — typed `fetch` adapter with `AbortController` timeout and retry logic prepared for **FastAPI**, **PostgreSQL**, **Groq**, **Hindsight Cloud**, **Prometheus**, **WebSockets**, and **LangGraph**.
- Configure `VITE_API_BASE_URL` and `VITE_USE_LIVE_API=true` when wiring a live FastAPI backend. Never place API keys or secrets in `VITE_*` variables.

## Scripts

```bash
npm run dev       # Start local development server
npm run lint      # Run oxlint
npm run build     # Type-check (tsc -b) and build production bundle
npm test          # Run Vitest unit & UI tests
npm run test:e2e  # Run Playwright E2E suite
```
