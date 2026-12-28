"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { apiFetch, mediaUrl } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmModal";

// ---------- types ----------
type Newsletter = {
  id: number;
  title: string;
  issue_number: string;
  summary: string;
  content: string;
  file_url: string | null;
  file_name: string | null;
  download_url: string | null;
  external_url: string;
  cover_image: string | null;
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
  issue_number: string;
  summary: string;
  content: string;
  external_url: string;
  tags: string;
  published_at: string;
  is_published: boolean;
  featured: boolean;
  display_order: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  issue_number: "",
  summary: "",
  content: "",
  external_url: "",
  tags: "",
  published_at: "",
  is_published: false,
  featured: false,
  display_order: "0",
};

const MAX_FILE_MB = 20;
const MAX_COVER_MB = 5;

// ============================================================
// PAGE
// ============================================================

export default function NewslettersPage() {
  const confirm = useConfirm();

  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Newsletter | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });

  const [file, setFile] = useState<File | null>(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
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
        const data = await apiFetch<Newsletter[]>("/api/newsletters/");
        if (!cancelled) setNewsletters(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load newsletters."
          );
          setNewsletters([]);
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
    return newsletters.filter((n) => {
      if (statusFilter === "published" && !n.is_published) return false;
      if (statusFilter === "draft" && n.is_published) return false;
      if (activeFilter === "featured" && !n.featured) return false;
      if (activeFilter === "unfeatured" && n.featured) return false;
      if (!q) return true;
      return [n.title, n.issue_number, n.summary, n.tags]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [newsletters, search, statusFilter, activeFilter]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    activeFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setActiveFilter("all");
  }

  // ---------- form open/close ----------
  function scrollToForm() {
    document
      .getElementById("newsletter-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetFiles() {
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setFile(null);
    setRemoveFile(false);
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
    scrollToForm();
  }

  function openEdit(n: Newsletter) {
    setEditing(n);
    setForm({
      title: n.title,
      issue_number: n.issue_number || "",
      summary: n.summary || "",
      content: n.content || "",
      external_url: n.external_url || "",
      tags: n.tags || "",
      published_at: n.published_at || "",
      is_published: n.is_published,
      featured: n.featured,
      display_order: String(n.display_order ?? 0),
    });
    resetFiles();
    setCoverPreview(mediaUrl(n.cover_image));
    setError(null);
    setFormOpen(true);
    scrollToForm();
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    resetFiles();
    setError(null);
  }

  // ---------- file handlers ----------
  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    if (f && f.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`File must be ${MAX_FILE_MB} MB or smaller.`);
      return;
    }
    setFile(f);
    setRemoveFile(false);
    setError(null);
  }

  function clearFile() {
    setFile(null);
    setRemoveFile(true);
  }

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

  // Toggle "is published" — on first publish, auto-stamp published_at with
  // today so the user doesn't have to pick the date manually.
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
    fd.append("issue_number", form.issue_number.trim());
    fd.append("summary", form.summary);
    fd.append("content", form.content);
    fd.append("external_url", form.external_url.trim());
    fd.append("tags", form.tags.trim());
    fd.append("published_at", form.published_at || "");
    fd.append("is_published", form.is_published ? "true" : "false");
    fd.append("featured", form.featured ? "true" : "false");
    fd.append("display_order", form.display_order || "0");

    if (file) fd.append("file", file);
    if (removeFile) fd.append("remove_file", "true");
    if (cover) fd.append("cover_image", cover);
    if (removeCover) fd.append("remove_cover", "true");

    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/newsletters/${editing.id}/`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        await apiFetch("/api/newsletters/", { method: "POST", body: fd });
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
  async function handleDelete(n: Newsletter) {
    const ok = await confirm({
      title: "Delete newsletter?",
      message: `"${n.title}" will be permanently removed, including its file and cover image.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/newsletters/${n.id}/`, { method: "DELETE" });
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  // ---------- download ----------
  async function handleDownload(n: Newsletter) {
    if (!n.download_url) return;
    const url = mediaUrl(n.download_url);
    if (!url) return;
    setDownloadingId(n.id);
    setError(null);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = n.file_name || `newsletter-${n.id}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloadingId(null);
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
            Newsletters
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Write, update and publish newsletters for the organisation.
          </p>
        </div>
        {!formOpen && (
          <button
            onClick={openCreate}
            className="w-full rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] sm:w-auto sm:py-2"
          >
            + New Newsletter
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
          id="newsletter-form"
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#003B7A] dark:text-blue-300">
              {editing ? "Edit newsletter" : "New newsletter"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>

          {/* Title + Issue */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Title <span className="text-[#E31E24]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                disabled={submitting}
                maxLength={300}
                placeholder="e.g. IKI Quarterly Update"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Issue number{" "}
                <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={form.issue_number}
                onChange={(e) => setField("issue_number", e.target.value)}
                disabled={submitting}
                maxLength={100}
                placeholder="Issue 12"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Summary
            </label>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setField("summary", e.target.value)}
              disabled={submitting}
              placeholder="A short blurb shown in newsletter lists."
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Content */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Content{" "}
              <span className="text-slate-400">
                (web edition — optional)
              </span>
            </label>
            <textarea
              rows={8}
              value={form.content}
              onChange={(e) => setField("content", e.target.value)}
              disabled={submitting}
              placeholder="Write the newsletter body here. Blank line separates paragraphs."
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Tags */}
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
              placeholder="quarterly, 2024, health"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* File upload */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Newsletter file{" "}
              <span className="text-slate-400">(PDF)</span>
            </label>

            {file ? (
              <div className="flex items-center gap-3 rounded-lg border border-[#0072CE]/30 bg-[#eef5fc] p-3 dark:border-blue-500/40 dark:bg-blue-950/30">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0072CE] text-white">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14 2v6h6M16 13H8M16 17H8M10 9H8"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearFile}
                  disabled={submitting}
                  className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#b91c1c] hover:bg-[#E31E24]/10"
                >
                  Remove
                </button>
              </div>
            ) : editing?.file_name && !removeFile ? (
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14 2v6h6M16 13H8M16 17H8M10 9H8"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {editing.file_name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Current file
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearFile}
                  disabled={submitting}
                  className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#b91c1c] hover:bg-[#E31E24]/10"
                >
                  Remove
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm text-slate-600 transition hover:border-[#0072CE] hover:bg-[#eef5fc] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:bg-blue-950/30">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"
                  />
                </svg>
                <span>Click to upload a file</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  disabled={submitting}
                  className="hidden"
                />
              </label>
            )}
            <p className="mt-1 text-[11px] text-slate-400">
              PDF, DOC or DOCX · max {MAX_FILE_MB} MB
            </p>
          </div>

          {/* External URL */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              External URL{" "}
              <span className="text-slate-400">(if not uploading)</span>
            </label>
            <input
              type="url"
              value={form.external_url}
              onChange={(e) => setField("external_url", e.target.value)}
              disabled={submitting}
              placeholder="https://example.org/newsletter"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Used when the newsletter is hosted externally.
            </p>
          </div>

          {/* Cover image */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Cover image{" "}
              <span className="text-slate-400">(optional)</span>
            </label>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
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

          {/* Published date + display order */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Published date
              </label>
              <input
                type="date"
                value={form.published_at}
                onChange={(e) => setField("published_at", e.target.value)}
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Auto-fills today when you tick &quot;Publish&quot;.
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Display order{" "}
                <span className="text-slate-400">(lower = earlier)</span>
              </label>
              <input
                type="number"
                min={0}
                value={form.display_order}
                onChange={(e) => setField("display_order", e.target.value)}
                disabled={submitting}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Featured + Publish */}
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
                  Featured newsletter
                </p>
                <p className="text-[11px] text-slate-400">
                  Shown first on the public page.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => togglePublished(e.target.checked)}
                disabled={submitting}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#0072CE] dark:border-slate-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Publish on public website
                </p>
                <p className="text-[11px] text-slate-400">
                  Uncheck to keep as draft (hidden from visitors).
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
                ? file
                  ? "Uploading…"
                  : "Saving…"
                : editing
                  ? "Save changes"
                  : form.is_published
                    ? "Publish"
                    : "Save draft"}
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
              placeholder="Search by title, issue, summary, tags…"
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>

            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All newsletters</option>
              <option value="featured">Featured only</option>
              <option value="unfeatured">Not featured</option>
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

        {!loading && newsletters.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Showing{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {filtered.length}
            </strong>{" "}
            of {newsletters.length} newsletter
            {newsletters.length === 1 ? "" : "s"}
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
      ) : newsletters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No newsletters yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &quot;New Newsletter&quot; to write the first one.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No newsletters match your filters.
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
                    <th className="px-4 py-3">Newsletter</th>
                    <th className="px-4 py-3">Issue</th>
                    <th className="px-4 py-3">Published</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((n) => (
                    <NewsletterRow
                      key={n.id}
                      newsletter={n}
                      onEdit={() => openEdit(n)}
                      onDelete={() => handleDelete(n)}
                      onDownload={() => handleDownload(n)}
                      downloading={downloadingId === n.id}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((n) => (
              <NewsletterMobileCard
                key={n.id}
                newsletter={n}
                onEdit={() => openEdit(n)}
                onDelete={() => handleDelete(n)}
                onDownload={() => handleDownload(n)}
                downloading={downloadingId === n.id}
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

function NewsletterRow({
  newsletter,
  onEdit,
  onDelete,
  onDownload,
  downloading,
}: {
  newsletter: Newsletter;
  onEdit: () => void;
  onDelete: () => void;
  onDownload: () => void;
  downloading: boolean;
}) {
  const coverSrc = mediaUrl(newsletter.cover_image);

  return (
    <tr className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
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
                    d="M3 6h18M3 12h18M3 18h12"
                  />
                </svg>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                {newsletter.title}
              </p>
              {newsletter.featured && (
                <span
                  title="Featured"
                  className="shrink-0 rounded-full bg-[#E31E24] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white"
                >
                  ★
                </span>
              )}
            </div>
            {newsletter.summary && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {newsletter.summary}
              </p>
            )}
            {newsletter.tags && (
              <div className="mt-1 flex flex-wrap gap-1">
                {newsletter.tags
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
              </div>
            )}
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        {newsletter.issue_number ? (
          <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {newsletter.issue_number}
          </span>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            —
          </span>
        )}
      </td>

      <td className="px-4 py-3">
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {newsletter.published_at
            ? new Date(newsletter.published_at).toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
            : "—"}
        </p>
      </td>

      <td className="px-4 py-3">
        {newsletter.is_published ? (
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
      </td>

      <td className="px-4 py-3 text-right">
        <div className="flex justify-end gap-1">
          {newsletter.download_url && (
            <button
              onClick={onDownload}
              disabled={downloading}
              title={`Download ${newsletter.file_name || "newsletter"}`}
              className="inline-flex items-center gap-1 rounded-md border border-[#0072CE]/30 bg-[#0072CE]/5 px-2 py-1 text-[11px] font-medium text-[#003B7A] transition hover:bg-[#0072CE] hover:text-white disabled:opacity-60 dark:border-blue-500/40 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white"
            >
              {downloading ? (
                <svg
                  className="h-3 w-3 animate-spin"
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
              ) : (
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
                    d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
                  />
                </svg>
              )}
              {downloading ? "…" : "PDF"}
            </button>
          )}
          {newsletter.external_url && (
            <a
              href={newsletter.external_url}
              target="_blank"
              rel="noopener noreferrer"
              title="Open external link"
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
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
                  d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"
                />
              </svg>
              Link
            </a>
          )}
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

function NewsletterMobileCard({
  newsletter,
  onEdit,
  onDelete,
  onDownload,
  downloading,
}: {
  newsletter: Newsletter;
  onEdit: () => void;
  onDelete: () => void;
  onDownload: () => void;
  downloading: boolean;
}) {
  const coverSrc = mediaUrl(newsletter.cover_image);

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-slate-800">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={newsletter.title}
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
                d="M3 6h18M3 12h18M3 18h12"
              />
            </svg>
          </div>
        )}
        {newsletter.featured && (
          <span className="absolute left-2 top-2 rounded-full bg-[#E31E24] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-md">
            ★ Featured
          </span>
        )}
        {!newsletter.is_published && (
          <span className="absolute right-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-md">
            Draft
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-base font-semibold text-slate-900 dark:text-slate-100">
            {newsletter.title}
          </h3>
          {newsletter.issue_number && (
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {newsletter.issue_number}
            </span>
          )}
        </div>

        {newsletter.summary && (
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {newsletter.summary}
          </p>
        )}

        {newsletter.tags && (
          <div className="mt-2 flex flex-wrap gap-1">
            {newsletter.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 4)
              .map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
          </div>
        )}

        {(newsletter.download_url || newsletter.external_url) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {newsletter.download_url && (
              <button
                onClick={onDownload}
                disabled={downloading}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0072CE] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#003B7A] active:scale-[0.98] disabled:opacity-60"
              >
                {downloading ? (
                  <>
                    <svg
                      className="h-3.5 w-3.5 animate-spin"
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
                    Downloading…
                  </>
                ) : (
                  <>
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
                        d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
                      />
                    </svg>
                    Download
                  </>
                )}
              </button>
            )}
            {newsletter.external_url && (
              <a
                href={newsletter.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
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
                    d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"
                  />
                </svg>
                External
              </a>
            )}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
          {newsletter.is_published ? (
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
          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            {newsletter.published_at
              ? new Date(newsletter.published_at).toLocaleDateString()
              : new Date(newsletter.created_at).toLocaleDateString()}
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