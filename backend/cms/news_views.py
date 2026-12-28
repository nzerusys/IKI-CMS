import logging
import os

from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    parser_classes,
    permission_classes,
)
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import NewsArticle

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


def _validate_cover(f):
    if f.size > MAX_COVER_SIZE:
        return f"Cover '{f.name}' must be 5 MB or smaller."
    if not (getattr(f, "content_type", "") or "").startswith("image/"):
        return f"Cover '{f.name}' must be an image file."
    return None


def _fallback_excerpt(content: str) -> str:
    text = (content or "").strip()
    if not text:
        return ""
    if len(text) <= 200:
        return text
    head = text[:200]
    cut = head.rsplit(" ", 1)[0] if " " in head else head
    return cut + "…"


def _serialize(a: NewsArticle, *, full: bool):
    excerpt = a.excerpt.strip() or _fallback_excerpt(a.content)
    data = {
        "id": a.id,
        "title": a.title,
        "category": a.category,
        "category_display": a.get_category_display(),
        "excerpt": excerpt,
        "cover_image": a.cover_image.url if a.cover_image else None,
        "cover_image_name": (
            os.path.basename(a.cover_image.name) if a.cover_image else None
        ),
        "author": a.author,
        "location": a.location,
        "event_date": a.event_date.isoformat() if a.event_date else None,
        "published_at": (
            a.published_at.isoformat() if a.published_at else None
        ),
        "is_published": a.is_published,
        "featured": a.featured,
        "display_order": a.display_order,
        "tags": a.tags,
        "created_at": a.created_at.isoformat(),
        "updated_at": a.updated_at.isoformat(),
    }
    if full:
        data["content"] = a.content
    return data


def _apply_fields(a: NewsArticle, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        a.title = title

    if "category" in data:
        c = (data.get("category") or "").strip()
        valid = [c0[0] for c0 in NewsArticle.Category.choices]
        if c in valid:
            a.category = c
        elif c:
            return f"Invalid category '{c}'."

    if "excerpt" in data:
        a.excerpt = data.get("excerpt") or ""

    if "content" in data:
        a.content = data.get("content") or ""

    if "author" in data:
        a.author = (data.get("author") or "").strip()

    if "location" in data:
        a.location = (data.get("location") or "").strip()

    if "event_date" in data:
        raw = data.get("event_date")
        a.event_date = parse_date(str(raw)) if raw else None

    if "tags" in data:
        a.tags = (data.get("tags") or "").strip()

    # Handle published_at BEFORE is_published so an explicit date wins.
    if "published_at" in data:
        raw = data.get("published_at")
        a.published_at = parse_date(str(raw)) if raw else None

    if "is_published" in data:
        was = a.is_published
        a.is_published = _parse_bool(data.get("is_published"))
        # First publish without an explicit date → stamp today.
        if a.is_published and not was and not a.published_at:
            a.published_at = timezone.now().date()

    if "featured" in data:
        a.featured = _parse_bool(data.get("featured"))

    if "display_order" in data:
        a.display_order = _parse_int(data.get("display_order")) or 0

    return None


def _apply_cover(a: NewsArticle, request):
    cover = request.FILES.get("cover_image")
    if cover is not None:
        err = _validate_cover(cover)
        if err:
            return err
        a.cover_image = cover
    elif _parse_bool(request.data.get("remove_cover")):
        a.cover_image = None
    return None


# ============================================================
# Dashboard endpoints
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def news_list_create_view(request):
    if request.method == "GET":
        qs = NewsArticle.objects.all()
        # Dashboard list includes content so the edit form doesn't
        # need a separate detail fetch.
        return Response([_serialize(a, full=True) for a in qs])

    a = NewsArticle()
    err = _apply_fields(a, request.data, partial=False)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)
    err = _apply_cover(a, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    a.save()
    return Response(_serialize(a, full=True), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def news_detail_view(request, pk):
    try:
        a = NewsArticle.objects.get(pk=pk)
    except NewsArticle.DoesNotExist:
        return Response(
            {"detail": "Article not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(a, full=True))

    if request.method == "DELETE":
        a.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    err = _apply_fields(a, request.data, partial=partial)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)
    err = _apply_cover(a, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    a.save()
    return Response(_serialize(a, full=True))


# ============================================================
# Public endpoints
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def news_public_list_view(request):
    qs = NewsArticle.objects.filter(is_published=True)
    # Public list omits `content` — the detail endpoint returns it.
    return Response([_serialize(a, full=False) for a in qs])


@api_view(["GET"])
@permission_classes([AllowAny])
def news_public_detail_view(request, pk):
    try:
        a = NewsArticle.objects.get(pk=pk, is_published=True)
    except NewsArticle.DoesNotExist:
        return Response(
            {"detail": "Article not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    return Response(_serialize(a, full=True))