import os

from django.core.management.base import BaseCommand
from django.db import transaction

from cms.models import AdminUser


class Command(BaseCommand):
    help = "Create or update the IKI-CMS admin user."

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            default=os.environ.get("ADMIN_EMAIL", "admin@iki-cms.local"),
            help="Admin email (default: $ADMIN_EMAIL or admin@iki-cms.local)",
        )
        parser.add_argument(
            "--password",
            default=os.environ.get("ADMIN_PASSWORD", "Admin@12345"),
            help="Admin password (default: $ADMIN_PASSWORD or Admin@12345)",
        )
        parser.add_argument(
            "--full-name",
            default=os.environ.get("ADMIN_FULL_NAME", "IKI Administrator"),
        )
        parser.add_argument(
            "--reset-password",
            action="store_true",
            help="If the admin already exists, reset its password.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        password = options["password"]
        full_name = options["full_name"]
        reset = options["reset_password"]

        if not email or not password:
            self.stderr.write(self.style.ERROR("Email and password are required."))
            return

        if password == "Admin@12345":
            self.stdout.write(
                self.style.WARNING(
                    "Using the default password. Set ADMIN_PASSWORD in the "
                    "environment or pass --password before production use."
                )
            )

        user, created = AdminUser.objects.get_or_create(
            email=email,
            defaults={"full_name": full_name},
        )

        if created:
            user.set_password(password)
            user.full_name = full_name
            user.save()
            self.stdout.write(
                self.style.SUCCESS(f"Admin user created: {user.email}")
            )
            return

        if reset:
            user.set_password(password)
            user.full_name = full_name
            user.save()
            self.stdout.write(
                self.style.SUCCESS(f"Admin password reset: {user.email}")
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    f"Admin already exists: {user.email} "
                    "(use --reset-password to update)."
                )
            )