# CivicEye API Reference (`/api/v1`)

| Domain | Method & Path | Description | Access |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Service liveness & readiness | Public |
| **Auth** | `POST /api/v1/auth/register` | Register citizen account | Public |
| **Auth** | `POST /api/v1/auth/login` | Issue JWT access & refresh tokens | Public |
| **Auth** | `POST /api/v1/auth/refresh` | Refresh access token | Public |
| **Auth** | `POST /api/v1/auth/forgot-password` | Request password reset token | Public |
| **Auth** | `POST /api/v1/auth/reset-password` | Reset password with token | Public |
| **Auth** | `GET /api/v1/auth/me` | Get authenticated user profile | Authenticated |
| **Complaints** | `GET /api/v1/complaints/categories` | List active issue categories | Public |
| **Complaints** | `GET /api/v1/complaints` | Paginated, filtered complaint list | Authenticated |
| **Complaints** | `POST /api/v1/complaints` | Create complaint + AI triage | Authenticated |
| **Complaints** | `POST /api/v1/complaints/{id}/media` | Upload image/video/audio evidence | Owner / Worker / Admin |
| **Complaints** | `PATCH /api/v1/complaints/{id}/status` | Transition complaint status | Role-validated |
| **Complaints** | `POST /api/v1/complaints/{id}/assign` | Assign field worker | Admin |
| **Complaints** | `POST /api/v1/complaints/{id}/feedback` | Submit resolution rating | Reporting Citizen |
| **AI** | `POST /api/v1/ai/classify` | Preview NLP, severity & duplicates | Optional Auth |
| **AI** | `POST /api/v1/ai/classify-image` | Analyze uploaded image (with fallback) | Public |
| **AI** | `POST /api/v1/ai/duplicates` | Spatial + TF-IDF duplicate search | Public |
| **Map** | `GET /api/v1/map/complaints` | GeoJSON FeatureCollection with filters | Public |
| **Map** | `GET /api/v1/map/nearby` | Nearby complaint discovery | Public |
| **Analytics** | `GET /api/v1/analytics/public-stats` | Live landing page DB statistics | Public |
| **Analytics** | `GET /api/v1/analytics/summary` | Historical metrics & trends | Admin / Worker |
| **Analytics** | `GET /api/v1/analytics/predictive` | Hotspot forecasts & recommendations | Admin |
| **Admin** | `PATCH /api/v1/admin/complaints/{id}/severity` | Override severity & priority | Admin |
| **Admin** | `GET /api/v1/admin/duplicates` | List pending duplicate candidates | Admin |
| **Admin** | `POST /api/v1/admin/duplicates/{id}/merge` | Merge confirmed duplicate | Admin |
| **Admin** | `GET /api/v1/admin/export/csv` | Export complaints CSV | Admin |
| **Admin** | `GET /api/v1/admin/audit-logs` | View immutable audit logs | Admin |
| **Workers** | `GET /api/v1/workers` | List field workers | Admin |
| **Workers** | `GET /api/v1/workers/my-tasks` | List assigned worker tasks | Worker |
| **Workers** | `PATCH /api/v1/workers/tasks/{id}` | Update task progress/resolution | Assigned Worker |
| **Notifications** | `GET /api/v1/notifications` | List notifications & unread count | Authenticated |
| **Notifications** | `WS /api/v1/notifications/ws?token=...` | Real-time WebSocket notifications | Authenticated |
