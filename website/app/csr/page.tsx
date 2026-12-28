"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { apiFetch, mediaUrl } from "@/lib/api";

/* ------------------------------------------------------------------ */
/* Static assets                                                      */
/* ------------------------------------------------------------------ */

const IMG = {
  teamGroup: "/img/team-group.jpg",
  teamWorking: "/img/team-working.jpg",
  fieldTeam: "/img/field-team.jpg",
  dataToEvidence: "/img/data-to-evidence.jpg",
  analyticsDesk: "/img/analytics-desk.jpg",
  charity: "/img/charity.jpg",
} as const;

const HERO_FALLBACKS = [
  IMG.charity,
  IMG.teamWorking,
  IMG.fieldTeam,
  IMG.teamGroup,
];

/* ------------------------------------------------------------------ */
/* Types — mirror the backend serializer                              */
/* ------------------------------------------------------------------ */

type BackendCharityImage = {
  id: number;
  url: string | null;
  caption: string;
  display_order: number;
};

type BackendCharity = {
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
  images: BackendCharityImage[];
  created_at: string;
  updated_at: string;
};

type CsrImage = {
  id: number;
  url: string;
  caption: string;
  displayOrder: number;
};

type CsrActivity = {
  id: number;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  location: string;
  activityDate: string | null;
  beneficiaries: string;
  status: string;
  statusLabel: string;
  showLocation: boolean;
  showDate: boolean;
  showBeneficiaries: boolean;
  featured: boolean;
  images: CsrImage[];
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/* Parse                                                              */
/* ------------------------------------------------------------------ */

function parseActivity(raw: BackendCharity): CsrActivity {
  const images = (raw.images || [])
    .filter((img) => Boolean(img.url))
    .map<CsrImage>((img) => ({
      id: img.id,
      url: mediaUrl(img.url as string) ?? "",
      caption: img.caption || "",
      displayOrder: img.display_order ?? 0,
    }))
    .filter((img) => img.url !== "")
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return {
    id: raw.id,
    title: raw.title || "CSR activity",
    description: raw.description || "",
    category: raw.category || "",
    categoryLabel: raw.category_display || raw.category || "Other",
    location: raw.location || "",
    activityDate: raw.activity_date,
    beneficiaries: raw.beneficiaries || "",
    status: raw.status || "",
    statusLabel: raw.status_display || raw.status || "Planned",
    showLocation: Boolean(raw.include_location),
    showDate: Boolean(raw.include_date),
    showBeneficiaries: Boolean(raw.include_beneficiaries),
    featured: Boolean(raw.featured),
    images,
    createdAt: raw.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDate(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function categoryAccent(category: string): string {
  switch (category) {
    case "education":
      return "#1e7ad1";
    case "community":
      return "#7ac143";
    case "health":
      return "#e31e24";
    case "food":
      return "#d97706";
    case "shelter":
      return "#07182e";
    default:
      return "#5a6b82";
  }
}

function categoryIcon(category: string): string {
  switch (category) {
    case "education":
      return "bi-mortarboard-fill";
    case "community":
      return "bi-people-fill";
    case "health":
      return "bi-heart-pulse-fill";
    case "food":
      return "bi-basket-fill";
    case "shelter":
      return "bi-house-heart-fill";
    default:
      return "bi-hands";
  }
}

function statusModifier(status: string): string {
  const s = status.toLowerCase();
  if (s === "ongoing") return "is-ongoing";
  if (s === "completed") return "is-completed";
  return "is-planned";
}

/* ------------------------------------------------------------------ */
/* CSR Modal — gallery + description + meta                           */
/* ------------------------------------------------------------------ */

function CsrModal({
  activity,
  onClose,
}: {
  activity: CsrActivity;
  onClose: () => void;
}) {
  const [imageIndex, setImageIndex] = useState(0);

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

  /* Hooks must run unconditionally — derive values from props before any
     early return so the hook order is identical on every render. */
  const images = activity.images;
  const hasPrev = images.length > 1;

  const goPrev = useCallback(() => {
    if (!hasPrev) return;
    setImageIndex((i) => (i - 1 + images.length) % images.length);
  }, [hasPrev, images.length]);

  const goNext = useCallback(() => {
    if (!hasPrev) return;
    setImageIndex((i) => (i + 1) % images.length);
  }, [hasPrev, images.length]);

  if (typeof document === "undefined") return null;

  const safeIndex = images.length ? imageIndex % images.length : 0;
  const current = images[safeIndex];

  const dateLabel = formatDate(activity.activityDate);
  const showDate = activity.showDate && Boolean(dateLabel);
  const showLocation = activity.showLocation && Boolean(activity.location);
  const showBeneficiaries =
    activity.showBeneficiaries && Boolean(activity.beneficiaries);

  const content = (
    <>
      <div
        className="csr-modal-backdrop"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="csr-modal-title"
      >
        <div
          className="csr-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="csr-modal-close"
            onClick={onClose}
            aria-label="Close activity"
            autoFocus
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>

          {/* Image gallery */}
          <div className="csr-modal-gallery">
            {current ? (
              <img
                key={current.id}
                src={current.url}
                alt={current.caption || activity.title}
                className="csr-modal-gallery-img"
              />
            ) : (
              <div className="csr-modal-gallery-fallback">
                <i
                  className={categoryIcon(activity.category)}
                  aria-hidden="true"
                />
              </div>
            )}

            <div
              className="csr-modal-gallery-shade"
              aria-hidden="true"
            />

            <div className="csr-modal-badges">
              <span
                className="csr-modal-cat"
                style={{
                  background: categoryAccent(activity.category),
                }}
              >
                <i
                  className={categoryIcon(activity.category)}
                  aria-hidden="true"
                />
                {activity.categoryLabel}
              </span>
              <span
                className={`csr-modal-status ${statusModifier(
                  activity.status
                )}`}
              >
                {activity.statusLabel}
              </span>
            </div>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="csr-modal-nav csr-modal-nav-prev"
                  onClick={goPrev}
                  aria-label="Previous image"
                >
                  <i className="bi bi-chevron-left" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="csr-modal-nav csr-modal-nav-next"
                  onClick={goNext}
                  aria-label="Next image"
                >
                  <i className="bi bi-chevron-right" aria-hidden="true" />
                </button>
                <span className="csr-modal-counter">
                  {safeIndex + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {/* Caption */}
          {current?.caption && (
            <p className="csr-modal-caption">{current.caption}</p>
          )}

          {/* Body */}
          <div className="csr-modal-body">
            <h2 id="csr-modal-title" className="csr-modal-title">
              {activity.title}
            </h2>

            <div className="csr-modal-meta">
              {showDate && (
                <span className="csr-modal-meta-item">
                  <i className="bi bi-calendar3" aria-hidden="true" />
                  {dateLabel}
                </span>
              )}
              {showLocation && (
                <span className="csr-modal-meta-item">
                  <i className="bi bi-geo-alt" aria-hidden="true" />
                  {activity.location}
                </span>
              )}
              {showBeneficiaries && (
                <span className="csr-modal-meta-item">
                  <i className="bi bi-people" aria-hidden="true" />
                  {activity.beneficiaries}
                </span>
              )}
            </div>

            {activity.description && (
              <div className="csr-modal-desc">
                {activity.description}
              </div>
            )}

            {/* Thumbnails */}
            {images.length > 1 && (
              <div
                className="csr-modal-thumbs"
                role="tablist"
                aria-label="Activity images"
              >
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    role="tab"
                    aria-selected={i === safeIndex}
                    className={`csr-modal-thumb ${
                      i === safeIndex ? "is-active" : ""
                    }`}
                    onClick={() => setImageIndex(i)}
                    aria-label={`Show image ${i + 1}`}
                  >
                    <img src={img.url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}

            <div className="csr-modal-footer">
              <Link href="/contact" className="csr-modal-btn">
                <span className="csr-modal-btn-label">
                  Support this cause
                </span>
                <span className="csr-modal-btn-icon">
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </span>
              </Link>
              <button
                type="button"
                className="csr-modal-btn-ghost"
                onClick={onClose}
              >
                <span className="csr-modal-btn-icon csr-modal-btn-icon-left">
                  <i className="bi bi-arrow-left" aria-hidden="true" />
                </span>
                <span className="csr-modal-btn-label">
                  Back to CSR
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .csr-modal-backdrop {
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
          animation: csrModalFade 0.22s ease;
        }
        @keyframes csrModalFade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes csrModalPop {
          from { opacity: 0; transform: translateY(14px) scale(0.985); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .csr-modal {
          position: relative;
          display: flex;
          flex-direction: column;
          width: 100%;
          max-width: 780px;
          max-height: 92vh;
          overflow-y: auto;
          background: #ffffff;
          border-radius: 20px;
          box-shadow: 0 30px 70px -20px rgba(7, 24, 46, 0.65);
          animation: csrModalPop 0.26s ease;
          scrollbar-width: thin;
        }
        .csr-modal::-webkit-scrollbar { width: 8px; }
        .csr-modal::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }

        .csr-modal-close {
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
        .csr-modal-close:hover {
          background: var(--brand-red);
          color: #ffffff;
          transform: rotate(90deg) scale(1.08);
          box-shadow: 0 12px 24px -8px rgba(227, 30, 36, 0.65);
        }
        .csr-modal-close:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        /* ---------- Gallery ---------- */
        .csr-modal-gallery {
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 9;
          max-height: 420px;
          background: #eaf2fb;
          overflow: hidden;
          flex-shrink: 0;
        }
        .csr-modal-gallery-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .csr-modal-gallery-fallback {
          display: grid;
          place-items: center;
          width: 100%;
          height: 100%;
          background:
            radial-gradient(340px 220px at 85% 0%, rgba(30, 122, 209, 0.30), transparent 65%),
            radial-gradient(300px 200px at 0% 100%, rgba(122, 193, 67, 0.20), transparent 60%),
            linear-gradient(135deg, #e8f3ff, #f2faeb);
          color: var(--brand-blue);
          font-size: 3rem;
        }
        .csr-modal-gallery-shade {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to bottom,
            rgba(6, 16, 30, 0) 50%,
            rgba(6, 16, 30, 0.55) 100%
          );
          pointer-events: none;
        }
        .csr-modal-badges {
          position: absolute;
          left: 1.1rem;
          bottom: 1rem;
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          z-index: 2;
        }
        .csr-modal-cat {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.32rem 0.7rem;
          border-radius: 999px;
          color: #ffffff;
          font-size: 0.62rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          box-shadow: 0 6px 14px -6px rgba(0, 0, 0, 0.35);
        }
        .csr-modal-cat i {
          font-size: 0.72rem;
        }
        .csr-modal-status {
          display: inline-flex;
          align-items: center;
          padding: 0.32rem 0.7rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          color: var(--brand-navy);
          font-size: 0.58rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          -webkit-backdrop-filter: blur(6px);
          backdrop-filter: blur(6px);
        }
        .csr-modal-status.is-ongoing {
          background: var(--brand-green);
          color: #ffffff;
        }
        .csr-modal-status.is-completed {
          background: var(--brand-navy);
          color: #ffffff;
        }

        .csr-modal-nav {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.24);
          background: rgba(255, 255, 255, 0.14);
          color: #ffffff;
          font-size: 1.15rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s ease, transform 0.15s ease,
            border-color 0.15s ease, color 0.15s ease;
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          z-index: 3;
        }
        .csr-modal-nav:hover {
          background: #ffffff;
          color: var(--brand-navy);
          border-color: transparent;
          transform: translateY(-50%) scale(1.08);
        }
        .csr-modal-nav-prev { left: 0.85rem; }
        .csr-modal-nav-next { right: 0.85rem; }

        .csr-modal-counter {
          position: absolute;
          bottom: 1rem;
          right: 1rem;
          padding: 0.32rem 0.7rem;
          border-radius: 999px;
          background: rgba(6, 16, 30, 0.82);
          color: #ffffff;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          -webkit-backdrop-filter: blur(4px);
          backdrop-filter: blur(4px);
          z-index: 2;
        }

        /* ---------- Caption ---------- */
        .csr-modal-caption {
          margin: 0;
          padding: 0.95rem 1.5rem 0;
          font-size: 0.86rem;
          line-height: 1.55;
          color: #334155;
          font-style: italic;
        }

        /* ---------- Body ---------- */
        .csr-modal-body {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          padding: clamp(1.25rem, 3vw, 1.85rem) clamp(1.25rem, 3vw, 2.25rem) clamp(1.35rem, 3vw, 2.25rem);
        }

        .csr-modal-title {
          margin: 0;
          font-family: "Sora", "Inter", sans-serif;
          font-size: clamp(1.25rem, 2.6vw, 1.8rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.2;
          color: var(--brand-navy);
        }

        .csr-modal-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem 1.4rem;
          font-size: 0.84rem;
          color: var(--muted);
        }
        .csr-modal-meta-item {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
        }
        .csr-modal-meta-item i {
          color: var(--brand-blue);
          font-size: 0.9rem;
        }

        .csr-modal-desc {
          font-size: 0.95rem;
          line-height: 1.8;
          color: var(--text-soft);
          white-space: pre-line;
        }

        /* ---------- Thumbs ---------- */
        .csr-modal-thumbs {
          display: flex;
          gap: 0.5rem;
          overflow-x: auto;
          padding-bottom: 2px;
          scrollbar-width: thin;
        }
        .csr-modal-thumbs::-webkit-scrollbar { height: 6px; }
        .csr-modal-thumbs::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }
        .csr-modal-thumb {
          flex: 0 0 auto;
          width: 68px;
          height: 68px;
          padding: 0;
          border-radius: 10px;
          overflow: hidden;
          border: 2px solid transparent;
          background: #e2e8f0;
          cursor: pointer;
          transition: border-color 0.15s ease, transform 0.15s ease;
        }
        .csr-modal-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .csr-modal-thumb:hover { transform: translateY(-2px); }
        .csr-modal-thumb.is-active {
          border-color: var(--brand-blue);
          box-shadow: 0 0 0 3px rgba(30, 122, 209, 0.18);
        }

        /* ---------- Footer buttons — modern pill system ---------- */
        .csr-modal-footer {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
          align-items: center;
          padding-top: 1.15rem;
          border-top: 1px solid #eef2f7;
        }

        .csr-modal-btn,
        .csr-modal-btn-ghost {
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

        /* Primary — "Support this cause" */
        .csr-modal-btn {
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
        .csr-modal-btn::before {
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
        .csr-modal-btn::after {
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
        .csr-modal-btn:hover {
          background-position: 100% 50%;
          transform: translateY(-3px);
          box-shadow:
            0 26px 48px -14px rgba(227, 30, 36, 1),
            inset 0 1px 0 rgba(255, 255, 255, 0.32);
        }
        .csr-modal-btn:hover::before { transform: translateX(120%); }
        .csr-modal-btn:hover::after { opacity: 1; }
        .csr-modal-btn:active { transform: translateY(-1px); }
        .csr-modal-btn:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        /* Ghost — "Back to CSR" */
        .csr-modal-btn-ghost {
          padding: 0 1.65rem 0 0.55rem;
          color: var(--brand-navy);
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          box-shadow: 0 12px 26px -18px rgba(7, 24, 46, 0.45);
        }
        .csr-modal-btn-ghost::before {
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
        .csr-modal-btn-ghost:hover {
          background: var(--brand-navy);
          border-color: var(--brand-navy);
          color: #ffffff;
          transform: translateY(-3px);
          box-shadow: 0 22px 42px -16px rgba(7, 24, 46, 0.7);
        }
        .csr-modal-btn-ghost:hover::before { transform: translateX(120%); }
        .csr-modal-btn-ghost:active { transform: translateY(-1px); }
        .csr-modal-btn-ghost:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        /* Shared icon chip */
        .csr-modal-btn-icon {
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
        .csr-modal-btn .csr-modal-btn-icon {
          background: rgba(255, 255, 255, 0.22);
          color: #ffffff;
        }
        .csr-modal-btn:hover .csr-modal-btn-icon {
          background: #ffffff;
          color: var(--brand-red);
          transform: translateX(4px) rotate(-8deg);
        }
        .csr-modal-btn-ghost .csr-modal-btn-icon {
          background: #f1f5f9;
          color: var(--brand-navy);
          box-shadow: none;
        }
        .csr-modal-btn-ghost:hover .csr-modal-btn-icon {
          background: rgba(255, 255, 255, 0.18);
          color: #ffffff;
          transform: translateX(-4px);
        }

        .csr-modal-btn-label {
          display: inline-block;
          line-height: 1.2;
        }

        @media (max-width: 576px) {
          .csr-modal {
            max-height: 95vh;
            border-radius: 16px;
          }
          .csr-modal-gallery {
            aspect-ratio: 16 / 10;
            max-height: 240px;
          }
          .csr-modal-close {
            top: 0.6rem;
            right: 0.6rem;
            width: 38px;
            height: 38px;
          }
          .csr-modal-nav {
            width: 38px;
            height: 38px;
            font-size: 1rem;
          }
          .csr-modal-nav-prev { left: 0.5rem; }
          .csr-modal-nav-next { right: 0.5rem; }
          .csr-modal-badges {
            left: 0.75rem;
            bottom: 0.75rem;
          }
          .csr-modal-body {
            padding: 1rem 1rem 1.35rem;
          }
          .csr-modal-footer {
            flex-direction: column;
            align-items: stretch;
          }
          .csr-modal-btn,
          .csr-modal-btn-ghost {
            width: 100%;
            justify-content: center;
          }
          .csr-modal-thumb {
            width: 58px;
            height: 58px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .csr-modal-backdrop,
          .csr-modal { animation: none; }
          .csr-modal-close,
          .csr-modal-btn,
          .csr-modal-btn-ghost,
          .csr-modal-btn-icon,
          .csr-modal-nav,
          .csr-modal-btn::before,
          .csr-modal-btn::after,
          .csr-modal-btn-ghost::before { transition: none; }
        }
      `}</style>
    </>
  );

  return createPortal(content, document.body);
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function CsrPage() {
  const [activities, setActivities] = useState<CsrActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");

  const [selected, setSelected] = useState<CsrActivity | null>(null);

  /* ---------- fetch CSR activities ---------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw: unknown = await apiFetch("/api/public/charity/");
        if (cancelled) return;

        let list: BackendCharity[] = [];
        if (Array.isArray(raw)) {
          list = raw as BackendCharity[];
        } else if (raw && typeof raw === "object") {
          const results = (raw as { results?: unknown }).results;
          if (Array.isArray(results)) {
            list = results as BackendCharity[];
          }
        }

        /* No fallback — an empty list shows the empty state. */
        setActivities(list.map(parseActivity));
      } catch (err) {
        if (!cancelled) {
          setActivities([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load CSR activities."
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
    return [...activities].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      const da = a.activityDate
        ? new Date(a.activityDate).getTime()
        : new Date(a.createdAt).getTime();
      const db = b.activityDate
        ? new Date(b.activityDate).getTime()
        : new Date(b.createdAt).getTime();
      return db - da;
    });
  }, [activities]);

  const categories = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; count: number; icon: string }
    >();
    ordered.forEach((a) => {
      const key = a.category || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: a.categoryLabel || "Other",
          count: 1,
          icon: categoryIcon(key),
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [ordered]);

  const effectiveCategory =
    activeCategory === "all" ||
    categories.some((c) => c.key === activeCategory)
      ? activeCategory
      : "all";

  const visible = useMemo(() => {
    const byCat =
      effectiveCategory === "all"
        ? ordered
        : ordered.filter(
            (a) => (a.category || "other") === effectiveCategory
          );

    const q = query.trim().toLowerCase();
    if (!q) return byCat;

    return byCat.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.beneficiaries.toLowerCase().includes(q)
    );
  }, [ordered, effectiveCategory, query]);

  const totalCount = activities.length;
  const featuredCount = useMemo(
    () => activities.filter((a) => a.featured).length,
    [activities]
  );
  const ongoingCount = useMemo(
    () =>
      activities.filter((a) => a.status.toLowerCase() === "ongoing")
        .length,
    [activities]
  );

  /* Hero image pool */
  const heroImages = useMemo<string[]>(() => {
    const featuredImages = ordered
      .filter((a) => a.featured && a.images.length > 0)
      .map((a) => a.images[0].url);
    if (featuredImages.length > 0) return featuredImages.slice(0, 4);

    const anyImages = ordered
      .filter((a) => a.images.length > 0)
      .map((a) => a.images[0].url);
    if (anyImages.length > 0) return anyImages.slice(0, 4);

    return HERO_FALLBACKS;
  }, [ordered]);

  return (
    <>
      <PageHero
        badge="Corporate Social Responsibility"
        title="Giving back to the communities we work with."
        subtitle="Our Corporate Social Responsibility (CSR) programme supports education, health, community development and livelihoods across Malawi — going beyond research to create lasting impact."
        images={heroImages}
        size="compact"
      >
        <Link href="/contact" className="csr-btn-invert">
          <span className="csr-btn-label">Partner with us</span>
          <span className="csr-btn-icon">
            <i className="bi bi-arrow-up-right" aria-hidden="true" />
          </span>
        </Link>
        <a href="#csr-list" className="csr-btn-invert-outline">
          <span className="csr-btn-label">Browse CSR activities</span>
          <span className="csr-btn-icon">
            <i className="bi bi-arrow-down" aria-hidden="true" />
          </span>
        </a>
      </PageHero>

      <section id="csr-list" className="csr-section">
        <div className="csr-container">
          {/* Stats */}
          {!loading && totalCount > 0 && (
            <div className="csr-stats">
              <div className="csr-stat">
                <span className="csr-stat-num">{totalCount}</span>
                <span className="csr-stat-label">
                  {totalCount === 1 ? "Activity" : "Activities"}
                </span>
              </div>
              <div className="csr-stat">
                <span className="csr-stat-num">{ongoingCount}</span>
                <span className="csr-stat-label">Ongoing</span>
              </div>
              <div className="csr-stat">
                <span className="csr-stat-num">{featuredCount}</span>
                <span className="csr-stat-label">Featured</span>
              </div>
            </div>
          )}

          {/* Head */}
          <div className="csr-head">
            <span className="csr-kicker">Corporate Social Responsibility</span>
            <h2 className="csr-title">
              Community impact, beyond research
            </h2>
            <p className="csr-lead">
              Education support, health outreach, food drives and community
              initiatives — the CSR programme reflects our commitment to
              making a difference in the communities we serve.
            </p>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="csr-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="csr-card csr-skel">
                  <div className="csr-card-cover" />
                  <div className="csr-card-body">
                    <div className="csr-skel-bar" />
                    <div className="csr-skel-bar short" />
                    <div className="csr-skel-bar" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            /* Empty state — no fallback data */
            <div className="csr-empty">
              <span className="csr-empty-icon" aria-hidden="true">
                <i className="bi bi-hands" />
              </span>
              <h3 className="csr-empty-title">
                No CSR activities yet
              </h3>
              <p className="csr-empty-text">
                {error
                  ? `We couldn't reach the server (${error}). Please try again shortly.`
                  : "Our Corporate Social Responsibility programme is just getting started. New activities — education support, health outreach, community drives — will appear here as they're launched."}
              </p>
              <div className="csr-empty-actions">
                <Link href="/contact" className="csr-btn-primary">
                  <span className="csr-btn-label">
                    Partner with us
                  </span>
                  <span className="csr-btn-icon">
                    <i
                      className="bi bi-arrow-right"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
                <Link
                  href="/research-projects"
                  className="csr-empty-link"
                >
                  <span>Browse our projects</span>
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
              <div className="csr-toolbar">
                <div className="csr-filters">
                  <button
                    type="button"
                    className={`csr-filter ${
                      effectiveCategory === "all" ? "is-active" : ""
                    }`}
                    onClick={() => setActiveCategory("all")}
                  >
                    <i className="bi bi-grid" aria-hidden="true" />
                    All
                    <span className="csr-filter-count">
                      {totalCount}
                    </span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      className={`csr-filter ${
                        effectiveCategory === cat.key ? "is-active" : ""
                      }`}
                      onClick={() => setActiveCategory(cat.key)}
                    >
                      <i
                        className={`bi ${cat.icon}`}
                        aria-hidden="true"
                      />
                      {cat.label}
                      <span className="csr-filter-count">
                        {cat.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="csr-search">
                  <i className="bi bi-search" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search CSR activities, locations..."
                    aria-label="Search CSR activities"
                  />
                </div>
              </div>

              {error && (
                <p className="csr-note">
                  Showing what we could load — backend note: {error}
                </p>
              )}

              {/* Grid */}
              {visible.length === 0 ? (
                <div className="csr-empty csr-empty--filter">
                  <span className="csr-empty-icon" aria-hidden="true">
                    <i className="bi bi-search" />
                  </span>
                  <h3 className="csr-empty-title">
                    No matching activities
                  </h3>
                  <p className="csr-empty-text">
                    Try a different keyword or pick another category.
                  </p>
                </div>
              ) : (
                <div className="csr-grid">
                  {visible.map((a) => {
                    const cover = a.images[0]?.url || null;
                    const dateLabel = formatDate(a.activityDate);
                    const showDate = a.showDate && Boolean(dateLabel);
                    const showLocation =
                      a.showLocation && Boolean(a.location);
                    const showBeneficiaries =
                      a.showBeneficiaries && Boolean(a.beneficiaries);
                    const moreImages = a.images.length - 1;

                    return (
                      <button
                        key={a.id}
                        type="button"
                        className="csr-card"
                        onClick={() => setSelected(a)}
                        aria-label={`View activity: ${a.title}`}
                      >
                        <div className="csr-card-cover">
                          {cover ? (
                            <img
                              src={cover}
                              alt={a.title}
                              loading="lazy"
                            />
                          ) : (
                            <div className="csr-cover-fallback">
                              <i
                                className={categoryIcon(a.category)}
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          <span
                            className="csr-cat-pill"
                            style={{
                              background: categoryAccent(a.category),
                            }}
                          >
                            <i
                              className={categoryIcon(a.category)}
                              aria-hidden="true"
                            />
                            {a.categoryLabel}
                          </span>

                          <span
                            className={`csr-status-pill ${statusModifier(
                              a.status
                            )}`}
                          >
                            {a.statusLabel}
                          </span>

                          {a.featured && (
                            <span className="csr-featured-pill">
                              Featured
                            </span>
                          )}

                          {moreImages > 0 && (
                            <span className="csr-image-count">
                              <i
                                className="bi bi-images"
                                aria-hidden="true"
                              />
                              {a.images.length}
                            </span>
                          )}

                          <div className="csr-cover-overlay">
                            <span className="csr-cover-btn">
                              <span className="csr-cover-btn-icon">
                                <i
                                  className="bi bi-eye-fill"
                                  aria-hidden="true"
                                />
                              </span>
                              <span>View activity</span>
                            </span>
                          </div>
                        </div>

                        <div className="csr-card-body">
                          <h3 className="csr-card-title">{a.title}</h3>

                          {a.description && (
                            <p className="csr-card-desc">
                              {a.description}
                            </p>
                          )}

                          <div className="csr-card-meta">
                            {showDate && (
                              <span className="csr-card-meta-item">
                                <i
                                  className="bi bi-calendar3"
                                  aria-hidden="true"
                                />
                                {dateLabel}
                              </span>
                            )}
                            {showLocation && (
                              <span className="csr-card-meta-item">
                                <i
                                  className="bi bi-geo-alt"
                                  aria-hidden="true"
                                />
                                {a.location}
                              </span>
                            )}
                            {showBeneficiaries && (
                              <span className="csr-card-meta-item">
                                <i
                                  className="bi bi-people"
                                  aria-hidden="true"
                                />
                                {a.beneficiaries}
                              </span>
                            )}
                          </div>

                          <span className="csr-card-more">
                            <span className="csr-card-more-label">
                              Learn more
                            </span>
                            <span className="csr-card-more-icon">
                              <i
                                className="bi bi-arrow-right"
                                aria-hidden="true"
                              />
                            </span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* CTA strip — hidden when empty so the empty state stands alone */}
          {!loading && activities.length > 0 && (
            <div className="csr-cta">
              <div className="csr-cta-text">
                <span className="csr-cta-icon" aria-hidden="true">
                  <i className="bi bi-hand-thumbs-up-fill" />
                </span>
                <div className="csr-cta-copy">
                  <strong>Want to make a difference?</strong>
                  <span className="csr-cta-sub">
                    Partner with our CSR programme — sponsor a
                    scholarship, support a community drive, or start a
                    new initiative with us.
                  </span>
                </div>
              </div>
              <Link href="/contact" className="csr-btn-primary">
                <span className="csr-btn-label">Get in touch</span>
                <span className="csr-btn-icon">
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {selected && (
        <CsrModal
          key={selected.id}
          activity={selected}
          onClose={() => setSelected(null)}
        />
      )}

      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Static CSS — container mirrors the site header exactly             */
/* ------------------------------------------------------------------ */

const PAGE_CSS = `
.csr-section {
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
.csr-section *,
.csr-section *::before,
.csr-section *::after { box-sizing: border-box; }
.csr-section img { max-width: 100%; display: block; }
.csr-section a { text-decoration: none; }

/* ---------- CONTAINER — matches the site header exactly ---------- */
.csr-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .csr-container { max-width: 540px; } }
@media (min-width: 768px)  { .csr-container { max-width: 720px; } }
@media (min-width: 992px)  { .csr-container { max-width: 960px; } }
@media (min-width: 1200px) { .csr-container { max-width: 1140px; } }
@media (min-width: 1400px) { .csr-container { max-width: 1320px; } }

/* ---------- BUTTON SYSTEM — self-contained variables ----------
   These buttons are used both inside .csr-section AND inside PageHero
   (which is a sibling, not a child). All CSS variables are declared on
   the button selectors themselves so they resolve correctly in any
   scope — no reliance on the parent .csr-section.
------------------------------------------------------------------ */
.csr-btn-invert,
.csr-btn-invert-outline,
.csr-btn-primary {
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
.csr-btn-invert::after,
.csr-btn-invert-outline::after,
.csr-btn-primary::after {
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
.csr-btn-invert:hover::after,
.csr-btn-invert-outline:hover::after,
.csr-btn-primary:hover::after {
  transform: translateX(120%);
}

.csr-btn-label {
  display: inline-block;
  line-height: 1.2;
}

.csr-btn-icon {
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

.csr-btn-invert {
  background: #ffffff;
  color: var(--brand-navy);
  box-shadow: 0 14px 30px -14px rgba(0, 0, 0, 0.55);
}
.csr-btn-invert .csr-btn-icon {
  background: var(--brand-navy);
  color: #ffffff;
}
.csr-btn-invert:hover {
  background: #ffffff;
  color: var(--brand-navy);
  transform: translateY(-2px);
  box-shadow: 0 20px 40px -14px rgba(0, 0, 0, 0.65);
}
.csr-btn-invert:hover .csr-btn-icon {
  background: var(--brand-red);
  transform: translate(2px, -2px) rotate(0deg);
}
.csr-btn-invert:active { transform: translateY(0); }
.csr-btn-invert:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
}

.csr-btn-invert-outline {
  background: rgba(255, 255, 255, 0.10);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.42);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.csr-btn-invert-outline .csr-btn-icon {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.csr-btn-invert-outline:hover {
  background: var(--brand-sky);
  border-color: var(--brand-sky);
  color: var(--brand-navy);
  transform: translateY(-2px);
  box-shadow: 0 16px 32px -14px rgba(111, 195, 240, 0.55);
}
.csr-btn-invert-outline:hover .csr-btn-icon {
  background: var(--brand-navy);
  color: #ffffff;
  transform: translateY(2px);
}
.csr-btn-invert-outline:active { transform: translateY(0); }
.csr-btn-invert-outline:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
}

.csr-btn-primary {
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  color: #ffffff;
  box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.85);
}
.csr-btn-primary .csr-btn-icon {
  background: rgba(255, 255, 255, 0.24);
  color: #ffffff;
}
.csr-btn-primary:hover {
  color: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 22px 42px -16px rgba(227, 30, 36, 0.95);
}
.csr-btn-primary:hover .csr-btn-icon {
  background: rgba(255, 255, 255, 0.38);
  transform: translateX(3px);
}
.csr-btn-primary:active { transform: translateY(0); }
.csr-btn-primary:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

/* ---------- STATS ---------- */
.csr-stats {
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
.csr-stat {
  text-align: center;
  padding: 0.5rem 0;
}
.csr-stat-num {
  display: block;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
}
.csr-stat-label {
  display: block;
  margin-top: 0.35rem;
  font-size: 0.78rem;
  font-weight: 500;
  opacity: 0.9;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

/* ---------- HEAD ---------- */
.csr-head { margin-bottom: 2rem; }
.csr-kicker {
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
.csr-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 3vw, 2.4rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--brand-navy);
  margin: 0 0 0.75rem;
  line-height: 1.15;
}
.csr-lead {
  font-size: 1rem;
  line-height: 1.75;
  color: var(--muted);
  margin: 0;
  max-width: 60ch;
}

/* ---------- TOOLBAR ---------- */
.csr-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.75rem;
}
.csr-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.csr-filter {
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
.csr-filter::before {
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
.csr-filter i {
  font-size: 0.9rem;
  color: currentColor;
}
.csr-filter:hover {
  border-color: var(--brand-blue);
  color: var(--brand-navy);
  transform: translateY(-1px);
  box-shadow: 0 10px 22px -12px rgba(30, 122, 209, 0.45);
}
.csr-filter:hover::before { transform: translateX(120%); }
.csr-filter:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 2px;
}
.csr-filter.is-active {
  background: linear-gradient(135deg, var(--brand-navy), var(--brand-blue));
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 10px 24px -12px rgba(7, 24, 46, 0.55);
}
.csr-filter.is-active:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px -12px rgba(7, 24, 46, 0.65);
}
.csr-filter-count {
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
.csr-filter.is-active .csr-filter-count {
  background: rgba(255, 255, 255, 0.22);
}
.csr-filter:hover .csr-filter-count {
  background: rgba(30, 122, 209, 0.14);
  color: var(--brand-blue);
}
.csr-filter.is-active:hover .csr-filter-count {
  background: rgba(255, 255, 255, 0.32);
  color: #ffffff;
}

.csr-search {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.95rem;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  min-width: 240px;
  flex: 0 1 320px;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.csr-search:focus-within {
  border-color: var(--brand-blue);
  box-shadow: 0 0 0 3px rgba(30, 122, 209, 0.14);
}
.csr-search i {
  color: var(--muted);
  font-size: 0.9rem;
  transition: color 0.18s ease;
}
.csr-search:focus-within i { color: var(--brand-blue); }
.csr-search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 0.85rem;
  color: var(--text);
  width: 100%;
  font-family: inherit;
}

.csr-note {
  font-size: 0.8rem;
  color: #92400e;
  background: #fef3c7;
  border: 1px solid #fde68a;
  padding: 0.65rem 0.9rem;
  border-radius: 10px;
  margin: 0 0 1rem;
}

/* ---------- GRID ---------- */
.csr-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gap);
  align-items: stretch;
}

/* ---------- CARD ---------- */
.csr-card {
  position: relative;
  display: flex;
  flex-direction: column;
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
  padding: 0;
  transition: transform 0.3s cubic-bezier(0.22, 0.61, 0.36, 1),
    box-shadow 0.3s ease, border-color 0.3s ease;
  isolation: isolate;
}
.csr-card::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: var(--radius);
  background: linear-gradient(
    135deg,
    rgba(30, 122, 209, 0) 0%,
    rgba(30, 122, 209, 0.06) 50%,
    rgba(122, 193, 67, 0) 100%
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
  z-index: 1;
}
.csr-card:hover {
  transform: translateY(-6px);
  border-color: rgba(30, 122, 209, 0.5);
  box-shadow: 0 28px 52px -22px rgba(7, 24, 46, 0.45);
}
.csr-card:hover::after { opacity: 1; }
.csr-card:focus-visible {
  outline: 3px solid var(--brand-sky);
  outline-offset: 4px;
}
.csr-card:active { transform: translateY(-2px); }

.csr-card-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #eaf2fb;
}
.csr-card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.65s cubic-bezier(0.22, 0.61, 0.36, 1),
    filter 0.35s ease;
}
.csr-card:hover .csr-card-cover img {
  transform: scale(1.08);
  filter: brightness(0.95) saturate(1.08);
}
.csr-cover-fallback {
  display: grid;
  place-items: center;
  height: 100%;
  background:
    radial-gradient(320px 180px at 85% 0%, rgba(30, 122, 209, 0.25), transparent 65%),
    radial-gradient(280px 180px at 0% 100%, rgba(122, 193, 67, 0.18), transparent 60%),
    linear-gradient(135deg, #e8f3ff, #f2faeb);
  color: var(--brand-blue);
  font-size: 2.4rem;
  transition: transform 0.5s ease;
}
.csr-card:hover .csr-cover-fallback { transform: scale(1.08); }

.csr-cat-pill {
  position: absolute;
  top: 12px;
  left: 12px;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  color: #ffffff;
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 8px 16px -8px rgba(0, 0, 0, 0.4);
  max-width: 60%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  z-index: 2;
}
.csr-cat-pill i {
  font-size: 0.7rem;
}

.csr-status-pill {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  color: var(--brand-navy);
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  z-index: 2;
}
.csr-status-pill.is-ongoing {
  background: var(--brand-green);
  color: #ffffff;
}
.csr-status-pill.is-completed {
  background: var(--brand-navy);
  color: #ffffff;
}

.csr-featured-pill {
  position: absolute;
  top: 44px;
  right: 12px;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  color: #ffffff;
  font-size: 0.56rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 10px 20px -10px rgba(227, 30, 36, 0.85);
  z-index: 2;
}

.csr-image-count {
  position: absolute;
  bottom: 12px;
  right: 12px;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: rgba(7, 24, 46, 0.85);
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  z-index: 2;
}
.csr-image-count i {
  font-size: 0.72rem;
  color: var(--brand-sky);
}

.csr-cover-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(
    to bottom,
    rgba(7, 24, 46, 0.15) 0%,
    rgba(7, 24, 46, 0.55) 100%
  );
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 1;
}
.csr-card:hover .csr-cover-overlay,
.csr-card:focus-visible .csr-cover-overlay { opacity: 1; }

.csr-cover-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.42rem 1.15rem 0.42rem 0.42rem;
  border-radius: 999px;
  background: #ffffff;
  color: var(--brand-navy);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  box-shadow: 0 14px 28px -12px rgba(0, 0, 0, 0.55);
  transform: translateY(8px) scale(0.96);
  transition: transform 0.3s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.csr-card:hover .csr-cover-btn,
.csr-card:focus-visible .csr-cover-btn {
  transform: translateY(0) scale(1);
}
.csr-cover-btn-icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--brand-navy);
  color: #ffffff;
  font-size: 0.85rem;
  transition: background 0.25s ease, transform 0.3s ease;
}
.csr-card:hover .csr-cover-btn-icon {
  background: var(--brand-red);
  transform: scale(1.1);
}

.csr-card-body {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 1.15rem 1.25rem 1.25rem;
  flex: 1;
  position: relative;
  z-index: 2;
}

.csr-card-title {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: 1.02rem;
  font-weight: 800;
  line-height: 1.35;
  color: var(--brand-navy);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.2s ease;
}
.csr-card:hover .csr-card-title { color: var(--brand-blue); }

.csr-card-desc {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.65;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.csr-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 0.85rem;
  font-size: 0.72rem;
  color: var(--muted);
  margin-top: auto;
  padding-top: 0.4rem;
}
.csr-card-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.csr-card-meta-item i {
  color: var(--brand-blue);
  font-size: 0.78rem;
}

.csr-card-more {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.25rem;
  padding-top: 0.85rem;
  border-top: 1px solid #eef2f7;
  color: var(--brand-blue);
  font-size: 0.76rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  transition: color 0.22s ease;
}
.csr-card-more-label {
  display: inline-block;
  line-height: 1.2;
  transition: letter-spacing 0.22s ease;
}
.csr-card-more-icon {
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
.csr-card:hover .csr-card-more { color: var(--brand-red); }
.csr-card:hover .csr-card-more-label { letter-spacing: 0.04em; }
.csr-card:hover .csr-card-more-icon {
  background: var(--brand-red);
  color: #ffffff;
  transform: translateX(4px);
}

/* ---------- Skeleton ---------- */
.csr-skel {
  pointer-events: none;
  opacity: 0.55;
}
.csr-skel .csr-card-cover { background: #e2e8f0; }
.csr-skel-bar {
  width: 85%;
  height: 0.9rem;
  background: #e2e8f0;
  border-radius: 4px;
}
.csr-skel-bar.short { width: 55%; }

/* ---------- Empty state ---------- */
.csr-empty {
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
.csr-empty--filter {
  padding: 2.25rem 1.25rem;
  margin-bottom: 0;
}
.csr-empty-icon {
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
.csr-empty-title {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.15rem, 2vw, 1.45rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--brand-navy);
  line-height: 1.3;
}
.csr-empty-text {
  margin: 0;
  max-width: 56ch;
  font-size: 0.9rem;
  line-height: 1.72;
  color: var(--muted);
}
.csr-empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  margin-top: 0.65rem;
}
.csr-empty-link {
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
.csr-empty-link::after {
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
.csr-empty-link i {
  font-size: 0.85rem;
  transition: transform 0.24s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.csr-empty-link:hover { color: var(--brand-red); }
.csr-empty-link:hover::after { transform: scaleX(1); }
.csr-empty-link:hover i { transform: translate(3px, -3px); }
.csr-empty-link:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
  border-radius: 3px;
}

/* ---------- CTA strip ---------- */
.csr-cta {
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
.csr-cta::before {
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
.csr-cta-text {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
  position: relative;
}
.csr-cta-icon {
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
.csr-cta-copy strong {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.25;
  color: #ffffff;
}
.csr-cta-sub {
  display: block;
  margin-top: 2px;
  font-size: 0.85rem;
  opacity: 0.92;
  line-height: 1.45;
}
.csr-cta .csr-btn-primary {
  position: relative;
  z-index: 1;
}

/* ---------- Responsive ---------- */
@media (max-width: 992px) {
  .csr-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 576px) {
  .csr-stats {
    grid-template-columns: 1fr;
    gap: 0.25rem;
  }
  .csr-stat {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.5rem;
  }
  .csr-grid { grid-template-columns: 1fr; }
  .csr-cta {
    flex-direction: column;
    align-items: stretch;
  }
  .csr-cta .csr-btn-primary {
    width: 100%;
    justify-content: center;
  }
  .csr-empty-icon {
    width: 72px;
    height: 72px;
    font-size: 2rem;
  }
  .csr-empty-actions .csr-btn-primary {
    width: 100%;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .csr-section *,
  .csr-section *::before,
  .csr-section *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;