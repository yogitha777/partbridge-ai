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
def seeded_client(tmp_path):
    db_file = tmp_path / "test_match.db"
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
        assert login.status_code == 200
        token = login.json()["access_token"]
        yield tc, {"Authorization": f"Bearer {token}"}
    app.dependency_overrides.clear()
    engine.dispose()


def test_exact_part_number_match(seeded_client):
    tc, headers = seeded_client
    res = tc.get("/api/v1/inventory/matches", params={"q": "skf 6205 2rs"}, headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["engine"] == "deterministic-python-spec-matcher"
    assert body["exact_count"] == 2
    exact_matches = [m for m in body["matches"] if m["classification"] == "exact"]
    assert all(m["item"]["part_number"] == "SKF-6205-2RS" for m in exact_matches)
    assert all(m["compatibility_score"] == 100 for m in exact_matches)
    assert all(m["distance_km"] is not None for m in exact_matches)
    assert all(m["available_quantity"] > 0 for m in exact_matches)


def test_conflicting_critical_specs_flagged_and_capped(seeded_client):
    tc, headers = seeded_client
    res = tc.get(
        "/api/v1/inventory/matches",
        params={"q": "Deep Groove Ball Bearing ID 25 mm OD 52 mm Width 15 mm 2RS"},
        headers=headers,
    )
    assert res.status_code == 200
    by_pn = {}
    for m in res.json()["matches"]:
        by_pn.setdefault(m["item"]["part_number"], m)

    # SKF-6206-2RS shares the exact same name, but ID/OD/Width conflict!
    assert "SKF-6206-2RS" in by_pn
    conflict = by_pn["SKF-6206-2RS"]
    assert conflict["classification"] == "potential"
    assert conflict["human_verification_required"] is True
    assert conflict["compatibility_score"] <= 45
    assert len(conflict["conflicting_specs"]) >= 3
    assert "CONFLICT" in conflict["explanation"]


def test_similar_component_matching_specs_still_potential(seeded_client):
    tc, headers = seeded_client
    res = tc.get(
        "/api/v1/inventory/matches",
        params={"q": "Deep Groove Ball Bearing ID 25 mm OD 52 mm Width 15 mm 2RS"},
        headers=headers,
    )
    matches = res.json()["matches"]
    fag = next(m for m in matches if m["item"]["part_number"] == "FAG-6205-2RSR")
    assert fag["classification"] == "potential"
    assert fag["human_verification_required"] is True
    assert len(fag["conflicting_specs"]) == 0
    matched_attrs = {s["attribute"] for s in fag["matched_specs"]}
    assert {"inner_diameter_mm", "outer_diameter_mm", "width_mm", "seal_type"} <= matched_attrs
    assert fag["compatibility_score"] > 70


def test_missing_critical_specs_flagged_and_capped(seeded_client):
    tc, headers = seeded_client
    res = tc.get(
        "/api/v1/inventory/matches",
        params={"q": "Deep Groove Ball Bearing ID 25 mm OD 52 mm Width 15 mm 2RS"},
        headers=headers,
    )
    gen = next(m for m in res.json()["matches"] if m["item"]["part_number"] == "GEN-6205-ZZ")
    assert gen["classification"] == "potential"
    assert gen["human_verification_required"] is True
    assert gen["compatibility_score"] <= 45  # seal_type also conflicts (2RS vs ZZ)
    missing_attrs = {s["attribute"] for s in gen["missing_specs"]}
    assert {"inner_diameter_mm", "outer_diameter_mm", "width_mm"} <= missing_attrs


def test_motor_relay_and_valve_conflicts(seeded_client):
    tc, headers = seeded_client

    # Motor: B3 foot mount vs B5 flange mount
    motor_res = tc.get(
        "/api/v1/inventory/matches",
        params={"q": "2.2 kW 415 V 1440 RPM B3 foot mount motor"},
        headers=headers,
    )
    motor_by_pn = {m["item"]["part_number"]: m for m in motor_res.json()["matches"]}
    assert any(c["attribute"] == "mounting" for c in motor_by_pn["CG-ND100L-4P"]["conflicting_specs"])
    assert any(s["attribute"] == "mounting" for s in motor_by_pn["SIEM-1LE1001-1AB4"]["matched_specs"])

    # Relay: DPDT vs 4PDT
    relay_res = tc.get(
        "/api/v1/inventory/matches",
        params={"q": "24V DC DPDT relay"},
        headers=headers,
    )
    relay_by_pn = {m["item"]["part_number"]: m for m in relay_res.json()["matches"]}
    assert any(c["attribute"] == "poles" for c in relay_by_pn["SCH-RXM4AB2BD"]["conflicting_specs"])
    assert any(s["attribute"] == "poles" for s in relay_by_pn["OMR-MY2N-24VDC"]["matched_specs"])
    # Unrelated categories (valves/hydraulics) excluded
    assert "FESTO-VUVS-L25-M52" not in relay_by_pn

    # Valve: G1/4 vs Rc1/8
    valve_res = tc.get(
        "/api/v1/inventory/matches",
        params={"q": "5/2 solenoid valve 24V DC G1/4"},
        headers=headers,
    )
    valve_by_pn = {m["item"]["part_number"]: m for m in valve_res.json()["matches"]}
    assert any(c["attribute"] == "port_size" for c in valve_by_pn["SMC-SY5120-5LZD"]["conflicting_specs"])


def test_no_matching_inventory(seeded_client):
    tc, headers = seeded_client
    res = tc.get("/api/v1/inventory/matches", params={"q": "zzznomatch999"}, headers=headers)
    assert res.status_code == 200
    body = res.json()
    assert body["matches"] == []
    assert body["exact_count"] == 0
    assert body["potential_count"] == 0
    assert "No matching spare parts found" in body["message"]


def test_unauthenticated_match_rejected(seeded_client):
    tc, _ = seeded_client
    assert tc.get("/api/v1/inventory/matches", params={"q": "SKF-6205-2RS"}).status_code == 401


def test_create_request_from_search_result(seeded_client):
    tc, headers = seeded_client
    match_res = tc.get("/api/v1/inventory/matches", params={"q": "SKF-6205-2RS"}, headers=headers)
    first = match_res.json()["matches"][0]
    req_res = tc.post(
        "/api/v1/requests",
        headers=headers,
        json={
            "part_id": first["item"]["id"],
            "quantity": 1,
            "urgency": "Urgent",
            "note": "Created from spec match result",
        },
    )
    assert req_res.status_code == 201
    assert req_res.json()["status"] == "Pending"
    assert req_res.json()["part_number"] == "SKF-6205-2RS"