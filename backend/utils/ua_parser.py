"""User-Agent parsing powered by `user-agents` for browser, OS, and device stats."""

from dataclasses import dataclass

from user_agents import parse as parse_ua_string


@dataclass(frozen=True)
class ParsedUserAgent:
    """Extracted client platform metadata from an HTTP User-Agent header."""

    browser: str | None = None
    os: str | None = None
    device_type: str | None = None


def _normalize_family(family: str | None) -> str | None:
    """Convert library placeholder 'Other' into None or a clean family label."""
    if not family:
        return None
    cleaned = family.strip()
    if not cleaned or cleaned.lower() == "other":
        return None
    if cleaned == "Mobile Safari":
        return "Safari"
    if cleaned == "Chrome Mobile":
        return "Chrome"
    if cleaned == "Chrome Mobile iOS":
        return "Chrome"
    if cleaned == "Firefox Mobile":
        return "Firefox"
    if cleaned == "Mac OS X":
        return "macOS"
    return cleaned


def parse_user_agent(user_agent: str | None) -> ParsedUserAgent:
    """Parse a raw User-Agent header into browser, OS, and device_type.

    Returns all-None metadata when the User-Agent header is missing or blank.
    """
    if not user_agent or not user_agent.strip():
        return ParsedUserAgent()

    parsed = parse_ua_string(user_agent.strip())
    browser = _normalize_family(parsed.browser.family)
    os_name = _normalize_family(parsed.os.family)

    if parsed.is_bot:
        device_type = "bot"
        browser = browser or "Bot"
    elif parsed.is_tablet:
        device_type = "tablet"
    elif parsed.is_mobile:
        device_type = "mobile"
    elif parsed.is_pc:
        device_type = "desktop"
    else:
        device_type = "desktop" if (browser or os_name) else None

    return ParsedUserAgent(browser=browser, os=os_name, device_type=device_type)
