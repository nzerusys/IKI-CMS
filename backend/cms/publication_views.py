import json
import logging
import os

from django.http import FileResponse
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

from .models import Publication

logger = logging.getLogger(__name__)

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB
MAX_COVER_SIZE = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXTENSIONS = {"pdf", "doc", "docx"}


# ============================================================
# APA 7th edition author formatting
# ============================================================

def _initial(name: str) -> str:
    """Return 'F.' for any non-empty name part."""
    name = (name or "").strip()
    if not name:
        return ""
    return name[0].upper() + "."


def format_author_apa(author: dict) -> str:
    """
    Format a single author in APA 7 style:  'Last, F. M.'

    Suffix (Jr., III, PhD) appended after initials:  'Last, F. M., Jr.'
    """
    if not isinstance(author, dict):
        return ""

    last = str(author.get("last_name") or "").strip()
    first = str(author.get("first_name") or "").strip()
    middle = str(author.get("middle_name") or "").strip()
    suffix = str(author.get("suffix") or "").strip()

    initials: list[str] = []
    if first:
        initials.append(_initial(first))
    if middle:
        for part in middle.split():
            if part:
                initials.append(_initial(part))
    initials_str = " ".join(initials)

    result = last
    if initials_str:
        result = f"{result}, {initials_str}" if result else initials_str
    if suffix:
        result = f"{result}, {suffix}" if result else suffix
    return result


def format_authors_apa(authors) -> str:
    """
    Format an author list in APA 7:

      1 author:   'Last, F.'
      2 authors:  'Last, F., & Last, F.'
      3-20:       'Last, F., Last, F., & Last, F.'
      21+:        first 19, '. . .', last author
    """
    if not isinstance(authors, list):
        return ""

    formatted = [format_author_apa(a) for a in authors if isinstance(a, dict)]
    formatted = [f for f in formatted if f]
    if not formatted:
        return ""

    n = len(formatted)
    if n == 1:
        return formatted[0]
    if n == 2:
        return f"{formatted[0]}, & {formatted[1]}"
    if n <= 20:
        return ", ".join(formatted[:-1]) + ", & " + formatted[-1]
    return ", ".join(formatted[:19]) + ", . . . " + formatted[-1]


def _parse_authors(raw) -> list:
    """Parse an author JSON list from FormData; normalise + drop empty rows."""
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
        first = str(item.get("first_name") or "").strip()
        middle = str(item.get("middle_name") or "").strip()
        last = str(item.get("last_name") or "").strip()
        suffix = str(item.get("suffix") or "").strip()
        # Need at least a last or first name to be considered valid
        if not first and not last:
            continue
        cleaned.append({
            "first_name": first,
            "middle_name": middle,
            "last_name": last,
            "suffix": suffix,
        })
    return cleaned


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


def _validate_file(f):
    if f.size > MAX_FILE_SIZE:
        return f"File '{f.name}' must be 20 MB or smaller."
    ext = os.path.splitext(f.name)[1].lower().lstrip(".")
    if ext not in ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
        return f"File '{f.name}' must be one of: {allowed}."
    return None


def _validate_cover(f):
    if f.size > MAX_COVER_SIZE:
        return f"Cover '{f.name}' must be 5 MB or smaller."
    ctype = getattr(f, "content_type", "") or ""
    if not ctype.startswith("image/"):
        return f"Cover '{f.name}' must be an image file."
    return None


def _serialize(pub: Publication):
    return {
        "id": pub.id,
        "title": pub.title,
        "authors": pub.authors or [],
        "authors_apa": format_authors_apa(pub.authors),
        "publication_type": pub.publication_type,
        "publication_type_display": pub.get_publication_type_display(),
        "abstract": pub.abstract,
        "publication_year": pub.publication_year,
        "publication_date": (
            pub.publication_date.isoformat() if pub.publication_date else None
        ),
        "file_url": pub.file.url if pub.file else None,
        "file_name": os.path.basename(pub.file.name) if pub.file else None,
        "download_url": (
            f"/api/publications/{pub.id}/download/" if pub.file else None
        ),
        "external_url": pub.external_url,
        "cover_image": pub.cover_image.url if pub.cover_image else None,
        "tags": pub.tags,
        "featured": pub.featured,
        "is_active": pub.is_active,
        "display_order": pub.display_order,
        "created_at": pub.created_at.isoformat(),
        "updated_at": pub.updated_at.isoformat(),
    }


def _apply_fields(pub: Publication, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        pub.title = title

    if "authors" in data:
        pub.authors = _parse_authors(data.get("authors"))

    if "publication_type" in data:
        t = (data.get("publication_type") or "").strip()
        if t in [c[0] for c in Publication.PubType.choices]:
            pub.publication_type = t

    if "abstract" in data:
        pub.abstract = data.get("abstract") or ""

    if "publication_year" in data:
        pub.publication_year = _parse_int(data.get("publication_year"))

    if "publication_date" in data:
        raw = data.get("publication_date")
        pub.publication_date = parse_date(str(raw)) if raw else None

    if "external_url" in data:
        pub.external_url = (data.get("external_url") or "").strip()

    if "tags" in data:
        pub.tags = (data.get("tags") or "").strip()

    if "featured" in data:
        pub.featured = _parse_bool(data.get("featured"))
    if "is_active" in data:
        pub.is_active = _parse_bool(data.get("is_active"))

    if "display_order" in data:
        pub.display_order = _parse_int(data.get("display_order")) or 0

    return None


def _apply_file(pub: Publication, request):
    file = request.FILES.get("file")
    if file is not None:
        err = _validate_file(file)
        if err:
            return err
        pub.file = file
    elif _parse_bool(request.data.get("remove_file")):
        pub.file = None
    return None


def _apply_cover(pub: Publication, request):
    cover = request.FILES.get("cover_image")
    if cover is not None:
        err = _validate_cover(cover)
        if err:
            return err
        pub.cover_image = cover
    elif _parse_bool(request.data.get("remove_cover")):
        pub.cover_image = None
    return None


# ============================================================
# Dashboard endpoints
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def publication_list_create_view(request):
    if request.method == "GET":
        qs = Publication.objects.all()
        return Response([_serialize(p) for p in qs])

    pub = Publication()
    error = _apply_fields(pub, request.data, partial=False)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    file_err = _apply_file(pub, request)
    if file_err:
        return Response({"detail": file_err}, status=status.HTTP_400_BAD_REQUEST)

    cover_err = _apply_cover(pub, request)
    if cover_err:
        return Response({"detail": cover_err}, status=status.HTTP_400_BAD_REQUEST)

    pub.save()
    return Response(_serialize(pub), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def publication_detail_view(request, pk):
    try:
        pub = Publication.objects.get(pk=pk)
    except Publication.DoesNotExist:
        return Response(
            {"detail": "Publication not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(pub))

    if request.method == "DELETE":
        pub.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    error = _apply_fields(pub, request.data, partial=partial)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    file_err = _apply_file(pub, request)
    if file_err:
        return Response({"detail": file_err}, status=status.HTTP_400_BAD_REQUEST)

    cover_err = _apply_cover(pub, request)
    if cover_err:
        return Response({"detail": cover_err}, status=status.HTTP_400_BAD_REQUEST)

    pub.save()
    return Response(_serialize(pub))


# ============================================================
# Download endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def publication_download_view(request, pk):
    try:
        pub = Publication.objects.get(pk=pk, is_active=True)
    except Publication.DoesNotExist:
        return Response(
            {"detail": "Publication not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not pub.file:
        return Response(
            {"detail": "No file available for this publication."},
            status=status.HTTP_404_NOT_FOUND,
        )

    try:
        filename = os.path.basename(pub.file.name)
        file_handle = pub.file.open("rb")
        return FileResponse(
            file_handle,
            as_attachment=True,
            filename=filename,
            content_type="application/octet-stream",
        )
    except Exception as exc:
        logger.exception("Download failed id=%s", pub.pk)
        return Response(
            {"detail": f"Could not download file: {exc}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# Public endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def publication_public_list_view(request):
    qs = Publication.objects.filter(is_active=True)
    return Response([_serialize(p) for p in qs])