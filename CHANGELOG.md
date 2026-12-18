# Changelog

## v1.0.0 — CivicEye Smart City Complaint Intelligence Platform
- Full-stack FastAPI + React/TypeScript monorepo with 14 normalized SQLAlchemy models and Alembic migrations.
- JWT RBAC authentication (`citizen`, `admin`, `worker`), real-time WebSocket notifications, and audit logging.
- Modular AI Intelligence Engine (Vision fallback, NLP triage, TF-IDF + Haversine duplicate detection, explainable severity scoring, predictive hotspot forecasting).
- Interactive OpenStreetMap / Leaflet & Mapbox city map with severity clustering and heatmap overlay.
- Docker Compose, Kubernetes manifests, GitHub Actions CI, Pytest (46+ tests), Vitest (19+ tests), and Playwright E2E specs.
