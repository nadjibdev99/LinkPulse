"""Password hashing and JWT helpers for LinkPulse authentication."""

from datetime import UTC, datetime, timedelta

import bcrypt
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from config import get_settings
from schemas.user import TokenData

# Shared Argon2id hasher; hashes fit inside VARCHAR(255).
_password_hasher = PasswordHasher()


class InvalidTokenError(Exception):
    """Raised when a JWT is malformed or fails signature validation."""


class TokenExpiredError(InvalidTokenError):
    """Raised when a JWT's exp claim is in the past."""


def hash_password(password: str) -> str:
    """Hash a plain-text password with Argon2id for storage."""
    return _password_hasher.hash(password)


def hash_password_bcrypt(password: str) -> str:
    """Hash a plain-text password with bcrypt when explicitly requested."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed_password: str) -> bool:
    """Verify a password against either an Argon2id or bcrypt hash."""
    if not hashed_password:
        return False
    if hashed_password.startswith(("$2a$", "$2b$", "$2y$")):
        try:
            return bcrypt.checkpw(
                password.encode("utf-8"),
                hashed_password.encode("utf-8"),
            )
        except ValueError:
            return False
    try:
        return _password_hasher.verify(hashed_password, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def create_access_token(
    subject: str,
    expires_delta: timedelta | None = None,
    *,
    role: str = "user",
) -> str:
    """Sign a JWT with ``sub``, ``role``, ``iat``, and ``exp`` claims."""
    settings = get_settings()
    issued_at = datetime.now(UTC)
    if expires_delta is None:
        expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": subject,
        "role": role,
        "iat": issued_at,
        "exp": issued_at + expires_delta,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> TokenData:
    """Validate a JWT and return its subject and role payload."""
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise TokenExpiredError("Token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise InvalidTokenError("Invalid token.") from exc

    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject.strip():
        raise InvalidTokenError("Invalid token.")
    role = payload.get("role")
    return TokenData(
        sub=subject,
        role=role if isinstance(role, str) and role.strip() else "user",
    )
