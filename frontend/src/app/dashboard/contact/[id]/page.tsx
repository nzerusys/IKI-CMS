"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmModal";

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

export default function ContactMessageDetailPage() {
  const confirm = useConfirm();

  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const [msg, setMsg] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);

  const [archiving, setArchiving] = useState(false);

  // ---------- load ----------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);

      try {
        const data = await apiFetch<Message>(
          `/api/contact/messages/${id}/`
        );
        if (!cancelled) {
          setMsg(data);
          setReply(data.reply || "");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // ---------- reply ----------
  async function handleReply(e: FormEvent) {
    e.preventDefault();
    setReplyError(null);
    setSentNotice(null);

    if (!reply.trim()) {
      setReplyError("Please write a reply before sending.");
      return;
    }

    setSending(true);
    try {
      const updated = await apiFetch<Message>(
        `/api/contact/messages/${id}/reply/`,
        { method: "POST", body: JSON.stringify({ reply }) }
      );
      setMsg(updated);
      setSentNotice("Reply sent successfully.");
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : "Failed to send reply."
      );
    } finally {
      setSending(false);
    }
  }

  // ---------- archive ----------
  async function handleArchive() {
    if (!msg) return;
    const ok = await confirm({
      title: "Archive this message?",
      message: `The message from ${msg.name} will move to the archive. You can restore it later.`,
      confirmText: "Archive",
      variant: "warning",
    });
    if (!ok) return;

    setArchiving(true);
    try {
      const updated = await apiFetch<Message>(
        `/api/contact/messages/${id}/`,
        { method: "PATCH", body: JSON.stringify({ status: "archived" }) }
      );
      setMsg(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive.");
    } finally {
      setArchiving(false);
    }
  }

  // ---------- restore ----------
  async function handleUnarchive() {
    if (!msg) return;
    const ok = await confirm({
      title: "Restore this message?",
      message: `The message from ${msg.name} will be moved back to your inbox.`,
      confirmText: "Restore",
      variant: "default",
    });
    if (!ok) return;

    setArchiving(true);
    try {
      const updated = await apiFetch<Message>(
        `/api/contact/messages/${id}/`,
        { method: "PATCH", body: JSON.stringify({ status: "read" }) }
      );
      setMsg(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not restore.");
    } finally {
      setArchiving(false);
    }
  }

  // ============================================================
  // render
  // ============================================================

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackLink />
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading…
          </p>
        </div>
      </div>
    );
  }

  if (error && !msg) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackLink />
        <div
          role="alert"
          className="rounded-xl border border-[#E31E24]/30 bg-[#E31E24]/5 p-6 text-sm text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          <p className="font-medium">Could not load message</p>
          <p className="mt-1 text-xs opacity-80">{error}</p>
          <button
            onClick={() => router.refresh()}
            className="mt-3 rounded-lg border border-[#b91c1c]/30 px-3 py-1.5 text-xs font-medium transition hover:bg-[#E31E24]/10"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!msg) return null;

  const isArchived = msg.status === "archived";
  const isReplied = msg.status === "replied";

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-6">
      {/* Top bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <BackLink />
        <div className="flex items-center gap-2">
          {isArchived ? (
            <button
              onClick={handleUnarchive}
              disabled={archiving}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 sm:flex-none sm:py-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {archiving ? "Restoring…" : "Restore"}
            </button>
          ) : (
            <button
              onClick={handleArchive}
              disabled={archiving}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 sm:flex-none sm:py-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {archiving ? "Archiving…" : "Archive"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-3 py-2 text-xs text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Message card */}
      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <header className="border-b border-slate-100 p-4 sm:p-6 dark:border-slate-800">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#003B7A] text-sm font-semibold text-white sm:h-12 sm:w-12 dark:bg-blue-600">
              {msg.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {msg.name}
                  </p>
                  <a
                    href={`mailto:${msg.email}`}
                    className="block truncate text-xs text-[#0072CE] hover:underline dark:text-blue-400"
                  >
                    {msg.email}
                  </a>
                </div>
                <StatusPill status={msg.status} />
              </div>
              <h2 className="mt-2 break-words text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
                {msg.subject}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Received{" "}
                {new Date(msg.created_at).toLocaleString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="p-4 sm:p-6">
          <div className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-950 dark:text-slate-300">
            {msg.message}
          </div>
        </div>
      </article>

      {/* Reply card */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-6 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isReplied ? "Your reply" : "Send a reply"}
          </h3>
          {msg.replied_at && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Sent{" "}
              {new Date(msg.replied_at).toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          )}
        </header>

        <form onSubmit={handleReply} className="space-y-3 p-4 sm:p-6">
          {msg.replied_at && msg.replied_by && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Replied by{" "}
              <strong className="text-slate-600 dark:text-slate-300">
                {msg.replied_by}
              </strong>
            </p>
          )}

          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={7}
            required
            disabled={sending}
            placeholder="Write your reply…"
            className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 placeholder-slate-400 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
          />

          {replyError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-3 py-2 text-xs text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
            >
              <svg
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 8v4m0 3.5h.01" />
              </svg>
              <span>{replyError}</span>
            </div>
          )}

          {sentNotice && (
            <div className="flex items-start gap-2 rounded-lg border border-[#7AB800]/30 bg-[#7AB800]/10 px-3 py-2 text-xs text-[#3d5a00] dark:border-green-500/40 dark:bg-green-950/30 dark:text-green-300">
              <svg
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m5 13 4 4L19 7"
                />
              </svg>
              <span>{sentNotice}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              The reply will be emailed to{" "}
              <strong className="text-slate-700 dark:text-slate-300">
                {msg.email}
              </strong>
              .
            </p>
            <button
              type="submit"
              disabled={sending || !reply.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:py-2"
            >
              {sending && (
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
              {sending
                ? "Sending…"
                : isReplied
                  ? "Send updated reply"
                  : "Send reply"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

// ============================================================
// Small helpers
// ============================================================

function BackLink() {
  return (
    <Link
      href="/dashboard/contact"
      className="inline-flex items-center gap-1 text-sm font-medium text-[#0072CE] hover:text-[#003B7A] hover:underline dark:text-blue-400 dark:hover:text-blue-300"
    >
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
      </svg>
      Back to messages
    </Link>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles =
    STATUS_STYLES[status] ||
    "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400";
  const dot = STATUS_DOTS[status] || "bg-slate-400";
  const label = STATUS_LABELS[status] || status;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${styles}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}