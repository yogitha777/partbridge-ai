from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.api.v1.routes.factories import _haversine_km
from app.core.deps import get_current_factory
from app.db.session import get_db
from app.matching.engine import evaluate_match
from app.models.factory import Factory
from app.models.inventory import InventoryItem
from app.schemas.auth import FactoryRead
from app.schemas.inventory import InventoryCreate, InventoryRead, InventoryUpdate
from app.schemas.matching import (
    InventoryMatchRead,
    InventoryMatchResponse,
    SpecComparisonRead,
)

router = APIRouter(prefix="/inventory", tags=["inventory"])


def _serialize_item(item: InventoryItem) -> InventoryRead:
    kw_list = [k.strip() for k in (item.keywords or "").split(",") if k.strip()]
    return InventoryRead(
        id=item.id,
        code=item.code,
        name=item.name,
        part_number=item.part_number,
        category=item.category,
        quantity=item.quantity,
        condition=item.condition,
        unit_price_inr=item.unit_price_inr,
        specs=item.specs,
        keywords=kw_list,
        factory_id=item.factory_id,
        factory_name=item.factory.name if item.factory else "",
        factory_location=item.factory.location if item.factory else "",
        is_simulated=item.is_simulated,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


def _derive_keywords(payload_keywords: list[str], name: str, part_number: str, category: str, specs: str) -> str:
    if payload_keywords:
        cleaned = {k.strip().lower() for k in payload_keywords if k.strip()}
    else:
        raw = f"{name} {part_number} {category} {specs}".lower()
        tokens = raw.replace("|", " ").replace(",", " ").replace("(", " ").replace(")", " ").split()
        cleaned = {t for t in tokens if len(t) >= 2}
    return ",".join(sorted(cleaned))


def _distance_to(current_factory: Factory, other: Factory) -> float | None:
    if other.id == current_factory.id:
        return 0.0
    if (
        current_factory.latitude is not None
        and current_factory.longitude is not None
        and other.latitude is not None
        and other.longitude is not None
    ):
        return _haversine_km(
            current_factory.latitude,
            current_factory.longitude,
            other.latitude,
            other.longitude,
        )
    return None


@router.get("/matches", response_model=InventoryMatchResponse)
def match_inventory(
    q: str = Query(..., min_length=1, max_length=300),
    include_own: bool = Query(default=True),
    db: Session = Depends(get_db),
    current_factory: Factory = Depends(get_current_factory),
) -> InventoryMatchResponse:
    cleaned_query = q.strip()
    if not cleaned_query:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Search query cannot be blank.",
        )

    query = db.query(InventoryItem).options(joinedload(InventoryItem.factory))
    if not include_own:
        query = query.filter(InventoryItem.factory_id != current_factory.id)
    items = query.all()

    matched: list[InventoryMatchRead] = []
    for item in items:
        if item.factory is None or not item.factory.is_active:
            continue
        result = evaluate_match(
            cleaned_query,
            name=item.name,
            part_number=item.part_number,
            category=item.category,
            specs_text=item.specs,
            keywords_text=item.keywords,
            condition=item.condition,
            is_simulated=item.is_simulated,
        )
        if result is None:
            continue

        dist = _distance_to(current_factory, item.factory)
        matched.append(
            InventoryMatchRead(
                item=_serialize_item(item),
                supplier=FactoryRead(
                    id=item.factory.id,
                    code=item.factory.code,
                    name=item.factory.name,
                    factory_type=item.factory.factory_type,
                    location=item.factory.location,
                    latitude=item.factory.latitude,
                    longitude=item.factory.longitude,
                    response_time=item.factory.response_time,
                    is_active=item.factory.is_active,
                    is_simulated=item.factory.is_simulated,
                    verification_status=item.factory.verification_status,
                    distance_km=dist,
                ),
                distance_km=dist,
                available_quantity=item.quantity,
                classification=result.classification,
                compatibility_score=result.score,
                explanation=result.explanation,
                human_verification_required=result.human_verification_required,
                verification_warning=result.verification_warning,
                matched_specs=[SpecComparisonRead(**vars(s)) for s in result.matched_specs],
                conflicting_specs=[SpecComparisonRead(**vars(s)) for s in result.conflicting_specs],
                missing_specs=[SpecComparisonRead(**vars(s)) for s in result.missing_specs],
            )
        )

    matched.sort(
        key=lambda m: (
            0 if m.classification == "exact" else 1,
            -m.compatibility_score,
            m.distance_km if m.distance_km is not None else 9999.0,
        )
    )

    exact_count = sum(1 for m in matched if m.classification == "exact")
    potential_count = sum(1 for m in matched if m.classification == "potential")
    if not matched:
        message = (
            f"No matching spare parts found for '{cleaned_query}'. "
            "Try a base part number, component category, or specific dimensions/ratings."
        )
    elif exact_count > 0:
        message = (
            f"Found {exact_count} exact part-number match(es) and {potential_count} "
            "potential alternative(s) requiring specification review."
        )
    else:
        message = (
            f"No exact part-number match found. Showing {potential_count} potential match(es) — "
            "Human Verification Required before ordering or installing."
        )

    return InventoryMatchResponse(
        query=cleaned_query,
        exact_count=exact_count,
        potential_count=potential_count,
        message=message,
        matches=matched,
    )


@router.get("", response_model=list[InventoryRead])
def list_inventory(
    q: str | None = Query(default=None, max_length=200),
    category: str | None = Query(default=None, max_length=80),
    condition: str | None = Query(default=None, max_length=40),
    scope: str = Query(default="all", pattern="^(all|mine|nearby)$"),
    db: Session = Depends(get_db),
    current_factory: Factory = Depends(get_current_factory),
) -> list[InventoryRead]:
    query = db.query(InventoryItem).options(joinedload(InventoryItem.factory))

    if category and category != "All":
        query = query.filter(InventoryItem.category == category)
    if condition and condition != "All":
        query = query.filter(InventoryItem.condition == condition)
    if scope == "mine":
        query = query.filter(InventoryItem.factory_id == current_factory.id)
    elif scope == "nearby":
        query = query.filter(InventoryItem.factory_id != current_factory.id)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                InventoryItem.name.ilike(pattern),
                InventoryItem.part_number.ilike(pattern),
                InventoryItem.category.ilike(pattern),
                InventoryItem.specs.ilike(pattern),
                InventoryItem.keywords.ilike(pattern),
            )
        )

    items = query.order_by(InventoryItem.created_at.desc(), InventoryItem.id.desc()).all()
    return [_serialize_item(item) for item in items]


@router.get("/{item_id}", response_model=InventoryRead)
def get_inventory_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_factory: Factory = Depends(get_current_factory),
) -> InventoryRead:
    item = (
        db.query(InventoryItem)
        .options(joinedload(InventoryItem.factory))
        .filter(InventoryItem.id == item_id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found.")
    return _serialize_item(item)


@router.post("", response_model=InventoryRead, status_code=status.HTTP_201_CREATED)
def create_inventory_item(
    payload: InventoryCreate,
    db: Session = Depends(get_db),
    current_factory: Factory = Depends(get_current_factory),
) -> InventoryRead:
    keywords_str = _derive_keywords(
        payload.keywords,
        payload.name,
        payload.part_number,
        payload.category,
        payload.specs,
    )
    item = InventoryItem(
        name=payload.name,
        part_number=payload.part_number,
        category=payload.category,
        quantity=payload.quantity,
        condition=payload.condition,
        unit_price_inr=payload.unit_price_inr,
        specs=payload.specs,
        keywords=keywords_str,
        factory_id=current_factory.id,
        is_simulated=current_factory.is_simulated,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    loaded = (
        db.query(InventoryItem)
        .options(joinedload(InventoryItem.factory))
        .filter(InventoryItem.id == item.id)
        .one()
    )
    return _serialize_item(loaded)


@router.patch("/{item_id}", response_model=InventoryRead)
def update_inventory_item(
    item_id: int,
    payload: InventoryUpdate,
    db: Session = Depends(get_db),
    current_factory: Factory = Depends(get_current_factory),
) -> InventoryRead:
    item = (
        db.query(InventoryItem)
        .options(joinedload(InventoryItem.factory))
        .filter(InventoryItem.id == item_id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found.")
    if item.factory_id != current_factory.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only modify your own factory's inventory items.",
        )

    updates = payload.model_dump(exclude_unset=True)
    if "keywords" in updates and updates["keywords"] is not None:
        item.keywords = _derive_keywords(
            updates.pop("keywords"),
            updates.get("name", item.name),
            updates.get("part_number", item.part_number),
            updates.get("category", item.category),
            updates.get("specs", item.specs),
        )
    for field, value in updates.items():
        if value is not None:
            setattr(item, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(item)
    return _serialize_item(item)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_inventory_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_factory: Factory = Depends(get_current_factory),
) -> Response:
    item = db.get(InventoryItem, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found.")
    if item.factory_id != current_factory.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own factory's inventory items.",
        )
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)