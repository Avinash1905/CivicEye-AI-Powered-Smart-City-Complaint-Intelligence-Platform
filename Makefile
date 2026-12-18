.PHONY: dev-backend dev-frontend test docker-up

dev-backend:
	cd backend && .venv/Scripts/python.exe -m uvicorn app.main:app --reload --port 8000

dev-frontend:
	cd frontend && npm run dev

test:
	cd backend && .venv/Scripts/python.exe -m pytest -v
	cd frontend && npm test

docker-up:
	docker compose up --build -d
