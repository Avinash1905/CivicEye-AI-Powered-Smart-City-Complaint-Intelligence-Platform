"""Unit tests for CSV formula-injection sanitization."""

from app.utils.csv_export import sanitize_csv_cell


def test_sanitize_csv_formula_prefixes():
    assert sanitize_csv_cell("=CMD()") == "'=CMD()"
    assert sanitize_csv_cell("+SUM(A1:A2)") == "'+SUM(A1:A2)"
    assert sanitize_csv_cell("-1+1") == "'-1+1"
    assert sanitize_csv_cell("@evil") == "'@evil"
    assert sanitize_csv_cell("Normal Title") == "Normal Title"
    assert sanitize_csv_cell(None) == ""
