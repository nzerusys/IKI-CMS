import json
import logging

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    parser_classes,
    permission_classes,
)
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import TeamMember

logger = logging.getLogger(__name__)

MAX_PHOTO_SIZE = 5 * 1024 * 1024  # 5 MB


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


def _parse_simple_list(raw):
    """Parse a JSON list of {text} items. Accepts strings too. Drops empties."""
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


def _parse_typed_list(raw):
    """Parse a JSON list of {type, text} items (education, publications)."""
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
        if not isinstance(item, dict):
            continue
        text = str(item.get("text") or "").strip()
        if not text:
            continue
        t = str(item.get("type") or "bullet").strip().lower()
        if t not in ("bullet", "number"):
            t = "bullet"
        cleaned.append({"type": t, "text": text})
    return cleaned


def _serialize(m: TeamMember):
    return {
        "id": m.id,
        "full_name": m.full_name,
        "position_title": m.position_title,
        "short_bio": m.short_bio,
        "photo": m.photo.url if m.photo else None,

        "role_category": m.role_category,
        "role_category_display": m.get_role_category_display(),
        "display_order": m.display_order,

        "areas_of_expertise_items": m.areas_of_expertise_items or [],
        "technical_skills_items": m.technical_skills_items or [],
        "languages_items": m.languages_items or [],
        "research_interests_items": m.research_interests_items or [],
        "certifications_items": m.certifications_items or [],
        "awards_items": m.awards_items or [],

        "education_items": m.education_items or [],
        "relevant_experience": m.relevant_experience,
        "publications_items": m.publications_items or [],

        "email": m.email,
        "phone": m.phone,
        "location": m.location,

        "facebook_username": m.facebook_username,
        "linkedin_username": m.linkedin_username,
        "x_username": m.x_username,
        "facebook_url": (
            f"https://facebook.com/{m.facebook_username}"
            if m.facebook_username
            else ""
        ),
        "linkedin_url": (
            f"https://linkedin.com/in/{m.linkedin_username}"
            if m.linkedin_username
            else ""
        ),
        "x_url": (
            f"https://x.com/{m.x_username}" if m.x_username else ""
        ),

        "include_areas_of_expertise": m.include_areas_of_expertise,
        "include_technical_skills": m.include_technical_skills,
        "include_languages": m.include_languages,
        "include_research_interests": m.include_research_interests,
        "include_certifications": m.include_certifications,
        "include_awards": m.include_awards,
        "include_education": m.include_education,
        "include_experience": m.include_experience,
        "include_publications": m.include_publications,
        "include_email": m.include_email,
        "include_phone": m.include_phone,
        "include_location": m.include_location,
        "include_facebook": m.include_facebook,
        "include_linkedin": m.include_linkedin,
        "include_x": m.include_x,

        "is_active": m.is_active,
        "created_at": m.created_at.isoformat(),
        "updated_at": m.updated_at.isoformat(),
    }


def _apply_fields(m: TeamMember, data, *, partial: bool):
    if "full_name" in data or not partial:
        name = (data.get("full_name") or "").strip()
        if not name:
            return "Full name is required."
        m.full_name = name

    if "position_title" in data:
        m.position_title = (data.get("position_title") or "").strip()

    if "short_bio" in data:
        m.short_bio = (data.get("short_bio") or "").strip()[:300]

    if "role_category" in data:
        rc = (data.get("role_category") or "").strip()
        valid = [c[0] for c in TeamMember.RoleCategory.choices]
        if rc in valid:
            m.role_category = rc
        elif rc:
            return f"Invalid role category '{rc}'."

    if "display_order" in data:
        m.display_order = _parse_int(data.get("display_order")) or 0

    if "areas_of_expertise_items" in data:
        m.areas_of_expertise_items = _parse_simple_list(
            data.get("areas_of_expertise_items")
        )
    if "technical_skills_items" in data:
        m.technical_skills_items = _parse_simple_list(
            data.get("technical_skills_items")
        )
    if "languages_items" in data:
        m.languages_items = _parse_simple_list(data.get("languages_items"))
    if "research_interests_items" in data:
        m.research_interests_items = _parse_simple_list(
            data.get("research_interests_items")
        )
    if "certifications_items" in data:
        m.certifications_items = _parse_simple_list(
            data.get("certifications_items")
        )
    if "awards_items" in data:
        m.awards_items = _parse_simple_list(data.get("awards_items"))

    if "education_items" in data:
        m.education_items = _parse_typed_list(
            data.get("education_items")
        )
    if "relevant_experience" in data:
        m.relevant_experience = data.get("relevant_experience") or ""
    if "publications_items" in data:
        m.publications_items = _parse_typed_list(
            data.get("publications_items")
        )

    if "email" in data:
        m.email = (data.get("email") or "").strip()
    if "phone" in data:
        m.phone = (data.get("phone") or "").strip()
    if "location" in data:
        m.location = (data.get("location") or "").strip()

    if "facebook_username" in data:
        m.facebook_username = (
            (data.get("facebook_username") or "").strip().lstrip("@")
        )
    if "linkedin_username" in data:
        m.linkedin_username = (
            (data.get("linkedin_username") or "").strip().lstrip("@")
        )
    if "x_username" in data:
        m.x_username = (
            (data.get("x_username") or "").strip().lstrip("@")
        )

    for flag in (
        "include_areas_of_expertise",
        "include_technical_skills",
        "include_languages",
        "include_research_interests",
        "include_certifications",
        "include_awards",
        "include_education",
        "include_experience",
        "include_publications",
        "include_email",
        "include_phone",
        "include_location",
        "include_facebook",
        "include_linkedin",
        "include_x",
        "is_active",
    ):
        if flag in data:
            setattr(m, flag, _parse_bool(data.get(flag)))

    return None


def _apply_photo(m: TeamMember, request):
    f = request.FILES.get("photo")
    if f is not None:
        if f.size > MAX_PHOTO_SIZE:
            return f"Photo '{f.name}' must be 5 MB or smaller."
        ctype = getattr(f, "content_type", "") or ""
        if not ctype.startswith("image/"):
            return f"Photo '{f.name}' must be an image file."
        m.photo = f
    elif _parse_bool(request.data.get("remove_photo")):
        m.photo = None
    return None


# ============================================================
# Dashboard endpoints
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def team_list_create_view(request):
    if request.method == "GET":
        qs = TeamMember.objects.all()
        return Response([_serialize(m) for m in qs])

    m = TeamMember()
    err = _apply_fields(m, request.data, partial=False)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    err = _apply_photo(m, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    m.save()
    return Response(_serialize(m), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def team_detail_view(request, pk):
    try:
        m = TeamMember.objects.get(pk=pk)
    except TeamMember.DoesNotExist:
        return Response(
            {"detail": "Team member not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(m))

    if request.method == "DELETE":
        m.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    err = _apply_fields(m, request.data, partial=partial)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    err = _apply_photo(m, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    m.save()
    return Response(_serialize(m))


# ============================================================
# Public endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def team_public_list_view(request):
    qs = TeamMember.objects.filter(is_active=True).order_by(
        "display_order", "full_name"
    )
    return Response([_serialize(m) for m in qs])