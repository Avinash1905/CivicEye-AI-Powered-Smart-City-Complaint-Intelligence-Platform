# CivicEye Testing Guide

## Backend (Pytest)
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
Covers authentication, RBAC, complaint CRUD, media uploads, AI modules, duplicate detection, SLA overdue checks, and admin/worker workflows.

## Frontend Unit Tests (Vitest)
```bash
cd frontend
npm test
```

## End-to-End Tests (Playwright)
```bash
cd frontend
npx playwright test
```
