"""Reusable utility helpers package."""

from utils.base62 import (
    BASE62_ALPHABET,
    decode_base62,
    encode_base62,
    generate_short_code,
)
from utils.errors import AppError, register_exception_handlers
from utils.geoip import GeoLocation, clear_geoip_cache, is_public_ip, lookup_geoip
from utils.security import (
    InvalidTokenError,
    TokenExpiredError,
    create_access_token,
    decode_access_token,
    hash_password,
    hash_password_bcrypt,
    verify_password,
)
from utils.ua_parser import ParsedUserAgent, parse_user_agent
from utils.url_validator import (
    RedirectLoopError,
    UnsafeURLError,
    validate_destination_url,
)

__all__ = [
    "AppError",
    "BASE62_ALPHABET",
    "GeoLocation",
    "InvalidTokenError",
    "ParsedUserAgent",
    "RedirectLoopError",
    "TokenExpiredError",
    "UnsafeURLError",
    "clear_geoip_cache",
    "create_access_token",
    "decode_access_token",
    "decode_base62",
    "encode_base62",
    "generate_short_code",
    "hash_password",
    "hash_password_bcrypt",
    "is_public_ip",
    "lookup_geoip",
    "parse_user_agent",
    "register_exception_handlers",
    "validate_destination_url",
    "verify_password",
]
