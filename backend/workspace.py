import json
from copy import deepcopy
from pathlib import Path

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth import require_admin, require_authenticated, require_responder
from database import get_db
from models import IncidentModel, UserModel


router = APIRouter(
    prefix="/api/v1",
    tags=["Workspace and Analytics"],
)


SEED_PATH = Path(__file__).parent / "seed_data.json"


def load_configuration():
    with SEED_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def load_incidents(db):
    records = db.scalars(
        select(IncidentModel).order_by(
            IncidentModel.created_at.desc()
        )
    ).all()

    return [deepcopy(record.payload) for record in records]


def build_services(incidents, configuration):
    services = deepcopy(configuration["services"])

    for service in services:

        matching = [
            incident
            for incident in incidents
            if incident["serviceName"] == service["name"]
            and incident["status"] != "Resolved"
        ]

        service["activeIncidents"] = len(matching)

        if any(item["severity"] == "P1" for item in matching):
            service["health"] = "Outage"

        elif matching:
            service["health"] = "Degraded"

        else:
            service["health"] = "Healthy"

        service["telemetrySource"] = "Synthetic configuration"

    return services


def build_activity(incidents):
    activity = []

    for incident in incidents:
        for event in incident.get("timeline", []):

            event_type = event.get("type")

            category = (
                event_type
                if event_type in ["investigation", "memory"]
                else "incident"
            )

            activity.append({
                "id": event["id"],
                "timestamp": event["timestamp"],
                "actor": event["actor"],
                "category": category,
                "action": event["summary"],
                "targetId": incident["id"],
                "targetLabel": incident["title"],
            })

    return sorted(
        activity,
        key=lambda event: event["timestamp"],
        reverse=True,
    )


def build_alerts(incidents):
    return [
        {
            "id": f"ALERT-{incident['id']}",
            "title": incident["title"],
            "serviceId": incident["serviceId"],
            "serviceName": incident["serviceName"],
            "severity": incident["severity"],
            "status": (
                "Resolved"
                if incident["status"] == "Resolved"
                else "Firing"
            ),
            "metricCondition": incident["summary"],
            "triggeredAt": incident["createdAt"],
            "linkedIncidentId": incident["id"],
        }
        for incident in incidents
    ]


def build_integrations(incidents, configuration):
    integrations = deepcopy(configuration["integrations"])

    ai_checks = [
        incident
        for incident in incidents
        if incident.get("investigationRunCount", 0) > 0
    ]

    memory_checks = [
        incident
        for incident in incidents
        if incident.get("memoryRetained")
        or incident.get("recalledMemories")
    ]

    for integration in integrations:

        category = integration["category"]

        if category in ["Backend API", "Database"]:
            integration["status"] = "Connected"
            integration["readinessNote"] = (
                "Workspace database request succeeded."
            )
            integration["isSimulated"] = False

        elif category == "AI Inference":
            integration["status"] = (
                "Connected" if ai_checks else "Disconnected"
            )
            integration["readinessNote"] = (
                "Based on stored successful investigations; "
                "not a real-time provider health check."
            )
            integration["isSimulated"] = False

            if ai_checks:
                integration["lastSync"] = max(
                    item["updatedAt"] for item in ai_checks
                )

        elif category == "Persistent Memory":
            integration["status"] = (
                "Connected" if memory_checks else "Disconnected"
            )
            integration["readinessNote"] = (
                "Based on stored successful Hindsight activity; "
                "not a real-time provider health check."
            )
            integration["isSimulated"] = False

            if memory_checks:
                integration["lastSync"] = max(
                    item["updatedAt"] for item in memory_checks
                )

        else:
            integration["status"] = "Simulated Local"
            integration["readinessNote"] = (
                "Live infrastructure monitoring is not connected."
            )
            integration["isSimulated"] = True

    return integrations


def build_workspace(db):
    configuration = load_configuration()
    incidents = load_incidents(db)

    # Match frontend service IDs using service names.
    service_ids = {
        service["name"]: service["id"]
        for service in configuration["services"]
    }

    for incident in incidents:
        incident["serviceId"] = service_ids.get(
            incident["serviceName"],
            incident["serviceId"],
        )

    memories = [
        incident["memoryRecord"]
        for incident in incidents
        if incident.get("memoryRetained")
        and incident.get("memoryRecord")
    ]

    reports = [
        incident["postmortem"]
        for incident in incidents
        if incident.get("postmortem")
    ]

    playbooks = deepcopy(configuration["playbooks"])

    for playbook in playbooks:
        playbook["linkedMemoryCount"] = 0

    return {
        "incidents": incidents,
        "memories": memories,
        "reflectPatterns": [],
        "services": build_services(incidents, configuration),
        "alerts": build_alerts(incidents),
        "playbooks": playbooks,
        "playbookStepOutcomes": {},
        "reports": reports,
        "activity": build_activity(incidents),
        "integrations": build_integrations(
            incidents,
            configuration,
        ),
        "settings": configuration["settings"],
        "demoLab": configuration["demoLab"],
    }


# ==========================================
# COMPLETE WORKSPACE STATE
# ==========================================

@router.get("/workspace/state")
def get_workspace_state(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    return build_workspace(db)


# ==========================================
# SERVICE MANAGEMENT
# ==========================================

@router.get("/services")
def list_services(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    return build_workspace(db)["services"]


# ==========================================
# ANALYTICS
# ==========================================

@router.get("/analytics/summary")
def analytics_summary(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    incidents = load_incidents(db)

    active = [
        incident
        for incident in incidents
        if incident["status"] != "Resolved"
    ]

    resolved = [
        incident
        for incident in incidents
        if incident["status"] == "Resolved"
    ]

    durations = [
        incident["durationMinutes"]
        for incident in resolved
        if incident.get("durationMinutes") is not None
    ]

    average = (
        round(sum(durations) / len(durations), 2)
        if durations
        else 0
    )

    return {
        "totalIncidents": len(incidents),
        "activeIncidents": len(active),
        "criticalIncidents": sum(
            incident["severity"] == "P1"
            for incident in active
        ),
        "resolvedIncidents": len(resolved),
        "averageResolutionMinutes": average,
        "memoryAssistedIncidents": sum(
            bool(incident.get("memoryAssisted"))
            for incident in incidents
        ),
        "verifiedMemoriesCount": sum(
            bool(incident.get("memoryRetained"))
            for incident in incidents
        ),
    }


# ==========================================
# INTEGRATION HEALTH
# ==========================================

@router.get("/integrations/health")
def integration_health(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    return build_workspace(db)["integrations"]


# ==========================================
# AUDIT LOG
# ==========================================

@router.get("/audit")
def audit_events(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_authenticated),
):
    return build_activity(load_incidents(db))


# ==========================================
# SIMULATOR SCENARIO CATALOG
# ==========================================

@router.get("/simulator/scenarios")
def simulator_scenarios(
    _user: UserModel = Depends(require_authenticated),
):
    return load_configuration()["scenarios"]


from datetime import datetime, timezone
from uuid import uuid4

from fastapi import Body, HTTPException
from sqlalchemy.dialects.postgresql import insert

from models import WorkspaceModel


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def workspace_defaults():
    config = load_configuration()

    return {
        "settings": deepcopy(config["settings"]),
        "demoLab": deepcopy(config["demoLab"]),
        "playbooks": deepcopy(config["playbooks"]),
        "playbookStepOutcomes": {},
        "alertStatuses": {},
        "integrationChecks": {},
    }


def get_workspace_record(db):

    db.execute(
        insert(WorkspaceModel)
        .values(
            id="default",
            payload=workspace_defaults()
        )
        .on_conflict_do_nothing(index_elements=["id"])
    )

    return db.scalar(
        select(WorkspaceModel)
        .where(WorkspaceModel.id == "default")
        .with_for_update()
    )


def save_workspace(db, record, state):
    record.payload = deepcopy(state)
    db.commit()


original_build_workspace = build_workspace


def build_workspace(db):

    result = original_build_workspace(db)

    record = db.get(WorkspaceModel, "default")

    state = (
        deepcopy(record.payload)
        if record
        else workspace_defaults()
    )

    result["settings"] = state["settings"]
    result["demoLab"] = state["demoLab"]
    result["playbooks"] = state["playbooks"]
    result["playbookStepOutcomes"] = state[
        "playbookStepOutcomes"
    ]

    for alert in result["alerts"]:
        if alert["status"] != "Resolved":
            alert["status"] = state[
                "alertStatuses"
            ].get(alert["id"], alert["status"])

    for integration in result["integrations"]:
        integration.update(
            state["integrationChecks"].get(
                integration["id"], {}
            )
        )

    return result


@router.patch("/settings")
def update_settings(
    patch: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_admin),
):
    record = get_workspace_record(db)
    state = deepcopy(record.payload)

    for key, value in patch.items():

        if key not in state["settings"]:
            raise HTTPException(422, "Unknown setting")

        if type(value) is not type(state["settings"][key]):
            raise HTTPException(422, "Invalid setting type")

        state["settings"][key] = value

    state["settings"]["requireHumanVerification"] = True

    save_workspace(db, record, state)

    return state["settings"]


@router.patch("/demo-lab")
def update_demo_lab(
    patch: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_workspace_record(db)
    state = deepcopy(record.payload)

    for key, value in patch.items():

        if key not in state["demoLab"]:
            raise HTTPException(422, "Unknown demo field")

        state["demoLab"][key] = value

    save_workspace(db, record, state)

    return state["demoLab"]


@router.post("/workspace/reset")
def reset_workspace(
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_admin),
):
    record = get_workspace_record(db)
    state = deepcopy(record.payload)

    # Preserve incidents and retained cloud memories.
    state["demoLab"] = workspace_defaults()["demoLab"]

    save_workspace(db, record, state)

    return build_workspace(db)


@router.patch("/alerts/{alert_id}")
def update_alert(
    alert_id: str,
    data: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    status = data.get("status")

    if status not in [
        "Firing",
        "Acknowledged",
        "Suppressed",
        "Resolved"
    ]:
        raise HTTPException(422, "Invalid alert status")

    record = get_workspace_record(db)
    state = deepcopy(record.payload)

    alert = next(
        (
            item for item in build_workspace(db)["alerts"]
            if item["id"] == alert_id
        ),
        None
    )

    if not alert:
        raise HTTPException(404, "Alert not found")

    if alert["status"] == "Resolved" and status != "Resolved":
        raise HTTPException(409, "Incident already resolved")

    state["alertStatuses"][alert_id] = status

    save_workspace(db, record, state)

    alert["status"] = status

    return alert


@router.post("/playbooks", status_code=201)
def create_playbook(
    data: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    fields = [
        "name",
        "serviceCategory",
        "severityScope",
        "triggerConditions",
        "diagnosticChecklist",
        "mitigationSteps",
        "recoveryVerification",
        "safetyConsiderations"
    ]

    if any(field not in data for field in fields):
        raise HTTPException(422, "Missing playbook fields")

    record = get_workspace_record(db)
    state = deepcopy(record.payload)

    playbook = {
        **{key: data[key] for key in fields},
        "id": f"PB-{uuid4().hex[:12].upper()}",
        "lastUpdated": utc_now(),
        "linkedMemoryCount": 0,
    }

    state["playbooks"].append(playbook)

    save_workspace(db, record, state)

    return playbook


@router.post("/playbooks/{playbook_id}/outcomes")
def record_playbook_outcome(
    playbook_id: str,
    data: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = get_workspace_record(db)
    state = deepcopy(record.payload)

    if not any(
        item["id"] == playbook_id
        for item in state["playbooks"]
    ):
        raise HTTPException(404, "Playbook not found")

    step = data.get("stepKey")
    outcome = data.get("outcome")

    if not isinstance(step, str) or not isinstance(outcome, str):
        raise HTTPException(422, "Invalid outcome")

    state["playbookStepOutcomes"][
        f"{playbook_id}:{step}"
    ] = outcome

    save_workspace(db, record, state)

    return None


def find_report(db, report_id):

    records = db.scalars(
        select(IncidentModel)
        .where(
            IncidentModel.payload["postmortem"]["id"]
            .astext == report_id
        )
        .with_for_update()
    ).all()

    if not records:
        raise HTTPException(404, "Report not found")

    return records[0]


@router.patch("/reports/{report_id}")
def update_report(
    report_id: str,
    patch: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = find_report(db, report_id)
    incident = deepcopy(record.payload)
    report = incident["postmortem"]

    allowed = ["summary", "rootCause", "customerImpact"]

    for key, value in patch.items():

        if key not in allowed or not isinstance(value, str):
            raise HTTPException(422, "Invalid report field")

        report[key] = value

    incident["updatedAt"] = utc_now()
    record.payload = incident
    db.commit()

    return report


@router.patch("/reports/{report_id}/actions/{action_id}")
def update_report_action(
    report_id: str,
    action_id: str,
    data: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    record = find_report(db, report_id)
    incident = deepcopy(record.payload)
    report = incident["postmortem"]

    status = data.get("status")

    if status not in ["Open", "In Progress", "Done"]:
        raise HTTPException(422, "Invalid action status")

    action = next(
        (
            item for item in report["actionItems"]
            if item["id"] == action_id
        ),
        None
    )

    if not action:
        raise HTTPException(404, "Action item not found")

    action["status"] = status

    incident["updatedAt"] = utc_now()
    record.payload = incident
    db.commit()

    return report


@router.post("/simulator/trigger", status_code=201)
def trigger_simulator(
    data: dict = Body(...),
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_responder),
):
    config = load_configuration()

    scenario = next(
        (
            item for item in config["scenarios"]
            if item["id"] == data.get("scenarioId")
        ),
        None
    )

    if not scenario:
        raise HTTPException(404, "Scenario not found")

    timestamp = utc_now()
    incident_id = f"INC-{uuid4().hex[:12].upper()}"

    variant = data.get("useVariantSymptoms", False)

    if not isinstance(variant, bool):
        raise HTTPException(422, "Invalid variant option")

    logs = deepcopy(
        scenario["variantLogs"]
        if variant
        else scenario["baseLogs"]
    )

    responder = build_workspace(db)["settings"][
        "defaultResponder"
    ]

    incident = {
        "id": incident_id,
        "title": scenario["title"],
        "summary": scenario["description"],
        "serviceId": scenario["serviceId"],
        "serviceName": scenario["serviceName"],
        "severity": scenario["severity"],
        "status": "Detected",
        "assignedResponder": responder,
        "createdAt": timestamp,
        "updatedAt": timestamp,
        "resolvedAt": None,
        "durationMinutes": None,
        "businessImpact": scenario["businessImpact"],
        "logs": logs,
        "metrics": deepcopy(scenario["metrics"]),
        "timeline": [{
            "id": str(uuid4()),
            "timestamp": timestamp,
            "actor": "Incident Simulator",
            "type": "detection",
            "summary": "Synthetic incident triggered"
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
        "scenarioId": scenario["id"],
        "isSimulated": True,
    }

    db.add(
        IncidentModel(
            id=incident_id,
            payload=incident
        )
    )

    db.commit()

    return incident


@router.post("/integrations/{integration_id}/check")
def check_integration(
    integration_id: str,
    db: Session = Depends(get_db),
    _user: UserModel = Depends(require_admin),
):
    from sqlalchemy import text
    from groq import Groq
    from hindsight_service import recall_incident_memories

    integration = next(
        (
            item for item in build_workspace(db)["integrations"]
            if item["id"] == integration_id
        ),
        None
    )

    if not integration:
        raise HTTPException(404, "Integration not found")

    db.rollback()

    category = integration["category"]

    status = "Connected"
    note = "Connection check succeeded."
    simulated = False

    try:

        if category == "AI Inference":
            with Groq(timeout=15, max_retries=0) as client:
                client.models.list()

        elif category == "Persistent Memory":
            recall_incident_memories(
                "Previous verified demo incident resolutions"
            )

        elif category == "Database":
            db.execute(text("SELECT 1"))

        elif category == "Backend API":
            note = "FastAPI endpoint is responding."

        else:
            status = "Simulated Local"
            note = "Live observability is not configured."
            simulated = True

    except Exception:
        db.rollback()
        status = "Disconnected"
        note = "Connection check failed. Check configuration."

    record = get_workspace_record(db)
    state = deepcopy(record.payload)

    check = {
        "status": status,
        "readinessNote": note,
        "lastSync": utc_now(),
        "isSimulated": simulated,
    }

    state["integrationChecks"][integration_id] = check

    save_workspace(db, record, state)

    return {**integration, **check}



# ==========================================
# HINDSIGHT REFLECT - HISTORICAL INTELLIGENCE
# ==========================================

from time import perf_counter
from pydantic import BaseModel, Field
from hindsight_service import reflect_on_incidents


class ReflectRequest(BaseModel):
    query: str = Field(min_length=3, max_length=2000)


@router.post("/memories/reflect")
def generate_memory_reflection(
    data: ReflectRequest,
    _user: UserModel = Depends(require_responder),
):

    started = perf_counter()

    try:
        reflection = reflect_on_incidents(data.query)

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Hindsight reflection failed."
        ) from exc

    return {
        "status": "success",
        "provider": "Hindsight Cloud",
        "query": data.query,
        "reflection": reflection,
        "generatedAt": utc_now(),
        "durationMs": round(
            (perf_counter() - started) * 1000
        ),
        "isSimulated": True,
    }