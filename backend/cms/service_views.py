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

from .models import Service

logger = logging.getLogger(__name__)

MAX_COVER_SIZE = 5 * 1024 * 1024  # 5 MB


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


def _parse_features(raw):
    """Parse a JSON list of feature items from FormData."""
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

    cleaned = []
    for item in data:
        if isinstance(item, str):
            text = item.strip()
            if text:
                cleaned.append({"text": text})
            continue
        if isinstance(item, dict):
            text = str(item.get("text") or "").strip()
            if text:
                cleaned.append({"text": text})
    return cleaned


def _validate_cover(f):
    if f.size > MAX_COVER_SIZE:
        return f"Cover '{f.name}' must be 5 MB or smaller."
    if not (getattr(f, "content_type", "") or "").startswith("image/"):
        return f"Cover '{f.name}' must be an image file."
    return None


def _serialize(s: Service):
    return {
        "id": s.id,
        "title": s.title,
        "summary": s.summary,
        "description": s.description,
        "icon": s.icon,
        "category": s.category,
        "category_display": s.get_category_display(),
        "cover_image": s.cover_image.url if s.cover_image else None,
        "cover_image_name": (
            os.path.basename(s.cover_image.name) if s.cover_image else None
        ),
        "features": s.features or [],
        "featured": s.featured,
        "is_active": s.is_active,
        "display_order": s.display_order,
        "tags": s.tags,
        "created_at": s.created_at.isoformat(),
        "updated_at": s.updated_at.isoformat(),
    }


def _apply_fields(s: Service, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        s.title = title

    if "summary" in data:
        s.summary = data.get("summary") or ""

    if "description" in data:
        s.description = data.get("description") or ""

    if "icon" in data:
        s.icon = (data.get("icon") or "research").strip()[:50]

    if "category" in data:
        c = (data.get("category") or "").strip()
        valid = [c0[0] for c0 in Service.Category.choices]
        if c in valid:
            s.category = c
        elif c:
            return f"Invalid category '{c}'."

    if "features" in data:
        s.features = _parse_features(data.get("features"))

    if "tags" in data:
        s.tags = (data.get("tags") or "").strip()

    if "featured" in data:
        s.featured = _parse_bool(data.get("featured"))
    if "is_active" in data:
        s.is_active = _parse_bool(data.get("is_active"))
    if "display_order" in data:
        s.display_order = _parse_int(data.get("display_order")) or 0

    return None


def _apply_cover(s: Service, request):
    cover = request.FILES.get("cover_image")
    if cover is not None:
        err = _validate_cover(cover)
        if err:
            return err
        s.cover_image = cover
    elif _parse_bool(request.data.get("remove_cover")):
        s.cover_image = None
    return None


# ============================================================
# Dashboard endpoints
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def service_list_create_view(request):
    if request.method == "GET":
        qs = Service.objects.all()
        return Response([_serialize(s) for s in qs])

    s = Service()
    err = _apply_fields(s, request.data, partial=False)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)
    err = _apply_cover(s, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    s.save()
    return Response(_serialize(s), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def service_detail_view(request, pk):
    try:
        s = Service.objects.get(pk=pk)
    except Service.DoesNotExist:
        return Response(
            {"detail": "Service not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(s))

    if request.method == "DELETE":
        s.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    err = _apply_fields(s, request.data, partial=partial)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)
    err = _apply_cover(s, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    s.save()
    return Response(_serialize(s))


# ============================================================
# Public endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def service_public_list_view(request):
    qs = Service.objects.filter(is_active=True)
    return Response([_serialize(s) for s in qs])