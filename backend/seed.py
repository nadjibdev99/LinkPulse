"""Idempotent database seed script for LinkPulse demo and analytics data."""

import argparse
import random
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from database import SessionLocal
from models.click import Click
from models.link import Link
from models.user import User
from utils.security import hash_password

_COUNTRY_WEIGHTS = [
    ("DZ", "Algeria", 50),
    ("FR", "France", 20),
    ("MA", "Morocco", 13),
    ("TN", "Tunisia", 10),
    ("DE", "Germany", 4),
    ("US", "United States", 3),
]
_BROWSERS = [
    ("Chrome", 52),
    ("Safari", 20),
    ("Firefox", 14),
    ("Edge", 10),
    ("Other", 4),
]
_OS_LIST = [("Windows", 36), ("Android", 30), ("iOS", 18), ("macOS", 10), ("Linux", 6)]
_OS_TO_DEVICE = {
    "Windows": "desktop",
    "macOS": "desktop",
    "Linux": "desktop",
    "Android": "mobile",
    "iOS": "mobile",
}


ADMIN_EMAIL = "admin@linkpulse.dev"
ADMIN_DEFAULT_PASSWORD = "Admin1234"


def _weighted_choice(rng: random.Random, choices: list[tuple]) -> tuple:
    """Select an item from a list whose last tuple element is its weight."""
    weights = [item[-1] for item in choices]
    return rng.choices(choices, weights=weights, k=1)[0]


def ensure_admin_user(db: Session) -> User | None:
    """Create only the default Admin account if it does not already exist.

    Returns the newly created User, or None when ``admin@linkpulse.dev`` is
    already present. Existing users, links, and clicks are never modified.
    """
    existing = db.scalar(select(User).where(User.email == ADMIN_EMAIL))
    if existing is not None:
        return None

    username = "admin"
    if db.scalar(select(User.id).where(User.username == username)) is not None:
        username = "linkpulse_admin"

    admin_user = User(
        name="LinkPulse Admin",
        email=ADMIN_EMAIL,
        username=username,
        hashed_password=hash_password(ADMIN_DEFAULT_PASSWORD),
        role="admin",
        is_active=True,
    )
    db.add(admin_user)
    db.commit()
    db.refresh(admin_user)
    return admin_user


def seed_demo_data(db: Session, *, reset: bool = False) -> dict[str, int]:
    """Populate realistic users, links, and 90 days of click events.

    When ``reset=True``, clears existing Click, Link, and User rows before seeding.
    When ``reset=False``, skips creation if ``demo@linkpulse.dev`` already exists.
    """
    if reset:
        db.execute(delete(Click))
        db.execute(delete(Link))
        db.execute(delete(User))
        db.commit()

    existing_demo = db.scalar(select(User).where(User.email == "demo@linkpulse.dev"))
    if existing_demo is not None:
        return {"users": 0, "links": 0, "clicks": 0}

    rng = random.Random(2026)
    now = datetime.now(UTC)

    user_specs = [
        ("LinkPulse Admin", "admin@linkpulse.dev", "admin", "Admin1234", "admin", 60),
        ("Nadjib Dev", "demo@linkpulse.dev", "demo_user", "Demo1234", "user", 45),
        ("Sara Benali", "sara@linkpulse.dev", "sara_b", "UserPass123", "user", 30),
        ("Amine Khelifi", "amine@linkpulse.dev", "amine_k", "UserPass123", "user", 20),
        ("Lina Haddad", "lina@linkpulse.dev", "lina_h", "UserPass123", "user", 5),
        (
            "Yacine Mansour",
            "yacine@linkpulse.dev",
            "yacine_m",
            "UserPass123",
            "user",
            3,
        ),
        (
            "Unknown Reporter",
            "unknown@example.com",
            "unknown_ext",
            "UserPass123",
            "user",
            2,
        ),
    ]

    users_by_email: dict[str, User] = {}
    for name, email, username, pw, role, days_ago in user_specs:
        user = User(
            name=name,
            email=email,
            username=username,
            hashed_password=hash_password(pw),
            role=role,
            is_active=True,
            created_at=now - timedelta(days=days_ago),
        )
        db.add(user)
        users_by_email[email] = user
    db.flush()

    admin_user = users_by_email["admin@linkpulse.dev"]

    link_specs = [
        # Demo user links (active, limit_reached, expired, disabled)
        (
            "launch-26",
            "https://acme.dev/blog/introducing-v3-runtime",
            "demo@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            220,
        ),
        (
            "pricing-q4",
            "https://acme.dev/pricing?utm_source=newsletter",
            "demo@linkpulse.dev",
            now + timedelta(days=14),
            None,
            True,
            False,
            None,
            None,
            150,
        ),
        (
            "beta-invite",
            "https://acme.dev/signup/beta",
            "demo@linkpulse.dev",
            None,
            100,
            True,
            False,
            None,
            None,
            100,
        ),
        (
            "winter-sale",
            "https://shop.example.com/collections/winter",
            "demo@linkpulse.dev",
            now - timedelta(days=15),
            None,
            True,
            False,
            None,
            None,
            95,
        ),
        (
            "docs",
            "https://acme.dev/docs/getting-started",
            "demo@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            80,
        ),
        (
            "promo-100",
            "https://acme.dev/promo/spring",
            "demo@linkpulse.dev",
            None,
            100,
            True,
            False,
            None,
            None,
            47,
        ),
        (
            "ramadan",
            "https://acme.dev/events/ramadan-night",
            "demo@linkpulse.dev",
            now - timedelta(days=30),
            None,
            True,
            False,
            None,
            None,
            110,
        ),
        (
            "club-form",
            "https://forms.example.com/club-signup",
            "demo@linkpulse.dev",
            now + timedelta(days=25),
            None,
            True,
            False,
            None,
            None,
            65,
        ),
        (
            "fastapi26",
            "https://fastapi.tiangolo.com/",
            "demo@linkpulse.dev",
            None,
            250,
            True,
            False,
            None,
            None,
            90,
        ),
        (
            "github-lp",
            "https://github.com/linkpulse/platform",
            "demo@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            75,
        ),
        (
            "old-webinar",
            "https://acme.dev/webinar/2025",
            "demo@linkpulse.dev",
            now - timedelta(days=7),
            None,
            True,
            False,
            None,
            None,
            45,
        ),
        (
            "paused-campaign",
            "https://acme.dev/paused-offer",
            "demo@linkpulse.dev",
            None,
            None,
            False,
            True,
            "other",
            "Temporarily paused by moderation.",
            30,
        ),
        # Other team members' links
        (
            "sara-cv",
            "https://portfolio.example.com/sara",
            "sara@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            120,
        ),
        (
            "sara-talks",
            "https://slides.example.com/sara-gl",
            "sara@linkpulse.dev",
            now + timedelta(days=40),
            500,
            True,
            False,
            None,
            None,
            85,
        ),
        (
            "amine-repo",
            "https://github.com/amine/backend-notes",
            "amine@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            95,
        ),
        (
            "amine-meet",
            "https://meet.example.com/sprint-review",
            "amine@linkpulse.dev",
            now - timedelta(days=2),
            None,
            True,
            False,
            None,
            None,
            40,
        ),
        (
            "lina-figma",
            "https://design.example.com/linkpulse-ui",
            "lina@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            115,
        ),
        (
            "lina-cap",
            "https://shop.example.com/limited-drop",
            "lina@linkpulse.dev",
            None,
            60,
            True,
            False,
            None,
            None,
            60,
        ),
        (
            "yacine-api",
            "https://api-guide.example.com/v2",
            "yacine@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            70,
        ),
        (
            "yacine-exp",
            "https://events.example.com/hackathon",
            "yacine@linkpulse.dev",
            now - timedelta(days=5),
            300,
            True,
            False,
            None,
            None,
            55,
        ),
        (
            "admin-note",
            "https://status.example.com/linkpulse",
            "admin@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            50,
        ),
        (
            "admin-docs",
            "https://docs.example.com/policy",
            "admin@linkpulse.dev",
            None,
            None,
            True,
            False,
            None,
            None,
            40,
        ),
        # Disabled phishing link & suspicious link owned by unknown@example.com
        (
            "free-bonus",
            "https://claim-gift.malware.test/login",
            "unknown@example.com",
            None,
            None,
            True,
            True,
            "phishing",
            "Reported phishing login spoof.",
            18,
        ),
        (
            "urgent-verify",
            "https://account-check-verify-now.example.net/auth",
            "unknown@example.com",
            None,
            None,
            True,
            True,
            "spam",
            "Automated mass-spam campaign.",
            12,
        ),
        (
            "verify-prize",
            "https://security-update-portal-example.org/check",
            "unknown@example.com",
            None,
            None,
            True,
            False,
            None,
            None,
            25,
        ),
    ]

    links: list[Link] = []
    click_rows: list[Click] = []
    for (
        code,
        dest_url,
        owner_email,
        expires_at,
        max_clicks,
        is_active,
        is_disabled,
        disabled_reason,
        disabled_note,
        target_clicks,
    ) in link_specs:
        owner = users_by_email[owner_email]
        link = Link(
            user_id=owner.id,
            original_url=dest_url,
            short_code=code,
            title=code.replace("-", " ").title(),
            is_custom_alias=True,
            is_active=is_active,
            is_disabled=is_disabled,
            disabled_reason=disabled_reason,
            disabled_note=disabled_note,
            disabled_at=now - timedelta(days=1) if is_disabled else None,
            disabled_by=admin_user.id if is_disabled else None,
            expires_at=expires_at,
            max_clicks=max_clicks,
            click_count=target_clicks,
            created_at=now - timedelta(days=rng.randint(10, 89)),
        )
        db.add(link)
        links.append(link)

    db.flush()

    for link in links:
        for _ in range(link.click_count):
            day_offset = rng.randint(0, 89)
            hour_offset = rng.randint(0, 23)
            minute_offset = rng.randint(0, 59)
            country_code, country_name, _ = _weighted_choice(rng, _COUNTRY_WEIGHTS)
            browser, _ = _weighted_choice(rng, _BROWSERS)
            os_name, _ = _weighted_choice(rng, _OS_LIST)
            click_rows.append(
                Click(
                    link_id=link.id,
                    clicked_at=now
                    - timedelta(
                        days=day_offset,
                        hours=hour_offset,
                        minutes=minute_offset,
                    ),
                    ip_address=None,
                    country_code=country_code,
                    country=country_name,
                    city=None,
                    browser=browser,
                    os=os_name,
                    device_type=_OS_TO_DEVICE.get(os_name, "desktop"),
                    referrer="https://google.com",
                )
            )

    db.add_all(click_rows)
    db.commit()
    return {
        "users": len(users_by_email),
        "links": len(links),
        "clicks": len(click_rows),
    }


def main() -> None:
    """CLI entrypoint for seeding, admin-only creation, or resetting demo data."""
    parser = argparse.ArgumentParser(description="Seed LinkPulse PostgreSQL database.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument(
        "--admin-only",
        action="store_true",
        help="Create only the default Admin account if it does not already exist.",
    )
    group.add_argument(
        "--reset",
        action="store_true",
        help="Clear existing users, links, and clicks before seeding.",
    )
    args = parser.parse_args()

    with SessionLocal() as session:
        if args.admin_only:
            created = ensure_admin_user(session)
            if created is None:
                print(f"Admin account '{ADMIN_EMAIL}' already exists; no changes made.")
            else:
                print(
                    f"Created admin account '{created.email}' "
                    f"(id={created.id}, role={created.role})."
                )
            return

        summary = seed_demo_data(session, reset=args.reset)
        print(
            f"Seed finished: {summary['users']} users, "
            f"{summary['links']} links, {summary['clicks']} clicks."
        )


if __name__ == "__main__":
    main()
