import logging

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import AdminUser

logger = logging.getLogger(__name__)


def _serialize_user(user):
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
    }


def _frontend_base_url():
    """
    The FRONTEND_URL setting defaults to http://localhost:3000 for local dev.
    In Codespaces the frontend actually runs on the forwarded *.app.github.dev
    URL, so prefer that when FRONTEND_URL is still the localhost default.
    """
    fe = settings.FRONTEND_URL.rstrip("/")
    if fe.startswith("http://localhost") or fe.startswith("http://127.0.0.1"):
        codespace = getattr(settings, "CODESPACE_FRONTEND_URL", "")
        if codespace:
            return codespace.rstrip("/")
    return fe


# ------------------------------------------------------------------
# Login / logout / me
# ------------------------------------------------------------------

@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""

    if not email or not password:
        return Response(
            {"detail": "Email and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = authenticate(request, username=email, password=password)
    if user is None:
        return Response(
            {"detail": "Invalid email or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        "token": token.key,
        "user": _serialize_user(user),
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    try:
        request.user.auth_token.delete()
    except Exception:
        pass
    return Response({"detail": "Logged out."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me_view(request):
    return Response(_serialize_user(request.user))


# ------------------------------------------------------------------
# Password reset
# ------------------------------------------------------------------

@api_view(["POST"])
@permission_classes([AllowAny])
def password_reset_request_view(request):
    """
    Request a password reset email.

    Always returns 200 for a valid-looking request, whether or not the email
    exists, to avoid leaking which emails have accounts.

    In development (default ConsoleEmailBackend), the reset link is printed
    to the runserver terminal.
    """
    email = (request.data.get("email") or "").strip().lower()

    if not email:
        return Response(
            {"detail": "Email is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    generic_response = Response(
        {
            "detail": (
                "If an account exists for that email, a password reset "
                "link has been sent."
            )
        },
        status=status.HTTP_200_OK,
    )

    try:
        user = AdminUser.objects.get(email=email)
    except AdminUser.DoesNotExist:
        return generic_response

    if not user.is_active:
        return generic_response

    uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)

    reset_url = (
        f"{_frontend_base_url()}/reset-password"
        f"?uid={uidb64}&token={token}"
    )

    subject = "Reset your IKI-CMS password"
    message = (
        f"Hello {user.full_name or user.email},\n\n"
        f"A password reset was requested for your IKI-CMS account.\n\n"
        f"Open this link to choose a new password:\n\n{reset_url}\n\n"
        f"The link expires in 1 hour. If you did not request this, "
        f"you can safely ignore this email.\n\n"
        f"— IKI-CMS"
    )

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
    except Exception:
        # Log on the server; never tell the client whether delivery worked.
        logger.exception(
            "Failed to send password reset email for user id=%s", user.pk
        )

    return generic_response


@api_view(["POST"])
@permission_classes([AllowAny])
def password_reset_confirm_view(request):
    """
    Complete a password reset.

    Body: { uid, token, password, password_confirm }
    """
    uidb64 = (request.data.get("uid") or "").strip()
    token = (request.data.get("token") or "").strip()
    password = request.data.get("password") or ""
    password_confirm = request.data.get("password_confirm") or ""

    if not uidb64 or not token or not password:
        return Response(
            {"detail": "Reset link is invalid or incomplete."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if password != password_confirm:
        return Response(
            {"detail": "Passwords do not match."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        pk = force_str(urlsafe_base64_decode(uidb64))
        user = AdminUser.objects.get(pk=pk)
    except (AdminUser.DoesNotExist, ValueError, TypeError, OverflowError):
        return Response(
            {"detail": "Reset link is invalid or has expired."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not default_token_generator.check_token(user, token):
        return Response(
            {"detail": "Reset link is invalid or has expired."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_password(password, user=user)
    except ValidationError as exc:
        return Response(
            {"detail": exc.messages[0], "errors": exc.messages},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user.set_password(password)
    user.save()

    # Sign out any existing sessions and invalidate the token.
    Token.objects.filter(user=user).delete()

    return Response(
        {"detail": "Password has been reset. You can now sign in."},
        status=status.HTTP_200_OK,
    )