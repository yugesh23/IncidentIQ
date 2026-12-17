"""
Secure administrator initialization CLI for IncidentIQ.

Reads credentials interactively via getpass or from a specified environment
variable without embedding any hardcoded passwords in source code.

Examples:
    python init_admin.py --email admin@example.com --name "Platform Admin"
    python init_admin.py --email admin@example.com --name "Platform Admin" --password-env ADMIN_PASSWORD
"""

import argparse
import getpass
import os
import sys
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select

from auth import EMAIL_PATTERN, hash_password, normalize_email
from database import SessionLocal
from models import UserModel


def resolve_password(password_env: str | None) -> str:
    if password_env:
        value = os.getenv(password_env, "")
        if not value:
            raise ValueError(
                f"Environment variable '{password_env}' is empty or unset."
            )
    else:
        first = getpass.getpass("Enter administrator password (min 12 chars): ")
        confirm = getpass.getpass("Confirm administrator password: ")
        if first != confirm:
            raise ValueError("Passwords do not match.")
        value = first

    if len(value) < 12:
        raise ValueError("Administrator password must be at least 12 characters.")
    return value


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Initialize an IncidentIQ Administrator account securely."
    )
    parser.add_argument("--email", required=True, help="Administrator email address")
    parser.add_argument("--name", required=True, help="Administrator full name")
    parser.add_argument(
        "--password-env",
        default=None,
        help="Optional environment variable name holding the password (avoids shell history).",
    )
    parser.add_argument(
        "--promote-existing",
        action="store_true",
        help="Promote an existing user with this email to Admin without resetting their password.",
    )
    args = parser.parse_args()

    email = normalize_email(args.email)
    if not EMAIL_PATTERN.match(email):
        print("Error: invalid email address format.", file=sys.stderr)
        return 1

    full_name = args.name.strip()
    if len(full_name) < 2:
        print("Error: full name must be at least 2 characters.", file=sys.stderr)
        return 1

    with SessionLocal() as db:
        existing = db.scalar(select(UserModel).where(UserModel.email == email))
        if existing is not None:
            if args.promote_existing:
                existing.role = "Admin"
                existing.is_active = True
                existing.full_name = full_name
                existing.updated_at = datetime.now(timezone.utc)
                db.commit()
                print(f"Promoted existing user '{email}' to Admin.")
                return 0
            print(
                f"Error: user '{email}' already exists. Pass --promote-existing to elevate role.",
                file=sys.stderr,
            )
            return 1

        try:
            password = resolve_password(args.password_env)
        except ValueError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1

        now = datetime.now(timezone.utc)
        admin = UserModel(
            id=f"USR-{uuid4().hex[:12].upper()}",
            email=email,
            full_name=full_name,
            password_hash=hash_password(password),
            role="Admin",
            is_active=True,
            created_at=now,
            updated_at=now,
        )
        db.add(admin)
        db.commit()
        print(f"Initialized Admin user '{email}' ({admin.id}).")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
