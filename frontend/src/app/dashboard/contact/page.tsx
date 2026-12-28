"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

// ---------- types ----------
type Message = {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  reply: string;
  replied_at: string | null;
  replied_by: string | null;
  created_at: string;
  updated_at: string;
};

// ---------- constants ----------
const STATUS_OPTIONS = [
  { value: "all", label: "All messages" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
  { value: "archived", label: "Archived" },
];

const STATUS_STYLES: Record<string, string> = {
  new: "bg-[#E31E24]/10 text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300",
  read: "bg-[#0072CE]/10 text-[#003B7A] dark:bg-blue-500/20 dark:text-blue-300",
  replied:
    "bg-[#7AB800]/15 text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300",
  archived:
    "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

const STATUS_DOTS: Record<string, string> = {
  new: "bg-[#E31E24]",
  read: "bg-[#0072CE]",
  replied: "bg-[#7AB800]",
  archived: "bg-slate-400",
};

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};

// ============================================================
// PAGE
// ============================================================

export default function ContactInboxPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // ---------- load all pages ----------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      // Yield first so setLoading isn't called synchronously in the effect.
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setError(null);

      try {
        const all: Message[] = [];
        let page = 1;
        while (true) {
          const data = await apiFetch<{
            results: Message[];
            next: string | null;
          }>(`/api/contact/messages/?page=${page}`);
          all.push(...(data.results || []));
          if (!data.next) break;
          page++;
          if (page > 50) break; // safety valve
        }
        if (!cancelled) setMessages(all);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load messages."
          );
          setMessages([]);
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
    return messages.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      return [m.name, m.email, m.subject, m.message]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [messages, search, statusFilter]);

  const hasActiveFilters =
    search.trim().length > 0 || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function reload() {
    setRefreshKey((k) => k + 1);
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
            Contact Messages
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Messages submitted through the public contact form.
          </p>
        </div>
        <button
          onClick={reload}
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 active:scale-[0.98] sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          ↻ Refresh
        </button>
      </div>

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
              placeholder="Search by name, email, subject, or message…"
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {!loading && messages.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
            Showing{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {filtered.length}
            </strong>{" "}
            of {messages.length} message{messages.length === 1 ? "" : "s"}
          </p>
        )}
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-3 py-2 text-xs text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading…
          </p>
        </div>
      ) : messages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No messages yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Messages submitted via the public contact form will appear here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:p-10">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No messages match your filters.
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
                    <th className="px-4 py-3">From</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Received</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((m) => (
                    <MessageRow key={m.id} message={m} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards (below md) */}
          <div className="space-y-3 md:hidden">
            {filtered.map((m) => (
              <MessageMobileCard key={m.id} message={m} />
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

function MessageRow({ message }: { message: Message }) {
  return (
    <tr className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#003B7A] text-xs font-semibold text-white dark:bg-blue-600">
            {message.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900 dark:text-slate-100">
              {message.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {message.email}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <p className="truncate font-medium text-slate-900 dark:text-slate-100">
          {message.subject}
        </p>
        <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
          {message.message}
        </p>
      </td>

      <td className="px-4 py-3">
        <StatusPill status={message.status} />
      </td>

      <td className="px-4 py-3">
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {new Date(message.created_at).toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </p>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          {new Date(message.created_at).toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </td>

      <td className="px-4 py-3 text-right">
        <Link
          href={`/dashboard/contact/${message.id}`}
          className="inline-block rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {message.status === "replied" ? "View" : "Open"}
        </Link>
      </td>
    </tr>
  );
}

// ============================================================
// Mobile card
// ============================================================

function MessageMobileCard({ message }: { message: Message }) {
  return (
    <Link
      href={`/dashboard/contact/${message.id}`}
      className="block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start gap-3 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#003B7A] text-sm font-semibold text-white dark:bg-blue-600">
          {message.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {message.name}
            </p>
            <StatusPill status={message.status} size="xs" />
          </div>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {message.email}
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        <p className="line-clamp-1 text-sm font-medium text-slate-900 dark:text-slate-100">
          {message.subject}
        </p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {message.message}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
        <span>
          {new Date(message.created_at).toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
        <span className="font-medium text-[#0072CE] dark:text-blue-400">
          {message.status === "replied" ? "View →" : "Open →"}
        </span>
      </div>
    </Link>
  );
}

// ============================================================
// Status pill
// ============================================================

function StatusPill({
  status,
  size = "md",
}: {
  status: string;
  size?: "md" | "xs";
}) {
  const base =
    "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide";
  return (
    <span
      className={`${base} ${
        STATUS_STYLES[status] ||
        "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          STATUS_DOTS[status] || "bg-slate-400"
        }`}
      />
      {STATUS_LABELS[status] || status}
    </span>
  );
}