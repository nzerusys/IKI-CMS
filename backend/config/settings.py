"""
Django settings for IKI-CMS.

Development environment:
- Django 5.2
- Python 3.11
- PostgreSQL 15
- GitHub Codespaces
"""

import os
import re
from pathlib import Path
from urllib.parse import urlparse

# ------------------------------------------------------------
# Load backend/.env BEFORE any os.environ.get() call below.
# ------------------------------------------------------------
try:
    from dotenv import load_dotenv

    _ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
    if _ENV_FILE.exists():
        load_dotenv(_ENV_FILE, override=True)
except ImportError:
    pass


# ============================================================
# BASE DIRECTORY
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent


# ============================================================
# ENVIRONMENT VARIABLES
# ============================================================

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY",
    "dev-secret-change-before-production-please"
)

DEBUG = os.environ.get("DJANGO_DEBUG", "False").lower() == "true"


# ============================================================
# HOST CONFIGURATION
# ============================================================

ALLOWED_HOSTS = [
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    ".app.github.dev",
]

EXTRA_ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "")

if EXTRA_ALLOWED_HOSTS:
    ALLOWED_HOSTS.extend(
        host.strip()
        for host in EXTRA_ALLOWED_HOSTS.split(",")
        if host.strip()
    )


# ============================================================
# URLS
# ============================================================
#
# Two frontends:
#   FRONTEND_URL — admin dashboard (Next.js). Used in admin-facing
#                  emails: password reset, "Open in dashboard".
#   WEBSITE_URL  — public website (Next.js). Used in client-facing
#                  emails: contact reply CTA, newsletter links,
#                  unsubscribe, footer links.
#
# If WEBSITE_URL is unset, it falls back to FRONTEND_URL so a
# single-frontend setup (dev on localhost) keeps working unchanged.
# ============================================================

BACKEND_URL = os.environ.get(
    "BACKEND_URL",
    "https://laughing-spork-jrp49w56jpxj3xx9-8000.app.github.dev",
).rstrip("/")

FRONTEND_URL = os.environ.get(
    "FRONTEND_URL",
    "http://localhost:3000",
).rstrip("/")

WEBSITE_URL = (
    os.environ.get("WEBSITE_URL") or FRONTEND_URL
).rstrip("/")


# Legacy Codespaces fallback — derived from BACKEND_URL. Only used
# when FRONTEND_URL is still the localhost default (see
# auth_views._frontend_base_url). Kept for backward compatibility.
CODESPACE_FRONTEND_URL = re.sub(
    r"-(\d+)\.app\.github\.dev$",
    "-3000.app.github.dev",
    BACKEND_URL,
)
if CODESPACE_FRONTEND_URL == BACKEND_URL:
    CODESPACE_FRONTEND_URL = ""


CSRF_TRUSTED_ORIGINS = [
    BACKEND_URL,
    FRONTEND_URL,
    WEBSITE_URL,
]

if CODESPACE_FRONTEND_URL:
    CSRF_TRUSTED_ORIGINS.append(CODESPACE_FRONTEND_URL)

EXTRA_CSRF_ORIGINS = os.environ.get(
    "DJANGO_CSRF_TRUSTED_ORIGINS", ""
)

if EXTRA_CSRF_ORIGINS:
    CSRF_TRUSTED_ORIGINS.extend(
        origin.strip()
        for origin in EXTRA_CSRF_ORIGINS.split(",")
        if origin.strip()
    )


# ============================================================
# APPLICATION DEFINITION
# ============================================================

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    "rest_framework",
    "rest_framework.authtoken",
    "corsheaders",

    "cms",
]


# ============================================================
# MIDDLEWARE
# ============================================================

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# ============================================================
# URL CONFIGURATION
# ============================================================

ROOT_URLCONF = "config.urls"


# ============================================================
# TEMPLATES
# ============================================================

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [
            BASE_DIR / "templates",
        ],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


# ============================================================
# WSGI / ASGI
# ============================================================

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


# ============================================================
# DATABASE CONFIGURATION - POSTGRESQL
# ============================================================

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.environ.get("POSTGRES_DB", "iki"),
        "USER": os.environ.get("POSTGRES_USER", "iki"),
        "PASSWORD": os.environ.get("POSTGRES_PASSWORD", "iki"),
        "HOST": os.environ.get("POSTGRES_HOST", "db"),
        "PORT": os.environ.get("POSTGRES_PORT", "5432"),
        "CONN_MAX_AGE": 60,
    }
}


# ============================================================
# AUTHENTICATION
# ============================================================

AUTH_USER_MODEL = "cms.AdminUser"


# ============================================================
# PASSWORD VALIDATION
# ============================================================

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

PASSWORD_RESET_TIMEOUT = int(
    os.environ.get("PASSWORD_RESET_TIMEOUT", "3600")
)


# ============================================================
# EMAIL CONFIGURATION
# ============================================================

EMAIL_BACKEND = (
    os.environ.get("EMAIL_BACKEND")
    or os.environ.get("DJANGO_EMAIL_BACKEND")
    or "django.core.mail.backends.smtp.EmailBackend"
)

EMAIL_HOST = os.environ.get("EMAIL_HOST", "")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))

EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "True").lower() == "true"
EMAIL_USE_SSL = os.environ.get("EMAIL_USE_SSL", "False").lower() == "true"

if EMAIL_USE_TLS and EMAIL_USE_SSL:
    raise ValueError(
        "EMAIL_USE_TLS and EMAIL_USE_SSL cannot both be True. "
        "Use TLS on port 587 or SSL on port 465."
    )

EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_TIMEOUT = int(os.environ.get("EMAIL_TIMEOUT", "10"))

DEFAULT_FROM_EMAIL = os.environ.get(
    "DEFAULT_FROM_EMAIL",
    "IKI-CMS <no-reply@investinknowledge.mw>",
)
SERVER_EMAIL = os.environ.get("SERVER_EMAIL", DEFAULT_FROM_EMAIL)


# ============================================================
# DJANGO REST FRAMEWORK
# ============================================================

REST_FRAMEWORK = {
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.TokenAuthentication",
        "rest_framework.authentication.SessionAuthentication",
        "rest_framework.authentication.BasicAuthentication",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
}


# ============================================================
# CORS CONFIGURATION
# ============================================================
#
# Both admin (FRONTEND_URL) and public (WEBSITE_URL) origins must be
# allowed — visitors posting from the public site use the public URL.
# ============================================================

CORS_ALLOWED_ORIGINS = [
    FRONTEND_URL,
    WEBSITE_URL,
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
]

if CODESPACE_FRONTEND_URL and CODESPACE_FRONTEND_URL not in CORS_ALLOWED_ORIGINS:
    CORS_ALLOWED_ORIGINS.append(CODESPACE_FRONTEND_URL)

# Deduplicate while preserving order
CORS_ALLOWED_ORIGINS = list(dict.fromkeys(CORS_ALLOWED_ORIGINS))

CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://[a-z0-9-]+-\d+\.app\.github\.dev$",
]

CORS_ALLOW_CREDENTIALS = True


# ============================================================
# INTERNATIONALIZATION
# ============================================================

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Africa/Blantyre"
USE_I18N = True
USE_TZ = True


# ============================================================
# STATIC FILES
# ============================================================

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_DIRS = [
    BASE_DIR / "static",
]


# ============================================================
# MEDIA FILES
# ============================================================

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024


# ============================================================
# SECURITY SETTINGS
# ============================================================

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

if not DEBUG:
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True


# ============================================================
# DEFAULT PRIMARY KEY
# ============================================================

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"