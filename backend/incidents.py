import logging

from datetime import datetime, timezone
from time import perf_counter
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth import require_admin, require_authenticated, require_responder
from database import get_db
from models import IncidentModel, UserModel
from schemas import (
    IncidentCreate,
    IncidentUpdate,
    InvestigationRequest,
)

from groq_service import analyze_incident
from hindsight_service import recall_incident_memories


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/incidents",
    tags=["Incident Management"],
)


# ==========================================
# UTILITY FUNCTIONS
# ==========================================

def now():
    return datetime.now(timezone.utc).isoformat()


def get_record(
    incident_id: str,
    db: Session,
    lock: bool = False,
):
    query = select(IncidentModel).where(
        IncidentModel.id == incident_id
    )

    if lock:
        query = query.with_for_update()

    record = db.scalar(
        query.execution_options(populate_existing=True)
    )

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found",
        )

    return record


# ==========================================
# LIST ALL INCIDENTS
# ==========================================

@router.get("")
def list_incidents(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    records = db.scalars(
        select(IncidentModel).order_by(
            IncidentModel.created_at.desc()
        )
    ).all()

    return [record.payload for record in records]


# ==========================================
# GET SINGLE INCIDENT
# ==========================================

@router.get("/{incident_id}")
def get_incident(
    incident_id: str,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    return get_record(incident_id, db).payload


# ==========================================
# CREATE INCIDENT
# ==========================================

@router.post("", status_code=201)
def create_incident(
    data: IncidentCreate,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    incident_id = f"INC-{uuid4().hex[:12].upper()}"
    timestamp = now()

    logs = []

    if data.initialLogMessage:
        logs.append({
            "id": str(uuid4()),
            "timestamp": timestamp,
            "level": "INFO",
            "source": data.serviceName,
            "message": data.initialLogMessage,
        })

    incident = {
        "id": incident_id,
        "title": data.title,
        "summary": data.summary,
        "serviceId": data.serviceName.lower().replace(" ", "-"),
        "serviceName": data.serviceName,
        "severity": data.severity,
        "status": "Detected",
        "assignedResponder": data.assignedResponder,
        "createdAt": timestamp,
        "updatedAt": timestamp,
        "resolvedAt": None,
        "durationMinutes": None,
        "businessImpact": data.businessImpact,
        "logs": logs,
        "metrics": [],
        "timeline": [{
            "id": str(uuid4()),
            "timestamp": timestamp,
            "actor": data.assignedResponder,
            "type": "detection",
            "summary": "Incident created",
        }],
        "hypotheses": [],
        "diagnosticChecks": [],
        "recommendedSteps": [],
        "relatedMemoryIds": [],
        "usedMemoryIds": [],
        "recalledMemories": [],
        "memoryInfluence": "",
        "responderNotes": [],
        "resolutionNotes": "",
        "confirmedRootCause": "",
        "failedAttempts": [],
        "successfulActions": [],
        "plainLanguageSummary": "",
        "memoryRetained": False,
        "memoryAssisted": False,
        "investigationRunCount": 0,
        "investigationMemoryEnabled": False,
        "investigationDurationMs": None,
        "scenarioId": data.scenarioId,
    }

    record = IncidentModel(
        id=incident_id,
        payload=incident,
    )

    db.add(record)
    db.commit()

    return incident


# ==========================================
# UPDATE INCIDENT
# ==========================================

@router.patch("/{incident_id}")
def update_incident(
    incident_id: str,
    data: IncidentUpdate,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_record(incident_id, db, lock=True)

    changes = data.model_dump(exclude_unset=True)

    if any(value is None for value in changes.values()):
        raise HTTPException(
            status_code=422,
            detail="Fields cannot be null",
        )

    if record.payload["status"] == "Resolved":
        raise HTTPException(
            status_code=400,
            detail="Resolved incidents cannot be modified here",
        )

    if changes.get("status") == "Resolved":
        raise HTTPException(
            status_code=400,
            detail="Use the verified resolution workflow",
        )

    timestamp = now()

    incident = {
        **record.payload,
        **changes,
        "updatedAt": timestamp,
    }

    incident["timeline"] = [
        *incident.get("timeline", []),
        {
            "id": str(uuid4()),
            "timestamp": timestamp,
            "actor": incident["assignedResponder"],
            "type": "note",
            "summary": "Incident details updated",
        },
    ]

    record.payload = incident
    db.commit()

    return incident


# ==========================================
# DELETE INCIDENT
# ==========================================

@router.delete("/{incident_id}")
def delete_incident(
    incident_id: str,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_admin),
):
    record = get_record(incident_id, db, lock=True)

    # Prevent deletion of incidents with retained or pending memory.
    if (
        record.payload.get("memoryRetained")
        or record.payload.get("memoryRetentionRequested")
    ):
        raise HTTPException(
            status_code=409,
            detail=(
                "Incident has associated or pending memory. "
                "Use a coordinated memory deletion workflow."
            ),
        )

    db.delete(record)
    db.commit()

    return None


# ==========================================
# AI INVESTIGATION - GROQ + HINDSIGHT
# ==========================================

@router.post("/{incident_id}/investigate")
def investigate_incident(
    incident_id: str,
    data: InvestigationRequest,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_record(incident_id, db)
    incident = dict(record.payload)

    if incident["status"] == "Resolved":
        raise HTTPException(
            status_code=400,
            detail="Incident is already resolved",
        )

    # Release database transaction before external API calls.
    db.rollback()

    started = perf_counter()
    memories = []
    recall_duration_ms = 0

    # ======================================
    # STAGE 1: HINDSIGHT MEMORY RECALL
    # ======================================

    if data.memoryEnabled:

        recall_started = perf_counter()

        query = (
            f"{incident['serviceName']} "
            f"{incident['title']} "
            f"{incident['summary']} "
            "previous successful resolutions and failed attempts"
        )

        try:
            memories = recall_incident_memories(query)

            memories = [
                memory
                for memory in memories
                if memory.get("sourceIncidentId") != incident_id
            ]

        except Exception as exc:
            logger.warning(
                "Hindsight recall failed: %s",
                type(exc).__name__,
            )

            raise HTTPException(
                status_code=503,
                detail="Historical memory retrieval failed",
            ) from exc

        recall_duration_ms = round(
            (perf_counter() - recall_started) * 1000
        )

    # ======================================
    # STAGE 2: GROQ AI REASONING
    # ======================================

    ai_started = perf_counter()

    try:
        result = analyze_incident(
            incident,
            memories,
        )

    except Exception as exc:
        logger.warning(
            "AI investigation failed: %s",
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=502,
            detail="AI investigation failed. Check Groq configuration.",
        ) from exc

    ai_duration_ms = round(
        (perf_counter() - ai_started) * 1000
    )

    investigation_duration_ms = round(
        (perf_counter() - started) * 1000
    )

    # ======================================
    # STAGE 3: CONCURRENT UPDATE PROTECTION
    # ======================================

    record = get_record(
        incident_id,
        db,
        lock=True,
    )

    if record.payload.get("updatedAt") != incident.get("updatedAt"):
        raise HTTPException(
            status_code=409,
            detail="Incident changed during investigation. Retry.",
        )

    timestamp = now()

    # ======================================
    # STAGE 4: STRUCTURED HYPOTHESES
    # ======================================

    incident["hypotheses"] = [
        {
            **hypothesis,
            "id": str(uuid4()),
            "rank": index + 1,
            "status": "unverified",
        }
        for index, hypothesis in enumerate(
            result["hypotheses"]
        )
    ]

    # ======================================
    # STAGE 5: AI RECOMMENDATIONS
    # ======================================

    incident["recommendedSteps"] = [
        {
            **recommendation,
            "id": str(uuid4()),
            "order": index + 1,
            "completed": False,
        }
        for index, recommendation in enumerate(
            result["recommendations"]
        )
    ]

    incident["plainLanguageSummary"] = result[
        "plainLanguageSummary"
    ]

    incident["diagnosticChecks"] = result[
        "diagnosticChecks"
    ]

    # ======================================
    # STAGE 6: MEMORY ATTRIBUTION
    # ======================================

    incident["relatedMemoryIds"] = list(dict.fromkeys(
        memory["memoryId"]
        for memory in memories
    ))

    incident["usedMemoryIds"] = result["usedMemoryIds"]

    incident["recalledMemories"] = memories

    incident["memoryInfluence"] = result[
        "memoryInfluence"
    ]

    incident["memoryAssisted"] = bool(
        result["usedMemoryIds"]
    )

    incident["investigationMemoryEnabled"] = (
        data.memoryEnabled
    )

    # ======================================
    # STAGE 7: REAL PERFORMANCE METRICS
    # ======================================

    incident["investigationDurationMs"] = (
        investigation_duration_ms
    )

    incident["memoryRecallDurationMs"] = (
        recall_duration_ms
    )

    incident["aiReasoningDurationMs"] = (
        ai_duration_ms
    )

    incident["investigationRunCount"] = (
        incident.get("investigationRunCount", 0) + 1
    )

    incident["status"] = "Investigating"
    incident["updatedAt"] = timestamp

    # ======================================
    # STAGE 8: INVESTIGATION TIMELINE
    # ======================================

    timeline = list(incident.get("timeline", []))

    if data.memoryEnabled:
        timeline.append({
            "id": str(uuid4()),
            "timestamp": timestamp,
            "actor": "Hindsight Cloud",
            "type": "memory",
            "summary": (
                f"Retrieved {len(memories)} memory facts "
                f"from {len(incident['relatedMemoryIds'])} "
                "historical memory records"
            ),
        })

    mode = (
        "with historical memory"
        if incident["memoryAssisted"]
        else "without cited memory"
    )

    timeline.append({
        "id": str(uuid4()),
        "timestamp": timestamp,
        "actor": "IncidentIQ AI",
        "type": "investigation",
        "summary": (
            f"AI investigation completed {mode} "
            f"in {investigation_duration_ms} ms"
        ),
    })

    incident["timeline"] = timeline

    # ======================================
    # STAGE 9: PERSIST RESULTS
    # ======================================

    record.payload = incident
    db.commit()

    return incident