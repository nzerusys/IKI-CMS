"""
Single source of truth for the status → email mapping used by the
application pipeline.
"""

import logging

from django.conf import settings

from .email_utils import send_html_email

logger = logging.getLogger(__name__)

# Map status → (template filename, subject template).
# Templates should live wherever your existing email templates live
# (e.g. templates/emails/). Adjust the prefix in one place if needed.
STATUS_EMAIL_TEMPLATE = {
    "shortlisted":       ("recruitment_shortlisted.html",
                          "You have been shortlisted — {job_title}"),
    "interview_invited": ("recruitment_interview_invitation.html",
                          "Interview invitation — {job_title}"),
    "offer_extended":    ("recruitment_offer.html",
                          "Offer of employment — {job_title}"),
    "hired":             ("recruitment_hired.html",
                          "Welcome aboard — {job_title}"),
    "rejected":          ("recruitment_rejected.html",
                          "Update on your application — {job_title}"),
    "under_review":      ("recruitment_status_update.html",
                          "Application update — {job_title}"),
    "interviewed":       ("recruitment_status_update.html",
                          "Application update — {job_title}"),
    "withdrawn":         (None, None),  # applicant-initiated, no email
}


def send_status_email(application, new_status, extra_context=None):
    """
    Send the appropriate HTML email for `new_status`.

    Returns (success: bool, template_used: str | None, error: str | None).
    Raises nothing — errors are logged and returned so the caller can still
    persist the status change.
    """
    spec = STATUS_EMAIL_TEMPLATE.get(new_status)
    if spec is None or spec[0] is None:
        return False, None, "No email template for this status."

    template_name, subject_tpl = spec
    job = application.job

    context = {
        "applicant_name": application.full_name,
        "job_title": job.title,
        "job_department": job.get_department_display(),
        "job_location": job.location or "",
        "company_name": "Invest in Knowledge",
        "status_display": application.get_status_display(),
        "application_id": application.id,
        "contact_email": (
            job.contact_email
            or getattr(settings, "DEFAULT_FROM_EMAIL", "")
        ),
    }
    if extra_context:
        context.update(extra_context)

    try:
        send_html_email(
            subject=subject_tpl.format(job_title=job.title),
            template_name=template_name,
            context=context,
            to_email=application.email,
        )
    except Exception as exc:
        logger.exception(
            "Recruitment email failed: application=%s status=%s",
            application.id, new_status,
        )
        return False, template_name, str(exc)

    return True, template_name, None