"""Unit tests for Phase 3B Pydantic v2 schemas and validation rules."""

from datetime import UTC, datetime, timedelta

import pytest
from pydantic import ValidationError

from models import Click, Link, User
from schemas import (
    ClickResponse,
    LinkCreate,
    LinkResponse,
    LinkUpdate,
    UserCreate,
    UserLogin,
    UserResponse,
)


@pytest.mark.unit
def test_user_create_normalizes_email_and_rejects_weak_password() -> None:
    """UserCreate normalizes email and rejects weak passwords."""
    valid = UserCreate(
        email="  Alice@Example.COM ",
        username=" alice_01 ",
        password="Password123",
    )
    assert valid.email == "alice@example.com"
    assert valid.username == "alice_01"

    with pytest.raises(ValidationError):
        UserCreate(
            email="alice@example.com", username="alice_01", password="onlyletters"
        )

    with pytest.raises(ValidationError):
        UserCreate(email="alice@example.com", username="ab", password="Password123")


@pytest.mark.unit
def test_user_response_never_exposes_hashed_password() -> None:
    """UserResponse mapped from ORM User must omit hashed_password."""
    orm_user = User(
        id=1,
        email="alice@example.com",
        username="alice",
        hashed_password="$2b$12$supersecrethashedpassword",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    dumped = UserResponse.model_validate(orm_user).model_dump()
    assert "hashed_password" not in dumped
    assert "password" not in dumped
    assert dumped["email"] == "alice@example.com"


@pytest.mark.unit
def test_user_login_normalizes_email() -> None:
    """UserLogin should trim and lowercase email."""
    login = UserLogin(email=" Bob@Example.COM ", password="secret")
    assert login.email == "bob@example.com"


@pytest.mark.unit
def test_link_create_validates_url_alias_expiration_and_max_clicks() -> None:
    """LinkCreate rejects bad URLs, reserved aliases, past dates, and invalid limits."""
    future = datetime.now(UTC) + timedelta(days=3)
    valid = LinkCreate(
        original_url="https://example.com/docs",
        title="  Docs Link ",
        custom_alias="my-docs",
        expires_at=future,
        max_clicks=100,
    )
    assert valid.title == "Docs Link"
    assert valid.custom_alias == "my-docs"
    assert valid.max_clicks == 100

    # Invalid URL scheme
    with pytest.raises(ValidationError):
        LinkCreate(original_url="javascript:alert(1)")

    # Reserved alias
    with pytest.raises(ValidationError):
        LinkCreate(original_url="https://example.com", custom_alias="health")

    # Expiration in the past
    with pytest.raises(ValidationError):
        LinkCreate(
            original_url="https://example.com",
            expires_at=datetime.now(UTC) - timedelta(minutes=5),
        )

    # Zero or negative max_clicks
    with pytest.raises(ValidationError):
        LinkCreate(original_url="https://example.com", max_clicks=0)


@pytest.mark.unit
def test_link_update_allows_partial_fields_and_validates_constraints() -> None:
    """LinkUpdate supports partial updates and validates provided fields."""
    patch = LinkUpdate(is_active=False, max_clicks=250)
    assert patch.is_active is False
    assert patch.max_clicks == 250
    assert patch.original_url is None

    with pytest.raises(ValidationError):
        LinkUpdate(max_clicks=-1)


@pytest.mark.unit
def test_link_and_click_responses_from_orm_models() -> None:
    """LinkResponse and ClickResponse should serialize from ORM models cleanly."""
    now = datetime.now(UTC)
    orm_link = Link(
        id=10,
        user_id=1,
        original_url="https://example.com",
        short_code="Xy90Ab",
        title="Campaign",
        is_custom_alias=False,
        is_active=True,
        expires_at=None,
        max_clicks=50,
        click_count=3,
        created_at=now,
        updated_at=now,
    )
    link_data = LinkResponse.model_validate(orm_link).model_dump()
    assert link_data["short_code"] == "Xy90Ab"
    assert link_data["click_count"] == 3

    orm_click = Click(
        id=99,
        link_id=10,
        clicked_at=now,
        ip_address="203.0.113.5",
        country="Algeria",
        city="Algiers",
        browser="Chrome",
        os="Windows",
        device_type="desktop",
        referrer="https://google.com",
    )
    click_data = ClickResponse.model_validate(orm_click).model_dump()
    assert "ip_address" not in click_data
    assert click_data["country"] == "Algeria"
