"""Secure media upload validation, storage, and EXIF GPS extraction."""

from io import BytesIO
from pathlib import Path
from typing import Optional
import uuid

from fastapi import HTTPException, UploadFile, status
from PIL import ExifTags, Image

from app.core.config import get_settings

ALLOWED_EXTENSIONS: dict[str, set[str]] = {
    "image": {".jpg", ".jpeg", ".png", ".webp"},
    "before_photo": {".jpg", ".jpeg", ".png", ".webp"},
    "after_photo": {".jpg", ".jpeg", ".png", ".webp"},
    "video": {".mp4", ".webm", ".mov"},
    "audio": {".mp3", ".wav", ".ogg", ".webm", ".m4a"},
}

ALLOWED_MIME_PREFIXES = ("image/", "video/", "audio/")


def _convert_to_degrees(value: tuple) -> float:
    d, m, s = value
    return float(d) + (float(m) / 60.0) + (float(s) / 3600.0)


def extract_exif_gps(image_bytes: bytes) -> tuple[Optional[float], Optional[float]]:
    """Extract GPS latitude and longitude from image EXIF metadata if present."""
    try:
        with Image.open(BytesIO(image_bytes)) as img:
            exif = img.getexif()
            if not exif:
                return None, None
            gps_tag = next((k for k, v in ExifTags.TAGS.items() if v == "GPSInfo"), None)
            if gps_tag is None or gps_tag not in exif:
                return None, None
            gps_info = exif.get_ifd(gps_tag)
            lat_val = gps_info.get(2)
            lat_ref = gps_info.get(1)
            lon_val = gps_info.get(4)
            lon_ref = gps_info.get(3)
            if not (lat_val and lat_ref and lon_val and lon_ref):
                return None, None
            lat = _convert_to_degrees(lat_val)
            if lat_ref != "N":
                lat = -lat
            lon = _convert_to_degrees(lon_val)
            if lon_ref != "E":
                lon = -lon
            return round(lat, 6), round(lon, 6)
    except Exception:
        return None, None


async def save_validated_upload(
    file: UploadFile,
    media_type: str,
) -> dict[str, object]:
    """Validate file extension, MIME type, and size, then write securely to upload storage."""
    settings = get_settings()
    if media_type not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported media_type.")

    original_name = Path(file.filename or "upload.bin").name
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS[media_type]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File extension '{ext}' is not allowed for {media_type}.",
        )

    mime = (file.content_type or "application/octet-stream").lower()
    if not mime.startswith(ALLOWED_MIME_PREFIXES):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid MIME type for media upload.",
        )

    content = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.max_upload_size_mb} MB limit.",
        )

    upload_root = Path(settings.upload_dir)
    upload_root.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    dest = upload_root / safe_name
    dest.write_bytes(content)

    exif_lat, exif_lon = (
        extract_exif_gps(content) if media_type in {"image", "before_photo", "after_photo"} else (None, None)
    )

    return {
        "file_name": original_name,
        "file_path": f"/uploads/{safe_name}",
        "mime_type": mime,
        "file_size_bytes": len(content),
        "exif_latitude": exif_lat,
        "exif_longitude": exif_lon,
        "raw_bytes": content,
    }
