"""Unit tests for User-Agent parsing, GeoIP fallback, and QR code PNG generation."""

import httpx
import pytest

from services.qr_service import generate_qr_png
from utils.geoip import GeoLocation, clear_geoip_cache, is_public_ip, lookup_geoip
from utils.ua_parser import parse_user_agent


@pytest.mark.unit
def test_parse_user_agent_handles_desktop_mobile_bot_and_missing() -> None:
    """UA parser should detect browser/OS/device accurately and handle empty UAs."""
    missing = parse_user_agent(None)
    assert missing.browser is None
    assert missing.os is None
    assert missing.device_type is None

    chrome_win = parse_user_agent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    )
    assert chrome_win.browser == "Chrome"
    assert chrome_win.os == "Windows"
    assert chrome_win.device_type == "desktop"

    safari_ios = parse_user_agent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) "
        "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 "
        "Mobile/15E148 Safari/604.1"
    )
    assert safari_ios.browser == "Safari"
    assert safari_ios.os == "iOS"
    assert safari_ios.device_type == "mobile"

    edge_mac = parse_user_agent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"
    )
    assert edge_mac.browser == "Edge"
    assert edge_mac.os == "macOS"
    assert edge_mac.device_type == "desktop"

    bot = parse_user_agent("Googlebot/2.1 (+http://www.google.com/bot.html)")
    assert bot.device_type == "bot"


@pytest.mark.unit
def test_geoip_skips_private_ips_and_handles_api_responses(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """GeoIP should never fabricate data for private IPs or failed API requests."""
    assert is_public_ip("127.0.0.1") is False
    assert is_public_ip("192.168.1.10") is False
    assert is_public_ip("8.8.8.8") is True

    assert lookup_geoip("127.0.0.1") == GeoLocation(country=None, city=None)
    assert lookup_geoip(None) == GeoLocation(country=None, city=None)

    class _MockResponse:
        def __init__(self, data: dict) -> None:
            self._data = data

        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return self._data

    class _SuccessClient:
        def __init__(self, *args, **kwargs) -> None:
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args) -> None:
            return None

        def get(self, url: str) -> _MockResponse:
            return _MockResponse(
                {"success": True, "country": "Algeria", "city": "Algiers"}
            )

    clear_geoip_cache()
    monkeypatch.setattr(httpx, "Client", _SuccessClient)
    assert lookup_geoip("8.8.8.8", enabled=True) == GeoLocation(
        country="Algeria", city="Algiers"
    )
    # Cached hit still returns Algeria even before cache expires
    assert lookup_geoip("8.8.8.8", enabled=True).country == "Algeria"

    class _FailingClient(_SuccessClient):
        def get(self, url: str) -> _MockResponse:
            raise httpx.TimeoutException("timed out")

    clear_geoip_cache()
    monkeypatch.setattr(httpx, "Client", _FailingClient)
    assert lookup_geoip("8.8.8.8", enabled=True) == GeoLocation(country=None, city=None)


@pytest.mark.unit
def test_generate_qr_png_returns_valid_png_bytes() -> None:
    """QR service should produce valid in-memory PNG bytes."""
    png_bytes = generate_qr_png("https://linkpulse.example/Ab12Xy")
    assert png_bytes.startswith(b"\x89PNG\r\n\x1a\n")
    assert len(png_bytes) > 100

    with pytest.raises(ValueError):
        generate_qr_png("   ")
