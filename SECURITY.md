# Security Policy

## Reporting a Vulnerability
Do not open public GitHub issues for security vulnerabilities. Report suspected issues privately to the repository maintainers.

## Implemented Controls
- **Authentication**: bcrypt password hashing + signed JWT access/refresh tokens.
- **Authorization**: Role-based access control (`citizen`, `admin`, `worker`) enforced on all protected routes.
- **Uploads**: Extension, MIME-type, and file-size validation on `/api/v1/complaints/{id}/media`.
- **Audit Trail**: Immutable `audit_logs` records for administrative and security-sensitive actions.
- **Secrets**: All keys and credentials are loaded via environment variables (never committed).
