"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmModal";

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type QueryCategory = "general" | "feedback" | "concern" | "suggestion" | "other";
type QueryStatus = "new" | "reviewing" | "resolved" | "archived";

type AnonymousQuery = {
  id: number;
  category: QueryCategory;
  category_display: string;
  subject: string;
  message: string;
  contact_email: string | null;
  status: QueryStatus;
  status_display: string;
  created_at: string;
  updated_at: string;
  ip_hash?: string;
  reviewed_at?: string | null;
};

/* ------------------------------------------------------------------ */
/* Config                                                             */
/* ------------------------------------------------------------------ */

const CATEGORIES: { value: QueryCategory; label: string }[] = [
  { value: "general", label: "General Inquiry" },
  { value: "feedback", label: "Feedback" },
  { value: "concern", label: "Concern / Report" },
  { value: "suggestion", label: "Suggestion" },
  { value: "other", label: "Other" },
];

const STATUSES: { value: QueryStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "resolved", label: "Resolved" },
  { value: "archived", label: "Archived" },
];

const STATUS_STYLES: Record<string, string> = {
  new: "bg-[#E31E24]/10 text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300",
  reviewing:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  resolved:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  archived:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const STATUS_DOT: Record<string, string> = {
  new: "bg-[#E31E24]",
  reviewing: "bg-[#0072CE]",
  resolved: "bg-[#7AB800]",
  archived: "bg-slate-400",
};

const STATUS_BORDER: Record<string, string> = {
  new: "border-l-[#E31E24]",
  reviewing: "border-l-[#0072CE]",
  resolved: "border-l-[#7AB800]",
  archived: "border-l-slate-300 dark:border-l-slate-600",
};

const CATEGORY_STYLES: Record<string, string> = {
  general:
    "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  feedback:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  concern:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  suggestion:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300",
  other:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  general: (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16v10H8l-4 4V6z" />
    </svg>
  ),
  feedback: (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 11v6M7 7v.01M12 7v10M17 7v10" />
    </svg>
  ),
  concern: (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4M12 17v.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    </svg>
  ),
  suggestion: (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z" />
    </svg>
  ),
  other: (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" d="M8 12h.01M12 12h.01M16 12h.01" />
    </svg>
  ),
};

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;

  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ------------------------------------------------------------------ */
/* PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function AnonymousQueriesPage() {
  const confirm = useConfirm();

  const [queries, setQueries] = useState<AnonymousQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [viewing, setViewing] = useState<AnonymousQuery | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  /* ---------- load ---------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<AnonymousQuery[]>("/api/queries/");
        if (!cancelled) setQueries(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load queries."
          );
          setQueries([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  /* ---------- derived ---------- */
  const stats = useMemo(
    () => ({
      total: queries.length,
      newCount: queries.filter((q) => q.status === "new").length,
      reviewing: queries.filter((q) => q.status === "reviewing").length,
      resolved: queries.filter((q) => q.status === "resolved").length,
    }),
    [queries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;
      if (!q) return true;
      return [item.subject, item.message, item.contact_email || ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [queries, search, statusFilter, categoryFilter]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    categoryFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
  }

  /* ---------- actions ---------- */
  async function updateStatus(id: number, newStatus: QueryStatus) {
    setUpdatingId(id);
    setError(null);
    try {
      const updated = await apiFetch<AnonymousQuery>(`/api/queries/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      setQueries((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...updated } : p))
      );
      setViewing((v) => (v && v.id === id ? { ...v, ...updated } : v));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(q: AnonymousQuery) {
    const ok = await confirm({
      title: "Delete query?",
      message:
        "This anonymous submission will be permanently removed and cannot be recovered.",
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    setError(null);
    try {
      await apiFetch(`/api/queries/${q.id}/`, { method: "DELETE" });
      setQueries((prev) => prev.filter((p) => p.id !== q.id));
      if (viewing?.id === q.id) setViewing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  /* ---------- render ---------- */
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#003B7A] dark:text-blue-300">
            Anonymous Queries
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Messages submitted anonymously from the public site — read,
            review, and resolve them.
          </p>
        </div>
        <button
          onClick={() => setRefreshKey((k) => k + 1)}
          className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 sm:w-auto dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          ↻ Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-3 py-2 text-xs text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Stats */}
      {!loading && queries.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Total"
            value={stats.total}
            tone="slate"
          />
          <StatCard label="New" value={stats.newCount} tone="red" />
          <StatCard
            label="Reviewing"
            value={stats.reviewing}
            tone="blue"
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            tone="green"
          />
        </div>
      )}

      {/* Search + Filter */}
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
              placeholder="Search by subject, message, or email…"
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
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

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

        {!loading && queries.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Showing{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {filtered.length}
            </strong>{" "}
            of {queries.length} quer{queries.length === 1 ? "y" : "ies"}
          </p>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading…
          </p>
        </div>
      ) : queries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No anonymous queries yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Submissions from the public <code>/queries</code> page will appear
            here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No queries match your filters.
          </p>
          <button
            onClick={clearFilters}
            className="mt-3 text-xs font-medium text-[#0072CE] hover:underline dark:text-blue-400"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => (
            <QueryRow
              key={q.id}
              query={q}
              busy={updatingId === q.id}
              onView={() => setViewing(q)}
              onDelete={() => handleDelete(q)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {viewing && (
        <QueryModal
          query={viewing}
          updatingId={updatingId}
          onClose={() => setViewing(null)}
          onStatusChange={(s) => updateStatus(viewing.id, s)}
          onDelete={() => handleDelete(viewing)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* StatCard                                                           */
/* ------------------------------------------------------------------ */

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "slate" | "red" | "blue" | "green";
}) {
  const tones: Record<string, string> = {
    slate:
      "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
    red: "border-[#E31E24]/20 bg-[#E31E24]/5 dark:border-red-500/30 dark:bg-red-950/20",
    blue: "border-[#0072CE]/20 bg-[#0072CE]/5 dark:border-blue-500/30 dark:bg-blue-950/20",
    green:
      "border-[#7AB800]/30 bg-[#7AB800]/10 dark:border-green-500/30 dark:bg-green-950/20",
  };
  const valueTones: Record<string, string> = {
    slate: "text-slate-900 dark:text-slate-100",
    red: "text-[#E31E24] dark:text-red-300",
    blue: "text-[#003B7A] dark:text-blue-300",
    green: "text-[#3d5a00] dark:text-green-300",
  };

  return (
    <div className={`rounded-xl border p-3 ${tones[tone]}`}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-bold ${valueTones[tone]}`}>{value}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* QueryRow                                                           */
/* ------------------------------------------------------------------ */

function QueryRow({
  query,
  busy,
  onView,
  onDelete,
}: {
  query: AnonymousQuery;
  busy: boolean;
  onView: () => void;
  onDelete: () => void;
}) {
  const catStyle =
    CATEGORY_STYLES[query.category] || CATEGORY_STYLES.other;
  const statusStyle =
    STATUS_STYLES[query.status] || STATUS_STYLES.archived;
  const statusDot = STATUS_DOT[query.status] || "bg-slate-400";
  const statusBorder =
    STATUS_BORDER[query.status] || "border-l-slate-300";

  return (
    <article
      className={`flex flex-col gap-3 rounded-xl border border-l-4 border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:flex-row sm:items-start ${statusBorder} dark:border-slate-800 dark:hover:border-slate-700 dark:bg-slate-900`}
    >
      {/* Left dot + content */}
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className={`mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${statusDot}`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${catStyle}`}
            >
              {CATEGORY_ICONS[query.category]}
              {query.category_display}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${statusStyle}`}
            >
              {query.status_display}
            </span>
            {query.contact_email ? (
              <span className="rounded-full bg-[#0072CE]/10 px-2 py-0.5 text-[10px] font-medium text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300">
                Has email
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <svg
                  className="h-2.5 w-2.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                Anonymous
              </span>
            )}
          </div>

          {query.subject && (
            <h3 className="mt-1.5 line-clamp-1 text-base font-semibold text-slate-900 dark:text-slate-100">
              {query.subject}
            </h3>
          )}

          <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {query.message}
          </p>

          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Received {formatDate(query.created_at)}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1 sm:flex-col sm:items-end">
        <button
          type="button"
          onClick={onView}
          className="rounded-md border border-[#0072CE]/30 bg-[#0072CE]/5 px-2.5 py-1 text-xs font-medium text-[#003B7A] transition hover:bg-[#0072CE] hover:text-white dark:border-blue-500/40 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white"
        >
          View
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="rounded-md border border-[#E31E24]/30 px-2.5 py-1 text-xs font-medium text-[#b91c1c] transition hover:bg-[#E31E24]/5 disabled:opacity-50 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-950/30"
        >
          Delete
        </button>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* QueryModal                                                         */
/* ------------------------------------------------------------------ */

function QueryModal({
  query,
  updatingId,
  onClose,
  onStatusChange,
  onDelete,
}: {
  query: AnonymousQuery;
  updatingId: number | null;
  onClose: () => void;
  onStatusChange: (status: QueryStatus) => void;
  onDelete: () => void;
}) {
  const catStyle =
    CATEGORY_STYLES[query.category] || CATEGORY_STYLES.other;
  const statusStyle =
    STATUS_STYLES[query.status] || STATUS_STYLES.archived;
  const isUpdating = updatingId === query.id;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="query-modal-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-slate-200 p-4 dark:border-slate-800 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${catStyle}`}
                >
                  {CATEGORY_ICONS[query.category]}
                  {query.category_display}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${statusStyle}`}
                >
                  {query.status_display}
                </span>
              </div>
              <h3
                id="query-modal-title"
                className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {query.subject || "No subject"}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                Received {formatFullDate(query.created_at)}
                {query.reviewed_at
                  ? ` · Reviewed ${formatFullDate(query.reviewed_at)}`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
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
          </div>
        </div>

        {/* Body (scrollable) */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {/* Message bubble */}
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Message
            </label>
            <div className="rounded-2xl rounded-tl-sm bg-slate-50 p-4 dark:bg-slate-800/50">
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {query.message}
              </p>
            </div>
          </div>

          {/* Contact info */}
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            {query.contact_email ? (
              <div className="flex items-center gap-2">
                <svg
                  className="h-4 w-4 shrink-0 text-[#0072CE]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16v12H4zM4 6l8 6 8-6"
                  />
                </svg>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Contact email
                  </p>
                  <a
                    href={`mailto:${query.contact_email}`}
                    className="block truncate text-sm font-medium text-[#0072CE] hover:underline dark:text-blue-400"
                  >
                    {query.contact_email}
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                <span className="text-xs">
                  Fully anonymous — no contact details provided
                </span>
              </div>
            )}
          </div>

          {/* Status actions */}
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Update status
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUSES.map((s) => {
                const isCurrent = query.status === s.value;
                const isBusyCurrent = isUpdating && isCurrent;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => !isCurrent && onStatusChange(s.value)}
                    disabled={isCurrent || isUpdating}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      isCurrent
                        ? "border-[#0072CE] bg-[#eef5fc] text-[#003B7A] dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300"
                        : "border-slate-300 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {isBusyCurrent ? "Updating…" : s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-2 border-t border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:justify-between sm:p-6">
          <button
            type="button"
            onClick={onDelete}
            disabled={isUpdating}
            className="rounded-lg border border-[#E31E24]/30 px-4 py-2 text-sm font-medium text-[#b91c1c] transition hover:bg-[#E31E24]/5 disabled:opacity-50 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            Delete query
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}