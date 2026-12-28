import logging

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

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


@api_view(["POST"])
@permission_classes([AllowAny])
def contact_submit_view(request):
    """Public endpoint — visitor submits the contact form."""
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
        return Response({"detail": "Please fix the errors.", "errors": errors},
                        status=status.HTTP_400_BAD_REQUEST)

    msg = ContactMessage.objects.create(
        name=name, email=email, subject=subject, message=message,
    )

    return Response(
        {"detail": "Message received. We'll get back to you soon.", "id": msg.id},
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def contact_list_view(request):
    """Admin — list all messages. Supports ?status=new|replied etc."""
    qs = ContactMessage.objects.all()
    status_filter = request.query_params.get("status")
    if status_filter in ("new", "read", "replied", "archived"):
        qs = qs.filter(status=status_filter)
    search = (request.query_params.get("q") or "").strip()
    if search:
        qs = qs.filter(subject__icontains=search) | qs.filter(email__icontains=search) | qs.filter(name__icontains=search)

    from rest_framework.pagination import PageNumberPagination
    paginator = PageNumberPagination()
    page = paginator.paginate_queryset(qs, request)
    return paginator.get_paginated_response([_serialize(m) for m in page])


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def contact_detail_view(request, pk):
    """Admin — view or patch a message. GET marks a NEW message as READ."""
    try:
        msg = ContactMessage.objects.get(pk=pk)
    except ContactMessage.DoesNotExist:
        return Response({"detail": "Message not found."},
                        status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        if msg.status == ContactMessage.Status.NEW:
            msg.status = ContactMessage.Status.READ
            msg.save(update_fields=["status", "updated_at"])
        return Response(_serialize(msg))

    # PATCH — allow status changes only
    new_status = request.data.get("status")
    if new_status in ("new", "read", "replied", "archived"):
        msg.status = new_status
        msg.save(update_fields=["status", "updated_at"])
    return Response(_serialize(msg))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def contact_reply_view(request, pk):
    """Admin — send a reply email to the sender and mark the message as replied."""
    try:
        msg = ContactMessage.objects.get(pk=pk)
    except ContactMessage.DoesNotExist:
        return Response({"detail": "Message not found."},
                        status=status.HTTP_404_NOT_FOUND)

    reply_body = (request.data.get("reply") or "").strip()
    if not reply_body:
        return Response({"detail": "Reply body is required."},
                        status=status.HTTP_400_BAD_REQUEST)

    subject = f"Re: {msg.subject}"
    quoted = (
        "\n\n---------- Original message ----------\n"
        f"From: {msg.name} <{msg.email}>\n"
        f"Sent: {msg.created_at:%Y-%m-%d %H:%M}\n\n"
        f"{msg.message}"
    )
    body = f"{reply_body}{quoted}"

    try:
        send_mail(
            subject=subject,
            message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[msg.email],
            fail_silently=False,
        )
    except Exception as exc:
        logger.exception("Failed to send contact reply for message id=%s", msg.pk)
        return Response(
            {"detail": f"Could not send email: {exc}"},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    msg.reply = reply_body
    msg.status = ContactMessage.Status.REPLIED
    msg.replied_at = timezone.now()
    msg.replied_by = request.user
    msg.save(update_fields=["reply", "status", "replied_at", "replied_by", "updated_at"])

    return Response(_serialize(msg))