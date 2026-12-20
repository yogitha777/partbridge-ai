from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

UrgencyType = Literal["Standard", "Urgent", "Line Down"]
RequestStatusType = Literal["Pending", "Accepted", "Rejected", "Completed"]


class RequestCreate(BaseModel):
    part_id: int = Field(gt=0)
    quantity: int = Field(ge=1, le=100000)
    urgency: UrgencyType = "Standard"
    note: str = Field(default="", max_length=1000)


class RequestStatusUpdate(BaseModel):
    status: RequestStatusType


class RequestRead(BaseModel):
    id: int
    request_code: str
    direction: Literal["incoming", "outgoing"]
    part_id: int
    part_name: str
    part_number: str
    counterparty_factory_id: int
    counterparty_name: str
    quantity: int
    urgency: str
    status: str
    note: str
    is_simulated: bool
    created_at: datetime
    updated_at: datetime