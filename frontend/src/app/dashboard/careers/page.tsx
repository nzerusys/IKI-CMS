"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { apiFetch } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmModal";

// ---------- types ----------
type EmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "internship"
  | "volunteer"
  | "consultant";

type Department =
  | "research"
  | "programs"
  | "operations"
  | "finance"
  | "admin"
  | "communications"
  | "it"
  | "other";

type ListItem = { text: string };

type JobPosition = {
  id: number;
  title: string;
  department: Department;
  department_display: string;
  employment_type: EmploymentType;
  employment_type_display: string;
  location: string;
  positions_available: number;
  summary: string;
  description: string;
  responsibilities: ListItem[];
  requirements: ListItem[];
  nice_to_have: ListItem[];
  salary_range: string;
  closing_date: string | null;
  how_to_apply: string;
  contact_email: string;
  application_email?: string;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type FormState = {
  title: string;
  department: Department;
  employment_type: EmploymentType;
  location: string;
  positions_available: string;
  summary: string;
  description: string;
  responsibilities: string;
  requirements: string;
  nice_to_have: string;
  salary_range: string;
  closing_date: string;
  how_to_apply: string;
  contact_email: string;
  featured: boolean;
  is_active: boolean;
  display_order: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  department: "programs",
  employment_type: "full_time",
  location: "",
  positions_available: "1",
  summary: "",
  description: "",
  responsibilities: "",
  requirements: "",
  nice_to_have: "",
  salary_range: "",
  closing_date: "",
  how_to_apply: "",
  contact_email: "",
  featured: false,
  is_active: true,
  display_order: "0",
};

const DEPARTMENTS: { value: Department; label: string }[] = [
  { value: "research", label: "Research" },
  { value: "programs", label: "Programs" },
  { value: "operations", label: "Operations" },
  { value: "finance", label: "Finance" },
  { value: "admin", label: "Administration" },
  { value: "communications", label: "Communications" },
  { value: "it", label: "IT" },
  { value: "other", label: "Other" },
];

const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: "full_time", label: "Full Time" },
  { value: "part_time", label: "Part Time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "volunteer", label: "Volunteer" },
  { value: "consultant", label: "Consultant" },
];

const DEPT_STYLES: Record<string, string> = {
  research:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  programs:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  operations:
    "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  finance:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  admin:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  communications:
    "bg-pink-100 text-pink-800 dark:bg-pink-500/20 dark:text-pink-300",
  it: "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300",
  other:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const TYPE_STYLES: Record<string, string> = {
  full_time: "bg-[#003B7A] text-white",
  part_time: "bg-[#0072CE] text-white",
  contract: "bg-purple-600 text-white",
  internship: "bg-amber-500 text-white",
  volunteer: "bg-[#7AB800] text-white",
  consultant: "bg-slate-700 text-white",
};

// ============================================================
// Date helpers — all YYYY-MM-DD handling stays in local time
// to avoid the classic UTC off-by-one shift for western users.
// ============================================================

/** Parse an ISO date (YYYY-MM-DD or full ISO string) into a local Date. */
function parseLocalDate(iso: string | null): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysUntil(iso: string | null): number | null {
  const date = parseLocalDate(iso);
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return Math.ceil((date.getTime() - today.getTime()) / 86400000);
}

/** Produce a YYYY-MM-DD string `offsetDays` from today (local time). */
function formatLocalDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Format an ISO date string for display in local time. */
function formatIsoDate(
  iso: string | null,
  opts?: Intl.DateTimeFormatOptions
): string {
  const date = parseLocalDate(iso);
  if (!date) return iso || "";
  return date.toLocaleDateString(undefined, opts);
}

// ============================================================
// PAGE
// ============================================================

export default function CareersPage() {
  const confirm = useConfirm();

  const [positions, setPositions] = useState<JobPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<JobPosition | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });

  /** Job currently being viewed in the detail modal. */
  const [viewing, setViewing] = useState<JobPosition | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [scrollTrigger, setScrollTrigger] = useState(0);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // ---------- load ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<JobPosition[]>("/api/careers/");
        if (!cancelled) setPositions(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load positions."
          );
          setPositions([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ---------- scroll-to-form ----------
  useEffect(() => {
    if (!formOpen || scrollTrigger === 0) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const frame = requestAnimationFrame(() => {
      const formEl = document.getElementById("career-form");
      if (!formEl) return;
      formEl.scrollIntoView({ behavior: "smooth", block: "start" });
      const titleEl = document.getElementById(
        "career-title-input"
      ) as HTMLInputElement | null;
      if (titleEl) {
        timer = setTimeout(() => titleEl.focus({ preventScroll: true }), 350);
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      if (timer) clearTimeout(timer);
    };
  }, [formOpen, scrollTrigger]);

  // ---------- modal: ESC to close, body scroll lock, focus ----------
  useEffect(() => {
    if (!viewing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewing(null);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => modalRef.current?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [viewing]);

  // ---------- derived ----------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return positions.filter((p) => {
      if (departmentFilter !== "all" && p.department !== departmentFilter)
        return false;
      if (typeFilter !== "all" && p.employment_type !== typeFilter)
        return false;
      if (statusFilter === "published" && !p.is_active) return false;
      if (statusFilter === "draft" && p.is_active) return false;
      if (!q) return true;
      return [p.title, p.summary, p.location, p.description]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [positions, search, departmentFilter, typeFilter, statusFilter]);

  const stats = useMemo(
    () => ({
      total: positions.length,
      active: positions.filter((p) => p.is_active).length,
      featured: positions.filter((p) => p.featured).length,
      closingSoon: positions.filter((p) => {
        const d = daysUntil(p.closing_date);
        return d !== null && d >= 0 && d <= 14;
      }).length,
    }),
    [positions]
  );

  const hasActiveFilters =
    search.trim().length > 0 ||
    departmentFilter !== "all" ||
    typeFilter !== "all" ||
    statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setDepartmentFilter("all");
    setTypeFilter("all");
    setStatusFilter("all");
  }

  // ---------- form open/close ----------
  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setError(null);
    setFormOpen(true);
    setScrollTrigger((t) => t + 1);
  }

  function openEdit(p: JobPosition) {
    setEditing(p);
    setForm({
      title: p.title,
      department: p.department,
      employment_type: p.employment_type,
      location: p.location || "",
      positions_available: String(p.positions_available ?? 1),
      summary: p.summary || "",
      description: p.description || "",
      responsibilities: (p.responsibilities || [])
        .map((r) => r.text)
        .join("\n"),
      requirements: (p.requirements || []).map((r) => r.text).join("\n"),
      nice_to_have: (p.nice_to_have || []).map((r) => r.text).join("\n"),
      salary_range: p.salary_range || "",
      // If a legacy job has no closing date, leave the field empty so
      // the admin is forced to pick one before saving.
      closing_date: p.closing_date || "",
      how_to_apply: p.how_to_apply || "",
      contact_email: p.contact_email || "",
      featured: p.featured,
      is_active: p.is_active,
      display_order: String(p.display_order ?? 0),
    });
    setError(null);
    setFormOpen(true);
    setScrollTrigger((t) => t + 1);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setError(null);
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    // Clear the banner error as soon as the user edits any field,
    // so stale validation messages don't stick around.
    if (error) setError(null);
  }

  function linesToJson(raw: string): string {
    const items = raw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text) => ({ text }));
    return JSON.stringify(items);
  }

  // ---------- submit ----------
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.closing_date) {
      setError("Closing date is required. Please pick a date.");
      return;
    }

    const fd = new FormData();
    fd.append("title", form.title.trim());
    fd.append("department", form.department);
    fd.append("employment_type", form.employment_type);
    fd.append("location", form.location.trim());
    fd.append("positions_available", form.positions_available || "1");
    fd.append("summary", form.summary);
    fd.append("description", form.description);
    fd.append("responsibilities", linesToJson(form.responsibilities));
    fd.append("requirements", linesToJson(form.requirements));
    fd.append("nice_to_have", linesToJson(form.nice_to_have));
    fd.append("salary_range", form.salary_range.trim());
    fd.append("closing_date", form.closing_date);
    fd.append("how_to_apply", form.how_to_apply);
    fd.append("contact_email", form.contact_email.trim());
    fd.append("featured", form.featured ? "true" : "false");
    fd.append("is_active", form.is_active ? "true" : "false");
    fd.append("display_order", form.display_order || "0");

    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/careers/${editing.id}/`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        await apiFetch("/api/careers/", { method: "POST", body: fd });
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
  async function handleDelete(p: JobPosition) {
    const ok = await confirm({
      title: "Delete position?",
      message: `"${p.title}" will be permanently removed.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/careers/${p.id}/`, { method: "DELETE" });
      if (viewing?.id === p.id) setViewing(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  /** Inline preview line under the closing date field. */
  function closingDateSummary(): string | null {
    if (!form.closing_date) return null;
    const d = daysUntil(form.closing_date);
    const dateStr = formatIsoDate(form.closing_date, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    if (d === null) return `Closes on ${dateStr}`;
    if (d < 0)
      return `Closed on ${dateStr} (${Math.abs(d)} day${
        Math.abs(d) === 1 ? "" : "s"
      } ago)`;
    if (d === 0) return `Closes today (${dateStr})`;
    return `Closes on ${dateStr} · ${d} day${d === 1 ? "" : "s"} from today`;
  }

  // ============================================================
  // render
  // ============================================================
  return (
    <div className="space-y-6">
      {/* ---------- Hero ---------- */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#003B7A] dark:text-blue-300 sm:text-3xl">
            Careers
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage job openings and volunteer opportunities.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 dark:text-slate-500">
            <span>
              <strong className="text-slate-600 dark:text-slate-300">
                {stats.total}
              </strong>{" "}
              total
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>
              <strong className="text-[#3d5a00] dark:text-green-300">
                {stats.active}
              </strong>{" "}
              published
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>
              <strong className="text-[#b91c1c] dark:text-red-300">
                {stats.featured}
              </strong>{" "}
              featured
            </span>
            {stats.closingSoon > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span>
                  <strong className="text-amber-700 dark:text-amber-300">
                    {stats.closingSoon}
                  </strong>{" "}
                  closing soon
                </span>
              </>
            )}
          </div>
        </div>
        {!formOpen && (
          <button
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E31E24] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] sm:py-2"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4v16m8-8H4"
              />
            </svg>
            New position
          </button>
        )}
      </div>

      {error && !formOpen && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-4 py-3 text-sm text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          <span>{error}</span>
        </div>
      )}

      {/* ---------- Form ---------- */}
      {formOpen && (
        <form
          id="career-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#003B7A] dark:text-blue-300">
                {editing ? "Edit position" : "New position"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {editing
                  ? "Changes go live on save."
                  : "Post a new opening for the organisation."}
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>

          {/* Role overview */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Role overview
            </h3>
            <div>
              <label
                htmlFor="career-title-input"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Position title <span className="text-[#E31E24]">*</span>
              </label>
              <input
                id="career-title-input"
                type="text"
                required
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                disabled={submitting}
                maxLength={200}
                placeholder="e.g. Program Officer"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Department
                </label>
                <select
                  value={form.department}
                  onChange={(e) =>
                    setField("department", e.target.value as Department)
                  }
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Employment type
                </label>
                <select
                  value={form.employment_type}
                  onChange={(e) =>
                    setField(
                      "employment_type",
                      e.target.value as EmploymentType
                    )
                  }
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {EMPLOYMENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Positions available
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.positions_available}
                  onChange={(e) =>
                    setField("positions_available", e.target.value)
                  }
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="career-location"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Location
              </label>
              <input
                id="career-location"
                type="text"
                value={form.location}
                onChange={(e) => setField("location", e.target.value)}
                disabled={submitting}
                maxLength={200}
                placeholder="e.g. Lilongwe, Malawi"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* About the role */}
          <div className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              About the role
            </h3>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Summary
              </label>
              <textarea
                rows={2}
                value={form.summary}
                onChange={(e) => setField("summary", e.target.value)}
                disabled={submitting}
                placeholder="One-line blurb shown in the job cards."
                className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                rows={6}
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                disabled={submitting}
                placeholder="Full description. Blank line separates paragraphs."
                className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Requirements */}
          <div className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Responsibilities &amp; Requirements
            </h3>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Responsibilities{" "}
                <span className="font-normal text-slate-400">
                  (one per line)
                </span>
              </label>
              <textarea
                rows={5}
                value={form.responsibilities}
                onChange={(e) => setField("responsibilities", e.target.value)}
                disabled={submitting}
                placeholder={
                  "Coordinate program activities in the field\nPrepare quarterly reports\nEngage with partner organisations"
                }
                className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Requirements{" "}
                <span className="font-normal text-slate-400">
                  (one per line)
                </span>
              </label>
              <textarea
                rows={5}
                value={form.requirements}
                onChange={(e) => setField("requirements", e.target.value)}
                disabled={submitting}
                placeholder={
                  "Bachelor's degree in a relevant field\n3+ years of experience in program management\nExcellent written and spoken English"
                }
                className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Nice to have{" "}
                <span className="font-normal text-slate-400">
                  (optional, one per line)
                </span>
              </label>
              <textarea
                rows={3}
                value={form.nice_to_have}
                onChange={(e) => setField("nice_to_have", e.target.value)}
                disabled={submitting}
                placeholder={
                  "Experience with donor-funded projects\nFluency in Chichewa"
                }
                className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Logistics */}
          <div className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Logistics
            </h3>

            <div>
              <label
                htmlFor="career-salary-range"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Salary range{" "}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="career-salary-range"
                type="text"
                value={form.salary_range}
                onChange={(e) => setField("salary_range", e.target.value)}
                disabled={submitting}
                maxLength={100}
                placeholder="e.g. Negotiable"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            {/* Closing date — required, with native picker + quick picks */}
            <div>
              <label
                htmlFor="career-closing-date"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Closing date <span className="text-[#E31E24]">*</span>
              </label>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="career-closing-date"
                  type="date"
                  required
                  value={form.closing_date}
                  onChange={(e) =>
                    setField("closing_date", e.target.value)
                  }
                  disabled={submitting}
                  aria-describedby="career-closing-date-hint"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:w-56"
                />

                {/* Quick picks */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setField("closing_date", formatLocalDate(7))
                    }
                    disabled={submitting}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    +1 week
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setField("closing_date", formatLocalDate(14))
                    }
                    disabled={submitting}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    +2 weeks
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setField("closing_date", formatLocalDate(30))
                    }
                    disabled={submitting}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    +30 days
                  </button>
                </div>
              </div>

              <p
                id="career-closing-date-hint"
                className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400"
              >
                {closingDateSummary() ?? "Pick a date for when applications close."}
              </p>
            </div>

            <div>
              <label
                htmlFor="career-contact-email"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Contact email for applications
              </label>
              <input
                id="career-contact-email"
                type="email"
                value={form.contact_email}
                onChange={(e) => setField("contact_email", e.target.value)}
                disabled={submitting}
                placeholder="careers@example.org"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="career-how-to-apply"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                How to apply{" "}
                <span className="font-normal text-slate-400">
                  (optional instructions)
                </span>
              </label>
              <textarea
                id="career-how-to-apply"
                rows={3}
                value={form.how_to_apply}
                onChange={(e) => setField("how_to_apply", e.target.value)}
                disabled={submitting}
                placeholder="Send your CV and cover letter to…"
                className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Visibility */}
          <div className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Visibility
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950/50">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setField("featured", e.target.checked)}
                  disabled={submitting}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#E31E24] dark:border-slate-600"
                />
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Featured
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Pinned to top of Careers page.
                  </p>
                </div>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950/50">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setField("is_active", e.target.checked)}
                  disabled={submitting}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#0072CE] dark:border-slate-600"
                />
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Published
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Visible on public site.
                  </p>
                </div>
              </label>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Display order{" "}
                  <span className="text-slate-400">(lower = earlier)</span>
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.display_order}
                  onChange={(e) => setField("display_order", e.target.value)}
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-4 py-3 text-sm text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end dark:border-slate-800">
            <button
              type="button"
              onClick={closeForm}
              disabled={submitting}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 sm:py-2 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#E31E24] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:py-2"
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
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : "Create position"}
            </button>
          </div>
        </form>
      )}

      {/* ---------- Filters ---------- */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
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
            placeholder="Search positions by title, location, description…"
            className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All types</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 sm:col-span-1 sm:w-auto dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Clear filters
            </button>
          )}

          {!loading && positions.length > 0 && (
            <span className="col-span-2 text-[11px] text-slate-400 sm:col-span-1 sm:ml-auto dark:text-slate-500">
              Showing{" "}
              <strong className="text-slate-600 dark:text-slate-300">
                {filtered.length}
              </strong>{" "}
              of {positions.length}
            </span>
          )}
        </div>
      </div>

      {/* ---------- Content ---------- */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start gap-4">
                <div className="h-14 w-14 shrink-0 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
              </div>
            </div>
          ))}
        </div>
      ) : positions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#0072CE]/10 text-[#0072CE] dark:bg-blue-500/20 dark:text-blue-300">
            <svg
              className="h-7 w-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
              />
            </svg>
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-800 dark:text-slate-100">
            No positions yet
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Post the first job opening for the organisation.
          </p>
          <button
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#E31E24] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c]"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4v16m8-8H4"
              />
            </svg>
            New position
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No positions match your filters.
          </p>
          <button
            onClick={clearFilters}
            className="mt-3 text-xs font-medium text-[#0072CE] hover:underline dark:text-blue-400"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <JobCard
              key={p.id}
              position={p}
              onView={() => setViewing(p)}
            />
          ))}
        </div>
      )}

      {/* ---------- Detail modal ---------- */}
      {viewing && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setViewing(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${viewing.title} — job details`}
        >
          <div
            ref={modalRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none dark:bg-slate-900"
          >
            {/* Header */}
            <div className="flex items-start gap-4 border-b border-slate-200 p-5 dark:border-slate-800">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#003B7A] to-[#0072CE] text-white shadow-md shadow-[#003B7A]/25 ring-1 ring-inset ring-white/10">
                <svg
                  className="h-7 w-7"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"
                  />
                </svg>
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold leading-snug text-slate-900 dark:text-slate-100">
                  {viewing.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      DEPT_STYLES[viewing.department] || DEPT_STYLES.other
                    }`}
                  >
                    {viewing.department_display}
                  </span>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      TYPE_STYLES[viewing.employment_type] ||
                      TYPE_STYLES.full_time
                    }`}
                  >
                    {viewing.employment_type_display}
                  </span>
                  {viewing.featured && (
                    <span className="inline-block rounded-full bg-[#E31E24] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                      Featured
                    </span>
                  )}
                  {viewing.is_active ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#7AB800]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#7AB800]" />
                      Published
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      Draft
                    </span>
                  )}
                  {viewing.closing_date && (() => {
                    const d = daysUntil(viewing.closing_date);
                    if (d === null || d < 0) return null;
                    return (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          d <= 14
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {d === 0 ? "Closes today" : `Closes in ${d}d`}
                      </span>
                    );
                  })()}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewing(null)}
                aria-label="Close details"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 6l12 12M6 18L18 6"
                  />
                </svg>
              </button>
            </div>

            {/* Body (scrollable) */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="space-y-6">
                {viewing.summary && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Summary
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {viewing.summary}
                    </p>
                  </div>
                )}

                {viewing.description && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Description
                    </h3>
                    <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {viewing.description
                        .split(/\n\s*\n/)
                        .filter((para) => para.trim())
                        .map((para, i) => (
                          <p key={i} className="whitespace-pre-line">
                            {para}
                          </p>
                        ))}
                    </div>
                  </div>
                )}

                {viewing.responsibilities?.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Responsibilities
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {viewing.responsibilities.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0072CE]" />
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {viewing.requirements?.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Requirements
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {viewing.requirements.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#003B7A]" />
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {viewing.nice_to_have?.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Nice to have
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {viewing.nice_to_have.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Details
                  </h3>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    {viewing.location && (
                      <div>
                        <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          Location
                        </dt>
                        <dd className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
                          {viewing.location}
                        </dd>
                      </div>
                    )}

                    <div>
                      <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Positions available
                      </dt>
                      <dd className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
                        {viewing.positions_available}
                      </dd>
                    </div>

                    {viewing.salary_range && (
                      <div>
                        <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          Salary range
                        </dt>
                        <dd className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
                          {viewing.salary_range}
                        </dd>
                      </div>
                    )}

                    {viewing.closing_date && (
                      <div>
                        <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          Closing date
                        </dt>
                        <dd className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
                          {formatIsoDate(viewing.closing_date, {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </dd>
                      </div>
                    )}

                    {viewing.contact_email && (
                      <div className="sm:col-span-2">
                        <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          Contact email
                        </dt>
                        <dd className="mt-0.5 text-sm">
                          <a
                            href={`mailto:${viewing.contact_email}`}
                            className="text-[#0072CE] hover:underline dark:text-blue-400"
                          >
                            {viewing.contact_email}
                          </a>
                        </dd>
                      </div>
                    )}

                    {viewing.how_to_apply && (
                      <div className="sm:col-span-2">
                        <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          How to apply
                        </dt>
                        <dd className="mt-0.5 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">
                          {viewing.how_to_apply}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="border-t border-slate-100 pt-4 text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
                  Created{" "}
                  {new Date(viewing.created_at).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}{" "}
                  · Last updated{" "}
                  {new Date(viewing.updated_at).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/50">
              <button
                type="button"
                onClick={() => handleDelete(viewing)}
                className="rounded-lg border border-[#E31E24]/30 px-4 py-2 text-xs font-medium text-[#b91c1c] transition hover:bg-[#E31E24]/5 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                Delete position
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = viewing;
                    setViewing(null);
                    openEdit(p);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072CE] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#005ba3] focus:outline-none focus:ring-4 focus:ring-[#0072CE]/30"
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
                    />
                  </svg>
                  Edit position
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// JobCard
// ============================================================

function JobCard({
  position,
  onView,
}: {
  position: JobPosition;
  onView: () => void;
}) {
  const deptStyle = DEPT_STYLES[position.department] || DEPT_STYLES.other;
  const typeStyle =
    TYPE_STYLES[position.employment_type] || TYPE_STYLES.full_time;

  const days = daysUntil(position.closing_date);
  const closingSoon = days !== null && days >= 0 && days <= 14;
  const closed = days !== null && days < 0;

  return (
    <article
      onClick={onView}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-within:ring-2 focus-within:ring-[#0072CE]/40 dark:bg-slate-900 ${
        position.featured
          ? "border-[#E31E24]/40 dark:border-red-500/40"
          : "border-slate-200 dark:border-slate-800"
      }`}
    >
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#003B7A] to-[#0072CE] text-white shadow-md shadow-[#003B7A]/25 ring-1 ring-inset ring-white/10">
            <svg
              className="h-7 w-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"
              />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-900 transition-colors group-hover:text-[#003B7A] dark:text-slate-100 dark:group-hover:text-blue-300">
                {position.title}
              </h3>
              {position.featured && (
                <span
                  title="Featured"
                  className="shrink-0 rounded-full bg-[#E31E24] px-1.5 py-0.5 text-[9px] font-semibold text-white shadow-sm"
                >
                  ★
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${deptStyle}`}
              >
                {position.department_display}
              </span>
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${typeStyle}`}
              >
                {position.employment_type_display}
              </span>
            </div>
          </div>
        </div>

        {position.summary && (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {position.summary}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          {position.location && (
            <span className="inline-flex items-center gap-1">
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21s-7-5.686-7-11a7 7 0 1 1 14 0c0 5.314-7 11-7 11Z"
                />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              {position.location}
            </span>
          )}
          {position.positions_available > 1 && (
            <span className="inline-flex items-center gap-1">
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87"
                />
              </svg>
              {position.positions_available} openings
            </span>
          )}
          {position.salary_range && (
            <span className="inline-flex items-center gap-1">
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 7v10M9.5 9.5h5M9.5 14.5h5"
                />
              </svg>
              {position.salary_range}
            </span>
          )}
        </div>

        {position.closing_date && (
          <div className="mt-3">
            {closed ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M9 9l6 6M9 15l6-6" />
                </svg>
                Closed {Math.abs(days ?? 0)}d ago
              </span>
            ) : closingSoon ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 7v5l3 2"
                  />
                </svg>
                {days === 0 ? "Closes today" : `Closes in ${days}d`}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path strokeLinecap="round" d="M8 3v4M16 3v4M3 11h18" />
                </svg>
                Closes{" "}
                {formatIsoDate(position.closing_date, {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        {position.is_active ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7AB800]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7AB800]" />
            Published
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Draft
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onView();
          }}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#0072CE] transition hover:bg-[#0072CE]/10 focus:outline-none focus:ring-2 focus:ring-[#0072CE]/40 dark:text-blue-400"
        >
          View details
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 12h14M13 6l6 6-6 6"
            />
          </svg>
        </button>
      </div>
    </article>
  );
}