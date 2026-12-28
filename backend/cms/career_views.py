import json
import logging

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

from .models import JobPosition

logger = logging.getLogger(__name__)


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


def _parse_list(raw):
    """Parse a JSON list of {text} items from FormData; drop empty rows."""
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
        elif isinstance(item, dict):
            text = str(item.get("text") or "").strip()
            if text:
                cleaned.append({"text": text})
    return cleaned


def _serialize(j: JobPosition):
    return {
        "id": j.id,
        "title": j.title,
        "department": j.department,
        "department_display": j.get_department_display(),
        "employment_type": j.employment_type,
        "employment_type_display": j.get_employment_type_display(),
        "location": j.location,
        "positions_available": j.positions_available,
        "summary": j.summary,
        "description": j.description,
        "responsibilities": j.responsibilities or [],
        "requirements": j.requirements or [],
        "nice_to_have": j.nice_to_have or [],
        "salary_range": j.salary_range,
        "closing_date": (
            j.closing_date.isoformat() if j.closing_date else None
        ),
        "how_to_apply": j.how_to_apply,
        "contact_email": j.contact_email,
        "featured": j.featured,
        "is_active": j.is_active,
        "display_order": j.display_order,
        "created_at": j.created_at.isoformat(),
        "updated_at": j.updated_at.isoformat(),
    }


def _apply_fields(j: JobPosition, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        j.title = title

    if "department" in data:
        d = (data.get("department") or "").strip()
        valid = [c[0] for c in JobPosition.Department.choices]
        if d in valid:
            j.department = d
        elif d:
            return f"Invalid department '{d}'."

    if "employment_type" in data:
        t = (data.get("employment_type") or "").strip()
        valid = [c[0] for c in JobPosition.EmploymentType.choices]
        if t in valid:
            j.employment_type = t
        elif t:
            return f"Invalid employment type '{t}'."

    if "location" in data:
        j.location = (data.get("location") or "").strip()

    if "positions_available" in data:
        n = _parse_int(data.get("positions_available"))
        j.positions_available = max(1, n or 1)

    if "summary" in data:
        j.summary = data.get("summary") or ""
    if "description" in data:
        j.description = data.get("description") or ""

    if "responsibilities" in data:
        j.responsibilities = _parse_list(data.get("responsibilities"))
    if "requirements" in data:
        j.requirements = _parse_list(data.get("requirements"))
    if "nice_to_have" in data:
        j.nice_to_have = _parse_list(data.get("nice_to_have"))

    if "salary_range" in data:
        j.salary_range = (data.get("salary_range") or "").strip()

    if "closing_date" in data:
        raw = data.get("closing_date")
        j.closing_date = parse_date(str(raw)) if raw else None

    if "how_to_apply" in data:
        j.how_to_apply = data.get("how_to_apply") or ""

    if "contact_email" in data:
        j.contact_email = (data.get("contact_email") or "").strip()

    if "featured" in data:
        j.featured = _parse_bool(data.get("featured"))
    if "is_active" in data:
        j.is_active = _parse_bool(data.get("is_active"))
    if "display_order" in data:
        j.display_order = _parse_int(data.get("display_order")) or 0

    return None


# ============================================================
# Dashboard endpoints
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def career_list_create_view(request):
    if request.method == "GET":
        qs = JobPosition.objects.all()
        return Response([_serialize(j) for j in qs])

    j = JobPosition()
    err = _apply_fields(j, request.data, partial=False)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    j.save()
    return Response(_serialize(j), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def career_detail_view(request, pk):
    try:
        j = JobPosition.objects.get(pk=pk)
    except JobPosition.DoesNotExist:
        return Response(
            {"detail": "Position not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(j))

    if request.method == "DELETE":
        j.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    err = _apply_fields(j, request.data, partial=partial)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    j.save()
    return Response(_serialize(j))


# ============================================================
# Public endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def career_public_list_view(request):
    qs = JobPosition.objects.filter(is_active=True)
    return Response([_serialize(j) for j in qs])