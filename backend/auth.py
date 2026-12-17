import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from uuid import uuid4

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from models import UserModel

load_dotenv(Path(__file__).parent / ".env")

RoleType = Literal["Admin", "Responder", "Viewer"]
VALID_ROLES: tuple[RoleType, ...] = ("Admin", "Responder", "Viewer")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

password_hasher = PasswordHasher()
bearer_scheme = HTTPBearer(auto_error=False)


def get_jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET_KEY", "").strip()
    if len(secret) < 16:
        raise RuntimeError(
            "JWT_SECRET_KEY is not configured or shorter than 16 characters"
        )
    return secret


def get_jwt_algorithm() -> str:
    return os.getenv("JWT_ALGORITHM", "HS256").strip() or "HS256"


def get_access_token_expire_minutes() -> int:
    raw = os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60").strip()
    try:
        minutes = int(raw)
        return max(1, minutes)
    except ValueError:
        return 60


def hash_password(plain_password: str) -> str:
    return password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def normalize_email(email: str) -> str:
    return email.strip().lower()


def serialize_user(user: UserModel) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "fullName": user.full_name,
        "role": user.role,
        "isActive": user.is_active,
        "createdAt": user.created_at.isoformat(),
    }


def create_access_token(user: UserModel) -> tuple[str, int]:
    minutes = get_access_token_expire_minutes()
    expires_delta = timedelta(minutes=minutes)
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user.id,
        "email": user.email,
        "role": user.role,
        "name": user.full_name,
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
    }
    token = jwt.encode(payload, get_jwt_secret(), algorithm=get_jwt_algorithm())
    return token, int(expires_delta.total_seconds())


def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(
            token,
            get_jwt_secret(),
            algorithms=[get_jwt_algorithm()],
        )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if not payload.get("sub") or payload.get("role") not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return payload


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> UserModel:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(credentials.credentials)
    user = db.get(UserModel, payload["sub"])

    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


def require_roles(*allowed_roles: RoleType):
    def role_dependency(
        current_user: UserModel = Depends(get_current_user),
    ) -> UserModel:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "Insufficient permissions for this action. "
                    f"Required role: {' or '.join(allowed_roles)}."
                ),
            )
        return current_user

    return role_dependency


require_authenticated = require_roles("Admin", "Responder", "Viewer")
require_responder = require_roles("Admin", "Responder")
require_admin = require_roles("Admin")


# ==========================================
# SCHEMAS & ROUTER
# ==========================================


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: str = Field(min_length=5, max_length=255)
    fullName: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized = normalize_email(value)
        if not EMAIL_PATTERN.match(normalized):
            raise ValueError("Invalid email address")
        return normalized


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized = normalize_email(value)
        if not EMAIL_PATTERN.match(normalized):
            raise ValueError("Invalid email address")
        return normalized


class UpdateUserRoleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: RoleType


router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"],
)


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(
    data: RegisterRequest,
    db: Session = Depends(get_db),
):
    existing = db.scalar(
        select(UserModel).where(UserModel.email == data.email)
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    now = datetime.now(timezone.utc)
    user = UserModel(
        id=f"USR-{uuid4().hex[:12].upper()}",
        email=data.email,
        full_name=data.fullName,
        password_hash=hash_password(data.password),
        # Public registration always assigns Viewer (least privilege).
        role="Viewer",
        is_active=True,
        created_at=now,
        updated_at=now,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    token, expires_in = create_access_token(user)
    return {
        "accessToken": token,
        "tokenType": "bearer",
        "expiresInSeconds": expires_in,
        "user": serialize_user(user),
    }


@router.post("/login")
def login_user(
    data: LoginRequest,
    db: Session = Depends(get_db),
):
    user = db.scalar(
        select(UserModel).where(UserModel.email == data.email)
    )

    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if password_hasher.check_needs_rehash(user.password_hash):
        user.password_hash = hash_password(data.password)
        user.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(user)

    token, expires_in = create_access_token(user)
    return {
        "accessToken": token,
        "tokenType": "bearer",
        "expiresInSeconds": expires_in,
        "user": serialize_user(user),
    }


@router.get("/me")
def get_me(current_user: UserModel = Depends(get_current_user)):
    return serialize_user(current_user)


@router.get("/users")
def list_users(
    _admin: UserModel = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.scalars(
        select(UserModel).order_by(UserModel.created_at.desc())
    ).all()
    return [serialize_user(user) for user in users]


@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: str,
    data: UpdateUserRoleRequest,
    admin_user: UserModel = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(UserModel, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    if user.role == "Admin" and data.role != "Admin":
        active_admins = db.scalar(
            select(func.count())
            .select_from(UserModel)
            .where(UserModel.role == "Admin", UserModel.is_active.is_(True))
        )
        if (active_admins or 0) <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote the last active administrator",
            )

    if user.id == admin_user.id and data.role != "Admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot demote their own active session role",
        )

    user.role = data.role
    user.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)
    return serialize_user(user)
