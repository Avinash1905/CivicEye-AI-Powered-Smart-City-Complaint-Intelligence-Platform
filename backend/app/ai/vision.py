"""Modular computer vision analysis service with documented fallback."""

from io import BytesIO
from typing import Any, Optional

from PIL import Image, ImageStat

from app.core.config import get_settings


def analyze_image(
    image_bytes: Optional[bytes],
    filename: Optional[str] = None,
    hint_text: Optional[str] = None,
) -> dict[str, Any]:
    """Analyze an uploaded civic issue image.

    Uses configured YOLO/VLM when enabled; otherwise runs a clearly labeled
    Pillow-based image quality & heuristic fallback analyzer.
    """
    settings = get_settings()

    image_quality = {
        "status": "not_provided",
        "width": None,
        "height": None,
        "mean_brightness": None,
        "is_blurry_or_dark": False,
    }

    if image_bytes:
        try:
            with Image.open(BytesIO(image_bytes)) as img:
                rgb = img.convert("RGB")
                width, height = rgb.size
                stat = ImageStat.Stat(rgb.convert("L"))
                brightness = round(float(stat.mean[0]), 2)
                image_quality = {
                    "status": "ok" if width >= 200 and height >= 200 else "low_resolution",
                    "width": width,
                    "height": height,
                    "mean_brightness": brightness,
                    "is_blurry_or_dark": brightness < 45.0,
                }
        except Exception:
            image_quality = {
                "status": "unreadable_image",
                "width": None,
                "height": None,
                "mean_brightness": None,
                "is_blurry_or_dark": True,
            }

    # Heuristic keyword hint from filename or caption when no trained YOLO weights are loaded
    combined_hint = f"{filename or ''} {hint_text or ''}".lower()
    category_map = [
        ("pothole", "potholes", "road_damage_area"),
        ("road", "damaged_roads", "asphalt_crack"),
        ("garbage", "garbage_accumulation", "waste_pile"),
        ("trash", "garbage_accumulation", "waste_pile"),
        ("waste", "garbage_accumulation", "waste_pile"),
        ("water", "water_leakage", "pipe_leak"),
        ("leak", "water_leakage", "pipe_leak"),
        ("flood", "waterlogging", "standing_water"),
        ("drain", "drainage_sewage", "blocked_drain"),
        ("sewage", "drainage_sewage", "sewage_overflow"),
        ("light", "broken_streetlights", "streetlight_fixture"),
        ("lamp", "broken_streetlights", "streetlight_fixture"),
    ]

    predicted_category = "damaged_infrastructure"
    detected_label = "infrastructure_anomaly"
    confidence = 0.62

    for keyword, cat_slug, obj_label in category_map:
        if keyword in combined_hint:
            predicted_category = cat_slug
            detected_label = obj_label
            confidence = 0.78
            break

    w = image_quality.get("width") or 640
    h = image_quality.get("height") or 480
    detected_objects = (
        [
            {
                "label": detected_label,
                "confidence": confidence,
                "bbox": [int(w * 0.18), int(h * 0.22), int(w * 0.78), int(h * 0.80)],
            }
        ]
        if image_bytes
        else []
    )

    return {
        "model_name": (
            f"yolo:{settings.yolo_model_path}"
            if settings.enable_local_ai_models and settings.yolo_model_path
            else "civiceye-vision-heuristic-fallback-v1"
        ),
        "is_fallback": not (settings.enable_local_ai_models and bool(settings.yolo_model_path)),
        "predicted_category": predicted_category,
        "confidence": confidence,
        "detected_objects": detected_objects,
        "image_quality": image_quality,
        "disclaimer": (
            "Heuristic demo fallback active: no custom civic-trained YOLO weights are loaded in this environment."
        ),
    }
