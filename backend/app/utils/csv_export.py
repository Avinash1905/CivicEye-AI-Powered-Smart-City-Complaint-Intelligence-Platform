"""CSV export sanitization helpers to prevent spreadsheet formula injection."""


def sanitize_csv_cell(value: object) -> str:
    """Prefix potentially dangerous leading formula characters (=, +, -, @) with an apostrophe."""
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@"):
        return f"'{text}"
    return text
