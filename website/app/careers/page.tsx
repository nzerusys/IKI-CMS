"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { apiFetch } from "@/lib/api";

/* ------------------------------------------------------------------ */
/* Static assets                                                      */
/* ------------------------------------------------------------------ */

const HERO_FALLBACKS = [
  "/img/team-group.jpg",
  "/img/team-working.jpg",
  "/img/field-team.jpg",
  "/img/analytics-desk.jpg",
];

/* ------------------------------------------------------------------ */
/* Types — mirror the backend serializer                              */
/* ------------------------------------------------------------------ */

type BackendListItem = { text: string };

type BackendJob = {
  id: number;
  title: string;
  department: string;
  department_display: string;
  employment_type: string;
  employment_type_display: string;
  location: string;
  positions_available: number;
  summary: string;
  description: string;
  responsibilities: BackendListItem[];
  requirements: BackendListItem[];
  nice_to_have: BackendListItem[];
  salary_range: string;
  closing_date: string | null;
  how_to_apply: string;
  contact_email: string;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type Job = {
  id: number;
  title: string;
  department: string;
  departmentLabel: string;
  employmentType: string;
  employmentTypeLabel: string;
  location: string;
  positionsAvailable: number;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  salaryRange: string;
  closingDate: string | null;
  howToApply: string;
  contactEmail: string;
  featured: boolean;
  displayOrder: number;
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/* Parse                                                              */
/* ------------------------------------------------------------------ */

function parseList(items: BackendListItem[] | undefined): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "text" in item) {
        return String(item.text ?? "");
      }
      return "";
    })
    .map((t) => t.trim())
    .filter(Boolean);
}

function parseJob(raw: BackendJob): Job {
  return {
    id: raw.id,
    title: raw.title || "Untitled position",
    department: raw.department || "",
    departmentLabel: raw.department_display || raw.department || "Other",
    employmentType: raw.employment_type || "",
    employmentTypeLabel:
      raw.employment_type_display || raw.employment_type || "Full-time",
    location: raw.location || "",
    positionsAvailable: Math.max(1, raw.positions_available || 1),
    summary: raw.summary || "",
    description: raw.description || "",
    responsibilities: parseList(raw.responsibilities),
    requirements: parseList(raw.requirements),
    niceToHave: parseList(raw.nice_to_have),
    salaryRange: raw.salary_range || "",
    closingDate: raw.closing_date,
    howToApply: raw.how_to_apply || "",
    contactEmail: raw.contact_email || "",
    featured: Boolean(raw.featured),
    displayOrder: raw.display_order ?? 0,
    createdAt: raw.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

type ClosingState = {
  state: "open" | "closing" | "closed" | "none";
  days: number | null;
  label: string;
};

function parseClosingDate(dateStr: string): Date | null {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    const fallback = new Date(dateStr);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  const [, y, mo, d] = m;
  const date = new Date(
    Number(y),
    Number(mo) - 1,
    Number(d),
    23,
    59,
    59
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatShortDate(dateStr: string): string {
  const d = parseClosingDate(dateStr);
  if (!d) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function closingState(dateStr: string | null): ClosingState {
  if (!dateStr) return { state: "none", days: null, label: "Open" };
  const end = parseClosingDate(dateStr);
  if (!end) return { state: "none", days: null, label: "Open" };

  const now = new Date();
  const ms = end.getTime() - now.getTime();
  const days = Math.ceil(ms / (1000 * 60 * 60 * 24));

  if (days < 0) return { state: "closed", days, label: "Closed" };
  if (days === 0)
    return { state: "closing", days: 0, label: "Closing today" };
  if (days === 1)
    return { state: "closing", days: 1, label: "Closing tomorrow" };
  if (days <= 14)
    return {
      state: "closing",
      days,
      label: `Closes in ${days} days`,
    };
  return {
    state: "open",
    days,
    label: `Closes ${formatShortDate(dateStr)}`,
  };
}

function departmentIcon(dept: string): string {
  const d = dept.toLowerCase();
  if (d.includes("engineer") || d.includes("tech") || d.includes("develop"))
    return "bi-code-slash";
  if (d.includes("design")) return "bi-palette-fill";
  if (d.includes("market")) return "bi-megaphone-fill";
  if (d.includes("sales")) return "bi-graph-up-arrow";
  if (d.includes("hr") || d.includes("people")) return "bi-people-fill";
  if (d.includes("finance") || d.includes("account")) return "bi-cash-coin";
  if (d.includes("operat")) return "bi-gear-fill";
  if (d.includes("research")) return "bi-clipboard-data";
  if (d.includes("data")) return "bi-bar-chart-fill";
  if (d.includes("product")) return "bi-box-seam-fill";
  if (d.includes("support") || d.includes("customer")) return "bi-headset";
  if (d.includes("legal")) return "bi-shield-check";
  if (d.includes("admin")) return "bi-briefcase-fill";
  return "bi-briefcase-fill";
}

function departmentAccent(dept: string): string {
  const d = dept.toLowerCase();
  if (d.includes("engineer") || d.includes("tech")) return "#1e7ad1";
  if (d.includes("design")) return "#8b5cf6";
  if (d.includes("market")) return "#ec4899";
  if (d.includes("sales")) return "#f59e0b";
  if (d.includes("hr") || d.includes("people")) return "#7ac143";
  if (d.includes("finance")) return "#0e5aa7";
  if (d.includes("operat")) return "#475569";
  if (d.includes("research")) return "#0891b2";
  if (d.includes("data")) return "#06b6d4";
  if (d.includes("product")) return "#6366f1";
  return "#5a6b82";
}

function closingModifier(state: ClosingState["state"]): string {
  if (state === "closed") return "is-closed";
  if (state === "closing") return "is-closing";
  return "is-open";
}

/* ------------------------------------------------------------------ */
/* Job modal — full description + apply flow                          */
/* ------------------------------------------------------------------ */

function JobModal({
  job,
  onClose,
}: {
  job: Job;
  onClose: () => void;
}) {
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

  if (typeof document === "undefined") return null;

  const closing = closingState(job.closingDate);
  const closed = closing.state === "closed";
  const accent = departmentAccent(job.department);

  const applyHref = job.contactEmail
    ? `mailto:${job.contactEmail}?subject=${encodeURIComponent(
        `Application: ${job.title}`
      )}`
    : "/contact";

  const applyIsExternal = Boolean(job.contactEmail);

  const content = (
    <>
      <div
        className="cr-modal-backdrop"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cr-modal-title"
      >
        <div
          className="cr-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="cr-modal-close"
            onClick={onClose}
            aria-label="Close position"
            autoFocus
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>

          {/* Header */}
          <div className="cr-modal-header">
            <div
              className="cr-modal-accent"
              style={{ background: accent }}
              aria-hidden="true"
            />
            <div className="cr-modal-badges">
              <span
                className="cr-dept-pill"
                style={{ background: accent }}
              >
                <i
                  className={departmentIcon(job.department)}
                  aria-hidden="true"
                />
                {job.departmentLabel}
              </span>
              <span className="cr-type-pill">
                {job.employmentTypeLabel}
              </span>
              {job.featured && (
                <span className="cr-featured-pill">Featured</span>
              )}
            </div>

            <h2 id="cr-modal-title" className="cr-modal-title">
              {job.title}
            </h2>

            <div className="cr-modal-meta">
              {job.location && (
                <span className="cr-modal-meta-item">
                  <i className="bi bi-geo-alt" aria-hidden="true" />
                  {job.location}
                </span>
              )}
              <span className="cr-modal-meta-item">
                <i className="bi bi-people" aria-hidden="true" />
                {job.positionsAvailable}{" "}
                {job.positionsAvailable === 1
                  ? "position"
                  : "positions"}
              </span>
              {closing.state !== "none" && (
                <span
                  className={`cr-modal-meta-item cr-closing-${closing.state}`}
                >
                  <i className="bi bi-calendar3" aria-hidden="true" />
                  {closing.label}
                </span>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="cr-modal-body">
            {job.summary && (
              <p className="cr-modal-summary">{job.summary}</p>
            )}

            {job.description && (
              <div className="cr-modal-section">
                <h3 className="cr-modal-section-title">
                  About the role
                </h3>
                <div className="cr-modal-desc">
                  {job.description}
                </div>
              </div>
            )}

            {job.responsibilities.length > 0 && (
              <div className="cr-modal-section">
                <h3 className="cr-modal-section-title">
                  Responsibilities
                </h3>
                <ul className="cr-modal-list">
                  {job.responsibilities.map((item, i) => (
                    <li key={i}>
                      <i
                        className="bi bi-check2"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {job.requirements.length > 0 && (
              <div className="cr-modal-section">
                <h3 className="cr-modal-section-title">
                  Requirements
                </h3>
                <ul className="cr-modal-list">
                  {job.requirements.map((item, i) => (
                    <li key={i}>
                      <i
                        className="bi bi-check2"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {job.niceToHave.length > 0 && (
              <div className="cr-modal-section">
                <h3 className="cr-modal-section-title">
                  Nice to have
                </h3>
                <ul className="cr-modal-list cr-modal-list--soft">
                  {job.niceToHave.map((item, i) => (
                    <li key={i}>
                      <i
                        className="bi bi-plus-lg"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(job.salaryRange || job.howToApply) && (
              <div className="cr-modal-info">
                {job.salaryRange && (
                  <div className="cr-modal-info-item">
                    <span className="cr-modal-info-label">
                      Salary
                    </span>
                    <span className="cr-modal-info-value">
                      {job.salaryRange}
                    </span>
                  </div>
                )}
                {job.howToApply && (
                  <div className="cr-modal-info-item">
                    <span className="cr-modal-info-label">
                      How to apply
                    </span>
                    <span className="cr-modal-info-value cr-modal-info-text">
                      {job.howToApply}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="cr-modal-footer">
              {closed ? (
                <span className="cr-modal-closed">
                  <i
                    className="bi bi-x-circle-fill"
                    aria-hidden="true"
                  />
                  Applications closed
                </span>
              ) : applyIsExternal ? (
                <a href={applyHref} className="cr-modal-btn">
                  <span className="cr-modal-btn-label">
                    Apply now
                  </span>
                  <span className="cr-modal-btn-icon">
                    <i
                      className="bi bi-envelope-fill"
                      aria-hidden="true"
                    />
                  </span>
                </a>
              ) : (
                <Link href={applyHref} className="cr-modal-btn">
                  <span className="cr-modal-btn-label">
                    Get in touch
                  </span>
                  <span className="cr-modal-btn-icon">
                    <i
                      className="bi bi-arrow-right"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              )}

              <button
                type="button"
                className="cr-modal-btn-ghost"
                onClick={onClose}
              >
                <span className="cr-modal-btn-icon">
                  <i
                    className="bi bi-arrow-left"
                    aria-hidden="true"
                  />
                </span>
                <span className="cr-modal-btn-label">
                  Back to careers
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .cr-modal-backdrop {
          --brand-navy: #07182e;
          --brand-blue: #1e7ad1;
          --brand-sky: #6fc3f0;
          --brand-red: #e31e24;
          --brand-red-dark: #b3121b;
          --brand-green: #7ac143;
          --text: #0b1b30;
          --text-soft: #2a3c54;
          --muted: #5a6b82;

          position: fixed;
          inset: 0;
          background: rgba(6, 16, 30, 0.78);
          -webkit-backdrop-filter: blur(10px) saturate(1.1);
          backdrop-filter: blur(10px) saturate(1.1);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(0.75rem, 2.5vw, 1.75rem);
          z-index: 9999;
          animation: crModalFade 0.22s ease;
        }
        @keyframes crModalFade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes crModalPop {
          from { opacity: 0; transform: translateY(14px) scale(0.985); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .cr-modal {
          position: relative;
          display: flex;
          flex-direction: column;
          width: 100%;
          max-width: 720px;
          max-height: 92vh;
          overflow-y: auto;
          background: #ffffff;
          border-radius: 20px;
          box-shadow: 0 30px 70px -20px rgba(7, 24, 46, 0.65);
          animation: crModalPop 0.26s ease;
          scrollbar-width: thin;
        }
        .cr-modal::-webkit-scrollbar { width: 8px; }
        .cr-modal::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }

        .cr-modal-close {
          position: absolute;
          top: 0.85rem;
          right: 0.85rem;
          width: 42px;
          height: 42px;
          border-radius: 50%;
          border: none;
          background: rgba(255, 255, 255, 0.94);
          color: var(--brand-navy);
          font-size: 1rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 18px -8px rgba(0, 0, 0, 0.4);
          transition: background 0.22s ease, transform 0.22s ease,
            box-shadow 0.22s ease, color 0.22s ease;
          z-index: 5;
        }
        .cr-modal-close:hover {
          background: var(--brand-red);
          color: #ffffff;
          transform: rotate(90deg) scale(1.08);
          box-shadow: 0 12px 24px -8px rgba(227, 30, 36, 0.65);
        }
        .cr-modal-close:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        /* ---------- Header ---------- */
        .cr-modal-header {
          position: relative;
          padding: clamp(1.5rem, 3.5vw, 2rem) clamp(1.5rem, 3.5vw, 2.5rem) 1.25rem;
          background:
            radial-gradient(400px 200px at 100% 0%, rgba(30, 122, 209, 0.08), transparent 65%),
            linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
          border-bottom: 1px solid #eef2f7;
        }
        .cr-modal-accent {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
        }

        .cr-modal-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          margin-bottom: 0.85rem;
        }
        .cr-dept-pill,
        .cr-type-pill,
        .cr-featured-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.35rem 0.75rem;
          border-radius: 999px;
          font-size: 0.62rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .cr-dept-pill {
          color: #ffffff;
          box-shadow: 0 6px 14px -6px rgba(0, 0, 0, 0.35);
        }
        .cr-dept-pill i { font-size: 0.72rem; }
        .cr-type-pill {
          background: #eaf2fb;
          color: var(--brand-navy);
          border: 1px solid #d6e3f5;
        }
        .cr-featured-pill {
          background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
          color: #ffffff;
          box-shadow: 0 8px 16px -8px rgba(227, 30, 36, 0.7);
        }

        .cr-modal-title {
          margin: 0 0 0.75rem;
          font-family: "Sora", "Inter", sans-serif;
          font-size: clamp(1.35rem, 2.8vw, 1.85rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.2;
          color: var(--brand-navy);
        }

        .cr-modal-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem 1.3rem;
          font-size: 0.84rem;
          color: var(--muted);
        }
        .cr-modal-meta-item {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
        }
        .cr-modal-meta-item i {
          color: var(--brand-blue);
          font-size: 0.9rem;
        }
        .cr-modal-meta-item.cr-closing-closing {
          color: #92400e;
          font-weight: 700;
        }
        .cr-modal-meta-item.cr-closing-closing i {
          color: #d97706;
        }
        .cr-modal-meta-item.cr-closing-closed {
          color: #b91c1c;
          font-weight: 700;
        }
        .cr-modal-meta-item.cr-closing-closed i {
          color: #dc2626;
        }

        /* ---------- Body ---------- */
        .cr-modal-body {
          display: flex;
          flex-direction: column;
          gap: 1.35rem;
          padding: clamp(1.25rem, 3vw, 1.85rem) clamp(1.5rem, 3.5vw, 2.5rem) clamp(1.35rem, 3vw, 2.25rem);
        }

        .cr-modal-summary {
          margin: 0;
          font-size: 1.02rem;
          line-height: 1.7;
          font-weight: 500;
          color: var(--text-soft);
        }

        .cr-modal-section {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }
        .cr-modal-section-title {
          margin: 0;
          font-family: "Sora", "Inter", sans-serif;
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--brand-navy);
        }

        .cr-modal-desc {
          font-size: 0.94rem;
          line-height: 1.8;
          color: var(--text-soft);
          white-space: pre-line;
        }

        .cr-modal-list {
          margin: 0;
          padding: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 0.55rem;
        }
        .cr-modal-list li {
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
          font-size: 0.92rem;
          line-height: 1.65;
          color: var(--text-soft);
        }
        .cr-modal-list li i {
          flex-shrink: 0;
          display: grid;
          place-items: center;
          width: 22px;
          height: 22px;
          margin-top: 2px;
          border-radius: 50%;
          background: rgba(30, 122, 209, 0.12);
          color: var(--brand-blue);
          font-size: 0.72rem;
        }
        .cr-modal-list--soft li i {
          background: rgba(122, 193, 67, 0.16);
          color: #4f8a1f;
        }

        .cr-modal-info {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          padding: 1rem 1.15rem;
          border-radius: 14px;
          background: linear-gradient(135deg, #f8fafc, #eef4fb);
          border: 1px solid #e2e8f0;
        }
        .cr-modal-info-item {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .cr-modal-info-label {
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--muted);
        }
        .cr-modal-info-value {
          font-size: 0.92rem;
          font-weight: 600;
          color: var(--brand-navy);
        }
        .cr-modal-info-text {
          font-weight: 500;
          line-height: 1.65;
          white-space: pre-line;
          color: var(--text-soft);
        }

        /* ---------- Footer buttons ---------- */
        .cr-modal-footer {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
          align-items: center;
          padding-top: 1.15rem;
          border-top: 1px solid #eef2f7;
        }

        .cr-modal-closed {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          height: 3.25rem;
          padding: 0 1.35rem;
          border-radius: 999px;
          background: #fef2f2;
          border: 1.5px solid #fecaca;
          color: #b91c1c;
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .cr-modal-closed i {
          font-size: 1rem;
        }

        .cr-modal-btn,
        .cr-modal-btn-ghost {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 0.65rem;
          height: 3.25rem;
          border-radius: 999px;
          border: none;
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          cursor: pointer;
          text-decoration: none;
          font-family: inherit;
          white-space: nowrap;
          overflow: hidden;
          isolation: isolate;
          transition:
            transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1),
            box-shadow 0.28s ease,
            background 0.28s ease,
            color 0.28s ease,
            border-color 0.28s ease,
            background-position 0.6s ease;
        }

        .cr-modal-btn {
          padding: 0 0.55rem 0 1.65rem;
          color: #ffffff;
          background: linear-gradient(
            135deg,
            #e31e24 0%,
            #ff4d52 45%,
            #b3121b 100%
          );
          background-size: 220% 100%;
          background-position: 0% 50%;
          box-shadow:
            0 18px 36px -16px rgba(227, 30, 36, 0.9),
            inset 0 1px 0 rgba(255, 255, 255, 0.22);
        }
        .cr-modal-btn::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(
            115deg,
            transparent 30%,
            rgba(255, 255, 255, 0.5) 50%,
            transparent 70%
          );
          transform: translateX(-120%);
          transition: transform 0.85s cubic-bezier(0.22, 0.61, 0.36, 1);
          pointer-events: none;
        }
        .cr-modal-btn::after {
          content: "";
          position: absolute;
          inset: -2px;
          z-index: -2;
          border-radius: inherit;
          background: radial-gradient(
            circle at center,
            rgba(227, 30, 36, 0.45),
            transparent 70%
          );
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
        }
        .cr-modal-btn:hover {
          background-position: 100% 50%;
          transform: translateY(-3px);
          box-shadow:
            0 26px 48px -14px rgba(227, 30, 36, 1),
            inset 0 1px 0 rgba(255, 255, 255, 0.32);
        }
        .cr-modal-btn:hover::before { transform: translateX(120%); }
        .cr-modal-btn:hover::after { opacity: 1; }
        .cr-modal-btn:active { transform: translateY(-1px); }
        .cr-modal-btn:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        .cr-modal-btn-ghost {
          padding: 0 1.65rem 0 0.55rem;
          color: var(--brand-navy);
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          box-shadow: 0 12px 26px -18px rgba(7, 24, 46, 0.45);
        }
        .cr-modal-btn-ghost::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(
            115deg,
            transparent 30%,
            rgba(30, 122, 209, 0.18) 50%,
            transparent 70%
          );
          transform: translateX(-120%);
          transition: transform 0.85s cubic-bezier(0.22, 0.61, 0.36, 1);
          pointer-events: none;
        }
        .cr-modal-btn-ghost:hover {
          background: var(--brand-navy);
          border-color: var(--brand-navy);
          color: #ffffff;
          transform: translateY(-3px);
          box-shadow: 0 22px 42px -16px rgba(7, 24, 46, 0.7);
        }
        .cr-modal-btn-ghost:hover::before { transform: translateX(120%); }
        .cr-modal-btn-ghost:active { transform: translateY(-1px); }
        .cr-modal-btn-ghost:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        .cr-modal-btn-icon {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          font-size: 0.95rem;
          flex-shrink: 0;
          transition:
            background 0.28s ease,
            color 0.28s ease,
            transform 0.4s cubic-bezier(0.22, 0.61, 0.36, 1);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28);
        }
        .cr-modal-btn .cr-modal-btn-icon {
          background: rgba(255, 255, 255, 0.22);
          color: #ffffff;
        }
        .cr-modal-btn:hover .cr-modal-btn-icon {
          background: #ffffff;
          color: var(--brand-red);
          transform: translateX(4px) rotate(-8deg);
        }
        .cr-modal-btn-ghost .cr-modal-btn-icon {
          background: #f1f5f9;
          color: var(--brand-navy);
          box-shadow: none;
        }
        .cr-modal-btn-ghost:hover .cr-modal-btn-icon {
          background: rgba(255, 255, 255, 0.18);
          color: #ffffff;
          transform: translateX(-4px);
        }

        .cr-modal-btn-label {
          display: inline-block;
          line-height: 1.2;
        }

        @media (max-width: 576px) {
          .cr-modal {
            max-height: 95vh;
            border-radius: 16px;
          }
          .cr-modal-close {
            top: 0.6rem;
            right: 0.6rem;
            width: 38px;
            height: 38px;
          }
          .cr-modal-body {
            padding: 1rem 1rem 1.35rem;
          }
          .cr-modal-header {
            padding: 1.25rem 1rem 1rem;
          }
          .cr-modal-footer {
            flex-direction: column;
            align-items: stretch;
          }
          .cr-modal-btn,
          .cr-modal-btn-ghost,
          .cr-modal-closed {
            width: 100%;
            justify-content: center;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .cr-modal-backdrop,
          .cr-modal { animation: none; }
          .cr-modal-close,
          .cr-modal-btn,
          .cr-modal-btn-ghost,
          .cr-modal-btn-icon,
          .cr-modal-btn::before,
          .cr-modal-btn::after,
          .cr-modal-btn-ghost::before { transition: none; }
        }
      `}</style>
    </>
  );

  return createPortal(content, document.body);
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function CareersPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeDept, setActiveDept] = useState("all");
  const [activeType, setActiveType] = useState("all");
  const [query, setQuery] = useState("");

  const [selected, setSelected] = useState<Job | null>(null);

  /* ---------- fetch open positions ---------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw: unknown = await apiFetch("/api/public/careers/");
        if (cancelled) return;

        let list: BackendJob[] = [];
        if (Array.isArray(raw)) {
          list = raw as BackendJob[];
        } else if (raw && typeof raw === "object") {
          const results = (raw as { results?: unknown }).results;
          if (Array.isArray(results)) {
            list = results as BackendJob[];
          }
        }

        /* No fallback — an empty list shows the empty state. */
        setJobs(list.map(parseJob));
      } catch (err) {
        if (!cancelled) {
          setJobs([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load open positions."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------- derived data ---------- */
  const ordered = useMemo(() => {
    return [...jobs].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder)
        return a.displayOrder - b.displayOrder;
      const ca = closingState(a.closingDate);
      const cb = closingState(b.closingDate);
      const da = ca.days ?? 99999;
      const db = cb.days ?? 99999;
      return da - db;
    });
  }, [jobs]);

  const departments = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; count: number; icon: string; accent: string }
    >();
    ordered.forEach((j) => {
      const key = j.department || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: j.departmentLabel || "Other",
          count: 1,
          icon: departmentIcon(key),
          accent: departmentAccent(key),
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [ordered]);

  const employmentTypes = useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number }>();
    ordered.forEach((j) => {
      const key = j.employmentType || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: j.employmentTypeLabel || "Other",
          count: 1,
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [ordered]);

  const effectiveDept =
    activeDept === "all" ||
    departments.some((d) => d.key === activeDept)
      ? activeDept
      : "all";

  const effectiveType =
    activeType === "all" ||
    employmentTypes.some((t) => t.key === activeType)
      ? activeType
      : "all";

  const visible = useMemo(() => {
    let list = ordered;

    if (effectiveDept !== "all") {
      list = list.filter(
        (j) => (j.department || "other") === effectiveDept
      );
    }
    if (effectiveType !== "all") {
      list = list.filter(
        (j) => (j.employmentType || "other") === effectiveType
      );
    }

    const q = query.trim().toLowerCase();
    if (!q) return list;

    return list.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.summary.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.departmentLabel.toLowerCase().includes(q)
    );
  }, [ordered, effectiveDept, effectiveType, query]);

  /* ---------- stats ---------- */
  const openPositions = useMemo(() => {
    return jobs
      .filter((j) => closingState(j.closingDate).state !== "closed")
      .reduce((sum, j) => sum + j.positionsAvailable, 0);
  }, [jobs]);

  const uniqueLocations = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => {
      if (j.location) set.add(j.location.toLowerCase());
    });
    return set.size;
  }, [jobs]);

  const featuredCount = useMemo(
    () => jobs.filter((j) => j.featured).length,
    [jobs]
  );

  const hasFilters =
    effectiveDept !== "all" || effectiveType !== "all" || query.trim() !== "";

  const clearFilters = useCallback(() => {
    setActiveDept("all");
    setActiveType("all");
    setQuery("");
  }, []);

  return (
    <>
      <PageHero
        badge="Careers"
        title="Build your career with us."
        subtitle="Join a team that turns data and research into real-world impact. We're looking for curious, driven people who want to make a difference across Malawi and beyond."
        images={HERO_FALLBACKS}
        size="compact"
      >
        <a href="#careers-list" className="cr-btn-invert">
          <span className="cr-btn-label">Browse open roles</span>
          <span className="cr-btn-icon">
            <i className="bi bi-arrow-down" aria-hidden="true" />
          </span>
        </a>
        <Link href="/contact" className="cr-btn-invert-outline">
          <span className="cr-btn-label">Get in touch</span>
          <span className="cr-btn-icon">
            <i className="bi bi-envelope" aria-hidden="true" />
          </span>
        </Link>
      </PageHero>

      <section id="careers-list" className="cr-section">
        <div className="cr-container">
          {/* Stats */}
          {!loading && jobs.length > 0 && (
            <div className="cr-stats">
              <div className="cr-stat">
                <span className="cr-stat-num">{openPositions}</span>
                <span className="cr-stat-label">
                  {openPositions === 1 ? "Open position" : "Open positions"}
                </span>
              </div>
              <div className="cr-stat">
                <span className="cr-stat-num">{departments.length}</span>
                <span className="cr-stat-label">
                  {departments.length === 1 ? "Department" : "Departments"}
                </span>
              </div>
              <div className="cr-stat">
                <span className="cr-stat-num">{uniqueLocations}</span>
                <span className="cr-stat-label">
                  {uniqueLocations === 1 ? "Location" : "Locations"}
                </span>
              </div>
            </div>
          )}

          {/* Head */}
          <div className="cr-head">
            <span className="cr-kicker">Open positions</span>
            <h2 className="cr-title">
              Find the role that fits you
            </h2>
            <p className="cr-lead">
              We hire across research, engineering, design, operations
              and more. Every position is an opportunity to shape how
              data and evidence drive real change.
            </p>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="cr-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="cr-card cr-skel">
                  <div className="cr-skel-pills" />
                  <div className="cr-skel-bar" />
                  <div className="cr-skel-bar short" />
                  <div className="cr-skel-bar" />
                  <div className="cr-skel-bar short" />
                </div>
              ))}
            </div>
          ) : jobs.length === 0 ? (
            /* Empty state */
            <div className="cr-empty">
              <span className="cr-empty-icon" aria-hidden="true">
                <i className="bi bi-briefcase" />
              </span>
              <h3 className="cr-empty-title">
                No open positions right now
              </h3>
              <p className="cr-empty-text">
                {error
                  ? `We couldn't reach the server (${error}). Please try again shortly.`
                  : "We're not actively hiring at the moment, but new roles open regularly. Send us your CV and we'll reach out when something matches your profile."}
              </p>
              <div className="cr-empty-actions">
                <Link href="/contact" className="cr-btn-primary">
                  <span className="cr-btn-label">Send us your CV</span>
                  <span className="cr-btn-icon">
                    <i
                      className="bi bi-arrow-right"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
                <Link href="/about" className="cr-empty-link">
                  <span>Learn about us</span>
                  <i
                    className="bi bi-arrow-up-right"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="cr-toolbar">
                <div className="cr-toolbar-row">
                  <div className="cr-filters">
                    <button
                      type="button"
                      className={`cr-filter ${
                        effectiveDept === "all" ? "is-active" : ""
                      }`}
                      onClick={() => setActiveDept("all")}
                    >
                      <i className="bi bi-grid" aria-hidden="true" />
                      All departments
                      <span className="cr-filter-count">
                        {jobs.length}
                      </span>
                    </button>
                    {departments.map((d) => (
                      <button
                        key={d.key}
                        type="button"
                        className={`cr-filter ${
                          effectiveDept === d.key ? "is-active" : ""
                        }`}
                        onClick={() => setActiveDept(d.key)}
                      >
                        <i
                          className={`bi ${d.icon}`}
                          aria-hidden="true"
                        />
                        {d.label}
                        <span className="cr-filter-count">
                          {d.count}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="cr-search">
                    <i className="bi bi-search" aria-hidden="true" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search roles, locations..."
                      aria-label="Search open positions"
                    />
                  </div>
                </div>

                {employmentTypes.length > 1 && (
                  <div className="cr-toolbar-row">
                    <div className="cr-filters">
                      <button
                        type="button"
                        className={`cr-filter cr-filter--type ${
                          effectiveType === "all" ? "is-active" : ""
                        }`}
                        onClick={() => setActiveType("all")}
                      >
                        <i className="bi bi-briefcase" aria-hidden="true" />
                        All types
                      </button>
                      {employmentTypes.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          className={`cr-filter cr-filter--type ${
                            effectiveType === t.key ? "is-active" : ""
                          }`}
                          onClick={() => setActiveType(t.key)}
                        >
                          {t.label}
                          <span className="cr-filter-count">
                            {t.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <p className="cr-note">
                  Showing what we could load — backend note: {error}
                </p>
              )}

              {/* Grid */}
              {visible.length === 0 ? (
                <div className="cr-empty cr-empty--filter">
                  <span className="cr-empty-icon" aria-hidden="true">
                    <i className="bi bi-search" />
                  </span>
                  <h3 className="cr-empty-title">
                    No matching positions
                  </h3>
                  <p className="cr-empty-text">
                    Try a different keyword or clear the filters to see
                    all open roles.
                  </p>
                  {hasFilters && (
                    <div className="cr-empty-actions">
                      <button
                        type="button"
                        className="cr-btn-ghost-dark"
                        onClick={clearFilters}
                      >
                        <span className="cr-btn-icon">
                          <i
                            className="bi bi-x-lg"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="cr-btn-label">
                          Clear filters
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="cr-grid">
                  {visible.map((j) => {
                    const closing = closingState(j.closingDate);
                    const closed = closing.state === "closed";
                    const closingSoon = closing.state === "closing";
                    const accent = departmentAccent(j.department);

                    return (
                      <button
                        key={j.id}
                        type="button"
                        className={`cr-card ${
                          closed ? "is-closed" : ""
                        }`}
                        onClick={() => setSelected(j)}
                        aria-label={`View position: ${j.title}`}
                      >
                        <div
                          className="cr-card-deco"
                          style={{ color: accent }}
                          aria-hidden="true"
                        >
                          <i
                            className={departmentIcon(j.department)}
                          />
                        </div>

                        <div className="cr-card-head">
                          <span
                            className="cr-dept-pill"
                            style={{ background: accent }}
                          >
                            <i
                              className={departmentIcon(j.department)}
                              aria-hidden="true"
                            />
                            {j.departmentLabel}
                          </span>

                          <div className="cr-card-pills">
                            {j.featured && (
                              <span className="cr-featured-pill">
                                Featured
                              </span>
                            )}
                            {closingSoon && (
                              <span className="cr-closing-pill">
                                {closing.label}
                              </span>
                            )}
                            {closed && (
                              <span className="cr-closed-pill">
                                Closed
                              </span>
                            )}
                          </div>
                        </div>

                        <h3 className="cr-card-title">{j.title}</h3>

                        {j.summary && (
                          <p className="cr-card-summary">
                            {j.summary}
                          </p>
                        )}

                        <div className="cr-card-meta">
                          {j.location && (
                            <span className="cr-card-meta-item">
                              <i
                                className="bi bi-geo-alt"
                                aria-hidden="true"
                              />
                              {j.location}
                            </span>
                          )}
                          <span className="cr-card-meta-item">
                            <i
                              className="bi bi-people"
                              aria-hidden="true"
                            />
                            {j.positionsAvailable}{" "}
                            {j.positionsAvailable === 1
                              ? "position"
                              : "positions"}
                          </span>
                          <span className="cr-card-meta-item">
                            <i
                              className="bi bi-briefcase"
                              aria-hidden="true"
                            />
                            {j.employmentTypeLabel}
                          </span>
                        </div>

                        <span className="cr-card-more">
                          <span className="cr-card-more-label">
                            {closed
                              ? "View details"
                              : "View position"}
                          </span>
                          <span className="cr-card-more-icon">
                            <i
                              className="bi bi-arrow-right"
                              aria-hidden="true"
                            />
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* CTA strip */}
          {!loading && jobs.length > 0 && (
            <div className="cr-cta">
              <div className="cr-cta-text">
                <span className="cr-cta-icon" aria-hidden="true">
                  <i className="bi bi-chat-dots-fill" />
                </span>
                <div className="cr-cta-copy">
                  <strong>Don't see the right role?</strong>
                  <span className="cr-cta-sub">
                    We're always interested in hearing from talented
                    people. Send us your CV and tell us how you'd
                    contribute.
                  </span>
                </div>
              </div>
              <Link href="/contact" className="cr-btn-primary">
                <span className="cr-btn-label">Get in touch</span>
                <span className="cr-btn-icon">
                  <i
                    className="bi bi-arrow-right"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {selected && (
        <JobModal
          key={selected.id}
          job={selected}
          onClose={() => setSelected(null)}
        />
      )}

      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Static CSS — self-contained button variables                       */
/* ------------------------------------------------------------------ */

const PAGE_CSS = `
.cr-section {
  --brand-navy: #07182e;
  --brand-blue: #1e7ad1;
  --brand-blue-deep: #0e5aa7;
  --brand-sky: #6fc3f0;
  --brand-red: #e31e24;
  --brand-red-dark: #b3121b;
  --brand-green: #7ac143;
  --brand-green-deep: #4f8a1f;
  --text: #0b1b30;
  --text-soft: #2a3c54;
  --muted: #5a6b82;
  --card: #ffffff;
  --radius: 20px;
  --gap: 1.5rem;

  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--text);
  background:
    radial-gradient(1200px 420px at 15% -10%, rgba(30, 122, 209, 0.10), transparent 60%),
    linear-gradient(180deg, #eaf2fb 0%, #f8fafc 55%, #ffffff 100%);
  padding: clamp(3rem, 7vh, 5rem) 0;
  line-height: 1.65;
  color-scheme: light;
  overflow-x: hidden;
}
.cr-section *,
.cr-section *::before,
.cr-section *::after { box-sizing: border-box; }
.cr-section img { max-width: 100%; display: block; }
.cr-section a { text-decoration: none; }

/* ---------- Container ---------- */
.cr-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .cr-container { max-width: 540px; } }
@media (min-width: 768px)  { .cr-container { max-width: 720px; } }
@media (min-width: 992px)  { .cr-container { max-width: 960px; } }
@media (min-width: 1200px) { .cr-container { max-width: 1140px; } }
@media (min-width: 1400px) { .cr-container { max-width: 1320px; } }

/* ---------- Buttons — self-contained variables ---------- */
.cr-btn-invert,
.cr-btn-invert-outline,
.cr-btn-primary,
.cr-btn-ghost-dark {
  --brand-navy: #07182e;
  --brand-blue: #1e7ad1;
  --brand-blue-deep: #0e5aa7;
  --brand-sky: #6fc3f0;
  --brand-red: #e31e24;
  --brand-red-dark: #b3121b;
  --brand-green: #7ac143;
  --brand-green-deep: #4f8a1f;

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
.cr-btn-invert::after,
.cr-btn-invert-outline::after,
.cr-btn-primary::after,
.cr-btn-ghost-dark::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(
    115deg,
    transparent 30%,
    rgba(255, 255, 255, 0.35) 45%,
    rgba(255, 255, 255, 0.05) 60%,
    transparent 80%
  );
  transform: translateX(-120%);
  transition: transform 0.7s cubic-bezier(0.22, 0.61, 0.36, 1);
  pointer-events: none;
}
.cr-btn-invert:hover::after,
.cr-btn-invert-outline:hover::after,
.cr-btn-primary:hover::after,
.cr-btn-ghost-dark:hover::after {
  transform: translateX(120%);
}

.cr-btn-label {
  display: inline-block;
  line-height: 1.2;
}

.cr-btn-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  font-size: 0.95rem;
  flex-shrink: 0;
  transition: background 0.22s ease, color 0.22s ease,
    transform 0.28s ease;
}

.cr-btn-invert {
  background: #ffffff;
  color: var(--brand-navy);
  box-shadow: 0 14px 30px -14px rgba(0, 0, 0, 0.55);
}
.cr-btn-invert .cr-btn-icon {
  background: var(--brand-navy);
  color: #ffffff;
}
.cr-btn-invert:hover {
  background: #ffffff;
  color: var(--brand-navy);
  transform: translateY(-2px);
  box-shadow: 0 20px 40px -14px rgba(0, 0, 0, 0.65);
}
.cr-btn-invert:hover .cr-btn-icon {
  background: var(--brand-red);
  transform: translateY(2px);
}
.cr-btn-invert:active { transform: translateY(0); }
.cr-btn-invert:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
}

.cr-btn-invert-outline {
  background: rgba(255, 255, 255, 0.10);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.42);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.cr-btn-invert-outline .cr-btn-icon {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.cr-btn-invert-outline:hover {
  background: var(--brand-sky);
  border-color: var(--brand-sky);
  color: var(--brand-navy);
  transform: translateY(-2px);
  box-shadow: 0 16px 32px -14px rgba(111, 195, 240, 0.55);
}
.cr-btn-invert-outline:hover .cr-btn-icon {
  background: var(--brand-navy);
  color: #ffffff;
  transform: translateX(3px);
}
.cr-btn-invert-outline:active { transform: translateY(0); }
.cr-btn-invert-outline:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
}

.cr-btn-primary {
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  color: #ffffff;
  box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.85);
}
.cr-btn-primary .cr-btn-icon {
  background: rgba(255, 255, 255, 0.24);
  color: #ffffff;
}
.cr-btn-primary:hover {
  color: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 22px 42px -16px rgba(227, 30, 36, 0.95);
}
.cr-btn-primary:hover .cr-btn-icon {
  background: rgba(255, 255, 255, 0.38);
  transform: translateX(3px);
}
.cr-btn-primary:active { transform: translateY(0); }
.cr-btn-primary:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

.cr-btn-ghost-dark {
  padding: 0 1.4rem 0 0.55rem;
  background: #ffffff;
  color: var(--brand-navy);
  border: 1.5px solid #cbd5e1;
  box-shadow: 0 12px 26px -18px rgba(7, 24, 46, 0.4);
}
.cr-btn-ghost-dark .cr-btn-icon {
  background: #f1f5f9;
  color: var(--brand-navy);
}
.cr-btn-ghost-dark:hover {
  background: var(--brand-navy);
  border-color: var(--brand-navy);
  color: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 20px 38px -16px rgba(7, 24, 46, 0.6);
}
.cr-btn-ghost-dark:hover .cr-btn-icon {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
}
.cr-btn-ghost-dark:active { transform: translateY(0); }
.cr-btn-ghost-dark:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
}

/* ---------- Stats ---------- */
.cr-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-bottom: clamp(2rem, 4vw, 3rem);
  padding: 1.5rem;
  border-radius: var(--radius);
  background: linear-gradient(135deg, var(--brand-navy) 0%, var(--brand-blue) 100%);
  color: #ffffff;
  box-shadow: 0 14px 30px -12px rgba(7, 24, 46, 0.4);
}
.cr-stat {
  text-align: center;
  padding: 0.5rem 0;
}
.cr-stat-num {
  display: block;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
}
.cr-stat-label {
  display: block;
  margin-top: 0.35rem;
  font-size: 0.78rem;
  font-weight: 500;
  opacity: 0.9;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

/* ---------- Head ---------- */
.cr-head { margin-bottom: 2rem; }
.cr-kicker {
  display: inline-flex;
  align-items: center;
  padding: 0.38rem 0.85rem;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--brand-navy) 0%, var(--brand-blue) 100%);
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  margin-bottom: 0.9rem;
  box-shadow: 0 6px 16px -6px rgba(7, 24, 46, 0.45);
}
.cr-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 3vw, 2.4rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--brand-navy);
  margin: 0 0 0.75rem;
  line-height: 1.15;
}
.cr-lead {
  font-size: 1rem;
  line-height: 1.75;
  color: var(--muted);
  margin: 0;
  max-width: 60ch;
}

/* ---------- Toolbar ---------- */
.cr-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  margin-bottom: 1.75rem;
}
.cr-toolbar-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.cr-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  flex: 1;
  min-width: 0;
}
.cr-filter {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.6rem 1rem;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  color: var(--muted);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease,
    color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
  font-family: inherit;
  white-space: nowrap;
  isolation: isolate;
  overflow: hidden;
}
.cr-filter::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(
    115deg,
    transparent 35%,
    rgba(255, 255, 255, 0.45) 50%,
    transparent 65%
  );
  transform: translateX(-120%);
  transition: transform 0.55s cubic-bezier(0.22, 0.61, 0.36, 1);
  pointer-events: none;
}
.cr-filter i {
  font-size: 0.9rem;
  color: currentColor;
}
.cr-filter:hover {
  border-color: var(--brand-blue);
  color: var(--brand-navy);
  transform: translateY(-1px);
  box-shadow: 0 10px 22px -12px rgba(30, 122, 209, 0.45);
}
.cr-filter:hover::before { transform: translateX(120%); }
.cr-filter:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 2px;
}
.cr-filter.is-active {
  background: linear-gradient(135deg, var(--brand-navy), var(--brand-blue));
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 10px 24px -12px rgba(7, 24, 46, 0.55);
}
.cr-filter.is-active:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px -12px rgba(7, 24, 46, 0.65);
}
.cr-filter-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.35rem;
  height: 1.35rem;
  padding: 0 0.4rem;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.08);
  font-size: 0.7rem;
  font-weight: 700;
  transition: background 0.18s ease, color 0.18s ease;
}
.cr-filter.is-active .cr-filter-count {
  background: rgba(255, 255, 255, 0.22);
}
.cr-filter:hover .cr-filter-count {
  background: rgba(30, 122, 209, 0.14);
  color: var(--brand-blue);
}
.cr-filter.is-active:hover .cr-filter-count {
  background: rgba(255, 255, 255, 0.32);
  color: #ffffff;
}

.cr-filter--type {
  padding: 0.55rem 0.9rem;
  font-size: 0.78rem;
}

.cr-search {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.95rem;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  min-width: 220px;
  flex: 0 1 320px;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.cr-search:focus-within {
  border-color: var(--brand-blue);
  box-shadow: 0 0 0 3px rgba(30, 122, 209, 0.14);
}
.cr-search i {
  color: var(--muted);
  font-size: 0.9rem;
  transition: color 0.18s ease;
}
.cr-search:focus-within i { color: var(--brand-blue); }
.cr-search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 0.85rem;
  color: var(--text);
  width: 100%;
  font-family: inherit;
}

.cr-note {
  font-size: 0.8rem;
  color: #92400e;
  background: #fef3c7;
  border: 1px solid #fde68a;
  padding: 0.65rem 0.9rem;
  border-radius: 10px;
  margin: 0 0 1rem;
}

/* ---------- Grid ---------- */
.cr-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gap);
  align-items: stretch;
}

/* ---------- Card ---------- */
.cr-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  height: 100%;
  overflow: hidden;
  border-radius: var(--radius);
  border: 1px solid #cbd5e1;
  background: var(--card);
  box-shadow: 0 12px 30px -16px rgba(7, 24, 46, 0.28);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  color: inherit;
  padding: 1.35rem 1.35rem 1.25rem;
  transition: transform 0.3s cubic-bezier(0.22, 0.61, 0.36, 1),
    box-shadow 0.3s ease, border-color 0.3s ease;
  isolation: isolate;
}
.cr-card::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: var(--radius);
  background: linear-gradient(
    135deg,
    rgba(30, 122, 209, 0) 0%,
    rgba(30, 122, 209, 0.05) 50%,
    rgba(122, 193, 67, 0) 100%
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
  z-index: 1;
}
.cr-card:hover {
  transform: translateY(-6px);
  border-color: rgba(30, 122, 209, 0.5);
  box-shadow: 0 28px 52px -22px rgba(7, 24, 46, 0.45);
}
.cr-card:hover::after { opacity: 1; }
.cr-card:focus-visible {
  outline: 3px solid var(--brand-sky);
  outline-offset: 4px;
}
.cr-card:active { transform: translateY(-2px); }

.cr-card.is-closed {
  opacity: 0.72;
}
.cr-card.is-closed .cr-card-title {
  color: var(--muted);
}

.cr-card-deco {
  position: absolute;
  top: -0.5rem;
  right: -0.5rem;
  font-size: 5.5rem;
  line-height: 1;
  opacity: 0.08;
  pointer-events: none;
  transition: opacity 0.3s ease, transform 0.5s cubic-bezier(0.22, 0.61, 0.36, 1);
  z-index: 0;
}
.cr-card:hover .cr-card-deco {
  opacity: 0.14;
  transform: rotate(-6deg) scale(1.08);
}

.cr-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
  position: relative;
  z-index: 2;
}
.cr-card-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  justify-content: flex-end;
}

.cr-dept-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.32rem 0.7rem;
  border-radius: 999px;
  color: #ffffff;
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 8px 16px -8px rgba(0, 0, 0, 0.4);
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cr-dept-pill i {
  font-size: 0.7rem;
}

.cr-featured-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  color: #ffffff;
  font-size: 0.55rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 10px 20px -10px rgba(227, 30, 36, 0.85);
  white-space: nowrap;
}
.cr-closing-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fde68a;
  font-size: 0.55rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}
.cr-closed-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  background: #fee2e2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  font-size: 0.55rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}

.cr-card-title {
  margin: 0.4rem 0 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: 1.12rem;
  font-weight: 800;
  line-height: 1.3;
  color: var(--brand-navy);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  position: relative;
  z-index: 2;
  transition: color 0.2s ease;
}
.cr-card:hover .cr-card-title { color: var(--brand-blue); }

.cr-card-summary {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.65;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  position: relative;
  z-index: 2;
}

.cr-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 0.9rem;
  font-size: 0.74rem;
  color: var(--muted);
  margin-top: auto;
  padding-top: 0.5rem;
  position: relative;
  z-index: 2;
}
.cr-card-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.cr-card-meta-item i {
  color: var(--brand-blue);
  font-size: 0.8rem;
}

.cr-card-more {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.35rem;
  padding-top: 0.85rem;
  border-top: 1px solid #eef2f7;
  color: var(--brand-blue);
  font-size: 0.76rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  position: relative;
  z-index: 2;
  transition: color 0.22s ease;
}
.cr-card-more-label {
  display: inline-block;
  line-height: 1.2;
  transition: letter-spacing 0.22s ease;
}
.cr-card-more-icon {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: rgba(30, 122, 209, 0.12);
  color: var(--brand-blue);
  font-size: 0.78rem;
  transition: background 0.25s ease, color 0.25s ease,
    transform 0.3s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.cr-card:hover .cr-card-more { color: var(--brand-red); }
.cr-card:hover .cr-card-more-label { letter-spacing: 0.04em; }
.cr-card:hover .cr-card-more-icon {
  background: var(--brand-red);
  color: #ffffff;
  transform: translateX(4px);
}

/* ---------- Skeleton ---------- */
.cr-skel {
  pointer-events: none;
  opacity: 0.55;
}
.cr-skel-pills {
  width: 45%;
  height: 1.35rem;
  background: #e2e8f0;
  border-radius: 999px;
  margin-bottom: 0.4rem;
}
.cr-skel-bar {
  width: 85%;
  height: 0.9rem;
  background: #e2e8f0;
  border-radius: 4px;
}
.cr-skel-bar.short { width: 55%; }

/* ---------- Empty state ---------- */
.cr-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.85rem;
  padding: clamp(2.5rem, 5vw, 4rem) 1.5rem;
  border-radius: var(--radius);
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 12px 30px -16px rgba(7, 24, 46, 0.18);
  text-align: center;
  margin-bottom: 2rem;
}
.cr-empty--filter {
  padding: 2.25rem 1.25rem;
  margin-bottom: 0;
}
.cr-empty-icon {
  display: grid;
  place-items: center;
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background:
    radial-gradient(180px 100px at 80% 0%, rgba(30, 122, 209, 0.28), transparent 65%),
    radial-gradient(160px 100px at 0% 100%, rgba(122, 193, 67, 0.22), transparent 60%),
    linear-gradient(135deg, #e8f3ff, #f2faeb);
  color: var(--brand-blue);
  font-size: 2.4rem;
  margin-bottom: 0.35rem;
}
.cr-empty-title {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.15rem, 2vw, 1.45rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--brand-navy);
  line-height: 1.3;
}
.cr-empty-text {
  margin: 0;
  max-width: 56ch;
  font-size: 0.9rem;
  line-height: 1.72;
  color: var(--muted);
}
.cr-empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  margin-top: 0.65rem;
}
.cr-empty-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--brand-blue);
  font-size: 0.82rem;
  font-weight: 700;
  padding-bottom: 2px;
  text-decoration: none;
  transition: color 0.18s ease;
}
.cr-empty-link::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1.5px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.cr-empty-link i {
  font-size: 0.85rem;
  transition: transform 0.24s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.cr-empty-link:hover { color: var(--brand-red); }
.cr-empty-link:hover::after { transform: scaleX(1); }
.cr-empty-link:hover i { transform: translate(3px, -3px); }
.cr-empty-link:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
  border-radius: 3px;
}

/* ---------- CTA strip ---------- */
.cr-cta {
  margin-top: clamp(2rem, 4vw, 3rem);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 1.75rem;
  border-radius: 16px;
  background: linear-gradient(135deg, var(--brand-navy) 0%, var(--brand-blue) 100%);
  color: #ffffff;
  box-shadow: 0 14px 30px -12px rgba(7, 24, 46, 0.35);
  position: relative;
  overflow: hidden;
}
.cr-cta::before {
  content: "";
  position: absolute;
  top: -50%;
  left: -10%;
  width: 60%;
  height: 200%;
  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.14) 0%,
    transparent 60%
  );
  pointer-events: none;
}
.cr-cta-text {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
  position: relative;
}
.cr-cta-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  flex: 0 0 52px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.12));
  color: #ffffff;
  font-size: 1.45rem;
  line-height: 1;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 6px 16px rgba(0, 0, 0, 0.15);
}
.cr-cta-copy strong {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.25;
  color: #ffffff;
}
.cr-cta-sub {
  display: block;
  margin-top: 2px;
  font-size: 0.85rem;
  opacity: 0.92;
  line-height: 1.45;
}
.cr-cta .cr-btn-primary {
  position: relative;
  z-index: 1;
}

/* ---------- Responsive ---------- */
@media (max-width: 992px) {
  .cr-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 576px) {
  .cr-stats {
    grid-template-columns: 1fr;
    gap: 0.25rem;
  }
  .cr-stat {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.5rem;
  }
  .cr-grid { grid-template-columns: 1fr; }
  .cr-toolbar-row {
    flex-direction: column;
    align-items: stretch;
  }
  .cr-search {
    flex: 1 1 auto;
    min-width: 0;
  }
  .cr-cta {
    flex-direction: column;
    align-items: stretch;
  }
  .cr-cta .cr-btn-primary {
    width: 100%;
    justify-content: center;
  }
  .cr-empty-icon {
    width: 72px;
    height: 72px;
    font-size: 2rem;
  }
  .cr-empty-actions .cr-btn-primary {
    width: 100%;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cr-section *,
  .cr-section *::before,
  .cr-section *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;