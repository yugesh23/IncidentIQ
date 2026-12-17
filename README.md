# 🧠 IncidentIQ

### Memory-Powered AI Incident Response Platform

**Investigate smarter. Resolve confidently. Never forget a lesson.**

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-AI_Inference-F55036?style=for-the-badge)
![Hindsight](https://img.shields.io/badge/Hindsight-Persistent_Memory-6366F1?style=for-the-badge)

![APIs](https://img.shields.io/badge/API_Endpoints-31-success)
![Status](https://img.shields.io/badge/Status-Active_Development-blue)
![Scenarios](https://img.shields.io/badge/Incident_Scenarios-10-orange)

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Incident Response Workflow](#-incident-response-workflow)
- [Persistent Memory](#-persistent-memory)
- [Application Modules](#-application-modules)
- [API Documentation](#-api-documentation)
- [Getting Started](#-getting-started)
- [Roadmap](#-roadmap)

---

## 🚀 Overview

IncidentIQ is an AI-powered incident response platform designed to help engineering and operations teams investigate, diagnose, and resolve infrastructure incidents using historical operational knowledge.

Unlike traditional AI assistants that start every investigation from scratch, IncidentIQ integrates persistent memory to recall verified resolutions, identify previously unsuccessful actions, and provide context-aware recommendations.

Human responders remain responsible for validating hypotheses, executing actions, and confirming recovery.

---

## 🎯 Problem Statement

Modern engineering teams repeatedly encounter similar infrastructure failures.

Traditional incident management systems face several challenges:

- Repeated investigation of previously resolved incidents.
- Loss of operational knowledge.
- Fragmented historical incident documentation.
- Repetition of unsuccessful mitigation attempts.
- Slow root cause identification.
- Limited contextual awareness in AI assistance.

IncidentIQ addresses these challenges by connecting AI reasoning with verified historical incident knowledge.

---

## ✨ Key Features

- 🤖 AI-powered incident investigation.
- 🧠 Persistent memory retention and retrieval.
- 🔍 Ranked root cause hypotheses.
- 📋 Context-aware diagnostic recommendations.
- 👨‍💻 Human-in-the-loop verification.
- 🛡️ Recording of successful and failed actions.
- 🧪 Ten synthetic infrastructure failure scenarios.
- 📊 Incident analytics dashboard.
- 📝 Automated postmortem creation.
- 📚 Operational playbook management.
- 🔔 Alert management.
- 🔗 Integration health monitoring.
- 🕒 Incident timelines and audit history.

---

## 🛠 Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React | Interactive application |
| Language | TypeScript | Type-safe frontend |
| Styling | Tailwind CSS | Responsive UI |
| Build Tool | Vite | Frontend development |
| State Management | TanStack Query | Server state management |
| Backend | FastAPI | REST API services |
| Language | Python | Backend business logic |
| Database | PostgreSQL 17 | Persistent application data |
| ORM | SQLAlchemy | Database operations |
| Migrations | Alembic | Database schema management |
| Validation | Pydantic | Request validation |
| AI Inference | Groq Cloud | AI-powered reasoning |
| AI Model | GPT-OSS-120B | Incident investigation |
| Persistent Memory | Hindsight Cloud | Retain and recall knowledge |
| Containerization | Docker | Database infrastructure |
| API Testing | Swagger UI | Interactive API testing |
| Version Control | Git & GitHub | Source code management |

---

## 🏗 System Architecture

```mermaid
flowchart TB
    U["Human Responder"] --> F["React + TypeScript Frontend"]
    F --> A["FastAPI Backend"]

    A --> DB["PostgreSQL Database"]
    A --> SIM["Incident Simulator"]
    A --> INV["Investigation Engine"]

    INV --> H["Hindsight Cloud"]
    INV --> G["Groq AI Inference"]

    H --> INV
    G --> INV

    INV --> R["Ranked Hypotheses and Recommendations"]
    R --> V["Human Verification"]

    V --> RES["Incident Resolution"]
    RES --> PM["Postmortem Generation"]
    RES --> MEM["Verified Memory Retention"]

    MEM --> H
    PM --> DB
```

---

## 🔄 Incident Response Workflow

```mermaid
flowchart TD
    A["Incident Detected"] --> B["Collect Logs and Metrics"]
    B --> C{"Historical Memory Enabled?"}

    C -->|Yes| D["Recall Historical Knowledge"]
    C -->|No| E["Analyze Current Evidence"]

    D --> E
    E --> F["Groq AI Investigation"]
    F --> G["Generate Ranked Hypotheses"]
    G --> H["Recommend Diagnostic Actions"]
    H --> I["Human Verification"]

    I --> J{"Recovery Confirmed?"}

    J -->|No| K["Record Failed Attempts"]
    K --> E

    J -->|Yes| L["Confirm Root Cause"]
    L --> M["Resolve Incident"]
    M --> N["Generate Postmortem"]
    M --> O["Retain Verified Learning"]
    O --> P["Future Incident Investigations"]

    style D fill:#dbeafe,color:#1e3a8a
    style F fill:#fef3c7,color:#78350f
    style I fill:#ede9fe,color:#4c1d95
    style O fill:#dcfce7,color:#14532d
```

---

## 🧠 Persistent Memory

Hindsight Cloud provides IncidentIQ with historical incident knowledge.

### Retain

Stores human-verified operational learning:

- Confirmed root causes.
- Successful resolution actions.
- Failed mitigation attempts.
- Supporting evidence.
- Verified recovery outcomes.

### Recall

Retrieves relevant historical knowledge during new investigations.

Historical knowledge guides AI reasoning without being treated as proof of the current incident's root cause.

### Reflect — Planned

Future integration will identify recurring operational patterns and generate preventive recommendations across historical incidents.

```mermaid
flowchart LR
    A["Previous Incident"] --> B["Verified Resolution"]
    B --> C["Hindsight Retain"]
    C --> D[("Persistent Memory Bank")]
    E["New Incident"] --> F["Hindsight Recall"]
    D --> F
    F --> G["Groq Reasoning"]
    G --> H["Context-Aware Recommendations"]
    H --> I["Human Verification"]
    I --> B
```

---

## 🧩 Application Modules

<details>
<summary><b>📊 Overview Dashboard</b></summary>

- Active incidents
- Critical incident monitoring
- Service health
- Resolution statistics
- Memory-assisted incident analytics

</details>

<details>
<summary><b>🚨 Incident Management</b></summary>

- Create and manage incidents
- Review logs and metrics
- Assign incident responders
- Track severity and status
- Review incident timelines

</details>

<details>
<summary><b>🤖 AI Investigator</b></summary>

- Groq-powered reasoning
- Historical memory recall
- Ranked hypotheses
- Diagnostic recommendations
- Human verification
- Investigation performance metrics

</details>

<details>
<summary><b>🧠 Memory Intelligence</b></summary>

- Verified historical resolutions
- Successful corrective actions
- Recorded failed attempts
- Persistent cloud memory
- Related incident references

</details>

<details>
<summary><b>🧪 Incident Simulator</b></summary>

1. Database connection pool exhaustion
2. Payment API outage
3. High CPU utilization
4. Application memory leak
5. Failed deployment
6. DNS resolution failure
7. API rate limit exceeded
8. Redis cache unavailable
9. Authentication service failure
10. Network latency spike

All scenarios use synthetic infrastructure telemetry.

</details>

<details>
<summary><b>📈 Analytics and Reporting</b></summary>

- Incident counts
- Average resolution duration
- Critical incident statistics
- Verified memory records
- Postmortem reports

</details>

<details>
<summary><b>📚 Additional Tools</b></summary>

- Operational playbooks
- Alert management
- Integration health
- Audit history
- Workspace settings
- Memory Impact Lab

</details>

---

## 🔌 API Documentation

IncidentIQ currently exposes **31 registered REST API endpoints**.

| Module | Endpoints |
|---|---:|
| Incident Management | 6 |
| Resolution and Memory | 7 |
| Workspace and Analytics | 16 |
| System | 2 |
| **Total** | **31** |

### Core API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/health` | Backend health |
| GET | `/api/v1/incidents` | List incidents |
| POST | `/api/v1/incidents` | Create incident |
| POST | `/api/v1/incidents/{id}/investigate` | AI investigation |
| POST | `/api/v1/incidents/{id}/resolve` | Resolve incident |
| POST | `/api/v1/incidents/{id}/retain` | Retry memory retention |
| GET | `/api/v1/memories` | Retrieve memories |
| GET | `/api/v1/workspace/state` | Workspace data |
| GET | `/api/v1/analytics/summary` | Incident analytics |
| POST | `/api/v1/simulator/trigger` | Simulate an incident |
| GET | `/api/v1/integrations/health` | Integration status |

Interactive Swagger documentation:

http://localhost:8000/docs

---

## 📂 Project Structure

```text
IncidentIQ/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── incidents.py
│   ├── workflow.py
│   ├── workspace.py
│   ├── groq_service.py
│   ├── hindsight_service.py
│   ├── seed_data.json
│   ├── alembic.ini
│   └── migrations/
│
├── src/
│   ├── components/
│   ├── data/
│   ├── hooks/
│   ├── config/
│   ├── services/
│   └── types/
│
├── package.json
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

- Python
- Node.js
- Docker Desktop
- Git
- Groq API account
- Hindsight Cloud account

### Clone the Repository

```bash
git clone https://github.com/yugesh23/IncidentIQ.git
cd IncidentIQ
```

### PostgreSQL Setup

Create a PostgreSQL 17 container using Docker Desktop or Docker CLI.

Configure:

- Database: `incidentiq`
- Username: `incidentiq`
- Host: `127.0.0.1`
- Host port: `5433`
- Container port: `5432`
- A privately generated database password

### Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install fastapi uvicorn sqlalchemy psycopg2-binary alembic python-dotenv groq hindsight-client
```

Create `backend/.env` using your own credentials:

```env
DATABASE_URL=postgresql://incidentiq:YOUR_PASSWORD@127.0.0.1:5433/incidentiq

GROQ_API_KEY=YOUR_GROQ_API_KEY
GROQ_MODEL=openai/gpt-oss-120b

HINDSIGHT_API_KEY=YOUR_HINDSIGHT_API_KEY
HINDSIGHT_BASE_URL=https://api.hindsight.ai
HINDSIGHT_BANK_ID=IncidentIQ
```

Apply migrations:

```bash
python -m alembic upgrade head
```

Start FastAPI:

```bash
python -m uvicorn main:app --reload
```

### Frontend Setup

From the project root:

```bash
npm install
```

Create a root `.env.local` file:

```env
VITE_USE_LIVE_API=true
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Start the frontend:

```bash
npm run dev
```

Open:

| Application | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |

---

## 🔐 Security and Responsible AI

- API keys are stored server-side.
- Sensitive credentials must not be committed to GitHub.
- AI-generated hypotheses require human verification.
- Diagnostic recommendations are not automatically executed.
- Only verified outcomes should enter historical memory.
- Demo incidents use synthetic data.
- Production deployment requires additional authentication, authorization, security testing and monitoring.

---

## 🗺 Roadmap

- [x] React frontend
- [x] FastAPI backend
- [x] PostgreSQL persistence
- [x] Docker database infrastructure
- [x] Groq AI investigation
- [x] Hindsight memory retention
- [x] Hindsight memory recall
- [x] Human-in-the-loop resolution
- [x] Postmortem generation
- [x] Analytics endpoints
- [x] 31 registered REST API endpoints
- [ ] Complete end-to-end testing
- [ ] Hindsight Reflect integration
- [ ] Controlled memory ON versus OFF evaluation
- [ ] Prometheus live telemetry
- [ ] WebSocket live updates
- [ ] Production authentication and authorization
- [ ] Cloud deployment

---

## 🏆 Project Vision

IncidentIQ aims to transform incident management from a reactive process into a continuous organizational learning system.

Every verified
