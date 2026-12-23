import os
import tempfile
from pathlib import Path

# В CI тесты идут на PostgreSQL. Без DATABASE_URL берём временный SQLite, чтобы запускать их без сервера.
os.environ.setdefault("DATABASE_URL", f"sqlite:///{Path(tempfile.mkdtemp()) / 'test.db'}")

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.config import settings
from app.db import Base, SessionLocal, engine
from app.main import app, hash_token
from app.models import Company
from app.seed import seed

BACKEND = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="session", autouse=True)
def schema():
    """Схему создают миграции, как в рабочей среде, а не create_all."""
    command.upgrade(Config(BACKEND / "alembic.ini"), "head")
    yield
    engine.dispose()


@pytest.fixture(autouse=True)
def data(schema):
    with SessionLocal() as db:
        for table in reversed(Base.metadata.sorted_tables):
            db.execute(table.delete())
        db.commit()
        seed(db)
        db.add(
            Company(
                name="Другая компания", inn="1", kpp="1", address="", email="", token_hash=hash_token("other")
            )
        )
        db.commit()


@pytest.fixture
def buyer():
    return TestClient(app, headers={"Authorization": f"Bearer {settings.demo_token}"})


@pytest.fixture
def stranger():
    return TestClient(app, headers={"Authorization": "Bearer other"})


@pytest.fixture
def system():
    """Учётная система: отправляет событие и возвращает ответ."""
    client = TestClient(app, headers={"X-Internal-Key": settings.internal_key})

    def send(event, number="853933", **extra):
        return client.post(f"/api/internal/orders/{number}/events", json={"event": event, **extra})

    return send
