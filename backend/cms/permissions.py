"""
All CMS authorization logic lives here.

Two concepts:
  * role     — what the AdminUser *is* (drives the UI and the default group)
  * group    — Django `auth.Group` carrying the actual permission codenames

Permission codenames follow Django's auto-generated convention:
  view_<model> / add_<model> / change_<model> / delete_<model>
plus two custom ones on AdminUser:
  manage_users, send_recruitment_email
"""

import logging

from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType

logger = logging.getLogger(__name__)

# Role → group name
ROLE_GROUP = {
    "admin":           "cms_admin",
    "staff_manager":   "cms_staff_manager",
    "content_manager": "cms_content_manager",
    "consultant":      "cms_consultant",
    "external_staff":  "cms_external_staff",
    "employee":        "cms_employee",
}

# Lowercase model names — used to build codenames.
CONTENT_MODELS = [
    "teammember",
    "charityactivity", "charityimage",
    "publication",
    "researchproject",
    "partner",
    "newsletter", "newslettersubscriber",
    "gallery", "galleryimage",
    "newsarticle",
    "aboutpage",
    "service",
    "jobposition",
    "contactmessage",
    "anonymousquery",
]

HR_MODELS = [
    "employee",
    "jobapplication",
    "adminuser",  # view only for non-admins — see staff_manager spec below
]


def _perms_for(models, actions):
    """Return Permission queryset matching {action}_{model} codenames."""
    codenames = [f"{a}_{m}" for m in models for a in actions]
    return Permission.objects.filter(codename__in=codenames)


def ensure_groups_and_role_defaults():
    """
    Idempotently create the six permission groups and assign their defaults.
    Called from `post_migrate` and safe to call at any time.
    """
    from .models import AdminUser  # local import avoids cycles

    # --- cms_admin --------------------------------------------------------
    admin_group, _ = Group.objects.get_or_create(name="cms_admin")
    admin_group.permissions.set(Permission.objects.all())

    # --- cms_staff_manager ------------------------------------------------
    sm, _ = Group.objects.get_or_create(name="cms_staff_manager")
    sm_perms = Permission.objects.filter(
        codename__in=(
            [f"{a}_{m}" for m in HR_MODELS for a in ("view", "add", "change", "delete")]
            + ["manage_users", "send_recruitment_email"]
        )
    )
    sm.permissions.set(sm_perms)

    # --- cms_content_manager ---------------------------------------------
    cm, _ = Group.objects.get_or_create(name="cms_content_manager")
    cm.perms = None  # placeholder
    cm_perms = _perms_for(CONTENT_MODELS, ("view", "add", "change", "delete"))
    cm.permissions.set(cm_perms)

    # --- cms_consultant --------------------------------------------------
    cons, _ = Group.objects.get_or_create(name="cms_consultant")
    cons.permissions.set(
        _perms_for(CONTENT_MODELS, ("view", "add", "change"))  # no delete
    )

    # --- cms_external_staff ----------------------------------------------
    ext, _ = Group.objects.get_or_create(name="cms_external_staff")
    ext.permissions.set(_perms_for(CONTENT_MODELS, ("view",)))  # read only

    # --- cms_employee ----------------------------------------------------
    Group.objects.get_or_create(name="cms_employee")  # empty group

    # --- Assign every existing user to their role's group ----------------
    for user in AdminUser.objects.all():
        group_name = ROLE_GROUP.get(user.role)
        if not group_name:
            continue
        group = Group.objects.filter(name=group_name).first()
        if group and group not in user.groups.all():
            user.groups.add(group)


def assign_role_defaults(user):
    """Assign `user` to the group matching `user.role` (call on create/role change)."""
    group_name = ROLE_GROUP.get(user.role)
    if not group_name:
        return
    group = Group.objects.filter(name=group_name).first()
    if group:
        user.groups.add(group)


# ---------------------------------------------------------------------------
# Per-view permission helper (works with function-based views)
# ---------------------------------------------------------------------------

def check_perm(request, perm):
    """
    Return a Response if the request is NOT allowed, else None.
    `perm` is a bare codename (no 'cms.' prefix), or "*" for superuser-only.
    """
    from rest_framework import status
    from rest_framework.response import Response

    user = request.user
    if not user.is_authenticated:
        return Response({"detail": "Authentication required."},
                        status=status.HTTP_401_UNAUTHORIZED)

    if user.is_superuser:
        return None

    if perm == "*":
        return Response(
            {"detail": "This action is restricted to administrators."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if not user.has_perm(f"cms.{perm}"):
        return Response(
            {"detail": "You don't have permission to perform this action."},
            status=status.HTTP_403_FORBIDDEN,
        )
    return None