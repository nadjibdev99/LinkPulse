"""In-memory PNG QR code generation service."""

from io import BytesIO

import qrcode
from qrcode.constants import ERROR_CORRECT_M


def generate_qr_png(url: str, *, box_size: int = 10, border: int = 4) -> bytes:
    """Generate a PNG QR code image in memory without storing files on disk."""
    if not url or not url.strip():
        raise ValueError("QR code target URL cannot be empty.")

    qr = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECT_M,
        box_size=box_size,
        border=border,
    )
    qr.add_data(url.strip())
    qr.make(fit=True)

    image = qr.make_image(fill_color="black", back_color="white")
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()
