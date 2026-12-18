# CivicEye System Architecture

## Layer Responsibilities
1. **Presentation Layer (`frontend/`)**: React 18 SPA with role-aware routing (`/dashboard`, `/report`, `/map`, `/admin`, `/worker`), TanStack Query caching, and WebSocket notifications.
2. **API Layer (`backend/app/api/v1/`)**: FastAPI routers enforcing Pydantic schema validation, JWT authentication, RBAC (`citizen`, `admin`, `worker`), and per-IP rate limiting.
3. **Intelligence Layer (`backend/app/ai/`)**: Modular Vision, NLP, TF-IDF + Haversine duplicate detection, explainable severity scoring, and predictive zone forecasting.
4. **Persistence Layer (`backend/app/models/`)**: 14 normalized SQLAlchemy 2.0 tables with UUID primary keys, Alembic migrations, and PostGIS/SQLite compatibility.
