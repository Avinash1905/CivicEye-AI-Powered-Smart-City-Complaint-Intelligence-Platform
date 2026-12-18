# CivicEye Security Model

1. **Password Security**: `passlib` + `bcrypt` hashing with per-user salts.
2. **Stateless JWT Auth**: Separate short-lived `access` tokens (`30m`) and `refresh` tokens (`7d`) with explicit `type` claim verification.
3. **RBAC**: Every privileged endpoint uses `require_roles(...)` enforcing `citizen`, `admin`, or `worker` authorization.
4. **Upload Hardening**: Extension allow-listing, MIME prefix checks, size limits, and UUID filenames prevent path traversal and malicious uploads.
5. **Auditability**: Every administrative override, assignment, merge, and status transition is recorded in `audit_logs`.
