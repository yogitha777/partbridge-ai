from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.core.security import MAX_BCRYPT_BYTES


class FactoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str | None = None
    name: str
    factory_type: str
    location: str
    latitude: float | None = None
    longitude: float | None = None
    response_time: str
    is_active: bool
    is_simulated: bool
    verification_status: str
    distance_km: float | None = None


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str
    role: str
    factory_id: int
    is_active: bool
    created_at: datetime
    factory: FactoryRead


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    factory_name: str = Field(min_length=2, max_length=150)
    factory_type: Literal[
        "Factory",
        "Partner Factory",
        "Industrial Dealer",
        "Repair Shop",
    ] = "Factory"
    location: str = Field(min_length=3, max_length=255)

    @field_validator("password")
    @classmethod
    def check_bcrypt_byte_limit(cls, value: str) -> str:
        if len(value.encode("utf-8")) > MAX_BCRYPT_BYTES:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value

    @field_validator("full_name", "factory_name", "location")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("password")
    @classmethod
    def check_login_byte_limit(cls, value: str) -> str:
        if len(value.encode("utf-8")) > MAX_BCRYPT_BYTES:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserRead