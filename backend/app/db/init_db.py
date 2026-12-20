from app.db.base import Base
from app.db.session import engine
from app import models  # noqa: F401  Ensure all models are registered on Base.metadata


def init_db() -> None:
    Base.metadata.create_all(bind=engine)