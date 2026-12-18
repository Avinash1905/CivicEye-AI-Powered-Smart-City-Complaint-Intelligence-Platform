"""Unit tests for EXIF metadata stripping helper."""

from io import BytesIO
from PIL import Image

from app.utils.exif_sanitizer import strip_exif_metadata


def test_strip_exif_metadata_returns_valid_image():
    img = Image.new("RGB", (64, 64), color=(10, 20, 30))
    buf = BytesIO()
    img.save(buf, format="PNG")

    cleaned = strip_exif_metadata(buf.getvalue())
    with Image.open(BytesIO(cleaned)) as out:
        assert out.size == (64, 64)
