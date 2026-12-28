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
type ServiceCategory =
  | "research"
  | "training"
  | "advisory"
  | "policy"
  | "data"
  | "community"
  | "health"
  | "other";

type Feature = { text: string };

type Service = {
  id: number;
  title: string;
  summary: string;
  description: string;
  icon: string;
  category: ServiceCategory;
  category_display: string;
  cover_image: string | null;
  cover_image_name: string | null;
  features: Feature[];
  featured: boolean;
  is_active: boolean;
  display_order: number;
  tags: string;
  created_at: string;
  updated_at: string;
};

type FormState = {
  title: string;
  summary: string;
  description: string;
  icon: string;
  category: ServiceCategory;
  features: string; // textarea — one feature per line
  tags: string;
  featured: boolean;
  is_active: boolean;
  display_order: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  summary: "",
  description: "",
  icon: "research",
  category: "research",
  features: "",
  tags: "",
  featured: false,
  is_active: true,
  display_order: "0",
};

const MAX_COVER_MB = 5;

// ---------- icon registry ----------
const SERVICE_ICONS = [
  { key: "research", label: "Research" },
  { key: "training", label: "Training" },
  { key: "advisory", label: "Advisory" },
  { key: "policy", label: "Policy" },
  { key: "data", label: "Data" },
  { key: "community", label: "Community" },
  { key: "health", label: "Health" },
  { key: "partnership", label: "Partnership" },
  { key: "innovation", label: "Innovation" },
  { key: "other", label: "Other" },
] as const;

const CATEGORIES: { value: ServiceCategory; label: string }[] = [
  { value: "research", label: "Research & Analysis" },
  { value: "training", label: "Training & Capacity Building" },
  { value: "advisory", label: "Advisory & Consulting" },
  { value: "policy", label: "Policy Development" },
  { value: "data", label: "Data & Statistics" },
  { value: "community", label: "Community Services" },
  { value: "health", label: "Health Services" },
  { value: "other", label: "Other" },
];

const CATEGORY_STYLES: Record<string, string> = {
  research:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  training:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  advisory:
    "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  policy:
    "bg-[#E31E24]/10 text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300",
  data: "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300",
  community:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  health:
    "bg-pink-100 text-pink-800 dark:bg-pink-500/20 dark:text-pink-300",
  other:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

// ============================================================
// PAGE
// ============================================================

export default function ServicesPage() {
  const confirm = useConfirm();

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });

  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [scrollTrigger, setScrollTrigger] = useState(0);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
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
        const data = await apiFetch<Service[]>("/api/services/");
        if (!cancelled) setServices(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load services."
          );
          setServices([]);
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
      const formEl = document.getElementById("service-form");
      if (!formEl) return;
      formEl.scrollIntoView({ behavior: "smooth", block: "start" });
      const titleEl = document.getElementById(
        "service-title-input"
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

  // ---------- derived ----------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (categoryFilter !== "all" && s.category !== categoryFilter)
        return false;
      if (statusFilter === "published" && !s.is_active) return false;
      if (statusFilter === "draft" && s.is_active) return false;
      if (!q) return true;
      return [s.title, s.summary, s.description, s.tags]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [services, search, categoryFilter, statusFilter]);

  const stats = useMemo(
    () => ({
      total: services.length,
      published: services.filter((s) => s.is_active).length,
      drafts: services.filter((s) => !s.is_active).length,
      featured: services.filter((s) => s.featured).length,
    }),
    [services]
  );

  const hasActiveFilters =
    search.trim().length > 0 ||
    categoryFilter !== "all" ||
    statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
  }

  // ---------- form open/close ----------
  function resetFiles() {
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCover(null);
    setCoverPreview(null);
    setRemoveCover(false);
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    resetFiles();
    setError(null);
    setFormOpen(true);
    setScrollTrigger((t) => t + 1);
  }

  function openEdit(s: Service) {
    setEditing(s);
    setForm({
      title: s.title,
      summary: s.summary || "",
      description: s.description || "",
      icon: s.icon || "research",
      category: s.category,
      features: (s.features || []).map((f) => f.text).join("\n"),
      tags: s.tags || "",
      featured: s.featured,
      is_active: s.is_active,
      display_order: String(s.display_order ?? 0),
    });
    resetFiles();
    setCoverPreview(mediaUrl(s.cover_image));
    setError(null);
    setFormOpen(true);
    setScrollTrigger((t) => t + 1);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    resetFiles();
    setError(null);
  }

  // ---------- cover ----------
  function handleCoverChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    if (f && f.size > MAX_COVER_MB * 1024 * 1024) {
      setError(`Cover must be ${MAX_COVER_MB} MB or smaller.`);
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
    fd.append("summary", form.summary);
    fd.append("description", form.description);
    fd.append("icon", form.icon);
    fd.append("category", form.category);
    fd.append("tags", form.tags.trim());
    fd.append("featured", form.featured ? "true" : "false");
    fd.append("is_active", form.is_active ? "true" : "false");
    fd.append("display_order", form.display_order || "0");

    // features: one per line → JSON list of {text}
    const featureItems = form.features
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text) => ({ text }));
    fd.append("features", JSON.stringify(featureItems));

    if (cover) fd.append("cover_image", cover);
    if (removeCover) fd.append("remove_cover", "true");

    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/services/${editing.id}/`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        await apiFetch("/api/services/", { method: "POST", body: fd });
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
  async function handleDelete(s: Service) {
    const ok = await confirm({
      title: "Delete service?",
      message: `"${s.title}" will be permanently removed.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/services/${s.id}/`, { method: "DELETE" });
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  // ============================================================
  // render
  // ============================================================
  return (
    <div className="space-y-6">
      {/* ---------- Hero header ---------- */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#003B7A] dark:text-blue-300 sm:text-3xl">
            Services
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage the services offered by the organisation.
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
                {stats.published}
              </strong>{" "}
              published
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>
              <strong className="text-amber-700 dark:text-amber-300">
                {stats.drafts}
              </strong>{" "}
              hidden
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>
              <strong className="text-[#b91c1c] dark:text-red-300">
                {stats.featured}
              </strong>{" "}
              featured
            </span>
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
            New service
          </button>
        )}
      </div>

      {error && !formOpen && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-4 py-3 text-sm text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          <svg
            className="mt-0.5 h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 8v4m0 3.5h.01" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* ---------- Form ---------- */}
      {formOpen && (
        <form
          id="service-form"
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#003B7A] dark:text-blue-300">
                {editing ? "Edit service" : "New service"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {editing
                  ? "Changes are visible immediately on save."
                  : "Define a new service for the organisation."}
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

          {/* Icon picker */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Icon
            </label>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {SERVICE_ICONS.map((ic) => (
                <button
                  key={ic.key}
                  type="button"
                  onClick={() => setField("icon", ic.key)}
                  disabled={submitting}
                  title={ic.label}
                  aria-label={`Select ${ic.label} icon`}
                  className={`flex h-12 items-center justify-center rounded-lg border-2 transition ${
                    form.icon === ic.key
                      ? "border-[#0072CE] bg-[#eef5fc] text-[#003B7A] shadow-sm dark:border-blue-400 dark:bg-blue-950/30 dark:text-blue-300"
                      : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-900"
                  }`}
                >
                  <ServiceIcon icon={ic.key} className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>

          {/* Title + category */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Title <span className="text-[#E31E24]">*</span>
              </label>
              <input
                id="service-title-input"
                type="text"
                required
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                disabled={submitting}
                maxLength={200}
                placeholder="e.g. Research & Policy Analysis"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setField("category", e.target.value as ServiceCategory)
                }
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Summary{" "}
              <span className="font-normal text-slate-400">
                (short blurb shown in cards)
              </span>
            </label>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setField("summary", e.target.value)}
              disabled={submitting}
              placeholder="One or two sentences summarising the service…"
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={6}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              disabled={submitting}
              placeholder="Full description of the service. Blank line separates paragraphs."
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Features */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Features{" "}
              <span className="font-normal text-slate-400">
                (one per line)
              </span>
            </label>
            <textarea
              rows={5}
              value={form.features}
              onChange={(e) => setField("features", e.target.value)}
              disabled={submitting}
              placeholder={"Policy advisory\nData collection and analysis\nCapacity building for local teams"}
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Each line becomes a bullet point on the public site.
            </p>
          </div>

          {/* Cover image */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Cover image{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <div className="flex flex-col items-start gap-4 sm:flex-row">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 sm:w-56">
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
                      className="h-8 w-8"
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
              <div className="flex-1 space-y-2">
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
                  16:9 recommended, max {MAX_COVER_MB} MB.
                </p>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Tags{" "}
              <span className="font-normal text-slate-400">
                (comma-separated)
              </span>
            </label>
            <input
              type="text"
              value={form.tags}
              onChange={(e) => setField("tags", e.target.value)}
              disabled={submitting}
              maxLength={300}
              placeholder="research, policy, analysis"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Featured + Active + Order */}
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
                  Pinned to top of public list.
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
                  Visible on public site
                </p>
                <p className="text-[11px] text-slate-400">
                  Uncheck to hide from visitors.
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
                  : "Create service"}
            </button>
          </div>
        </form>
      )}

      {/* ---------- Search + filters ---------- */}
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
            placeholder="Search services by title, summary, tags…"
            className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              categoryFilter === "all"
                ? "bg-[#003B7A] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategoryFilter(c.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                categoryFilter === c.value
                  ? "bg-[#003B7A] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All statuses</option>
            <option value="published">Visible only</option>
            <option value="draft">Hidden only</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Clear filters
            </button>
          )}

          {!loading && services.length > 0 && (
            <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500">
              Showing{" "}
              <strong className="text-slate-600 dark:text-slate-300">
                {filtered.length}
              </strong>{" "}
              of {services.length}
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
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#0072CE]/10 text-[#0072CE] dark:bg-blue-500/20 dark:text-blue-300">
            <ServiceIcon icon="other" className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-800 dark:text-slate-100">
            No services yet
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add the first service offered by the organisation.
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
            New service
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No services match your filters.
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
          {filtered.map((s) => (
            <ServiceCard
              key={s.id}
              service={s}
              onEdit={() => openEdit(s)}
              onDelete={() => handleDelete(s)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Service card
// ============================================================

function ServiceCard({
  service,
  onEdit,
  onDelete,
}: {
  service: Service;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const catStyle =
    CATEGORY_STYLES[service.category] || CATEGORY_STYLES.other;
  const featureCount = (service.features || []).length;

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg dark:bg-slate-900 ${
        service.featured
          ? "border-[#E31E24]/40 dark:border-red-500/40"
          : "border-slate-200 dark:border-slate-800"
      }`}
    >
      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#003B7A] to-[#0072CE] text-white shadow-md shadow-[#003B7A]/25 ring-1 ring-inset ring-white/10">
            <ServiceIcon icon={service.icon} className="h-7 w-7" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-900 transition-colors group-hover:text-[#003B7A] dark:text-slate-100 dark:group-hover:text-blue-300">
                {service.title}
              </h3>
              {service.featured && (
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
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${catStyle}`}
              >
                {service.category_display}
              </span>
              {featureCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <svg
                    className="h-2.5 w-2.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 6h16M4 12h16M4 18h10"
                    />
                  </svg>
                  {featureCount} feature{featureCount === 1 ? "" : "s"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Summary */}
        {service.summary && (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {service.summary}
          </p>
        )}

        {/* Tags */}
        {service.tags && (
          <div className="mt-3 flex flex-wrap gap-1">
            {service.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 3)
              .map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
          </div>
        )}
      </div>

      {/* Footer — status + order + actions */}
      <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          {service.is_active ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7AB800]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7AB800]" />
              Published
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Hidden
            </span>
          )}
          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
            Order: {service.display_order}
          </span>
        </div>

        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded-md border border-[#E31E24]/30 px-2.5 py-1 text-xs font-medium text-[#b91c1c] transition hover:bg-[#E31E24]/5 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

// ============================================================
// ServiceIcon — inline SVGs so the admin page has no icon dependency
// ============================================================

function ServiceIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const paths: Record<string, React.ReactNode> = {
    research: (
      <>
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <path d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6M9 12h6M9 16h4" />
      </>
    ),
    training: (
      <>
        <path d="M22 10 12 5 2 10l10 5 10-5z" />
        <path d="M6 12v5c0 1 2 3 6 3s6-2 6-3v-5" />
      </>
    ),
    advisory: (
      <>
        <path d="M3 17l6-6 4 4 8-8" />
        <path d="M14 7h7v7" />
      </>
    ),
    policy: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    data: (
      <>
        <path d="M3 3v18h18" />
        <path d="M8 17V9M13 17V5M18 17v-6" />
      </>
    ),
    community: (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    health: (
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    ),
    partnership: (
      <>
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </>
    ),
    innovation: (
      <>
        <path d="M9 18h6M10 22h4" />
        <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" />
      </>
    ),
    other: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[icon] || paths.other}
    </svg>
  );
}