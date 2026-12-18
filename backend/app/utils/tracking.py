"""Tracking code generation and validation helpers."""

import re

TRACKING_CODE_REGEX = re.compile(r"^CE-\d{4}-\d{4,6}$")


def is_valid_tracking_code(code: str) -> bool:
    """Validate whether a string matches CivicEye tracking code format (CE-YYYY-NNNNN)."""
    return bool(TRACKING_CODE_REGEX.match(code.strip().upper()))
