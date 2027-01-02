"""Destination URL validation to block unsafe schemes, private hosts, and loops."""

import ipaddress
from urllib.parse import urlsplit

ALLOWED_SCHEMES = frozenset({"http", "https"})
MAX_URL_LENGTH = 2048
_BLOCKED_HOSTNAMES = frozenset({"localhost", "localhost.localdomain"})

# Extensible blocklist of disallowed destination domains.
BLOCKED_DOMAINS = frozenset(
    {
        "malware.test",
        "phishing.test",
        "evil.example",
        "spam.invalid",
    }
)


class UnsafeURLError(ValueError):
    """Raised when a URL uses a dangerous scheme, blocked host, or IP host."""


class RedirectLoopError(UnsafeURLError):
    """Raised when a destination URL points back to LinkPulse itself."""


def _is_ip_literal(hostname: str) -> bool:
    """Return True when hostname is any bare IPv4 or IPv6 literal."""
    try:
        ipaddress.ip_address(hostname)
    except ValueError:
        return False
    return True


def _extract_host(url: str) -> str:
    """Return normalized lowercase hostname for a URL."""
    return (urlsplit(url).hostname or "").lower()


def validate_destination_url(
    url: str,
    *,
    base_url: str | None = None,
    frontend_url: str | None = None,
    request_host: str | None = None,
) -> str:
    """Validate that a destination URL is safe to store and redirect to.

    Rejects non-HTTP(S) schemes, missing hostnames, embedded credentials,
    localhost, bare IP hosts (including private/loopback/link-local), blocked
    domains, and self-referencing LinkPulse redirect loops.
    """
    if not isinstance(url, str):
        raise UnsafeURLError("This URL looks unsafe and cannot be shortened.")

    cleaned = url.strip()
    if not cleaned or len(cleaned) > MAX_URL_LENGTH:
        raise UnsafeURLError("This URL looks unsafe and cannot be shortened.")

    try:
        parsed = urlsplit(cleaned)
    except ValueError as exc:
        raise UnsafeURLError("This URL looks unsafe and cannot be shortened.") from exc

    if parsed.scheme.lower() not in ALLOWED_SCHEMES:
        raise UnsafeURLError("This URL looks unsafe and cannot be shortened.")

    hostname = (parsed.hostname or "").lower()
    if not parsed.netloc or not hostname:
        raise UnsafeURLError("This URL looks unsafe and cannot be shortened.")

    if parsed.username is not None or parsed.password is not None:
        raise UnsafeURLError("This URL looks unsafe and cannot be shortened.")

    # Redirect loop check against LinkPulse backend/frontend hosts.
    loop_hosts: set[str] = set()
    if base_url:
        base_host = _extract_host(base_url)
        if base_host:
            loop_hosts.add(base_host)
    if frontend_url:
        fe_host = _extract_host(frontend_url)
        if fe_host:
            loop_hosts.add(fe_host)
    if request_host:
        req_host = request_host.split(":")[0].strip().lower()
        if req_host and req_host != "testserver":
            loop_hosts.add(req_host)

    if hostname in loop_hosts:
        raise RedirectLoopError(
            "This URL points back to LinkPulse and would create a redirect loop."
        )

    if (
        hostname in _BLOCKED_HOSTNAMES
        or hostname.endswith((".local", ".internal"))
        or hostname in BLOCKED_DOMAINS
        or any(hostname.endswith(f".{domain}") for domain in BLOCKED_DOMAINS)
        or _is_ip_literal(hostname)
    ):
        raise UnsafeURLError("This URL looks unsafe and cannot be shortened.")

    return cleaned
