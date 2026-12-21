"""Best-effort IP geolocation helper using ipwho.is with 1-hour cache and timeout."""

import ipaddress
import time
from dataclasses import dataclass
from threading import Lock

import httpx

from config import get_settings

GEOIP_API_URL = "https://ipwho.is/{ip}"
_CACHE_TTL_SECONDS = 3600.0
_MAX_CACHE_ENTRIES = 2048


@dataclass(frozen=True)
class GeoLocation:
    """Geographic location resolved from a public IP address (never fabricated)."""

    country_code: str | None = None
    country: str | None = None
    city: str | None = None


_geo_cache: dict[str, tuple[float, GeoLocation]] = {}
_cache_lock = Lock()


def clear_geoip_cache() -> None:
    """Clear the in-memory GeoIP lookup cache (mainly for deterministic testing)."""
    with _cache_lock:
        _geo_cache.clear()


def is_public_ip(ip_address: str | None) -> bool:
    """Return True only if ip_address is a valid, globally routable IP address."""
    if not ip_address or not ip_address.strip():
        return False
    try:
        parsed = ipaddress.ip_address(ip_address.strip())
    except ValueError:
        return False
    return parsed.is_global


def lookup_geoip(
    ip_address: str | None,
    *,
    timeout: float | None = None,
    enabled: bool | None = None,
) -> GeoLocation:
    """Query ipwho.is for country and city on public IPs with a short timeout.

    Caches responses in memory for ~1 hour and returns empty GeoLocation on private IPs,
    disabled GeoIP, timeouts, or upstream errors. Never raises.
    """
    settings = get_settings()
    geoip_enabled = settings.GEOIP_ENABLED if enabled is None else enabled
    if not geoip_enabled or not is_public_ip(ip_address):
        return GeoLocation()

    cleaned_ip = ip_address.strip()  # type: ignore[union-attr]
    now_mono = time.monotonic()

    with _cache_lock:
        cached = _geo_cache.get(cleaned_ip)
        if cached is not None:
            expires_at, geo_value = cached
            if now_mono < expires_at:
                return geo_value
            _geo_cache.pop(cleaned_ip, None)

    request_timeout = settings.GEOIP_TIMEOUT_SECONDS if timeout is None else timeout
    try:
        with httpx.Client(timeout=request_timeout) as client:
            response = client.get(GEOIP_API_URL.format(ip=cleaned_ip))
            response.raise_for_status()
            payload = response.json()
    except (httpx.HTTPError, ValueError):
        return GeoLocation()

    if not isinstance(payload, dict) or payload.get("success") is not True:
        return GeoLocation()

    raw_code = payload.get("country_code")
    raw_country = payload.get("country")
    raw_city = payload.get("city")
    result = GeoLocation(
        country_code=(
            raw_code.strip().upper()[:8]
            if isinstance(raw_code, str) and raw_code.strip()
            else None
        ),
        country=(
            raw_country.strip()
            if isinstance(raw_country, str) and raw_country.strip()
            else None
        ),
        city=(
            raw_city.strip() if isinstance(raw_city, str) and raw_city.strip() else None
        ),
    )

    with _cache_lock:
        if len(_geo_cache) >= _MAX_CACHE_ENTRIES:
            _geo_cache.clear()
        _geo_cache[cleaned_ip] = (now_mono + _CACHE_TTL_SECONDS, result)

    return result
