import logging
import os

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.http import FileResponse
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

from .email_utils import send_html_email
from .models import Newsletter, NewsletterSubscriber

logger = logging.getLogger(__name__)

MAX_FILE_SIZE = 20 * 1024 * 1024
MAX_COVER_SIZE = 5 * 1024 * 1024
ALLOWED_EXTENSIONS = {"pdf", "doc", "docx"}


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


def _serialize(n: Newsletter):
    return {
        "id": n.id,
        "title": n.title,
        "issue_number": n.issue_number,
        "summary": n.summary,
        "content": n.content,
        "file_url": n.file.url if n.file else None,
        "file_name": os.path.basename(n.file.name) if n.file else None,
        "download_url": (
            f"/api/newsletters/{n.id}/download/" if n.file else None
        ),
        "external_url": n.external_url,
        "cover_image": n.cover_image.url if n.cover_image else None,
        "published_at": (
            n.published_at.isoformat() if n.published_at else None
        ),
        "is_published": n.is_published,
        "featured": n.featured,
        "display_order": n.display_order,
        "tags": n.tags,
        "created_at": n.created_at.isoformat(),
        "updated_at": n.updated_at.isoformat(),
    }


def _apply_fields(n: Newsletter, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        n.title = title

    if "issue_number" in data:
        n.issue_number = (data.get("issue_number") or "").strip()

    if "summary" in data:
        n.summary = data.get("summary") or ""

    if "content" in data:
        n.content = data.get("content") or ""

    if "external_url" in data:
        n.external_url = (data.get("external_url") or "").strip()

    if "tags" in data:
        n.tags = (data.get("tags") or "").strip()

    if "published_at" in data:
        raw = data.get("published_at")
        n.published_at = parse_date(str(raw)) if raw else None

    if "is_published" in data:
        was = n.is_published
        n.is_published = _parse_bool(data.get("is_published"))
        if n.is_published and not was and not n.published_at:
            n.published_at = timezone.now().date()

    if "featured" in data:
        n.featured = _parse_bool(data.get("featured"))

    if "display_order" in data:
        n.display_order = _parse_int(data.get("display_order")) or 0

    return None


def _apply_file(n: Newsletter, request):
    f = request.FILES.get("file")
    if f is not None:
        err = _validate_file(f)
        if err:
            return err
        n.file = f
    elif _parse_bool(request.data.get("remove_file")):
        n.file = None
    return None


def _apply_cover(n: Newsletter, request):
    c = request.FILES.get("cover_image")
    if c is not None:
        err = _validate_cover(c)
        if err:
            return err
        n.cover_image = c
    elif _parse_bool(request.data.get("remove_cover")):
        n.cover_image = None
    return None


# ============================================================
# Dashboard endpoints — newsletter CRUD
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def newsletter_list_create_view(request):
    if request.method == "GET":
        qs = Newsletter.objects.all()
        return Response([_serialize(n) for n in qs])

    n = Newsletter()
    err = _apply_fields(n, request.data, partial=False)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    err = _apply_file(n, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    err = _apply_cover(n, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    n.save()
    return Response(_serialize(n), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def newsletter_detail_view(request, pk):
    try:
        n = Newsletter.objects.get(pk=pk)
    except Newsletter.DoesNotExist:
        return Response(
            {"detail": "Newsletter not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(n))

    if request.method == "DELETE":
        n.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    err = _apply_fields(n, request.data, partial=partial)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    err = _apply_file(n, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    err = _apply_cover(n, request)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    n.save()
    return Response(_serialize(n))


# ============================================================
# Download endpoint
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def newsletter_download_view(request, pk):
    try:
        n = Newsletter.objects.get(pk=pk, is_published=True)
    except Newsletter.DoesNotExist:
        return Response(
            {"detail": "Newsletter not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not n.file:
        return Response(
            {"detail": "No file available for this newsletter."},
            status=status.HTTP_404_NOT_FOUND,
        )

    try:
        filename = os.path.basename(n.file.name)
        fh = n.file.open("rb")
        return FileResponse(
            fh,
            as_attachment=True,
            filename=filename,
            content_type="application/octet-stream",
        )
    except Exception as exc:
        logger.exception("Newsletter download failed id=%s", n.pk)
        return Response(
            {"detail": f"Could not download file: {exc}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# Public endpoints
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def newsletter_public_list_view(request):
    qs = Newsletter.objects.filter(is_published=True)
    return Response([_serialize(n) for n in qs])


@api_view(["POST"])
@permission_classes([AllowAny])
def newsletter_subscribe_view(request):
    """
    Public endpoint used by the website footer.

    POST { "email": "someone@example.com" }

    Returns:
      201 → new subscriber created (welcome email sent)
      200 → existing subscriber reactivated (welcome email sent)
      200 → already subscribed, no change
      400 → invalid / missing email
    """
    email = str(request.data.get("email") or "").strip().lower()

    if not email:
        return Response(
            {"detail": "Please enter your email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"detail": "Please enter a valid email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    subscriber, created = NewsletterSubscriber.objects.get_or_create(
        email=email,
        defaults={"is_active": True},
    )

    reactivated = False
    if not created and not subscriber.is_active:
        subscriber.is_active = True
        subscriber.save(update_fields=["is_active", "updated_at"])
        reactivated = True

    if created or reactivated:
        try:
            send_html_email(
                subject="Welcome to the Invest in Knowledge newsletter",
                template_name="newsletter_welcome.html",
                to_email=subscriber.email,
                context={
                    "unsubscribe_token": str(subscriber.unsubscribe_token),
                },
            )
        except Exception:
            logger.exception(
                "Failed to send welcome email to subscriber id=%s",
                subscriber.pk,
            )

    return Response(
        {
            "detail": (
                "Thank you for subscribing! You'll hear from us soon."
                if created
                else "You're already subscribed — thank you!"
            ),
            "email": subscriber.email,
        },
        status=(
            status.HTTP_201_CREATED if created else status.HTTP_200_OK
        ),
    )


# ============================================================
# Public — newsletter unsubscribe
# ============================================================
#
# Two-step flow (confirm screen → POST confirm) so an email scanner
# that auto-fetches links in the message can't accidentally unsubscribe
# the recipient.
#
#   GET  /api/public/newsletter-unsubscribe/?token=<uuid>
#        → lookup only, returns { email, is_active }
#
#   POST /api/public/newsletter-unsubscribe/
#        body { token, action: "unsubscribe" | "resubscribe" }
#        → performs the action
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def newsletter_unsubscribe_view(request):
    if request.method == "GET":
        token = (request.query_params.get("token") or "").strip()
    else:
        token = (request.data.get("token") or "").strip()

    if not token:
        return Response(
            {"detail": "Missing unsubscribe token."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        sub = NewsletterSubscriber.objects.get(unsubscribe_token=token)
    except (NewsletterSubscriber.DoesNotExist, ValueError, TypeError):
        return Response(
            {"detail": "This unsubscribe link is invalid or has expired."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response({
            "email": sub.email,
            "is_active": sub.is_active,
        })

    action = (request.data.get("action") or "unsubscribe").strip().lower()
    if action not in ("unsubscribe", "resubscribe"):
        return Response(
            {"detail": "Invalid action."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    target_active = action == "resubscribe"
    if sub.is_active != target_active:
        sub.is_active = target_active
        sub.save(update_fields=["is_active", "updated_at"])

    return Response({
        "detail": (
            "You have been unsubscribed."
            if action == "unsubscribe"
            else "You are resubscribed."
        ),
        "email": sub.email,
        "is_active": sub.is_active,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def newsletter_unsubscribe_request_view(request):
    """
    Public 'send me an unsubscribe link' endpoint.

    POST { email } → sends a fresh unsubscribe email if the subscriber
    exists AND is active. Always returns 200 with the same message so
    an attacker can't enumerate subscribers.
    """
    email = str(request.data.get("email") or "").strip().lower()

    if not email:
        return Response(
            {"detail": "Please enter your email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"detail": "Please enter a valid email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    generic_response = Response(
        {
            "detail": (
                "If that email is subscribed, we've sent an unsubscribe "
                "link. Check your inbox."
            )
        },
        status=status.HTTP_200_OK,
    )

    try:
        sub = NewsletterSubscriber.objects.get(email=email, is_active=True)
    except NewsletterSubscriber.DoesNotExist:
        return generic_response

    try:
        send_html_email(
            subject="Unsubscribe from Invest in Knowledge newsletter",
            template_name="newsletter_unsubscribe_link.html",
            to_email=sub.email,
            context={
                "unsubscribe_token": str(sub.unsubscribe_token),
            },
        )
    except Exception:
        logger.exception(
            "Failed to send unsubscribe link to subscriber id=%s",
            sub.pk,
        )

    return generic_response


# ============================================================
# Dashboard — subscriber list (admin)
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def newsletter_subscriber_list_view(request):
    """
    Dashboard — list newsletter subscribers.

    Supports ?status=active|inactive
    """
    qs = NewsletterSubscriber.objects.all()
    status_filter = request.query_params.get("status")
    if status_filter == "active":
        qs = qs.filter(is_active=True)
    elif status_filter == "inactive":
        qs = qs.filter(is_active=False)

    return Response([
        {
            "id": s.id,
            "email": s.email,
            "is_active": s.is_active,
            "subscribed_at": s.subscribed_at.isoformat(),
            "updated_at": s.updated_at.isoformat(),
        }
        for s in qs
    ])