from typing import Literal

from pydantic import BaseModel

from app.schemas.auth import FactoryRead
from app.schemas.inventory import InventoryRead


class SpecComparisonRead(BaseModel):
    attribute: str
    label: str
    query_value: str | None = None
    item_value: str | None = None
    status: Literal["matched", "conflicting", "missing"]
    reason: str


class InventoryMatchRead(BaseModel):
    item: InventoryRead
    supplier: FactoryRead
    distance_km: float | None = None
    available_quantity: int
    classification: Literal["exact", "potential"]
    compatibility_score: int
    explanation: str
    human_verification_required: bool
    verification_warning: str
    matched_specs: list[SpecComparisonRead]
    conflicting_specs: list[SpecComparisonRead]
    missing_specs: list[SpecComparisonRead]


class InventoryMatchResponse(BaseModel):
    query: str
    engine: str = "deterministic-python-spec-matcher"
    exact_count: int
    potential_count: int
    message: str
    matches: list[InventoryMatchRead]