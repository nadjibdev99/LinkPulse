"""Integration tests for Link Management CRUD, ownership, and QR code endpoints."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from tests.conftest import register_and_login


@pytest.mark.integration
def test_link_crud_lifecycle_and_activation(client: TestClient) -> None:
    """Authenticated user can create, list, inspect, update, and delete links."""
    headers = register_and_login(client, email="owner@example.com", username="owner1")

    # Create with auto-generated Base62 short code
    future = (datetime.now(UTC) + timedelta(days=10)).isoformat()
    created = client.post(
        "/api/v1/links",
        headers=headers,
        json={
            "original_url": "https://example.com/landing",
            "title": "Launch Page",
            "expires_at": future,
            "max_clicks": 50,
        },
    )
    assert created.status_code == 201, created.text
    link = created.json()
    link_id = link["id"]
    assert link["is_custom_alias"] is False
    assert len(link["short_code"]) == 6
    assert link["short_url"].endswith(f"/{link['short_code']}")
    assert link["max_clicks"] == 50
    assert link["is_active"] is True

    # Create with custom alias
    custom = client.post(
        "/api/v1/links",
        headers=headers,
        json={
            "original_url": "https://fastapi.tiangolo.com/",
            "custom_alias": "fastapi-docs",
            "title": "FastAPI",
        },
    )
    assert custom.status_code == 201
    assert custom.json()["short_code"] == "fastapi-docs"
    assert custom.json()["is_custom_alias"] is True

    # List links with search filter
    listed = client.get("/api/v1/links?search=fastapi", headers=headers)
    assert listed.status_code == 200
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["short_code"] == "fastapi-docs"

    # Get single link by ID
    detail = client.get(f"/api/v1/links/{link_id}", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["title"] == "Launch Page"

    # Update link
    updated = client.patch(
        f"/api/v1/links/{link_id}",
        headers=headers,
        json={"title": "Updated Launch", "max_clicks": 100},
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Updated Launch"
    assert updated.json()["max_clicks"] == 100

    # Deactivate and re-activate
    deactivated = client.patch(f"/api/v1/links/{link_id}/deactivate", headers=headers)
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False

    activated = client.patch(f"/api/v1/links/{link_id}/activate", headers=headers)
    assert activated.status_code == 200
    assert activated.json()["is_active"] is True

    # Delete link
    deleted = client.delete(f"/api/v1/links/{link_id}", headers=headers)
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/links/{link_id}", headers=headers).status_code == 404


@pytest.mark.integration
def test_duplicate_alias_and_invalid_link_requests(client: TestClient) -> None:
    """Duplicate aliases return 409; unsafe URLs and bad inputs return 400/422."""
    headers = register_and_login(client, email="u1@example.com", username="user_one")
    other_headers = register_and_login(
        client, email="u2@example.com", username="user_two"
    )

    first = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com", "custom_alias": "shared-alias"},
    )
    assert first.status_code == 201

    duplicate = client.post(
        "/api/v1/links",
        headers=other_headers,
        json={"original_url": "https://example.org", "custom_alias": "shared-alias"},
    )
    assert duplicate.status_code == 409

    # Unsafe scheme rejected by Pydantic
    bad_scheme = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "javascript:alert(1)"},
    )
    assert bad_scheme.status_code == 422

    # Loopback/private target rejected by URL validator
    local_target = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "http://127.0.0.1:8000/test"},
    )
    assert local_target.status_code == 400


@pytest.mark.integration
def test_link_ownership_authorization_and_auth_required(client: TestClient) -> None:
    """Users cannot read, modify, delete, or download QR for another user's link."""
    assert client.get("/api/v1/links").status_code == 401

    owner_headers = register_and_login(
        client, email="alice_own@example.com", username="alice_own"
    )
    intruder_headers = register_and_login(
        client, email="eve_own@example.com", username="eve_own"
    )

    created = client.post(
        "/api/v1/links",
        headers=owner_headers,
        json={"original_url": "https://example.com/private"},
    )
    assert created.status_code == 201
    link_id = created.json()["id"]

    # Intruder list does not contain owner's link
    intruder_list = client.get("/api/v1/links", headers=intruder_headers)
    assert intruder_list.status_code == 200
    assert intruder_list.json()["total"] == 0

    # Intruder gets 403 on every single-link endpoint
    assert (
        client.get(f"/api/v1/links/{link_id}", headers=intruder_headers).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/v1/links/{link_id}",
            headers=intruder_headers,
            json={"title": "Hacked"},
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/v1/links/{link_id}/deactivate", headers=intruder_headers
        ).status_code
        == 403
    )
    assert (
        client.delete(f"/api/v1/links/{link_id}", headers=intruder_headers).status_code
        == 403
    )
    assert (
        client.get(f"/api/v1/links/{link_id}/qr", headers=intruder_headers).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/analytics/links/{link_id}", headers=intruder_headers
        ).status_code
        == 403
    )


@pytest.mark.integration
def test_qr_code_endpoint_returns_png_and_handles_missing_id(
    client: TestClient,
) -> None:
    """GET /api/v1/links/{id}/qr returns a downloadable PNG image."""
    headers = register_and_login(client, email="qr@example.com", username="qr_user")
    created = client.post(
        "/api/v1/links",
        headers=headers,
        json={"original_url": "https://example.com/qr", "custom_alias": "qr-demo"},
    )
    link_id = created.json()["id"]

    qr_res = client.get(f"/api/v1/links/{link_id}/qr", headers=headers)
    assert qr_res.status_code == 200
    assert qr_res.headers["content-type"] == "image/png"
    assert "linkpulse-qr-demo.png" in qr_res.headers["content-disposition"]
    assert qr_res.content.startswith(b"\x89PNG\r\n\x1a\n")

    assert client.get("/api/v1/links/999999/qr", headers=headers).status_code == 404
