"""Base62 encoding, decoding, and collision-safe short code generation."""

import secrets

BASE62_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
_BASE = len(BASE62_ALPHABET)
_CHAR_TO_VALUE = {char: index for index, char in enumerate(BASE62_ALPHABET)}


def encode_base62(number: int) -> str:
    """Encode a non-negative integer into a Base62 string."""
    if number < 0:
        raise ValueError("Number must be non-negative.")
    if number == 0:
        return BASE62_ALPHABET[0]

    digits: list[str] = []
    remaining = number
    while remaining > 0:
        remaining, remainder = divmod(remaining, _BASE)
        digits.append(BASE62_ALPHABET[remainder])
    return "".join(reversed(digits))


def decode_base62(code: str) -> int:
    """Decode a Base62 string back into its non-negative integer value."""
    if not code:
        raise ValueError("Base62 code cannot be empty.")

    value = 0
    for char in code:
        digit = _CHAR_TO_VALUE.get(char)
        if digit is None:
            raise ValueError(f"Invalid Base62 character: {char!r}")
        value = value * _BASE + digit
    return value


def generate_short_code(length: int = 6) -> str:
    """Generate a cryptographically random Base62 short code of fixed length."""
    if length < 1:
        raise ValueError("Short code length must be at least 1.")
    return "".join(secrets.choice(BASE62_ALPHABET) for _ in range(length))
