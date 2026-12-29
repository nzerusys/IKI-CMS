import json
import logging
import mimetypes
import os
import re

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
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

from .models import JobApplication, JobPosition
from .email_utils import send_html_email

logger = logging.getLogger(__name__)

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
ALLOWED_DOC_EXTENSIONS = (".pdf", ".doc", ".docx")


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


def _parse_list(raw):
    """Parse a JSON list of {text} items from FormData; drop empty rows."""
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


def _serialize(j: JobPosition):
    return {
        "id": j.id,
        "title": j.title,
        "department": j.department,
        "department_display": j.get_department_display(),
        "employment_type": j.employment_type,
        "employment_type_display": j.get_employment_type_display(),
        "location": j.location,
        "positions_available": j.positions_available,
        "summary": j.summary,
        "description": j.description,
        "responsibilities": j.responsibilities or [],
        "requirements": j.requirements or [],
        "nice_to_have": j.nice_to_have or [],
        "salary_range": j.salary_range,
        "closing_date": (
            j.closing_date.isoformat() if j.closing_date else None
        ),
        "how_to_apply": j.how_to_apply,
        "contact_email": j.contact_email,
        "application_email": j.application_email,
        "featured": j.featured,
        "is_active": j.is_active,
        "display_order": j.display_order,
        "created_at": j.created_at.isoformat(),
        "updated_at": j.updated_at.isoformat(),
    }


def _serialize_application(a: JobApplication):
    return {
        "id": a.id,
        "job": a.job_id,
        "job_title": a.job.title if a.job_id else "",
        "full_name": a.full_name,
        "email": a.email,
        "phone": a.phone,
        "cover_letter": a.cover_letter,
        "cv_file": a.cv_file.url if a.cv_file else None,
        "cv_name": os.path.basename(a.cv_file.name) if a.cv_file else None,
        "cover_letter_file": (
            a.cover_letter_file.url if a.cover_letter_file else None
        ),
        "cover_letter_name": (
            os.path.basename(a.cover_letter_file.name)
            if a.cover_letter_file
            else None
        ),
        "status": a.status,
        "status_display": a.get_status_display(),
        "created_at": a.created_at.isoformat(),
        "updated_at": a.updated_at.isoformat(),
    }


def _apply_fields(j: JobPosition, data, *, partial: bool):
    if "title" in data or not partial:
        title = (data.get("title") or "").strip()
        if not title:
            return "Title is required."
        j.title = title

    if "department" in data:
        d = (data.get("department") or "").strip()
        valid = [c[0] for c in JobPosition.Department.choices]
        if d in valid:
            j.department = d
        elif d:
            return f"Invalid department '{d}'."

    if "employment_type" in data:
        t = (data.get("employment_type") or "").strip()
        valid = [c[0] for c in JobPosition.EmploymentType.choices]
        if t in valid:
            j.employment_type = t
        elif t:
            return f"Invalid employment type '{t}'."

    if "location" in data:
        j.location = (data.get("location") or "").strip()

    if "positions_available" in data:
        n = _parse_int(data.get("positions_available"))
        j.positions_available = max(1, n or 1)

    if "summary" in data:
        j.summary = data.get("summary") or ""
    if "description" in data:
        j.description = data.get("description") or ""

    if "responsibilities" in data:
        j.responsibilities = _parse_list(data.get("responsibilities"))
    if "requirements" in data:
        j.requirements = _parse_list(data.get("requirements"))
    if "nice_to_have" in data:
        j.nice_to_have = _parse_list(data.get("nice_to_have"))

    if "salary_range" in data:
        j.salary_range = (data.get("salary_range") or "").strip()

    if "closing_date" in data:
        raw = data.get("closing_date")
        j.closing_date = parse_date(str(raw)) if raw else None

    if "how_to_apply" in data:
        j.how_to_apply = data.get("how_to_apply") or ""

    if "contact_email" in data:
        j.contact_email = (data.get("contact_email") or "").strip()

    if "application_email" in data:
        j.application_email = (data.get("application_email") or "").strip()

    if "featured" in data:
        j.featured = _parse_bool(data.get("featured"))
    if "is_active" in data:
        j.is_active = _parse_bool(data.get("is_active"))
    if "display_order" in data:
        j.display_order = _parse_int(data.get("display_order")) or 0

    return None


def _validate_document(f, label: str):
    if f.size > MAX_FILE_SIZE:
        return f"{label} '{f.name}' must be 10 MB or smaller."
    ext = os.path.splitext(f.name)[1].lower()
    if ext not in ALLOWED_DOC_EXTENSIONS:
        return f"{label} must be a PDF, DOC, or DOCX file."
    return None


def _resolve_application_email(job: JobPosition) -> str:
    return (
        (job.application_email or "").strip()
        or getattr(settings, "CAREERS_APPLICATION_EMAIL", "")
        or (job.contact_email or "").strip()
        or getattr(settings, "DEFAULT_FROM_EMAIL", "")
    )


def _file_mimetype(f) -> str:
    return (
        getattr(f, "content_type", None)
        or mimetypes.guess_type(f.name)[0]
        or "application/octet-stream"
    )


# ============================================================
# Dashboard endpoints — Jobs
# ============================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def career_list_create_view(request):
    if request.method == "GET":
        qs = JobPosition.objects.all()
        return Response([_serialize(j) for j in qs])

    j = JobPosition()
    err = _apply_fields(j, request.data, partial=False)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    j.save()
    return Response(_serialize(j), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def career_detail_view(request, pk):
    try:
        j = JobPosition.objects.get(pk=pk)
    except JobPosition.DoesNotExist:
        return Response(
            {"detail": "Position not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize(j))

    if request.method == "DELETE":
        j.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    partial = request.method == "PATCH"
    err = _apply_fields(j, request.data, partial=partial)
    if err:
        return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

    j.save()
    return Response(_serialize(j))


# ============================================================
# Dashboard endpoints — Applications
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def career_application_list_view(request):
    qs = JobApplication.objects.select_related("job").all()

    job_id = request.query_params.get("job")
    if job_id:
        try:
            qs = qs.filter(job_id=int(job_id))
        except (ValueError, TypeError):
            pass

    return Response([_serialize_application(a) for a in qs])


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def career_application_detail_view(request, pk):
    try:
        a = JobApplication.objects.select_related("job").get(pk=pk)
    except JobApplication.DoesNotExist:
        return Response(
            {"detail": "Application not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(_serialize_application(a))

    if request.method == "DELETE":
        a.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # PATCH — update status
    st = (request.data.get("status") or "").strip()
    valid = [c[0] for c in JobApplication.Status.choices]
    if st:
        if st not in valid:
            return Response(
                {"detail": f"Invalid status '{st}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        a.status = st
        a.save(update_fields=["status", "updated_at"])

    return Response(_serialize_application(a))


# ============================================================
# Public endpoints
# ============================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def career_public_list_view(request):
    qs = JobPosition.objects.filter(is_active=True)
    return Response([_serialize(j) for j in qs])


@api_view(["POST"])
@permission_classes([AllowAny])
@parser_classes([MultiPartParser, FormParser])
def career_apply_view(request, pk):
    try:
        job = JobPosition.objects.get(pk=pk, is_active=True)
    except JobPosition.DoesNotExist:
        return Response(
            {"detail": "Job position not found or is no longer active."},
            status=status.HTTP_404_NOT_FOUND,
        )

    full_name = (request.data.get("full_name") or "").strip()
    email = (request.data.get("email") or "").strip().lower()
    phone = (request.data.get("phone") or "").strip()
    cover_letter = (request.data.get("cover_letter") or "").strip()

    cv = request.FILES.get("cv_file") or request.FILES.get("cv")
    cover_letter_file = request.FILES.get("cover_letter_file")

    errors = {}

    if not full_name:
        errors["full_name"] = "Full name is required."

    if not email:
        errors["email"] = "Email address is required."
    else:
        try:
            validate_email(email)
        except ValidationError:
            errors["email"] = "Enter a valid email address."

    if not cv:
        errors["cv_file"] = "Please attach your CV."
    else:
        err = _validate_document(cv, "CV")
        if err:
            errors["cv_file"] = err

    if cover_letter_file:
        err = _validate_document(cover_letter_file, "Cover letter")
        if err:
            errors["cover_letter_file"] = err

    if not cover_letter and not cover_letter_file:
        errors["cover_letter"] = (
            "Please provide a cover letter (type it or attach a file)."
        )

    if errors:
        return Response(
            {
                "errors": errors,
                "detail": "Please correct the errors below.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    application = JobApplication(
        job=job,
        full_name=full_name,
        email=email,
        phone=phone,
        cover_letter=cover_letter,
    )
    application.cv_file = cv
    if cover_letter_file:
        application.cover_letter_file = cover_letter_file
    application.save()

    recipient = _resolve_application_email(job)

    # Build email attachments
    attachments = []
    try:
        cv.seek(0)
        attachments.append(
            (
                os.path.basename(cv.name),
                cv.read(),
                _file_mimetype(cv),
            )
        )
    except Exception:
        logger.exception("Could not attach CV to admin email")

    if cover_letter_file:
        try:
            cover_letter_file.seek(0)
            attachments.append(
                (
                    os.path.basename(cover_letter_file.name),
                    cover_letter_file.read(),
                    _file_mimetype(cover_letter_file),
                )
            )
        except Exception:
            logger.exception(
                "Could not attach cover letter file to admin email"
            )

    # 1) Notify the configured application inbox
    if recipient:
        try:
            send_html_email(
                subject=f"New application: {job.title} — {full_name}",
                template_name="career_application_admin.html",
                context={
                    "applicant_name": full_name,
                    "applicant_email": email,
                    "applicant_phone": phone or "—",
                    "job_title": job.title,
                    "job_department": job.get_department_display(),
                    "job_employment_type": job.get_employment_type_display(),
                    "job_location": job.location or "—",
                    "cover_letter": cover_letter
                    or "(Provided as attached file)",
                    "has_cover_letter_file": bool(cover_letter_file),
                    "cv_filename": os.path.basename(cv.name) if cv else "",
                    "cover_letter_filename": (
                        os.path.basename(cover_letter_file.name)
                        if cover_letter_file
                        else ""
                    ),
                    "application_id": application.id,
                },
                to_email=recipient,
                reply_to=[email] if email else None,
                attachments=attachments,
            )
        except Exception:
            logger.exception(
                "Failed to send admin career application email for app %s",
                application.id,
            )
    else:
        logger.warning(
            "No application recipient configured for job %s", job.id
        )

    # 2) Send confirmation to the applicant
    try:
        send_html_email(
            subject=f"Application received: {job.title}",
            template_name="career_application_confirmation.html",
            context={
                "applicant_name": full_name,
                "job_title": job.title,
                "job_department": job.get_department_display(),
                "job_location": job.location or "",
                "application_id": application.id,
            },
            to_email=email,
            reply_to=[recipient] if recipient else None,
        )
    except Exception:
        logger.exception(
            "Failed to send applicant confirmation email for app %s",
            application.id,
        )

    return Response(
        {
            "detail": (
                "Application submitted successfully. "
                "A confirmation email has been sent to you."
            ),
            "application_id": application.id,
        },
        status=status.HTTP_201_CREATED,
    )