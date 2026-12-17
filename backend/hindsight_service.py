import os
import json

from dotenv import load_dotenv
from hindsight_client import Hindsight

load_dotenv()


def get_bank_id():
    return os.environ["HINDSIGHT_BANK_ID"]


def get_client():
    return Hindsight(
        base_url=os.environ["HINDSIGHT_BASE_URL"],
        api_key=os.environ["HINDSIGHT_API_KEY"],
        timeout=45.0,
    )


# ==========================================
# RETAIN - SAVE VERIFIED EXPERIENCE
# ==========================================

def retain_verified_incident(incident: dict):

    if incident.get("status") != "Resolved":
        raise ValueError("Only resolved incidents can be retained")

    if not incident.get("confirmedRootCause"):
        raise ValueError("Confirmed root cause is required")

    if not incident.get("resolutionNotes"):
        raise ValueError("Recovery confirmation is required")

    memory_id = f"MEM-{incident['id']}"

    memory = {
        "memoryId": memory_id,
        "incidentId": incident["id"],
        "title": incident["title"],
        "serviceName": incident["serviceName"],
        "severity": incident["severity"],
        "observedSymptoms": incident["summary"],
        "confirmedRootCause": incident["confirmedRootCause"],
        "verifiedOutcome": incident["resolutionNotes"],
        "successfulActions": incident.get("successfulActions", []),
        "failedAttempts": incident.get("failedAttempts", []),
        "resolvedAt": incident.get("resolvedAt"),
        "environment": "Synthetic demonstration",
    }

    with get_client() as client:
        client.retain(
            bank_id=get_bank_id(),
            document_id=memory_id,
            content=json.dumps(memory),
            context="Human-confirmed synthetic SRE incident resolution",
            metadata={
                "incident_id": incident["id"],
                "memory_id": memory_id,
                "verified": "true",
                "service": incident["serviceName"],
                "environment": "demo",
            },
            retain_async=False,
        )

    return memory_id


# ==========================================
# RECALL - FIND RELEVANT EXPERIENCE
# ==========================================

def recall_incident_memories(query: str):

    with get_client() as client:
        result = client.recall(
            bank_id=get_bank_id(),
            query=query,
        )

        memories = []

        for item in result.results:
            metadata = getattr(item, "metadata", None) or {}

            if metadata.get("verified") != "true":
                continue

            if not metadata.get("memory_id"):
                continue

            memories.append({
                "memoryId": metadata["memory_id"],
                "sourceIncidentId": metadata.get("incident_id"),
                "text": item.text,
            })

        return memories[:10]


# ==========================================
# REFLECT - GENERATE HISTORICAL INSIGHTS
# ==========================================

def reflect_on_incidents(query: str):

    with get_client() as client:
        result = client.reflect(
            bank_id=get_bank_id(),
            query=(
                "Analyze previously verified synthetic incident "
                "resolutions. Identify recurring patterns, "
                "successful approaches and failed attempts. "
                "Distinguish evidence from inference. "
                + query
            ),
        )

        return result.text