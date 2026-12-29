from django.urls import path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .auth_views import (
    login_view,
    logout_view,
    me_view,
    password_reset_confirm_view,
    password_reset_request_view,
)
from .charity_views import (
    charity_detail_view,
    charity_list_create_view,
    charity_public_list_view,
)
from .contact_views import (
    contact_detail_view,
    contact_list_view,
    contact_reply_view,
    contact_submit_view,
)
from .query_views import (
    query_detail_view,
    query_list_view,
    query_public_submit_view,
)
from .publication_views import (
    publication_detail_view,
    publication_download_view,
    publication_list_create_view,
    publication_public_list_view,
)
from .research_views import (
    research_detail_view,
    research_list_create_view,
    research_public_list_view,
)
from .team_views import (
    team_detail_view,
    team_list_create_view,
    team_public_list_view,
)
from .partner_views import (
    partner_detail_view,
    partner_list_create_view,
    partner_public_list_view,
)
from .newsletter_views import (
    newsletter_detail_view,
    newsletter_download_view,
    newsletter_list_create_view,
    newsletter_public_list_view,
    newsletter_subscribe_view,
    newsletter_subscriber_list_view,
    newsletter_unsubscribe_request_view,
    newsletter_unsubscribe_view,
)
from .gallery_views import (
    gallery_detail_view,
    gallery_image_detail_view,
    gallery_images_reorder_view,
    gallery_images_upload_view,
    gallery_list_create_view,
    gallery_public_detail_view,
    gallery_public_list_view,
    gallery_reorder_view,
)
from .news_views import (
    news_detail_view,
    news_list_create_view,
    news_public_detail_view,
    news_public_list_view,
)
from .service_views import (
    service_detail_view,
    service_list_create_view,
    service_public_list_view,
)
from .career_views import (
    career_apply_view,
    career_application_detail_view,
    career_application_list_view,
    career_detail_view,
    career_list_create_view,
    career_public_list_view,
)
from .about_views import about_dashboard_view, about_public_view


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    return Response({
        "status": "success",
        "message": "IKI-CMS API is running.",
        "application": "IKI-CMS",
    })


urlpatterns = [
    path("health/", health_check, name="health-check"),

    # Auth
    path("auth/login/", login_view, name="auth-login"),
    path("auth/logout/", logout_view, name="auth-logout"),
    path("auth/me/", me_view, name="auth-me"),
    path("auth/password-reset/", password_reset_request_view, name="auth-password-reset"),
    path("auth/password-reset/confirm/", password_reset_confirm_view, name="auth-password-reset-confirm"),

    # Contact
    path("contact/", contact_submit_view, name="contact-submit"),
    path("contact/messages/", contact_list_view, name="contact-list"),
    path("contact/messages/<int:pk>/", contact_detail_view, name="contact-detail"),
    path("contact/messages/<int:pk>/reply/", contact_reply_view, name="contact-reply"),

    # Anonymous Queries — public submission (no auth, no CSRF)
    path("public/queries/", query_public_submit_view, name="query-public-submit"),

    # Anonymous Queries — dashboard (authenticated staff)
    path("queries/", query_list_view, name="query-list"),
    path("queries/<int:pk>/", query_detail_view, name="query-detail"),

    # Team
    path("team/", team_list_create_view, name="team-list-create"),
    path("team/<int:pk>/", team_detail_view, name="team-detail"),
    path("public/team/", team_public_list_view, name="team-public-list"),

    # Charity / CSR
    path("charity/", charity_list_create_view, name="charity-list-create"),
    path("charity/<int:pk>/", charity_detail_view, name="charity-detail"),
    path("public/charity/", charity_public_list_view, name="charity-public-list"),

    # Publications
    path("publications/", publication_list_create_view, name="publication-list-create"),
    path("publications/<int:pk>/", publication_detail_view, name="publication-detail"),
    path("publications/<int:pk>/download/", publication_download_view, name="publication-download"),
    path("public/publications/", publication_public_list_view, name="publication-public-list"),

    # Research Projects
    path("research/", research_list_create_view, name="research-list-create"),
    path("research/<int:pk>/", research_detail_view, name="research-detail"),
    path("public/research/", research_public_list_view, name="research-public-list"),

    # Partners & Collaborators
    path("partners/", partner_list_create_view, name="partner-list-create"),
    path("partners/<int:pk>/", partner_detail_view, name="partner-detail"),
    path("public/partners/", partner_public_list_view, name="partner-public-list"),

    # Newsletters — dashboard CRUD
    path("newsletters/", newsletter_list_create_view, name="newsletter-list-create"),
    path("newsletters/<int:pk>/", newsletter_detail_view, name="newsletter-detail"),
    path("newsletters/<int:pk>/download/", newsletter_download_view, name="newsletter-download"),
    # Newsletter subscribers (admin list)
    path(
        "newsletters/subscribers/",
        newsletter_subscriber_list_view,
        name="newsletter-subscriber-list",
    ),

    # Newsletters — public
    path("public/newsletters/", newsletter_public_list_view, name="newsletter-public-list"),
    path("public/newsletter-subscribe/", newsletter_subscribe_view, name="newsletter-subscribe"),

    # Newsletters — public unsubscribe (two-step: GET lookup, POST confirm)
    path(
        "public/newsletter-unsubscribe/",
        newsletter_unsubscribe_view,
        name="newsletter-unsubscribe",
    ),
    # Newsletters — public "resend unsubscribe link" request
    path(
        "public/newsletter-unsubscribe/request/",
        newsletter_unsubscribe_request_view,
        name="newsletter-unsubscribe-request",
    ),

    # Photo Gallery
    path("galleries/", gallery_list_create_view, name="gallery-list-create"),
    path("galleries/reorder/", gallery_reorder_view, name="gallery-reorder"),
    path("galleries/<int:pk>/", gallery_detail_view, name="gallery-detail"),
    path("galleries/<int:pk>/images/", gallery_images_upload_view, name="gallery-images-upload"),
    path("galleries/<int:pk>/images/reorder/", gallery_images_reorder_view, name="gallery-images-reorder"),
    path("gallery-images/<int:pk>/", gallery_image_detail_view, name="gallery-image-detail"),
    path("public/galleries/", gallery_public_list_view, name="gallery-public-list"),
    path("public/galleries/<int:pk>/", gallery_public_detail_view, name="gallery-public-detail"),

    # News & Activities
    path("news/", news_list_create_view, name="news-list-create"),
    path("news/<int:pk>/", news_detail_view, name="news-detail"),
    path("public/news/", news_public_list_view, name="news-public-list"),
    path("public/news/<int:pk>/", news_public_detail_view, name="news-public-detail"),

    # About Page
    path("about/", about_dashboard_view, name="about-dashboard"),
    path("public/about/", about_public_view, name="about-public"),

    # Services
    path("services/", service_list_create_view, name="service-list-create"),
    path("services/<int:pk>/", service_detail_view, name="service-detail"),
    path("public/services/", service_public_list_view, name="service-public-list"),

    # Careers
    path("careers/", career_list_create_view, name="career-list-create"),
    path("careers/<int:pk>/", career_detail_view, name="career-detail"),
    path("public/careers/", career_public_list_view, name="career-public-list"),
    path("public/careers/<int:pk>/apply/", career_apply_view, name="career-apply"),
    path("career-applications/", career_application_list_view, name="career-application-list"),
    path("career-applications/<int:pk>/", career_application_detail_view, name="career-application-detail"),
]