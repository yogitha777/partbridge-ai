"""Minimal Factory model stub for Phase 1 import integrity.

The full Factory schema, registration, login, and profile endpoints
will be implemented in Phase 3 (Backend, database and authentication).
"""

from sqlalchemy import Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Factory(Base):
    __tablename__ = "factories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)