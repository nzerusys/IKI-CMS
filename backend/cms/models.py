from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils import timezone
import uuid


# ============================================================
# ADMIN USER
# ============================================================

class AdminUserManager(BaseUserManager):
    """Manager that only ever produces admin users."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        email = self.normalize_email(email).lower()
        extra_fields.setdefault("role", AdminUser.Role.ADMIN)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        return self.create_user(email, password, **extra_fields)


class AdminUser(AbstractUser):
    """
    Single-role admin user used to manage the IKI-CMS website.

    Login is by email (not username) and the account is always an admin.
    """

    class Role(models.TextChoices):
        ADMIN = "admin", "Administrator"

    username = None  # email is the login identifier
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=255, blank=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.ADMIN,
        editable=False,
    )
    is_active = models.BooleanField(default=True)
    date_joined = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = AdminUserManager()

    class Meta:
        db_table = "cms_admin_users"
        verbose_name = "Admin User"
        verbose_name_plural = "Admin Users"
        ordering = ["-date_joined"]

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        self.email = self.email.lower().strip()
        self.role = self.Role.ADMIN
        self.is_staff = True
        self.is_superuser = True
        super().save(*args, **kwargs)


# ============================================================
# CONTACT MESSAGES
# ============================================================

class ContactMessage(models.Model):
    """
    A message submitted through the public Contact Us page.

    Public visitors POST to /api/contact/; admins read the messages in the
    dashboard and send a reply which is emailed to the sender and stored
    back on this record.
    """

    class Status(models.TextChoices):
        NEW = "new", "New"
        READ = "read", "Read"
        REPLIED = "replied", "Replied"
        ARCHIVED = "archived", "Archived"

    # --- Visitor-submitted content --------------------------------------
    name = models.CharField(max_length=200)
    email = models.EmailField()
    subject = models.CharField(max_length=255)
    message = models.TextField()

    # --- Admin-side state ------------------------------------------------
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )
    reply = models.TextField(blank=True)
    replied_at = models.DateTimeField(null=True, blank=True)
    replied_by = models.ForeignKey(
        "cms.AdminUser",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="replied_messages",
    )

    # --- Timestamps ------------------------------------------------------
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Contact Message"
        verbose_name_plural = "Contact Messages"
        indexes = [
            models.Index(fields=["status", "-created_at"]),
            models.Index(fields=["email"]),
        ]

    def __str__(self):
        return f"{self.subject} — {self.email}"

    @property
    def is_new(self):
        return self.status == self.Status.NEW

    @property
    def is_replied(self):
        return self.status == self.Status.REPLIED

    def mark_read(self):
        if self.status == self.Status.NEW:
            self.status = self.Status.READ
            self.save(update_fields=["status", "updated_at"])


# ============================================================
# ANONYMOUS QUERIES
# ============================================================

class AnonymousQuery(models.Model):
    """
    An anonymous message submitted through /queries/.

    Design notes
    ------------
    - No name, phone, or raw IP is ever stored. Only an irreversible
      SHA-256 hash of (SECRET_KEY + IP) is stored for rate limiting.
    - `contact_email` is optional. If provided, staff can reply directly
      via the `reply` field (emailed back). If omitted the submission
      stays fully anonymous and the `reply` is only visible to staff.
    - `reply` and `replied_at` persist the admin's response. The view
      sends the HTML email first; if SMTP fails, nothing is saved so
      the admin keeps their text in the UI and can retry.
    - `status` drives the dashboard: NEW → REVIEWING → RESOLVED,
      or ARCHIVED to clear.
    """

    class Category(models.TextChoices):
        GENERAL = "general", "General Inquiry"
        FEEDBACK = "feedback", "Feedback"
        CONCERN = "concern", "Concern / Report"
        SUGGESTION = "suggestion", "Suggestion"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        NEW = "new", "New"
        REVIEWING = "reviewing", "Reviewing"
        RESOLVED = "resolved", "Resolved"
        ARCHIVED = "archived", "Archived"

    # --- Visitor-submitted content --------------------------------------
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.GENERAL,
        db_index=True,
    )
    subject = models.CharField(max_length=200, blank=True)
    message = models.TextField()
    contact_email = models.EmailField(blank=True, null=True)

    # --- Rate-limit fingerprint -----------------------------------------
    # SHA-256 hash of SECRET_KEY + IP. Never the raw IP.
    ip_hash = models.CharField(
        max_length=64,
        blank=True,
        db_index=True,
        help_text="Irreversible hash used only for rate limiting.",
    )

    # --- Admin-side state ------------------------------------------------
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )
    reply = models.TextField(
        blank=True,
        help_text=(
            "Admin reply. Emailed to contact_email when present; "
            "stored here regardless."
        ),
    )
    replied_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        "cms.AdminUser",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_queries",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    # --- Timestamps ------------------------------------------------------
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Anonymous Query"
        verbose_name_plural = "Anonymous Queries"
        indexes = [
            models.Index(fields=["status", "-created_at"]),
            # Composite index for the per-IP rate-limit lookup.
            models.Index(fields=["ip_hash", "-created_at"]),
        ]

    def __str__(self):
        return f"Query #{self.pk} — {self.get_category_display()}"

    @property
    def is_new(self):
        return self.status == self.Status.NEW

    @property
    def is_resolved(self):
        return self.status == self.Status.RESOLVED

    @property
    def has_reply_channel(self):
        return bool(self.contact_email)

    @property
    def is_replied(self):
        return bool(self.reply)

    def mark_reviewing(self, user=None):
        if self.status == self.Status.NEW:
            self.status = self.Status.REVIEWING
            if user is not None and not self.reviewed_by_id:
                self.reviewed_by = user
                self.reviewed_at = timezone.now()
            self.save(
                update_fields=[
                    "status",
                    "reviewed_by",
                    "reviewed_at",
                    "updated_at",
                ]
            )

    def mark_resolved(self, user=None):
        self.status = self.Status.RESOLVED
        if user is not None:
            self.reviewed_by = user
            self.reviewed_at = timezone.now()
        self.save(
            update_fields=[
                "status",
                "reviewed_by",
                "reviewed_at",
                "updated_at",
            ]
        )


# ============================================================
# TEAM MEMBERS
# ============================================================

class TeamMember(models.Model):
    """
    A member of the IKI team.

    Ordering: `display_order` first, then `role_category` (implicit in
    the ordering the admin gives — leadership gets 10, senior 20, etc.),
    then alphabetical. On the public page, members can also be filtered
    by `role_category`.
    """

    class RoleCategory(models.TextChoices):
        LEADERSHIP = "leadership", "Leadership"
        SENIOR = "senior", "Senior Staff"
        RESEARCH = "research", "Research Team"
        OPERATIONS = "operations", "Operations"
        SUPPORT = "support", "Support Staff"
        OTHER = "other", "Other"

    # --- Core -------------------------------------------------------
    full_name = models.CharField(max_length=200)
    position_title = models.CharField(
        max_length=200,
        blank=True,
        help_text="e.g. Research Director",
    )
    short_bio = models.CharField(
        max_length=300,
        blank=True,
        help_text="One-line summary shown on cards. Leave blank to hide.",
    )
    photo = models.ImageField(
        upload_to="team/",
        blank=True,
        null=True,
        help_text="Square or 4:3 image recommended, max 5 MB.",
    )

    # --- Organization / sorting -------------------------------------
    role_category = models.CharField(
        max_length=30,
        choices=RoleCategory.choices,
        default=RoleCategory.OTHER,
        db_index=True,
        help_text="Used to group team members on the public page.",
    )
    display_order = models.PositiveIntegerField(
        default=0,
        db_index=True,
        help_text=(
            "Lower numbers appear first. Use 10, 20, 30… so new members "
            "can be inserted later without renumbering."
        ),
    )

    # --- Areas of expertise / skills --------------------------------
    areas_of_expertise_items = models.JSONField(
        default=list,
        blank=True,
        help_text='List of expertise items: [{"text": "Public Health"}, ...]',
    )
    technical_skills_items = models.JSONField(
        default=list,
        blank=True,
        help_text='List of skills: [{"text": "SPSS"}, {"text": "R"}, ...]',
    )
    languages_items = models.JSONField(
        default=list,
        blank=True,
        help_text='List of languages: [{"text": "English"}, {"text": "Chichewa"}, ...]',
    )
    research_interests_items = models.JSONField(
        default=list,
        blank=True,
        help_text='List of research interests: [{"text": "..."}, ...]',
    )
    certifications_items = models.JSONField(
        default=list,
        blank=True,
        help_text='List of certifications or memberships: [{"text": "..."}, ...]',
    )
    awards_items = models.JSONField(
        default=list,
        blank=True,
        help_text='List of awards and honours: [{"text": "..."}, ...]',
    )

    # --- Education / experience / publications ----------------------
    education_items = models.JSONField(default=list, blank=True)
    relevant_experience = models.TextField(
        blank=True,
        help_text="Blank line separates paragraphs.",
    )
    publications_items = models.JSONField(default=list, blank=True)

    # --- Contact ----------------------------------------------------
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    location = models.CharField(
        max_length=200,
        blank=True,
        help_text="City or region the member is based in.",
    )

    # --- Socials ----------------------------------------------------
    facebook_username = models.CharField(max_length=150, blank=True)
    linkedin_username = models.CharField(max_length=150, blank=True)
    x_username = models.CharField(max_length=150, blank=True)

    # --- Include flags ----------------------------------------------
    include_areas_of_expertise = models.BooleanField(default=False)
    include_technical_skills = models.BooleanField(default=False)
    include_languages = models.BooleanField(default=False)
    include_research_interests = models.BooleanField(default=False)
    include_certifications = models.BooleanField(default=False)
    include_awards = models.BooleanField(default=False)
    include_education = models.BooleanField(default=False)
    include_experience = models.BooleanField(default=False)
    include_publications = models.BooleanField(default=False)
    include_email = models.BooleanField(default=False)
    include_phone = models.BooleanField(default=False)
    include_location = models.BooleanField(default=False)
    include_facebook = models.BooleanField(default=False)
    include_linkedin = models.BooleanField(default=False)
    include_x = models.BooleanField(default=False)

    # --- Visibility -------------------------------------------------
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "full_name"]
        verbose_name = "Team Member"
        verbose_name_plural = "Team Members"
        indexes = [
            models.Index(fields=["is_active", "display_order"]),
            models.Index(fields=["role_category", "display_order"]),
        ]

    def __str__(self):
        return self.full_name

# ============================================================
# CHARITY ACTIVITIES (public label: CSR)
# ============================================================

class CharityActivity(models.Model):
    """
    A charitable activity published by IKI (e.g. paying students' school fees,
    community support drives, food distribution).

    NOTE: the model name and table stay `CharityActivity` for backward
    compatibility, but the public-facing label is "CSR" — the routes are
    /csr and /dashboard/csr, and the API remains /api/charity/.
    """

    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        ONGOING = "ongoing", "Ongoing"
        COMPLETED = "completed", "Completed"

    class Category(models.TextChoices):
        EDUCATION = "education", "Education Support"
        COMMUNITY = "community", "Community Support"
        HEALTH = "health", "Health & Wellbeing"
        FOOD = "food", "Food & Nutrition"
        SHELTER = "shelter", "Shelter & Housing"
        OTHER = "other", "Other"

    title = models.CharField(max_length=200)
    description = models.TextField(
        blank=True,
        help_text="Blank line separates paragraphs.",
    )
    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.OTHER,
        db_index=True,
    )

    # Optional details — shown on the public site only when flagged.
    location = models.CharField(max_length=200, blank=True)
    activity_date = models.DateField(null=True, blank=True)
    beneficiaries = models.CharField(
        max_length=200,
        blank=True,
        help_text="e.g. '50 students', '120 households'",
    )

    include_location = models.BooleanField(default=False)
    include_date = models.BooleanField(default=False)
    include_beneficiaries = models.BooleanField(default=False)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ONGOING,
        db_index=True,
    )
    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "-activity_date", "-created_at"]
        verbose_name = "Charity Activity"
        verbose_name_plural = "Charity Activities"
        indexes = [
            models.Index(fields=["status", "-activity_date"]),
            models.Index(fields=["category"]),
        ]

    def __str__(self):
        return self.title


class CharityImage(models.Model):
    activity = models.ForeignKey(
        CharityActivity,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField(upload_to="charity/")
    caption = models.CharField(max_length=255, blank=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "id"]
        verbose_name = "Charity Image"
        verbose_name_plural = "Charity Images"

    def __str__(self):
        return f"{self.activity.title} — image {self.id}"


# ============================================================
# PUBLICATIONS
# ============================================================

class Publication(models.Model):
    """
    A publication — research report, policy brief, journal article, etc.

    Authors are stored as a structured list so they can be edited one at a
    time and rendered in APA 7th edition format:

        authors = [
            {"first_name": "James", "middle_name": "David",
             "last_name": "Mkandawire", "suffix": ""},
            ...
        ]

    The APA-formatted string is produced by `publication_views.format_authors_apa`
    on the fly (never stored) so the data can always be re-formatted.
    """

    class PubType(models.TextChoices):
        REPORT = "report", "Research Report"
        POLICY = "policy", "Policy Brief"
        JOURNAL = "journal", "Journal Article"
        WORKING = "working", "Working Paper"
        BOOK = "book", "Book / Chapter"
        OTHER = "other", "Other"

    title = models.CharField(max_length=300)

    authors = models.JSONField(
        default=list,
        blank=True,
        help_text=(
            "Ordered list of author objects: "
            "[{first_name, middle_name, last_name, suffix}]"
        ),
    )

    publication_type = models.CharField(
        max_length=20,
        choices=PubType.choices,
        default=PubType.REPORT,
        db_index=True,
    )

    abstract = models.TextField(
        blank=True,
        help_text="Blank line separates paragraphs.",
    )

    publication_year = models.PositiveIntegerField(
        null=True,
        blank=True,
        db_index=True,
    )
    publication_date = models.DateField(null=True, blank=True)

    file = models.FileField(
        upload_to="publications/",
        blank=True,
        null=True,
        help_text="PDF, DOC or DOCX, max 20 MB.",
    )
    external_url = models.URLField(
        blank=True,
        help_text="Link to external source if not uploaded here.",
    )
    cover_image = models.ImageField(
        upload_to="publications/covers/",
        blank=True,
        null=True,
        help_text="Optional cover thumbnail, max 5 MB.",
    )

    tags = models.CharField(
        max_length=300,
        blank=True,
        help_text="Comma-separated keywords.",
    )

    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = [
            "-featured",
            "-publication_year",
            "-publication_date",
            "-created_at",
        ]
        verbose_name = "Publication"
        verbose_name_plural = "Publications"
        indexes = [
            models.Index(fields=["publication_type", "-publication_year"]),
            models.Index(fields=["is_active", "-publication_year"]),
        ]

    def __str__(self):
        return self.title


# ============================================================
# RESEARCH PROJECTS
# ============================================================

class ResearchProject(models.Model):
    """
    A research project carried out by IKI.

    - `objectives`, `key_findings`, and `related_publications` are structured
      lists: [{"type": "bullet" | "number", "text": "..."}, ...]
    - `partners` is a list of strings (organization names).
    - Optional sections are gated by `include_*` flags so the public site can
      render only what has been marked for display.
    """

    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        ONGOING = "ongoing", "Ongoing"
        COMPLETED = "completed", "Completed"

    class ResearchArea(models.TextChoices):
        HEALTH = "health", "Health"
        EDUCATION = "education", "Education"
        AGRICULTURE = "agriculture", "Agriculture & Food Security"
        ECONOMIC = "economic", "Economic Development"
        SOCIAL = "social", "Social Protection"
        GOVERNANCE = "governance", "Governance & Policy"
        ENVIRONMENT = "environment", "Environment & Climate"
        DATA = "data", "Data & Statistics"
        OTHER = "other", "Other"

    title = models.CharField(max_length=300)
    project_code = models.CharField(
        max_length=100,
        blank=True,
        help_text="Optional internal project reference, e.g. IKI-2024-012.",
    )

    research_area = models.CharField(
        max_length=30,
        choices=ResearchArea.choices,
        default=ResearchArea.OTHER,
        db_index=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ONGOING,
        db_index=True,
    )

    description = models.TextField(
        blank=True,
        help_text="Blank line separates paragraphs.",
    )

    objectives = models.JSONField(default=list, blank=True)
    key_findings = models.JSONField(default=list, blank=True)
    methodology = models.TextField(blank=True)

    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    location = models.CharField(max_length=300, blank=True)
    funder = models.CharField(max_length=300, blank=True)
    lead_researcher = models.CharField(max_length=200, blank=True)
    partners = models.JSONField(default=list, blank=True)
    related_publications = models.JSONField(default=list, blank=True)

    cover_image = models.ImageField(
        upload_to="research/",
        blank=True,
        null=True,
        help_text="Hero image, max 5 MB.",
    )

    include_objectives = models.BooleanField(default=False)
    include_key_findings = models.BooleanField(default=False)
    include_methodology = models.BooleanField(default=False)
    include_timeline = models.BooleanField(default=False)
    include_location = models.BooleanField(default=False)
    include_funder = models.BooleanField(default=False)
    include_lead = models.BooleanField(default=False)
    include_partners = models.BooleanField(default=False)
    include_publications_refs = models.BooleanField(default=False)

    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = [
            "-featured",
            "-start_date",
            "-created_at",
        ]
        verbose_name = "Research Project"
        verbose_name_plural = "Research Projects"
        indexes = [
            models.Index(fields=["research_area", "status"]),
            models.Index(fields=["is_active", "-start_date"]),
        ]

    def __str__(self):
        return self.title


# ============================================================
# PARTNERS & COLLABORATORS
# ============================================================

class Partner(models.Model):
    """
    An organisation IKI works with — a partner, collaborator, funder, or donor.

    Shown on the public site with its logo, name and website link. Admin
    toggles `is_active` to hide it and `featured` to pin it to the top.
    """

    class PartnerType(models.TextChoices):
        PARTNER = "partner", "Partner"
        COLLABORATOR = "collaborator", "Collaborator"
        FUNDER = "funder", "Funder"
        DONOR = "donor", "Donor"
        OTHER = "other", "Other"

    name = models.CharField(max_length=200)
    partner_type = models.CharField(
        max_length=20,
        choices=PartnerType.choices,
        default=PartnerType.PARTNER,
        db_index=True,
    )

    logo = models.ImageField(
        upload_to="partners/logos/",
        blank=True,
        null=True,
        help_text="Square or 4:3 logo, max 5 MB.",
    )
    website_url = models.URLField(blank=True)
    description = models.TextField(
        blank=True,
        help_text="Short description of the partnership.",
    )
    country = models.CharField(max_length=100, blank=True)
    contact_email = models.EmailField(blank=True)

    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "display_order", "name"]
        verbose_name = "Partner"
        verbose_name_plural = "Partners"
        indexes = [
            models.Index(fields=["partner_type", "is_active"]),
            models.Index(fields=["is_active", "display_order"]),
        ]

    def __str__(self):
        return self.name


# ============================================================
# NEWSLETTERS
# ============================================================

class Newsletter(models.Model):
    """
    An organisation newsletter — a periodic bulletin sent to subscribers.

    A newsletter is a *draft* by default. Ticking `is_published` makes it
    visible on the public site and (if no date was supplied) stamps
    `published_at` with today. Untick to move it back to draft.

    The `file` field holds the PDF version; `content` holds the HTML/plain
    body for a web edition; `summary` is the short blurb shown in lists.
    """

    title = models.CharField(max_length=300)
    issue_number = models.CharField(
        max_length=100,
        blank=True,
        help_text="e.g. 'Issue 12' or 'Vol. 3 No. 4'.",
    )
    summary = models.TextField(
        blank=True,
        help_text="Short blurb shown in newsletter lists.",
    )
    content = models.TextField(
        blank=True,
        help_text="Full body text for the web edition. Blank line separates paragraphs.",
    )

    file = models.FileField(
        upload_to="newsletters/",
        blank=True,
        null=True,
        help_text="PDF, DOC or DOCX, max 20 MB.",
    )
    external_url = models.URLField(
        blank=True,
        help_text="Link to an external edition if not uploaded here.",
    )
    cover_image = models.ImageField(
        upload_to="newsletters/covers/",
        blank=True,
        null=True,
        help_text="Optional cover image, max 5 MB.",
    )

    published_at = models.DateField(
        null=True,
        blank=True,
        help_text="Date the newsletter is (or will be) shown as published.",
    )
    is_published = models.BooleanField(
        default=False,
        db_index=True,
        help_text="Tick to make this newsletter visible on the public site.",
    )

    featured = models.BooleanField(default=False)
    display_order = models.PositiveIntegerField(default=0)
    tags = models.CharField(
        max_length=300,
        blank=True,
        help_text="Comma-separated keywords.",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "-is_published", "-published_at", "-created_at"]
        verbose_name = "Newsletter"
        verbose_name_plural = "Newsletters"
        indexes = [
            models.Index(fields=["is_published", "-published_at"]),
        ]

    def __str__(self):
        return self.title


# ============================================================
# PHOTO GALLERY
# ============================================================

class Gallery(models.Model):
    """
    A photo album. Contains metadata (title, description, category, date,
    location, photographer) and a set of `GalleryImage` rows that can be
    reordered independently via `display_order`.
    """

    class Category(models.TextChoices):
        EVENTS = "events", "Events"
        FIELD = "field", "Field Work"
        RESEARCH = "research", "Research"
        TEAM = "team", "Team"
        CONFERENCE = "conference", "Conference"
        COMMUNITY = "community", "Community"
        TRAINING = "training", "Training"
        OTHER = "other", "Other"

    title = models.CharField(max_length=200)
    description = models.TextField(
        blank=True,
        help_text="Blank line separates paragraphs.",
    )
    cover_image = models.ImageField(
        upload_to="galleries/covers/",
        blank=True,
        null=True,
        help_text="Optional cover image, max 5 MB.",
    )

    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.OTHER,
        db_index=True,
    )

    event_date = models.DateField(null=True, blank=True)
    location = models.CharField(max_length=200, blank=True)
    photographer = models.CharField(
        max_length=200,
        blank=True,
        help_text="Credit line, e.g. 'Photo: John Banda'.",
    )
    tags = models.CharField(
        max_length=300,
        blank=True,
        help_text="Comma-separated keywords.",
    )

    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "display_order", "-event_date", "-created_at"]
        verbose_name = "Gallery"
        verbose_name_plural = "Galleries"
        indexes = [
            models.Index(fields=["is_active", "display_order"]),
            models.Index(fields=["category", "-event_date"]),
        ]

    def __str__(self):
        return self.title


class GalleryImage(models.Model):
    """
    A single photo inside a gallery. `display_order` controls its position
    within the gallery — the reorder endpoint rewrites all rows in one
    transaction so the order stays consistent.
    """

    gallery = models.ForeignKey(
        Gallery,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField(upload_to="galleries/photos/")
    caption = models.CharField(max_length=255, blank=True)
    alt_text = models.CharField(
        max_length=255,
        blank=True,
        help_text="Describe the photo for screen readers.",
    )
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "id"]
        verbose_name = "Gallery Image"
        verbose_name_plural = "Gallery Images"

    def __str__(self):
        return f"{self.gallery.title} — photo {self.id}"


# ============================================================
# NEWS & ACTIVITIES
# ============================================================

class NewsArticle(models.Model):
    """
    A news post, activity report, announcement, or event from the organisation.

    - `excerpt` is the short blurb shown in cards. If left blank, the
      serializer falls back to the first ~200 chars of `content`.
    - `published_at` is a date (not datetime) — auto-filled with today when
      `is_published` is first ticked without an explicit date.
    - `featured` pins an article to the top of the public list.
    """

    class Category(models.TextChoices):
        NEWS = "news", "News"
        ACTIVITY = "activity", "Activity"
        ANNOUNCEMENT = "announcement", "Announcement"
        EVENT = "event", "Event"
        OTHER = "other", "Other"

    title = models.CharField(max_length=300)
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.NEWS,
        db_index=True,
    )

    excerpt = models.TextField(
        blank=True,
        help_text="Short summary shown in cards and lists.",
    )
    content = models.TextField(
        blank=True,
        help_text="Full article body. Blank line separates paragraphs.",
    )

    cover_image = models.ImageField(
        upload_to="news/covers/",
        blank=True,
        null=True,
        help_text="Optional cover image, max 5 MB.",
    )

    author = models.CharField(max_length=200, blank=True)
    location = models.CharField(
        max_length=200,
        blank=True,
        help_text="Where the activity / event took place.",
    )
    event_date = models.DateField(
        null=True,
        blank=True,
        help_text="Date of the activity or event (if different from publish date).",
    )

    published_at = models.DateField(null=True, blank=True)
    is_published = models.BooleanField(default=False, db_index=True)
    featured = models.BooleanField(default=False)

    tags = models.CharField(
        max_length=300,
        blank=True,
        help_text="Comma-separated keywords.",
    )
    display_order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = [
            "-featured",
            "-is_published",
            "-published_at",
            "-created_at",
        ]
        verbose_name = "News Article"
        verbose_name_plural = "News Articles"
        indexes = [
            models.Index(fields=["is_published", "-published_at"]),
            models.Index(fields=["category", "-published_at"]),
        ]

    def __str__(self):
        return self.title


# ============================================================
# ABOUT PAGE (singleton)
# ============================================================

class AboutPage(models.Model):
    """
    The single About page record. Exactly one row exists — `pk` is forced
    to 1 on save, and `AboutPage.load()` auto-creates it on first access.

    `values` and `stats` are JSON lists so the frontend can render repeatable
    rows without a second model:

        values = [{"title": "...", "description": "..."}, ...]
        stats  = [{"value": "50+", "label": "Projects completed"}, ...]
    """

    # --- Hero ------------------------------------------------------------
    hero_title = models.CharField(max_length=200, default="About Us")
    hero_subtitle = models.CharField(max_length=300, blank=True)
    hero_image = models.ImageField(
        upload_to="about/hero/",
        blank=True,
        null=True,
        help_text="Hero banner image, max 5 MB.",
    )

    # --- Main content ----------------------------------------------------
    introduction = models.TextField(
        blank=True,
        help_text="Short intro paragraph under the hero.",
    )
    mission = models.TextField(
        blank=True,
        help_text="Mission statement.",
    )
    vision = models.TextField(
        blank=True,
        help_text="Vision statement.",
    )

    # --- Values (repeatable) --------------------------------------------
    values = models.JSONField(
        default=list,
        blank=True,
        help_text='List of {"title": str, "description": str} objects.',
    )

    # --- Story -----------------------------------------------------------
    story = models.TextField(
        blank=True,
        help_text="History / background of the organisation.",
    )
    founded_year = models.PositiveIntegerField(null=True, blank=True)

    # --- Impact stats (repeatable) --------------------------------------
    stats = models.JSONField(
        default=list,
        blank=True,
        help_text='List of {"value": str, "label": str} objects.',
    )

    # --- Contact ---------------------------------------------------------
    location = models.CharField(max_length=200, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)

    # --- Social links ----------------------------------------------------
    facebook_url = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)
    x_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "About Page"
        verbose_name_plural = "About Page"

    def save(self, *args, **kwargs):
        # Enforce singleton — always pk=1.
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        """Return the singleton, creating it if it doesn't exist yet."""
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return "About Page"


# ============================================================
# SERVICES
# ============================================================

class Service(models.Model):
    """
    A service offered by the organisation.

    - `icon` is a short key ("research", "training", "advisory", …) that
      the frontend maps to a Bootstrap icon / SVG on the public site.
    - `features` is a structured list so it can be edited one item at a
      time:  [{"text": "..."}, ...]
    - `featured` pins the service to the top of the public list and adds
      a subtle red accent on the admin card.
    """

    class Category(models.TextChoices):
        RESEARCH = "research", "Research & Analysis"
        TRAINING = "training", "Training & Capacity Building"
        ADVISORY = "advisory", "Advisory & Consulting"
        POLICY = "policy", "Policy Development"
        DATA = "data", "Data & Statistics"
        COMMUNITY = "community", "Community Services"
        HEALTH = "health", "Health Services"
        OTHER = "other", "Other"

    title = models.CharField(max_length=200)

    summary = models.TextField(
        blank=True,
        help_text="Short blurb shown in service cards.",
    )
    description = models.TextField(
        blank=True,
        help_text="Full description. Blank line separates paragraphs.",
    )

    icon = models.CharField(
        max_length=50,
        default="research",
        help_text="Icon key — research, training, advisory, policy, data, "
                  "community, health, partnership, innovation, other.",
    )

    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.OTHER,
        db_index=True,
    )

    cover_image = models.ImageField(
        upload_to="services/",
        blank=True,
        null=True,
        help_text="Optional cover image, max 5 MB.",
    )

    features = models.JSONField(
        default=list,
        blank=True,
        help_text='List of feature items: [{"text": "..."}, ...]',
    )

    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

    tags = models.CharField(
        max_length=300,
        blank=True,
        help_text="Comma-separated keywords.",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "display_order", "title"]
        verbose_name = "Service"
        verbose_name_plural = "Services"
        indexes = [
            models.Index(fields=["is_active", "display_order"]),
            models.Index(fields=["category"]),
        ]

    def __str__(self):
        return self.title


# ============================================================
# CAREERS (Job Positions + Applications)
# ============================================================

class JobPosition(models.Model):
    """
    A job opening at the organisation.
    ...
    """

    class EmploymentType(models.TextChoices):
        FULL_TIME = "full_time", "Full Time"
        PART_TIME = "part_time", "Part Time"
        CONTRACT = "contract", "Contract"
        INTERNSHIP = "internship", "Internship"
        VOLUNTEER = "volunteer", "Volunteer"
        CONSULTANT = "consultant", "Consultant"

    class Department(models.TextChoices):
        RESEARCH = "research", "Research"
        PROGRAMS = "programs", "Programs"
        OPERATIONS = "operations", "Operations"
        FINANCE = "finance", "Finance"
        ADMIN = "admin", "Administration"
        COMMUNICATIONS = "communications", "Communications"
        IT = "it", "IT"
        OTHER = "other", "Other"

    title = models.CharField(max_length=200)
    department = models.CharField(
        max_length=30,
        choices=Department.choices,
        default=Department.OTHER,
        db_index=True,
    )
    employment_type = models.CharField(
        max_length=20,
        choices=EmploymentType.choices,
        default=EmploymentType.FULL_TIME,
        db_index=True,
    )
    location = models.CharField(max_length=200, blank=True)

    positions_available = models.PositiveIntegerField(default=1)

    summary = models.TextField(
        blank=True,
        help_text="Short blurb shown in job cards.",
    )
    description = models.TextField(
        blank=True,
        help_text="Full description. Blank line separates paragraphs.",
    )

    responsibilities = models.JSONField(
        default=list,
        blank=True,
        help_text='List of responsibility items: [{"text": "..."}, ...]',
    )
    requirements = models.JSONField(
        default=list,
        blank=True,
        help_text='List of requirement items: [{"text": "..."}, ...]',
    )
    nice_to_have = models.JSONField(
        default=list,
        blank=True,
        help_text='Optional bonus qualifications.',
    )

    salary_range = models.CharField(
        max_length=100,
        blank=True,
        help_text="e.g. 'Negotiable' or 'MK 500,000 – 800,000 / month'.",
    )
    closing_date = models.DateField(null=True, blank=True)

    how_to_apply = models.TextField(
        blank=True,
        help_text="Instructions on how to apply. Leave blank for the default.",
    )
    contact_email = models.EmailField(blank=True)

    # NEW: where applications for this role should be emailed.
    # If left blank, the system falls back to settings.CAREERS_APPLICATION_EMAIL,
    # then contact_email, then DEFAULT_FROM_EMAIL.
    application_email = models.EmailField(
        blank=True,
        help_text=(
            "Email address that receives applications for this role. "
            "Leave blank to use the default configured careers email."
        ),
    )

    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(
        default=True,
        db_index=True,
        help_text="Tick to list this role on the public Careers page.",
    )
    display_order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "display_order", "-created_at"]
        verbose_name = "Job Position"
        verbose_name_plural = "Job Positions"
        indexes = [
            models.Index(fields=["is_active", "-created_at"]),
            models.Index(fields=["department", "employment_type"]),
        ]

    def __str__(self):
        return self.title


class JobApplication(models.Model):
    """
    An application submitted through the public Careers page for a JobPosition.

    Stores applicant details, CV and optional cover letter file, plus the
    applicant's typed cover letter. Admin can view applications in the
    dashboard and change status.
    """

    class Status(models.TextChoices):
        NEW = "new", "New"
        REVIEWED = "reviewed", "Reviewed"
        SHORTLISTED = "shortlisted", "Shortlisted"
        REJECTED = "rejected", "Rejected"
        HIRED = "hired", "Hired"

    job = models.ForeignKey(
        JobPosition,
        on_delete=models.CASCADE,
        related_name="applications",
    )

    full_name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=50, blank=True)

    cover_letter = models.TextField(
        blank=True,
        help_text="Typed cover letter from the applicant.",
    )
    cv_file = models.FileField(
        upload_to="careers/cvs/",
        help_text="Applicant CV (PDF, DOC or DOCX).",
    )
    cover_letter_file = models.FileField(
        upload_to="careers/cover_letters/",
        blank=True,
        null=True,
        help_text="Optional attached cover letter file.",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Job Application"
        verbose_name_plural = "Job Applications"
        indexes = [
            models.Index(fields=["job", "-created_at"]),
            models.Index(fields=["status", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.full_name} — {self.job.title}"
    
# ============================================================
# NEWSLETTER SUBSCRIBERS
# ============================================================

class NewsletterSubscriber(models.Model):
    """
    A public visitor who subscribed to the IKI newsletter from the
    website footer. Emails are stored lowercased and unique so the
    subscribe endpoint is idempotent — subscribing twice just
    reactivates the same record.
    """

    email = models.EmailField(unique=True, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    unsubscribe_token = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )

    subscribed_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-subscribed_at"]
        verbose_name = "Newsletter Subscriber"
        verbose_name_plural = "Newsletter Subscribers"
        indexes = [
            models.Index(fields=["is_active", "-subscribed_at"]),
        ]

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        self.email = self.email.lower().strip()
        super().save(*args, **kwargs)