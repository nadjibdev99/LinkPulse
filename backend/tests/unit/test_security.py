"""Unit tests for Argon2 password hashing and JWT helpers."""

from datetime import UTC, datetime, timedelta

import jwt
import pytest

from config import get_settings
from utils.security import (
    InvalidTokenError,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


@pytest.mark.unit
def test_hash_password_stores_argon2_hash_not_plaintext() -> None:
    """hash_password should return a salted Argon2id hash, never the raw password."""
    password = "Password123"
    hashed = hash_password(password)
    assert hashed != password
    assert password not in hashed
    assert hashed.startswith("$argon2")


@pytest.mark.unit
def test_verify_password_accepts_match_and_rejects_mismatch() -> None:
    """verify_password should succeed only for the original password."""
    hashed = hash_password("Password123")
    assert verify_password("Password123", hashed) is True
    assert verify_password("Password124", hashed) is False
    assert verify_password("Password123", "not-a-valid-hash") is False


@pytest.mark.unit
def test_same_password_produces_different_hashes() -> None:
    """Each hash should include a unique salt."""
    assert hash_password("Password123") != hash_password("Password123")


@pytest.mark.unit
def test_create_and_decode_access_token_round_trip() -> None:
    """A freshly signed token should decode back to the same subject."""
    token = create_access_token("42")
    decoded = decode_access_token(token)
    assert decoded.sub == "42"
    settings = get_settings()
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    assert payload["sub"] == "42"
    assert payload["exp"] > datetime.now(UTC).timestamp()


@pytest.mark.unit
def test_decode_access_token_rejects_expired_token() -> None:
    """Tokens whose exp claim is in the past should be rejected."""
    token = create_access_token("7", expires_delta=timedelta(seconds=-30))
    with pytest.raises(InvalidTokenError, match="expired"):
        decode_access_token(token)


@pytest.mark.unit
def test_decode_access_token_rejects_invalid_token() -> None:
    """Malformed or tampered tokens should be rejected."""
    with pytest.raises(InvalidTokenError, match="Invalid token"):
        decode_access_token("not-a-jwt")
    token = create_access_token("9")
    tampered = token[:-2] + ("aa" if not token.endswith("aa") else "bb")
    with pytest.raises(InvalidTokenError, match="Invalid token"):
        decode_access_token(tampered)
