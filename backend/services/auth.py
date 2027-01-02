"""Registration and login business logic."""

import re
import secrets

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models.user import User
from schemas.user import SpecRegisterRequest, UserCreate, UserLogin
from utils.security import hash_password, verify_password


class AuthServiceError(Exception):
    """Base class for expected authentication failures."""


class DuplicateUserError(AuthServiceError):
    """Raised when an email or username is already registered."""


class DuplicateEmailError(DuplicateUserError):
    """Raised when an email is already registered (code: email_taken)."""


class DuplicateUsernameError(DuplicateUserError):
    """Raised when a username is already taken."""


class InvalidCredentialsError(AuthServiceError):
    """Raised when the email and password combination does not match."""


class InactiveUserError(AuthServiceError):
    """Raised when the password is correct but the account is disabled."""


def _generate_unique_username(db: Session, email: str) -> str:
    """Derive a clean, unique username handle from an email address."""
    raw_prefix = email.split("@", 1)[0].lower()
    sanitized = re.sub(r"[^a-zA-Z0-9_-]", "_", raw_prefix).strip("_-")
    base = (sanitized or "user")[:36]
    if len(base) < 3:
        base = f"user_{base}"

    candidate = base
    for _ in range(10):
        if db.scalar(select(User.id).where(User.username == candidate)) is None:
            return candidate
        candidate = f"{base[:36]}_{secrets.token_hex(3)}"
    return f"user_{secrets.token_hex(6)}"


def register_user(db: Session, user_in: UserCreate) -> User:
    """Persist a new user from `/api/v1/auth/register` with role fixed to 'user'."""
    if db.scalar(select(User).where(User.email == user_in.email)) is not None:
        raise DuplicateEmailError("Email already registered.")
    if db.scalar(select(User).where(User.username == user_in.username)) is not None:
        raise DuplicateUsernameError("Username already taken.")
    user = User(
        name=user_in.name or user_in.username,
        email=user_in.email,
        username=user_in.username,
        hashed_password=hash_password(user_in.password),
        role="user",
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateEmailError("Email or username already registered.") from exc
    db.refresh(user)
    return user


def register_spec_user(db: Session, user_in: SpecRegisterRequest) -> User:
    """Persist a new user from `/api/auth/register` (`{name, email, password}`)."""
    if db.scalar(select(User).where(User.email == user_in.email)) is not None:
        raise DuplicateEmailError("Email already registered.")

    username = _generate_unique_username(db, user_in.email)
    user = User(
        name=user_in.name,
        email=user_in.email,
        username=username,
        hashed_password=hash_password(user_in.password),
        role="user",
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateEmailError("Email already registered.") from exc
    db.refresh(user)
    return user


def authenticate_user(db: Session, credentials: UserLogin) -> User:
    """Return the active user that matches the login payload."""
    user = db.scalar(select(User).where(User.email == credentials.email))
    password_matches = user is not None and verify_password(
        credentials.password,
        user.hashed_password,
    )
    if user is None or not password_matches:
        raise InvalidCredentialsError("Invalid email or password.")
    if not user.is_active:
        raise InactiveUserError("Inactive user.")
    return user


def get_user_by_id(db: Session, user_id: int) -> User | None:
    """Load a user by primary key."""
    return db.get(User, user_id)
