"""Unit tests for SMTP email notification service fallback."""

from app.services.email_service import send_notification_email


def test_email_service_skips_when_unconfigured():
    sent = send_notification_email("user@example.com", "Test Subject", "Body")
    assert sent is False
