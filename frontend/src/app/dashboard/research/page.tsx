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

type ResearchProject = {
  id: number;
  title: string;
  project_code: string;
  research_area: string;
  research_area_display: string;
  status: string;
  status_display: string;
  description: string;
  objectives: ListItem[];
  key_findings: ListItem[];
  methodology: string;
  start_date: string | null;
  end_date: string | null;
  location: string;
  funder: string;
  lead_researcher: string;
  partners: string[];
  related_publications: ListItem[];
  cover_image: string | null;
  include_objectives: boolean;
  include_key_findings: boolean;
  include_methodology: boolean;
  include_timeline: boolean;
  include_location: boolean;
  include_funder: boolean;
  include_lead: boolean;
  include_partners: boolean;
  include_publications_refs: boolean;
  featured: boolean;
  is_active: boolean;
  created_at: string;
};

type FormState = {
  title: string;
  project_code: string;
  research_area: string;
  status: string;
  description: string;
  objectives: ListItem[];
  key_findings: ListItem[];
  methodology: string;
  start_date: string;
  end_date: string;
  location: string;
  funder: string;
  lead_researcher: string;
  partners: string;
  related_publications: ListItem[];
  include_objectives: boolean;
  include_key_findings: boolean;
  include_methodology: boolean;
  include_timeline: boolean;
  include_location: boolean;
  include_funder: boolean;
  include_lead: boolean;
  include_partners: boolean;
  include_publications_refs: boolean;
  featured: boolean;
  is_active: boolean;
};

const EMPTY_FORM: FormState = {
  title: "",
  project_code: "",
  research_area: "other",
  status: "ongoing",
  description: "",
  objectives: [],
  key_findings: [],
  methodology: "",
  start_date: "",
  end_date: "",
  location: "",
  funder: "",
  lead_researcher: "",
  partners: "",
  related_publications: [],
  include_objectives: false,
  include_key_findings: false,
  include_methodology: false,
  include_timeline: false,
  include_location: false,
  include_funder: false,
  include_lead: false,
  include_partners: false,
  include_publications_refs: false,
  featured: false,
  is_active: true,
};

const AREAS = [
  { value: "health", label: "Health" },
  { value: "education", label: "Education" },
  { value: "agriculture", label: "Agriculture & Food Security" },
  { value: "economic", label: "Economic Development" },
  { value: "social", label: "Social Protection" },
  { value: "governance", label: "Governance & Policy" },
  { value: "environment", label: "Environment & Climate" },
  { value: "data", label: "Data & Statistics" },
  { value: "other", label: "Other" },
];

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
];

const AREA_STYLES: Record<string, string> = {
  health:
    "bg-[#E31E24]/10 text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300",
  education:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  agriculture:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  economic:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  social:
    "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  governance:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300",
  environment:
    "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300",
  data: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300",
  other:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const STATUS_STYLES: Record<string, string> = {
  planned:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  ongoing:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  completed:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
};

const STATUS_DOTS: Record<string, string> = {
  planned: "bg-slate-400",
  ongoing: "bg-[#0072CE]",
  completed: "bg-[#7AB800]",
};

// ============================================================
// Helpers
// ============================================================

function formatDateShort(dateStr: string | null): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
  });
}

function formatTimeline(start: string | null, end: string | null): string {
  if (!start && !end) return "—";
  if (start && end)
    return `${formatDateShort(start)} – ${formatDateShort(end)}`;
  if (start) return `From ${formatDateShort(start)}`;
  return `Until ${formatDateShort(end)}`;
}

// ============================================================
// PAGE
// ============================================================

export default function ResearchPage() {
  const confirm = useConfirm();

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ResearchProject | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });

  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [areaFilter, setAreaFilter] = useState<string>("all");
  const [activeFilter, setActiveFilter] = useState<string>("all");

  // ---------- load ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<ResearchProject[]>("/api/research/");
        if (!cancelled) setProjects(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load projects."
          );
          setProjects([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ---------- derived ----------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (areaFilter !== "all" && p.research_area !== areaFilter) return false;
      if (activeFilter === "active" && !p.is_active) return false;
      if (activeFilter === "inactive" && p.is_active) return false;
      if (!q) return true;
      const haystack = [
        p.title,
        p.project_code,
        p.description,
        p.research_area_display,
        p.lead_researcher,
        p.funder,
        p.location,
        ...p.objectives.map((i) => i.text),
        ...p.key_findings.map((i) => i.text),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [projects, search, statusFilter, areaFilter, activeFilter]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    areaFilter !== "all" ||
    activeFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setAreaFilter("all");
    setActiveFilter("all");
  }

  // ---------- form open/close ----------
  function scrollToForm() {
    document
      .getElementById("research-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetCover() {
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCover(null);
    setCoverPreview(null);
    setRemoveCover(false);
  }

  function openCreate() {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      objectives: [],
      key_findings: [],
      related_publications: [],
    });
    resetCover();
    setError(null);
    setFormOpen(true);
    scrollToForm();
  }

  function openEdit(p: ResearchProject) {
    setEditing(p);
    setForm({
      title: p.title,
      project_code: p.project_code || "",
      research_area: p.research_area,
      status: p.status,
      description: p.description || "",
      objectives: p.objectives || [],
      key_findings: p.key_findings || [],
      methodology: p.methodology || "",
      start_date: p.start_date || "",
      end_date: p.end_date || "",
      location: p.location || "",
      funder: p.funder || "",
      lead_researcher: p.lead_researcher || "",
      partners: (p.partners || []).join(", "),
      related_publications: p.related_publications || [],
      include_objectives: p.include_objectives,
      include_key_findings: p.include_key_findings,
      include_methodology: p.include_methodology,
      include_timeline: p.include_timeline,
      include_location: p.include_location,
      include_funder: p.include_funder,
      include_lead: p.include_lead,
      include_partners: p.include_partners,
      include_publications_refs: p.include_publications_refs,
      featured: p.featured,
      is_active: p.is_active,
    });
    resetCover();
    setCoverPreview(mediaUrl(p.cover_image));
    setError(null);
    setFormOpen(true);
    scrollToForm();
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    resetCover();
    setError(null);
  }

  // ---------- cover ----------
  function handleCoverChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    if (f && f.size > 5 * 1024 * 1024) {
      setError("Cover must be 5 MB or smaller.");
      return;
    }
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCover(f);
    setRemoveCover(false);
    setCoverPreview(
      f ? URL.createObjectURL(f) : mediaUrl(editing?.cover_image)
    );
    setError(null);
  }

  function clearCover() {
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCover(null);
    setRemoveCover(true);
    setCoverPreview(null);
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // ---------- submit ----------
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }

    const fd = new FormData();
    fd.append("title", form.title.trim());
    fd.append("project_code", form.project_code.trim());
    fd.append("research_area", form.research_area);
    fd.append("status", form.status);
    fd.append("description", form.description);
    fd.append("methodology", form.methodology);
    fd.append("start_date", form.start_date || "");
    fd.append("end_date", form.end_date || "");
    fd.append("location", form.location.trim());
    fd.append("funder", form.funder.trim());
    fd.append("lead_researcher", form.lead_researcher.trim());
    fd.append("partners", form.partners.trim());
    fd.append("objectives", JSON.stringify(form.objectives));
    fd.append("key_findings", JSON.stringify(form.key_findings));
    fd.append(
      "related_publications",
      JSON.stringify(form.related_publications)
    );

    const flags: Array<keyof FormState> = [
      "include_objectives",
      "include_key_findings",
      "include_methodology",
      "include_timeline",
      "include_location",
      "include_funder",
      "include_lead",
      "include_partners",
      "include_publications_refs",
      "featured",
      "is_active",
    ];
    for (const f of flags) {
      fd.append(f, form[f] ? "true" : "false");
    }

    if (cover) fd.append("cover_image", cover);
    if (removeCover) fd.append("remove_cover", "true");

    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/research/${editing.id}/`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        await apiFetch("/api/research/", { method: "POST", body: fd });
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
  async function handleDelete(p: ResearchProject) {
    const ok = await confirm({
      title: "Delete research project?",
      message: `"${p.title}" will be permanently removed. This cannot be undone.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/research/${p.id}/`, { method: "DELETE" });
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
            Research &amp; Projects
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Publish ongoing and completed research projects.
          </p>
        </div>
        {!formOpen && (
          <button
            onClick={openCreate}
            className="w-full rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] sm:w-auto sm:py-2"
          >
            + Add Research Project
          </button>
        )}
      </div>

      {error && !formOpen && (
        <div
          role="alert"
          className="rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-3 py-2 text-xs text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* ---------- Form ---------- */}
      {formOpen && (
        <form
          id="research-form"
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#003B7A] dark:text-blue-300">
              {editing ? "Edit research project" : "New research project"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>

          {/* Cover image */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Cover image{" "}
              <span className="text-slate-400">(optional)</span>
            </label>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="relative h-28 w-40 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                {coverPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverPreview}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <svg
                      className="h-6 w-6"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <circle cx="9" cy="11" r="1.5" />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m21 17-5-5-8 7"
                      />
                    </svg>
                  </div>
                )}
              </div>
              <div className="w-full space-y-2 sm:w-auto">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  disabled={submitting}
                  className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#003B7A] file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-[#002a57] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                />
                {coverPreview && (
                  <button
                    type="button"
                    onClick={clearCover}
                    disabled={submitting}
                    className="text-xs font-medium text-[#b91c1c] hover:underline"
                  >
                    Remove cover
                  </button>
                )}
                <p className="text-[11px] text-slate-400">
                  16:9 or 3:2 recommended · max 5 MB
                </p>
              </div>
            </div>
          </div>

          {/* Title + Code */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Project title <span className="text-[#E31E24]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                disabled={submitting}
                placeholder="e.g. Longitudinal Study of Family Health in Malawi"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Project code{" "}
                <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={form.project_code}
                onChange={(e) => setField("project_code", e.target.value)}
                disabled={submitting}
                placeholder="IKI-2024-012"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Area + Status */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Research area
              </label>
              <select
                value={form.research_area}
                onChange={(e) => setField("research_area", e.target.value)}
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {AREAS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              disabled={submitting}
              placeholder="A summary of what the project is about. Leave a blank line between paragraphs."
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Objectives */}
          <FieldBlock
            label="Objectives"
            checked={form.include_objectives}
            onToggle={() =>
              setField("include_objectives", !form.include_objectives)
            }
            disabled={submitting}
          >
            <ListBuilder
              items={form.objectives}
              onChange={(items) => setField("objectives", items)}
              disabled={submitting}
              placeholder="e.g. Assess the impact of community health workers on HIV testing rates"
            />
          </FieldBlock>

          {/* Key Findings */}
          <FieldBlock
            label="Key Findings"
            checked={form.include_key_findings}
            onToggle={() =>
              setField("include_key_findings", !form.include_key_findings)
            }
            disabled={submitting}
          >
            <ListBuilder
              items={form.key_findings}
              onChange={(items) => setField("key_findings", items)}
              disabled={submitting}
              placeholder="e.g. HIV testing rates increased by 32% in intervention districts"
            />
          </FieldBlock>

          {/* Methodology */}
          <FieldBlock
            label="Methodology"
            checked={form.include_methodology}
            onToggle={() =>
              setField("include_methodology", !form.include_methodology)
            }
            disabled={submitting}
          >
            <textarea
              rows={4}
              value={form.methodology}
              onChange={(e) => setField("methodology", e.target.value)}
              disabled={submitting}
              placeholder="e.g. Mixed-methods approach combining household surveys, focus groups and longitudinal data analysis."
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FieldBlock>

          {/* Timeline */}
          <FieldBlock
            label="Timeline"
            checked={form.include_timeline}
            onToggle={() =>
              setField("include_timeline", !form.include_timeline)
            }
            disabled={submitting}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Start date
                </label>
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setField("start_date", e.target.value)}
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  End date{" "}
                  <span className="text-slate-400">
                    (leave blank if ongoing)
                  </span>
                </label>
                <input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setField("end_date", e.target.value)}
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </FieldBlock>

          {/* Location */}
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
              placeholder="e.g. Lilongwe, Machinga, and Zomba districts"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FieldBlock>

          {/* Funder */}
          <FieldBlock
            label="Funder"
            checked={form.include_funder}
            onToggle={() => setField("include_funder", !form.include_funder)}
            disabled={submitting}
          >
            <input
              type="text"
              value={form.funder}
              onChange={(e) => setField("funder", e.target.value)}
              disabled={submitting}
              placeholder="e.g. USAID, National Institute of Health"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FieldBlock>

          {/* Lead researcher */}
          <FieldBlock
            label="Lead Researcher"
            checked={form.include_lead}
            onToggle={() => setField("include_lead", !form.include_lead)}
            disabled={submitting}
          >
            <input
              type="text"
              value={form.lead_researcher}
              onChange={(e) => setField("lead_researcher", e.target.value)}
              disabled={submitting}
              placeholder="e.g. Dr. James Mkandawire"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FieldBlock>

          {/* Partners */}
          <FieldBlock
            label="Partners & Collaborators"
            checked={form.include_partners}
            onToggle={() =>
              setField("include_partners", !form.include_partners)
            }
            disabled={submitting}
          >
            <input
              type="text"
              value={form.partners}
              onChange={(e) => setField("partners", e.target.value)}
              disabled={submitting}
              placeholder="WHO, World Bank, UNICEF (comma-separated)"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Separate multiple partners with commas.
            </p>
          </FieldBlock>

          {/* Related publications */}
          <FieldBlock
            label="Related Publications"
            checked={form.include_publications_refs}
            onToggle={() =>
              setField(
                "include_publications_refs",
                !form.include_publications_refs
              )
            }
            disabled={submitting}
          >
            <ListBuilder
              items={form.related_publications}
              onChange={(items) =>
                setField("related_publications", items)
              }
              disabled={submitting}
              placeholder="e.g. Mkandawire J. et al. (2023). Title. Journal."
            />
          </FieldBlock>

          {/* Featured + Active */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setField("featured", e.target.checked)}
                disabled={submitting}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#E31E24] dark:border-slate-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Featured project
                </p>
                <p className="text-[11px] text-slate-400">
                  Shown first on the public page.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setField("is_active", e.target.checked)}
                disabled={submitting}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#0072CE] dark:border-slate-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Publish on public website
                </p>
                <p className="text-[11px] text-slate-400">
                  Uncheck to hide from visitors.
                </p>
              </div>
            </label>
          </div>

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
                ? cover
                  ? "Uploading…"
                  : "Saving…"
                : editing
                  ? "Save changes"
                  : "Publish project"}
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
              placeholder="Search by title, area, lead, funder, findings…"
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All areas</option>
              {AREAS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="col-span-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:col-span-1 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All visibility</option>
              <option value="active">Published</option>
              <option value="inactive">Hidden</option>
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

        {!loading && projects.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Showing{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {filtered.length}
            </strong>{" "}
            of {projects.length} project{projects.length === 1 ? "" : "s"}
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
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No research projects yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &quot;Add Research Project&quot; to publish the first one.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No projects match your filters.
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
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Project</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Timeline</th>
                    <th className="px-4 py-3">Content</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((p) => (
                    <ProjectRow
                      key={p.id}
                      project={p}
                      onEdit={() => openEdit(p)}
                      onDelete={() => handleDelete(p)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((p) => (
              <ProjectMobileCard
                key={p.id}
                project={p}
                onEdit={() => openEdit(p)}
                onDelete={() => handleDelete(p)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================
// Desktop row
// ============================================================

function ProjectRow({
  project,
  onEdit,
  onDelete,
}: {
  project: ResearchProject;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const coverSrc = mediaUrl(project.cover_image);
  const badges = getContentBadges(project);

  return (
    <tr className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
            {coverSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverSrc}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-300 dark:text-slate-600">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"
                  />
                </svg>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                {project.title}
              </p>
              {project.featured && (
                <span
                  title="Featured"
                  className="shrink-0 rounded-full bg-[#E31E24] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white"
                >
                  ★
                </span>
              )}
              {!project.is_active && (
                <span className="shrink-0 rounded-full bg-slate-200 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                  Hidden
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {project.project_code && (
                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  {project.project_code}
                </span>
              )}
              {project.lead_researcher && project.include_lead && (
                <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                  · {project.lead_researcher}
                </span>
              )}
            </div>
            {project.description && (
              <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                {project.description}
              </p>
            )}
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
            AREA_STYLES[project.research_area] || AREA_STYLES.other
          }`}
        >
          {project.research_area_display}
        </span>
      </td>

      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
            STATUS_STYLES[project.status] || STATUS_STYLES.planned
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              STATUS_DOTS[project.status] || "bg-slate-400"
            }`}
          />
          {project.status_display}
        </span>
      </td>

      <td className="px-4 py-3">
        {project.include_timeline ? (
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {formatTimeline(project.start_date, project.end_date)}
          </p>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
        )}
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

      <td className="px-4 py-3 text-right">
        <div className="flex justify-end gap-1">
          <button
            onClick={onEdit}
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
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
// Mobile card
// ============================================================

function ProjectMobileCard({
  project,
  onEdit,
  onDelete,
}: {
  project: ResearchProject;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const coverSrc = mediaUrl(project.cover_image);
  const badges = getContentBadges(project);

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-slate-800">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={project.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300 dark:text-slate-600">
            <svg
              className="h-10 w-10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"
              />
            </svg>
          </div>
        )}
        {project.featured && (
          <span className="absolute left-2 top-2 rounded-full bg-[#E31E24] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-md">
            ★ Featured
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 flex-1 text-base font-semibold text-slate-900 dark:text-slate-100">
            {project.title}
          </h3>
          {!project.is_active && (
            <span className="shrink-0 rounded-full bg-slate-200 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              Hidden
            </span>
          )}
        </div>

        {project.project_code && (
          <p className="mt-1 text-[11px] font-mono text-slate-400 dark:text-slate-500">
            {project.project_code}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
              AREA_STYLES[project.research_area] || AREA_STYLES.other
            }`}
          >
            {project.research_area_display}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              STATUS_STYLES[project.status] || STATUS_STYLES.planned
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                STATUS_DOTS[project.status] || "bg-slate-400"
              }`}
            />
            {project.status_display}
          </span>
        </div>

        {project.description && (
          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {project.description}
          </p>
        )}

        <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
          {project.include_timeline &&
            (project.start_date || project.end_date) && (
              <div className="flex items-center gap-1.5">
                <svg
                  className="h-3 w-3 shrink-0 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <rect x="3" y="4" width="18" height="17" rx="2" />
                  <path strokeLinecap="round" d="M3 9h18M8 2v4M16 2v4" />
                </svg>
                <span>
                  {formatTimeline(project.start_date, project.end_date)}
                </span>
              </div>
            )}
          {project.include_location && project.location && (
            <div className="flex items-center gap-1.5">
              <svg
                className="h-3 w-3 shrink-0 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21s-7-6-7-12a7 7 0 1 1 14 0c0 6-7 12-7 12z"
                />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
              <span className="truncate">{project.location}</span>
            </div>
          )}
          {project.include_funder && project.funder && (
            <div className="flex items-center gap-1.5">
              <svg
                className="h-3 w-3 shrink-0 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <circle cx="12" cy="12" r="9" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 7v10M9 10h6M9 14h6"
                />
              </svg>
              <span className="truncate">{project.funder}</span>
            </div>
          )}
          {project.include_lead && project.lead_researcher && (
            <div className="flex items-center gap-1.5">
              <svg
                className="h-3 w-3 shrink-0 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <circle cx="12" cy="8" r="4" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"
                />
              </svg>
              <span className="truncate">{project.lead_researcher}</span>
            </div>
          )}
        </div>

        {badges.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
            {badges.map((b) => (
              <span
                key={b.label}
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${b.color}`}
              >
                {b.label}
              </span>
            ))}
          </div>
        )}

        {project.include_partners && project.partners.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Partners
            </p>
            <div className="flex flex-wrap gap-1">
              {project.partners.slice(0, 4).map((partner) => (
                <span
                  key={partner}
                  className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  {partner}
                </span>
              ))}
              {project.partners.length > 4 && (
                <span className="text-[10px] text-slate-400">
                  +{project.partners.length - 4} more
                </span>
              )}
            </div>
          </div>
        )}
      </div>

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
// Helpers
// ============================================================

function getContentBadges(project: ResearchProject) {
  const badges: { label: string; color: string; title: string }[] = [];
  if (project.include_objectives && project.objectives.length > 0) {
    badges.push({
      label: `Objectives (${project.objectives.length})`,
      color:
        "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
      title: project.objectives.map((i) => i.text).join("\n"),
    });
  }
  if (project.include_key_findings && project.key_findings.length > 0) {
    badges.push({
      label: `Findings (${project.key_findings.length})`,
      color:
        "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
      title: project.key_findings.map((i) => i.text).join("\n"),
    });
  }
  if (project.include_methodology && project.methodology.trim()) {
    badges.push({
      label: "Methodology",
      color:
        "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
      title: project.methodology.slice(0, 200),
    });
  }
  if (
    project.include_publications_refs &&
    project.related_publications.length > 0
  ) {
    badges.push({
      label: `Publications (${project.related_publications.length})`,
      color:
        "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
      title: project.related_publications.map((i) => i.text).join("\n"),
    });
  }
  return badges;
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
// ListBuilder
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