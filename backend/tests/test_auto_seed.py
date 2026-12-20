from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

import app.db.init_db as init_db_module
import app.main as main_module
from app.core.config import get_settings
from app.db.base import Base
from app.db.seed import DEMO_USER_EMAIL, DEMO_USER_PASSWORD
from app.db.session import get_db
from app.models import Factory, InventoryItem, SparePartRequest, User


def _make_temp_sessionmaker(tmp_path):
    db_file = tmp_path / "test_auto_seed.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(Engine, "connect")
    def _fk(dbapi_conn, _rec):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.close()

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
        class_=Session,
    )
    return engine, TestingSessionLocal


def test_auto_seed_defaults_to_false(monkeypatch):
    monkeypatch.delenv("AUTO_SEED_DEMO_DATA", raising=False)
    get_settings.cache_clear()
    try:
        assert get_settings().auto_seed_demo_data is False
    finally:
        get_settings.cache_clear()


def test_startup_skips_seeding_when_flag_is_false(tmp_path, monkeypatch):
    engine, TestingSessionLocal = _make_temp_sessionmaker(tmp_path)
    monkeypatch.setenv("AUTO_SEED_DEMO_DATA", "false")
    monkeypatch.setattr(init_db_module, "engine", engine)
    monkeypatch.setattr(main_module, "SessionLocal", TestingSessionLocal)
    get_settings.cache_clear()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    main_module.app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(main_module.app) as tc:
            with TestingSessionLocal() as db:
                assert db.query(Factory).count() == 0
                assert db.query(User).count() == 0
                assert db.query(InventoryItem).count() == 0
                assert db.query(SparePartRequest).count() == 0

            login = tc.post(
                "/api/v1/auth/login",
                json={"email": DEMO_USER_EMAIL, "password": DEMO_USER_PASSWORD},
            )
            assert login.status_code == 401
    finally:
        main_module.app.dependency_overrides.clear()
        get_settings.cache_clear()
        engine.dispose()


def test_startup_seeds_once_and_is_idempotent_when_flag_is_true(tmp_path, monkeypatch):
    engine, TestingSessionLocal = _make_temp_sessionmaker(tmp_path)
    monkeypatch.setenv("AUTO_SEED_DEMO_DATA", "true")
    monkeypatch.setattr(init_db_module, "engine", engine)
    monkeypatch.setattr(main_module, "SessionLocal", TestingSessionLocal)
    get_settings.cache_clear()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    main_module.app.dependency_overrides[get_db] = override_get_db
    try:
        # First startup seeds demo records
        with TestClient(main_module.app) as tc:
            with TestingSessionLocal() as db:
                assert db.query(Factory).count() == 6
                assert db.query(User).count() == 1
                assert db.query(InventoryItem).count() == 16
                assert db.query(SparePartRequest).count() == 5

            login = tc.post(
                "/api/v1/auth/login",
                json={"email": DEMO_USER_EMAIL, "password": DEMO_USER_PASSWORD},
            )
            assert login.status_code == 200

        # Second startup does not duplicate records
        with TestClient(main_module.app):
            with TestingSessionLocal() as db:
                assert db.query(Factory).count() == 6
                assert db.query(User).count() == 1
                assert db.query(InventoryItem).count() == 16
                assert db.query(SparePartRequest).count() == 5
    finally:
        main_module.app.dependency_overrides.clear()
        get_settings.cache_clear()
        engine.dispose()