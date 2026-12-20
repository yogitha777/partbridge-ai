from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.factory import Factory

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_factory(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Factory:
    auth_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required or token is invalid/expired.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise auth_error

    try:
        payload = decode_access_token(credentials.credentials)
        factory_id = int(payload["sub"])
    except (ValueError, TypeError, KeyError):
        raise auth_error

    factory = db.get(Factory, factory_id)
    if factory is None or not factory.is_active:
        raise auth_error
    return factory
