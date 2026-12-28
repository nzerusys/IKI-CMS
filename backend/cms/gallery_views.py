import logging
import os

from django.db import transaction
from django.utils.dateparse import parse_date
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    parser_classes,
    permission_classes,
)
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Gallery, GalleryImage

logger = logging.getLogger(__name__)

MAX_COVER_SIZE = 5 * 1024 * 1024       # 5 MB
MAX_PHOTO_SIZE = 10 * 1024 * 1024      # 10 MB per photo
MAX_PHOTOS_PER_UPLOAD = 100            # one request = one file on the client,
                                       # this stays as defence-in-depth
MAX_PHOTOS_PER_GALLERY = 100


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


def _validate_photo(f):
    if f.size > MAX_PHOTO_SIZE:
        return f"Photo '{f.name}' must be 10 MB or smaller."
    if not (getattr(f, "content_type", "") or "").startswith("image/"):
        return f"Photo '{f.name}' must be an image file."
    return None


def _serialize_image(i: GalleryImage):
    return {
        "id": i.id,
        "gallery": i.gallery_id,
        "image": i.image.url if i.image else None,
        "image_name": os.path.basename(i.image.name) if i.image else None,
        "caption": i.caption,
        "alt_text": i.alt_text,
        "display_order": i.display_order,
        "created_at": i.created_at.isoformat(),
    }


def _serialize(g: Gallery, *, include_images: bool):
    data = {
        "id": g.id,
        "title": g.title,
        "description": g.description,
        "cover_image": g.cover_image.url if g.cover_image else None,
        "cover_image_name": (
            os.path.basename(g.cover_image.name) if g.cover_image else None
        ),
        "category": g.category,
        "category_display": g.get_category_display(),
        "event_date": g.event_date.isoformat() if g.event_date else None,
        "location": g.location,
        "photographer": g.photographer,
        "tags": g.tags,
        "featured": g.featured,
        "is_active": g.is_active,
        "display_order": g.display_order,
        "image_count": g.images.count(),
        "created_at": g.created_at.isoformat(),
        "updated_at": g.updated_at.isoformat(),
    }
    if include_images:
        data["images"] = [_serialize_image(i) for i in g.images.all()]
    return data


def _apply_fields(g: Gallery, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        g.title = title

    if "description" in data:
        g.description = data.get("description") or ""

    if "category" in data:
        c = (data.get("category") or "").strip()
        valid = [c0[0] for c0 in Gallery.Category.choices]
        if c in valid:
            g.category = c
        elif c:
            return f"Invalid category '{c}'."

    if "event_date" in data:
        raw = data.get("event_date")
        g.event_date = parse_date(str(raw)) if raw else None

    if "location" in data:
        g.location = (data.get("location") or "").strip()

    if "photographer" in data:
        g.photographer = (data.get("photographer") or "").strip()

    if "tags" in data:
        g.tags = (data.get("tags") or "").strip()

    if "featured" in data:
        g.featured = _parse_bool(data.get("featured"))
    if "is_active" in data:
        g.is_active = _parse_bool(data.get("is_active"))
    if "display_order" in data:
        g.display_order = _parse_int(data.get("display_order")) or 0

    return None


def _apply_cover(g: Gallery, request):
    cover = request.FILES.get("cover_image")
    if cover is not None:
        err = _validate_cover(cover)
        if err:
            return err
        g.cover_image = cover
    elif _parse_bool(request.data.get("remove_cover")):
        g.cover_image = None
    return None


# ============================================================
# Dashboard — galleries
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def gallery_list_create_view(request):
    if request.method == "GET":
        qs = Gallery.objects.prefetch_related("images").all()
        # List endpoint omits the images array (count only) to keep payloads small.
        return Response([_serialize(g, include_images=False) for g in qs])

    g = Gallery()
    err = _apply_fields(g, request.data, partial=False)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)
    err = _apply_cover(g, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    g.save()
    return Response(
        _serialize(g, include_images=True), status=status.HTTP_201_CREATED
    )


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def gallery_detail_view(request, pk):
    try:
        g = Gallery.objects.prefetch_related("images").get(pk=pk)
    except Gallery.DoesNotExist:
        return Response(
            {"detail": "Gallery not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(g, include_images=True))

    if request.method == "DELETE":
        g.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    err = _apply_fields(g, request.data, partial=partial)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)
    err = _apply_cover(g, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    g.save()
    return Response(_serialize(g, include_images=True))


# ============================================================
# Dashboard — gallery photos (upload / delete / reorder)
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def gallery_images_upload_view(request, pk):
    """
    POST /api/galleries/<pk>/images/

    Accepts one or more files in the `images` field (multipart). Each file
    is validated and appended to the gallery with a display_order that
    continues from the current max.
    """
    try:
        g = Gallery.objects.get(pk=pk)
    except Gallery.DoesNotExist:
        return Response(
            {"detail": "Gallery not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    files = request.FILES.getlist("images")
    if not files:
        return Response(
            {"detail": "No images provided."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if len(files) > MAX_PHOTOS_PER_UPLOAD:
        return Response(
            {"detail": f"Max {MAX_PHOTOS_PER_UPLOAD} photos per upload."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    existing_count = g.images.count()
    if existing_count + len(files) > MAX_PHOTOS_PER_GALLERY:
        return Response(
            {
                "detail": (
                    f"Gallery cannot exceed {MAX_PHOTOS_PER_GALLERY} photos."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    errors = []
    for f in files:
        err = _validate_photo(f)
        if err:
            errors.append(err)
    if errors:
        return Response(
            {"detail": errors[0]}, status=status.HTTP_400_BAD_REQUEST
        )

    # Start numbering after the current max so new uploads land at the end.
    current_max = (
        g.images.order_by("-display_order")
        .values_list("display_order", flat=True)
        .first()
        or 0
    )

    created: list[GalleryImage] = []
    with transaction.atomic():
        for idx, f in enumerate(files, start=1):
            img = GalleryImage.objects.create(
                gallery=g,
                image=f,
                display_order=current_max + idx,
            )
            created.append(img)

    return Response(
        [_serialize_image(i) for i in created],
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def gallery_image_detail_view(request, pk):
    """
    PATCH  /api/gallery-images/<pk>/   — update caption + alt_text
                                         (accepts JSON or multipart)
    DELETE /api/gallery-images/<pk>/   — remove photo from gallery
    """
    try:
        img = GalleryImage.objects.get(pk=pk)
    except GalleryImage.DoesNotExist:
        return Response(
            {"detail": "Photo not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "DELETE":
        img.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    if "caption" in request.data:
        img.caption = request.data.get("caption") or ""
    if "alt_text" in request.data:
        img.alt_text = request.data.get("alt_text") or ""
    img.save(update_fields=["caption", "alt_text"])
    return Response(_serialize_image(img))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def gallery_images_reorder_view(request, pk):
    """
    POST /api/galleries/<pk>/images/reorder/
    Body: {"order": [id_1, id_2, ...]}

    Rewrites display_order for every image of the gallery in one
    transaction. The `order` array must contain exactly the current image
    IDs of the gallery — any mismatch returns 400.
    """
    try:
        g = Gallery.objects.get(pk=pk)
    except Gallery.DoesNotExist:
        return Response(
            {"detail": "Gallery not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    order = request.data.get("order")
    if not isinstance(order, list) or not order:
        return Response(
            {"detail": "order must be a non-empty list of image IDs."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        order_ids = [int(i) for i in order]
    except (ValueError, TypeError):
        return Response(
            {"detail": "order must contain only numeric IDs."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    images = {img.id: img for img in g.images.all()}
    if set(order_ids) != set(images.keys()):
        return Response(
            {
                "detail": (
                    "order must list every image ID of this gallery exactly once."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        for idx, img_id in enumerate(order_ids):
            images[img_id].display_order = idx
        GalleryImage.objects.bulk_update(
            [images[i] for i in order_ids], ["display_order"]
        )

    return Response({"status": "ok", "order": order_ids})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def gallery_reorder_view(request):
    """
    POST /api/galleries/reorder/
    Body: {"order": [id_1, id_2, ...]}

    Rewrites display_order for the galleries themselves.
    """
    order = request.data.get("order")
    if not isinstance(order, list) or not order:
        return Response(
            {"detail": "order must be a non-empty list of gallery IDs."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    try:
        order_ids = [int(i) for i in order]
    except (ValueError, TypeError):
        return Response(
            {"detail": "order must contain only numeric IDs."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    galleries = {g.id: g for g in Gallery.objects.filter(pk__in=order_ids)}
    if len(galleries) != len(order_ids):
        return Response(
            {"detail": "One or more gallery IDs do not exist."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        for idx, gid in enumerate(order_ids):
            galleries[gid].display_order = idx
        Gallery.objects.bulk_update(list(galleries.values()), ["display_order"])

    return Response({"status": "ok", "order": order_ids})


# ============================================================
# Public endpoints
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def gallery_public_list_view(request):
    qs = (
        Gallery.objects.filter(is_active=True)
        .prefetch_related("images")
        .all()
    )
    return Response([_serialize(g, include_images=False) for g in qs])


@api_view(["GET"])
@permission_classes([AllowAny])
def gallery_public_detail_view(request, pk):
    try:
        g = Gallery.objects.prefetch_related("images").get(
            pk=pk, is_active=True
        )
    except Gallery.DoesNotExist:
        return Response(
            {"detail": "Gallery not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    return Response(_serialize(g, include_images=True))