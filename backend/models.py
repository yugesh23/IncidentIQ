from datetime import datetime, timezone

from sqlalchemy import DateTime, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class IncidentModel(Base):
    __tablename__ = "incidents"

    id: Mapped[str] = mapped_column(
        String(50), primary_key=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )

    payload: Mapped[dict] = mapped_column(
        JSONB, nullable=False
    )


class WorkspaceModel(Base):
    __tablename__ = "workspace_state"

    id: Mapped[str] = mapped_column(
        String(50), primary_key=True
    )

    payload: Mapped[dict] = mapped_column(
        JSONB, nullable=False
    )