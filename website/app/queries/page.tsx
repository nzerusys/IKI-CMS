"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import PageHero from "@/components/PageHero";

/* ------------------------------------------------------------------ */
/* Static assets                                                      */
/* ------------------------------------------------------------------ */

const HERO_IMAGES = [
  "/img/charity.jpg",
  "/img/team-working.jpg",
  "/img/field-team.jpg",
  "/img/team-group.jpg",
];

/* ------------------------------------------------------------------ */
/* Options                                                            */
/* ------------------------------------------------------------------ */

type CategoryKey =
  | "general"
  | "feedback"
  | "concern"
  | "suggestion"
  | "other";

const CATEGORIES: { key: CategoryKey; label: string; icon: string }[] = [
  { key: "general", label: "General Inquiry", icon: "bi-chat-dots" },
  { key: "feedback", label: "Feedback", icon: "bi-hand-thumbs-up" },
  { key: "concern", label: "Concern / Report", icon: "bi-exclamation-triangle" },
  { key: "suggestion", label: "Suggestion", icon: "bi-lightbulb" },
  { key: "other", label: "Other", icon: "bi-three-dots" },
];

const MAX_MESSAGE = 5000;
const MIN_MESSAGE = 10;

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function AnonymousQueriesPage() {
  const [category, setCategory] = useState<CategoryKey>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState(""); // hidden from humans

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messageLength = message.trim().length;

  const canSubmit = useMemo(
    () => messageLength >= MIN_MESSAGE && messageLength <= MAX_MESSAGE && !submitting,
    [messageLength, submitting]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/public/queries/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          subject,
          message: message.trim(),
          contact_email: email.trim() || null,
          website: honeypot, // honeypot field
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Could not submit your query.");
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setCategory("general");
    setSubject("");
    setMessage("");
    setEmail("");
    setHoneypot("");
    setError(null);
    setSubmitted(false);
  }

  return (
    <>
      <PageHero
        badge="Anonymous Queries"
        title="Speak up. Stay anonymous."
        subtitle="Share feedback, raise a concern, or suggest an idea — without revealing who you are. Your identity is never stored, and you don't need an account to submit."
        images={HERO_IMAGES}
        size="compact"
      >
        <a href="#query-form" className="aq-btn-invert">
          <span className="aq-btn-label">Write your query</span>
          <span className="aq-btn-icon">
            <i className="bi bi-arrow-down" aria-hidden="true" />
          </span>
        </a>
        <Link href="/contact" className="aq-btn-invert-outline">
          <span className="aq-btn-label">Contact us directly</span>
          <span className="aq-btn-icon">
            <i className="bi bi-envelope" aria-hidden="true" />
          </span>
        </Link>
      </PageHero>

      <section id="query-form" className="aq-section">
        <div className="aq-container">
          {/* Privacy banner */}
          <div className="aq-privacy">
            <div className="aq-privacy-icon" aria-hidden="true">
              <i className="bi bi-shield-lock-fill" />
            </div>
            <div className="aq-privacy-copy">
              <strong>Your submission is anonymous</strong>
              <span>
                We don't record your name, email, or IP address. If you'd like
                a reply, you can optionally leave an email — but you don't have
                to. Rate limiting uses a hashed fingerprint only, never a raw IP.
              </span>
            </div>
          </div>

          {submitted ? (
            <div className="aq-success">
              <span className="aq-success-icon" aria-hidden="true">
                <i className="bi bi-check-circle-fill" />
              </span>
              <h2 className="aq-success-title">Query submitted</h2>
              <p className="aq-success-text">
                Thank you for speaking up. Your message has been received and
                will be reviewed by our team. Because submissions are anonymous,
                we can't reply unless you provided an email.
              </p>
              <div className="aq-success-actions">
                <button
                  type="button"
                  className="aq-btn-primary"
                  onClick={resetForm}
                >
                  <span className="aq-btn-label">Submit another</span>
                  <span className="aq-btn-icon">
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </span>
                </button>
                <Link href="/" className="aq-success-link">
                  <span>Back to home</span>
                  <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <form className="aq-form" onSubmit={handleSubmit} noValidate>
              {/* Category */}
              <div className="aq-field">
                <label className="aq-label">
                  Category
                  <span className="aq-label-hint">
                    What's this about?
                  </span>
                </label>
                <div className="aq-category-grid" role="radiogroup" aria-label="Query category">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      role="radio"
                      aria-checked={category === c.key}
                      className={`aq-category ${
                        category === c.key ? "is-active" : ""
                      }`}
                      onClick={() => setCategory(c.key)}
                    >
                      <span className="aq-category-icon">
                        <i className={`bi ${c.icon}`} aria-hidden="true" />
                      </span>
                      <span className="aq-category-label">{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div className="aq-field">
                <label htmlFor="aq-subject" className="aq-label">
                  Subject
                  <span className="aq-label-hint">Optional</span>
                </label>
                <input
                  id="aq-subject"
                  type="text"
                  className="aq-input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your query"
                  maxLength={200}
                  autoComplete="off"
                />
              </div>

              {/* Message */}
              <div className="aq-field">
                <label htmlFor="aq-message" className="aq-label">
                  Your message
                  <span className="aq-label-hint">
                    {messageLength} / {MAX_MESSAGE}
                  </span>
                </label>
                <textarea
                  id="aq-message"
                  className="aq-textarea"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what happened, what you'd like to see changed, or what's on your mind..."
                  rows={7}
                  maxLength={MAX_MESSAGE}
                  required
                />
                <div className="aq-char-meter" aria-hidden="true">
                  <div
                    className="aq-char-meter-fill"
                    style={{
                      width: `${Math.min(
                        100,
                        (messageLength / MAX_MESSAGE) * 100
                      )}%`,
                    }}
                  />
                </div>
                {messageLength > 0 && messageLength < MIN_MESSAGE && (
                  <p className="aq-field-error">
                    Please write at least {MIN_MESSAGE} characters.
                  </p>
                )}
              </div>

              {/* Email (optional) */}
              <div className="aq-field">
                <label htmlFor="aq-email" className="aq-label">
                  Email for reply
                  <span className="aq-label-hint">Optional — leave blank to stay fully anonymous</span>
                </label>
                <input
                  id="aq-email"
                  type="email"
                  className="aq-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="off"
                />
              </div>

              {/* Honeypot — hidden from humans, visible to bots */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-9999px",
                  top: "auto",
                  width: 1,
                  height: 1,
                  overflow: "hidden",
                }}
              >
                <label htmlFor="aq-website">Website</label>
                <input
                  id="aq-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {error && (
                <div className="aq-error" role="alert">
                  <i className="bi bi-exclamation-circle-fill" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="aq-actions">
                <button
                  type="submit"
                  className="aq-btn-primary"
                  disabled={!canSubmit}
                >
                  <span className="aq-btn-label">
                    {submitting ? "Sending..." : "Submit anonymously"}
                  </span>
                  <span className="aq-btn-icon">
                    {submitting ? (
                      <i className="bi bi-arrow-repeat" aria-hidden="true" />
                    ) : (
                      <i className="bi bi-send-fill" aria-hidden="true" />
                    )}
                  </span>
                </button>
                <p className="aq-disclaimer">
                  <i className="bi bi-info-circle" aria-hidden="true" />
                  We don't ask for your name, phone, or IP. Submissions are
                  anonymous by default.
                </p>
              </div>
            </form>
          )}
        </div>
      </section>

      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Static CSS                                                         */
/* ------------------------------------------------------------------ */

const PAGE_CSS = `
.aq-section {
  --brand-navy: #07182e;
  --brand-blue: #1e7ad1;
  --brand-sky: #6fc3f0;
  --brand-red: #e31e24;
  --brand-red-dark: #b3121b;
  --brand-green: #7ac143;
  --text: #0b1b30;
  --text-soft: #2a3c54;
  --muted: #5a6b82;

  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--text);
  background:
    radial-gradient(1200px 420px at 15% -10%, rgba(30, 122, 209, 0.10), transparent 60%),
    linear-gradient(180deg, #eaf2fb 0%, #f8fafc 55%, #ffffff 100%);
  padding: clamp(2.5rem, 6vh, 4.5rem) 0;
  line-height: 1.65;
  color-scheme: light;
}
.aq-section *,
.aq-section *::before,
.aq-section *::after { box-sizing: border-box; }
.aq-section a { text-decoration: none; }

.aq-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
  max-width: 860px;
}
@media (min-width: 576px)  { .aq-container { max-width: 540px; } }
@media (min-width: 768px)  { .aq-container { max-width: 720px; } }
@media (min-width: 992px)  { .aq-container { max-width: 860px; } }

/* ---------- Buttons (self-contained variables) ---------- */
.aq-btn-invert,
.aq-btn-invert-outline,
.aq-btn-primary {
  --brand-navy: #07182e;
  --brand-red: #e31e24;
  --brand-red-dark: #b3121b;
  --brand-sky: #6fc3f0;

  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  height: 3rem;
  padding: 0 0.55rem 0 1.4rem;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
  font-family: inherit;
  text-decoration: none;
  white-space: nowrap;
  isolation: isolate;
  overflow: hidden;
  transition: transform 0.22s ease, box-shadow 0.22s ease,
    background 0.22s ease, color 0.22s ease, border-color 0.22s ease;
}
.aq-btn-invert::after,
.aq-btn-invert-outline::after,
.aq-btn-primary::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.35) 45%, transparent 80%);
  transform: translateX(-120%);
  transition: transform 0.7s cubic-bezier(0.22, 0.61, 0.36, 1);
  pointer-events: none;
}
.aq-btn-invert:hover::after,
.aq-btn-invert-outline:hover::after,
.aq-btn-primary:hover::after { transform: translateX(120%); }

.aq-btn-label { display: inline-block; line-height: 1.2; }
.aq-btn-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  font-size: 0.95rem;
  flex-shrink: 0;
  transition: background 0.22s ease, color 0.22s ease, transform 0.28s ease;
}

.aq-btn-invert {
  background: #ffffff;
  color: var(--brand-navy);
  box-shadow: 0 14px 30px -14px rgba(0, 0, 0, 0.55);
}
.aq-btn-invert .aq-btn-icon { background: var(--brand-navy); color: #ffffff; }
.aq-btn-invert:hover { transform: translateY(-2px); box-shadow: 0 20px 40px -14px rgba(0, 0, 0, 0.65); }
.aq-btn-invert:hover .aq-btn-icon { background: var(--brand-red); }

.aq-btn-invert-outline {
  background: rgba(255, 255, 255, 0.10);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.42);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.aq-btn-invert-outline .aq-btn-icon { background: rgba(255, 255, 255, 0.22); color: #ffffff; }
.aq-btn-invert-outline:hover {
  background: var(--brand-sky);
  border-color: var(--brand-sky);
  color: var(--brand-navy);
  transform: translateY(-2px);
}
.aq-btn-invert-outline:hover .aq-btn-icon { background: var(--brand-navy); color: #ffffff; }

.aq-btn-primary {
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  color: #ffffff;
  box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.85);
}
.aq-btn-primary .aq-btn-icon { background: rgba(255, 255, 255, 0.24); color: #ffffff; }
.aq-btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 22px 42px -16px rgba(227, 30, 36, 0.95);
}
.aq-btn-primary:hover .aq-btn-icon {
  background: rgba(255, 255, 255, 0.38);
  transform: translateX(3px);
}
.aq-btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
  box-shadow: 0 8px 18px -12px rgba(227, 30, 36, 0.6);
}
.aq-btn-primary:disabled:hover .aq-btn-icon { transform: none; }

/* ---------- Privacy banner ---------- */
.aq-privacy {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.15rem 1.35rem;
  margin-bottom: 2rem;
  border-radius: 16px;
  background: linear-gradient(135deg, #ecfdf5, #d1fae5);
  border: 1px solid #a7f3d0;
  color: #065f46;
}
.aq-privacy-icon {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: #10b981;
  color: #ffffff;
  font-size: 1.35rem;
}
.aq-privacy-copy { display: flex; flex-direction: column; gap: 0.25rem; }
.aq-privacy-copy strong { font-size: 0.95rem; font-weight: 800; }
.aq-privacy-copy span { font-size: 0.86rem; line-height: 1.55; opacity: 0.92; }

/* ---------- Form ---------- */
.aq-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: clamp(1.5rem, 3vw, 2.25rem);
  border-radius: 22px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 20px 40px -24px rgba(7, 24, 46, 0.25);
}

.aq-field { display: flex; flex-direction: column; gap: 0.55rem; }
.aq-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--brand-navy);
}
.aq-label-hint {
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  color: var(--muted);
}

.aq-input,
.aq-textarea {
  width: 100%;
  padding: 0.85rem 1rem;
  border-radius: 12px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  font-size: 0.92rem;
  font-family: inherit;
  color: var(--text);
  line-height: 1.5;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.aq-input:focus,
.aq-textarea:focus {
  outline: none;
  border-color: var(--brand-blue);
  box-shadow: 0 0 0 4px rgba(30, 122, 209, 0.14);
}
.aq-textarea {
  resize: vertical;
  min-height: 160px;
  font-family: inherit;
}

.aq-char-meter {
  height: 4px;
  border-radius: 2px;
  background: #eef2f7;
  overflow: hidden;
}
.aq-char-meter-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--brand-blue), var(--brand-sky));
  transition: width 0.25s ease;
}

.aq-field-error {
  margin: 0;
  font-size: 0.78rem;
  color: #b91c1c;
  font-weight: 500;
}

/* ---------- Category chips ---------- */
.aq-category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(155px, 1fr));
  gap: 0.55rem;
}
.aq-category {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 0.95rem;
  border-radius: 12px;
  border: 1.5px solid #e2e8f0;
  background: #ffffff;
  color: var(--text-soft);
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.18s ease, background 0.18s ease,
    color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
}
.aq-category:hover {
  border-color: var(--brand-blue);
  transform: translateY(-1px);
  box-shadow: 0 8px 18px -10px rgba(30, 122, 209, 0.35);
}
.aq-category.is-active {
  border-color: var(--brand-blue);
  background: rgba(30, 122, 209, 0.06);
  color: var(--brand-navy);
  box-shadow: 0 0 0 3px rgba(30, 122, 209, 0.12);
}
.aq-category-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #f1f5f9;
  color: var(--brand-blue);
  font-size: 0.95rem;
  flex-shrink: 0;
  transition: background 0.18s ease, color 0.18s ease;
}
.aq-category.is-active .aq-category-icon {
  background: var(--brand-blue);
  color: #ffffff;
}
.aq-category-label {
  line-height: 1.25;
}

/* ---------- Error ---------- */
.aq-error {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border-radius: 12px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 0.88rem;
  line-height: 1.5;
}
.aq-error i { font-size: 1rem; margin-top: 2px; flex-shrink: 0; }

/* ---------- Actions ---------- */
.aq-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  padding-top: 0.5rem;
}
.aq-disclaimer {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.78rem;
  color: var(--muted);
  line-height: 1.4;
}
.aq-disclaimer i { color: var(--brand-blue); font-size: 0.85rem; }

/* ---------- Success ---------- */
.aq-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
  padding: clamp(2rem, 4vw, 3rem) 1.5rem;
  border-radius: 22px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 20px 40px -24px rgba(7, 24, 46, 0.25);
  text-align: center;
}
.aq-success-icon {
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: linear-gradient(135deg, #d1fae5, #a7f3d0);
  color: #059669;
  font-size: 2.4rem;
}
.aq-success-title {
  margin: 0.35rem 0 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.25rem, 2.4vw, 1.65rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--brand-navy);
}
.aq-success-text {
  margin: 0;
  max-width: 52ch;
  font-size: 0.94rem;
  line-height: 1.7;
  color: var(--muted);
}
.aq-success-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  margin-top: 0.75rem;
}
.aq-success-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--brand-blue);
  padding-bottom: 2px;
  border-bottom: 1.5px solid transparent;
  transition: color 0.18s ease, border-color 0.18s ease;
}
.aq-success-link:hover {
  color: var(--brand-red);
  border-color: currentColor;
}

/* ---------- Responsive ---------- */
@media (max-width: 576px) {
  .aq-form { padding: 1.15rem; border-radius: 18px; }
  .aq-actions { flex-direction: column; align-items: stretch; }
  .aq-btn-primary { width: 100%; justify-content: center; }
  .aq-category-grid { grid-template-columns: 1fr; }
  .aq-privacy { padding: 1rem; }
  .aq-success-icon { width: 68px; height: 68px; font-size: 2rem; }
  .aq-success-actions { flex-direction: column; align-items: stretch; }
  .aq-success-actions .aq-btn-primary { width: 100%; justify-content: center; }
}

@media (prefers-reduced-motion: reduce) {
  .aq-section *, .aq-section *::before, .aq-section *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;