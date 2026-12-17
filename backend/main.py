from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from auth import router as auth_router
from incidents import router as incidents_router
from workflow import router as workflow_router
from workspace import router as workspace_router


# ==========================================
# APPLICATION CONFIGURATION
# ==========================================

app = FastAPI(
    title="IncidentIQ API",
    description="Memory-powered AI incident response platform",
    version="1.0.0",
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# REGISTER API ROUTERS
# ==========================================

# Authentication and RBAC user management
app.include_router(auth_router)

# Incident CRUD and AI investigations
app.include_router(incidents_router)

# Human confirmation and Hindsight memory
app.include_router(workflow_router)

# Workspace, analytics and service management
app.include_router(workspace_router)


# ==========================================
# SYSTEM ROOT ENDPOINT
# ==========================================

@app.get("/", tags=["System"])
def root():
    return {
        "application": "IncidentIQ",
        "status": "running",
        "version": "1.0.0",
    }


# ==========================================
# BACKEND HEALTH CHECK
# ==========================================

@app.get("/api/v1/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "backend": "online",
    }