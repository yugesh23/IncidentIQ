import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

import jwt
import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from auth import (  # noqa: E402
    create_access_token,
    get_jwt_algorithm,
    get_jwt_secret,
    hash_password,
)
from database import SessionLocal  # noqa: E402
from main import app  # noqa: E402
from models import IncidentModel, UserModel  # noqa: E402

client = TestClient(app)


def create_test_user(role: str, password: str = "StrongTestPass!2026") -> tuple[str, str, str]:
    user_id = f"USR-TEST-{uuid4().hex[:10].upper()}"
    email = f"test-{uuid4().hex[:10]}@incidentiq.test"
    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        user = UserModel(
            id=user_id,
            email=email,
            full_name=f"Test {role}",
            password_hash=hash_password(password),
            role=role,
            is_active=True,
            created_at=now,
            updated_at=now,
        )
        db.add(user)
        db.commit()
    return user_id, email, password


def cleanup_users(user_ids: list[str]) -> None:
    if not user_ids:
        return
    with SessionLocal() as db:
        db.query(UserModel).filter(UserModel.id.in_(user_ids)).delete(synchronize_session=False)
        db.commit()


def cleanup_incidents(incident_ids: list[str]) -> None:
    if not incident_ids:
        return
    with SessionLocal() as db:
        db.query(IncidentModel).filter(IncidentModel.id.in_(incident_ids)).delete(synchronize_session=False)
        db.commit()


def auth_headers(email: str, password: str) -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["accessToken"]
    return {"Authorization": f"Bearer {token}"}


def test_unauthenticated_requests_return_401():
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/incidents").status_code == 401
    assert client.get("/api/v1/workspace/state").status_code == 401
    assert client.get("/api/v1/memories").status_code == 401
    assert client.post("/api/v1/incidents", json={}).status_code == 401
    assert client.patch("/api/v1/settings", json={}).status_code == 401


def test_public_registration_assigns_viewer_only_and_uses_argon2():
    created_users: list[str] = []
    email = f"viewer-{uuid4().hex[:10]}@incidentiq.test"
    password = "ViewerSecurePass!2026"

    try:
        # Attempt role escalation via extra field must be rejected by Pydantic extra="forbid"
        escalation = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "fullName": "Escalation Attempt",
                "password": password,
                "role": "Admin",
            },
        )
        assert escalation.status_code == 422

        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "fullName": "Public Viewer",
                "password": password,
            },
        )
        assert reg.status_code == 201, reg.text
        data = reg.json()
        assert data["user"]["role"] == "Viewer"
        assert data["user"]["email"] == email
        assert data["accessToken"]
        created_users.append(data["user"]["id"])

        # Confirm Argon2id hash stored in DB (not plaintext)
        with SessionLocal() as db:
            db_user = db.get(UserModel, data["user"]["id"])
            assert db_user is not None
            assert db_user.password_hash.startswith("$argon2")
            assert password not in db_user.password_hash

        # Duplicate registration -> 409
        dup = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "fullName": "Duplicate Viewer",
                "password": password,
            },
        )
        assert dup.status_code == 409
    finally:
        cleanup_users(created_users)


def test_invalid_credentials_and_expired_jwt_return_401():
    created_users: list[str] = []
    try:
        uid, email, password = create_test_user("Viewer")
        created_users.append(uid)

        # Wrong password -> 401
        bad_pw = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "WrongPassword!"},
        )
        assert bad_pw.status_code == 401

        # Non-existent email -> 401
        bad_email = client.post(
            "/api/v1/auth/login",
            json={"email": f"missing-{uuid4().hex[:8]}@incidentiq.test", "password": password},
        )
        assert bad_email.status_code == 401

        # Malformed token -> 401
        assert (
            client.get(
                "/api/v1/auth/me",
                headers={"Authorization": "Bearer invalid.jwt.token"},
            ).status_code
            == 401
        )

        # Expired token -> 401
        expired_payload = {
            "sub": uid,
            "email": email,
            "role": "Viewer",
            "iat": int((datetime.now(timezone.utc) - timedelta(hours=2)).timestamp()),
            "exp": int((datetime.now(timezone.utc) - timedelta(hours=1)).timestamp()),
        }
        expired_token = jwt.encode(
            expired_payload, get_jwt_secret(), algorithm=get_jwt_algorithm()
        )
        expired_resp = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        assert expired_resp.status_code == 401

        # Valid login -> /me returns user
        headers = auth_headers(email, password)
        me_resp = client.get("/api/v1/auth/me", headers=headers)
        assert me_resp.status_code == 200
        assert me_resp.json()["id"] == uid
        assert me_resp.json()["role"] == "Viewer"
    finally:
        cleanup_users(created_users)


def test_role_based_authorization_matrix():
    created_users: list[str] = []
    created_incidents: list[str] = []

    try:
        viewer_id, viewer_email, viewer_pw = create_test_user("Viewer")
        resp_id, resp_email, resp_pw = create_test_user("Responder")
        admin_id, admin_email, admin_pw = create_test_user("Admin")
        created_users.extend([viewer_id, resp_id, admin_id])

        viewer_headers = auth_headers(viewer_email, viewer_pw)
        responder_headers = auth_headers(resp_email, resp_pw)
        admin_headers = auth_headers(admin_email, admin_pw)

        # 1. Viewer: read allowed, writes & admin actions forbidden (403)
        assert client.get("/api/v1/incidents", headers=viewer_headers).status_code == 200
        assert client.get("/api/v1/workspace/state", headers=viewer_headers).status_code == 200
        assert client.get("/api/v1/memories", headers=viewer_headers).status_code == 200
        assert (
            client.post(
                "/api/v1/incidents",
                headers=viewer_headers,
                json={
                    "title": "Viewer blocked incident",
                    "summary": "Should return 403",
                    "serviceName": "checkout-service",
                    "severity": "P2",
                    "assignedResponder": "Test",
                    "businessImpact": "None",
                },
            ).status_code
            == 403
        )
        assert (
            client.post(
                "/api/v1/memories/reflect",
                headers=viewer_headers,
                json={"query": "Recurring failures"},
            ).status_code
            == 403
        )
        assert (
            client.get("/api/v1/auth/users", headers=viewer_headers).status_code == 403
        )

        # 2. Responder: incident create & update allowed, Admin actions forbidden (403)
        create_resp = client.post(
            "/api/v1/incidents",
            headers=responder_headers,
            json={
                "title": "Responder RBAC verification incident",
                "summary": "Created during RBAC test",
                "serviceName": "checkout-service",
                "severity": "P3",
                "assignedResponder": "Test Responder",
                "businessImpact": "Test impact",
            },
        )
        assert create_resp.status_code == 201, create_resp.text
        inc_id = create_resp.json()["id"]
        created_incidents.append(inc_id)

        patch_resp = client.patch(
            f"/api/v1/incidents/{inc_id}",
            headers=responder_headers,
            json={"severity": "P2"},
        )
        assert patch_resp.status_code == 200

        # Responder cannot delete incident or change settings or list users
        assert (
            client.delete(f"/api/v1/incidents/{inc_id}", headers=responder_headers).status_code
            == 403
        )
        assert (
            client.patch(
                "/api/v1/settings",
                headers=responder_headers,
                json={"compactDensity": True},
            ).status_code
            == 403
        )
        assert client.get("/api/v1/auth/users", headers=responder_headers).status_code == 403

        # 3. Admin: full access (list users, promote Viewer -> Responder, delete incident)
        users_resp = client.get("/api/v1/auth/users", headers=admin_headers)
        assert users_resp.status_code == 200

        promote_resp = client.patch(
            f"/api/v1/auth/users/{viewer_id}/role",
            headers=admin_headers,
            json={"role": "Responder"},
        )
        assert promote_resp.status_code == 200
        assert promote_resp.json()["role"] == "Responder"

        del_resp = client.delete(f"/api/v1/incidents/{inc_id}", headers=admin_headers)
        assert del_resp.status_code in (200, 204)
        created_incidents.remove(inc_id)
    finally:
        cleanup_incidents(created_incidents)
        cleanup_users(created_users)


def test_init_admin_cli_without_hardcoded_credentials(monkeypatch: pytest.MonkeyPatch):
    import init_admin

    email = f"cli-admin-{uuid4().hex[:10]}@incidentiq.test"
    monkeypatch.setenv("TEST_INIT_ADMIN_PW", "CliAdminSecure!2026")
    monkeypatch.setattr(
        sys,
        "argv",
        [
            "init_admin.py",
            "--email",
            email,
            "--name",
            "CLI Admin",
            "--password-env",
            "TEST_INIT_ADMIN_PW",
        ],
    )

    created_ids: list[str] = []
    try:
        rc = init_admin.main()
        assert rc == 0
        with SessionLocal() as db:
            user = db.query(UserModel).filter(UserModel.email == email).first()
            assert user is not None
            assert user.role == "Admin"
            created_ids.append(user.id)
            token, _ = create_access_token(user)
            assert token
    finally:
        cleanup_users(created_ids)
