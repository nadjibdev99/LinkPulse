"""Integration tests covering all PDF Section 9 APIs, Admin RBAC, and HTML pages."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.click import Click
from models.link import Link
from models.user import User
from seed import ensure_admin_user, seed_demo_data
from utils.security import create_access_token, hash_password


def _register_spec(
    client: TestClient,
    *,
    name: str = "Nadjib Dev",
    email: str = "nadjib@example.com",
    password: str = "Password123",
    extra: dict | None = None,
):
    payload = {"name": name, "email": email, "password": password}
    if extra:
        payload.update(extra)
    return client.post("/api/auth/register", json=payload)


def _create_admin_headers(db_session: Session, client: TestClient) -> dict[str, str]:
    admin = User(
        name="LinkPulse Admin",
        email="admin@linkpulse.dev",
        username="admin",
        hashed_password=hash_password("Admin1234"),
        role="admin",
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()
    login = client.post(
        "/api/auth/login",
        json={"email": "admin@linkpulse.dev", "password": "Admin1234"},
    )
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


@pytest.mark.integration
def test_spec_auth_register_login_me_and_error_shapes(client: TestClient) -> None:
    """Verify /api/auth/* responses, role hardening, and Section 8 error JSON format."""
    # Register ignores client-supplied role and returns {access_token, token_type, user}
    reg = _register_spec(
        client,
        name="Sara Benali",
        email="SARA@Example.com",
        password="Password123",
        extra={"role": "admin"},
    )
    assert reg.status_code == 201
    reg_body = reg.json()
    assert reg_body["token_type"] == "bearer"
    assert reg_body["user"]["email"] == "sara@example.com"
    assert reg_body["user"]["name"] == "Sara Benali"
    assert reg_body["user"]["role"] == "user"
    token = reg_body["access_token"]

    # Duplicate email returns 409 email_taken
    dup = _register_spec(client, name="Other", email="sara@example.com")
    assert dup.status_code == 409
    assert dup.json()["code"] == "email_taken"

    # Validation error returns Section 8 shape
    bad_val = client.post(
        "/api/auth/register",
        json={"name": "A", "email": "not-an-email", "password": "123"},
    )
    assert bad_val.status_code == 422
    assert bad_val.json()["code"] == "validation_error"
    assert isinstance(bad_val.json()["errors"], list)

    # Wrong password returns 401 invalid_credentials
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "sara@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["code"] == "invalid_credentials"

    # /me works with token, rejects missing & expired tokens with exact codes
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json() == {
        "id": reg_body["user"]["id"],
        "name": "Sara Benali",
        "email": "sara@example.com",
        "role": "user",
    }

    missing = client.get("/api/auth/me")
    assert missing.status_code == 401
    assert missing.json()["code"] == "not_authenticated"

    expired_token = create_access_token(
        str(reg_body["user"]["id"]),
        expires_delta=timedelta(seconds=-30),
    )
    expired_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert expired_res.status_code == 401
    assert expired_res.json()["code"] == "token_expired"


@pytest.mark.integration
def test_spec_links_crud_filters_redirect_html_and_stats(
    client: TestClient,
    db_session: Session,
) -> None:
    """End-to-end test for /api/links, /api/dashboard, /{code} HTML, and /stats."""
    user_res = _register_spec(client, email="creator@example.com")
    headers = {"Authorization": f"Bearer {user_res.json()['access_token']}"}

    # Auto Base62 code has length 7
    created = client.post(
        "/api/links",
        headers=headers,
        json={"destination_url": "https://acme.dev/blog/v3"},
    )
    assert created.status_code == 201
    auto_link = created.json()
    assert len(auto_link["code"]) == 7
    assert auto_link["status"] == "active"

    # Custom alias & duplicate 409 alias_taken
    future = (datetime.now(UTC) + timedelta(days=5)).isoformat()
    custom = client.post(
        "/api/links",
        headers=headers,
        json={
            "destination_url": "https://acme.dev/launch",
            "alias": "launch-26",
            "expires_at": future,
            "max_clicks": 1,
        },
    )
    assert custom.status_code == 201
    custom_id = custom.json()["id"]

    dup_alias = client.post(
        "/api/links",
        headers=headers,
        json={"destination_url": "https://acme.dev/other", "alias": "launch-26"},
    )
    assert dup_alias.status_code == 409
    assert dup_alias.json()["code"] == "alias_taken"

    # Unsafe URL -> 400 unsafe_url; loop -> 400 redirect_loop
    unsafe = client.post(
        "/api/links",
        headers=headers,
        json={"destination_url": "javascript:alert(1)"},
    )
    assert unsafe.status_code == 400
    assert unsafe.json()["code"] == "unsafe_url"

    loop = client.post(
        "/api/links",
        headers=headers,
        json={"destination_url": "http://localhost:8000/abc"},
    )
    assert loop.status_code == 400
    assert loop.json()["code"] == "redirect_loop"

    # Redirect once (302), then second click gets 410 HTML (click limit reached)
    redir = client.get(
        "/launch-26",
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "Chrome/131.0.0.0 Safari/537.36"
            )
        },
        follow_redirects=False,
    )
    assert redir.status_code == 302
    assert redir.headers["location"] == "https://acme.dev/launch"

    limit_html = client.get("/launch-26", follow_redirects=False)
    assert limit_html.status_code == 410
    assert "text/html" in limit_html.headers["content-type"]
    assert "This link has expired" in limit_html.text
    assert "click limit reached" in limit_html.text
    assert "https://acme.dev/launch" not in limit_html.text

    # Not found HTML (404)
    not_found_html = client.get("/does-not-exist-999", follow_redirects=False)
    assert not_found_html.status_code == 404
    assert "Link not found" in not_found_html.text

    # Verify raw IP was never stored on Click
    click_row = db_session.scalar(select(Click).where(Click.link_id == custom_id))
    assert click_row is not None
    assert click_row.ip_address is None

    # List filter status=limit_reached finds launch-26; PATCH clears limits with null
    filtered = client.get(
        "/api/links?status=limit_reached&search=launch&sort=most_clicks&page=1&page_size=8",
        headers=headers,
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["code"] == "launch-26"

    patched = client.patch(
        f"/api/links/{custom_id}",
        headers=headers,
        json={"expires_at": None, "max_clicks": None},
    )
    assert patched.status_code == 200
    assert patched.json()["expires_at"] is None
    assert patched.json()["max_clicks"] is None
    assert patched.json()["status"] == "active"

    # Stats & Dashboard
    stats = client.get(f"/api/links/{custom_id}/stats?period=7", headers=headers)
    assert stats.status_code == 200
    stats_body = stats.json()
    assert stats_body["total_clicks"] == 1
    assert stats_body["clicks_today"] == 1
    assert len(stats_body["series"]) == 7
    assert stats_body["browsers"][0]["name"] == "Chrome"
    assert stats_body["browsers"][0]["pct"] == 100

    dash = client.get("/api/dashboard?period=7", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["total_links"] == 2
    assert dash.json()["active_links"] == 2
    assert len(dash.json()["series"]) == 7

    # QR code with ?download=1
    qr = client.get(f"/api/links/{custom_id}/qr?download=1", headers=headers)
    assert qr.status_code == 200
    assert qr.headers["content-type"] == "image/png"
    assert "attachment" in qr.headers["content-disposition"]


@pytest.mark.integration
def test_admin_rbac_moderation_users_and_error_pages(
    client: TestClient,
    db_session: Session,
) -> None:
    """Admin routes require admin role, disable/enable links, and protect owners."""
    user_res = _register_spec(client, name="Normal User", email="normal@example.com")
    user_headers = {"Authorization": f"Bearer {user_res.json()['access_token']}"}
    admin_headers = _create_admin_headers(db_session, client)

    # Normal user gets 403 admin_only on admin endpoints
    for method, path in (
        ("GET", "/api/admin/overview"),
        ("GET", "/api/admin/links"),
        ("GET", "/api/admin/users"),
    ):
        res = client.request(method, path, headers=user_headers)
        assert res.status_code == 403
        assert res.json()["code"] == "admin_only"

    # Normal user creates a link
    created = client.post(
        "/api/links",
        headers=user_headers,
        json={"destination_url": "https://example.org/promo", "alias": "mod-test"},
    )
    assert created.status_code == 201
    link_id = created.json()["id"]

    # Another normal user gets 403 forbidden
    other_res = _register_spec(client, name="Other", email="other@example.com")
    other_headers = {"Authorization": f"Bearer {other_res.json()['access_token']}"}
    forbidden = client.get(f"/api/links/{link_id}", headers=other_headers)
    assert forbidden.status_code == 403
    assert forbidden.json()["code"] == "forbidden"

    # Admin disables link with reason phishing
    disabled = client.post(
        f"/api/admin/links/{link_id}/disable",
        headers=admin_headers,
        json={"reason": "phishing", "note": "Suspicious form"},
    )
    assert disabled.status_code == 200
    assert disabled.json()["status"] == "disabled"
    assert disabled.json()["disabled_reason"] == "phishing"
    assert disabled.json()["owner"]["email"] == "normal@example.com"

    # Disabled link redirect returns 410 unavailable HTML
    unavail = client.get("/mod-test", follow_redirects=False)
    assert unavail.status_code == 410
    assert "This link is unavailable" in unavail.text
    assert "https://example.org/promo" not in unavail.text

    # Owner cannot edit disabled link (409 link_disabled), but can still view stats
    edit_blocked = client.patch(
        f"/api/links/{link_id}",
        headers=user_headers,
        json={"destination_url": "https://example.org/new"},
    )
    assert edit_blocked.status_code == 409
    assert edit_blocked.json()["code"] == "link_disabled"
    assert (
        client.get(f"/api/links/{link_id}/stats", headers=user_headers).status_code
        == 200
    )

    # Admin overview, links search by owner email, stats, and users list
    overview = client.get("/api/admin/overview?period=7", headers=admin_headers)
    assert overview.status_code == 200
    assert overview.json()["total_users"] == 3
    assert overview.json()["disabled_links"] == 1

    admin_links = client.get(
        "/api/admin/links?search=normal@example.com&status=disabled",
        headers=admin_headers,
    )
    assert admin_links.status_code == 200
    assert admin_links.json()["total"] == 1

    admin_stats = client.get(
        f"/api/admin/links/{link_id}/stats?period=7",
        headers=admin_headers,
    )
    assert admin_stats.status_code == 200

    admin_users = client.get("/api/admin/users?role=admin", headers=admin_headers)
    assert admin_users.status_code == 200
    assert admin_users.json()["total"] == 1
    assert admin_users.json()["items"][0]["email"] == "admin@linkpulse.dev"

    # Admin enables link -> becomes active again, then admin deletes it
    enabled = client.post(f"/api/admin/links/{link_id}/enable", headers=admin_headers)
    assert enabled.status_code == 200
    assert enabled.json()["status"] == "active"
    assert enabled.json()["disabled_reason"] is None

    # Expired link HTML variant
    db_link = db_session.get(Link, link_id)
    assert db_link is not None
    db_link.expires_at = datetime.now(UTC) - timedelta(minutes=2)
    db_session.commit()
    expired_html = client.get("/mod-test", follow_redirects=False)
    assert expired_html.status_code == 410
    assert "date reached" in expired_html.text

    deleted = client.delete(f"/api/admin/links/{link_id}", headers=admin_headers)
    assert deleted.status_code == 204
    assert (
        client.get(
            f"/api/admin/links/{link_id}/stats", headers=admin_headers
        ).status_code
        == 404
    )


@pytest.mark.integration
def test_seed_demo_data_is_idempotent_and_resettable(db_session: Session) -> None:
    """seed_demo_data creates demo users/links/clicks and handles reset cleanly."""
    first = seed_demo_data(db_session, reset=False)
    assert first["users"] == 7
    assert first["links"] == 25
    assert first["clicks"] > 1000

    second = seed_demo_data(db_session, reset=False)
    assert second == {"users": 0, "links": 0, "clicks": 0}

    reset_run = seed_demo_data(db_session, reset=True)
    assert reset_run["users"] == 7
    assert reset_run["links"] == 25


@pytest.mark.integration
def test_ensure_admin_user_creates_only_admin_and_preserves_existing_user(
    db_session: Session,
) -> None:
    """ensure_admin_user creates only admin@linkpulse.dev and is idempotent."""
    existing_user = User(
        name="Existing User",
        email="existing@example.com",
        username="admin",
        hashed_password=hash_password("Password123"),
        role="user",
        is_active=True,
    )
    db_session.add(existing_user)
    db_session.commit()

    created = ensure_admin_user(db_session)
    assert created is not None
    assert created.email == "admin@linkpulse.dev"
    assert created.role == "admin"
    assert created.is_active is True
    assert created.username != "admin"

    # Second call does not duplicate or modify
    assert ensure_admin_user(db_session) is None

    # Existing user untouched and zero demo links/clicks created
    refreshed_existing = db_session.get(User, existing_user.id)
    assert refreshed_existing is not None
    assert refreshed_existing.role == "user"
    assert db_session.query(Link).count() == 0
    assert db_session.query(Click).count() == 0
