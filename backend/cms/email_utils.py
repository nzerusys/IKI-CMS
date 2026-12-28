"""
cms/email_utils.py

Modern HTML email helpers for IKI-CMS.
"""

import re
from html import unescape
from datetime import datetime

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

    text = re.sub(r"[ \t]+", " ", text)
    text = "\n".join(line.strip() for line in text.split("\n"))
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


# ------------------------------------------------------------------
# URL helpers
# ------------------------------------------------------------------

def _frontend_base_url() -> str:
    """Admin dashboard URL."""
    fe = settings.FRONTEND_URL.rstrip("/")
    if fe.startswith("http://localhost") or fe.startswith("http://127.0.0.1"):
        codespace = getattr(settings, "CODESPACE_FRONTEND_URL", "")
        if codespace:
            return codespace.rstrip("/")
    return fe


def _website_base_url() -> str:
    """Public website URL."""
    ws = getattr(settings, "WEBSITE_URL", "") or ""
    if ws:
        return ws.rstrip("/")
    return _frontend_base_url()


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

    If the merged context contains an `unsubscribe_token`, adds a
    `List-Unsubscribe` header so Gmail/Outlook show a built-in
    unsubscribe option alongside our link-in-the-body.
    """
    full_context = {
        "subject": subject,
        "backend_url": settings.BACKEND_URL,
        "frontend_url": _frontend_base_url(),
        "website_url": _website_base_url(),
        "site_name": "Invest in Knowledge",
        "current_year": datetime.now().year,
        **context,
    }

    html_body = render_to_string(
        f"emails/{template_name}", full_context
    )
    text_body = html_to_text(html_body)

    # Add List-Unsubscribe when there's a token available
    extra_headers = {}
    if "unsubscribe_token" in full_context:
        unsub_url = (
            f"{full_context['website_url']}/newsletter-unsubscribe"
            f"?token={full_context['unsubscribe_token']}"
        )
        extra_headers["List-Unsubscribe"] = f"<{unsub_url}>"

    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=from_email or settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
        reply_to=reply_to or [],
        headers=extra_headers,
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send()
    return msg