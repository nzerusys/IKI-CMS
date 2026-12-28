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

from .models import Partner

logger = logging.getLogger(__name__)

MAX_LOGO_SIZE = 5 * 1024 * 1024  # 5 MB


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


def _validate_logo(f):
    if f.size > MAX_LOGO_SIZE:
        return f"Logo '{f.name}' must be 5 MB or smaller."
    ctype = getattr(f, "content_type", "") or ""
    if not ctype.startswith("image/"):
        return f"Logo '{f.name}' must be an image file."
    return None


def _serialize(p: Partner):
    return {
        "id": p.id,
        "name": p.name,
        "partner_type": p.partner_type,
        "partner_type_display": p.get_partner_type_display(),
        "logo": p.logo.url if p.logo else None,
        "logo_name": os.path.basename(p.logo.name) if p.logo else None,
        "website_url": p.website_url,
        "description": p.description,
        "country": p.country,
        "contact_email": p.contact_email,
        "featured": p.featured,
        "is_active": p.is_active,
        "display_order": p.display_order,
        "created_at": p.created_at.isoformat(),
        "updated_at": p.updated_at.isoformat(),
    }


def _apply_fields(p: Partner, data, *, partial: bool):
    if "name" in data or not partial:
        name = (data.get("name") or "").strip()
        if not name:
            return "Name is required."
        p.name = name

    if "partner_type" in data:
        t = (data.get("partner_type") or "").strip()
        valid = [c[0] for c in Partner.PartnerType.choices]
        if t in valid:
            p.partner_type = t
        elif t:
            return f"Invalid partner type '{t}'."

    if "website_url" in data:
        url = (data.get("website_url") or "").strip()
        if url and not (url.startswith("http://") or url.startswith("https://")):
            url = f"https://{url}"
        p.website_url = url

    if "description" in data:
        p.description = data.get("description") or ""

    if "country" in data:
        p.country = (data.get("country") or "").strip()

    if "contact_email" in data:
        p.contact_email = (data.get("contact_email") or "").strip()

    if "featured" in data:
        p.featured = _parse_bool(data.get("featured"))
    if "is_active" in data:
        p.is_active = _parse_bool(data.get("is_active"))

    if "display_order" in data:
        p.display_order = _parse_int(data.get("display_order")) or 0

    return None


def _apply_logo(p: Partner, request):
    logo = request.FILES.get("logo")
    if logo is not None:
        err = _validate_logo(logo)
        if err:
            return err
        p.logo = logo
    elif _parse_bool(request.data.get("remove_logo")):
        p.logo = None
    return None


# ============================================================
# Dashboard endpoints
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def partner_list_create_view(request):
    if request.method == "GET":
        qs = Partner.objects.all()
        return Response([_serialize(p) for p in qs])

    p = Partner()
    error = _apply_fields(p, request.data, partial=False)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    logo_err = _apply_logo(p, request)
    if logo_err:
        return Response({"detail": logo_err}, status=status.HTTP_400_BAD_REQUEST)

    p.save()
    return Response(_serialize(p), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def partner_detail_view(request, pk):
    try:
        p = Partner.objects.get(pk=pk)
    except Partner.DoesNotExist:
        return Response(
            {"detail": "Partner not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(p))

    if request.method == "DELETE":
        p.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    error = _apply_fields(p, request.data, partial=partial)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    logo_err = _apply_logo(p, request)
    if logo_err:
        return Response({"detail": logo_err}, status=status.HTTP_400_BAD_REQUEST)

    p.save()
    return Response(_serialize(p))


# ============================================================
# Public endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def partner_public_list_view(request):
    qs = Partner.objects.filter(is_active=True)
    return Response([_serialize(p) for p in qs])