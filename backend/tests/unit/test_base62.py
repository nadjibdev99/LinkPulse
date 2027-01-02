"""Unit tests for Base62 encoding, decoding, and short code generation."""

import pytest

from utils.base62 import (
    BASE62_ALPHABET,
    decode_base62,
    encode_base62,
    generate_short_code,
)


@pytest.mark.unit
def test_encode_and_decode_base62_round_trip() -> None:
    """encode_base62 and decode_base62 should invert each other across integers."""
    assert encode_base62(0) == "0"
    assert decode_base62("0") == 0

    for value in (1, 61, 62, 12345, 999_999_999):
        encoded = encode_base62(value)
        assert all(ch in BASE62_ALPHABET for ch in encoded)
        assert decode_base62(encoded) == value


@pytest.mark.unit
def test_encode_and_decode_base62_reject_invalid_inputs() -> None:
    """Negative numbers, empty strings, and non-Base62 characters should fail."""
    with pytest.raises(ValueError):
        encode_base62(-1)
    with pytest.raises(ValueError):
        decode_base62("")
    with pytest.raises(ValueError):
        decode_base62("abc-123")


@pytest.mark.unit
def test_generate_short_code_uses_base62_alphabet_and_length() -> None:
    """generate_short_code should return valid Base62 strings of requested length."""
    code = generate_short_code(8)
    assert len(code) == 8
    assert all(ch in BASE62_ALPHABET for ch in code)

    with pytest.raises(ValueError):
        generate_short_code(0)
