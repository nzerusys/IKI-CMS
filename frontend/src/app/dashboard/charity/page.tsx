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
type CharityImage = {
  id: number;
  url: string | null;
  caption: string;
  display_order: number;
};

type CharityActivity = {
  id: number;
  title: string;
  description: string;
  category: string;
  category_display: string;
  location: string;
  activity_date: string | null;
  beneficiaries: string;
  status: string;
  status_display: string;
  include_location: boolean;
  include_date: boolean;
  include_beneficiaries: boolean;
  featured: boolean;
  is_active: boolean;
  images: CharityImage[];
  created_at: string;
};

type FormState = {
  title: string;
  description: string;
  category: string;
  location: string;
  activity_date: string;
  beneficiaries: string;
  status: string;
  include_location: boolean;
  include_date: boolean;
  include_beneficiaries: boolean;
  featured: boolean;
  is_active: boolean;
};

const EMPTY_FORM: FormState = {
  title: "",
  description: "",
  category: "other",
  location: "",
  activity_date: "",
  beneficiaries: "",
  status: "ongoing",
  include_location: false,
  include_date: false,
  include_beneficiaries: false,
  featured: false,
  is_active: true,
};

const MAX_IMAGES = 5;

const CATEGORIES = [
  { value: "education", label: "Education Support" },
  { value: "community", label: "Community Support" },
  { value: "health", label: "Health & Wellbeing" },
  { value: "food", label: "Food & Nutrition" },
  { value: "shelter", label: "Shelter & Housing" },
  { value: "other", label: "Other" },
];

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
];

const CATEGORY_STYLES: Record<string, string> = {
  education:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  community:
    "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  health:
    "bg-[#E31E24]/10 text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300",
  food:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  shelter:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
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
// PAGE
// ============================================================

export default function CharityPage() {
  const confirm = useConfirm();

  const [activities, setActivities] = useState<CharityActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CharityActivity | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });

  const [newImages, setNewImages] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<CharityImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<number[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [activeFilter, setActiveFilter] = useState<string>("all");

  // ---------- load ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      try {
        const data = await apiFetch<CharityActivity[]>("/api/charity/");
        if (!cancelled) setActivities(data);
      } catch {
        if (!cancelled) setActivities([]);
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
    return activities.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (categoryFilter !== "all" && a.category !== categoryFilter)
        return false;
      if (activeFilter === "active" && !a.is_active) return false;
      if (activeFilter === "inactive" && a.is_active) return false;
      if (!q) return true;
      const haystack = [
        a.title,
        a.description,
        a.location,
        a.beneficiaries,
        a.category_display,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activities, search, statusFilter, categoryFilter, activeFilter]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    activeFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setActiveFilter("all");
  }

  // ---------- form open/close ----------
  function scrollToForm() {
    document
      .getElementById("charity-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetImages() {
    newPreviews.forEach((url) => URL.revokeObjectURL(url));
    setNewImages([]);
    setNewPreviews([]);
    setExistingImages([]);
    setRemovedImageIds([]);
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    resetImages();
    setError(null);
    setFormOpen(true);
    scrollToForm();
  }

  function openEdit(a: CharityActivity) {
    setEditing(a);
    setForm({
      title: a.title,
      description: a.description || "",
      category: a.category,
      location: a.location || "",
      activity_date: a.activity_date || "",
      beneficiaries: a.beneficiaries || "",
      status: a.status,
      include_location: a.include_location,
      include_date: a.include_date,
      include_beneficiaries: a.include_beneficiaries,
      featured: a.featured,
      is_active: a.is_active,
    });
    newPreviews.forEach((url) => URL.revokeObjectURL(url));
    setNewImages([]);
    setNewPreviews([]);
    setExistingImages(a.images || []);
    setRemovedImageIds([]);
    setError(null);
    setFormOpen(true);
    scrollToForm();
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    resetImages();
    setError(null);
  }

  // ---------- images ----------
  const visibleExisting = existingImages.filter(
    (img) => !removedImageIds.includes(img.id)
  );
  const totalImages = visibleExisting.length + newImages.length;

  function handleImagesChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const remaining = MAX_IMAGES - totalImages;
    if (remaining <= 0) {
      setError(`Maximum ${MAX_IMAGES} images per activity.`);
      return;
    }
    const toAdd = files.slice(0, remaining);
    setNewImages((prev) => [...prev, ...toAdd]);
    const previews = toAdd.map((f) => URL.createObjectURL(f));
    setNewPreviews((prev) => [...prev, ...previews]);
  }

  function removeNewImage(idx: number) {
    URL.revokeObjectURL(newPreviews[idx]);
    setNewImages((prev) => prev.filter((_, i) => i !== idx));
    setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
  }

  function removeExistingImage(id: number) {
    setRemovedImageIds((prev) => [...prev, id]);
  }

  function undoRemoveExisting(id: number) {
    setRemovedImageIds((prev) => prev.filter((x) => x !== id));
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
    fd.append("status", form.status);
    fd.append("location", form.location.trim());
    fd.append("activity_date", form.activity_date || "");
    fd.append("beneficiaries", form.beneficiaries.trim());

    const flags: Array<keyof FormState> = [
      "include_location",
      "include_date",
      "include_beneficiaries",
      "featured",
      "is_active",
    ];
    for (const f of flags) {
      fd.append(f, form[f] ? "true" : "false");
    }

    newImages.forEach((img) => fd.append("images", img));
    if (removedImageIds.length > 0) {
      fd.append("remove_image_ids", JSON.stringify(removedImageIds));
    }

    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/charity/${editing.id}/`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        await apiFetch("/api/charity/", { method: "POST", body: fd });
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
  async function handleDelete(a: CharityActivity) {
    const ok = await confirm({
      title: "Delete charity activity?",
      message: `"${a.title}" and all its attached photos will be permanently removed.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/charity/${a.id}/`, { method: "DELETE" });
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
            Charity Drive
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Publish charitable activities: school fees, community support,
            food drives, and more.
          </p>
        </div>
        {!formOpen && (
          <button
            onClick={openCreate}
            className="w-full rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] sm:w-auto sm:py-2"
          >
            + Add Charity Activity
          </button>
        )}
      </div>

      {/* ---------- Form ---------- */}
      {formOpen && (
        <form
          id="charity-form"
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#003B7A] dark:text-blue-300">
              {editing ? "Edit charity activity" : "New charity activity"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>

          {/* Title */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Title <span className="text-[#E31E24]">*</span>
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              disabled={submitting}
              placeholder="e.g. Back-to-School Fees Support for 50 Students"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Category + Status */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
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
              rows={5}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              disabled={submitting}
              placeholder="Describe the activity. Leave a blank line between paragraphs."
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Tip: leave a blank line between paragraphs — they will render as
              separate blocks.
            </p>
          </div>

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
              placeholder="e.g. Lilongwe, Malawi"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FieldBlock>

          {/* Date */}
          <FieldBlock
            label="Activity Date"
            checked={form.include_date}
            onToggle={() => setField("include_date", !form.include_date)}
            disabled={submitting}
          >
            <input
              type="date"
              value={form.activity_date}
              onChange={(e) => setField("activity_date", e.target.value)}
              disabled={submitting}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FieldBlock>

          {/* Beneficiaries */}
          <FieldBlock
            label="Beneficiaries"
            checked={form.include_beneficiaries}
            onToggle={() =>
              setField("include_beneficiaries", !form.include_beneficiaries)
            }
            disabled={submitting}
          >
            <input
              type="text"
              value={form.beneficiaries}
              onChange={(e) => setField("beneficiaries", e.target.value)}
              disabled={submitting}
              placeholder="e.g. 50 students, 120 households"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FieldBlock>

          {/* Images */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Photos{" "}
                <span className="text-slate-400">
                  ({totalImages}/{MAX_IMAGES})
                </span>
              </label>
              {totalImages < MAX_IMAGES && (
                <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800">
                  + Add photos
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImagesChange}
                    disabled={submitting}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {totalImages === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400 dark:border-slate-700">
                No photos yet — tap &quot;Add photos&quot; to upload up to{" "}
                {MAX_IMAGES} images.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                {visibleExisting.map((img) => (
                  <div
                    key={`existing-${img.id}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
                  >
                    {img.url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaUrl(img.url) || ""}
                        alt={img.caption || "Charity photo"}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeExistingImage(img.id)}
                      disabled={submitting}
                      title="Remove photo"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-100 transition hover:bg-[#E31E24] sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <svg
                        className="h-3 w-3"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path strokeLinecap="round" d="M6 6l12 12M6 18L18 6" />
                      </svg>
                    </button>
                  </div>
                ))}

                {existingImages
                  .filter((img) => removedImageIds.includes(img.id))
                  .map((img) => (
                    <div
                      key={`removed-${img.id}`}
                      className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-[#E31E24]/40 bg-slate-50 dark:bg-slate-900"
                    >
                      <div className="text-center">
                        <p className="text-[10px] font-medium text-[#b91c1c]">
                          Will be removed
                        </p>
                        <button
                          type="button"
                          onClick={() => undoRemoveExisting(img.id)}
                          disabled={submitting}
                          className="mt-1 text-[10px] font-medium text-[#0072CE] hover:underline"
                        >
                          Undo
                        </button>
                      </div>
                    </div>
                  ))}

                {newImages.map((file, idx) => (
                  <div
                    key={`new-${idx}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[#0072CE]/40 bg-slate-100 dark:bg-slate-800"
                  >
                    {newPreviews[idx] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={newPreviews[idx]}
                        alt={file.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                    {submitting && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                        <svg
                          className="h-5 w-5 animate-spin text-white"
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
                    <button
                      type="button"
                      onClick={() => removeNewImage(idx)}
                      disabled={submitting}
                      title="Remove photo"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-100 transition hover:bg-[#E31E24] sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <svg
                        className="h-3 w-3"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path strokeLinecap="round" d="M6 6l12 12M6 18L18 6" />
                      </svg>
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 truncate bg-black/60 px-1.5 py-0.5 text-[9px] text-white">
                      {file.name}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-2 text-[11px] text-slate-400">
              Max {MAX_IMAGES} images · 5 MB each · image files only
            </p>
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
                  Featured activity
                </p>
                <p className="text-[11px] text-slate-400">
                  Featured items appear first on the public page.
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
                  Uncheck to hide this activity from visitors without deleting
                  it.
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
                ? newImages.length > 0
                  ? `Uploading ${newImages.length} image${
                      newImages.length === 1 ? "" : "s"
                    }…`
                  : "Saving…"
                : editing
                  ? "Save changes"
                  : "Publish activity"}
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
              placeholder="Search activities by title, description, location…"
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

        {!loading && activities.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Showing{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {filtered.length}
            </strong>{" "}
            of {activities.length} activit
            {activities.length === 1 ? "y" : "ies"}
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
      ) : activities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No charity activities yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &quot;Add Charity Activity&quot; to publish the first one.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No activities match your filters.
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
                    <th className="px-4 py-3">Activity</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((a) => (
                    <CharityRow
                      key={a.id}
                      activity={a}
                      onEdit={() => openEdit(a)}
                      onDelete={() => handleDelete(a)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((a) => (
              <CharityMobileCard
                key={a.id}
                activity={a}
                onEdit={() => openEdit(a)}
                onDelete={() => handleDelete(a)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================
// Desktop CharityRow
// ============================================================

function CharityRow({
  activity,
  onEdit,
  onDelete,
}: {
  activity: CharityActivity;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const cover = activity.images?.[0];
  const coverSrc = cover ? mediaUrl(cover.url) : null;
  const details = getDetails(activity);

  return (
    <tr className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-2 ring-slate-100 dark:bg-slate-800 dark:ring-slate-800">
            {coverSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverSrc}
                alt={activity.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-400">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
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
            {activity.images.length > 1 && (
              <span className="absolute bottom-0 right-0 rounded-tl bg-black/70 px-1 text-[9px] font-medium text-white">
                +{activity.images.length - 1}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                {activity.title}
              </p>
              {activity.featured && (
                <span
                  title="Featured"
                  className="shrink-0 rounded-full bg-[#E31E24] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white"
                >
                  ★
                </span>
              )}
            </div>
            {activity.description && (
              <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                {activity.description}
              </p>
            )}
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
            CATEGORY_STYLES[activity.category] ||
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          {activity.category_display}
        </span>
      </td>

      <td className="px-4 py-3">
        {details.length === 0 ? (
          <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
        ) : (
          <div className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
            {details.map((d, i) => (
              <div key={i} className="flex items-center gap-1">
                {d.icon}
                <span className="truncate">{d.text}</span>
              </div>
            ))}
          </div>
        )}
      </td>

      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
            STATUS_STYLES[activity.status] ||
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              STATUS_DOTS[activity.status] || "bg-slate-400"
            }`}
          />
          {activity.status_display}
        </span>
      </td>

      <td className="px-4 py-3">
        <VisibilityPill active={activity.is_active} />
      </td>

      <td className="px-4 py-3 text-right">
        <div className="flex justify-end gap-1">
          <button
            onClick={onEdit}
            aria-label={`Edit ${activity.title}`}
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            aria-label={`Delete ${activity.title}`}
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
// Mobile CharityCard
// ============================================================

function CharityMobileCard({
  activity,
  onEdit,
  onDelete,
}: {
  activity: CharityActivity;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const cover = activity.images?.[0];
  const coverSrc = cover ? mediaUrl(cover.url) : null;
  const details = getDetails(activity);

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="relative aspect-video w-full bg-slate-100 dark:bg-slate-800">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={activity.title}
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
        {activity.featured && (
          <span className="absolute left-2 top-2 rounded-full bg-[#E31E24] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-md">
            ★ Featured
          </span>
        )}
        {activity.images.length > 1 && (
          <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white">
            +{activity.images.length - 1} photos
          </span>
        )}
      </div>

      <div className="p-4">
        <h3 className="line-clamp-2 text-base font-semibold text-slate-900 dark:text-slate-100">
          {activity.title}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
              CATEGORY_STYLES[activity.category] ||
              "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {activity.category_display}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              STATUS_STYLES[activity.status] ||
              "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                STATUS_DOTS[activity.status] || "bg-slate-400"
              }`}
            />
            {activity.status_display}
          </span>
        </div>

        {activity.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {activity.description}
          </p>
        )}

        {details.length > 0 && (
          <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            {details.map((d, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <span className="mt-0.5 shrink-0">{d.icon}</span>
                <span>{d.text}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
          <VisibilityPill active={activity.is_active} size="xs" />
          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            {new Date(activity.created_at).toLocaleDateString()}
          </span>
        </div>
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
// Shared helpers
// ============================================================

function getDetails(activity: CharityActivity) {
  const list: { text: string; icon: React.ReactNode }[] = [];
  if (activity.include_location && activity.location) {
    list.push({
      text: activity.location,
      icon: (
        <svg
          className="h-3 w-3 text-slate-400"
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
      ),
    });
  }
  if (activity.include_date && activity.activity_date) {
    list.push({
      text: new Date(activity.activity_date).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      icon: (
        <svg
          className="h-3 w-3 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <path strokeLinecap="round" d="M3 9h18M8 2v4M16 2v4" />
        </svg>
      ),
    });
  }
  if (activity.include_beneficiaries && activity.beneficiaries) {
    list.push({
      text: activity.beneficiaries,
      icon: (
        <svg
          className="h-3 w-3 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-2a4 4 0 0 0-3-3.87M16 2.13a4 4 0 0 1 0 7.75"
          />
        </svg>
      ),
    });
  }
  return list;
}

function VisibilityPill({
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
        Published
      </span>
    );
  }
  return (
    <span
      className={`${base} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Hidden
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