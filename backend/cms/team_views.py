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

# Public profile base URLs. The admin types only the handle.
SOCIAL_BASES = {
    "facebook": "https://facebook.com/",
    "linkedin": "https://linkedin.com/in/",
    "x": "https://x.com/",
}


def build_social_url(platform: str, value: str) -> str:
    if not value:
        return ""
    value = value.strip()
    if value.startswith("http://") or value.startswith("https://"):
        return value
    handle = value.lstrip("@/").strip()
    if not handle:
        return ""
    return SOCIAL_BASES[platform] + handle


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
        except json.JSONDecodeError:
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


def _validate_photo(photo):
    if photo.size > MAX_PHOTO_SIZE:
        return "Photo must be 5 MB or smaller."
    content_type = getattr(photo, "content_type", "") or ""
    if not content_type.startswith("image/"):
        return "Photo must be an image file."
    return None


def _serialize(member: TeamMember, request):
    """
    Serialize a TeamMember.

    NOTE: `photo` is returned as a RELATIVE path (e.g. "/media/team/x.jpg").
    The frontend resolves it against its configured API base URL, which
    avoids the wrong-host problem behind Codespaces / nginx proxies where
    request.build_absolute_uri() sees the wrong host.
    """
    photo_url = member.photo.url if member.photo else None
    return {
        "id": member.id,
        "full_name": member.full_name,
        "position_title": member.position_title,
        "photo": photo_url,
        "education_items": member.education_items or [],
        "relevant_experience": member.relevant_experience,
        "facebook_username": member.facebook_username,
        "linkedin_username": member.linkedin_username,
        "x_username": member.x_username,
        "facebook_url": build_social_url("facebook", member.facebook_username),
        "linkedin_url": build_social_url("linkedin", member.linkedin_username),
        "x_url": build_social_url("x", member.x_username),
        "publications_items": member.publications_items or [],
        "include_education": member.include_education,
        "include_experience": member.include_experience,
        "include_facebook": member.include_facebook,
        "include_linkedin": member.include_linkedin,
        "include_x": member.include_x,
        "include_publications": member.include_publications,
        "display_order": member.display_order,
        "is_active": member.is_active,
        "created_at": member.created_at.isoformat(),
        "updated_at": member.updated_at.isoformat(),
    }


def _apply_fields(member: TeamMember, data, *, partial: bool):
    if "full_name" in data or not partial:
        full_name = (data.get("full_name") or "").strip()
        if not full_name:
            return "Full name is required."
        member.full_name = full_name

    if "position_title" in data:
        member.position_title = (data.get("position_title") or "").strip()

    if "relevant_experience" in data:
        member.relevant_experience = data.get("relevant_experience") or ""

    # Flags
    if "include_education" in data:
        member.include_education = _parse_bool(data.get("include_education"))
    if "include_experience" in data:
        member.include_experience = _parse_bool(data.get("include_experience"))
    if "include_facebook" in data:
        member.include_facebook = _parse_bool(data.get("include_facebook"))
    if "include_linkedin" in data:
        member.include_linkedin = _parse_bool(data.get("include_linkedin"))
    if "include_x" in data:
        member.include_x = _parse_bool(data.get("include_x"))
    if "include_publications" in data:
        member.include_publications = _parse_bool(data.get("include_publications"))

    # Structured list fields
    if "education_items" in data:
        member.education_items = _parse_list(data.get("education_items"))
    if "publications_items" in data:
        member.publications_items = _parse_list(data.get("publications_items"))

    # Social handles (username only)
    if "facebook_username" in data:
        member.facebook_username = (data.get("facebook_username") or "").strip().lstrip("@")
    if "linkedin_username" in data:
        member.linkedin_username = (data.get("linkedin_username") or "").strip().lstrip("@")
    if "x_username" in data:
        member.x_username = (data.get("x_username") or "").strip().lstrip("@")

    if "display_order" in data:
        try:
            member.display_order = int(data.get("display_order") or 0)
        except (ValueError, TypeError):
            member.display_order = 0

    if "is_active" in data:
        member.is_active = _parse_bool(data.get("is_active"))

    return None


def _apply_photo(member: TeamMember, request):
    photo = request.FILES.get("photo")
    if photo is not None:
        err = _validate_photo(photo)
        if err:
            return err
        member.photo = photo
    elif _parse_bool(request.data.get("remove_photo")):
        member.photo = None
    return None


# ------------------------------------------------------------------
# Dashboard endpoints
# ------------------------------------------------------------------

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def team_list_create_view(request):
    if request.method == "GET":
        qs = TeamMember.objects.all()
        return Response([_serialize(m, request) for m in qs])

    member = TeamMember()
    error = _apply_fields(member, request.data, partial=False)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    photo_error = _apply_photo(member, request)
    if photo_error:
        return Response({"detail": photo_error}, status=status.HTTP_400_BAD_REQUEST)

    member.save()
    return Response(_serialize(member, request), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def team_detail_view(request, pk):
    try:
        member = TeamMember.objects.get(pk=pk)
    except TeamMember.DoesNotExist:
        return Response(
            {"detail": "Team member not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(member, request))

    if request.method == "DELETE":
        member.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    error = _apply_fields(member, request.data, partial=partial)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    photo_error = _apply_photo(member, request)
    if photo_error:
        return Response({"detail": photo_error}, status=status.HTTP_400_BAD_REQUEST)

    member.save()
    return Response(_serialize(member, request))


# ------------------------------------------------------------------
# Public endpoint
# ------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([AllowAny])
def team_public_list_view(request):
    qs = TeamMember.objects.filter(is_active=True)
    return Response([_serialize(m, request) for m in qs])