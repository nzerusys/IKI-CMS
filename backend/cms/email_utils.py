"""
cms/email_utils.py

Modern HTML email helpers for IKI-CMS.

Every email is rendered from a template in templates/emails/ that extends
base.html. A plain-text fallback is derived from the HTML so plain-text
clients still get readable content.
"""

import re
from html import unescape

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string


# ------------------------------------------------------------------
# HTML → plain text (rough but readable)
# ------------------------------------------------------------------

_STYLE_SCRIPT_RE = re.compile(
    r"<(style|script)[^>]*>.*?</\1>", re.IGNORECASE | re.DOTALL
)
_BR_RE = re.compile(r"<br\s*/?>", re.IGNORECASE)
_BLOCK_RE = re.compile(
    r"</(?:p|div|h[1-6]|tr|li|table)>", re.IGNORECASE
)
_TAG_RE = re.compile(r"<[^>]+>")


def html_to_text(html: str) -> str:
    """Produce a readable plain-text version of an HTML email."""
    text = _STYLE_SCRIPT_RE.sub("", html)
    text = _BR_RE.sub("\n", text)
    text = _BLOCK_RE.sub("\n", text)
    text = _TAG_RE.sub("", text)
    text = unescape(text)

    # Collapse whitespace
    text = re.sub(r"[ \t]+", " ", text)
    text = "\n".join(line.strip() for line in text.split("\n"))
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


# ------------------------------------------------------------------
# Sender
# ------------------------------------------------------------------

def send_html_email(
    *,
    subject: str,
    template_name: str,
    context: dict,
    to_email: str,
    from_email: str | None = None,
    reply_to: list[str] | None = None,
) -> EmailMultiAlternatives:
    """
    Render `templates/emails/<template_name>` and send it.

    `context` is merged with global values the templates expect:
      backend_url   — absolute URL of the Django host (for the logo)
      frontend_url  — absolute URL of the Next.js host (for CTA links)
      subject       — subject line (available in the template)
      site_name     — "Invest in Knowledge"
      current_year  — for the footer copyright
    """
    from datetime import datetime

    full_context = {
        "subject": subject,
        "backend_url": settings.BACKEND_URL,
        "frontend_url": settings.FRONTEND_URL,
        "site_name": "Invest in Knowledge",
        "current_year": datetime.now().year,
        **context,
    }

    html_body = render_to_string(
        f"emails/{template_name}", full_context
    )
    text_body = html_to_text(html_body)

    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=from_email or settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
        reply_to=reply_to or [],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send()
    return msg