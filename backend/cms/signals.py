from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import AdminUser
from .permissions import assign_role_defaults


@receiver(post_save, sender=AdminUser)
def _assign_groups_on_user_create(sender, instance, created, **kwargs):
    """
    Newly created users get added to their role's group. Guarded because
    group rows may not exist yet during migrations.
    """
    if not created:
        return
    try:
        assign_role_defaults(instance)
    except Exception:
        import logging
        logging.getLogger(__name__).exception(
            "Could not assign default group to newly created user id=%s",
            instance.pk,
        )