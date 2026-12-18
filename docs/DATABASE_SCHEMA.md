# CivicEye Database Schema (14 Normalized Tables)

```mermaid
erDiagram
    roles ||--o{ users : "assigned_to"
    users ||--o| field_workers : "has_profile"
    users ||--o{ complaints : "submits"
    complaint_categories ||--o{ complaints : "categorizes"
    complaints ||--o{ complaint_media : "has_media"
    complaints ||--o{ complaint_status_history : "tracks_status"
    complaints ||--o{ complaint_assignments : "assigned_via"
    field_workers ||--o{ complaint_assignments : "executes"
    complaints ||--o| complaint_feedback : "receives"
    complaints ||--o{ ai_analysis_results : "analyzed_by"
    complaints ||--o{ duplicate_candidates : "compared_with"
    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "performs"
```
