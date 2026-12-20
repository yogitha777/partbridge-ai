from fastapi import APIRouter, Depends
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.factory import Factory
from app.models.inventory import InventoryItem
from app.models.request import SparePartRequest
from app.models.user import User

router = APIRouter(prefix="/analytics", tags=["analytics"])

ASSUMED_HOURS_SAVED_PER_COMPLETED = 18
ASSUMED_DOWNTIME_COST_INR_PER_HOUR = 5000


@router.get("/summary")
def get_analytics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    my_factory_id = current_user.factory_id

    factories = db.query(Factory).filter(Factory.is_active.is_(True)).all()
    items = db.query(InventoryItem).all()
    my_requests = (
        db.query(SparePartRequest)
        .filter(
            or_(
                SparePartRequest.requester_factory_id == my_factory_id,
                SparePartRequest.supplier_factory_id == my_factory_id,
            )
        )
        .all()
    )

    total_parts_listed = len(items)
    total_units_available = sum(item.quantity for item in items)

    external_factories = [f for f in factories if f.id != my_factory_id]
    simulated_suppliers_count = sum(1 for f in external_factories if f.is_simulated)

    incoming_count = sum(1 for r in my_requests if r.supplier_factory_id == my_factory_id)
    outgoing_count = sum(1 for r in my_requests if r.requester_factory_id == my_factory_id)

    requests_by_status = {"Pending": 0, "Accepted": 0, "Rejected": 0, "Completed": 0}
    for req in my_requests:
        if req.status in requests_by_status:
            requests_by_status[req.status] += 1
        else:
            requests_by_status[req.status] = 1

    accepted_or_completed = requests_by_status["Accepted"] + requests_by_status["Completed"]
    completed_count = requests_by_status["Completed"]

    # Inventory breakdown by category
    category_map: dict[str, dict[str, int]] = {}
    for item in items:
        bucket = category_map.setdefault(item.category, {"parts_count": 0, "units": 0})
        bucket["parts_count"] += 1
        bucket["units"] += item.quantity
    inventory_by_category = [
        {"category": cat, "parts_count": data["parts_count"], "units": data["units"]}
        for cat, data in sorted(category_map.items(), key=lambda kv: (-kv[1]["parts_count"], kv[0]))
    ]

    # Supplier stock & request activity (counts only requests involving the current user's factory)
    parts_by_factory: dict[int, int] = {}
    units_by_factory: dict[int, int] = {}
    for item in items:
        parts_by_factory[item.factory_id] = parts_by_factory.get(item.factory_id, 0) + 1
        units_by_factory[item.factory_id] = units_by_factory.get(item.factory_id, 0) + item.quantity

    req_by_factory: dict[int, int] = {}
    for req in my_requests:
        other_id = (
            req.requester_factory_id
            if req.supplier_factory_id == my_factory_id
            else req.supplier_factory_id
        )
        req_by_factory[other_id] = req_by_factory.get(other_id, 0) + 1

    supplier_activity = [
        {
            "factory_id": f.id,
            "name": f.name,
            "factory_type": f.factory_type,
            "is_simulated": f.is_simulated,
            "verification_status": f.verification_status,
            "available_parts_count": parts_by_factory.get(f.id, 0),
            "total_units": units_by_factory.get(f.id, 0),
            "request_count": req_by_factory.get(f.id, 0),
        }
        for f in sorted(external_factories, key=lambda fac: (-req_by_factory.get(fac.id, 0), -parts_by_factory.get(fac.id, 0), fac.name))
    ]

    est_hours_saved = completed_count * ASSUMED_HOURS_SAVED_PER_COMPLETED
    est_cost_savings = est_hours_saved * ASSUMED_DOWNTIME_COST_INR_PER_HOUR

    return {
        "total_parts_listed": total_parts_listed,
        "total_units_available": total_units_available,
        "external_suppliers_count": len(external_factories),
        "simulated_suppliers_count": simulated_suppliers_count,
        "incoming_requests": incoming_count,
        "outgoing_requests": outgoing_count,
        "total_requests": len(my_requests),
        "accepted_or_completed_requests": accepted_or_completed,
        "requests_by_status": requests_by_status,
        "inventory_by_category": inventory_by_category,
        "supplier_activity": supplier_activity,
        "match_telemetry_available": False,
        "match_telemetry_note": (
            "Search match logs are not persisted in SQLite yet, so exact vs. potential "
            "search totals are intentionally not fabricated."
        ),
        "estimated_savings": {
            "is_illustrative": True,
            "completed_requests_counted": completed_count,
            "assumed_hours_saved_per_request": ASSUMED_HOURS_SAVED_PER_COMPLETED,
            "assumed_downtime_cost_inr_per_hour": ASSUMED_DOWNTIME_COST_INR_PER_HOUR,
            "estimated_downtime_hours_saved": est_hours_saved,
            "estimated_cost_savings_inr": est_cost_savings,
            "disclaimer": (
                "Illustrative estimate only based on stated placeholder assumptions and "
                "completed demo requests. Does NOT represent verified real-world factory savings."
            ),
        },
    }