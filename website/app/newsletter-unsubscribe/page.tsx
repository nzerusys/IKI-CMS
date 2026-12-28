"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

type State =
  | { kind: "loading" }
  | { kind: "confirm"; email: string }
  | { kind: "already"; email: string }
  | { kind: "done"; email: string }
  | { kind: "invalid"; message: string }
  | { kind: "error"; message: string };

function Content() {
  const params = useSearchParams();
  const token = params.get("token") || "";

  // Initial state is derived from `token` synchronously — no setState
  // needed in the effect. If there's no token, we start in "invalid"
  // and the effect below bails out early.
  const [state, setState] = useState<State>(() =>
    !token
      ? {
          kind: "invalid",
          message: "This link is missing an unsubscribe token.",
        }
      : { kind: "loading" }
  );
  const [busy, setBusy] = useState(false);

  const [resendEmail, setResendEmail] = useState("");
  const [resendBusy, setResendBusy] = useState(false);
  const [resendResult, setResendResult] = useState<string | null>(null);

  useEffect(() => {
    // No token → state is already "invalid" from the initializer.
    // Return without calling setState — satisfies the lint rule.
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/public/newsletter-unsubscribe/?token=${encodeURIComponent(
            token
          )}`
        );
        if (cancelled) return;
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setState({
            kind: "invalid",
            message:
              data.detail || "This link is invalid or has expired.",
          });
          return;
        }
        const data = await res.json();
        setState(
          data.is_active
            ? { kind: "confirm", email: data.email }
            : { kind: "already", email: data.email }
        );
      } catch (err) {
        if (cancelled) return;
        setState({
          kind: "error",
          message:
            err instanceof Error
              ? err.message
              : "Could not verify this link.",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function act(action: "unsubscribe" | "resubscribe") {
    setBusy(true);
    try {
      const res = await fetch("/api/public/newsletter-unsubscribe/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Something went wrong.");
      }
      if (action === "unsubscribe") {
        setState({ kind: "done", email: data.email });
      } else {
        setState({ kind: "confirm", email: data.email });
      }
    } catch (err) {
      setState({
        kind: "error",
        message:
          err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function requestLink(e: FormEvent) {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResendBusy(true);
    setResendResult(null);
    try {
      const res = await fetch(
        "/api/public/newsletter-unsubscribe/request/",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: resendEmail.trim() }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Could not send link.");
      }
      setResendResult(
        data.detail || "Check your inbox for a new link."
      );
    } catch (err) {
      setResendResult(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setResendBusy(false);
    }
  }

  return (
    <main className="unsub-page">
      <div className="unsub-card">
        {state.kind === "loading" && (
          <div className="unsub-loading">
            <div className="unsub-spinner" aria-hidden="true" />
            <p>Verifying your link…</p>
          </div>
        )}

        {state.kind === "confirm" && (
          <>
            <span
              className="unsub-icon unsub-icon--blue"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m4 7 8 6 8-6" />
              </svg>
            </span>
            <h1 className="unsub-title">
              Unsubscribe from our newsletter?
            </h1>
            <p className="unsub-subtitle">
              We&apos;ll remove <strong>{state.email}</strong> from our
              mailing list. You can re-subscribe at any time.
            </p>
            <div className="unsub-actions">
              <button
                type="button"
                className="unsub-btn unsub-btn--danger"
                onClick={() => act("unsubscribe")}
                disabled={busy}
              >
                {busy ? "Unsubscribing…" : "Yes, unsubscribe me"}
              </button>
              <Link href="/" className="unsub-btn unsub-btn--ghost">
                Keep me subscribed
              </Link>
            </div>
          </>
        )}

        {state.kind === "already" && (
          <>
            <span
              className="unsub-icon unsub-icon--grey"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <h1 className="unsub-title">Already unsubscribed</h1>
            <p className="unsub-subtitle">
              <strong>{state.email}</strong> is not on our mailing list.
              Changed your mind? You can re-subscribe.
            </p>
            <div className="unsub-actions">
              <button
                type="button"
                className="unsub-btn unsub-btn--primary"
                onClick={() => act("resubscribe")}
                disabled={busy}
              >
                {busy ? "Resubscribing…" : "Resubscribe"}
              </button>
              <Link href="/" className="unsub-btn unsub-btn--ghost">
                Back to home
              </Link>
            </div>
          </>
        )}

        {state.kind === "done" && (
          <>
            <span
              className="unsub-icon unsub-icon--green"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="12" cy="12" r="9" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <h1 className="unsub-title">You&apos;re unsubscribed</h1>
            <p className="unsub-subtitle">
              <strong>{state.email}</strong> has been removed from our
              newsletter. We&apos;re sorry to see you go.
            </p>
            <div className="unsub-actions">
              <button
                type="button"
                className="unsub-btn unsub-btn--primary"
                onClick={() => act("resubscribe")}
                disabled={busy}
              >
                {busy
                  ? "Resubscribing…"
                  : "Actually, keep me subscribed"}
              </button>
              <Link href="/" className="unsub-btn unsub-btn--ghost">
                Back to home
              </Link>
            </div>
          </>
        )}

        {state.kind === "invalid" && (
          <>
            <span
              className="unsub-icon unsub-icon--red"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M12 9v4M12 17v.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
              </svg>
            </span>
            <h1 className="unsub-title">This link doesn&apos;t work</h1>
            <p className="unsub-subtitle">{state.message}</p>

            <div className="unsub-resend">
              <p className="unsub-resend-title">Lost your link?</p>
              <p className="unsub-resend-sub">
                Enter your email and we&apos;ll send you a new one.
              </p>
              <form
                className="unsub-resend-form"
                onSubmit={requestLink}
              >
                <input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  disabled={resendBusy}
                />
                <button
                  type="submit"
                  disabled={resendBusy || !resendEmail.trim()}
                >
                  {resendBusy ? "Sending…" : "Send link"}
                </button>
              </form>
              {resendResult && (
                <p className="unsub-resend-result">{resendResult}</p>
              )}
            </div>

            <div className="unsub-actions">
              <Link href="/" className="unsub-btn unsub-btn--ghost">
                Back to home
              </Link>
            </div>
          </>
        )}

        {state.kind === "error" && (
          <>
            <span
              className="unsub-icon unsub-icon--red"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            </span>
            <h1 className="unsub-title">Something went wrong</h1>
            <p className="unsub-subtitle">{state.message}</p>
            <div className="unsub-actions">
              <button
                type="button"
                className="unsub-btn unsub-btn--primary"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
              <Link href="/" className="unsub-btn unsub-btn--ghost">
                Back to home
              </Link>
            </div>
          </>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="unsub-page">
          <div className="unsub-card">
            <div className="unsub-loading">
              <div className="unsub-spinner" aria-hidden="true" />
              <p>Loading…</p>
            </div>
          </div>
        </main>
      }
    >
      <Content />
    </Suspense>
  );
}

/* ------------------------------------------------------------------ */
/* Static CSS                                                         */
/* ------------------------------------------------------------------ */

const PAGE_CSS = `
.unsub-page {
  --brand-navy: #07182e;
  --brand-blue: #1e7ad1;
  --brand-blue-deep: #0e5aa7;
  --brand-sky: #6fc3f0;
  --brand-red: #e31e24;
  --brand-red-dark: #b3121b;
  --brand-green: #7ac143;
  --text: #0b1b30;
  --text-soft: #2a3c54;
  --muted: #5a6b82;

  min-height: calc(100vh - 68px);
  padding: clamp(3rem, 7vh, 5rem) 0;
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--text);
  background:
    radial-gradient(1200px 420px at 15% -10%, rgba(30, 122, 209, 0.10), transparent 60%),
    linear-gradient(180deg, #eaf2fb 0%, #f8fafc 55%, #ffffff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: 1rem;
  padding-right: 1rem;
  line-height: 1.65;
}
.unsub-page *,
.unsub-page *::before,
.unsub-page *::after {
  box-sizing: border-box;
}
.unsub-page a { text-decoration: none; }

.unsub-card {
  width: 100%;
  max-width: 520px;
  padding: clamp(1.75rem, 4vw, 2.75rem);
  border-radius: 22px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 20px 40px -24px rgba(7, 24, 46, 0.25);
  text-align: center;
  animation: unsubPop 0.3s cubic-bezier(0.22, 0.61, 0.36, 1);
}
@keyframes unsubPop {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

.unsub-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 0;
  color: var(--muted);
  font-size: 0.9rem;
}
.unsub-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid #e2e8f0;
  border-top-color: var(--brand-blue);
  border-radius: 50%;
  animation: unsubSpin 0.7s linear infinite;
}
@keyframes unsubSpin {
  to { transform: rotate(360deg); }
}

.unsub-icon {
  display: inline-grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  margin: 0 auto 1.25rem;
}
.unsub-icon svg { width: 34px; height: 34px; }
.unsub-icon--blue {
  background: linear-gradient(135deg, #eaf2fb, #d6e3f5);
  color: var(--brand-blue);
}
.unsub-icon--green {
  background: linear-gradient(135deg, #e8f8d6, #d1fae5);
  color: #4f8a1f;
}
.unsub-icon--red {
  background: linear-gradient(135deg, #fee2e2, #fecaca);
  color: #b91c1c;
}
.unsub-icon--grey {
  background: linear-gradient(135deg, #f1f5f9, #e2e8f0);
  color: #64748b;
}

.unsub-title {
  margin: 0 0 0.75rem;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.25rem, 2.4vw, 1.55rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.25;
  color: var(--brand-navy);
}
.unsub-subtitle {
  margin: 0 0 1.5rem;
  font-size: 0.94rem;
  line-height: 1.65;
  color: var(--muted);
}
.unsub-subtitle strong {
  color: var(--brand-navy);
  font-weight: 700;
}

.unsub-actions {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  align-items: stretch;
  margin-top: 1.5rem;
}
.unsub-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 3rem;
  padding: 0 1.35rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  cursor: pointer;
  border: 1.5px solid transparent;
  font-family: inherit;
  text-decoration: none;
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    background 0.22s ease,
    color 0.22s ease,
    border-color 0.22s ease;
}
.unsub-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.unsub-btn--danger {
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  color: #ffffff;
  box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.85);
}
.unsub-btn--danger:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 22px 42px -16px rgba(227, 30, 36, 0.95);
}
.unsub-btn--primary {
  background: linear-gradient(135deg, var(--brand-blue), var(--brand-blue-deep));
  color: #ffffff;
  box-shadow: 0 16px 34px -16px rgba(30, 122, 209, 0.85);
}
.unsub-btn--primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 22px 42px -16px rgba(30, 122, 209, 0.95);
}
.unsub-btn--ghost {
  background: #ffffff;
  color: var(--brand-navy);
  border-color: #cbd5e1;
  box-shadow: 0 12px 26px -18px rgba(7, 24, 46, 0.4);
}
.unsub-btn--ghost:hover:not(:disabled) {
  background: var(--brand-navy);
  border-color: var(--brand-navy);
  color: #ffffff;
  transform: translateY(-2px);
}

.unsub-resend {
  margin-top: 1.5rem;
  padding: 1.25rem;
  border-radius: 14px;
  background: linear-gradient(135deg, #f8fafc, #eef4fb);
  border: 1px solid #e2e8f0;
  text-align: left;
}
.unsub-resend-title {
  margin: 0 0 0.15rem;
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--brand-navy);
}
.unsub-resend-sub {
  margin: 0 0 0.85rem;
  font-size: 0.84rem;
  color: var(--muted);
  line-height: 1.5;
}
.unsub-resend-form {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.unsub-resend-form input {
  flex: 1 1 200px;
  min-width: 0;
  padding: 0.65rem 0.9rem;
  border-radius: 10px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  font-size: 0.88rem;
  font-family: inherit;
  color: var(--text);
  outline: none;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.unsub-resend-form input:focus {
  border-color: var(--brand-blue);
  box-shadow: 0 0 0 4px rgba(30, 122, 209, 0.14);
}
.unsub-resend-form button {
  padding: 0.65rem 1.25rem;
  border-radius: 10px;
  border: none;
  background: var(--brand-blue);
  color: #ffffff;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.18s ease, transform 0.18s ease;
  white-space: nowrap;
}
.unsub-resend-form button:hover:not(:disabled) {
  background: var(--brand-blue-deep);
  transform: translateY(-1px);
}
.unsub-resend-form button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.unsub-resend-result {
  margin: 0.75rem 0 0;
  font-size: 0.8rem;
  color: var(--brand-navy);
  font-weight: 600;
}

@media (min-width: 576px) {
  .unsub-actions {
    flex-direction: row;
    justify-content: center;
  }
  .unsub-actions .unsub-btn {
    flex: 0 1 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .unsub-page *,
  .unsub-page *::before,
  .unsub-page *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;