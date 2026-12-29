"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiFetch, mediaUrl } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmModal";

// ---------- types ----------
type ListItem = { type: "bullet" | "number"; text: string };
type SimpleItem = { text: string };

type RoleCategory =
  | "leadership"
  | "senior"
  | "research"
  | "operations"
  | "support"
  | "other";

const ROLE_CATEGORIES: { value: RoleCategory; label: string }[] = [
  { value: "leadership", label: "Leadership" },
  { value: "senior", label: "Senior Staff" },
  { value: "research", label: "Research Team" },
  { value: "operations", label: "Operations" },
  { value: "support", label: "Support Staff" },
  { value: "other", label: "Other" },
];

type TeamMember = {
  id: number;
  full_name: string;
  position_title: string;
  short_bio: string;
  photo: string | null;

  role_category: RoleCategory;
  role_category_display: string;
  display_order: number;

  areas_of_expertise_items: SimpleItem[];
  technical_skills_items: SimpleItem[];
  languages_items: SimpleItem[];
  research_interests_items: SimpleItem[];
  certifications_items: SimpleItem[];
  awards_items: SimpleItem[];

  education_items: ListItem[];
  relevant_experience: string;
  publications_items: ListItem[];

  email: string;
  phone: string;
  location: string;

  facebook_username: string;
  linkedin_username: string;
  x_username: string;
  facebook_url: string;
  linkedin_url: string;
  x_url: string;

  include_areas_of_expertise: boolean;
  include_technical_skills: boolean;
  include_languages: boolean;
  include_research_interests: boolean;
  include_certifications: boolean;
  include_awards: boolean;
  include_education: boolean;
  include_experience: boolean;
  include_publications: boolean;
  include_email: boolean;
  include_phone: boolean;
  include_location: boolean;
  include_facebook: boolean;
  include_linkedin: boolean;
  include_x: boolean;

  is_active: boolean;
  created_at: string;
};

type FormState = {
  full_name: string;
  position_title: string;
  short_bio: string;

  role_category: RoleCategory;
  display_order: string;

  areas_of_expertise_items: SimpleItem[];
  technical_skills_items: SimpleItem[];
  languages_items: SimpleItem[];
  research_interests_items: SimpleItem[];
  certifications_items: SimpleItem[];
  awards_items: SimpleItem[];

  education_items: ListItem[];
  relevant_experience: string;
  publications_items: ListItem[];

  email: string;
  phone: string;
  location: string;

  facebook_username: string;
  linkedin_username: string;
  x_username: string;

  include_areas_of_expertise: boolean;
  include_technical_skills: boolean;
  include_languages: boolean;
  include_research_interests: boolean;
  include_certifications: boolean;
  include_awards: boolean;
  include_education: boolean;
  include_experience: boolean;
  include_publications: boolean;
  include_email: boolean;
  include_phone: boolean;
  include_location: boolean;
  include_facebook: boolean;
  include_linkedin: boolean;
  include_x: boolean;

  is_active: boolean;
};

const EMPTY_FORM: FormState = {
  full_name: "",
  position_title: "",
  short_bio: "",
  role_category: "other",
  display_order: "0",
  areas_of_expertise_items: [],
  technical_skills_items: [],
  languages_items: [],
  research_interests_items: [],
  certifications_items: [],
  awards_items: [],
  education_items: [],
  relevant_experience: "",
  publications_items: [],
  email: "",
  phone: "",
  location: "",
  facebook_username: "",
  linkedin_username: "",
  x_username: "",
  include_areas_of_expertise: false,
  include_technical_skills: false,
  include_languages: false,
  include_research_interests: false,
  include_certifications: false,
  include_awards: false,
  include_education: false,
  include_experience: false,
  include_publications: false,
  include_email: false,
  include_phone: false,
  include_location: false,
  include_facebook: false,
  include_linkedin: false,
  include_x: false,
  is_active: true,
};

const SOCIAL_BASES = {
  facebook: "https://facebook.com/",
  linkedin: "https://linkedin.com/in/",
  x: "https://x.com/",
};

type StatusFilter = "all" | "active" | "inactive";
type SectionFilter =
  | "all"
  | "education"
  | "experience"
  | "publications"
  | "expertise"
  | "skills"
  | "socials"
  | "none";

// ============================================================
// PAGE
// ============================================================

export default function TeamPage() {
  const confirm = useConfirm();

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>("all");

  // ---------- load ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      try {
        const data = await apiFetch<TeamMember[]>("/api/team/");
        if (!cancelled) setMembers(data);
      } catch {
        if (!cancelled) setMembers([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ---------- derived ----------
  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter === "active" && !m.is_active) return false;
      if (statusFilter === "inactive" && m.is_active) return false;

      const hasEducation =
        m.include_education && m.education_items.length > 0;
      const hasExperience =
        m.include_experience && m.relevant_experience.trim().length > 0;
      const hasPublications =
        m.include_publications && m.publications_items.length > 0;
      const hasExpertise =
        m.include_areas_of_expertise &&
        m.areas_of_expertise_items.length > 0;
      const hasSkills =
        m.include_technical_skills && m.technical_skills_items.length > 0;
      const hasSocials =
        (m.include_facebook && m.facebook_url) ||
        (m.include_linkedin && m.linkedin_url) ||
        (m.include_x && m.x_url);

      if (sectionFilter === "education" && !hasEducation) return false;
      if (sectionFilter === "experience" && !hasExperience) return false;
      if (sectionFilter === "publications" && !hasPublications) return false;
      if (sectionFilter === "expertise" && !hasExpertise) return false;
      if (sectionFilter === "skills" && !hasSkills) return false;
      if (sectionFilter === "socials" && !hasSocials) return false;
      if (sectionFilter === "none") {
        if (
          hasEducation ||
          hasExperience ||
          hasPublications ||
          hasExpertise ||
          hasSkills ||
          hasSocials
        ) {
          return false;
        }
      }

      if (!q) return true;
      const haystack = [
        m.full_name,
        m.position_title,
        m.short_bio,
        m.relevant_experience,
        m.location,
        m.role_category_display,
        ...m.education_items.map((i) => i.text),
        ...m.publications_items.map((i) => i.text),
        ...m.areas_of_expertise_items.map((i) => i.text),
        ...m.technical_skills_items.map((i) => i.text),
        ...m.languages_items.map((i) => i.text),
        m.facebook_username,
        m.linkedin_username,
        m.x_username,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [members, search, statusFilter, sectionFilter]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    sectionFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setSectionFilter("all");
  }

  // ---------- form open/close ----------
  function scrollToForm() {
    document
      .getElementById("team-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setPhotoFile(null);
    setPhotoPreview(null);
    setRemovePhoto(false);
    setError(null);
    setFormOpen(true);
    scrollToForm();
  }

  function openEdit(m: TeamMember) {
    setEditing(m);
    setForm({
      full_name: m.full_name,
      position_title: m.position_title || "",
      short_bio: m.short_bio || "",
      role_category: m.role_category || "other",
      display_order: String(m.display_order ?? 0),
      areas_of_expertise_items: m.areas_of_expertise_items || [],
      technical_skills_items: m.technical_skills_items || [],
      languages_items: m.languages_items || [],
      research_interests_items: m.research_interests_items || [],
      certifications_items: m.certifications_items || [],
      awards_items: m.awards_items || [],
      education_items: m.education_items || [],
      relevant_experience: m.relevant_experience || "",
      publications_items: m.publications_items || [],
      email: m.email || "",
      phone: m.phone || "",
      location: m.location || "",
      facebook_username: m.facebook_username || "",
      linkedin_username: m.linkedin_username || "",
      x_username: m.x_username || "",
      include_areas_of_expertise: m.include_areas_of_expertise,
      include_technical_skills: m.include_technical_skills,
      include_languages: m.include_languages,
      include_research_interests: m.include_research_interests,
      include_certifications: m.include_certifications,
      include_awards: m.include_awards,
      include_education: m.include_education,
      include_experience: m.include_experience,
      include_publications: m.include_publications,
      include_email: m.include_email,
      include_phone: m.include_phone,
      include_location: m.include_location,
      include_facebook: m.include_facebook,
      include_linkedin: m.include_linkedin,
      include_x: m.include_x,
      is_active: m.is_active,
    });
    setPhotoFile(null);
    setPhotoPreview(mediaUrl(m.photo));
    setRemovePhoto(false);
    setError(null);
    setFormOpen(true);
    scrollToForm();
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setPhotoFile(null);
    setPhotoPreview(null);
    setRemovePhoto(false);
    setError(null);
  }

  // ---------- photo ----------
  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    setRemovePhoto(false);
    if (photoPreview && photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoPreview(
      file ? URL.createObjectURL(file) : mediaUrl(editing?.photo) ?? null
    );
  }

  function clearPhoto() {
    setPhotoFile(null);
    setRemovePhoto(true);
    if (photoPreview && photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoPreview(null);
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // ---------- submit ----------
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.full_name.trim()) {
      setError("Full name is required.");
      return;
    }

    const fd = new FormData();
    fd.append("full_name", form.full_name.trim());
    fd.append("position_title", form.position_title.trim());
    fd.append("short_bio", form.short_bio.trim());
    fd.append("role_category", form.role_category);
    fd.append("display_order", form.display_order || "0");

    fd.append(
      "areas_of_expertise_items",
      JSON.stringify(form.areas_of_expertise_items)
    );
    fd.append(
      "technical_skills_items",
      JSON.stringify(form.technical_skills_items)
    );
    fd.append("languages_items", JSON.stringify(form.languages_items));
    fd.append(
      "research_interests_items",
      JSON.stringify(form.research_interests_items)
    );
    fd.append(
      "certifications_items",
      JSON.stringify(form.certifications_items)
    );
    fd.append("awards_items", JSON.stringify(form.awards_items));

    fd.append("relevant_experience", form.relevant_experience);
    fd.append("education_items", JSON.stringify(form.education_items));
    fd.append("publications_items", JSON.stringify(form.publications_items));

    fd.append("email", form.email.trim());
    fd.append("phone", form.phone.trim());
    fd.append("location", form.location.trim());

    fd.append("facebook_username", form.facebook_username.trim());
    fd.append("linkedin_username", form.linkedin_username.trim());
    fd.append("x_username", form.x_username.trim());

    const flags: Array<keyof FormState> = [
      "include_areas_of_expertise",
      "include_technical_skills",
      "include_languages",
      "include_research_interests",
      "include_certifications",
      "include_awards",
      "include_education",
      "include_experience",
      "include_publications",
      "include_email",
      "include_phone",
      "include_location",
      "include_facebook",
      "include_linkedin",
      "include_x",
      "is_active",
    ];
    for (const f of flags) {
      fd.append(f, form[f] ? "true" : "false");
    }

    if (photoFile) fd.append("photo", photoFile);
    if (removePhoto) fd.append("remove_photo", "true");

    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/team/${editing.id}/`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        await apiFetch("/api/team/", { method: "POST", body: fd });
      }
      closeForm();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSubmitting(false);
    }
  }

  // ---------- delete ----------
  async function handleDelete(m: TeamMember) {
    const ok = await confirm({
      title: "Delete team member?",
      message: `${m.full_name} will be permanently removed. This cannot be undone.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/team/${m.id}/`, { method: "DELETE" });
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  // ============================================================
  // render
  // ============================================================
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#003B7A] dark:text-blue-300">
            Our Team
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Add and manage team members shown on the public site.
          </p>
        </div>
        {!formOpen && (
          <button
            onClick={openCreate}
            className="w-full rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] sm:w-auto sm:py-2"
          >
            + Add Team Member
          </button>
        )}
      </div>

      {/* ---------- Form ---------- */}
      {formOpen && (
        <form
          id="team-form"
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#003B7A] dark:text-blue-300">
              {editing ? "Edit team member" : "New team member"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>

          {/* Photo */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Photo
            </label>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoPreview}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">
                    No photo
                  </div>
                )}
                {submitting && photoFile && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <svg
                      className="h-6 w-6 animate-spin text-white"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-90"
                        fill="currentColor"
                        d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
                      />
                    </svg>
                  </div>
                )}
              </div>
              <div className="w-full space-y-2 sm:w-auto">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  disabled={submitting}
                  className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#003B7A] file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-[#002a57] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                />
                {photoPreview && (
                  <button
                    type="button"
                    onClick={clearPhoto}
                    disabled={submitting}
                    className="text-xs font-medium text-[#b91c1c] hover:underline"
                  >
                    Remove photo
                  </button>
                )}
                <p className="text-[11px] text-slate-400">
                  Max 5 MB. Image only.
                </p>
              </div>
            </div>
          </div>

          {/* Name + Title */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Full name <span className="text-[#E31E24]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setField("full_name", e.target.value)}
                disabled={submitting}
                placeholder="James Mkandawire"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Position / Title{" "}
                <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={form.position_title}
                onChange={(e) => setField("position_title", e.target.value)}
                disabled={submitting}
                placeholder="Research Director"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Short bio */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Short bio{" "}
              <span className="text-slate-400">(one-line tagline, optional)</span>
            </label>
            <input
              type="text"
              value={form.short_bio}
              onChange={(e) => setField("short_bio", e.target.value)}
              disabled={submitting}
              maxLength={300}
              placeholder="Public health researcher with 15 years of field experience"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Shown on cards and in the profile header. {form.short_bio.length}/300
            </p>
          </div>

          {/* Role category + Display order */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Role category
              </label>
              <select
                value={form.role_category}
                onChange={(e) =>
                  setField("role_category", e.target.value as RoleCategory)
                }
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {ROLE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-400">
                Used for the filter chips on the public page.
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Display order
              </label>
              <input
                type="number"
                min={0}
                step={10}
                value={form.display_order}
                onChange={(e) =>
                  setField("display_order", e.target.value)
                }
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Lower = appears first. Use 10, 20, 30… to leave room for later inserts.
              </p>
            </div>
          </div>

          {/* Areas of expertise */}
          <FieldBlock
            label="Areas of expertise"
            checked={form.include_areas_of_expertise}
            onToggle={() =>
              setField(
                "include_areas_of_expertise",
                !form.include_areas_of_expertise
              )
            }
            disabled={submitting}
          >
            <SimpleListBuilder
              items={form.areas_of_expertise_items}
              onChange={(items) =>
                setField("areas_of_expertise_items", items)
              }
              disabled={submitting}
              placeholder="e.g. Public Health, Monitoring & Evaluation"
            />
          </FieldBlock>

          {/* Technical skills */}
          <FieldBlock
            label="Technical skills"
            checked={form.include_technical_skills}
            onToggle={() =>
              setField(
                "include_technical_skills",
                !form.include_technical_skills
              )
            }
            disabled={submitting}
          >
            <SimpleListBuilder
              items={form.technical_skills_items}
              onChange={(items) =>
                setField("technical_skills_items", items)
              }
              disabled={submitting}
              placeholder="e.g. SPSS, R, Python, Power BI"
            />
          </FieldBlock>

          {/* Languages */}
          <FieldBlock
            label="Languages"
            checked={form.include_languages}
            onToggle={() =>
              setField("include_languages", !form.include_languages)
            }
            disabled={submitting}
          >
            <SimpleListBuilder
              items={form.languages_items}
              onChange={(items) => setField("languages_items", items)}
              disabled={submitting}
              placeholder="e.g. English, Chichewa, Tumbuka"
            />
          </FieldBlock>

          {/* Research interests */}
          <FieldBlock
            label="Research interests"
            checked={form.include_research_interests}
            onToggle={() =>
              setField(
                "include_research_interests",
                !form.include_research_interests
              )
            }
            disabled={submitting}
          >
            <SimpleListBuilder
              items={form.research_interests_items}
              onChange={(items) =>
                setField("research_interests_items", items)
              }
              disabled={submitting}
              placeholder="e.g. Health systems strengthening, Maternal health"
            />
          </FieldBlock>

          {/* Certifications */}
          <FieldBlock
            label="Certifications & memberships"
            checked={form.include_certifications}
            onToggle={() =>
              setField(
                "include_certifications",
                !form.include_certifications
              )
            }
            disabled={submitting}
          >
            <SimpleListBuilder
              items={form.certifications_items}
              onChange={(items) =>
                setField("certifications_items", items)
              }
              disabled={submitting}
              placeholder="e.g. M&E Professional Certification, 2019"
            />
          </FieldBlock>

          {/* Awards */}
          <FieldBlock
            label="Awards & honours"
            checked={form.include_awards}
            onToggle={() => setField("include_awards", !form.include_awards)}
            disabled={submitting}
          >
            <SimpleListBuilder
              items={form.awards_items}
              onChange={(items) => setField("awards_items", items)}
              disabled={submitting}
              placeholder="e.g. Best Research Paper Award, 2022"
            />
          </FieldBlock>

          {/* Education */}
          <FieldBlock
            label="Education"
            checked={form.include_education}
            onToggle={() =>
              setField("include_education", !form.include_education)
            }
            disabled={submitting}
          >
            <ListBuilder
              items={form.education_items}
              onChange={(items) => setField("education_items", items)}
              disabled={submitting}
              placeholder="e.g. PhD in Public Health, University of Malawi, 2010"
            />
          </FieldBlock>

          {/* Bio */}
          <FieldBlock
            label="Relevant Experience / Bio"
            checked={form.include_experience}
            onToggle={() =>
              setField("include_experience", !form.include_experience)
            }
            disabled={submitting}
          >
            <textarea
              rows={6}
              value={form.relevant_experience}
              onChange={(e) =>
                setField("relevant_experience", e.target.value)
              }
              disabled={submitting}
              placeholder="Write a biography. Leave a blank line between paragraphs."
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Tip: leave a blank line between paragraphs — they will render as
              separate blocks.
            </p>
          </FieldBlock>

          {/* Publications */}
          <FieldBlock
            label="Publications"
            checked={form.include_publications}
            onToggle={() =>
              setField("include_publications", !form.include_publications)
            }
            disabled={submitting}
          >
            <ListBuilder
              items={form.publications_items}
              onChange={(items) => setField("publications_items", items)}
              disabled={submitting}
              placeholder="e.g. Mkandawire J. et al. (2023). Title. Journal."
            />
          </FieldBlock>

          {/* Contact info */}
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Contact
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldBlock
                label="Email"
                checked={form.include_email}
                onToggle={() =>
                  setField("include_email", !form.include_email)
                }
                disabled={submitting}
              >
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  disabled={submitting}
                  placeholder="name@investinknowledge.mw"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </FieldBlock>

              <FieldBlock
                label="Phone"
                checked={form.include_phone}
                onToggle={() =>
                  setField("include_phone", !form.include_phone)
                }
                disabled={submitting}
              >
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  disabled={submitting}
                  placeholder="+265 (0) 888 000 000"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </FieldBlock>

              <div className="sm:col-span-2">
                <FieldBlock
                  label="Location"
                  checked={form.include_location}
                  onToggle={() =>
                    setField("include_location", !form.include_location)
                  }
                  disabled={submitting}
                >
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setField("location", e.target.value)}
                    disabled={submitting}
                    placeholder="Zomba, Malawi"
                    className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </FieldBlock>
              </div>
            </div>
          </div>

          {/* Facebook */}
          <FieldBlock
            label="Facebook"
            checked={form.include_facebook}
            onToggle={() =>
              setField("include_facebook", !form.include_facebook)
            }
            disabled={submitting}
          >
            <SocialInput
              platform="facebook"
              value={form.facebook_username}
              onChange={(v) => setField("facebook_username", v)}
              disabled={submitting}
              placeholder="james.mkandawire"
            />
          </FieldBlock>

          {/* LinkedIn */}
          <FieldBlock
            label="LinkedIn"
            checked={form.include_linkedin}
            onToggle={() =>
              setField("include_linkedin", !form.include_linkedin)
            }
            disabled={submitting}
          >
            <SocialInput
              platform="linkedin"
              value={form.linkedin_username}
              onChange={(v) => setField("linkedin_username", v)}
              disabled={submitting}
              placeholder="james-mkandawire"
            />
          </FieldBlock>

          {/* X */}
          <FieldBlock
            label="X (Twitter)"
            checked={form.include_x}
            onToggle={() => setField("include_x", !form.include_x)}
            disabled={submitting}
          >
            <SocialInput
              platform="x"
              value={form.x_username}
              onChange={(v) => setField("x_username", v)}
              disabled={submitting}
              placeholder="jamesm"
            />
          </FieldBlock>

          {/* Active */}
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setField("is_active", e.target.checked)}
              disabled={submitting}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0072CE] dark:border-slate-600"
            />
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Show on public website
              </p>
              <p className="text-[11px] text-slate-400">
                Uncheck to hide this member from visitors without deleting the
                record.
              </p>
            </div>
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-3 py-2 text-xs text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeForm}
              disabled={submitting}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 sm:w-auto sm:py-2 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto sm:py-2"
            >
              {submitting && (
                <svg
                  className="h-4 w-4 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-90"
                    fill="currentColor"
                    d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
                  />
                </svg>
              )}
              {submitting
                ? photoFile
                  ? "Uploading…"
                  : "Saving…"
                : editing
                  ? "Save changes"
                  : "Add team member"}
            </button>
          </div>
        </form>
      )}

      {/* ---------- Search + Filter ---------- */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <circle cx="11" cy="11" r="7" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m20 20-3.5-3.5"
                />
              </svg>
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, title, expertise, skills…"
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StatusFilter)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              value={sectionFilter}
              onChange={(e) =>
                setSectionFilter(e.target.value as SectionFilter)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All sections</option>
              <option value="education">Has education</option>
              <option value="experience">Has bio</option>
              <option value="publications">Has publications</option>
              <option value="expertise">Has expertise</option>
              <option value="skills">Has skills</option>
              <option value="socials">Has social links</option>
              <option value="none">No content</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 sm:col-span-1 sm:w-auto dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {!loading && members.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Showing{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {filteredMembers.length}
            </strong>{" "}
            of {members.length} team member
            {members.length === 1 ? "" : "s"}
          </p>
        )}
      </div>

      {/* ---------- Content ---------- */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading…
          </p>
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No team members yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &quot;Add Team Member&quot; to create the first profile.
          </p>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No team members match your filters.
          </p>
          <button
            onClick={clearFilters}
            className="mt-3 text-xs font-medium text-[#0072CE] hover:underline dark:text-blue-400"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table (md+) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 w-16">#</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Sections</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredMembers.map((m) => (
                    <MemberRow
                      key={m.id}
                      member={m}
                      onEdit={() => openEdit(m)}
                      onDelete={() => handleDelete(m)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filteredMembers.map((m) => (
              <MemberMobileCard
                key={m.id}
                member={m}
                onEdit={() => openEdit(m)}
                onDelete={() => handleDelete(m)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================
// Desktop MemberRow
// ============================================================

function MemberRow({
  member,
  onEdit,
  onDelete,
}: {
  member: TeamMember;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const photoSrc = mediaUrl(member.photo);
  const badges = getBadges(member);

  return (
    <tr className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td className="px-4 py-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
        {member.display_order}
      </td>

      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-2 ring-slate-100 dark:bg-slate-800 dark:ring-slate-800">
            {photoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoSrc}
                alt={member.full_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-400 dark:text-slate-500">
                {member.full_name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900 dark:text-slate-100">
              {member.full_name}
            </p>
            {member.position_title && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {member.position_title}
              </p>
            )}
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {member.role_category_display}
        </span>
      </td>

      <td className="px-4 py-3">
        {badges.length === 0 ? (
          <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {badges.map((b) => (
              <span
                key={b.label}
                title={b.title}
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${b.color}`}
              >
                {b.label}
              </span>
            ))}
          </div>
        )}
      </td>

      <td className="px-4 py-3">
        <StatusPill active={member.is_active} />
      </td>

      <td className="px-4 py-3 text-right">
        <div className="flex justify-end gap-1">
          <button
            onClick={onEdit}
            aria-label={`Edit ${member.full_name}`}
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            aria-label={`Delete ${member.full_name}`}
            className="rounded-md border border-[#E31E24]/30 px-2.5 py-1 text-xs font-medium text-[#b91c1c] transition hover:bg-[#E31E24]/5 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

// ============================================================
// Mobile MemberCard
// ============================================================

function MemberMobileCard({
  member,
  onEdit,
  onDelete,
}: {
  member: TeamMember;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const photoSrc = mediaUrl(member.photo);
  const badges = getBadges(member);

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3 p-4">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-2 ring-slate-100 dark:bg-slate-800 dark:ring-slate-800">
          {photoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoSrc}
              alt={member.full_name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-base font-semibold text-slate-400 dark:text-slate-500">
              {member.full_name.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
              {member.full_name}
            </h3>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              #{member.display_order}
            </span>
          </div>
          {member.position_title && (
            <p className="truncate text-xs font-medium uppercase tracking-wide text-[#E31E24]">
              {member.position_title}
            </p>
          )}
          <div className="mt-1.5 flex items-center gap-2">
            <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {member.role_category_display}
            </span>
            <StatusPill active={member.is_active} size="xs" />
          </div>
        </div>
      </div>

      {badges.length > 0 && (
        <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Content
          </p>
          <div className="flex flex-wrap gap-1">
            {badges.map((b) => (
              <span
                key={b.label}
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${b.color}`}
              >
                {b.label}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2 border-t border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/50">
        <button
          onClick={onEdit}
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Edit
        </button>
        <button
          onClick={onDelete}
          className="flex-1 rounded-lg border border-[#E31E24]/30 bg-white px-3 py-2 text-xs font-medium text-[#b91c1c] transition hover:bg-[#E31E24]/5 active:scale-[0.98] dark:border-red-500/40 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30"
        >
          Delete
        </button>
      </div>
    </article>
  );
}

// ============================================================
// Shared helpers
// ============================================================

function getBadges(member: TeamMember) {
  const badges: { label: string; color: string; title: string }[] = [];

  if (
    member.include_areas_of_expertise &&
    member.areas_of_expertise_items.length > 0
  ) {
    badges.push({
      label: `Expertise (${member.areas_of_expertise_items.length})`,
      color:
        "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
      title: member.areas_of_expertise_items.map((i) => i.text).join("\n"),
    });
  }
  if (
    member.include_technical_skills &&
    member.technical_skills_items.length > 0
  ) {
    badges.push({
      label: `Skills (${member.technical_skills_items.length})`,
      color:
        "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
      title: member.technical_skills_items.map((i) => i.text).join("\n"),
    });
  }
  if (member.include_languages && member.languages_items.length > 0) {
    badges.push({
      label: `Languages (${member.languages_items.length})`,
      color:
        "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
      title: member.languages_items.map((i) => i.text).join("\n"),
    });
  }
  if (
    member.include_research_interests &&
    member.research_interests_items.length > 0
  ) {
    badges.push({
      label: `Research (${member.research_interests_items.length})`,
      color:
        "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
      title: member.research_interests_items.map((i) => i.text).join("\n"),
    });
  }
  if (
    member.include_certifications &&
    member.certifications_items.length > 0
  ) {
    badges.push({
      label: `Certs (${member.certifications_items.length})`,
      color:
        "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
      title: member.certifications_items.map((i) => i.text).join("\n"),
    });
  }
  if (member.include_awards && member.awards_items.length > 0) {
    badges.push({
      label: `Awards (${member.awards_items.length})`,
      color:
        "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300",
      title: member.awards_items.map((i) => i.text).join("\n"),
    });
  }
  if (member.include_education && member.education_items.length > 0) {
    badges.push({
      label: `Education (${member.education_items.length})`,
      color:
        "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
      title: member.education_items.map((i) => i.text).join("\n"),
    });
  }
  if (member.include_experience && member.relevant_experience.trim()) {
    const paragraphs = member.relevant_experience
      .split(/\n\s*\n/)
      .filter((p) => p.trim()).length;
    badges.push({
      label: `Bio (${paragraphs} para)`,
      color:
        "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
      title: member.relevant_experience.slice(0, 300),
    });
  }
  if (
    member.include_publications &&
    member.publications_items.length > 0
  ) {
    badges.push({
      label: `Publications (${member.publications_items.length})`,
      color:
        "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
      title: member.publications_items.map((i) => i.text).join("\n"),
    });
  }
  return badges;
}

function StatusPill({
  active,
  size = "md",
}: {
  active: boolean;
  size?: "md" | "xs";
}) {
  const base =
    "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide";
  if (active) {
    return (
      <span
        className={`${base} bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#7AB800]" />
        Active
      </span>
    );
  }
  return (
    <span
      className={`${base} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Inactive
    </span>
  );
}

// ============================================================
// FieldBlock
// ============================================================

function FieldBlock({
  label,
  checked,
  onToggle,
  disabled,
  children,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          disabled={disabled}
          className="h-4 w-4 shrink-0 rounded border-slate-300 accent-[#0072CE] dark:border-slate-600"
        />
        Include {label}
      </label>
      {checked && <div className="mt-3">{children}</div>}
    </div>
  );
}

// ============================================================
// SocialInput
// ============================================================

function SocialInput({
  platform,
  value,
  onChange,
  disabled,
  placeholder,
}: {
  platform: "facebook" | "linkedin" | "x";
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const handle = value.trim().replace(/^@/, "").replace(/^\/+/, "");
  const preview = handle ? SOCIAL_BASES[platform] + handle : "";

  return (
    <div>
      <div className="flex flex-col rounded-lg border border-slate-300 bg-white focus-within:border-[#0072CE] focus-within:ring-4 focus-within:ring-[#0072CE]/15 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-950">
        <span className="shrink-0 truncate border-b border-slate-300 px-3 py-2 text-[11px] text-slate-400 sm:border-b-0 sm:border-r dark:border-slate-700">
          {SOCIAL_BASES[platform]}
        </span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-900 outline-none dark:text-slate-100"
        />
      </div>
      {preview && (
        <p className="mt-1 truncate text-[11px] text-slate-400">
          →{" "}
          <span className="text-[#0072CE] dark:text-blue-400">{preview}</span>
        </p>
      )}
    </div>
  );
}

// ============================================================
// ListBuilder (bullet/number capable — for education/publications)
// ============================================================

function ListBuilder({
  items,
  onChange,
  disabled,
  placeholder,
}: {
  items: ListItem[];
  onChange: (items: ListItem[]) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  function update(i: number, patch: Partial<ListItem>) {
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  function add() {
    onChange([...items, { type: "bullet", text: "" }]);
  }
  function remove(i: number) {
    onChange(items.filter((_, idx) => idx !== i));
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-400 dark:border-slate-700">
          No items yet — click &quot;Add item&quot; to start.
        </p>
      )}

      {items.map((item, idx) => (
        <div
          key={idx}
          className="rounded-lg border border-slate-200 p-2 sm:border-0 sm:p-0 dark:border-slate-800"
        >
          <div className="flex flex-wrap items-start gap-2">
            <div className="flex shrink-0 overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
              <button
                type="button"
                onClick={() => update(idx, { type: "bullet" })}
                disabled={disabled}
                title="Bullet"
                className={`px-2 py-1.5 text-xs font-medium transition ${
                  item.type === "bullet"
                    ? "bg-[#0072CE] text-white"
                    : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-800"
                }`}
              >
                •
              </button>
              <button
                type="button"
                onClick={() => update(idx, { type: "number" })}
                disabled={disabled}
                title="Numbered"
                className={`border-l border-slate-300 px-2 py-1.5 text-xs font-medium transition dark:border-slate-700 ${
                  item.type === "number"
                    ? "bg-[#0072CE] text-white"
                    : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-800"
                }`}
              >
                1.
              </button>
            </div>

            <input
              type="text"
              value={item.text}
              onChange={(e) => update(idx, { text: e.target.value })}
              disabled={disabled}
              placeholder={placeholder}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />

            <div className="flex w-full justify-end gap-0.5 sm:w-auto sm:shrink-0">
              <button
                type="button"
                onClick={() => move(idx, -1)}
                disabled={disabled || idx === 0}
                title="Move up"
                className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 15l6-6 6 6"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => move(idx, 1)}
                disabled={disabled || idx === items.length - 1}
                title="Move down"
                className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 9l6 6 6-6"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => remove(idx)}
                disabled={disabled}
                title="Remove"
                className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:bg-red-50 hover:text-[#b91c1c] dark:hover:bg-red-950/30"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" d="M6 6l12 12M6 18L18 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        disabled={disabled}
        className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-[#0072CE] hover:bg-[#eef5fc] hover:text-[#003B7A] active:scale-[0.98] sm:w-auto sm:py-1.5 dark:border-slate-700 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" d="M12 5v14M5 12h14" />
        </svg>
        Add item
      </button>
    </div>
  );
}

// ============================================================
// SimpleListBuilder (text-only — for expertise, skills, languages etc.)
// ============================================================

function SimpleListBuilder({
  items,
  onChange,
  disabled,
  placeholder,
}: {
  items: SimpleItem[];
  onChange: (items: SimpleItem[]) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  function update(i: number, text: string) {
    onChange(items.map((it, idx) => (idx === i ? { text } : it)));
  }
  function add() {
    onChange([...items, { text: "" }]);
  }
  function remove(i: number) {
    onChange(items.filter((_, idx) => idx !== i));
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-400 dark:border-slate-700">
          No items yet — click &quot;Add item&quot; to start.
        </p>
      )}

      {items.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <input
            type="text"
            value={item.text}
            onChange={(e) => update(idx, e.target.value)}
            disabled={disabled}
            placeholder={placeholder}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => move(idx, -1)}
            disabled={disabled || idx === 0}
            title="Move up"
            className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 15l6-6 6 6"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => move(idx, 1)}
            disabled={disabled || idx === items.length - 1}
            title="Move down"
            className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 9l6 6 6-6"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => remove(idx)}
            disabled={disabled}
            title="Remove"
            className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:bg-red-50 hover:text-[#b91c1c] dark:hover:bg-red-950/30"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" d="M6 6l12 12M6 18L18 6" />
            </svg>
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        disabled={disabled}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-[#0072CE] hover:bg-[#eef5fc] hover:text-[#003B7A] active:scale-[0.98] sm:w-auto sm:py-1.5 dark:border-slate-700 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" d="M12 5v14M5 12h14" />
        </svg>
        Add item
      </button>
    </div>
  );
}