from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ConditionType = Literal["New", "Surplus", "Refurbished"]


class InventoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    part_number: str = Field(min_length=1, max_length=100)
    category: str = Field(min_length=2, max_length=80)
    quantity: int = Field(ge=0, le=100000)
    condition: ConditionType = "New"
    unit_price_inr: int = Field(default=0, ge=0, le=100000000)
    specs: str = Field(default="", max_length=1000)
    keywords: list[str] = Field(default_factory=list)

    @field_validator("name", "part_number", "category", "specs")
    @classmethod
    def strip_fields(cls, value: str) -> str:
        return value.strip()

    @field_validator("part_number")
    @classmethod
    def uppercase_part_number(cls, value: str) -> str:
        return value.upper()


class InventoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=180)
    part_number: str | None = Field(default=None, min_length=1, max_length=100)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    quantity: int | None = Field(default=None, ge=0, le=100000)
    condition: ConditionType | None = None
    unit_price_inr: int | None = Field(default=None, ge=0, le=100000000)
    specs: str | None = Field(default=None, max_length=1000)
    keywords: list[str] | None = None

    @field_validator("part_number")
    @classmethod
    def uppercase_part_number(cls, value: str | None) -> str | None:
        return value.strip().upper() if value is not None else None


class InventoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str | None = None
    name: str
    part_number: str
    category: str
    quantity: int
    condition: str
    unit_price_inr: int
    specs: str
    keywords: list[str]
    factory_id: int
    factory_name: str
    factory_location: str
    is_simulated: bool
    created_at: datetime
    updated_at: datetime