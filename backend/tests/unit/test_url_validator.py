"""Unit tests for destination URL validation and anti-redirect-loop checks."""

import pytest

from utils.url_validator import (
    RedirectLoopError,
    UnsafeURLError,
    validate_destination_url,
)


@pytest.mark.unit
def test_validate_destination_url_accepts_valid_http_and_https() -> None:
    """Standard public http and https URLs should pass and be trimmed."""
    assert (
        validate_destination_url("  https://example.com/path?x=1  ")
        == "https://example.com/path?x=1"
    )
    assert validate_destination_url("http://fastapi.tiangolo.com") == (
        "http://fastapi.tiangolo.com"
    )


@pytest.mark.unit
@pytest.mark.parametrize(
    "bad_url",
    [
        "",
        "javascript:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "file:///etc/passwd",
        "ftp://example.com/file.zip",
        "https://user:pass@example.com",
        "http://localhost:8000/abc",
        "http://127.0.0.1:8000/test",
        "http://192.168.1.1/admin",
        "http://8.8.8.8/bare-ip",
        "http://internal.local/secret",
        "https://malware.test/phish",
    ],
)
def test_validate_destination_url_rejects_unsafe_urls(bad_url: str) -> None:
    """Unsafe schemes, credentials, localhost, and private IPs must be rejected."""
    with pytest.raises(UnsafeURLError):
        validate_destination_url(bad_url)


@pytest.mark.unit
def test_validate_destination_url_blocks_redirect_loops() -> None:
    """URLs pointing back to LinkPulse BASE_URL, FRONTEND_URL, or host fail."""
    with pytest.raises(RedirectLoopError, match="redirect loop"):
        validate_destination_url(
            "https://short.linkpulse.dev/abc123",
            base_url="https://short.linkpulse.dev",
        )

    with pytest.raises(RedirectLoopError, match="redirect loop"):
        validate_destination_url(
            "https://app.linkpulse.dev/dashboard",
            frontend_url="https://app.linkpulse.dev",
        )

    with pytest.raises(RedirectLoopError, match="redirect loop"):
        validate_destination_url(
            "https://api.linkpulse.dev/xyz",
            request_host="api.linkpulse.dev",
        )
