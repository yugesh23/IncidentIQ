from datetime import datetime, timezone
from uuid import uuid4
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth import require_authenticated, require_responder
from database import get_db
from models import IncidentModel, UserModel
from schemas import IncidentResolution
from incidents import get_record, now
from hindsight_service import retain_verified_incident


router = APIRouter(
    prefix="/api/v1",
    tags=["Resolution and Memory"],
)


class AttemptInput(BaseModel):
    attempt: str = Field(min_length=3, max_length=5000)
    actor: str | None = None


class NoteInput(BaseModel):
    note: str = Field(min_length=1, max_length=5000)
    actor: str | None = None


class HypothesisInput(BaseModel):
    status: Literal["unverified", "approved", "rejected"]


def ensure_active(incident):
    if incident["status"] == "Resolved":
        raise HTTPException(
            status_code=400,
            detail="Incident is already resolved",
        )


def add_event(incident, event_type, summary, actor=None):
    incident["timeline"] = [
        *incident.get("timeline", []),
        {
            "id": str(uuid4()),
            "timestamp": now(),
            "actor": actor or incident["assignedResponder"],
            "type": event_type,
            "summary": summary,
        },
    ]

    incident["updatedAt"] = now()


# ==========================================
# RECORD FAILED ATTEMPT
# ==========================================

@router.post("/incidents/{incident_id}/attempts")
def record_attempt(
    incident_id: str,
    data: AttemptInput,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_record(incident_id, db, lock=True)
    incident = dict(record.payload)

    ensure_active(incident)

    incident["failedAttempts"] = [
        *incident.get("failedAttempts", []),
        data.attempt,
    ]

    add_event(
        incident,
        "action",
        f"Failed or partial attempt: {data.attempt}",
        data.actor,
    )

    record.payload = incident
    db.commit()

    return incident


# ==========================================
# ADD RESPONDER NOTE
# ==========================================

@router.post("/incidents/{incident_id}/notes")
def add_note(
    incident_id: str,
    data: NoteInput,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_record(incident_id, db, lock=True)
    incident = dict(record.payload)

    ensure_active(incident)

    incident["responderNotes"] = [
        *incident.get("responderNotes", []),
        data.note,
    ]

    add_event(incident, "note", data.note, data.actor)

    record.payload = incident
    db.commit()

    return incident


# ==========================================
# APPROVE OR REJECT AI HYPOTHESIS
# ==========================================

@router.patch(
    "/incidents/{incident_id}/hypotheses/{hypothesis_id}"
)
def update_hypothesis(
    incident_id: str,
    hypothesis_id: str,
    data: HypothesisInput,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_record(incident_id, db, lock=True)
    incident = dict(record.payload)

    ensure_active(incident)

    found = False
    hypotheses = []

    for item in incident.get("hypotheses", []):
        if item["id"] == hypothesis_id:
            item = {**item, "status": data.status}
            found = True

        hypotheses.append(item)

    if not found:
        raise HTTPException(404, "Hypothesis not found")

    incident["hypotheses"] = hypotheses

    add_event(
        incident,
        "action",
        f"Hypothesis marked {data.status}",
    )

    record.payload = incident
    db.commit()

    return incident


# ==========================================
# VERIFY RECOMMENDATION STEP
# ==========================================

@router.post(
    "/incidents/{incident_id}/steps/{step_id}/toggle"
)
def toggle_step(
    incident_id: str,
    step_id: str,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_record(incident_id, db, lock=True)
    incident = dict(record.payload)

    ensure_active(incident)

    found = False
    steps = []

    for step in incident.get("recommendedSteps", []):
        if step["id"] == step_id:
            step = {
                **step,
                "completed": not step["completed"],
            }
            found = True

        steps.append(step)

    if not found:
        raise HTTPException(404, "Step not found")

    incident["recommendedSteps"] = steps

    add_event(
        incident,
        "action",
        "Responder updated recommendation verification",
    )

    record.payload = incident
    db.commit()

    return incident


# ==========================================
# RETAIN RESOLVED INCIDENT
# ==========================================

def save_verified_memory(incident_id, db):
    record = get_record(incident_id, db, lock=True)
    incident = dict(record.payload)

    if incident["status"] != "Resolved":
        raise HTTPException(400, "Incident must be resolved")

    if not incident.get("memoryRetentionRequested"):
        raise HTTPException(400, "Memory retention not authorized")

    if incident.get("memoryRetained"):
        return incident

    db.rollback()

    try:
        memory_id = retain_verified_incident(incident)
        retention_status = "retained"

    except Exception:
        memory_id = None
        retention_status = "failed"

    record = get_record(incident_id, db, lock=True)
    incident = dict(record.payload)

    if incident.get("memoryRetained"):
        return incident

    incident["memoryRetentionStatus"] = retention_status
    incident["memoryRetained"] = memory_id is not None

    if memory_id:
        incident["memoryRecord"] = {
            "id": memory_id,
            "incidentId": incident_id,
            "title": incident["title"],
            "serviceName": incident["serviceName"],
            "category": "Incident Resolution",
            "createdAt": now(),
            "verifiedOutcome": incident["resolutionNotes"],
            "confirmedRootCause": incident["confirmedRootCause"],
            "successfulActions": incident["successfulActions"],
            "failedAttempts": incident["failedAttempts"],
            "lessonsLearned": incident["resolutionNotes"],
            "supportingEvidence": [
                log["message"]
                for log in incident.get("logs", [])
            ],
            "relatedIncidentIds": [incident_id],
            "tags": [
                incident["serviceName"],
                incident["severity"],
                "verified-demo",
            ],
            "relevanceExampleLabel": "Relevance not evaluated",
            "isSimulated": True,
        }

    add_event(
        incident,
        "memory",
        f"Hindsight retention: {retention_status}",
    )

    record.payload = incident
    db.commit()

    return incident


# ==========================================
# HUMAN-CONFIRMED RESOLUTION
# ==========================================

@router.post("/incidents/{incident_id}/resolve")
def resolve_incident(
    incident_id: str,
    data: IncidentResolution,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    if incident_id != data.incidentId:
        raise HTTPException(400, "Incident ID mismatch")

    record = get_record(incident_id, db, lock=True)
    incident = dict(record.payload)

    ensure_active(incident)

    if not data.confirmedRootCause.strip():
        raise HTTPException(422, "Confirmed root cause required")

    if not data.resolutionNotes.strip():
        raise HTTPException(422, "Recovery confirmation required")

    actions = [
        action.strip()
        for action in data.successfulActions
        if action.strip()
    ]

    if not actions:
        raise HTTPException(422, "Successful action required")

    resolved_at = datetime.now(timezone.utc)
    created_at = datetime.fromisoformat(incident["createdAt"])

    duration = max(
        0,
        round((resolved_at - created_at).total_seconds() / 60),
    )

    incident.update({
        "status": "Resolved",
        "confirmedRootCause": data.confirmedRootCause,
        "resolutionNotes": data.resolutionNotes,
        "successfulActions": actions,
        "failedAttempts": list(dict.fromkeys([
            *incident.get("failedAttempts", []),
            *data.failedAttempts,
        ])),
        "resolvedAt": resolved_at.isoformat(),
        "durationMinutes": duration,
        "memoryRetained": False,
        "memoryRetentionRequested": data.retainToMemory,
        "memoryRetentionStatus": (
            "pending" if data.retainToMemory else "not_requested"
        ),
    })

    add_event(
        incident,
        "resolution",
        "Responder confirmed incident resolution",
    )

    if data.generatePostmortem:
        incident["postmortem"] = {
            "id": f"PM-{incident_id}",
            "incidentId": incident_id,
            "title": f"Postmortem: {incident['title']}",
            "serviceName": incident["serviceName"],
            "severity": incident["severity"],
            "createdAt": now(),
            "durationMinutes": duration,
            "summary": incident["resolutionNotes"],
            "rootCause": incident["confirmedRootCause"],
            "customerImpact": incident["businessImpact"],
            "whatWorked": actions,
            "whatFailed": incident["failedAttempts"],
            "actionItems": [],
        }

    record.payload = incident
    db.commit()

    if data.retainToMemory:
        incident = save_verified_memory(incident_id, db)

    response = {"incident": incident}

    if incident.get("memoryRecord"):
        response["createdMemory"] = incident["memoryRecord"]

    if incident.get("postmortem"):
        response["createdReport"] = incident["postmortem"]

    return response


# ==========================================
# RETRY FAILED MEMORY RETENTION
# ==========================================

@router.post("/incidents/{incident_id}/retain")
def retry_retention(
    incident_id: str,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    return save_verified_memory(incident_id, db)


# ==========================================
# LIST VERIFIED MEMORIES
# ==========================================

@router.get("/memories")
def list_memories(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    records = db.scalars(select(IncidentModel)).all()

    return [
        record.payload["memoryRecord"]
        for record in records
        if record.payload.get("memoryRetained")
        and record.payload.get("memoryRecord")
    ]