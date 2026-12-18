"""Tests for /api/v1/ai/classify-image endpoint."""

from io import BytesIO
from PIL import Image


def test_ai_classify_image_upload(client):
    img = Image.new("RGB", (240, 240), color=(90, 90, 90))
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    resp = client.post(
        "/api/v1/ai/classify-image",
        data={"title": "Garbage pile", "description": "Trash overflow"},
        files={"file": ("garbage_pile.png", buf, "image/png")},
    )
    assert resp.status_code == 200
    assert resp.json()["predicted_category"] == "garbage_accumulation"
