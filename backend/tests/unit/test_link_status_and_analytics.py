"""Unit tests for link status rules, alias validation, series, and bcrypt."""

from datetime import UTC, date, datetime, timedelta

import pytest
from pydantic import ValidationError

from models.link import Link
from schemas.link import SpecLinkCreate
from services.analytics_service import (
    build_top_four_plus_other,
    build_zero_filled_series,
    compute_change_pct,
)
from services.link_service import compute_status
from utils.base62 import BASE62_ALPHABET, generate_short_code
from utils.security import hash_password_bcrypt, verify_password


@pytest.mark.unit
def test_default_base62_code_length_is_seven() -> None:
    """Default spec short code length is 7 Base62 characters."""
    code = generate_short_code(7)
    assert len(code) == 7
    assert all(ch in BASE62_ALPHABET for ch in code)


@pytest.mark.unit
def test_compute_status_all_statuses_and_priority_order() -> None:
    """compute_status must follow: disabled > expired > limit_reached > active."""
    now = datetime(2026, 12, 19, 12, 0, tzinfo=UTC)

    active_link = Link(
        user_id=1,
        original_url="https://example.com",
        short_code="abc1234",
        is_active=True,
        is_disabled=False,
        expires_at=now + timedelta(days=1),
        max_clicks=10,
        click_count=9,
    )
    assert compute_status(active_link, now) == "active"

    limit_link = Link(
        user_id=1,
        original_url="https://example.com",
        short_code="lim1234",
        is_active=True,
        is_disabled=False,
        expires_at=now + timedelta(days=1),
        max_clicks=10,
        click_count=10,
    )
    assert compute_status(limit_link, now) == "limit_reached"

    # Expired takes priority over limit_reached
    expired_and_limit = Link(
        user_id=1,
        original_url="https://example.com",
        short_code="exp1234",
        is_active=True,
        is_disabled=False,
        expires_at=now - timedelta(minutes=1),
        max_clicks=10,
        click_count=10,
    )
    assert compute_status(expired_and_limit, now) == "expired"

    # Disabled takes highest priority over expired and limit_reached
    disabled_all = Link(
        user_id=1,
        original_url="https://example.com",
        short_code="dis1234",
        is_active=True,
        is_disabled=True,
        expires_at=now - timedelta(minutes=1),
        max_clicks=10,
        click_count=10,
    )
    assert compute_status(disabled_all, now) == "disabled"


@pytest.mark.unit
def test_spec_alias_and_future_date_validation() -> None:
    """SpecLinkCreate enforces alias length, allowed chars, reserved words, and date."""
    valid = SpecLinkCreate(
        destination_url="https://example.com/docs",
        alias="Launch-2026",
        expires_at=datetime.now(UTC) + timedelta(days=2),
        max_clicks=1,
    )
    assert valid.alias == "Launch-2026"

    for bad_alias in (
        "ab",
        "a" * 31,
        "bad_alias",
        "bad space",
        "api",
        "admin",
        "login",
    ):
        with pytest.raises(ValidationError):
            SpecLinkCreate(destination_url="https://example.com", alias=bad_alias)

    with pytest.raises(ValidationError, match="Choose a date in the future"):
        SpecLinkCreate(
            destination_url="https://example.com",
            expires_at=datetime.now(UTC) - timedelta(minutes=1),
        )


@pytest.mark.unit
def test_series_zero_filling_and_percentages() -> None:
    """Zero-filling produces exact period length; top4+Other and pct work cleanly."""
    series = build_zero_filled_series(
        {"2026-12-13": 4, "2026-12-18": 10},
        period_days=7,
        end_date=date(2026, 12, 19),
    )
    assert len(series) == 7
    assert series[0].date == "2026-12-13" and series[0].clicks == 4
    assert series[1].date == "2026-12-14" and series[1].clicks == 0
    assert series[5].date == "2026-12-18" and series[5].clicks == 10
    assert series[6].date == "2026-12-19" and series[6].clicks == 0

    assert compute_change_pct(15, 0) is None
    assert compute_change_pct(12, 10) == 20
    assert compute_change_pct(5, 10) == -50

    breakdown = build_top_four_plus_other(
        [
            ("Chrome", 50),
            ("Safari", 20),
            ("Firefox", 15),
            ("Edge", 10),
            ("Opera", 3),
            ("Brave", 2),
        ],
        total=100,
    )
    assert len(breakdown) == 5
    assert breakdown[0].name == "Chrome" and breakdown[0].pct == 50
    assert (
        breakdown[4].name == "Other"
        and breakdown[4].count == 5
        and breakdown[4].pct == 5
    )


@pytest.mark.unit
def test_bcrypt_hashing_and_verification() -> None:
    """verify_password supports bcrypt hashes in addition to Argon2id."""
    hashed = hash_password_bcrypt("Admin1234")
    assert hashed.startswith("$2")
    assert verify_password("Admin1234", hashed) is True
    assert verify_password("WrongPass", hashed) is False
