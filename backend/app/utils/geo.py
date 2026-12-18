"""Geospatial helper utilities for CivicEye."""

import math


def to_wkt_point(latitude: float, longitude: float) -> str:
    """Format WGS84 latitude/longitude as a WKT POINT string."""
    return f"POINT({longitude:.6f} {latitude:.6f})"


def bounding_box(latitude: float, longitude: float, radius_meters: float) -> tuple[float, float, float, float]:
    """Return (min_lat, max_lat, min_lon, max_lon) approximate bounding box."""
    lat_delta = radius_meters / 111_320.0
    lon_delta = radius_meters / max(1.0, 111_320.0 * math.cos(math.radians(latitude)))
    return (
        latitude - lat_delta,
        latitude + lat_delta,
        longitude - lon_delta,
        longitude + lon_delta,
    )
