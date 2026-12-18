"""Tests for public tracking lookup endpoint."""


def test_public_tracking_lookup_and_not_found(client):
    ok = client.get("/api/v1/complaints/track/CE-2026-1001")
    assert ok.status_code == 200
    body = ok.json()
    assert body["tracking_code"] == "CE-2026-1001"
    assert "timeline" in body

    missing = client.get("/api/v1/complaints/track/CE-9999-00000")
    assert missing.status_code == 404
