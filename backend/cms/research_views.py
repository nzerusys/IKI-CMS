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

from .models import ResearchProject

logger = logging.getLogger(__name__)

MAX_COVER_SIZE = 5 * 1024 * 1024  # 5 MB


def _parse_bool(value):
    if isinstance(value, bool):
        return value
    if value is None:
        return False
    return str(value).strip().lower() in ("1", "true", "on", "yes")


def _parse_list(raw):
    """Parse a JSON list from FormData; drop empty rows; validate type."""
    if not raw:
        return []
    if isinstance(raw, str):
        try:
            items = json.loads(raw)
        except (json.JSONDecodeError, ValueError):
            return []
    elif isinstance(raw, list):
        items = raw
    else:
        return []

    cleaned = []
    for item in items:
        if not isinstance(item, dict):
            continue
        text = str(item.get("text", "")).strip()
        if not text:
            continue
        t = item.get("type", "bullet")
        if t not in ("bullet", "number"):
            t = "bullet"
        cleaned.append({"type": t, "text": text})
    return cleaned


def _parse_csv(raw):
    """Parse a comma-separated string into a list of trimmed strings."""
    if not raw:
        return []
    if isinstance(raw, list):
        return [str(x).strip() for x in raw if str(x).strip()]
    return [part.strip() for part in str(raw).split(",") if part.strip()]


def _parse_date(value):
    if not value:
        return None
    try:
        return parse_date(str(value))
    except (ValueError, TypeError):
        return None


def _validate_cover(img):
    if img.size > MAX_COVER_SIZE:
        return f"Cover image '{img.name}' must be 5 MB or smaller."
    content_type = getattr(img, "content_type", "") or ""
    if not content_type.startswith("image/"):
        return f"File '{img.name}' is not an image."
    return None


def _serialize(project: ResearchProject, request):
    return {
        "id": project.id,
        "title": project.title,
        "project_code": project.project_code,
        "research_area": project.research_area,
        "research_area_display": project.get_research_area_display(),
        "status": project.status,
        "status_display": project.get_status_display(),
        "description": project.description,
        "objectives": project.objectives or [],
        "key_findings": project.key_findings or [],
        "methodology": project.methodology,
        "start_date": (
            project.start_date.isoformat() if project.start_date else None
        ),
        "end_date": (
            project.end_date.isoformat() if project.end_date else None
        ),
        "location": project.location,
        "funder": project.funder,
        "lead_researcher": project.lead_researcher,
        "partners": project.partners or [],
        "related_publications": project.related_publications or [],
        "cover_image": project.cover_image.url if project.cover_image else None,
        "include_objectives": project.include_objectives,
        "include_key_findings": project.include_key_findings,
        "include_methodology": project.include_methodology,
        "include_timeline": project.include_timeline,
        "include_location": project.include_location,
        "include_funder": project.include_funder,
        "include_lead": project.include_lead,
        "include_partners": project.include_partners,
        "include_publications_refs": project.include_publications_refs,
        "featured": project.featured,
        "is_active": project.is_active,
        "display_order": project.display_order,
        "created_at": project.created_at.isoformat(),
        "updated_at": project.updated_at.isoformat(),
    }


def _apply_fields(project: ResearchProject, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        project.title = title

    if "project_code" in data:
        project.project_code = (data.get("project_code") or "").strip()

    if "research_area" in data:
        area = (data.get("research_area") or "").strip()
        valid = [c[0] for c in ResearchProject.ResearchArea.choices]
        if area in valid:
            project.research_area = area

    if "status" in data:
        st = (data.get("status") or "").strip()
        valid = [s[0] for s in ResearchProject.Status.choices]
        if st in valid:
            project.status = st

    if "description" in data:
        project.description = data.get("description") or ""

    if "methodology" in data:
        project.methodology = data.get("methodology") or ""

    if "start_date" in data:
        project.start_date = _parse_date(data.get("start_date"))
    if "end_date" in data:
        project.end_date = _parse_date(data.get("end_date"))

    if "location" in data:
        project.location = (data.get("location") or "").strip()
    if "funder" in data:
        project.funder = (data.get("funder") or "").strip()
    if "lead_researcher" in data:
        project.lead_researcher = (data.get("lead_researcher") or "").strip()

    if "partners" in data:
        project.partners = _parse_csv(data.get("partners"))

    if "objectives" in data:
        project.objectives = _parse_list(data.get("objectives"))
    if "key_findings" in data:
        project.key_findings = _parse_list(data.get("key_findings"))
    if "related_publications" in data:
        project.related_publications = _parse_list(
            data.get("related_publications")
        )

    # Flags
    flag_fields = [
        "include_objectives",
        "include_key_findings",
        "include_methodology",
        "include_timeline",
        "include_location",
        "include_funder",
        "include_lead",
        "include_partners",
        "include_publications_refs",
        "featured",
        "is_active",
    ]
    for f in flag_fields:
        if f in data:
            setattr(project, f, _parse_bool(data.get(f)))

    if "display_order" in data:
        try:
            project.display_order = int(data.get("display_order") or 0)
        except (ValueError, TypeError):
            project.display_order = 0

    return None


def _apply_cover(project: ResearchProject, request):
    img = request.FILES.get("cover_image")
    if img is not None:
        err = _validate_cover(img)
        if err:
            return err
        project.cover_image = img
    elif _parse_bool(request.data.get("remove_cover")):
        project.cover_image = None
    return None


# ------------------------------------------------------------------
# Dashboard endpoints
# ------------------------------------------------------------------

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def research_list_create_view(request):
    if request.method == "GET":
        qs = ResearchProject.objects.all()
        return Response([_serialize(p, request) for p in qs])

    project = ResearchProject()
    error = _apply_fields(project, request.data, partial=False)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    cover_error = _apply_cover(project, request)
    if cover_error:
        return Response({"detail": cover_error}, status=status.HTTP_400_BAD_REQUEST)

    project.save()
    return Response(_serialize(project, request), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def research_detail_view(request, pk):
    try:
        project = ResearchProject.objects.get(pk=pk)
    except ResearchProject.DoesNotExist:
        return Response(
            {"detail": "Research project not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(project, request))

    if request.method == "DELETE":
        project.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    error = _apply_fields(project, request.data, partial=partial)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    cover_error = _apply_cover(project, request)
    if cover_error:
        return Response({"detail": cover_error}, status=status.HTTP_400_BAD_REQUEST)

    project.save()
    return Response(_serialize(project, request))


# ------------------------------------------------------------------
# Public endpoint
# ------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([AllowAny])
def research_public_list_view(request):
    qs = ResearchProject.objects.filter(is_active=True)
    return Response([_serialize(p, request) for p in qs])