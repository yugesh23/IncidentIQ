from copy import deepcopy
from datetime import datetime, timezone
import sys
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import incidents as incidents_module  # noqa: E402
from auth import hash_password  # noqa: E402
from database import SessionLocal  # noqa: E402
from main import app  # noqa: E402
from models import IncidentModel, UserModel, WorkspaceModel  # noqa: E402

client = TestClient(app)


def create_user_and_headers(role: str) -> tuple[str, dict[str, str]]:
    uid = f"USR-E2E-{uuid4().hex[:10].upper()}"
    email = f"e2e-{uuid4().hex[:10]}@incidentiq.test"
    password = "E2ETestPassword!2026"
    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        db.add(
            UserModel(
                id=uid,
                email=email,
                full_name=f"E2E {role}",
                password_hash=hash_password(password),
                role=role,
                is_active=True,
                created_at=now,
                updated_at=now,
            )
        )
        db.commit()

    login = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200
    token = login.json()["accessToken"]
    return uid, {"Authorization": f"Bearer {token}"}


def cleanup(user_ids: list[str], incident_ids: list[str], saved_workspace: dict | None) -> None:
    with SessionLocal() as db:
        if incident_ids:
            db.query(IncidentModel).filter(IncidentModel.id.in_(incident_ids)).delete(
                synchronize_session=False
            )
        if user_ids:
            db.query(UserModel).filter(UserModel.id.in_(user_ids)).delete(
                synchronize_session=False
            )
        if saved_workspace is not None:
            ws = db.get(WorkspaceModel, "default")
            if ws is not None:
                ws.payload = saved_workspace
        db.commit()


def test_public_health_and_workspace_read_endpoints():
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["application"] == "IncidentIQ"

    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    user_ids: list[str] = []
    try:
        uid, headers = create_user_and_headers("Viewer")
        user_ids.append(uid)

        for path in [
            "/api/v1/workspace/state",
            "/api/v1/services",
            "/api/v1/analytics/summary",
            "/api/v1/integrations/health",
            "/api/v1/audit",
            "/api/v1/simulator/scenarios",
            "/api/v1/incidents",
            "/api/v1/memories",
        ]:
            resp = client.get(path, headers=headers)
            assert resp.status_code == 200, f"GET {path} failed: {resp.text}"
    finally:
        cleanup(user_ids, [], None)


def test_full_incident_comparison_resolution_and_postmortem_workflow(monkeypatch: pytest.MonkeyPatch):
    user_ids: list[str] = []
    incident_ids: list[str] = []
    saved_workspace: dict | None = None

    with SessionLocal() as db:
        ws = db.get(WorkspaceModel, "default")
        if ws is not None:
            saved_workspace = deepcopy(ws.payload)

    try:
        admin_id, admin_headers = create_user_and_headers("Admin")
        resp_id, resp_headers = create_user_and_headers("Responder")
        user_ids.extend([admin_id, resp_id])

        # Mock external Groq and Hindsight calls so existing Hindsight memory bank is preserved untouched
        def fake_recall(query: str):
            return [
                {
                    "memoryId": "MEM-MOCK-E2E",
                    "sourceIncidentId": "INC-HIST-001",
                    "text": '{"title":"Prior DB Pool Exhaustion","confirmedRootCause":"Sync external call inside TX","successfulActions":["Set PgBouncer idle timeout"],"failedAttempts":["Doubling HikariPool"]}',
                }
            ]

        def fake_analyze(incident: dict, memories: list[dict] | None = None):
            memories = memories or []
            used_ids = [m["memoryId"] for m in memories]
            return {
                "plainLanguageSummary": f"Analyzed {incident['serviceName']} ({'with memory' if used_ids else 'without memory'}).",
                "hypotheses": [
                    {
                        "title": "Connection pool exhaustion from slow downstream call",
                        "confidenceLabel": "High plausibility" if used_ids else "Moderate plausibility",
                        "reasoning": "Observed connection timeout waiting for pool.",
                        "supportingLogs": [l["message"] for l in incident.get("logs", [])[:1]],
                        "missingInformation": ["Current DB lock tree"],
                        "contradictoryEvidence": ["CPU below 40%"],
                    }
                ],
                "diagnosticChecks": ["Inspect pg_stat_activity idle_in_transaction"],
                "recommendations": [
                    {
                        "title": "Apply idle-in-transaction timeout",
                        "commandOrProcedure": "SET idle_in_transaction_session_timeout = '5s';",
                        "safetyNote": "Verify active transactions before applying.",
                        "risks": ["Aborts long idle transactions"],
                    }
                ],
                "usedMemoryIds": used_ids,
                "memoryInfluence": (
                    "Recalled MEM-MOCK-E2E and prioritized PgBouncer timeout while avoiding pool doubling."
                    if used_ids
                    else "No historical memory was cited in this investigation."
                ),
            }

        monkeypatch.setattr(incidents_module, "recall_incident_memories", fake_recall)
        monkeypatch.setattr(incidents_module, "analyze_incident", fake_analyze)

        # 1. Trigger two separate fresh simulator incidents for Memory OFF vs ON comparison
        off_trig = client.post(
            "/api/v1/simulator/trigger",
            headers=resp_headers,
            json={"scenarioId": "sim-db-pool", "useVariantSymptoms": False},
        )
        on_trig = client.post(
            "/api/v1/simulator/trigger",
            headers=resp_headers,
            json={"scenarioId": "sim-db-pool", "useVariantSymptoms": False},
        )
        assert off_trig.status_code == 201
        assert on_trig.status_code == 201
        off_id = off_trig.json()["id"]
        on_id = on_trig.json()["id"]
        assert off_id != on_id
        incident_ids.extend([off_id, on_id])

        # 2. Run Memory OFF then Memory ON on separate fresh incidents
        off_inv = client.post(
            f"/api/v1/incidents/{off_id}/investigate",
            headers=resp_headers,
            json={"memoryEnabled": False},
        )
        on_inv = client.post(
            f"/api/v1/incidents/{on_id}/investigate",
            headers=resp_headers,
            json={"memoryEnabled": True},
        )
        assert off_inv.status_code == 200
        assert on_inv.status_code == 200

        off_data = off_inv.json()
        on_data = on_inv.json()
        assert off_data["investigationMemoryEnabled"] is False
        assert off_data["usedMemoryIds"] == []
        assert off_data["recalledMemories"] == []
        assert on_data["investigationMemoryEnabled"] is True
        assert on_data["usedMemoryIds"] == ["MEM-MOCK-E2E"]
        assert len(on_data["recalledMemories"]) == 1
        assert isinstance(on_data["investigationDurationMs"], int)

        # 3. Record failed attempt, add note, approve hypothesis, toggle step
        attempt_resp = client.post(
            f"/api/v1/incidents/{on_id}/attempts",
            headers=resp_headers,
            json={"attempt": "Restarted service pods — pool saturated again"},
        )
        assert attempt_resp.status_code == 200
        assert len(attempt_resp.json()["failedAttempts"]) == 1

        note_resp = client.post(
            f"/api/v1/incidents/{on_id}/notes",
            headers=resp_headers,
            json={"note": "Confirmed idle sessions in pg_stat_activity"},
        )
        assert note_resp.status_code == 200

        hyp_id = on_data["hypotheses"][0]["id"]
        hyp_resp = client.patch(
            f"/api/v1/incidents/{on_id}/hypotheses/{hyp_id}",
            headers=resp_headers,
            json={"status": "approved"},
        )
        assert hyp_resp.status_code == 200
        assert hyp_resp.json()["hypotheses"][0]["status"] == "approved"

        step_id = on_data["recommendedSteps"][0]["id"]
        step_resp = client.post(
            f"/api/v1/incidents/{on_id}/steps/{step_id}/toggle",
            headers=resp_headers,
        )
        assert step_resp.status_code == 200
        assert step_resp.json()["recommendedSteps"][0]["completed"] is True

        # 4. Human-confirmed resolution + Postmortem generation (retainToMemory=False keeps cloud bank clean)
        resolve_resp = client.post(
            f"/api/v1/incidents/{on_id}/resolve",
            headers=resp_headers,
            json={
                "incidentId": on_id,
                "confirmedRootCause": "External tax HTTP call held Postgres transactions open",
                "resolutionNotes": "Applied 5s idle_in_transaction_session_timeout; error rate < 0.2%.",
                "successfulActions": ["Apply idle-in-transaction timeout"],
                "failedAttempts": [],
                "retainToMemory": False,
                "generatePostmortem": True,
            },
        )
        assert resolve_resp.status_code == 200, resolve_resp.text
        resolved = resolve_resp.json()
        assert resolved["incident"]["status"] == "Resolved"
        assert resolved["createdReport"]["id"] == f"PM-{on_id}"

        # 5. Edit generated Postmortem report
        pm_id = resolved["createdReport"]["id"]
        pm_patch = client.patch(
            f"/api/v1/reports/{pm_id}",
            headers=resp_headers,
            json={"customerImpact": "Checkout latency elevated for 6 minutes during test"},
        )
        assert pm_patch.status_code == 200
        assert "6 minutes" in pm_patch.json()["customerImpact"]

        # 6. Admin delete of unretained test incidents
        assert client.delete(f"/api/v1/incidents/{off_id}", headers=admin_headers).status_code in (200, 204)
        assert client.delete(f"/api/v1/incidents/{on_id}", headers=admin_headers).status_code in (200, 204)
        incident_ids.clear()
    finally:
        cleanup(user_ids, incident_ids, saved_workspace)
