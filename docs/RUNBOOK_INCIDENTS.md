# Production Incident & Operations Runbook

## 1. Service Health Check
Probe `GET /health` (or run `python scripts/health_check.py`). Expected response: HTTP `200` with `{"status": "healthy"}`.

## 2. Database Migrations
Before rolling out a new backend version:
```bash
cd backend && alembic upgrade head
```

## 3. High Rate-Limit (429) Alerts
Adjust `RATE_LIMIT_PER_MINUTE` in `.env` or scale backend replicas behind the load balancer.
