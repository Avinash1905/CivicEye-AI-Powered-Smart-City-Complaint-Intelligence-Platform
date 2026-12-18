"""Privacy-aware image re-encoding helper to strip EXIF metadata."""

from io import BytesIO
from PIL import Image


def strip_exif_metadata(image_bytes: bytes, output_format: str = "PNG") -> bytes:
    """Re-encode an image without EXIF/device metadata for public privacy."""
    with Image.open(BytesIO(image_bytes)) as img:
        clean = Image.new(img.mode, img.size)
        clean.putdata(list(img.getdata()))
        buf = BytesIO()
        clean.save(buf, format=output_format)
        return buf.getvalue()
