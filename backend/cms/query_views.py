# cms/query_views.py
import hashlib
import logging
from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .email_utils import send_html_email
from .models import AnonymousQuery

logger = logging.getLogger(__name__)

RATE_LIMIT_PER_HOUR = 5
HONEYPOT_FIELD = "website"


def _hash_ip(request) -> str:
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    ip = (
        forwarded.split(",")[0].strip()
        if forwarded
        else request.META.get("REMOTE_ADDR", "")
    )
    if not ip:
        return ""
    secret = getattr(settings, "SECRET_KEY", "") or "iki-secret"
    return hashlib.sha256(f"{secret}:{ip}".encode()).hexdigest()


def _serialize(q: AnonymousQuery, *, include_meta: bool = False) -> dict:
    data = {
        "id": q.id,
        "category": q.category,
        "category_display": q.get_category_display(),
        "subject": q.subject,
        "message": q.message,
        "contact_email": q.contact_email,
        "reply": q.reply,
        "status": q.status,
        "status_display": q.get_status_display(),
        "created_at": q.created_at.isoformat(),
        "updated_at": q.updated_at.isoformat(),
    }
    if include_meta:
        data["ip_hash"] = q.ip_hash
        data["reviewed_at"] = (
            q.reviewed_at.isoformat() if q.reviewed_at else None
        )
        data["replied_at"] = (
            q.replied_at.isoformat() if q.replied_at else None
        )
    return data


# ============================================================
# Public submission
# ============================================================

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def query_public_submit_view(request):
    # Honeypot — silently accept
    if (request.data.get(HONEYPOT_FIELD) or "").strip():
        return Response(
            {"detail": "Submitted."}, status=status.HTTP_201_CREATED
        )

    message = (request.data.get("message") or "").strip()
    if len(message) < 10:
        return Response(
            {"detail": "Message must be at least 10 characters."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if len(message) > 5000:
        return Response(
            {"detail": "Message is too long (max 5000 characters)."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category = (request.data.get("category") or "general").strip()
    if category not in dict(AnonymousQuery.Category.choices):
        category = AnonymousQuery.Category.GENERAL

    subject = (request.data.get("subject") or "").strip()[:200]
    raw_email = (request.data.get("contact_email") or "").strip()
    contact_email = raw_email or None

    ip_hash = _hash_ip(request)
    if ip_hash:
        since = timezone.now() - timedelta(hours=1)
        recent = AnonymousQuery.objects.filter(
            ip_hash=ip_hash, created_at__gte=since
        ).count()
        if recent >= RATE_LIMIT_PER_HOUR:
            return Response(
                {
                    "detail": (
                        "Too many submissions from your network. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

    q = AnonymousQuery.objects.create(
        category=category,
        subject=subject,
        message=message,
        contact_email=contact_email,
        ip_hash=ip_hash,
    )
    return Response(_serialize(q), status=status.HTTP_201_CREATED)


# ============================================================
# Dashboard
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def query_list_view(request):
    qs = AnonymousQuery.objects.all()
    status_filter = request.query_params.get("status")
    if status_filter and status_filter in dict(AnonymousQuery.Status.choices):
        qs = qs.filter(status=status_filter)
    return Response([_serialize(q, include_meta=True) for q in qs])


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def query_detail_view(request, pk):
    try:
        q = AnonymousQuery.objects.get(pk=pk)
    except AnonymousQuery.DoesNotExist:
        return Response(
            {"detail": "Query not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(q, include_meta=True))

    if request.method == "DELETE":
        q.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # PATCH — accepts `status` and/or `reply`.
    #
    # Behaviour:
    #   - If `reply` is provided AND `contact_email` exists → send HTML
    #     email. If sending fails → 502, nothing persisted, admin can retry.
    #   - If `reply` is provided but no `contact_email` → save the reply
    #     locally (no email — user chose to stay anonymous).
    #   - If only `status` is provided → just update status.
    new_status = request.data.get("status")
    reply_text = (request.data.get("reply") or "").strip()

    # Send first (matches contact_reply_view pattern)
    email_sent = False
    if reply_text and q.contact_email:
        try:
            send_html_email(
                subject="Update on your anonymous submission",
                template_name="query_reply.html",
                to_email=q.contact_email,
                reply_to=[settings.SERVER_EMAIL],
                context={
                    "message": q.message,
                    "reply": reply_text,
                },
            )
            email_sent = True
        except Exception as exc:
            logger.exception("Failed to send query reply id=%s", q.pk)
            return Response(
                {"detail": f"Could not send email: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

    # Persist what we can.
    update_fields = ["updated_at"]

    if reply_text:
        q.reply = reply_text
        q.replied_at = timezone.now()
        update_fields += ["reply", "replied_at"]

    if new_status in dict(AnonymousQuery.Status.choices):
        q.status = new_status
        update_fields.append("status")

    if request.user.is_authenticated:
        q.reviewed_by = request.user
        update_fields.append("reviewed_by")
        if not q.reviewed_at:
            q.reviewed_at = timezone.now()
            update_fields.append("reviewed_at")

    q.save(update_fields=list(dict.fromkeys(update_fields)))

    payload = _serialize(q, include_meta=True)
    payload["email_sent"] = email_sent
    return Response(payload)