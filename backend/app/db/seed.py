"""Idempotent seed script for Auto Nagar, Visakhapatnam simulated demo data.

Usage (from backend/):
    python -m app.db.seed

All seeded records are explicitly flagged with is_simulated=True and
verification_status="SIMULATED_DEMO". Re-running this script creates zero duplicates.
"""

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.init_db import init_db
from app.db.session import SessionLocal
from app.models.factory import Factory
from app.models.inventory import InventoryItem
from app.models.request import SparePartRequest
from app.models.user import User

DEMO_USER_EMAIL = "demo@vizagprecision.example"
DEMO_USER_PASSWORD = "DemoPass@2026"
DEMO_USER_NAME = "Arjun Rao (Demo Manager)"

DEMO_FACTORIES = [
    {
        "code": "fac-01",
        "name": "Vizag Precision Works",
        "factory_type": "Factory",
        "location": "Block C, Auto Nagar, Visakhapatnam",
        "latitude": 17.6838,
        "longitude": 83.2055,
        "response_time": "Internal",
    },
    {
        "code": "fac-02",
        "name": "Coromandel Engineering Spares",
        "factory_type": "Industrial Dealer",
        "location": "Main Road, Auto Nagar Phase II, Visakhapatnam",
        "latitude": 17.6869,
        "longitude": 83.2124,
        "response_time": "~25 mins",
    },
    {
        "code": "fac-03",
        "name": "Eastern Coast Fabricators",
        "factory_type": "Partner Factory",
        "location": "Block F, Auto Nagar, Visakhapatnam",
        "latitude": 17.6791,
        "longitude": 83.2102,
        "response_time": "~40 mins",
    },
    {
        "code": "fac-04",
        "name": "Gajuwaka Hydraulic & Seal House",
        "factory_type": "Repair Shop",
        "location": "Pedagantyada Road, Near Auto Nagar, Visakhapatnam",
        "latitude": 17.6752,
        "longitude": 83.1968,
        "response_time": "~50 mins",
    },
    {
        "code": "fac-05",
        "name": "Bay City Automation & Drives",
        "factory_type": "Industrial Dealer",
        "location": "Old Gajuwaka Junction, Visakhapatnam",
        "latitude": 17.6904,
        "longitude": 83.2001,
        "response_time": "~1 hr",
    },
    {
        "code": "fac-06",
        "name": "Steel City Pump & Valve Works",
        "factory_type": "Repair Shop",
        "location": "Industrial Estate Lane 4, Auto Nagar, Visakhapatnam",
        "latitude": 17.6815,
        "longitude": 83.1942,
        "response_time": "~35 mins",
    },
]

DEMO_INVENTORY = [
    ("prt-101", "fac-02", "Deep Groove Ball Bearing", "SKF-6205-2RS", "Bearings", 14, "New", 420, "ID 25 mm | OD 52 mm | Width 15 mm | Dual rubber seal", "bearing,6205,25mm,52mm,15mm,skf,ball,sealed"),
    ("prt-102", "fac-03", "Deep Groove Ball Bearing (Sealed)", "FAG-6205-2RSR", "Bearings", 8, "Surplus", 390, "ID 25 mm | OD 52 mm | Width 15 mm | C3 clearance unverified", "bearing,6205,25mm,52mm,15mm,fag,ball,sealed"),
    ("prt-103", "fac-03", "Deep Groove Ball Bearing", "SKF-6205-2RS", "Bearings", 6, "Surplus", 380, "ID 25 mm | OD 52 mm | Width 15 mm | Original carton", "bearing,6205,25mm,52mm,15mm,skf,ball,sealed"),
    ("prt-104", "fac-05", "3-Phase Induction Motor 2.2 kW", "SIEM-1LE1001-1AB4", "Motors & Drives", 2, "Refurbished", 14500, "2.2 kW | 415 V AC | 1440 RPM | Frame 100L | B3 Foot Mount", "motor,3-phase,2.2kw,415v,1440rpm,induction,siemens,100l"),
    ("prt-105", "fac-02", "3-Phase AC Motor 2.2 kW", "CG-ND100L-4P", "Motors & Drives", 1, "New", 16200, "2.2 kW | 415 V AC | 1440 RPM | Frame 100L | Flange Mount B5", "motor,3-phase,2.2kw,415v,1440rpm,induction,crompton,flange"),
    ("prt-106", "fac-06", "5/2 Solenoid Valve", "FESTO-VUVS-L25-M52", "Pneumatics & Valves", 5, "New", 2850, "24 V DC coil | Port G1/4 | 2.5–8 bar | Single solenoid", "valve,solenoid,5/2,pneumatic,24v,festo,g1/4"),
    ("prt-107", "fac-02", "5/2 Way Pneumatic Solenoid Valve", "SMC-SY5120-5LZD", "Pneumatics & Valves", 9, "Surplus", 2400, "24 V DC coil | Port Rc1/8 | 1.5–7 bar | Manifold mount", "valve,solenoid,5/2,pneumatic,24v,smc,rc1/8"),
    ("prt-108", "fac-05", "Industrial Plug-in Relay 24V DC", "OMR-MY2N-24VDC", "Electrical & PLC", 22, "New", 310, "24 V DC coil | DPDT 8-pin | 5 A resistive | LED indicator", "relay,24v,dc,omron,my2n,8-pin,dpdt,plc"),
    ("prt-109", "fac-03", "Control Relay 24V DC (11-Pin)", "SCH-RXM4AB2BD", "Electrical & PLC", 12, "New", 460, "24 V DC coil | 4PDT 14-blade | 6 A | Socket base excluded", "relay,24v,dc,schneider,14-pin,4pdt,control,plc"),
    ("prt-110", "fac-04", "Hydraulic Rod Seal Kit", "PRK-RSK-50X65", "Seals & Gaskets", 10, "New", 950, "Rod 50 mm | Groove OD 65 mm | Polyurethane | Up to 350 bar", "seal,hydraulic,rod,50mm,65mm,polyurethane,parker,kit"),
    ("prt-111", "fac-04", "Rotary Shaft Oil Seal", "NOK-TC-50-65-8", "Seals & Gaskets", 18, "New", 210, "ID 50 mm | OD 65 mm | Width 8 mm | NBR | Low pressure only", "seal,oil,rotary,50mm,65mm,8mm,nbr,hydraulic"),
    ("prt-112", "fac-01", "Classical V-Belt B-52", "GATES-B52-HD", "Belts & Chains", 16, "New", 340, "Section B | Top width 17 mm | Inner length 1321 mm | Oil resistant", "belt,v-belt,b-52,b52,17mm,gates,drive"),
    ("prt-113", "fac-04", "Hydraulic Directional Control Valve", "YUK-DSG-01-3C2", "Hydraulics", 3, "Refurbished", 6800, "NG6 CETOP-3 | 24 V DC | Max 315 bar | Bench pressure tested", "hydraulic,valve,directional,cetop-3,ng6,yuken,24v"),
    ("prt-114", "fac-01", "Proximity Sensor Inductive M12", "PEP-NBB4-12GM50-E2", "Electrical & PLC", 9, "New", 1180, "M12 flush | 4 mm sensing | PNP NO | 10–30 V DC | IP67", "sensor,proximity,inductive,m12,pnp,24v,plc"),
    ("prt-115", "fac-05", "Deep Groove Ball Bearing", "SKF-6206-2RS", "Bearings", 7, "New", 540, "ID 30 mm | OD 62 mm | Width 16 mm | Dual rubber seal", "bearing,6206,30mm,62mm,16mm,skf,ball,sealed"),
    ("prt-116", "fac-03", "Deep Groove Ball Bearing", "GEN-6205-ZZ", "Bearings", 5, "Surplus", 260, "Metal shield ZZ | Dimensions and clearance not recorded", "bearing,6205,ball,shielded,zz"),
]

DEMO_REQUESTS = [
    ("REQ-2041", "prt-112", "fac-03", "fac-01", 4, "Urgent", "Pending", "Conveyor drive belt slipped during morning shift; pickup van ready."),
    ("REQ-2040", "prt-114", "fac-06", "fac-01", 2, "Standard", "Pending", "Needed as spare for indexing table line #2."),
    ("REQ-2039", "prt-101", "fac-01", "fac-02", 4, "Line Down", "Accepted", "Approved for dispatch; driver collecting from Auto Nagar Phase II."),
    ("REQ-2038", "prt-106", "fac-01", "fac-06", 1, "Urgent", "Completed", "Installed and pressure-tested on packaging line clamp."),
    ("REQ-2037", "prt-112", "fac-04", "fac-01", 10, "Standard", "Rejected", "Insufficient stock reserved for internal preventive maintenance."),
]


def seed_database(db: Session) -> dict[str, int]:
    counts = {"factories": 0, "users": 0, "inventory": 0, "requests": 0}
    factory_by_code: dict[str, Factory] = {}

    for entry in DEMO_FACTORIES:
        fac = db.query(Factory).filter(Factory.code == entry["code"]).first()
        if fac is None:
            fac = Factory(
                **entry,
                is_active=True,
                is_simulated=True,
                verification_status="SIMULATED_DEMO",
            )
            db.add(fac)
            db.flush()
            counts["factories"] += 1
        factory_by_code[entry["code"]] = fac

    demo_user = db.query(User).filter(User.email == DEMO_USER_EMAIL).first()
    if demo_user is None:
        demo_user = User(
            email=DEMO_USER_EMAIL,
            full_name=DEMO_USER_NAME,
            password_hash=hash_password(DEMO_USER_PASSWORD),
            role="owner",
            factory_id=factory_by_code["fac-01"].id,
            is_active=True,
        )
        db.add(demo_user)
        db.flush()
        counts["users"] += 1

    part_by_code: dict[str, InventoryItem] = {}
    for code, fac_code, name, part_no, category, qty, cond, price, specs, keywords in DEMO_INVENTORY:
        item = db.query(InventoryItem).filter(InventoryItem.code == code).first()
        if item is None:
            item = InventoryItem(
                code=code,
                factory_id=factory_by_code[fac_code].id,
                name=name,
                part_number=part_no,
                category=category,
                quantity=qty,
                condition=cond,
                unit_price_inr=price,
                specs=specs,
                keywords=keywords,
                is_simulated=True,
            )
            db.add(item)
            db.flush()
            counts["inventory"] += 1
        part_by_code[code] = item

    for req_code, part_code, req_fac_code, sup_fac_code, qty, urgency, status, note in DEMO_REQUESTS:
        existing_req = (
            db.query(SparePartRequest)
            .filter(SparePartRequest.request_code == req_code)
            .first()
        )
        if existing_req is None:
            req = SparePartRequest(
                request_code=req_code,
                part_id=part_by_code[part_code].id,
                requester_factory_id=factory_by_code[req_fac_code].id,
                supplier_factory_id=factory_by_code[sup_fac_code].id,
                created_by_user_id=demo_user.id if req_fac_code == "fac-01" else None,
                quantity=qty,
                urgency=urgency,
                status=status,
                note=note,
                is_simulated=True,
            )
            db.add(req)
            counts["requests"] += 1

    db.commit()
    return counts


def main() -> None:
    init_db()
    with SessionLocal() as db:
        inserted = seed_database(db)
    print(f"Seed complete (simulated Auto Nagar demo data): {inserted}")


if __name__ == "__main__":
    main()