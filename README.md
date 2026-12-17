# IncidentIQ

**Resolve faster. Remember everything.**

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-AI_Inference-F55036?style=for-the-badge)
![Hindsight](https://img.shields.io/badge/Hindsight-Persistent_Memory-7C3AED?style=for-the-badge)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Argon2](https://img.shields.io/badge/Argon2id-Security-2563EB?style=for-the-badge)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?style=for-the-badge&logo=pytest&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)

![Hackathon](https://img.shields.io/badge/Hack_With_Hyderabad-4.0-orange?style=flat-square)
![Domain](https://img.shields.io/badge/Domain-AIOps_%7C_SRE-blue?style=flat-square)
![Architecture](https://img.shields.io/badge/Architecture-Full_Stack-purple?style=flat-square)
![Memory](https://img.shields.io/badge/Memory-Retain_%7C_Recall_%7C_Reflect-success?style=flat-square)

IncidentIQ is a memory-powered AI incident response platform built for SRE, DevOps, and IT operations teams (developed for Hack With Hyderabad 4.0).

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [UML Diagrams](#uml-diagrams)
- [Hindsight Memory Workflow](#hindsight-memory-workflow-retain--recall--reflect)
- [Local Setup Instructions](#local-setup-instructions)
- [Environment Variables](#environment-variables)
- [Demo Workflow](#demo-workflow)
- [Verification Scripts](#verification-scripts)
- [Known Limitations](#known-limitations)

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

### Technology Responsibilities

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation | React, TypeScript | Interactive application interface |
| Styling | Tailwind CSS, shadcn/ui | Responsive UI components |
| State Management | TanStack Query | API state and caching |
| Visualization | Recharts | Operational analytics |
| Backend | Python, FastAPI | REST APIs and business logic |
| Database | PostgreSQL | Persistent application storage |
| ORM | SQLAlchemy | Database operations |
| Migrations | Alembic | Database schema management |
| AI Inference | Groq | Incident investigation and recommendations |
| Persistent Memory | Hindsight Cloud | Retain, Recall and Reflect |
| Authentication | JWT | Authenticated API access |
| Password Security | Argon2id | Secure password hashing |
| Testing | Pytest, Vitest, Playwright | Application verification |
| Infrastructure | Docker | Containerized database environment |
| Version Control | Git, GitHub | Source code management |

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

The frontend communicates with FastAPI through REST APIs. FastAPI coordinates persistent application storage, AI inference, authentication, authorization, and operational memory.

---

## UML Diagrams

The following diagrams represent the logical architecture and documented workflows of IncidentIQ. They are conceptual design representations rather than exact physical database schemas.

### 1. Use Case Diagram

```mermaid
flowchart LR
    Admin["Admin"]
    Responder["Responder"]
    Viewer["Viewer"]

    subgraph System["IncidentIQ Platform"]
        UC1(["Authenticate"])
        UC2(["View Dashboard"])
        UC3(["Manage Incidents"])
        UC4(["Investigate Incidents"])
        UC5(["Verify Resolution"])
        UC6(["Retain Verified Memory"])
        UC7(["Recall Historical Memory"])
        UC8(["Generate Reflection"])
        UC9(["View Postmortems"])
        UC10(["Run Simulator"])
        UC11(["Compare AI Investigations"])
        UC12(["Manage User Roles"])
        UC13(["Delete Incidents"])
        UC14(["View Analytics"])
        UC15(["Manage Settings"])
    end

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC12
    Admin --> UC13
    Admin --> UC15

    Responder --> UC1
    Responder --> UC2
    Responder --> UC3
    Responder --> UC4
    Responder --> UC5
    Responder --> UC10
    Responder --> UC11

    Viewer --> UC1
    Viewer --> UC2
    Viewer --> UC9
    Viewer --> UC14

    UC4 -.->|"Includes"| UC7
    UC5 -.->|"Optional retention"| UC6
    UC6 -.->|"Supports future analysis"| UC8
```

The platform separates administrative operations, incident response activities, and read-only access through role-based authorization.

---

### 2. AI Investigation Sequence Diagram

```mermaid
sequenceDiagram
    autonumber

    actor Engineer
    participant UI as React Frontend
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Memory as Hindsight Cloud
    participant AI as Groq AI

    Engineer->>UI: Create incident
    UI->>API: POST /api/v1/incidents
    API->>DB: Persist incident
    DB-->>API: Incident saved
    API-->>UI: Incident ID

    Engineer->>UI: Start investigation
    UI->>API: POST /incidents/id/investigate
    API->>DB: Retrieve incident evidence
    DB-->>API: Logs, metrics and description

    alt Memory enabled
        API->>Memory: Recall verified historical experiences
        Memory-->>API: Relevant historical memories
    else Memory disabled
        Note over API: Use current incident evidence only
    end

    API->>AI: Submit evidence and available memories
    AI-->>API: Hypotheses and diagnostic recommendations

    API->>DB: Save investigation results
    API-->>UI: Structured investigation response
    UI-->>Engineer: Display hypotheses and recommendations

    Engineer->>UI: Verify root cause and recovery
    UI->>API: Submit confirmed resolution
    API->>DB: Persist verified resolution

    opt Retain verified experience
        API->>Memory: Retain confirmed operational experience
        Memory-->>API: Retention result
        API->>DB: Update memory retention status
    end

    API-->>UI: Resolution and postmortem
    UI-->>Engineer: Display resolved incident
```

The investigation workflow separates AI-generated hypotheses from human-confirmed outcomes.

---

### 3. Incident Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Detected

    Detected --> Investigating: Start investigation
    Investigating --> Identified: Confirm root cause
    Identified --> Mitigating: Apply recovery action
    Mitigating --> Monitoring: Observe service recovery
    Monitoring --> Resolved: Human verifies recovery

    Monitoring --> Investigating: Recovery unsuccessful
    Mitigating --> Investigating: Remediation unsuccessful
    Identified --> Investigating: Hypothesis rejected

    Resolved --> [*]

    note right of Investigating
        Collect evidence
        Recall historical memories
        Generate AI hypotheses
    end note

    note right of Resolved
        Confirmed root cause
        Verified recovery outcome
        Optional memory retention
        Optional postmortem generation
    end note
```

This diagram illustrates the intended operational lifecycle from incident detection to verified resolution.

---

### 4. Logical Class Diagram

```mermaid
classDiagram
    direction TB

    class User {
        +String id
        +String name
        +String email
        +String role
    }

    class Incident {
        +String id
        +String title
        +String summary
        +String severity
        +String status
        +String serviceName
        +String assignedResponder
        +String businessImpact
        +String confirmedRootCause
        +String resolutionNotes
    }

    class Investigation {
        +Boolean memoryEnabled
        +Boolean memoryAssisted
        +Integer durationMs
        +String memoryInfluence
    }

    class Hypothesis {
        +String description
        +String status
    }

    class MemoryRecord {
        +String memoryId
        +String sourceIncidentId
        +String confirmedRootCause
        +String verifiedOutcome
    }

    class Postmortem {
        +String id
        +String incidentId
        +String summary
        +String rootCause
        +String customerImpact
    }

    class Service {
        +String id
        +String name
        +String health
        +String ownerTeam
    }

    class Playbook {
        +String id
        +String name
        +String serviceCategory
        +String severityScope
    }

    class Alert {
        +String id
        +String status
    }

    class HindsightService {
        +retain_verified_incident()
        +recall_memories()
        +reflect_on_incidents()
    }

    class GroqService {
        +analyze_incident()
    }

    User "1" --> "0..*" Incident : responds to
    Service "1" --> "0..*" Incident : affected by
    Incident "1" --> "0..1" Investigation : latest result
    Investigation "1" --> "0..*" Hypothesis : generates
    Investigation "0..*" --> "0..*" MemoryRecord : recalls
    Incident "1" --> "0..1" MemoryRecord : retains
    Incident "1" --> "0..1" Postmortem : produces
    Incident "1" --> "0..*" Alert : associated alerts
    Service "1" --> "0..*" Playbook : guided by

    Investigation ..> GroqService : uses
    Investigation ..> HindsightService : uses
    HindsightService ..> MemoryRecord : manages
```

This conceptual class diagram describes domain entities and their relationships. Some entities are represented within persisted JSON payloads rather than separate database tables.

---

### 5. Hindsight Memory Activity Diagram

```mermaid
flowchart TD
    Start(["New Incident"]) --> Evidence["Collect Logs and Metrics"]

    Evidence --> MemoryCheck{"Memory Enabled?"}

    MemoryCheck -->|Yes| Recall["Hindsight Recall"]
    MemoryCheck -->|No| Current["Use Current Evidence"]

    Recall --> Context["Combine Current Evidence and Historical Memory"]
    Current --> AI["Groq AI Investigation"]
    Context --> AI

    AI --> Hypotheses["Generate Ranked Hypotheses"]
    Hypotheses --> Diagnostics["Recommend Diagnostic Checks"]
    Diagnostics --> Human["Human Engineer Reviews Evidence"]

    Human --> Verified{"Root Cause and Recovery Verified?"}

    Verified -->|No| Additional["Record Failed Attempts and Collect Evidence"]
    Additional --> Evidence

    Verified -->|Yes| Resolve["Resolve Incident"]
    Resolve --> Retention{"Retain to Memory?"}

    Retention -->|Yes| Retain["Hindsight Retain"]
    Retention -->|No| Complete["Complete Resolution"]

    Retain --> Bank[("Persistent Memory Bank")]
    Retain --> Complete

    Complete --> Report["Generate Postmortem if Requested"]
    Report --> End(["Incident Completed"])

    Bank --> Reflect["Hindsight Reflect"]
    Reflect --> Patterns["Identify Recurring Patterns"]
    Patterns --> Prevention["Generate Preventive Recommendations"]

    Bank -.->|"Future incidents"| Recall
```

The memory workflow creates a continuous learning cycle without automatically treating AI-generated hypotheses as verified facts.

---

### 6. Authentication and Authorization Sequence Diagram

```mermaid
sequenceDiagram
    autonumber

    actor User
    participant UI as React Frontend
    participant API as FastAPI Auth
    participant DB as PostgreSQL

    User->>UI: Enter email and password
    UI->>API: POST /api/v1/auth/login
    API->>DB: Find user account
    DB-->>API: User record and password hash
    API->>API: Verify Argon2id password hash

    alt Valid credentials
        API->>API: Generate signed JWT
        API-->>UI: Access token
        UI-->>User: Open authorized workspace

        User->>UI: Request protected operation
        UI->>API: Request with Bearer token
        API->>API: Validate JWT signature and expiry
        API->>DB: Retrieve user and role
        DB-->>API: User permissions

        alt Authorized role
            API-->>UI: Requested operation result
        else Insufficient permissions
            API-->>UI: 403 Forbidden
        end

    else Invalid credentials
        API-->>UI: Authentication failure
        UI-->>User: Display login error
    end
```

Authentication verifies user identity, while authorization restricts access according to the assigned role.

---

### 7. Memory ON vs Memory OFF Comparison

```mermaid
flowchart TD
    Scenario["Identical Synthetic Incident Scenario"]

    Scenario --> Baseline["Fresh Incident A"]
    Scenario --> Assisted["Fresh Incident B"]

    subgraph OFF["Baseline Investigation"]
        Baseline --> OffConfig["memoryEnabled = false"]
        OffConfig --> OffAI["Groq AI"]
        OffAI --> OffResult["Baseline Hypotheses and Recommendations"]
    end

    subgraph ON["Memory-Assisted Investigation"]
        Assisted --> OnConfig["memoryEnabled = true"]
        OnConfig --> Recall["Hindsight Recall"]
        Recall --> OnAI["Groq AI + Historical Context"]
        OnAI --> OnResult["Memory-Assisted Hypotheses and Recommendations"]
    end

    OffResult --> Compare["Side-by-Side Comparison"]
    OnResult --> Compare

    Compare --> Metrics["Observed API Durations"]
    Compare --> Evidence["Historical Memory Influence"]
    Compare --> Results["Hypotheses and Recommendations"]
    Compare --> Review["Human Evaluation"]
```

Both investigations use separate incident records and preserve their respective outputs. Performance differences are based on observed API responses rather than fabricated improvement percentages.

---

### 8. Deployment Architecture

```mermaid
flowchart TB
    subgraph Client["Client Environment"]
        Browser["Web Browser"]
        Frontend["React + Vite"]
        Browser --> Frontend
    end

    subgraph Backend["Application Environment"]
        API["FastAPI / Uvicorn"]
        Auth["JWT + Argon2id"]
        Logic["Incident Response Logic"]
        ORM["SQLAlchemy"]
        API --> Auth
        API --> Logic
        Logic --> ORM
    end

    subgraph Docker["Docker Environment"]
        Database[("PostgreSQL")]
        Storage[("Persistent Database Storage")]
        Database --> Storage
    end

    subgraph Cloud["External Cloud Services"]
        Groq["Groq Inference API"]
        Hindsight["Hindsight Cloud"]
    end

    Frontend -->|"REST API / JWT"| API
    ORM --> Database
    Logic -->|"AI Inference"| Groq
    Logic -->|"Retain / Recall / Reflect"| Hindsight
```

This diagram represents the local application architecture with external cloud AI and memory integrations.

---

## Hindsight Memory Workflow (Retain · Recall · Reflect)

1. **Retain (`POST /api/v1/incidents/{id}/resolve` & `/retain`)**: Only after an engineer confirms the root cause, recovery notes, and successful actions does IncidentIQ persist a structured verified record (including failed attempts) into Hindsight Cloud via `retain_verified_incident`. Unverified AI hypotheses are never retained.
2. **Recall (`POST /api/v1/incidents/{id}/investigate` with `memoryEnabled=true`)**: Queries Hindsight Cloud for verified historical experiences (excluding the current incident ID), filters on verified metadata, and supplies them alongside current logs/metrics to Groq while tracking `relatedMemoryIds`, `usedMemoryIds`, and `memoryInfluence`.
3. **Reflect (`POST /api/v1/memories/reflect`)**: Synthesizes recurring incident patterns, effective fixes, failed attempts to avoid, and preventive recommendations across verified historical memory as Markdown rendered safely in the Operational Memory **Lessons Learned** tab.

### Continuous Operational Learning

```mermaid
flowchart LR
    A["Investigate"] --> B["Verify"]
    B --> C["Resolve"]
    C --> D["Retain"]
    D --> E[("Hindsight Memory")]
    E --> F["Recall"]
    F --> A
    E --> G["Reflect"]
    G --> H["Preventive Recommendations"]
```

| Capability | Purpose | Outcome |
|---|---|---|
| Retain | Store verified incident experiences | Persistent operational knowledge |
| Recall | Retrieve relevant historical experiences | Context-aware AI investigation |
| Reflect | Analyze multiple historical experiences | Patterns and preventive recommendations |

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

---

<div align="center">

## IncidentIQ

**Investigate. Resolve. Remember. Learn.**

From reactive incident response to continuous operational intelligence.

**Built for Hack With Hyderabad 4.0**

[![GitHub Repository](https://img.shields.io/badge/GitHub-IncidentIQ-181717?style=for-the-badge&logo=github)](https://github.com/yugesh23/IncidentIQ)

**Resolve faster. Remember everything.**

</div>
