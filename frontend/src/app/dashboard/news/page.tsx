"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { apiFetch, mediaUrl } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmModal";

// ---------- types ----------
type NewsCategory = "news" | "activity" | "announcement" | "event" | "other";

type NewsArticle = {
  id: number;
  title: string;
  category: NewsCategory;
  category_display: string;
  excerpt: string;
  content: string;
  cover_image: string | null;
  cover_image_name: string | null;
  author: string;
  location: string;
  event_date: string | null;
  published_at: string | null;
  is_published: boolean;
  featured: boolean;
  display_order: number;
  tags: string;
  created_at: string;
  updated_at: string;
};

type FormState = {
  title: string;
  category: NewsCategory;
  excerpt: string;
  content: string;
  author: string;
  location: string;
  event_date: string;
  published_at: string;
  tags: string;
  featured: boolean;
  is_published: boolean;
  display_order: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  category: "news",
  excerpt: "",
  content: "",
  author: "",
  location: "",
  event_date: "",
  published_at: "",
  tags: "",
  featured: false,
  is_published: false,
  display_order: "0",
};

const MAX_COVER_MB = 5;

const CATEGORIES: { value: NewsCategory; label: string }[] = [
  { value: "news", label: "News" },
  { value: "activity", label: "Activity" },
  { value: "announcement", label: "Announcement" },
  { value: "event", label: "Event" },
  { value: "other", label: "Other" },
];

const CATEGORY_STYLES: Record<string, string> = {
  news: "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  activity:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  announcement:
    "bg-[#E31E24]/10 text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300",
  event:
    "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  other: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

function readingTime(content: string): string | null {
  if (!content || !content.trim()) return null;
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// ============================================================
// PAGE
// ============================================================

export default function NewsPage() {
  const confirm = useConfirm();

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NewsArticle | null>(null);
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
        const data = await apiFetch<NewsArticle[]>("/api/news/");
        if (!cancelled) setArticles(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load articles."
          );
          setArticles([]);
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
      const formEl = document.getElementById("news-form");
      if (!formEl) return;
      formEl.scrollIntoView({ behavior: "smooth", block: "start" });
      const titleEl = document.getElementById(
        "news-title-input"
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
    return articles.filter((a) => {
      if (categoryFilter !== "all" && a.category !== categoryFilter)
        return false;
      if (statusFilter === "published" && !a.is_published) return false;
      if (statusFilter === "draft" && a.is_published) return false;
      if (!q) return true;
      return [a.title, a.excerpt, a.content, a.author, a.tags, a.location]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [articles, search, categoryFilter, statusFilter]);

  const stats = useMemo(
    () => ({
      total: articles.length,
      published: articles.filter((a) => a.is_published).length,
      drafts: articles.filter((a) => !a.is_published).length,
      featured: articles.filter((a) => a.featured).length,
    }),
    [articles]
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

  function openEdit(a: NewsArticle) {
    setEditing(a);
    setForm({
      title: a.title,
      category: a.category,
      excerpt: a.excerpt || "",
      content: a.content || "",
      author: a.author || "",
      location: a.location || "",
      event_date: a.event_date || "",
      published_at: a.published_at || "",
      tags: a.tags || "",
      featured: a.featured,
      is_published: a.is_published,
      display_order: String(a.display_order ?? 0),
    });
    resetFiles();
    setCoverPreview(mediaUrl(a.cover_image));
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

  // Auto-stamp published_at when "publish" is ticked on a fresh article
  function togglePublished(checked: boolean) {
    setForm((prev) => {
      if (checked && !prev.published_at) {
        return {
          ...prev,
          is_published: true,
          published_at: new Date().toISOString().slice(0, 10),
        };
      }
      return { ...prev, is_published: checked };
    });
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
    fd.append("category", form.category);
    fd.append("excerpt", form.excerpt);
    fd.append("content", form.content);
    fd.append("author", form.author.trim());
    fd.append("location", form.location.trim());
    fd.append("event_date", form.event_date || "");
    fd.append("published_at", form.published_at || "");
    fd.append("tags", form.tags.trim());
    fd.append("featured", form.featured ? "true" : "false");
    fd.append("is_published", form.is_published ? "true" : "false");
    fd.append("display_order", form.display_order || "0");
    if (cover) fd.append("cover_image", cover);
    if (removeCover) fd.append("remove_cover", "true");

    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/news/${editing.id}/`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        await apiFetch("/api/news/", { method: "POST", body: fd });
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
  async function handleDelete(a: NewsArticle) {
    const ok = await confirm({
      title: "Delete article?",
      message: `"${a.title}" will be permanently removed.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/news/${a.id}/`, { method: "DELETE" });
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
            News &amp; Activities
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Publish updates, activity reports, announcements and events.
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
              draft{stats.drafts === 1 ? "" : "s"}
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
            New article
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
          id="news-form"
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#003B7A] dark:text-blue-300">
                {editing ? "Edit article" : "New article"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {editing
                  ? "Changes go live as soon as you save."
                  : "Draft first, publish when ready."}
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

          {/* Cover */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Cover image{" "}
              <span className="text-slate-400">(optional)</span>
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

          {/* Title */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Title <span className="text-[#E31E24]">*</span>
            </label>
            <input
              id="news-title-input"
              type="text"
              required
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              disabled={submitting}
              maxLength={300}
              placeholder="e.g. IKI launches new community health programme"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Category + Author */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setField("category", e.target.value as NewsCategory)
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
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Author
              </label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setField("author", e.target.value)}
                disabled={submitting}
                maxLength={200}
                placeholder="e.g. Communications Team"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Excerpt */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Excerpt{" "}
              <span className="text-slate-400">
                (short summary shown in cards)
              </span>
            </label>
            <textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => setField("excerpt", e.target.value)}
              disabled={submitting}
              placeholder="One or two sentences summarising the article…"
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Leave blank to auto-generate from the content.
            </p>
          </div>

          {/* Content */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Content
            </label>
            <textarea
              rows={12}
              value={form.content}
              onChange={(e) => setField("content", e.target.value)}
              disabled={submitting}
              placeholder="Write the article body. Blank line separates paragraphs."
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Location + Event date + Publish date */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Location
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setField("location", e.target.value)}
                disabled={submitting}
                maxLength={200}
                placeholder="e.g. Lilongwe"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Event date{" "}
                <span className="text-slate-400">(for activities)</span>
              </label>
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setField("event_date", e.target.value)}
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Published date
              </label>
              <input
                type="date"
                value={form.published_at}
                onChange={(e) => setField("published_at", e.target.value)}
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Tags{" "}
              <span className="text-slate-400">(comma-separated)</span>
            </label>
            <input
              type="text"
              value={form.tags}
              onChange={(e) => setField("tags", e.target.value)}
              disabled={submitting}
              maxLength={300}
              placeholder="health, community, 2024"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Featured + Published + Order */}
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
                checked={form.is_published}
                onChange={(e) => togglePublished(e.target.checked)}
                disabled={submitting}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#0072CE] dark:border-slate-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Published
                </p>
                <p className="text-[11px] text-slate-400">
                  Visible on the public site.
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
                  : form.is_published
                    ? "Publish article"
                    : "Save draft"}
            </button>
          </div>
        </form>
      )}

      {/* ---------- Search + Category chips ---------- */}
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
            placeholder="Search by title, content, author, tags…"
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
            <option value="published">Published only</option>
            <option value="draft">Drafts only</option>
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

          {!loading && articles.length > 0 && (
            <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500">
              Showing{" "}
              <strong className="text-slate-600 dark:text-slate-300">
                {filtered.length}
              </strong>{" "}
              of {articles.length}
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
              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-[16/9] animate-pulse bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-2 p-5">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
              </div>
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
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
                d="M4 6h16M4 12h16M4 18h10"
              />
            </svg>
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-800 dark:text-slate-100">
            No articles yet
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Publish your first news item or activity report.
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
            New article
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No articles match your filters.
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
          {filtered.map((a) => (
            <ArticleCard
              key={a.id}
              article={a}
              onEdit={() => openEdit(a)}
              onDelete={() => handleDelete(a)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Article card
// ============================================================

function ArticleCard({
  article,
  onEdit,
  onDelete,
}: {
  article: NewsArticle;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const coverSrc = mediaUrl(article.cover_image);
  const catStyle =
    CATEGORY_STYLES[article.category] || CATEGORY_STYLES.other;
  const read = readingTime(article.content);

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg dark:bg-slate-900 ${
        article.featured
          ? "border-[#E31E24]/40 dark:border-red-500/40"
          : "border-slate-200 dark:border-slate-800"
      }`}
    >
      {/* Cover */}
      <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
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
                d="M4 6h16M4 12h16M4 18h10"
              />
            </svg>
          </div>
        )}

        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md ${catStyle}`}
        >
          {article.category_display}
        </span>

        {article.featured && (
          <span
            title="Featured"
            className="absolute right-3 top-3 rounded-full bg-[#E31E24] px-2 py-1 text-[10px] font-semibold text-white shadow-md"
          >
            ★
          </span>
        )}

        {!article.is_published && (
          <span className="absolute bottom-3 left-3 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white shadow-md">
            Draft
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-900 transition-colors group-hover:text-[#003B7A] dark:text-slate-100 dark:group-hover:text-blue-300">
          {article.title}
        </h3>

        {article.excerpt && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {article.excerpt}
          </p>
        )}

        {article.tags && (
          <div className="mt-3 flex flex-wrap gap-1">
            {article.tags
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

        {/* Meta */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-[11px] text-slate-400 dark:text-slate-500">
          <span className="truncate">{formatDate(article.published_at)}</span>
          {read && <span className="shrink-0">{read}</span>}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-1 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        {article.is_published ? (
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

        <div className="flex items-center gap-1">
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