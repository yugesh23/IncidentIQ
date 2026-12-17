from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


Severity = Literal["P1", "P2", "P3", "P4"]

IncidentStatus = Literal[
    "Detected",
    "Investigating",
    "Identified",
    "Mitigating",
    "Monitoring",
    "Resolved",
]


class IncidentCreate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    title: str = Field(min_length=3, max_length=250)
    summary: str = Field(min_length=1, max_length=10000)
    serviceName: str = Field(min_length=1, max_length=150)
    severity: Severity
    assignedResponder: str = Field(min_length=1, max_length=150)
    businessImpact: str = Field(max_length=5000)

    initialLogMessage: str | None = Field(
        default=None, max_length=20000
    )
    uploadedLogFilename: str | None = None
    scenarioId: str | None = None


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=3, max_length=250)
    summary: str | None = Field(default=None, min_length=1, max_length=10000)
    severity: Severity | None = None
    status: IncidentStatus | None = None
    assignedResponder: str | None = None
    businessImpact: str | None = None
    resolutionNotes: str | None = None


class InvestigationRequest(BaseModel):
    memoryEnabled: bool = True


class IncidentResolution(BaseModel):
    incidentId: str
    confirmedRootCause: str = Field(min_length=3, max_length=5000)
    resolutionNotes: str = Field(min_length=3, max_length=10000)
    successfulActions: list[str] = Field(default_factory=list)
    failedAttempts: list[str] = Field(default_factory=list)
    retainToMemory: bool = False
    generatePostmortem: bool = True