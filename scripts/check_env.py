"""Pre-flight environment validation script for production deployments."""

import os
import sys

REQUIRED_PROD_VARS = ["SECRET_KEY", "DATABASE_URL", "CORS_ORIGINS"]


def main() -> int:
    env = os.getenv("APP_ENV", "development")
    missing = [var for var in REQUIRED_PROD_VARS if not os.getenv(var)]
    if env == "production" and missing:
        print(f"Missing required production variables: {', '.join(missing)}", file=sys.stderr)
        return 1
    if env == "production" and "dev-only-insecure" in os.getenv("SECRET_KEY", ""):
        print("SECRET_KEY must be replaced with a secure random value in production.", file=sys.stderr)
        return 1
    print(f"Environment check passed ({env}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
