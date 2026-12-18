# AWS Production Deployment Architecture

CivicEye is designed for AWS deployment using managed services:

1. **Compute**: AWS ECS (Fargate) running `infrastructure/docker/Dockerfile.backend` behind an Application Load Balancer (ALB) with WebSocket support enabled.
2. **Frontend**: Build `frontend/` (`npm run build`) and serve via Amazon S3 + CloudFront, or deploy the Nginx container on ECS.
3. **Database**: Amazon RDS for PostgreSQL with the `postgis` extension enabled (`CREATE EXTENSION IF NOT EXISTS postgis;`).
4. **Cache & Pub/Sub**: Amazon ElastiCache for Redis.
5. **Media Storage**: Amazon S3 bucket with pre-signed URLs or IAM-scoped upload permissions (replacing local `uploads/`).
6. **Secrets**: AWS Secrets Manager / SSM Parameter Store injecting `SECRET_KEY`, `DATABASE_URL`, `REDIS_URL`, and optional AI keys into ECS task definitions.
7. **Health Check**: Configure ALB target group health check to `GET /health` (expects HTTP 200 `{"status": "healthy"}`).
