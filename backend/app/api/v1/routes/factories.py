import math

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_factory
from app.db.session import get_db
from app.models.factory import Factory
from app.schemas.auth import FactoryRead

router = APIRouter(prefix="/factories", tags=["factories"])


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


@router.get("", response_model=list[FactoryRead])
def list_factories(
    db: Session = Depends(get_db),
    current_factory: Factory = Depends(get_current_factory),
) -> list[FactoryRead]:
    factories = db.query(Factory).filter(Factory.is_active.is_(True)).order_by(Factory.id.asc()).all()
    results: list[FactoryRead] = []
    for factory in factories:
        distance = None
        if factory.id == current_factory.id:
            distance = 0.0
        elif (
            current_factory.latitude is not None
            and current_factory.longitude is not None
            and factory.latitude is not None
            and factory.longitude is not None
        ):
            distance = _haversine_km(
                current_factory.latitude,
                current_factory.longitude,
                factory.latitude,
                factory.longitude,
            )
        results.append(
            FactoryRead(
                id=factory.id,
                code=factory.code,
                name=factory.name,
                factory_type=factory.factory_type,
                location=factory.location,
                latitude=factory.latitude,
                longitude=factory.longitude,
                response_time=factory.response_time,
                is_active=factory.is_active,
                is_simulated=factory.is_simulated,
                verification_status=factory.verification_status,
                distance_km=distance,
            )
        )
    return results