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

from .models import CharityActivity, CharityImage

logger = logging.getLogger(__name__)

MAX_IMAGE_SIZE = 5 * 1024 * 1024      # 5 MB per image
MAX_IMAGES_PER_ACTIVITY = 5


def _parse_bool(value):
    if isinstance(value, bool):
        return value
    if value is None:
        return False
    return str(value).strip().lower() in ("1", "true", "on", "yes")


def _parse_date(value):
    if not value:
        return None
    try:
        return parse_date(str(value))
    except (ValueError, TypeError):
        return None


def _validate_image(img):
    if img.size > MAX_IMAGE_SIZE:
        return f"Image '{img.name}' must be 5 MB or smaller."
    content_type = getattr(img, "content_type", "") or ""
    if not content_type.startswith("image/"):
        return f"File '{img.name}' is not an image."
    return None


def _serialize(activity: CharityActivity, request):
    return {
        "id": activity.id,
        "title": activity.title,
        "description": activity.description,
        "category": activity.category,
        "category_display": activity.get_category_display(),
        "location": activity.location,
        "activity_date": (
            activity.activity_date.isoformat() if activity.activity_date else None
        ),
        "beneficiaries": activity.beneficiaries,
        "status": activity.status,
        "status_display": activity.get_status_display(),
        "include_location": activity.include_location,
        "include_date": activity.include_date,
        "include_beneficiaries": activity.include_beneficiaries,
        "featured": activity.featured,
        "is_active": activity.is_active,
        "images": [
            {
                "id": img.id,
                "url": img.image.url if img.image else None,
                "caption": img.caption,
                "display_order": img.display_order,
            }
            for img in activity.images.all()
        ],
        "created_at": activity.created_at.isoformat(),
        "updated_at": activity.updated_at.isoformat(),
    }


def _apply_fields(activity: CharityActivity, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        activity.title = title

    if "description" in data:
        activity.description = data.get("description") or ""

    if "category" in data:
        cat = (data.get("category") or "").strip()
        valid = [c[0] for c in CharityActivity.Category.choices]
        if cat in valid:
            activity.category = cat

    if "status" in data:
        st = (data.get("status") or "").strip()
        valid = [s[0] for s in CharityActivity.Status.choices]
        if st in valid:
            activity.status = st

    if "location" in data:
        activity.location = (data.get("location") or "").strip()

    if "activity_date" in data:
        activity.activity_date = _parse_date(data.get("activity_date"))

    if "beneficiaries" in data:
        activity.beneficiaries = (data.get("beneficiaries") or "").strip()

    if "include_location" in data:
        activity.include_location = _parse_bool(data.get("include_location"))
    if "include_date" in data:
        activity.include_date = _parse_bool(data.get("include_date"))
    if "include_beneficiaries" in data:
        activity.include_beneficiaries = _parse_bool(
            data.get("include_beneficiaries")
        )

    if "featured" in data:
        activity.featured = _parse_bool(data.get("featured"))
    if "is_active" in data:
        activity.is_active = _parse_bool(data.get("is_active"))

    return None


def _handle_new_images(activity: CharityActivity, request):
    """Attach newly uploaded images. Returns an error string or None."""
    files = request.FILES.getlist("images")
    if not files:
        return None

    existing = activity.images.count()
    if existing + len(files) > MAX_IMAGES_PER_ACTIVITY:
        return (
            f"You can attach at most {MAX_IMAGES_PER_ACTIVITY} images "
            f"per activity (already have {existing}, tried to add {len(files)})."
        )

    for idx, img in enumerate(files):
        err = _validate_image(img)
        if err:
            return err

    for idx, img in enumerate(files):
        CharityImage.objects.create(
            activity=activity,
            image=img,
            display_order=existing + idx,
        )
    return None


def _handle_removed_images(activity: CharityActivity, request):
    raw = request.data.get("remove_image_ids")
    if not raw:
        return
    try:
        ids = json.loads(raw) if isinstance(raw, str) else raw
        if not isinstance(ids, list):
            return
        int_ids = [int(x) for x in ids if str(x).isdigit()]
    except (ValueError, TypeError, json.JSONDecodeError):
        return
    if int_ids:
        CharityImage.objects.filter(activity=activity, id__in=int_ids).delete()
        # Re-index remaining display_order
        for i, img in enumerate(activity.images.all()):
            if img.display_order != i:
                img.display_order = i
                img.save(update_fields=["display_order"])


# ------------------------------------------------------------------
# Dashboard endpoints
# ------------------------------------------------------------------

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def charity_list_create_view(request):
    if request.method == "GET":
        qs = CharityActivity.objects.all().prefetch_related("images")
        return Response([_serialize(a, request) for a in qs])

    # POST — create
    activity = CharityActivity()
    error = _apply_fields(activity, request.data, partial=False)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    activity.save()

    img_error = _handle_new_images(activity, request)
    if img_error:
        activity.delete()
        return Response(
            {"detail": img_error}, status=status.HTTP_400_BAD_REQUEST
        )

    activity.refresh_from_db()
    return Response(_serialize(activity, request), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def charity_detail_view(request, pk):
    try:
        activity = CharityActivity.objects.get(pk=pk)
    except CharityActivity.DoesNotExist:
        return Response(
            {"detail": "Charity activity not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(activity, request))

    if request.method == "DELETE":
        activity.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # PATCH / PUT
    partial = request.method == "PATCH"
    error = _apply_fields(activity, request.data, partial=partial)
    if error:
        return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

    activity.save()

    _handle_removed_images(activity, request)

    img_error = _handle_new_images(activity, request)
    if img_error:
        return Response(
            {"detail": img_error}, status=status.HTTP_400_BAD_REQUEST
        )

    activity.refresh_from_db()
    return Response(_serialize(activity, request))


# ------------------------------------------------------------------
# Public endpoint
# ------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([AllowAny])
def charity_public_list_view(request):
    qs = CharityActivity.objects.filter(is_active=True).prefetch_related(
        "images"
    )
    return Response([_serialize(a, request) for a in qs])