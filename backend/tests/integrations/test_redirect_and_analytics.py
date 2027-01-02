"""Integration tests for public redirection, click tracking, and analytics."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.click import Click
from models.link import Link
from tests.conftest import register_and_login


@pytest.mark.integration
def test_health_endpoint(client: TestClient) -> None:
    """GET /health returns 200 ok."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@pytest.mark.integration
def test_public_redirect_and_click_tracking(
    client: TestClient,
    db_session: Session,
) -> None:
    """Public GET /{code} redirects with 302 and records analytics without auth."""
    headers = register_and_login(client, email="redir@example.com", username="redir1")
    created = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com/target", "custom_alias": "go-there"},
    )
    assert created.status_code == 201
    link_id = created.json()["id"]

    # Visit without Authorization header, with User-Agent & Referer
    r1 = client.get(
        "/go-there",
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "Chrome/131.0.0.0 Safari/537.36"
            ),
            "Referer": "https://google.com/",
        },
        follow_redirects=False,
    )
    assert r1.status_code == 302
    assert r1.headers["location"] == "https://example.com/target"

    # Visit with missing User-Agent and missing Referer
    r2 = client.get("/go-there", headers={"User-Agent": ""}, follow_redirects=False)
    assert r2.status_code == 302

    # Unknown short code returns 404
    assert client.get("/missing-code-99", follow_redirects=False).status_code == 404

    # Verify click count and recorded Click rows
    link = db_session.get(Link, link_id)
    assert link is not None
    db_session.refresh(link)
    assert link.click_count == 2

    clicks = list(
        db_session.scalars(select(Click).where(Click.link_id == link_id)).all()
    )
    assert len(clicks) == 2

    # Verify analytics endpoint omits raw ip_address and returns aggregated stats
    analytics = client.get(f"/api/v1/analytics/links/{link_id}", headers=headers)
    assert analytics.status_code == 200
    data = analytics.json()
    assert data["total_clicks"] == 2
    assert len(data["clicks_by_day"]) == 1
    assert len(data["clicks_by_month"]) == 1
    assert any(item["label"] == "Chrome" for item in data["browsers"])
    assert any(item["label"] == "Unknown" for item in data["browsers"])
    for item in data["recent_clicks"]:
        assert "ip_address" not in item


@pytest.mark.integration
def test_redirect_blocks_inactive_expired_and_max_clicks_links(
    client: TestClient,
    db_session: Session,
) -> None:
    """Inactive, expired, and quota-exhausted links must return HTTP 410 Gone."""
    headers = register_and_login(client, email="limits@example.com", username="limits1")

    # 1. Max clicks = 2
    quota_res = client.post(
        "/api/v1/links",
        headers=headers,
        json={
            "original_url": "https://example.com/quota",
            "custom_alias": "quota2",
            "max_clicks": 2,
        },
    )
    assert quota_res.status_code == 201
    assert client.get("/quota2", follow_redirects=False).status_code == 302
    assert client.get("/quota2", follow_redirects=False).status_code == 302
    third = client.get("/quota2", follow_redirects=False)
    assert third.status_code == 410

    # 2. Deactivated link -> 410
    inactive_res = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com/off", "custom_alias": "paused1"},
    )
    inactive_id = inactive_res.json()["id"]
    client.patch(f"/api/v1/links/{inactive_id}/deactivate", headers=headers)
    assert client.get("/paused1", follow_redirects=False).status_code == 410

    # 3. Expired link -> 410
    expired_res = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com/old", "custom_alias": "expired1"},
    )
    expired_id = expired_res.json()["id"]
    link = db_session.get(Link, expired_id)
    assert link is not None
    link.expires_at = datetime.now(UTC) - timedelta(minutes=1)
    db_session.commit()
    assert client.get("/expired1", follow_redirects=False).status_code == 410


@pytest.mark.integration
def test_redirect_blocks_unsafe_stored_url(
    client: TestClient,
    db_session: Session,
) -> None:
    """Even if an unsafe URL were persisted directly, redirect refuses to serve it."""
    headers = register_and_login(client, email="safe@example.com", username="safe1")
    created = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com/ok", "custom_alias": "unsafe-db"},
    )
    link = db_session.get(Link, created.json()["id"])
    assert link is not None
    link.original_url = "javascript:alert(1)"
    db_session.commit()

    response = client.get("/unsafe-db", follow_redirects=False)
    assert response.status_code == 400


@pytest.mark.integration
def test_overview_analytics_returns_top_links_and_breakdowns(
    client: TestClient,
) -> None:
    """GET /api/v1/analytics/overview aggregates totals and ranks top links."""
    headers = register_and_login(client, email="dash@example.com", username="dash1")

    l1 = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com/1", "custom_alias": "top-one"},
    ).json()
    l2 = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com/2", "custom_alias": "runner-up"},
    ).json()
    client.patch(f"/api/v1/links/{l2['id']}/deactivate", headers=headers)

    for _ in range(3):
        assert (
            client.get(
                f"/{l1['short_code']}",
                headers={
                    "User-Agent": (
                        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) "
                        "AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"
                    )
                },
                follow_redirects=False,
            ).status_code
            == 302
        )

    overview = client.get("/api/v1/analytics/overview", headers=headers)
    assert overview.status_code == 200
    body = overview.json()
    assert body["total_links"] == 2
    assert body["active_links"] == 1
    assert body["total_clicks"] == 3
    assert body["top_links"][0]["short_code"] == "top-one"
    assert body["top_links"][0]["click_count"] == 3
    assert body["devices"][0] == {"label": "mobile", "count": 3}
    assert body["operating_systems"][0] == {"label": "iOS", "count": 3}
