import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
from app.db.seed import DEMO_USER_EMAIL, DEMO_USER_PASSWORD, seed_database
from app.db.session import get_db
from app.main import app


@pytest.fixture()
def seeded_analytics_client(tmp_path):
    db_file = tmp_path / "test_analytics.db"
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
    Base.metadata.create_all(bind=engine)
    with TestingSessionLocal() as db:
        seed_database(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        login = tc.post(
            "/api/v1/auth/login",
            json={"email": DEMO_USER_EMAIL, "password": DEMO_USER_PASSWORD},
        )
        token = login.json()["access_token"]
        yield tc, {"Authorization": f"Bearer {token}"}
    app.dependency_overrides.clear()
    engine.dispose()


def test_analytics_requires_auth(seeded_analytics_client):
    tc, _ = seeded_analytics_client
    assert tc.get("/api/v1/analytics/summary").status_code == 401


def test_analytics_matches_seeded_database(seeded_analytics_client):
    tc, headers = seeded_analytics_client
    res = tc.get("/api/v1/analytics/summary", headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["total_parts_listed"] == 16
    assert body["external_suppliers_count"] == 5
    assert body["simulated_suppliers_count"] == 5
    assert body["incoming_requests"] == 3
    assert body["outgoing_requests"] == 2
    assert body["total_requests"] == 5
    assert body["requests_by_status"] == {
        "Pending": 2,
        "Accepted": 1,
        "Rejected": 1,
        "Completed": 1,
    }
    assert body["accepted_or_completed_requests"] == 2
    assert sum(c["parts_count"] for c in body["inventory_by_category"]) == 16
    assert len(body["supplier_activity"]) == 5

    # Honest telemetry and illustrative estimates
    assert body["match_telemetry_available"] is False
    est = body["estimated_savings"]
    assert est["is_illustrative"] is True
    assert est["completed_requests_counted"] == 1
    assert est["estimated_downtime_hours_saved"] == est["assumed_hours_saved_per_request"]
    assert est["estimated_cost_savings_inr"] == (
        est["completed_requests_counted"]
        * est["assumed_hours_saved_per_request"]
        * est["assumed_downtime_cost_inr_per_hour"]
    )
    assert "Illustrative" in est["disclaimer"]