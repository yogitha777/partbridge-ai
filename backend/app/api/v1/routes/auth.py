from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.config import DEFAULT_REGION_CENTER
from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models.factory import Factory
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserRead

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    email_normalized = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == email_normalized).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    factory = Factory(
        name=payload.factory_name,
        factory_type=payload.factory_type,
        location=payload.location,
        latitude=DEFAULT_REGION_CENTER["latitude"],
        longitude=DEFAULT_REGION_CENTER["longitude"],
        is_active=True,
        is_simulated=False,
        verification_status="UNVERIFIED",
    )
    db.add(factory)
    db.flush()

    user = User(
        email=email_normalized,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role="owner",
        factory_id=factory.id,
        is_active=True,
    )
    db.add(user)
    db.commit()

    created_user = (
        db.query(User)
        .options(joinedload(User.factory))
        .filter(User.id == user.id)
        .one()
    )
    token, expires_in = create_access_token(subject=str(created_user.id))
    return TokenResponse(
        access_token=token,
        expires_in=expires_in,
        user=UserRead.model_validate(created_user),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    email_normalized = payload.email.strip().lower()
    user = (
        db.query(User)
        .options(joinedload(User.factory))
        .filter(User.email == email_normalized)
        .first()
    )
    if (
        user is None
        or not user.is_active
        or user.factory is None
        or not user.factory.is_active
        or not verify_password(payload.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token, expires_in = create_access_token(subject=str(user.id))
    return TokenResponse(
        access_token=token,
        expires_in=expires_in,
        user=UserRead.model_validate(user),
    )


@router.get("/me", response_model=UserRead)
def get_me(current_user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.model_validate(current_user)