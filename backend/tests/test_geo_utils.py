"""Unit tests for geospatial helper utilities."""

from app.utils.geo import bounding_box, to_wkt_point


def test_to_wkt_point():
    assert to_wkt_point(28.6139, 77.2090) == "POINT(77.209000 28.613900)"


def test_bounding_box_symmetry():
    min_lat, max_lat, min_lon, max_lon = bounding_box(28.6139, 77.2090, 1000.0)
    assert min_lat < 28.6139 < max_lat
    assert min_lon < 77.2090 < max_lon
