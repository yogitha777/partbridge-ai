import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
from app.db.seed import seed_database
from app.db.session import get_db
from app.main import app


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_partbridge.db"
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

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client, TestingSessionLocal
    app.dependency_overrides.clear()
    engine.dispose()


def _register(client: TestClient, email: str, factory_name: str, password: str = "StrongPass!1"):
    return client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test Engineer",
            "email": email,
            "password": password,
            "factory_name": factory_name,
            "factory_type": "Factory",
            "location": "Auto Nagar, Visakhapatnam",
        },
    )


def _auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_register_login_me_and_security(client):
    tc, _ = client

    # Register succeeds and never leaks password_hash
    res = _register(tc, "alice@factory1.example", "Alpha Works")
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["token_type"] == "bearer"
    assert "access_token" in body
    assert "password_hash" not in body["user"]
    assert body["user"]["factory"]["is_simulated"] is False
    token = body["access_token"]

    # Duplicate email blocked
    dup = _register(tc, "ALICE@factory1.example", "Other Works")
    assert dup.status_code == 409

    # Over-72-byte password rejected cleanly
    long_pw = "a" * 73
    too_long = _register(tc, "long@factory.example", "Long Works", password=long_pw)
    assert too_long.status_code == 422

    # Wrong password rejected
    bad_login = tc.post(
        "/api/v1/auth/login",
        json={"email": "alice@factory1.example", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # Valid login works
    good_login = tc.post(
        "/api/v1/auth/login",
        json={"email": "alice@factory1.example", "password": "StrongPass!1"},
    )
    assert good_login.status_code == 200
    assert "password_hash" not in good_login.json()["user"]

    # Protected /me works with token, rejects without/bad token
    assert tc.get("/api/v1/auth/me").status_code == 401
    assert tc.get("/api/v1/auth/me", headers=_auth_headers("invalid.jwt.token")).status_code == 401
    me = tc.get("/api/v1/auth/me", headers=_auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == "alice@factory1.example"


def test_protected_endpoints_require_auth(client):
    tc, _ = client
    assert tc.get("/api/v1/factories").status_code == 401
    assert tc.get("/api/v1/inventory").status_code == 401
    assert tc.post("/api/v1/inventory", json={}).status_code == 401
    assert tc.get("/api/v1/requests").status_code == 401
    assert tc.post("/api/v1/requests", json={}).status_code == 401


def test_inventory_crud_and_ownership_enforcement(client):
    tc, _ = client
    alice_token = _register(tc, "alice@f1.example", "Alpha Works").json()["access_token"]
    bob_token = _register(tc, "bob@f2.example", "Beta Works").json()["access_token"]

    # Create item under Alpha Works
    create_res = tc.post(
        "/api/v1/inventory",
        headers=_auth_headers(alice_token),
        json={
            "name": "Tapered Roller Bearing",
            "part_number": "skf-30205",
            "category": "Bearings",
            "quantity": 10,
            "condition": "New",
            "unit_price_inr": 650,
            "specs": "ID 25 mm | OD 52 mm",
        },
    )
    assert create_res.status_code == 201, create_res.text
    item = create_res.json()
    item_id = item["id"]
    assert item["part_number"] == "SKF-30205"

    # Bob cannot modify or delete Alpha's item
    assert (
        tc.patch(
            f"/api/v1/inventory/{item_id}",
            headers=_auth_headers(bob_token),
            json={"quantity": 1},
        ).status_code
        == 403
    )
    assert (
        tc.delete(f"/api/v1/inventory/{item_id}", headers=_auth_headers(bob_token)).status_code
        == 403
    )

    # Filter scope works
    bob_mine = tc.get("/api/v1/inventory?scope=mine", headers=_auth_headers(bob_token)).json()
    assert len(bob_mine) == 0
    bob_nearby = tc.get("/api/v1/inventory?scope=nearby&category=Bearings", headers=_auth_headers(bob_token)).json()
    assert len(bob_nearby) == 1
    assert bob_nearby[0]["id"] == item_id

    # Alice can update and delete her own item
    patch_res = tc.patch(
        f"/api/v1/inventory/{item_id}",
        headers=_auth_headers(alice_token),
        json={"quantity": 7},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["quantity"] == 7

    del_res = tc.delete(f"/api/v1/inventory/{item_id}", headers=_auth_headers(alice_token))
    assert del_res.status_code == 204
    assert tc.get(f"/api/v1/inventory/{item_id}", headers=_auth_headers(alice_token)).status_code == 404


def test_request_lifecycle_and_privacy(client):
    tc, _ = client
    alice_token = _register(tc, "alice@f1.example", "Alpha Works").json()["access_token"]
    bob_token = _register(tc, "bob@f2.example", "Beta Works").json()["access_token"]
    carol_token = _register(tc, "carol@f3.example", "Gamma Works").json()["access_token"]

    part_id = tc.post(
        "/api/v1/inventory",
        headers=_auth_headers(alice_token),
        json={
            "name": "5/2 Solenoid Valve",
            "part_number": "FESTO-VUVS-L25",
            "category": "Pneumatics & Valves",
            "quantity": 5,
            "condition": "New",
            "specs": "24V DC | G1/4",
        },
    ).json()["id"]

    # Cannot request own part
    own_req = tc.post(
        "/api/v1/requests",
        headers=_auth_headers(alice_token),
        json={"part_id": part_id, "quantity": 1, "urgency": "Standard"},
    )
    assert own_req.status_code == 400

    # Cannot exceed available stock
    too_many = tc.post(
        "/api/v1/requests",
        headers=_auth_headers(bob_token),
        json={"part_id": part_id, "quantity": 99, "urgency": "Urgent"},
    )
    assert too_many.status_code == 400

    # Valid request created by Bob for Alice's part
    req_res = tc.post(
        "/api/v1/requests",
        headers=_auth_headers(bob_token),
        json={"part_id": part_id, "quantity": 2, "urgency": "Urgent", "note": "Need today"},
    )
    assert req_res.status_code == 201, req_res.text
    req = req_res.json()
    req_id = req["id"]
    assert req["direction"] == "outgoing"
    assert req["status"] == "Pending"

    # Third party Carol cannot see or modify the private request
    assert tc.get("/api/v1/requests", headers=_auth_headers(carol_token)).json() == []
    assert (
        tc.patch(
            f"/api/v1/requests/{req_id}/status",
            headers=_auth_headers(carol_token),
            json={"status": "Accepted"},
        ).status_code
        == 403
    )

    # Requester Bob cannot accept his own outgoing request
    assert (
        tc.patch(
            f"/api/v1/requests/{req_id}/status",
            headers=_auth_headers(bob_token),
            json={"status": "Accepted"},
        ).status_code
        == 403
    )

    # Supplier Alice accepts
    acc = tc.patch(
        f"/api/v1/requests/{req_id}/status",
        headers=_auth_headers(alice_token),
        json={"status": "Accepted"},
    )
    assert acc.status_code == 200
    assert acc.json()["status"] == "Accepted"
    assert acc.json()["direction"] == "incoming"

    # Either party can mark Completed
    comp = tc.patch(
        f"/api/v1/requests/{req_id}/status",
        headers=_auth_headers(bob_token),
        json={"status": "Completed"},
    )
    assert comp.status_code == 200
    assert comp.json()["status"] == "Completed"

    # Invalid backwards transition blocked
    bad_transition = tc.patch(
        f"/api/v1/requests/{req_id}/status",
        headers=_auth_headers(alice_token),
        json={"status": "Pending"},
    )
    assert bad_transition.status_code == 400


def test_seed_is_idempotent(client):
    _, SessionMaker = client
    with SessionMaker() as db:
        first = seed_database(db)
        second = seed_database(db)
    assert first == {"factories": 6, "users": 1, "inventory": 16, "requests": 5}
    assert second == {"factories": 0, "users": 0, "inventory": 0, "requests": 0}