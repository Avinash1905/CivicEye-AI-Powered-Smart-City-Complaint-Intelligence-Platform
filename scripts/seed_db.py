"""Standalone CLI script to initialize and seed the CivicEye database."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.database.base import Base
from app.database.seed import seed_database
from app.database.session import SessionLocal, engine
import app.models  # noqa: F401


def main() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    print("Database initialized and seeded successfully.")


if __name__ == "__main__":
    main()
