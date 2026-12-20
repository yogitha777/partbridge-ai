from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.inventory import InventoryItem
from app.models.request import SparePartRequest
from app.models.user import User
from app.schemas.request import RequestCreate, RequestRead, RequestStatusUpdate

router = APIRouter(prefix="/requests", tags=["requests"])


def _serialize_request(req: SparePartRequest, my_factory_id: int) -> RequestRead:
    is_incoming = req.supplier_factory_id == my_factory_id
    counterparty = req.requester_factory if is_incoming else req.supplier_factory
    return RequestRead(
        id=req.id,
        request_code=req.request_code,
        direction="incoming" if is_incoming else "outgoing",
        part_id=req.part_id,
        part_name=req.part.name if req.part else "",
        part_number=req.part.part_number if req.part else "",
        counterparty_factory_id=counterparty.id if counterparty else 0,
        counterparty_name=counterparty.name if counterparty else "",
        quantity=req.quantity,
        urgency=req.urgency,
        status=req.status,
        note=req.note,
        is_simulated=req.is_simulated,
        created_at=req.created_at,
        updated_at=req.updated_at,
    )


def _next_request_code(db: Session) -> str:
    max_id = db.query(func.max(SparePartRequest.id)).scalar() or 0
    return f"REQ-{2042 + max_id}"


@router.get("", response_model=list[RequestRead])
def list_requests(
    direction: str = Query(default="all", pattern="^(all|incoming|outgoing)$"),
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[RequestRead]:
    my_factory_id = current_user.factory_id
    query = (
        db.query(SparePartRequest)
        .options(
            joinedload(SparePartRequest.part),
            joinedload(SparePartRequest.requester_factory),
            joinedload(SparePartRequest.supplier_factory),
        )
    )

    if direction == "incoming":
        query = query.filter(SparePartRequest.supplier_factory_id == my_factory_id)
    elif direction == "outgoing":
        query = query.filter(SparePartRequest.requester_factory_id == my_factory_id)
    else:
        query = query.filter(
            or_(
                SparePartRequest.requester_factory_id == my_factory_id,
                SparePartRequest.supplier_factory_id == my_factory_id,
            )
        )

    if status_filter and status_filter != "All":
        query = query.filter(SparePartRequest.status == status_filter)

    rows = query.order_by(SparePartRequest.created_at.desc(), SparePartRequest.id.desc()).all()
    return [_serialize_request(row, my_factory_id) for row in rows]


@router.post("", response_model=RequestRead, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: RequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RequestRead:
    part = (
        db.query(InventoryItem)
        .options(joinedload(InventoryItem.factory))
        .filter(InventoryItem.id == payload.part_id)
        .first()
    )
    if part is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Requested spare part not found.")
    if part.factory_id == current_user.factory_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create a spare-part request for your own factory's inventory.",
        )
    if payload.quantity > part.quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested quantity exceeds available stock ({part.quantity}).",
        )

    note_text = payload.note.strip() or (
        f"Requesting {payload.quantity} unit(s) of {part.part_number} from {part.factory.name}."
    )
    req = SparePartRequest(
        request_code=_next_request_code(db),
        part_id=part.id,
        requester_factory_id=current_user.factory_id,
        supplier_factory_id=part.factory_id,
        created_by_user_id=current_user.id,
        quantity=payload.quantity,
        urgency=payload.urgency,
        status="Pending",
        note=note_text,
        is_simulated=bool(part.is_simulated or current_user.factory.is_simulated),
    )
    db.add(req)
    db.commit()

    loaded = (
        db.query(SparePartRequest)
        .options(
            joinedload(SparePartRequest.part),
            joinedload(SparePartRequest.requester_factory),
            joinedload(SparePartRequest.supplier_factory),
        )
        .filter(SparePartRequest.id == req.id)
        .one()
    )
    return _serialize_request(loaded, current_user.factory_id)


@router.patch("/{request_id}/status", response_model=RequestRead)
def update_request_status(
    request_id: int,
    payload: RequestStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RequestRead:
    req = (
        db.query(SparePartRequest)
        .options(
            joinedload(SparePartRequest.part),
            joinedload(SparePartRequest.requester_factory),
            joinedload(SparePartRequest.supplier_factory),
        )
        .filter(SparePartRequest.id == request_id)
        .first()
    )
    if req is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found.")

    my_factory_id = current_user.factory_id
    is_supplier = req.supplier_factory_id == my_factory_id
    is_requester = req.requester_factory_id == my_factory_id
    if not (is_supplier or is_requester):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update this request.",
        )

    next_status = payload.status
    if req.status == "Pending" and next_status in {"Accepted", "Rejected"}:
        if not is_supplier:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the supplying factory can accept or reject a pending request.",
            )
    elif req.status == "Accepted" and next_status == "Completed":
        pass
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status transition from {req.status} to {next_status}.",
        )

    req.status = next_status
    db.commit()
    db.refresh(req)
    return _serialize_request(req, my_factory_id)