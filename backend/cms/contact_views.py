import logging

from django.conf import settings
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .email_utils import send_html_email
from .models import ContactMessage

logger = logging.getLogger(__name__)


def _serialize(msg: ContactMessage):
    return {
        "id": msg.id,
        "name": msg.name,
        "email": msg.email,
        "subject": msg.subject,
        "message": msg.message,
        "status": msg.status,
        "reply": msg.reply,
        "replied_at": msg.replied_at.isoformat() if msg.replied_at else None,
        "replied_by": msg.replied_by.email if msg.replied_by else None,
        "created_at": msg.created_at.isoformat(),
        "updated_at": msg.updated_at.isoformat(),
    }


# ============================================================
# Public — visitor submits the contact form
# ============================================================

@api_view(["POST"])
@permission_classes([AllowAny])
def contact_submit_view(request):
    name = (request.data.get("name") or "").strip()
    email = (request.data.get("email") or "").strip().lower()
    subject = (request.data.get("subject") or "").strip()
    message = (request.data.get("message") or "").strip()

    errors = {}
    if not name:
        errors["name"] = "Name is required."
    if not email:
        errors["email"] = "Email is required."
    if not subject:
        errors["subject"] = "Subject is required."
    if not message:
        errors["message"] = "Message is required."
    if len(message) > 5000:
        errors["message"] = "Message is too long (max 5000 characters)."

    if errors:
        return Response(
            {"detail": "Please fix the errors.", "errors": errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    msg = ContactMessage.objects.create(
        name=name,
        email=email,
        subject=subject,
        message=message,
    )

    # Notify staff — best effort. A failure here must NEVER block the
    # visitor's submission; we just log it.
    try:
        send_html_email(
            subject=f"New contact message: {msg.subject}",
            template_name="contact_notification.html",
            to_email=settings.SERVER_EMAIL,
            reply_to=[msg.email],
            context={
                "name": msg.name,
                "email": msg.email,
                "subject_line": msg.subject,
                "message": msg.message,
            },
        )
    except Exception:
        logger.exception(
            "Failed to send staff notification for contact id=%s", msg.pk
        )

    return Response(
        {
            "detail": "Message received. We'll get back to you soon.",
            "id": msg.id,
        },
        status=status.HTTP_201_CREATED,
    )


# ============================================================
# Dashboard — list, view, update status
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def contact_list_view(request):
    qs = ContactMessage.objects.all()
    status_filter = request.query_params.get("status")
    if status_filter in ("new", "read", "replied", "archived"):
        qs = qs.filter(status=status_filter)

    search = (request.query_params.get("q") or "").strip()
    if search:
        from django.db.models import Q
        qs = qs.filter(
            Q(subject__icontains=search)
            | Q(email__icontains=search)
            | Q(name__icontains=search)
        )

    from rest_framework.pagination import PageNumberPagination

    paginator = PageNumberPagination()
    page = paginator.paginate_queryset(qs, request)
    return paginator.get_paginated_response([_serialize(m) for m in page])


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def contact_detail_view(request, pk):
    try:
        msg = ContactMessage.objects.get(pk=pk)
    except ContactMessage.DoesNotExist:
        return Response(
            {"detail": "Message not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        if msg.status == ContactMessage.Status.NEW:
            msg.status = ContactMessage.Status.READ
            msg.save(update_fields=["status", "updated_at"])
        return Response(_serialize(msg))

    # PATCH — status only
    new_status = request.data.get("status")
    if new_status in ("new", "read", "replied", "archived"):
        msg.status = new_status
        msg.save(update_fields=["status", "updated_at"])
    return Response(_serialize(msg))


# ============================================================
# Dashboard — send a reply (HTML email)
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def contact_reply_view(request, pk):
    try:
        msg = ContactMessage.objects.get(pk=pk)
    except ContactMessage.DoesNotExist:
        return Response(
            {"detail": "Message not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    reply_body = (request.data.get("reply") or "").strip()
    if not reply_body:
        return Response(
            {"detail": "Reply body is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    subject = f"Re: {msg.subject}"

    # Send first — if SMTP fails we return 502 and don't persist the reply.
    # The admin keeps their text in the UI and can retry.
    try:
        send_html_email(
            subject=subject,
            template_name="contact_reply.html",
            to_email=msg.email,
            reply_to=[settings.SERVER_EMAIL],
            context={
                "name": msg.name,
                "original_message": msg.message,
                "reply": reply_body,
                "subject_line": msg.subject,
            },
        )
    except Exception as exc:
        logger.exception(
            "Failed to send contact reply for message id=%s", msg.pk
        )
        return Response(
            {"detail": f"Could not send email: {exc}"},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    msg.reply = reply_body
    msg.status = ContactMessage.Status.REPLIED
    msg.replied_at = timezone.now()
    msg.replied_by = request.user
    msg.save(
        update_fields=[
            "reply",
            "status",
            "replied_at",
            "replied_by",
            "updated_at",
        ]
    )

    return Response(_serialize(msg))