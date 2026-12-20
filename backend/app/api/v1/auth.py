"""Authentication routes for registration and login."""

import re
import threading
import time

from fastapi import APIRouter, Body, Cookie, Depends, HTTPException, Request, status, Response
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from app.core.database import get_db, User as UserModel, Session as SessionModel
from app.core.config import settings
from app.core.security import verify_password, get_password_hash, create_access_token


router = APIRouter(prefix="/auth", tags=["auth"])

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PASSWORD_MIN_LENGTH = 6
# bcrypt only uses the first 72 bytes of a password, so longer secrets give a
# false sense of strength (and can silently collide).
PASSWORD_MAX_LENGTH = 72

# Simple in-process rate limiting for credential endpoints.
# NOTE: per-process only - a multi-instance deployment should use shared
# storage (see docs/SECURITY.md).
_RATE_WINDOW_SECONDS = 60.0
_MAX_TRACKED_KEYS = 10_000
_attempts: dict[str, list[float]] = {}
_attempts_lock = threading.Lock()


def _enforce_auth_rate_limit(request: Request, email: str) -> None:
    """Limit attempts per client IP + email to slow down brute force."""
    limit = max(1, settings.AUTH_RATE_LIMIT_PER_MINUTE)
    client_ip = request.client.host if request.client else "unknown"
    key = f"{client_ip}:{(email or '').strip().lower()}"
    now = time.monotonic()

    with _attempts_lock:
        if len(_attempts) > _MAX_TRACKED_KEYS:
            for stale in [
                k for k, v in _attempts.items()
                if not v or v[-1] <= now - _RATE_WINDOW_SECONDS
            ]:
                _attempts.pop(stale, None)

        recent = [t for t in _attempts.get(key, []) if t > now - _RATE_WINDOW_SECONDS]
        if len(recent) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many attempts. Please wait a minute and try again.",
            )
        recent.append(now)
        _attempts[key] = recent


def _validate_registration(email: str, password: str, full_name: str) -> tuple[str, str, str]:
    email = (email or "").strip()
    if not email or len(email) > 254 or not EMAIL_PATTERN.match(email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid email address",
        )
    if len(password or "") < PASSWORD_MIN_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Password must be at least {PASSWORD_MIN_LENGTH} characters",
        )
    if len(password) > PASSWORD_MAX_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Password must be at most {PASSWORD_MAX_LENGTH} characters",
        )
    full_name = (full_name or "").strip()
    if not full_name or len(full_name) > 200:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid full name",
        )
    return email, password, full_name


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    email: str = Body(...),
    password: str = Body(...),
    full_name: str = Body(...),
):
    """Register a new user."""
    email, password, full_name = _validate_registration(email, password, full_name)
    _enforce_auth_rate_limit(request, email)

    # Check if user already exists
    existing_user = db.query(UserModel).filter(UserModel.email == email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Hash password
    hashed_password = get_password_hash(password)

    # Create user
    db_user = UserModel(
        email=email,
        full_name=full_name,
        hashed_password=hashed_password,
        is_active=True,
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Create access token first (to use as session key)
    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": str(db_user.id)}, expires_delta=access_token_expires
    )

    # Create session record using the access token as the session key
    db_session = SessionModel(
        user_id=db_user.id,
        session_key=access_token,
        expires_at=datetime.utcnow() + timedelta(minutes=30),
    )
    db.add(db_session)
    db.commit()

    # Set auth cookie
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="lax",
        max_age=30 * 60,
    )

    return {"message": "User registered successfully"}


@router.post("/login")
def login(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    email: str = Body(...),
    password: str = Body(...),
):
    """Login with email and password."""
    email = (email or "").strip()
    _enforce_auth_rate_limit(request, email)

    user = db.query(UserModel).filter(UserModel.email == email).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    # Create access token first (to use as session key)
    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": str(user.id)}, expires_delta=access_token_expires
    )

    # Revoke any existing active sessions for this user
    db.query(SessionModel).filter(SessionModel.user_id == user.id).delete()
    # Create session record using the access token as the session key
    db_session = SessionModel(
        user_id=user.id,
        session_key=access_token,
        expires_at=datetime.utcnow() + timedelta(minutes=30),
    )
    db.add(db_session)
    db.commit()

    # Set auth cookie
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="lax",
        max_age=30 * 60,
    )

    return {"message": "Login successful"}


@router.post("/logout")
def logout(
    response: Response,
    db: Session = Depends(get_db),
    access_token: str = Cookie(None, alias="access_token"),
):
    """Logout and clear the auth cookie. Invalidates the server-side session."""
    # Invalidate the server-side session
    if access_token:
        db.query(SessionModel).filter(SessionModel.session_key == access_token).delete()
        db.commit()

    # Clear the auth cookie
    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="lax",
    )
    return {"message": "Logout successful"}