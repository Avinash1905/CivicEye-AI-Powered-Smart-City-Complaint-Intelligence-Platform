# CivicEye – AI-Powered Smart City Complaint Intelligence Platform

> **Making Every Civic Issue Visible. Making Every City Better.**

CivicEye is a full-stack smart-city civic complaint management and urban intelligence platform connecting **Citizens**, **Municipal Administrators**, and **Field Workers**. It combines geospatial intelligence, explainable severity scoring, semantic duplicate detection, computer vision / NLP triage, real-time WebSocket notifications, and predictive hotspot analytics.

---

## Architecture Overview

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Frontend (React 18 + Vite + TS)                      │
│  Landing • Auth • Citizen Portal • City Map • Admin Center • Worker UI  │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ REST + WebSockets (/api/v1)
┌───────────────────────────────▼─────────────────────────────────────────┐
│                     Backend (FastAPI + Pydantic)                        │
│  Auth/RBAC • Complaints • Media/EXIF • AI Triage • Map GeoJSON • Admin  │
└──────────────┬──────────────────────────────────┬───────────────────────┘
               │                                  │
┌──────────────▼──────────────┐    ┌──────────────▼───────────────────────┐
│  PostgreSQL + PostGIS       │    │  AI Intelligence Engine              │
│  (SQLite fallback for dev)  │    │  Vision • NLP • TF-IDF Duplicates    │
│  14 Normalized Tables       │    │  Explainable Severity • Forecasting  │
└─────────────────────────────┘    └──────────────────────────────────────┘
```

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router, TanStack Query, Recharts, Lucide React, Mapbox GL JS (with interactive GeoJSON vector fallback).
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, JWT (`python-jose`), bcrypt (`passlib`), WebSockets.
- **Database & Cache**: PostgreSQL + PostGIS (with SQLite fallback for local development & CI), Redis.
- **AI & Analytics**: Scikit-learn (TF-IDF semantic duplicate matching), Pillow (EXIF GPS & image quality analysis), configurable YOLO/VLM/HuggingFace hooks with clearly documented deterministic fallbacks.
- **Infrastructure**: Docker, Docker Compose, Nginx, GitHub Actions CI.

---

## Quick Start (Local Development)

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
The backend automatically initializes the schema and seeds demonstration data on startup when empty.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### Demo Accounts (Seeded for Testing)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Citizen** | `citizen@civiceye.demo` | `DemoPass123!` |
| **Municipal Admin** | `admin@civiceye.demo` | `DemoPass123!` |
| **Field Worker** | `worker1@civiceye.demo` | `DemoPass123!` |

---

## Database & Migrations

Production uses PostgreSQL + PostGIS (`DATABASE_URL=postgresql+psycopg2://...`).
Run Alembic migrations from `backend/`:
```bash
alembic upgrade head
```

---

## AI Model Configuration

- By default, CivicEye runs with **documented deterministic/heuristic fallbacks** (`is_fallback: true`) so every endpoint is functional without paid API keys or GPU weights.
- To enable local YOLO weights or external vision/NLP APIs, set `ENABLE_LOCAL_AI_MODELS=true`, `YOLO_MODEL_PATH`, `OPENAI_API_KEY`, or `HUGGINGFACE_API_TOKEN` in `.env` (never commit `.env`).

---

## Testing

### Backend (Pytest)
```bash
cd backend
pytest -v
```

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm run build
npm test
```

---

## Docker Deployment

```bash
cp .env.example .env
docker compose up --build -d
```

See [docs/DEPLOYMENT_AWS.md](docs/DEPLOYMENT_AWS.md) for AWS ECS/RDS/S3 production deployment guidance.
