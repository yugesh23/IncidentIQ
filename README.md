<div align="center">

# IncidentIQ

### Memory-Powered AI Incident Response Platform

**Resolve faster. Remember everything.**

*Evidence-driven investigation. Human-verified resolution. Continuous operational learning.*

Built for **Hack With Hyderabad 4.0**

[Overview](#project-overview) · [Features](#key-features) · [Architecture](#system-architecture) · [Setup](#local-setup-instructions) · [Demo](#demo-workflow)

---

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

![Groq](https://img.shields.io/badge/Groq-AI_Inference-F55036?style=for-the-badge)
![Hindsight](https://img.shields.io/badge/Hindsight-Persistent_Memory-7C3AED?style=for-the-badge)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Argon2](https://img.shields.io/badge/Argon2id-Security-2563EB?style=for-the-badge)

![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=flat-square&logo=shadcnui&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-D71F00?style=flat-square&logo=sqlalchemy&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=flat-square&logo=reactquery&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-Testing-2EAD33?style=flat-square)

**AI Engineering · AIOps · SRE · DevOps · Persistent Memory**

</div>

---

## Contributors

**Team:** Null Theory

1. **HARI SAI YUGESH**
2. [**SURAVARAPU RAVI KIRAN** (@suravarapuravikiran-lab)](https://github.com/suravarapuravikiran-lab)
3. **BODDUPALLI VIGNESH**

---

## Project Overview

IncidentIQ is a memory-powered AI incident response platform built for SRE, DevOps, and IT operations teams (developed for Hack With Hyderabad 4.0).

It combines structured incident management, evidence-first AI investigation, persistent operational memory, human verification, and historical intelligence into a unified operational workspace.

Unlike conventional AI assistants that investigate incidents using only current information, IncidentIQ retrieves relevant experiences from previously verified incidents and incorporates them into future investigations.

> Every resolved incident becomes an opportunity to improve the next investigation.

| Project Attribute | Description |
|---|---|
| Project | IncidentIQ |
| Category | Artificial Intelligence / AIOps |
| Target Users | SRE, DevOps and IT Operations Teams |
| Architecture | Full-Stack AI Application |
| AI Inference | Groq |
| Persistent Memory | Hindsight Cloud |
| Database | PostgreSQL |
| Security | JWT, Argon2id and RBAC |
| Demonstration | Synthetic Incidents with Live AI and Memory Integrations |
| Event | Hack With Hyderabad 4.0 |

---

## Table of Contents

- [Contributors](#contributors)
- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [UML Diagrams](#uml-diagrams)
- [Hindsight Memory Workflow](#hindsight-memory-workflow)
- [Application Modules](#application-modules)
- [Security and Access Control](#security-and-access-control)
- [Local Setup Instructions](#local-setup-instructions)
- [Environment Variables](#environment-variables)
- [Demo Workflow](#demo-workflow)
- [Verification Scripts](#verification-scripts)
- [Known Limitations](#known-limitations)
- [Future Scope](#future-scope)
- [Project Repository](#project-repository)

---

## Problem Statement

Engineering and SRE teams repeatedly lose critical minutes during production incidents re-investigating failure modes they already diagnosed months earlier. Traditional observability dashboards show current symptoms (5xx spikes, latency, resource saturation), while postmortems and prior failed remediation attempts stay buried in chat threads or stale wiki documents.

IncidentIQ pairs evidence-first AI investigation with **persistent operational memory** and mandatory human verification, turning every confirmed resolution—including failed attempts to avoid—into actionable institutional memory for future incidents.

### Existing Challenges

- Repeated investigation of previously encountered incidents.
- Fragmented operational knowledge across multiple platforms.
- Loss of valuable engineering experience.
- Repetition of unsuccessful remediation attempts.
- AI recommendations without organization-specific historical context.
- Difficulty identifying recurring infrastructure failure patterns.

---

## Proposed Solution

IncidentIQ introduces a continuous operational learning lifecycle that connects incident investigation with persistent memory.

```mermaid
flowchart LR
    A["Detect Incident"] --> B["Collect Evidence"]
    B --> C["Recall Experience"]
    C --> D["AI Investigation"]
    D --> E["Human Verification"]
    E --> F["Resolve Incident"]
    F --> G["Retain Experience"]
    G --> H["Reflect and Learn"]
    G -.->|"Future Incidents"| C

    classDef primary fill:#1d4ed8,stroke:#60a5fa,color:#ffffff
    classDef memory fill:#6d28d9,stroke:#a78bfa,color:#ffffff
    classDef verified fill:#047857,stroke:#34d399,color:#ffffff

    class A,B,D primary
    class C,G,H memory
    class E,F verified
```

### Traditional Approach vs IncidentIQ

| Traditional Incident Response | IncidentIQ |
|---|---|
| Repeated manual investigation | Memory-assisted AI investigation |
| Fragmented historical knowledge | Persistent operational memory |
| Generic AI recommendations | Context-aware recommendations |
| Failed attempts may be forgotten | Verified failed attempts are retained |
| Individual incident analysis | Historical pattern synthesis |
| Manual documentation | Structured postmortem workflow |
| Knowledge scattered across tools | Unified operational workspace |

IncidentIQ is designed to reduce repeated investigation effort while maintaining human control over critical operational decisions.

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

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| TypeScript (strict) | Type-safe application development |
| Vite | Development server and production bundling |
| Tailwind CSS v4 | Responsive styling |
| shadcn/ui (Radix UI) | Accessible UI components |
| React Router | Application routing |
| TanStack Query | Server-state management and caching |
| Recharts | Operational data visualization |
| React Hook Form | Form management |
| Zod | Schema validation |
| Sonner | Application notifications |
| Lucide React | Interface icons |
| Vitest | Frontend unit testing |
| Playwright | End-to-end browser testing |

### Backend

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| FastAPI | REST API development |
| SQLAlchemy 2 | Database ORM |
| Alembic | Database schema migrations |
| PostgreSQL | Persistent application storage |
| psycopg | PostgreSQL database driver |
| Pydantic v2 | Request and response validation |
| Argon2-cffi | Password hashing |
| PyJWT | JWT authentication |
| Groq SDK | AI inference integration |
| hindsight-client | Persistent memory integration |
| Uvicorn | ASGI application server |
| Pytest | Backend testing |

### Infrastructure and Development

| Technology | Purpose |
|---|---|
| Docker | Containerized database environment |
| Git | Version control |
| GitHub | Source code repository |
| npm | Frontend dependency management |
| pip | Python dependency management |

---

## System Architecture

IncidentIQ follows a layered full-stack architecture that separates the presentation layer, application logic, persistent storage, AI inference, and operational memory.

```mermaid
flowchart TB
    User["SRE / DevOps Engineer"]

    subgraph Presentation["Presentation Layer"]
        ReactApp["React 19 + TypeScript"]
        UI["shadcn/ui + Tailwind CSS"]
        Query["TanStack Query"]
        ReactApp --> UI
        ReactApp --> Query
    end

    subgraph Application["Application Layer"]
        FastAPI["FastAPI REST API"]
        Auth["JWT + Argon2id + RBAC"]
        Engine["Incident Investigation Engine"]
        Workflow["Incident Resolution Workflow"]
        FastAPI --> Auth
        FastAPI --> Engine
        FastAPI --> Workflow
    end

    subgraph Persistence["Persistence Layer"]
        ORM["SQLAlchemy 2"]
        Postgres[("PostgreSQL")]
        ORM --> Postgres
    end

    subgraph Intelligence["AI and Memory Layer"]
        Groq["Groq Inference API"]
        Hindsight["Hindsight Cloud"]
        Retain["Retain"]
        Recall["Recall"]
        Reflect["Reflect"]

        Hindsight --> Retain
        Hindsight --> Recall
        Hindsight --> Reflect
    end

    User --> ReactApp
    Query -->|"REST API + JWT Bearer"| FastAPI
    FastAPI --> ORM
    Engine -->|"Evidence + Historical Context"| Groq
    Engine -->|"Historical Memory Retrieval"| Hindsight
    Workflow -->|"Verified Experience"| Hindsight

    classDef frontend fill:#1d4ed8,stroke:#60a5fa,color:#ffffff
    classDef backend fill:#047857,stroke:#34d399,color:#ffffff
    classDef database fill:#0369a1,stroke:#38bdf8,color:#ffffff
    classDef memory fill:#6d28d9,stroke:#a78bfa,color:#ffffff
    classDef ai fill:#c2410c,stroke:#fb923c,color:#ffffff

    class ReactApp,UI,Query frontend
    class FastAPI,Auth,Engine,Workflow backend
    class ORM,Postgres database
    class Hindsight,Retain,Recall,Reflect memory
    class Groq ai
```

### Architecture Responsibilities

- **Presentation Layer:** Provides the operational dashboard and interactive workflows.
- **Application Layer:** Handles authentication, authorization, validation, incident management and orchestration.
- **Persistence Layer:** Stores users, incidents and workspace state.
- **AI Layer:** Generates evidence-based hypotheses and diagnostic recommendations.
- **Memory Layer:** Retains verified experiences, retrieves relevant memories and synthesizes historical patterns.

Local development uses HTTP. HTTPS should be configured for production deployment.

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

    UC4 -.->|"When memory is enabled"| UC7
    UC5 -.->|"Optional retention"| UC6
    UC6 -.->|"Supports future analysis"| UC8

    classDef actor fill:#1e293b,stroke:#64748b,color:#ffffff
    classDef operation fill:#1d4ed8,stroke:#60a5fa,color:#ffffff
    classDef memory fill:#6d28d9,stroke:#a78bfa,color:#ffffff

    class Admin,Responder,Viewer actor
    class UC1,UC2,UC3,UC4,UC5,UC9,UC10,UC11,UC12,UC13,UC14,UC15 operation
    class UC6,UC7,UC8 memory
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
    UI->>API: POST /api/v1/incidents/id/investigate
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

    API-->>UI: Resolution and optional postmortem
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
    Report --> Finish(["Incident Completed"])

    Bank --> Reflect["Hindsight Reflect"]
    Reflect --> Patterns["Identify Recurring Patterns"]
    Patterns --> Prevention["Generate Preventive Recommendations"]

    Bank -.->|"Future incidents"| Recall

    classDef memory fill:#6d28d9,stroke:#a78bfa,color:#ffffff
    classDef ai fill:#c2410c,stroke:#fb923c,color:#ffffff
    classDef verified fill:#047857,stroke:#34d399,color:#ffffff
    classDef decision fill:#1e293b,stroke:#94a3b8,color:#ffffff

    class Recall,Retain,Bank,Reflect memory
    class AI,Hypotheses,Diagnostics ai
    class Resolve,Complete,Finish verified
    class MemoryCheck,Verified,Retention decision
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

    classDef baseline fill:#334155,stroke:#94a3b8,color:#ffffff
    classDef assisted fill:#6d28d9,stroke:#a78bfa,color:#ffffff
    classDef comparison fill:#1d4ed8,stroke:#60a5fa,color:#ffffff

    class Baseline,OffConfig,OffAI,OffResult baseline
    class Assisted,OnConfig,Recall,OnAI,OnResult assisted
    class Compare,Metrics,Evidence,Results,Review comparison
```

Both investigations use separate incident records and preserve their respective outputs. Performance differences are based on observed API responses rather than fabricated improvement percentages.

---

### 8. Deployment Architecture

```mermaid
flowchart TB
    subgraph Client["Client Environment"]
        Browser["Web Browser"]
        Frontend["React + Vite :5173"]
        Browser --> Frontend
    end

    subgraph Backend["Application Environment"]
        API["FastAPI / Uvicorn :8000"]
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

    classDef frontend fill:#1d4ed8,stroke:#60a5fa,color:#ffffff
    classDef backend fill:#047857,stroke:#34d399,color:#ffffff
    classDef database fill:#0369a1,stroke:#38bdf8,color:#ffffff
    classDef cloud fill:#6d28d9,stroke:#a78bfa,color:#ffffff

    class Browser,Frontend frontend
    class API,Auth,Logic,ORM backend
    class Database,Storage database
    class Groq,Hindsight cloud
```

This diagram represents the local application architecture with external cloud AI and memory integrations.

---

## Hindsight Memory Workflow

### Retain · Recall · Reflect

Hindsight Cloud provides the persistent operational memory layer of IncidentIQ.

Rather than treating each incident as an isolated event, IncidentIQ connects verified historical experiences with future investigations.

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

    classDef memory fill:#6d28d9,stroke:#a78bfa,color:#ffffff
    classDef process fill:#1d4ed8,stroke:#60a5fa,color:#ffffff
    classDef verified fill:#047857,stroke:#34d399,color:#ffffff

    class D,E,F,G memory
    class A,H process
    class B,C verified
```

### 1. Retain

**Endpoints:**

- `POST /api/v1/incidents/{id}/resolve`
- `POST /api/v1/incidents/{id}/retain`

Only after an engineer confirms the root cause, recovery notes, and successful actions does IncidentIQ persist a structured verified record (including failed attempts) into Hindsight Cloud via `retain_verified_incident`.

Unverified AI hypotheses are never retained.

Retained operational experiences include:

- Source incident identifier.
- Affected service.
- Incident severity.
- Observed symptoms.
- Confirmed root cause.
- Successful remediation actions.
- Previously failed attempts.
- Verified recovery outcome.

### 2. Recall

**Endpoint:**

`POST /api/v1/incidents/{id}/investigate`

**Configuration:**

`memoryEnabled=true`

Queries Hindsight Cloud for verified historical experiences (excluding the current incident ID), filters on verified metadata, and supplies them alongside current logs/metrics to Groq while tracking:

- `relatedMemoryIds`
- `usedMemoryIds`
- `memoryInfluence`

This provides relevant historical context without treating previous resolutions as automatically applicable to the current incident.

### 3. Reflect

**Endpoint:**

`POST /api/v1/memories/reflect`

Synthesizes recurring incident patterns, effective fixes, failed attempts to avoid, and preventive recommendations across verified historical memory as Markdown rendered safely in the Operational Memory **Lessons Learned** tab.

### Memory Capability Summary

| Capability | Purpose | Outcome |
|---|---|---|
| Retain | Store verified incident experiences | Persistent operational knowledge |
| Recall | Retrieve relevant historical experiences | Context-aware AI investigation |
| Reflect | Analyze multiple historical experiences | Patterns and preventive recommendations |

### Illustrative Incident Memory

| Field | Example |
|---|---|
| Incident | Payment Gateway Failure |
| Observed Symptom | HTTP 502 / 504 errors |
| Confirmed Root Cause | Upstream connection pool exhaustion |
| Failed Attempt | Restarting the service |
| Successful Action | Restoring healthy upstream connections |
| Verified Outcome | Successful HTTP responses restored |
| Environment | Synthetic demonstration |

---

## Application Modules

| Module | Route | Responsibility |
|---|---|---|
| Command Center | `/app/dashboard` | Operational overview |
| Incident Management | `/app/incidents` | Incident lifecycle management |
| AI Investigator | `/app/investigate/:id` | Evidence-based investigation |
| Operational Memory | `/app/memory` | Retain, Recall and Reflect |
| Memory Comparison | `/app/comparison` | Baseline vs memory-assisted investigation |
| Demo Portal | `/demo` | Guided demonstration |
| Incident Simulator | `/app/simulator` | Synthetic failure scenarios |
| Service Management | `/app/services` | Service health and dependencies |
| Alert Management | `/app/alerts` | Operational alert tracking |
| Playbooks | `/app/playbooks` | Incident response procedures |
| Postmortems | `/app/reports` | Incident documentation |
| Analytics | `/app/analytics` | Operational statistics |
| Activity Log | `/app/activity` | Chronological activity tracking |
| Integration Health | `/app/integrations` | External service connectivity |
| Settings | `/app/settings` | Workspace configuration |
| Login | `/login` | User authentication |
| Registration | `/register` | Viewer account registration |

---

## Security and Access Control

IncidentIQ uses JWT bearer authentication, Argon2id password hashing, and role-based access control.

### User Roles

| Role | Intended Access |
|---|---|
| Admin | Administrative operations, user management and incident response |
| Responder | Incident investigation, verification and resolution |
| Viewer | Read-only operational access |

Public registration assigns the Viewer role by default.

### Security Architecture

```mermaid
flowchart TD
    Request["Incoming API Request"]
    Request --> Token{"Valid JWT?"}

    Token -->|No| Unauthorized["401 Unauthorized"]
    Token -->|Yes| Role{"Required Role Granted?"}

    Role -->|No| Forbidden["403 Forbidden"]
    Role -->|Yes| Validate["Validate Request Payload"]

    Validate --> Operation["Execute Authorized Operation"]
    Operation --> Response["Return API Response"]

    classDef allowed fill:#047857,stroke:#34d399,color:#ffffff
    classDef denied fill:#b91c1c,stroke:#f87171,color:#ffffff
    classDef decision fill:#1e293b,stroke:#94a3b8,color:#ffffff

    class Operation,Response allowed
    class Unauthorized,Forbidden denied
    class Token,Role decision
```

### Security Principles

- Passwords are hashed using Argon2id.
- Protected backend operations require authenticated access.
- Authorization is enforced through role-based permissions.
- Frontend controls reflect user permissions.
- Public registration does not grant administrative access.
- API keys and JWT signing secrets remain backend environment variables.
- Human verification is required before confirmed incident resolution and verified memory retention.
- Production deployments should use HTTPS and securely managed secrets.

---

## Local Setup Instructions

### Prerequisites

Ensure the following are installed:

- Node.js and npm
- Python
- PostgreSQL or Docker
- Git
- Groq API credentials for live AI investigation
- Hindsight Cloud credentials for live memory integration

### 1. Clone the Repository

```bash
git clone https://github.com/yugesh23/IncidentIQ.git
cd IncidentIQ
```

### 2. Frontend Setup

```bash
npm install
cp .env.example .env.local
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Run the Vite development server:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

Set `VITE_USE_LIVE_API=false` in `.env.local` for offline synthetic demo mode, or `VITE_USE_LIVE_API=true` to connect to FastAPI.

### 3. Backend Setup (FastAPI + PostgreSQL)

Open a separate terminal from the repository root.

```bash
cd backend
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

macOS / Linux:

```bash
source .venv/bin/activate
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

Create the backend environment file.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS / Linux:

```bash
cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL `DATABASE_URL`, a strong random `JWT_SECRET_KEY` (minimum 16 characters; 32+ recommended), and optional `GROQ_API_KEY` / `HINDSIGHT_*` values.

For live AI and memory workflows, the corresponding service credentials must be configured.

Generate a strong random JWT signing secret locally:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Keep the generated value private.

### 4. Database Configuration & Migrations

Ensure PostgreSQL is running and the target database exists (for example `incidentiq` on port `5433` or `5432`).

Example database connection URL:

```env
DATABASE_URL=postgresql+psycopg://YOUR_USER:YOUR_PASSWORD@localhost:5433/incidentiq
```

From inside the `backend` directory, run Alembic migrations:

```bash
alembic upgrade head
```

Verify current migration head (`bb2db9ea3520`):

```bash
alembic current
```

### 5. Initialize an Administrator Account

Public registration (`/register` -> `POST /api/v1/auth/register`) assigns read-only **Viewer** access only.

Create the initial **Admin** account securely via CLI (reads password interactively via `getpass`, or from a named environment variable—no hardcoded credentials exist in source code).

From inside the `backend` directory:

```bash
python init_admin.py --email admin@example.com --name "Platform Admin"
```

Enter a strong password when prompted.

### 6. Start the Backend

From inside the `backend` directory:

```bash
uvicorn main:app --reload --port 8000
```

### Application Endpoints

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8000 |
| Swagger API Documentation | http://localhost:8000/docs |
| ReDoc API Documentation | http://localhost:8000/redoc |
| Login | http://localhost:5173/login |
| Registration | http://localhost:5173/register |
| Dashboard | http://localhost:5173/app/dashboard |

---

## Environment Variables

### Frontend (`.env.example`)

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | FastAPI base URL | `http://localhost:8000/api/v1` |
| `VITE_WS_BASE_URL` | WebSocket base URL placeholder | `ws://localhost:8000/ws` |
| `VITE_USE_LIVE_API` | `"true"` for live FastAPI backend, `"false"` for local mock adapter | `false` |

Example frontend configuration:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_WS_BASE_URL=ws://localhost:8000/ws
VITE_USE_LIVE_API=true
```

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

Example backend configuration:

```env
DATABASE_URL=postgresql+psycopg://YOUR_USER:YOUR_PASSWORD@localhost:5433/incidentiq

JWT_SECRET_KEY=REPLACE_WITH_A_STRONG_RANDOM_SECRET
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60

GROQ_API_KEY=YOUR_GROQ_API_KEY
GROQ_MODEL=openai/gpt-oss-120b

HINDSIGHT_API_KEY=YOUR_HINDSIGHT_API_KEY
HINDSIGHT_BASE_URL=YOUR_HINDSIGHT_API_ENDPOINT
HINDSIGHT_BANK_ID=YOUR_HINDSIGHT_BANK_ID
```

> All values above are placeholders. Never commit real credentials or environment secrets to GitHub.

---

## Demo Workflow

### Step 1 — Authenticate

Sign in via `/login` as an **Admin** or **Responder** (or register a **Viewer** at `/register` and promote via **Settings → User Access & Roles** as Admin).

### Step 2 — Baseline vs. Memory Comparison

Navigate to `/app/comparison`.

Select a failure scenario (such as *Database connection pool exhaustion*) and click **Run Comparison**.

IncidentIQ creates two separate fresh incidents (`INC-...`), runs Groq with `memoryEnabled=false` on the baseline incident, then runs Groq + Hindsight recall (`memoryEnabled=true`) on the second fresh incident and displays recalled memories, AI hypotheses, safety-checked recommendations, and observed execution durations side by side.

### Step 3 — Human Verification & Retain

Navigate to `/app/investigate/:id`.

Record an ineffective attempt, approve a candidate hypothesis, confirm recovery, and retain the verified outcome to Hindsight Cloud.

### Step 4 — Reflect

Navigate to `/app/memory` → **Lessons Learned**.

Run **Generate Reflection** to synthesize patterns and failed attempts across retained operational history.

### Demonstration Flow

```mermaid
flowchart LR
    Login["Authenticate"]
    Simulator["Select Synthetic Scenario"]
    Comparison["Run Memory Comparison"]
    Investigation["Review AI Investigation"]
    Verification["Human Verification"]
    Retain["Retain Experience"]
    Reflect["Generate Reflection"]

    Login --> Simulator
    Simulator --> Comparison
    Comparison --> Investigation
    Investigation --> Verification
    Verification --> Retain
    Retain --> Reflect

    classDef process fill:#1d4ed8,stroke:#60a5fa,color:#ffffff
    classDef memory fill:#6d28d9,stroke:#a78bfa,color:#ffffff
    classDef verified fill:#047857,stroke:#34d399,color:#ffffff

    class Login,Simulator,Comparison,Investigation process
    class Verification verified
    class Retain,Reflect memory
```

### What the Demonstration Shows

- Structured incident management.
- Live AI-powered investigation.
- Historical memory retrieval.
- Baseline and memory-assisted investigation comparison.
- Human-verified incident resolution.
- Persistent operational learning.
- Historical intelligence synthesis.

The demonstration uses synthetic infrastructure incidents rather than intentionally disrupting production systems.

---

## Verification Scripts

### Frontend Checks

From the repository root:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

### Backend Checks

From inside the `backend` directory:

```bash
pytest -v tests/
```

### Verification Coverage

| Area | Verification Approach |
|---|---|
| Frontend Types | TypeScript checks |
| Code Quality | Linting |
| Frontend Behavior | Vitest |
| Browser Workflows | Playwright |
| Backend Behavior | Pytest |
| API Contracts | FastAPI Swagger documentation |
| Production Bundle | Vite build |
| Database Schema | Alembic migrations |

---

## Known Limitations

- Telemetry charts, alert signals, and simulator failures use synthetic infrastructure payloads rather than live Prometheus/Kubernetes exporters.

- Automated remediation execution is intentionally omitted; IncidentIQ requires manual engineer verification and approval before resolving incidents or retaining memories.

- Playwright E2E specs (`tests/e2e/incidentiq.spec.ts`) target the offline demo mode (`VITE_USE_LIVE_API=false`) without login credentials; when `VITE_USE_LIVE_API=true` is active, routes under `/app/*` and `/demo` require a verified JWT session.

- Production Vite bundle builds cleanly (`dist/`) with a single-chunk size notice (>500 kB) because route-level code splitting is not yet enabled.

- Observed investigation durations are demonstration measurements and should not be interpreted as proven production-level MTTR improvements.

---

## Future Scope

The following are potential future enhancements rather than currently implemented capabilities.

| Enhancement | Objective |
|---|---|
| Prometheus Integration | Real-time infrastructure metrics |
| Kubernetes Integration | Container and workload observability |
| Slack Integration | Collaborative incident response |
| PagerDuty Integration | On-call incident notifications |
| Advanced Agent Orchestration | Multi-stage investigation workflows |
| OpenTelemetry Integration | Distributed traces and telemetry |
| Enterprise SSO | Organization-level authentication |
| Route-Level Code Splitting | Optimized frontend bundle loading |
| Controlled Performance Benchmarks | Measure memory-assisted investigation effectiveness |
| Production Deployment | Secure and scalable application hosting |
| Advanced Memory Governance | Memory lifecycle and retention controls |

---

## Project Repository

**Project:** IncidentIQ

**Event:** Hack With Hyderabad 4.0

**Repository:** [github.com/yugesh23/IncidentIQ](https://github.com/yugesh23/IncidentIQ)

---

<div align="center">

# IncidentIQ

### Investigate. Resolve. Remember. Learn.

From reactive incident response to continuous operational intelligence.

**Evidence First. Human Verified. Memory Powered.**

---

Built for **Hack With Hyderabad 4.0**

[View Source Code](https://github.com/yugesh23/IncidentIQ) · [Back to Top](#incidentiq)

**Resolve faster. Remember everything.**

</div>
