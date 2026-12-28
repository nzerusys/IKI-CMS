import json
import logging
import os

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    parser_classes,
    permission_classes,
)
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import AboutPage

logger = logging.getLogger(__name__)

MAX_HERO_SIZE = 5 * 1024 * 1024  # 5 MB


# ============================================================
# Helpers
# ============================================================

def _parse_bool(value):
    if isinstance(value, bool):
        return value
    if value is None:
        return False
    return str(value).strip().lower() in ("1", "true", "on", "yes")


def _parse_int(value):
    if value in (None, ""):
        return None
    try:
        return int(value)
    except (ValueError, TypeError):
        return None


def _parse_json_list(raw, expected_keys):
    """
    Parse a JSON list of small objects from FormData or JSON body.
    Keeps only `expected_keys` per item and drops rows where every
    expected field is empty.
    """
    if not raw:
        return []
    if isinstance(raw, str):
        try:
            data = json.loads(raw)
        except (json.JSONDecodeError, ValueError):
            return []
    elif isinstance(raw, list):
        data = raw
    else:
        return []

    cleaned: list[dict] = []
    for item in data:
        if not isinstance(item, dict):
            continue
        row = {k: str(item.get(k) or "").strip() for k in expected_keys}
        if any(row.values()):
            cleaned.append(row)
    return cleaned


def _validate_hero(f):
    if f.size > MAX_HERO_SIZE:
        return f"Hero image '{f.name}' must be 5 MB or smaller."
    if not (getattr(f, "content_type", "") or "").startswith("image/"):
        return f"Hero image '{f.name}' must be an image file."
    return None


def _serialize(a: AboutPage):
    return {
        "hero_title": a.hero_title,
        "hero_subtitle": a.hero_subtitle,
        "hero_image": a.hero_image.url if a.hero_image else None,
        "hero_image_name": (
            os.path.basename(a.hero_image.name) if a.hero_image else None
        ),
        "introduction": a.introduction,
        "mission": a.mission,
        "vision": a.vision,
        "values": a.values or [],
        "story": a.story,
        "founded_year": a.founded_year,
        "stats": a.stats or [],
        "location": a.location,
        "email": a.email,
        "phone": a.phone,
        "facebook_url": a.facebook_url,
        "linkedin_url": a.linkedin_url,
        "x_url": a.x_url,
        "instagram_url": a.instagram_url,
        "updated_at": a.updated_at.isoformat(),
    }


def _apply_fields(a: AboutPage, data):
    # Hero
    if "hero_title" in data:
        title = (data.get("hero_title") or "").strip()
        a.hero_title = title or "About Us"
    if "hero_subtitle" in data:
        a.hero_subtitle = (data.get("hero_subtitle") or "").strip()

    # Main content
    if "introduction" in data:
        a.introduction = data.get("introduction") or ""
    if "mission" in data:
        a.mission = data.get("mission") or ""
    if "vision" in data:
        a.vision = data.get("vision") or ""

    # Repeatable lists
    if "values" in data:
        a.values = _parse_json_list(
            data.get("values"), ("title", "description")
        )
    if "stats" in data:
        a.stats = _parse_json_list(data.get("stats"), ("value", "label"))

    # Story
    if "story" in data:
        a.story = data.get("story") or ""
    if "founded_year" in data:
        a.founded_year = _parse_int(data.get("founded_year"))

    # Contact
    if "location" in data:
        a.location = (data.get("location") or "").strip()
    if "email" in data:
        a.email = (data.get("email") or "").strip()
    if "phone" in data:
        a.phone = (data.get("phone") or "").strip()

    # Social
    for field in ("facebook_url", "linkedin_url", "x_url", "instagram_url"):
        if field in data:
            setattr(a, field, (data.get(field) or "").strip())

    return None


def _apply_hero(a: AboutPage, request):
    img = request.FILES.get("hero_image")
    if img is not None:
        err = _validate_hero(img)
        if err:
            return err
        a.hero_image = img
    elif _parse_bool(request.data.get("remove_hero_image")):
        a.hero_image = None
    return None


# ============================================================
# Dashboard endpoints
# ============================================================

@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def about_dashboard_view(request):
    """
    GET   /api/about/   — return the singleton (auto-creates on first call)
    PATCH /api/about/   — update any subset of fields
    """
    about = AboutPage.load()

    if request.method == "GET":
        return Response(_serialize(about))

    err = _apply_fields(about, request.data)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    err = _apply_hero(about, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    about.save()
    return Response(_serialize(about))


# ============================================================
# Public endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def about_public_view(request):
    about = AboutPage.load()
    return Response(_serialize(about))