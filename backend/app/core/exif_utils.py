import io
import math
from typing import Any

from PIL import Image

GPSINFO_TAG = 34853


def _to_float(val: Any) -> float | None:
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return None
        return f
    except (ZeroDivisionError, ValueError, TypeError, AttributeError):
        return None


def _dms_to_decimal(dms: Any, ref: Any, allowed_refs: tuple[str, ...]) -> float | None:
    if isinstance(ref, bytes):
        ref = ref.decode("ascii", errors="ignore")
    if not isinstance(ref, str):
        return None
    ref_clean = ref.strip().upper()
    if ref_clean not in allowed_refs:
        return None

    if not hasattr(dms, "__getitem__") or len(dms) < 3:
        return None

    d = _to_float(dms[0])
    m = _to_float(dms[1])
    s = _to_float(dms[2])

    if d is None or m is None or s is None:
        return None

    dec = abs(d) + (abs(m) / 60.0) + (abs(s) / 3600.0)
    if math.isnan(dec) or math.isinf(dec):
        return None

    result = -dec if (ref_clean in ("S", "W") or d < 0) else dec

    if "N" in allowed_refs and not (-90.0 <= result <= 90.0):
        return None
    if "E" in allowed_refs and not (-180.0 <= result <= 180.0):
        return None

    return result


def extract_gps_from_file(absolute_path: str) -> tuple[float | None, float | None]:
    try:
        with Image.open(absolute_path) as img:
            return _gps_from_image(img)
    except Exception:
        return None, None


def extract_gps_from_bytes(data: bytes) -> tuple[float | None, float | None]:
    """Ekstraksi EXIF dari byte gambar (mis. hasil unduhan dari Supabase Storage)."""
    try:
        with Image.open(io.BytesIO(data)) as img:
            return _gps_from_image(img)
    except Exception:
        return None, None


def _gps_from_image(img: Image.Image) -> tuple[float | None, float | None]:
    gps_info = None
    if hasattr(img, "_getexif"):
        exif_data = img._getexif()
        if exif_data:
            gps_info = exif_data.get(GPSINFO_TAG)

    if not gps_info and hasattr(img, "getexif"):
        exif_obj = img.getexif()
        if exif_obj:
            gps_info = exif_obj.get_ifd(GPSINFO_TAG)

    if not gps_info or not isinstance(gps_info, dict):
        return None, None

    lat_dms = gps_info.get(2)
    lat_ref = gps_info.get(1)
    lon_dms = gps_info.get(4)
    lon_ref = gps_info.get(3)

    if not (lat_dms and lon_dms):
        return None, None

    # Sebagian editor EXIF menulis tag koordinat (2 & 4) tanpa tag arah (1 & 3).
    if not lon_ref:
        lon_d = _to_float(lon_dms[0]) if hasattr(lon_dms, "__getitem__") and len(lon_dms) >= 1 else None
        if lon_d is not None:
            lon_ref = "W" if lon_d < 0 else "E"

    if not lat_ref:
        lat_d = _to_float(lat_dms[0]) if hasattr(lat_dms, "__getitem__") and len(lat_dms) >= 1 else None
        lon_d = _to_float(lon_dms[0]) if hasattr(lon_dms, "__getitem__") and len(lon_dms) >= 1 else None
        if lat_d is not None:
            if lat_d < 0:
                lat_ref = "S"
            elif lon_d is not None and 5.0 <= lat_d <= 11.0 and 95.0 <= lon_d <= 141.0:
                lat_ref = "S"
            else:
                lat_ref = "N"

    if not (lat_ref and lon_ref):
        return None, None

    lat = _dms_to_decimal(lat_dms, lat_ref, ("N", "S"))
    lon = _dms_to_decimal(lon_dms, lon_ref, ("E", "W"))

    if lat is None or lon is None:
        return None, None

    return lat, lon
