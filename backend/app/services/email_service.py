"""Optional SMTP email notification service with safe no-op fallback."""

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger("civiceye.email")


def send_notification_email(to_email: str, subject: str, body: str) -> bool:
    """Send an email if SMTP is configured; otherwise log and return False cleanly."""
    settings = get_settings()
    if not settings.smtp_host or not settings.smtp_user:
        logger.debug("SMTP not configured; skipping email to %s", to_email)
        return False

    msg = EmailMessage()
    msg["From"] = settings.email_from
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(body)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
        server.starttls()
        server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)
    return True
