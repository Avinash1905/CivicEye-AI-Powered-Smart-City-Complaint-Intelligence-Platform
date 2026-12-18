"""FastAPI application entry point for CivicEye."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1 import admin, ai, analytics, auth, complaints, map as map_router, notifications, users, workers
from app.core.config import get_settings
from app.core.dependencies import check_rate_limit
from app.core.logging import setup_logging
from app.database.base import Base
from app.database.seed import seed_database
from app.database.session import SessionLocal, engine
import app.models  # noqa: F401

settings = get_settings()
logger = setup_logging(settings.debug)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database tables, upload directory, and demo seed data on startup."""
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    logger.info("CivicEye backend initialized (%s)", settings.app_env)
    yield


app = FastAPI(
    title="CivicEye API",
    description="AI-Powered Smart City Complaint Intelligence Platform",
    version="1.0.0",
    lifespan=lifespan,
    dependencies=[Depends(check_rate_limit)],
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

api_prefix = settings.api_v1_prefix
app.include_router(auth.router, prefix=api_prefix)
app.include_router(users.router, prefix=api_prefix)
app.include_router(complaints.router, prefix=api_prefix)
app.include_router(ai.router, prefix=api_prefix)
app.include_router(analytics.router, prefix=api_prefix)
app.include_router(map_router.router, prefix=api_prefix)
app.include_router(notifications.router, prefix=api_prefix)
app.include_router(admin.router, prefix=api_prefix)
app.include_router(workers.router, prefix=api_prefix)


@app.get("/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Liveness and readiness health check endpoint."""
    return {"status": "healthy", "service": settings.app_name, "environment": settings.app_env}
