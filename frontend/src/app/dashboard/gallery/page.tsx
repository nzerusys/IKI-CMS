"use client";

import {
  ChangeEvent,
  DragEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { apiFetch, mediaUrl } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmModal";

// ---------- types ----------
type GalleryCategory =
  | "events"
  | "field"
  | "research"
  | "team"
  | "conference"
  | "community"
  | "training"
  | "other";

type GalleryImage = {
  id: number;
  gallery: number;
  image: string | null;
  image_name: string | null;
  caption: string;
  alt_text: string;
  display_order: number;
  created_at: string;
};

type Gallery = {
  id: number;
  title: string;
  description: string;
  cover_image: string | null;
  cover_image_name: string | null;
  category: GalleryCategory;
  category_display: string;
  event_date: string | null;
  location: string;
  photographer: string;
  tags: string;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  image_count: number;
  created_at: string;
  updated_at: string;
  images?: GalleryImage[];
};

type FormState = {
  title: string;
  description: string;
  category: GalleryCategory;
  event_date: string;
  location: string;
  photographer: string;
  tags: string;
  featured: boolean;
  is_active: boolean;
  display_order: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  description: "",
  category: "events",
  event_date: "",
  location: "",
  photographer: "",
  tags: "",
  featured: false,
  is_active: true,
  display_order: "0",
};

const MAX_COVER_MB = 5;
const MAX_PHOTO_MB = 10;

const CATEGORIES: { value: GalleryCategory; label: string }[] = [
  { value: "events", label: "Events" },
  { value: "field", label: "Field Work" },
  { value: "research", label: "Research" },
  { value: "team", label: "Team" },
  { value: "conference", label: "Conference" },
  { value: "community", label: "Community" },
  { value: "training", label: "Training" },
  { value: "other", label: "Other" },
];

const CATEGORY_STYLES: Record<string, string> = {
  events:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  field:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  research:
    "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  team: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  conference:
    "bg-[#E31E24]/10 text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300",
  community:
    "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300",
  training:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300",
  other:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

// ============================================================
// PAGE
// ============================================================

export default function GalleriesPage() {
  const confirm = useConfirm();

  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Editing state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Gallery | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });

  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);

  const editingIdRef = useRef<number | null>(null);

  // Bumping this triggers the scroll-to-form effect after the form renders.
  const [scrollTrigger, setScrollTrigger] = useState(0);

  // Viewing state (read-only preview modal)
  const [viewing, setViewing] = useState<Gallery | null>(null);
  const [loadingViewing, setLoadingViewing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [reorderingGalleryId, setReorderingGalleryId] = useState<number | null>(
    null
  );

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
        const data = await apiFetch<Gallery[]>("/api/galleries/");
        if (!cancelled) setGalleries(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load galleries."
          );
          setGalleries([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ---------- scroll-to-form effect ----------
  useEffect(() => {
    if (!formOpen || scrollTrigger === 0) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const frame = requestAnimationFrame(() => {
      const formEl = document.getElementById("gallery-form");
      if (!formEl) return;
      formEl.scrollIntoView({ behavior: "smooth", block: "start" });

      const titleEl = document.getElementById(
        "gallery-title-input"
      ) as HTMLInputElement | null;
      if (titleEl) {
        timer = setTimeout(
          () => titleEl.focus({ preventScroll: true }),
          350
        );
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
    return galleries.filter((g) => {
      if (categoryFilter !== "all" && g.category !== categoryFilter)
        return false;
      if (statusFilter === "published" && !g.is_active) return false;
      if (statusFilter === "draft" && g.is_active) return false;
      if (!q) return true;
      return [g.title, g.description, g.location, g.photographer, g.tags]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [galleries, search, categoryFilter, statusFilter]);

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
    editingIdRef.current = null;
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setImages([]);
    setLoadingImages(false);
    resetFiles();
    setError(null);
    setFormOpen(true);
    setScrollTrigger((t) => t + 1);
  }

  async function openEdit(g: Gallery) {
    editingIdRef.current = g.id;
    setEditing(g);
    setForm({
      title: g.title,
      description: g.description || "",
      category: g.category,
      event_date: g.event_date || "",
      location: g.location || "",
      photographer: g.photographer || "",
      tags: g.tags || "",
      featured: g.featured,
      is_active: g.is_active,
      display_order: String(g.display_order ?? 0),
    });
    setImages(g.images || []);
    setLoadingImages(true);
    resetFiles();
    setCoverPreview(mediaUrl(g.cover_image));
    setError(null);
    setFormOpen(true);
    setScrollTrigger((t) => t + 1);

    try {
      const full = await apiFetch<Gallery>(`/api/galleries/${g.id}/`);
      if (editingIdRef.current === g.id) {
        setEditing(full);
        setImages(full.images || []);
      }
    } catch (err) {
      if (editingIdRef.current === g.id) {
        setError(
          err instanceof Error ? err.message : "Could not load photos."
        );
      }
    } finally {
      if (editingIdRef.current === g.id) {
        setLoadingImages(false);
      }
    }
  }

  function closeForm() {
    editingIdRef.current = null;
    setFormOpen(false);
    setEditing(null);
    setImages([]);
    setLoadingImages(false);
    resetFiles();
    setError(null);
  }

  // ---------- viewing ----------
  async function openViewer(g: Gallery) {
    setViewing(g);
    setLoadingViewing(true);
    setError(null);
    try {
      const full = await apiFetch<Gallery>(`/api/galleries/${g.id}/`);
      setViewing(full);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load gallery."
      );
    } finally {
      setLoadingViewing(false);
    }
  }

  function closeViewer() {
    setViewing(null);
    setLoadingViewing(false);
  }

  function editFromViewer() {
    if (!viewing) return;
    const g = viewing;
    closeViewer();
    openEdit(g);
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
    fd.append("description", form.description);
    fd.append("category", form.category);
    fd.append("event_date", form.event_date || "");
    fd.append("location", form.location.trim());
    fd.append("photographer", form.photographer.trim());
    fd.append("tags", form.tags.trim());
    fd.append("featured", form.featured ? "true" : "false");
    fd.append("is_active", form.is_active ? "true" : "false");
    fd.append("display_order", form.display_order || "0");
    if (cover) fd.append("cover_image", cover);
    if (removeCover) fd.append("remove_cover", "true");

    setSubmitting(true);
    try {
      if (editing) {
        const updated = await apiFetch<Gallery>(
          `/api/galleries/${editing.id}/`,
          { method: "PATCH", body: fd }
        );
        setEditing(updated);
        setImages(updated.images || []);
      } else {
        const created = await apiFetch<Gallery>("/api/galleries/", {
          method: "POST",
          body: fd,
        });
        editingIdRef.current = created.id;
        setEditing(created);
        setImages(created.images || []);
        setForm({
          title: created.title,
          description: created.description || "",
          category: created.category,
          event_date: created.event_date || "",
          location: created.location || "",
          photographer: created.photographer || "",
          tags: created.tags || "",
          featured: created.featured,
          is_active: created.is_active,
          display_order: String(created.display_order ?? 0),
        });
        resetFiles();
        setCoverPreview(mediaUrl(created.cover_image));
        // No re-scroll — the user is already at the form.
      }
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSubmitting(false);
    }
  }

  // ---------- delete gallery ----------
  async function handleDeleteGallery(g: Gallery) {
    const ok = await confirm({
      title: "Delete gallery?",
      message: `"${g.title}" and all ${g.image_count} photo${
        g.image_count === 1 ? "" : "s"
      } inside will be permanently removed.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/galleries/${g.id}/`, { method: "DELETE" });
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  // ---------- reorder galleries ----------
  async function moveGallery(idx: number, dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= filtered.length) return;

    const reordered = [...filtered];
    [reordered[idx], reordered[j]] = [reordered[j], reordered[idx]];

    setGalleries((prev) =>
      prev.map((g) => {
        const found = reordered.find((r) => r.id === g.id);
        return found ? { ...g, display_order: reordered.indexOf(found) } : g;
      })
    );

    setReorderingGalleryId(reordered[idx].id);
    try {
      await apiFetch("/api/galleries/reorder/", {
        method: "POST",
        body: JSON.stringify({ order: reordered.map((g) => g.id) }),
      });
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder.");
      setRefreshKey((k) => k + 1);
    } finally {
      setReorderingGalleryId(null);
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
            Photo Gallery
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organise albums, view them, and reorder photos.
          </p>
        </div>
        {!formOpen && (
          <button
            onClick={openCreate}
            className="w-full rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] sm:w-auto sm:py-2"
          >
            + New Gallery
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
        <div className="space-y-5">
          <form
            id="gallery-form"
            onSubmit={handleSubmit}
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#003B7A] dark:text-blue-300">
                {editing ? "Edit gallery" : "New gallery"}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>

            {/* Cover */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Cover image{" "}
                <span className="text-slate-400">(optional)</span>
              </label>
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <div className="relative h-28 w-36 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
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
                    Max {MAX_COVER_MB} MB. Image only.
                  </p>
                </div>
              </div>
            </div>

            {/* Title + Category */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Title <span className="text-[#E31E24]">*</span>
                </label>
                <input
                  id="gallery-title-input"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setField("title", e.target.value)}
                  disabled={submitting}
                  maxLength={200}
                  placeholder="e.g. Community Health Outreach 2024"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setField("category", e.target.value as GalleryCategory)
                  }
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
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
                placeholder="What is this gallery about?"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            {/* Date + Location */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Event date{" "}
                  <span className="text-slate-400">(optional)</span>
                </label>
                <input
                  type="date"
                  value={form.event_date}
                  onChange={(e) => setField("event_date", e.target.value)}
                  disabled={submitting}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setField("location", e.target.value)}
                  disabled={submitting}
                  maxLength={200}
                  placeholder="e.g. Lilongwe, Malawi"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Photographer + Tags */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Photographer / credit
                </label>
                <input
                  type="text"
                  value={form.photographer}
                  onChange={(e) => setField("photographer", e.target.value)}
                  disabled={submitting}
                  maxLength={200}
                  placeholder="Photo: John Banda"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Tags{" "}
                  <span className="text-slate-400">(comma-separated)</span>
                </label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) => setField("tags", e.target.value)}
                  disabled={submitting}
                  maxLength={300}
                  placeholder="outreach, health, 2024"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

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
                    Featured gallery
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
                Close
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
                  ? "Saving…"
                  : editing
                    ? "Save details"
                    : "Create gallery"}
              </button>
            </div>
          </form>

          {/* ---------- Photo panel ---------- */}
          {editing && (
            <PhotoManager
              galleryId={editing.id}
              images={images}
              loading={loadingImages}
              onImagesChange={setImages}
              onError={setError}
            />
          )}
        </div>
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
              placeholder="Search by title, description, location, tags…"
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All visibility</option>
              <option value="published">Published</option>
              <option value="draft">Hidden</option>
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

        {!loading && galleries.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Showing{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {filtered.length}
            </strong>{" "}
            of {galleries.length} galler{galleries.length === 1 ? "y" : "ies"}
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
      ) : galleries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No galleries yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &quot;New Gallery&quot; to create your first album.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No galleries match your filters.
          </p>
          <button
            onClick={clearFilters}
            className="mt-3 text-xs font-medium text-[#0072CE] hover:underline dark:text-blue-400"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g, idx) => (
            <GalleryCard
              key={g.id}
              gallery={g}
              index={idx}
              total={filtered.length}
              busy={reorderingGalleryId === g.id}
              onView={() => openViewer(g)}
              onEdit={() => openEdit(g)}
              onDelete={() => handleDeleteGallery(g)}
              onMoveUp={() => moveGallery(idx, -1)}
              onMoveDown={() => moveGallery(idx, 1)}
            />
          ))}
        </div>
      )}

      {/* ---------- Viewer modal ---------- */}
      {viewing && (
        <GalleryViewer
          gallery={viewing}
          loading={loadingViewing}
          onClose={closeViewer}
          onEdit={editFromViewer}
        />
      )}
    </div>
  );
}

// ============================================================
// Gallery card
// ============================================================

function GalleryCard({
  gallery,
  index,
  total,
  busy,
  onView,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: {
  gallery: Gallery;
  index: number;
  total: number;
  busy: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const coverSrc = mediaUrl(gallery.cover_image);
  const catStyle =
    CATEGORY_STYLES[gallery.category] || CATEGORY_STYLES.other;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div
        className="relative aspect-[4/3] w-full cursor-pointer bg-slate-100 dark:bg-slate-800"
        onClick={onView}
        title="Click to view gallery"
      >
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={gallery.title}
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
        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          {gallery.image_count} photo{gallery.image_count === 1 ? "" : "s"}
        </span>
        {gallery.featured && (
          <span className="absolute right-2 top-2 rounded-full bg-[#E31E24] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-md">
            ★
          </span>
        )}
        {!gallery.is_active && (
          <span className="absolute bottom-2 left-2 rounded-full bg-slate-700/80 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            Hidden
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-base font-semibold text-slate-900 dark:text-slate-100">
            {gallery.title}
          </h3>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${catStyle}`}
          >
            {gallery.category_display}
          </span>
          {gallery.event_date && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {new Date(gallery.event_date).toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
              })}
            </span>
          )}
        </div>

        {gallery.description && (
          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {gallery.description}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={busy || index === 0}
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
              onClick={onMoveDown}
              disabled={busy || index === total - 1}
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
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onView}
              title="View gallery"
              className="rounded-md border border-[#0072CE]/30 bg-[#0072CE]/5 px-2.5 py-1 text-xs font-medium text-[#003B7A] transition hover:bg-[#0072CE] hover:text-white dark:border-blue-500/40 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white"
            >
              View
            </button>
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
      </div>
    </article>
  );
}

// ============================================================
// PhotoManager (edit-mode)
// ============================================================

function PhotoManager({
  galleryId,
  images,
  loading,
  onImagesChange,
  onError,
}: {
  galleryId: number;
  images: GalleryImage[];
  loading: boolean;
  onImagesChange: (imgs: GalleryImage[]) => void;
  onError: (msg: string | null) => void;
}) {
  const confirm = useConfirm();

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingCaptionId, setEditingCaptionId] = useState<number | null>(null);
  const [captionDraft, setCaptionDraft] = useState("");
  const [altDraft, setAltDraft] = useState("");

  const [viewingIdx, setViewingIdx] = useState<number | null>(null);

  useEffect(() => {
    if (viewingIdx === null) return;
    if (viewingIdx >= images.length) {
      Promise.resolve().then(() =>
        setViewingIdx(images.length > 0 ? images.length - 1 : null)
      );
    }
  }, [images.length, viewingIdx]);

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = "";

    onError(null);
    setUploading(true);

    const uploaded: GalleryImage[] = [];
    const failed: { name: string; reason: string }[] = [];
    const total = files.length;

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setUploadProgress({ done: i + 1, total });

      if (f.size > MAX_PHOTO_MB * 1024 * 1024) {
        failed.push({
          name: f.name,
          reason: `larger than ${MAX_PHOTO_MB} MB`,
        });
        continue;
      }

      const fd = new FormData();
      fd.append("images", f);

      try {
        const created = await apiFetch<GalleryImage[]>(
          `/api/galleries/${galleryId}/images/`,
          { method: "POST", body: fd }
        );

        if (Array.isArray(created) && created.length > 0 && created[0]) {
          uploaded.push(created[0]);
        } else {
          failed.push({
            name: f.name,
            reason: "server returned an unexpected response",
          });
        }
      } catch (err) {
        failed.push({
          name: f.name,
          reason: err instanceof Error ? err.message : "upload failed",
        });
      }
    }

    setUploadProgress(null);
    setUploading(false);

    if (uploaded.length > 0) {
      onImagesChange([...images, ...uploaded]);
    }

    if (failed.length > 0) {
      if (uploaded.length === 0) {
        const first = failed[0];
        onError(
          failed.length === 1
            ? `"${first.name}" failed: ${first.reason}`
            : `All ${failed.length} uploads failed. First: "${first.name}" — ${first.reason}`
        );
      } else {
        const names = failed
          .map((x) => x.name)
          .slice(0, 3)
          .join(", ");
        const more = failed.length > 3 ? ` + ${failed.length - 3} more` : "";
        onError(
          `Uploaded ${uploaded.length} of ${total}. Skipped: ${names}${more}`
        );
      }
    }
  }

  async function handleDelete(img: GalleryImage) {
    const ok = await confirm({
      title: "Remove this photo?",
      message: "The photo will be removed from the gallery.",
      confirmText: "Remove",
      variant: "danger",
    });
    if (!ok) return;
    onError(null);
    setBusy(true);
    try {
      await apiFetch(`/api/gallery-images/${img.id}/`, { method: "DELETE" });
      onImagesChange(images.filter((i) => i.id !== img.id));
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not remove photo.");
    } finally {
      setBusy(false);
    }
  }

  async function move(idx: number, dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[idx], next[j]] = [next[j], next[idx]];
    await persistOrder(next);
  }

  async function handleDrop(targetIdx: number) {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      setOverIdx(null);
      return;
    }
    const next = [...images];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setDragIdx(null);
    setOverIdx(null);
    await persistOrder(next);
  }

  async function persistOrder(next: GalleryImage[]) {
    onImagesChange(next.map((img, idx) => ({ ...img, display_order: idx })));
    setBusy(true);
    try {
      await apiFetch(`/api/galleries/${galleryId}/images/reorder/`, {
        method: "POST",
        body: JSON.stringify({ order: next.map((i) => i.id) }),
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not reorder.");
      try {
        const fresh = await apiFetch<Gallery>(`/api/galleries/${galleryId}/`);
        onImagesChange(fresh.images || []);
      } catch {
        /* ignore */
      }
    } finally {
      setBusy(false);
    }
  }

  function startEdit(img: GalleryImage) {
    setEditingCaptionId(img.id);
    setCaptionDraft(img.caption || "");
    setAltDraft(img.alt_text || "");
  }

  function cancelEdit() {
    setEditingCaptionId(null);
    setCaptionDraft("");
    setAltDraft("");
  }

  async function saveCaption(img: GalleryImage) {
    setBusy(true);
    try {
      const updated = await apiFetch<GalleryImage>(
        `/api/gallery-images/${img.id}/`,
        {
          method: "PATCH",
          body: JSON.stringify({
            caption: captionDraft,
            alt_text: altDraft,
          }),
        }
      );
      onImagesChange(images.map((i) => (i.id === img.id ? updated : i)));
      cancelEdit();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not save caption.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-[#003B7A] dark:text-blue-300">
            Photos ({images.length})
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Drag photos to reorder. Click a photo to view it full-size.
          </p>
        </div>
        <label
          className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#0072CE]/40 bg-[#eef5fc] px-4 py-2 text-sm font-medium text-[#003B7A] transition hover:border-[#0072CE] hover:bg-[#e0edf9] ${
            uploading || busy ? "cursor-wait opacity-60" : ""
          }`}
        >
          {uploading ? (
            <>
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
              Uploading{" "}
              {uploadProgress
                ? `${uploadProgress.done}/${uploadProgress.total}`
                : "…"}
            </>
          ) : (
            <>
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
              Add photos
            </>
          )}
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleUpload}
            disabled={uploading || busy || loading}
            className="hidden"
          />
        </label>
      </div>

      {loading ? (
        <div className="rounded-lg border border-dashed border-slate-300 px-4 py-10 text-center dark:border-slate-700">
          <div className="mx-auto mb-2 h-5 w-5 animate-spin rounded-full border-2 border-[#0072CE] border-t-transparent" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading photos…
          </p>
        </div>
      ) : images.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 px-4 py-10 text-center dark:border-slate-700">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            No photos yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &quot;Add photos&quot; to upload — you can select multiple at
            once.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {images.map((img, idx) => {
            const src = mediaUrl(img.image);
            const isDragging = dragIdx === idx;
            const isOver = overIdx === idx && dragIdx !== idx;
            const isEditingCaption = editingCaptionId === img.id;

            return (
              <li
                key={img.id}
                draggable={!busy && !isEditingCaption}
                onDragStart={(e: DragEvent) => {
                  setDragIdx(idx);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e: DragEvent) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overIdx !== idx) setOverIdx(idx);
                }}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  handleDrop(idx);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                className={`group relative overflow-hidden rounded-lg border-2 bg-white transition dark:bg-slate-950 ${
                  isDragging
                    ? "border-[#0072CE] opacity-50"
                    : isOver
                      ? "border-[#E31E24] shadow-md"
                      : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div
                  className="relative aspect-square w-full cursor-zoom-in bg-slate-100 dark:bg-slate-800"
                  onClick={() => setViewingIdx(idx)}
                  title="Click to view full size"
                >
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={src}
                      alt={img.alt_text || img.caption || "Gallery photo"}
                      className="h-full w-full object-cover"
                      draggable={false}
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

                  <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                    {idx + 1}
                  </span>

                  <span
                    title="Drag to reorder"
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-2 top-2 flex h-7 w-7 cursor-grab items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm active:cursor-grabbing"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <circle cx="9" cy="6" r="1.5" />
                      <circle cx="15" cy="6" r="1.5" />
                      <circle cx="9" cy="12" r="1.5" />
                      <circle cx="15" cy="12" r="1.5" />
                      <circle cx="9" cy="18" r="1.5" />
                      <circle cx="15" cy="18" r="1.5" />
                    </svg>
                  </span>
                </div>

                <div className="space-y-2 p-2.5">
                  {isEditingCaption ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={captionDraft}
                        onChange={(e) => setCaptionDraft(e.target.value)}
                        placeholder="Caption"
                        className="block w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-[#0072CE] focus:ring-2 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        value={altDraft}
                        onChange={(e) => setAltDraft(e.target.value)}
                        placeholder="Alt text (for screen readers)"
                        className="block w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-[#0072CE] focus:ring-2 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => saveCaption(img)}
                          disabled={busy}
                          className="flex-1 rounded-md bg-[#0072CE] px-2 py-1 text-[11px] font-medium text-white transition hover:bg-[#003B7A] disabled:opacity-50"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={busy}
                          className="flex-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {img.caption ? (
                        <p className="line-clamp-2 text-[11px] text-slate-700 dark:text-slate-300">
                          {img.caption}
                        </p>
                      ) : (
                        <p className="text-[11px] italic text-slate-400">
                          No caption
                        </p>
                      )}
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => move(idx, -1)}
                          disabled={busy || idx === 0}
                          title="Move earlier"
                          className="flex h-7 flex-1 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:hover:bg-slate-800"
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
                              d="M15 18l-6-6 6-6"
                            />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(img)}
                          disabled={busy}
                          title="Edit caption"
                          className="flex h-7 flex-1 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:hover:bg-slate-800"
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
                              d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"
                            />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => move(idx, 1)}
                          disabled={busy || idx === images.length - 1}
                          title="Move later"
                          className="flex h-7 flex-1 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:hover:bg-slate-800"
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
                              d="M9 18l6-6-6-6"
                            />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(img)}
                          disabled={busy}
                          title="Delete photo"
                          className="flex h-7 flex-1 items-center justify-center rounded-md border border-[#E31E24]/30 text-[#b91c1c] transition hover:bg-[#E31E24]/10 disabled:opacity-30 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-950/30"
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
                              d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"
                            />
                          </svg>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {viewingIdx !== null && images[viewingIdx] && (
        <Lightbox
          images={images}
          index={viewingIdx}
          onClose={() => setViewingIdx(null)}
          onIndexChange={setViewingIdx}
        />
      )}
    </section>
  );
}

// ============================================================
// GalleryViewer (read-only modal)
// ============================================================

function GalleryViewer({
  gallery,
  loading,
  onClose,
  onEdit,
}: {
  gallery: Gallery;
  loading: boolean;
  onClose: () => void;
  onEdit: () => void;
}) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const images = gallery.images || [];

  // Lock body scroll while the viewer is mounted.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Escape closes the viewer, but only when the lightbox is NOT open —
  // the Lightbox has its own Escape handler that takes priority.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && lightboxIdx === null) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, lightboxIdx]);

  const coverSrc = mediaUrl(gallery.cover_image);
  const catStyle =
    CATEGORY_STYLES[gallery.category] || CATEGORY_STYLES.other;

  return (
    <>
      <div
        className="fixed inset-0 z-[90] overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={`View gallery: ${gallery.title}`}
      >
        <div
          className="relative mx-auto my-4 w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/70"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" d="M6 6l12 12M6 18L18 6" />
            </svg>
          </button>

          {/* Cover */}
          {coverSrc && (
            <div className="relative aspect-[16/6] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverSrc}
                alt={gallery.title}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {/* Body */}
          <div className="space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {gallery.title}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${catStyle}`}
                >
                  {gallery.category_display}
                </span>
                {gallery.event_date && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {new Date(gallery.event_date).toLocaleDateString(
                      undefined,
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }
                    )}
                  </span>
                )}
                {gallery.location && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 21s-7-5.686-7-11a7 7 0 1 1 14 0c0 5.314-7 11-7 11Z"
                      />
                      <circle cx="12" cy="10" r="2.5" />
                    </svg>
                    {gallery.location}
                  </span>
                )}
              </div>
            </div>

            {gallery.description && (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {gallery.description}
              </p>
            )}

            {gallery.photographer && (
              <p className="text-xs italic text-slate-500 dark:text-slate-400">
                {gallery.photographer}
              </p>
            )}

            {gallery.tags && (
              <div className="flex flex-wrap gap-1">
                {gallery.tags
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean)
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

            {/* Photos */}
            <div className="pt-2">
              <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                Photos ({images.length})
              </h3>

              {loading ? (
                <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
                  <div className="mx-auto mb-2 h-5 w-5 animate-spin rounded-full border-2 border-[#0072CE] border-t-transparent" />
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Loading photos…
                  </p>
                </div>
              ) : images.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No photos in this gallery.
                  </p>
                </div>
              ) : (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                  {images.map((img, idx) => {
                    const src = mediaUrl(img.image);
                    return (
                      <li key={img.id}>
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800"
                          title={img.caption || "View photo"}
                        >
                          {src ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={src}
                              alt={
                                img.alt_text || img.caption || "Gallery photo"
                              }
                              className="h-full w-full object-cover transition group-hover:scale-105"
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
                                <rect
                                  x="3"
                                  y="5"
                                  width="18"
                                  height="14"
                                  rx="2"
                                />
                                <circle cx="9" cy="11" r="1.5" />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="m21 17-5-5-8 7"
                                />
                              </svg>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
                          {img.caption && (
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 opacity-0 transition group-hover:opacity-100">
                              <p className="line-clamp-2 text-[10px] text-white">
                                {img.caption}
                              </p>
                            </div>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={onEdit}
                className="rounded-lg bg-[#E31E24] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c]"
              >
                Edit gallery
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxIdx !== null && images[lightboxIdx] && (
        <Lightbox
          images={images}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onIndexChange={setLightboxIdx}
        />
      )}
    </>
  );
}

// ============================================================
// Lightbox
// ============================================================

function Lightbox({
  images,
  index,
  onClose,
  onIndexChange,
}: {
  images: GalleryImage[];
  index: number;
  onClose: () => void;
  onIndexChange: (idx: number) => void;
}) {
  const img = images[index];

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && index > 0) {
        onIndexChange(index - 1);
      } else if (e.key === "ArrowRight" && index < images.length - 1) {
        onIndexChange(index + 1);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [index, images.length, onClose, onIndexChange]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const src = mediaUrl(img.image);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${images.length}`}
      onClick={onClose}
    >
      {/* close */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" d="M6 6l12 12M6 18L18 6" />
        </svg>
      </button>

      {/* prev */}
      {index > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onIndexChange(index - 1);
          }}
          aria-label="Previous photo"
          className="absolute left-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 18l-6-6 6-6"
            />
          </svg>
        </button>
      )}

      {/* next */}
      {index < images.length - 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onIndexChange(index + 1);
          }}
          aria-label="Next photo"
          className="absolute right-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 18l6-6-6-6"
            />
          </svg>
        </button>
      )}

      {/* image + caption */}
      <div
        className="flex max-h-full w-full max-w-5xl flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={img.alt_text || img.caption || "Gallery photo"}
            className="max-h-[75vh] max-w-full rounded-lg object-contain shadow-2xl"
          />
        ) : (
          <div className="flex h-64 w-full items-center justify-center rounded-lg bg-slate-800 text-slate-400">
            Image unavailable
          </div>
        )}

        <div className="mt-4 max-w-2xl text-center text-white">
          {img.caption && (
            <p className="text-sm font-medium">{img.caption}</p>
          )}
          {img.alt_text && (
            <p className="mt-1 text-xs text-white/70">{img.alt_text}</p>
          )}
          <p className="mt-2 text-[11px] uppercase tracking-wider text-white/60">
            {index + 1} / {images.length}
          </p>
        </div>
      </div>
    </div>
  );
}