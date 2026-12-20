"""Security utilities for authentication."""

import time
from datetime import datetime, timedelta

from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status, Cookie
from sqlalchemy.orm import Session

from app.core.database import User as UserModel, Session as SessionModel, get_db
from app.core.config import settings

# Password hashing with bcrypt
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
SECRET_KEY = settings.SECRET_KEY
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password."""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: timedelta = None) -> str:
    """Create a JWT access token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """Decode a JWT token."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


def verify_password_hash(password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    return pwd_context.verify(password, hashed_password)


def get_current_user(
    db: Session = Depends(get_db),
    access_token: str = Cookie(None, alias="access_token"),
):
    """Get the current authenticated user from the JWT cookie."""
    if access_token is None:
        return None

    payload = decode_token(access_token)
    if payload is None:
        return None

    user_id: str = payload.get("sub")
    if user_id is None:
        return None

    user = db.query(UserModel).filter(UserModel.id == int(user_id)).first()
    if user is None:
        return None

    # Check if user is active
    if not user.is_active:
        return None

    # Check if user has an active session
    active_session = (
        db.query(SessionModel)
        .filter(
            SessionModel.user_id == user.id,
            SessionModel.session_key == access_token,
            SessionModel.expires_at > datetime.utcnow(),
        )
        .first()
    )
    if active_session is None:
        # No active session found - user may have logged out
        return None

    return user


def get_optional_current_user(
    db: Session = Depends(get_db),
    access_token: str = Cookie(None, alias="access_token"),
):
    """Get the current user if authenticated, None otherwise."""
    if access_token is None:
        return None
    payload = decode_token(access_token)
    if payload is None:
        return None
    user_id: str = payload.get("sub")
    if user_id is None:
        return None
    user = db.query(UserModel).filter(UserModel.id == int(user_id)).first()
    if user is None:
        return None
    if not user.is_active:
        return None
    # Check if user has an active session
    active_session = (
        db.query(SessionModel)
        .filter(
            SessionModel.user_id == user.id,
            SessionModel.session_key == access_token,
            SessionModel.expires_at > datetime.utcnow(),
        )
        .first()
    )
    if active_session is None:
        return None
    return user