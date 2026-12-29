"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { apiFetch, mediaUrl } from "@/lib/api";

/* ------------------------------------------------------------------ */
/* Static fallback hero images                                        */
/* ------------------------------------------------------------------ */

const IMG = {
  teamGroup: "/img/team-group.jpg",
  teamWorking: "/img/team-working.jpg",
  fieldTeam: "/img/field-team.jpg",
  dataToEvidence: "/img/data-to-evidence.jpg",
  analyticsDesk: "/img/analytics-desk.jpg",
} as const;

const HERO_FALLBACKS = [
  IMG.fieldTeam,
  IMG.teamWorking,
  IMG.teamGroup,
  IMG.dataToEvidence,
];

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type BackendGallery = {
  id: number;
  title: string;
  description: string;
  cover_image: string | null;
  cover_image_name: string | null;
  category: string;
  category_display: string;
  event_date: string | null;
  location: string;
  photographer: string;
  tags: string;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  image_count: number;
  created_at: string;
  updated_at: string;
};

type BackendGalleryImage = {
  id: number;
  gallery: number;
  image: string | null;
  image_name: string | null;
  caption: string;
  alt_text: string;
  display_order: number;
  created_at: string;
};

type BackendGalleryDetail = BackendGallery & {
  images: BackendGalleryImage[];
};

type GalleryImage = {
  id: number;
  image: string;
  caption: string;
  altText: string;
  displayOrder: number;
};

type GalleryItem = {
  id: number;
  title: string;
  description: string;
  coverImage: string | null;
  category: string;
  categoryLabel: string;
  eventDate: string | null;
  location: string;
  photographer: string;
  tags: string[];
  featured: boolean;
  displayOrder: number;
  imageCount: number;
  createdAt: string;
};

type GalleryDetail = GalleryItem & {
  images: GalleryImage[];
};

/* ------------------------------------------------------------------ */
/* Transformers                                                       */
/* ------------------------------------------------------------------ */

function parseGallery(raw: BackendGallery): GalleryItem {
  const tags = String(raw.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    id: raw.id,
    title: raw.title || "Gallery",
    description: raw.description || "",
    coverImage: raw.cover_image ? mediaUrl(raw.cover_image) : null,
    category: raw.category || "",
    categoryLabel: raw.category_display || raw.category || "Gallery",
    eventDate: raw.event_date,
    location: raw.location || "",
    photographer: raw.photographer || "",
    tags,
    featured: Boolean(raw.featured),
    displayOrder: raw.display_order ?? 0,
    imageCount: Number(raw.image_count) || 0,
    createdAt: raw.created_at,
  };
}

function parseGalleryImage(raw: BackendGalleryImage): GalleryImage {
  return {
    id: raw.id,
    image: mediaUrl(raw.image) ?? "",
    caption: raw.caption || "",
    altText: raw.alt_text || "",
    displayOrder: raw.display_order ?? 0,
  };
}

function parseGalleryDetail(raw: BackendGalleryDetail): GalleryDetail {
  const base = parseGallery(raw);
  const images = (raw.images || [])
    .map(parseGalleryImage)
    .filter((img) => Boolean(img.image))
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return {
    ...base,
    imageCount: images.length || base.imageCount,
    images,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function readDeepLinkGalleryId(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("gallery");
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n)) return n;
    }
    const match = /^#gallery-(\d+)$/.exec(window.location.hash);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) return n;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function formatEventDate(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* ------------------------------------------------------------------ */
/* Fallback galleries                                                 */
/* ------------------------------------------------------------------ */

const FALLBACK_GALLERIES: GalleryItem[] = [
  {
    id: -1,
    title: "Fieldwork across Zomba District",
    description:
      "Our field teams collecting household data with trained local enumerators.",
    coverImage: IMG.fieldTeam,
    category: "field",
    categoryLabel: "Field Work",
    eventDate: "2025-03-12",
    location: "Zomba",
    photographer: "IKI Field Team",
    tags: ["Fieldwork", "Enumerators", "Zomba"],
    featured: true,
    displayOrder: 1,
    imageCount: 2,
    createdAt: "2025-03-12T00:00:00Z",
  },
  {
    id: -2,
    title: "Team planning workshop",
    description:
      "Researchers and data managers reviewing study tools ahead of fieldwork.",
    coverImage: IMG.teamWorking,
    category: "team",
    categoryLabel: "Team",
    eventDate: "2025-02-04",
    location: "Zomba",
    photographer: "IKI Team",
    tags: ["Workshop", "Planning"],
    featured: true,
    displayOrder: 2,
    imageCount: 2,
    createdAt: "2025-02-04T00:00:00Z",
  },
  {
    id: -3,
    title: "Enumerator training",
    description:
      "Practical sessions on research instruments, ethics and informed consent.",
    coverImage: IMG.teamGroup,
    category: "training",
    categoryLabel: "Training",
    eventDate: "2024-12-10",
    location: "Zomba",
    photographer: "IKI Team",
    tags: ["Training", "Ethics"],
    featured: false,
    displayOrder: 3,
    imageCount: 1,
    createdAt: "2024-12-10T00:00:00Z",
  },
];

const FALLBACK_DETAILS: Record<number, GalleryDetail> = {
  [-1]: {
    ...FALLBACK_GALLERIES[0],
    images: [
      {
        id: -101,
        image: IMG.fieldTeam,
        caption: "Enumerator briefing before the first household visit.",
        altText: "Field team briefing",
        displayOrder: 0,
      },
      {
        id: -102,
        image: IMG.teamWorking,
        caption: "Data manager checking daily submissions.",
        altText: "Data manager at work",
        displayOrder: 1,
      },
    ],
  },
  [-2]: {
    ...FALLBACK_GALLERIES[1],
    images: [
      {
        id: -201,
        image: IMG.teamWorking,
        caption: "Reviewing study tools ahead of fieldwork.",
        altText: "Team planning session",
        displayOrder: 0,
      },
      {
        id: -202,
        image: IMG.teamGroup,
        caption: "Full research team.",
        altText: "Full team photo",
        displayOrder: 1,
      },
    ],
  },
  [-3]: {
    ...FALLBACK_GALLERIES[2],
    images: [
      {
        id: -301,
        image: IMG.teamGroup,
        caption: "Enumerator training session.",
        altText: "Enumerator training",
        displayOrder: 0,
      },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* MODERN FULL-SCREEN LIGHTBOX — own styles, own component            */
/* ------------------------------------------------------------------ */

function GalleryModal({
  gallery,
  detail,
  loadingDetail,
  onClose,
}: {
  gallery: GalleryItem;
  detail: GalleryDetail | null;
  loadingDetail: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [loadedIds, setLoadedIds] = useState<Record<number, boolean>>({});
  const thumbsRef = useRef<HTMLDivElement | null>(null);

  /* Portal target safety — useSyncExternalStore returns `false` on the
     server and during hydration, `true` after hydration completes.
     No setState, no effect → satisfies react-hooks/set-state-in-effect
     and handles SSR/CSR correctly. */
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  /* Image list */
  const images = useMemo<GalleryImage[]>(() => {
    if (detail && detail.images.length > 0) return detail.images;
    if (gallery.coverImage) {
      return [
        {
          id: -1,
          image: gallery.coverImage,
          caption: "",
          altText: gallery.title,
          displayOrder: 0,
        },
      ];
    }
    return [];
  }, [detail, gallery]);

  const safeIndex = images.length ? index % images.length : 0;
  const current = images[safeIndex];

  const goPrev = useCallback(() => {
    if (images.length < 2) return;
    setIndex((i) => (i - 1 + images.length) % images.length);
  }, [images.length]);

  const goNext = useCallback(() => {
    if (images.length < 2) return;
    setIndex((i) => (i + 1) % images.length);
  }, [images.length]);

  /* Keyboard nav + body scroll lock */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, goPrev, goNext]);

  /* Scroll active thumb into view */
  useEffect(() => {
    const wrap = thumbsRef.current;
    if (!wrap) return;
    const active = wrap.querySelector<HTMLElement>(
      '[data-thumb-active="true"]'
    );
    if (active) {
      active.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [safeIndex, images.length]);

  const totalCount = detail?.images.length ?? gallery.imageCount;
  const isLoaded = current ? Boolean(loadedIds[current.id]) : false;

  if (!mounted) return null;

  const content = (
    <>
      <div
        className="iki-lb-backdrop"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="iki-lb-title"
      >
        <div
          className="iki-lb"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top bar */}
          <header className="iki-lb-head">
            <div className="iki-lb-title-wrap">
              <span className="iki-lb-cat">{gallery.categoryLabel}</span>
              <h2 id="iki-lb-title" className="iki-lb-title">
                {gallery.title}
              </h2>
            </div>

            <div className="iki-lb-head-actions">
              {images.length > 1 && (
                <span className="iki-lb-counter" aria-live="polite">
                  {safeIndex + 1}
                  <span className="iki-lb-counter-sep">/</span>
                  {images.length}
                </span>
              )}

              <button
                type="button"
                className="iki-lb-close"
                onClick={onClose}
                aria-label="Close gallery"
                autoFocus
              >
                <i className="bi bi-x-lg" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Image stage */}
          <div className="iki-lb-stage">
            {current ? (
              <>
                {!isLoaded && (
                  <div className="iki-lb-spinner" aria-hidden="true" />
                )}
                <img
                  key={current.id}
                  src={current.image}
                  alt={current.altText || gallery.title}
                  className={`iki-lb-image ${
                    isLoaded ? "is-loaded" : ""
                  }`}
                  onLoad={() =>
                    setLoadedIds((prev) => ({
                      ...prev,
                      [current.id]: true,
                    }))
                  }
                  onError={() =>
                    setLoadedIds((prev) => ({
                      ...prev,
                      [current.id]: true,
                    }))
                  }
                />
              </>
            ) : (
              <div className="iki-lb-empty">
                {loadingDetail ? (
                  <>
                    <div className="iki-lb-spinner" />
                    <span>Loading photos…</span>
                  </>
                ) : (
                  <span>No images available.</span>
                )}
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="iki-lb-nav iki-lb-nav-prev"
                  onClick={goPrev}
                  aria-label="Previous photo"
                >
                  <i className="bi bi-chevron-left" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="iki-lb-nav iki-lb-nav-next"
                  onClick={goNext}
                  aria-label="Next photo"
                >
                  <i className="bi bi-chevron-right" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* Info */}
          <div className="iki-lb-info">
            {current?.caption && (
              <p className="iki-lb-caption">{current.caption}</p>
            )}

            {gallery.description && (
              <p className="iki-lb-desc">{gallery.description}</p>
            )}

            <div className="iki-lb-meta">
              {gallery.eventDate && (
                <span className="iki-lb-meta-item">
                  <i className="bi bi-calendar3" aria-hidden="true" />
                  {formatEventDate(gallery.eventDate)}
                </span>
              )}
              {gallery.location && (
                <span className="iki-lb-meta-item">
                  <i className="bi bi-geo-alt" aria-hidden="true" />
                  {gallery.location}
                </span>
              )}
              {gallery.photographer && (
                <span className="iki-lb-meta-item">
                  <i className="bi bi-camera" aria-hidden="true" />
                  {gallery.photographer}
                </span>
              )}
              <span className="iki-lb-meta-item">
                <i className="bi bi-images" aria-hidden="true" />
                {totalCount} {totalCount === 1 ? "photo" : "photos"}
              </span>
            </div>

            {gallery.tags.length > 0 && (
              <div className="iki-lb-tags">
                {gallery.tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div
              className="iki-lb-thumbs"
              ref={thumbsRef}
              role="tablist"
              aria-label="Gallery thumbnails"
            >
              {images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  role="tab"
                  aria-selected={i === safeIndex}
                  data-thumb-active={i === safeIndex}
                  className={`iki-lb-thumb ${
                    i === safeIndex ? "is-active" : ""
                  }`}
                  onClick={() => setIndex(i)}
                  aria-label={`Show photo ${i + 1}`}
                >
                  <img src={img.image} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox CSS — scoped to GalleryModal so styled-jsx applies it */}
      <style jsx>{`
        .iki-lb-backdrop {
          /* Self-contained palette (portal ≠ descendant of section) */
          --brand-navy: #07182e;
          --brand-blue: #1e7ad1;
          --brand-sky: #6fc3f0;
          --brand-red: #e31e24;
          --brand-red-dark: #b3121b;

          position: fixed;
          inset: 0;
          background: rgba(6, 16, 30, 0.94);
          -webkit-backdrop-filter: blur(14px) saturate(1.1);
          backdrop-filter: blur(14px) saturate(1.1);
          display: flex;
          align-items: stretch;
          justify-content: center;
          padding: 0;
          z-index: 9999;
          animation: ikiLbFade 0.22s ease;
        }
        @keyframes ikiLbFade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes ikiLbSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ikiLbSpin {
          to { transform: rotate(360deg); }
        }
        @keyframes ikiLbImageIn {
          from { opacity: 0; transform: scale(0.985); }
          to   { opacity: 1; transform: scale(1); }
        }

        .iki-lb {
          display: flex;
          flex-direction: column;
          width: 100%;
          height: 100%;
          animation: ikiLbSlideUp 0.28s ease;
          overflow: hidden;
          color: #ffffff;
        }

        /* ---------- top bar ---------- */
        .iki-lb-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1rem 1.5rem;
          background: linear-gradient(
            to bottom,
            rgba(6, 16, 30, 0.95) 0%,
            rgba(6, 16, 30, 0.65) 60%,
            rgba(6, 16, 30, 0) 100%
          );
          flex-shrink: 0;
        }
        .iki-lb-title-wrap {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
          min-width: 0;
        }
        .iki-lb-cat {
          display: inline-flex;
          align-self: flex-start;
          padding: 0.24rem 0.65rem;
          border-radius: 999px;
          background: rgba(111, 195, 240, 0.16);
          border: 1px solid rgba(111, 195, 240, 0.35);
          color: var(--brand-sky);
          font-size: 0.62rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .iki-lb-title {
          font-family: "Sora", "Inter", sans-serif;
          font-size: clamp(1rem, 2vw, 1.35rem);
          font-weight: 800;
          color: #ffffff;
          margin: 0;
          line-height: 1.25;
          letter-spacing: -0.01em;
          text-overflow: ellipsis;
          overflow: hidden;
          white-space: nowrap;
        }
        .iki-lb-head-actions {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          flex-shrink: 0;
        }
        .iki-lb-counter {
          display: inline-flex;
          align-items: baseline;
          gap: 0.3rem;
          padding: 0.42rem 0.75rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #ffffff;
          font-family: "Sora", "Inter", sans-serif;
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0.03em;
          -webkit-backdrop-filter: blur(8px);
          backdrop-filter: blur(8px);
        }
        .iki-lb-counter-sep {
          opacity: 0.55;
          font-weight: 500;
        }
        .iki-lb-close {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
          font-size: 1rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s ease, transform 0.15s ease;
          -webkit-backdrop-filter: blur(8px);
          backdrop-filter: blur(8px);
        }
        .iki-lb-close:hover {
          background: var(--brand-red);
          border-color: var(--brand-red);
          transform: scale(1.05);
        }

        /* ---------- image stage ---------- */
        .iki-lb-stage {
          position: relative;
          flex: 1 1 auto;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0.5rem clamp(3.5rem, 8vw, 5.5rem);
          min-height: 0;
          overflow: hidden;
        }
        .iki-lb-image {
          display: block;
          width: 100%;
          height: 100%;
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          object-position: center;
          border-radius: 6px;
          box-shadow: 0 30px 80px -20px rgba(0, 0, 0, 0.85),
            0 0 0 1px rgba(255, 255, 255, 0.06);
          opacity: 0;
          transform: scale(0.985);
          transition: opacity 0.45s ease, transform 0.45s ease;
          user-select: none;
        }
        .iki-lb-image.is-loaded {
          opacity: 1;
          transform: scale(1);
        }
        .iki-lb-spinner {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 36px;
          height: 36px;
          margin: -18px 0 0 -18px;
          border-radius: 50%;
          border: 3px solid rgba(255, 255, 255, 0.18);
          border-top-color: var(--brand-sky);
          animation: ikiLbSpin 0.85s linear infinite;
          pointer-events: none;
        }
        .iki-lb-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.85rem;
          color: rgba(255, 255, 255, 0.75);
          font-size: 0.9rem;
          min-height: 120px;
          justify-content: center;
        }

        /* ---------- nav arrows ---------- */
        .iki-lb-nav {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 48px;
          height: 48px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          font-size: 1.25rem;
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
        .iki-lb-nav:hover {
          background: rgba(255, 255, 255, 0.92);
          color: var(--brand-navy);
          border-color: transparent;
          transform: translateY(-50%) scale(1.08);
        }
        .iki-lb-nav-prev { left: clamp(0.75rem, 2vw, 1.5rem); }
        .iki-lb-nav-next { right: clamp(0.75rem, 2vw, 1.5rem); }

        /* ---------- info panel ---------- */
        .iki-lb-info {
          padding: 1rem 1.75rem 1.25rem;
          color: #ffffff;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          max-height: 34vh;
          overflow-y: auto;
          background: linear-gradient(
            to top,
            rgba(6, 16, 30, 0.96) 0%,
            rgba(6, 16, 30, 0.85) 70%,
            rgba(6, 16, 30, 0) 100%
          );
        }
        .iki-lb-caption {
          margin: 0;
          font-size: 0.95rem;
          line-height: 1.5;
          font-style: italic;
          color: #ffffff;
          max-width: 82ch;
        }
        .iki-lb-desc {
          margin: 0;
          font-size: 0.85rem;
          line-height: 1.6;
          color: rgba(255, 255, 255, 0.82);
          max-width: 82ch;
        }
        .iki-lb-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem 1.25rem;
          font-size: 0.76rem;
          color: rgba(255, 255, 255, 0.75);
        }
        .iki-lb-meta-item {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
        }
        .iki-lb-meta-item i {
          color: var(--brand-sky);
          font-size: 0.85rem;
        }
        .iki-lb-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
        }
        .iki-lb-tags span {
          display: inline-flex;
          padding: 0.22rem 0.55rem;
          border-radius: 999px;
          border: 1px solid rgba(111, 195, 240, 0.35);
          background: rgba(111, 195, 240, 0.12);
          color: var(--brand-sky);
          font-size: 0.66rem;
          font-weight: 700;
          letter-spacing: 0.04em;
        }

        /* ---------- thumbnail strip ---------- */
        .iki-lb-thumbs {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.75rem 1.1rem;
          overflow-x: auto;
          background: rgba(6, 16, 30, 0.96);
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          flex-shrink: 0;
          scrollbar-width: thin;
        }
        .iki-lb-thumbs::-webkit-scrollbar { height: 6px; }
        .iki-lb-thumbs::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 3px;
        }
        .iki-lb-thumb {
          flex: 0 0 auto;
          width: 68px;
          height: 68px;
          padding: 0;
          border-radius: 10px;
          overflow: hidden;
          border: 2px solid transparent;
          background: rgba(255, 255, 255, 0.08);
          cursor: pointer;
          transition: transform 0.18s ease, border-color 0.18s ease,
            box-shadow 0.18s ease, opacity 0.18s ease;
          opacity: 0.7;
        }
        .iki-lb-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .iki-lb-thumb:hover { opacity: 1; transform: translateY(-2px); }
        .iki-lb-thumb.is-active {
          opacity: 1;
          border-color: var(--brand-sky);
          box-shadow: 0 0 0 2px rgba(111, 195, 240, 0.28);
          transform: translateY(-2px);
        }

        /* ---------- responsive ---------- */
        @media (max-width: 767px) {
          .iki-lb-head { padding: 0.85rem 1rem; }
          .iki-lb-stage { padding: 0.5rem 0.75rem; }
          .iki-lb-nav { width: 40px; height: 40px; font-size: 1rem; }
          .iki-lb-nav-prev { left: 0.5rem; }
          .iki-lb-nav-next { right: 0.5rem; }
          .iki-lb-info {
            padding: 0.75rem 1rem 0.9rem;
            max-height: 38vh;
          }
          .iki-lb-thumbs { padding: 0.6rem 1rem 0.85rem; }
          .iki-lb-thumb { width: 58px; height: 58px; }
          .iki-lb-title { font-size: 0.98rem; }
        }

        @media (max-width: 576px) {
          .iki-lb-head { padding: 0.75rem 0.85rem; }
          .iki-lb-close { width: 38px; height: 38px; }
          .iki-lb-counter { padding: 0.35rem 0.6rem; font-size: 0.72rem; }
        }

        @media (prefers-reduced-motion: reduce) {
          .iki-lb-backdrop, .iki-lb, .iki-lb-image {
            animation: none;
            transition: none;
          }
          .iki-lb-image { opacity: 1; transform: none; }
        }
      `}</style>
    </>
  );

  return createPortal(content, document.body);
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function GalleryPage() {
  const [galleries, setGalleries] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  const [deepLinkId] = useState<number | null>(() =>
    readDeepLinkGalleryId()
  );
  const [manualId, setManualId] = useState<number | null>(null);
  const [deepLinkDismissed, setDeepLinkDismissed] = useState(false);

  const [detailsById, setDetailsById] = useState<
    Record<number, GalleryDetail | null>
  >({});
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);

  /* Fetch gallery list */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw: unknown = await apiFetch("/api/public/galleries/");
        if (cancelled) return;

        let list: BackendGallery[] = [];
        if (Array.isArray(raw)) {
          list = raw as BackendGallery[];
        } else if (raw && typeof raw === "object") {
          const results = (raw as { results?: unknown }).results;
          if (Array.isArray(results)) {
            list = results as BackendGallery[];
          }
        }

        if (list.length === 0) {
          setGalleries(FALLBACK_GALLERIES);
          setDetailsById(FALLBACK_DETAILS);
        } else {
          setGalleries(list.map(parseGallery));
        }
      } catch (err) {
        if (!cancelled) {
          setGalleries(FALLBACK_GALLERIES);
          setDetailsById(FALLBACK_DETAILS);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load galleries."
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

  /* Derived selection */
  const selectedId: number | null =
    manualId !== null
      ? manualId
      : deepLinkDismissed
        ? null
        : deepLinkId;

  const selectedGallery = useMemo<GalleryItem | null>(() => {
    if (selectedId === null) return null;
    return galleries.find((g) => g.id === selectedId) ?? null;
  }, [selectedId, galleries]);

  const selectedDetail: GalleryDetail | null =
    selectedId !== null ? detailsById[selectedId] ?? null : null;

  const loadingSelectedDetail =
    selectedId !== null && loadingDetailId === selectedId;

  /* Lazy detail fetch — async IIFE so setState is never synchronous
     within the effect body (satisfies react-hooks/set-state-in-effect). */
  useEffect(() => {
    if (selectedId === null) return;
    if (selectedId in detailsById) return;

    let cancelled = false;

    (async () => {
      await Promise.resolve(); // microtask — breaks the sync path
      if (cancelled) return;
      setLoadingDetailId(selectedId);

      try {
        const raw: unknown = await apiFetch(
          `/api/public/galleries/${selectedId}/`
        );
        if (cancelled) return;

        if (raw && typeof raw === "object") {
          const detail = parseGalleryDetail(raw as BackendGalleryDetail);
          setDetailsById((prev) => ({ ...prev, [selectedId]: detail }));
        } else {
          setDetailsById((prev) => ({ ...prev, [selectedId]: null }));
        }
      } catch {
        if (!cancelled) {
          setDetailsById((prev) => ({ ...prev, [selectedId]: null }));
        }
      } finally {
        if (!cancelled) {
          setLoadingDetailId((curr) => (curr === selectedId ? null : curr));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedId, detailsById]);

  /* Close modal + scrub URL */
  const closeModal = useCallback(() => {
    setManualId(null);
    setDeepLinkDismissed(true);

    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    let changed = false;

    if (url.searchParams.has("gallery")) {
      url.searchParams.delete("gallery");
      changed = true;
    }
    if (/^#gallery-\d+$/.test(url.hash)) {
      url.hash = "";
      changed = true;
    }

    if (changed) {
      window.history.replaceState(
        {},
        "",
        url.pathname + (url.search || "") + (url.hash || "")
      );
    }
  }, []);

  const openGallery = (g: GalleryItem) => {
    setDeepLinkDismissed(false);
    setManualId(g.id);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("gallery", String(g.id));
      window.history.replaceState(
        {},
        "",
        url.pathname + (url.search || "") + (url.hash || "")
      );
    }
  };

  /* Hero images */
  const heroImages = useMemo<string[]>(() => {
    const featured = galleries
      .filter((g) => g.featured && g.coverImage)
      .map((g) => g.coverImage as string);
    if (featured.length > 0) return featured.slice(0, 4);

    const any = galleries
      .map((g) => g.coverImage)
      .filter((c): c is string => Boolean(c));
    if (any.length > 0) return any.slice(0, 4);

    return HERO_FALLBACKS;
  }, [galleries]);

  /* Categories */
  const categories = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; count: number }
    >();
    galleries.forEach((g) => {
      const key = g.category || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: g.categoryLabel || "Other",
          count: 1,
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [galleries]);

  const effectiveCategory =
    activeCategory === "all" ||
    categories.some((c) => c.key === activeCategory)
      ? activeCategory
      : "all";

  /* Visible list */
  const visible = useMemo(() => {
    const base = [...galleries].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      return (
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
      );
    });

    const byCat =
      effectiveCategory === "all"
        ? base
        : base.filter((g) => (g.category || "other") === effectiveCategory);

    const q = query.trim().toLowerCase();
    if (!q) return byCat;

    return byCat.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.location.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [galleries, effectiveCategory, query]);

  const totalPhotos = useMemo(
    () => galleries.reduce((sum, g) => sum + g.imageCount, 0),
    [galleries]
  );

  return (
    <>
      <PageHero
        badge="Photo Gallery"
        title="Moments from the field."
        subtitle="Featured photographs from our research projects, training sessions and community engagements across Malawi."
        images={heroImages}
        size="compact"
      >
        <Link href="/contact" className="iki-btn-invert">
          Talk to our team
          <i className="bi bi-arrow-up-right" />
        </Link>
        <a href="#gallery-list" className="iki-btn-invert-outline">
          Browse galleries
          <i className="bi bi-arrow-down" />
        </a>
      </PageHero>

      <section id="gallery-list" className="iki-gallery-section">
        <div className="iki-gallery-container">
          {!loading && galleries.length > 0 && (
            <div className="iki-gallery-stats">
              <div className="iki-gallery-stat">
                <span className="iki-gallery-stat-num">
                  {galleries.length}
                </span>
                <span className="iki-gallery-stat-label">
                  {galleries.length === 1 ? "Gallery" : "Galleries"}
                </span>
              </div>
              <div className="iki-gallery-stat">
                <span className="iki-gallery-stat-num">{totalPhotos}</span>
                <span className="iki-gallery-stat-label">
                  {totalPhotos === 1 ? "Photo" : "Photos"}
                </span>
              </div>
              <div className="iki-gallery-stat">
                <span className="iki-gallery-stat-num">
                  {categories.length}
                </span>
                <span className="iki-gallery-stat-label">
                  {categories.length === 1 ? "Category" : "Categories"}
                </span>
              </div>
            </div>
          )}

          <div className="iki-gallery-head">
            <span className="iki-kicker-pill">Albums</span>
            <h2 className="iki-section-title">Browse the gallery</h2>
            <p className="iki-lead">
              Click any album to open a full-screen viewer with captions,
              photographer credits and metadata.
            </p>
          </div>

          {loading ? (
            <div className="iki-gallery-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="iki-gallery-card iki-gallery-skel"
                >
                  <div className="iki-gallery-card-media" />
                  <div className="iki-gallery-skel-bar" />
                  <div className="iki-gallery-skel-bar short" />
                </div>
              ))}
            </div>
          ) : galleries.length === 0 ? (
            <div className="iki-gallery-empty">
              <i className="bi bi-images" aria-hidden="true" />
              <p>No galleries yet. Please check back soon.</p>
            </div>
          ) : (
            <>
              <div className="iki-gallery-toolbar">
                <div className="iki-gallery-filters">
                  <button
                    type="button"
                    className={`iki-filter-tab ${
                      effectiveCategory === "all" ? "is-active" : ""
                    }`}
                    onClick={() => setActiveCategory("all")}
                  >
                    All
                    <span className="iki-filter-count">
                      {galleries.length}
                    </span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      className={`iki-filter-tab ${
                        effectiveCategory === cat.key ? "is-active" : ""
                      }`}
                      onClick={() => setActiveCategory(cat.key)}
                    >
                      {cat.label}
                      <span className="iki-filter-count">{cat.count}</span>
                    </button>
                  ))}
                </div>

                <div className="iki-gallery-search">
                  <i className="bi bi-search" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search albums, locations, tags..."
                    aria-label="Search galleries"
                  />
                </div>
              </div>

              {error && (
                <p className="iki-gallery-note">
                  Showing local sample galleries — backend note: {error}
                </p>
              )}

              {visible.length === 0 ? (
                <div className="iki-gallery-empty">
                  <i className="bi bi-search" aria-hidden="true" />
                  <p>No galleries match your filter.</p>
                </div>
              ) : (
                <div className="iki-gallery-grid">
                  {visible.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className="iki-gallery-card"
                      onClick={() => openGallery(g)}
                      aria-label={`Open gallery: ${g.title}`}
                    >
                      <div className="iki-gallery-card-media">
                        {g.coverImage ? (
                          <img
                            src={g.coverImage}
                            alt={g.title}
                            loading="lazy"
                          />
                        ) : (
                          <div className="iki-gallery-card-fallback">
                            <i
                              className="bi bi-images"
                              aria-hidden="true"
                            />
                          </div>
                        )}

                        <span className="iki-gallery-chip">
                          {g.categoryLabel}
                        </span>

                        {g.featured && (
                          <span className="iki-gallery-featured">
                            Featured
                          </span>
                        )}

                        <span className="iki-gallery-count">
                          <i
                            className="bi bi-images"
                            aria-hidden="true"
                          />
                          {g.imageCount}
                        </span>

                        <div className="iki-gallery-overlay">
                          <span className="iki-gallery-overlay-btn">
                            <i
                              className="bi bi-eye-fill"
                              aria-hidden="true"
                            />
                            View gallery
                          </span>
                        </div>
                      </div>

                      <div className="iki-gallery-card-body">
                        <h3>{g.title}</h3>

                        {g.description && (
                          <p className="iki-gallery-card-desc">
                            {g.description}
                          </p>
                        )}

                        <div className="iki-gallery-card-meta">
                          {g.eventDate && (
                            <span>
                              <i
                                className="bi bi-calendar3"
                                aria-hidden="true"
                              />
                              {formatEventDate(g.eventDate)}
                            </span>
                          )}
                          {g.location && (
                            <span>
                              <i
                                className="bi bi-geo-alt"
                                aria-hidden="true"
                              />
                              {g.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="iki-gallery-cta">
            <div className="iki-gallery-cta-text">
              <span
                className="iki-gallery-cta-icon"
                aria-hidden="true"
              >
                <i className="bi bi-camera-fill" />
              </span>
              <div className="iki-gallery-cta-copy">
                <strong>Have photos from a project with us?</strong>
                <span className="iki-gallery-cta-sub">
                  Share them with our communications team and we may feature
                  them here.
                </span>
              </div>
            </div>
            <Link href="/contact" className="iki-btn-primary">
              Get in touch <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
        </div>
      </section>

      {selectedGallery && (
        <GalleryModal
          key={selectedGallery.id}
          gallery={selectedGallery}
          detail={selectedDetail}
          loadingDetail={loadingSelectedDetail}
          onClose={closeModal}
        />
      )}

      {/* PAGE-LEVEL STYLES ONLY — lightbox styles live in GalleryModal */}
      <style jsx>{`
        .iki-gallery-section {
          --brand-navy: #07182e;
          --brand-blue: #1e7ad1;
          --brand-sky: #6fc3f0;
          --brand-red: #e31e24;
          --brand-red-dark: #b3121b;
          --brand-green: #7ac143;
          --text: #1e293b;
          --muted: #5a6b82;
          --card: #ffffff;
          --radius: 20px;
          --gap: 1.5rem;

          padding: clamp(3rem, 7vh, 5rem) 0;
          background:
            radial-gradient(
              1200px 420px at 15% -10%,
              rgba(30, 122, 209, 0.1),
              transparent 60%
            ),
            linear-gradient(
              180deg,
              #eaf2fb 0%,
              #f8fafc 55%,
              #ffffff 100%
            );
          color: var(--text);
        }

        .iki-gallery-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(1rem, 4vw, 2rem);
        }

        .iki-btn-invert,
        .iki-btn-invert-outline {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          height: 3rem;
          padding: 0 1.4rem;
          border-radius: 999px;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          transition: transform 0.18s ease, background 0.18s ease,
            color 0.18s ease, border-color 0.18s ease;
        }
        .iki-btn-invert i,
        .iki-btn-invert-outline i {
          font-size: 0.95rem;
        }
        .iki-btn-invert {
          background: #ffffff;
          color: var(--brand-navy);
          border: 1px solid #ffffff;
          box-shadow: 0 14px 30px -16px rgba(0, 0, 0, 0.45);
        }
        .iki-btn-invert:hover {
          background: transparent;
          color: #ffffff;
          transform: translateY(-2px);
        }
        .iki-btn-invert-outline {
          background: rgba(255, 255, 255, 0.08);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.42);
          -webkit-backdrop-filter: blur(8px);
          backdrop-filter: blur(8px);
        }
        .iki-btn-invert-outline:hover {
          background: var(--brand-sky);
          color: var(--brand-navy);
          border-color: var(--brand-sky);
          transform: translateY(-2px);
        }

        .iki-gallery-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: clamp(2rem, 4vw, 3rem);
          padding: 1.5rem;
          border-radius: var(--radius);
          background: linear-gradient(
            135deg,
            var(--brand-navy) 0%,
            var(--brand-blue) 100%
          );
          color: #ffffff;
          box-shadow: 0 14px 30px -12px rgba(7, 24, 46, 0.4);
        }
        .iki-gallery-stat {
          text-align: center;
          padding: 0.5rem 0;
        }
        .iki-gallery-stat-num {
          display: block;
          font-family: "Sora", "Inter", sans-serif;
          font-size: clamp(1.75rem, 4vw, 2.5rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1;
        }
        .iki-gallery-stat-label {
          display: block;
          margin-top: 0.35rem;
          font-size: 0.78rem;
          font-weight: 500;
          opacity: 0.9;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }

        .iki-gallery-head {
          margin-bottom: 2rem;
        }
        .iki-kicker-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.38rem 0.85rem;
          border-radius: 999px;
          background: linear-gradient(
            135deg,
            var(--brand-navy) 0%,
            var(--brand-blue) 100%
          );
          color: #ffffff;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          margin-bottom: 0.9rem;
          box-shadow: 0 6px 16px -6px rgba(7, 24, 46, 0.45);
        }
        .iki-section-title {
          font-family: "Sora", "Inter", sans-serif;
          font-size: clamp(1.75rem, 3vw, 2.4rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--brand-navy);
          margin: 0 0 0.75rem;
          line-height: 1.15;
        }
        .iki-lead {
          font-size: 1rem;
          line-height: 1.75;
          color: var(--muted);
          margin: 0;
          max-width: 56ch;
        }

        .iki-gallery-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 1.75rem;
        }
        .iki-gallery-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }
        .iki-filter-tab {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.55rem 1rem;
          border-radius: 999px;
          border: 1.5px solid #cbd5e1;
          background: #ffffff;
          color: var(--muted);
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          font-family: inherit;
          white-space: nowrap;
        }
        .iki-filter-tab:hover {
          border-color: var(--brand-blue);
          color: var(--brand-navy);
        }
        .iki-filter-tab.is-active {
          background: linear-gradient(
            135deg,
            var(--brand-navy),
            var(--brand-blue)
          );
          color: #ffffff;
          border-color: transparent;
          box-shadow: 0 4px 12px rgba(7, 24, 46, 0.25);
        }
        .iki-filter-count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 1.25rem;
          height: 1.25rem;
          padding: 0 0.35rem;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.08);
          font-size: 0.7rem;
          font-weight: 700;
        }
        .iki-filter-tab.is-active .iki-filter-count {
          background: rgba(255, 255, 255, 0.22);
        }

        .iki-gallery-search {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.55rem 0.95rem;
          border-radius: 999px;
          border: 1.5px solid #cbd5e1;
          background: #ffffff;
          min-width: 240px;
          flex: 0 1 320px;
        }
        .iki-gallery-search i {
          color: var(--muted);
          font-size: 0.9rem;
        }
        .iki-gallery-search input {
          border: none;
          outline: none;
          background: transparent;
          font-size: 0.85rem;
          color: var(--text);
          width: 100%;
          font-family: inherit;
        }

        .iki-gallery-note {
          font-size: 0.8rem;
          color: #92400e;
          background: #fef3c7;
          border: 1px solid #fde68a;
          padding: 0.65rem 0.9rem;
          border-radius: 10px;
          margin: 0 0 1rem;
        }

        .iki-gallery-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: var(--gap);
          align-items: stretch;
        }

        .iki-gallery-card {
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
          transition: transform 0.25s ease, box-shadow 0.25s ease,
            border-color 0.25s ease;
        }
        .iki-gallery-card:hover {
          transform: translateY(-5px);
          border-color: rgba(30, 122, 209, 0.4);
          box-shadow: 0 24px 46px -18px rgba(7, 24, 46, 0.4);
        }

        .iki-gallery-card-media {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: #eaf2fb;
        }
        .iki-gallery-card-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.55s ease;
        }
        .iki-gallery-card:hover .iki-gallery-card-media img {
          transform: scale(1.06);
        }

        .iki-gallery-card-fallback {
          display: grid;
          place-items: center;
          height: 100%;
          background:
            radial-gradient(
              340px 200px at 85% 0%,
              rgba(30, 122, 209, 0.25),
              transparent 65%
            ),
            radial-gradient(
              280px 180px at 0% 100%,
              rgba(122, 193, 67, 0.18),
              transparent 60%
            ),
            linear-gradient(135deg, #e8f3ff, #f2faeb);
          color: var(--brand-blue);
          font-size: 2.4rem;
        }

        .iki-gallery-chip {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 0.32rem 0.65rem;
          border-radius: 999px;
          background: rgba(7, 24, 46, 0.85);
          color: #ffffff;
          font-size: 0.6rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          -webkit-backdrop-filter: blur(6px);
          backdrop-filter: blur(6px);
        }
        .iki-gallery-featured {
          position: absolute;
          top: 12px;
          right: 12px;
          padding: 0.32rem 0.65rem;
          border-radius: 999px;
          background: linear-gradient(
            135deg,
            var(--brand-red),
            var(--brand-red-dark)
          );
          color: #ffffff;
          font-size: 0.58rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          box-shadow: 0 10px 20px -10px rgba(227, 30, 36, 0.8);
        }
        .iki-gallery-count {
          position: absolute;
          bottom: 12px;
          right: 12px;
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.32rem 0.65rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.95);
          color: var(--brand-navy);
          font-size: 0.72rem;
          font-weight: 800;
          box-shadow: 0 8px 18px -8px rgba(0, 0, 0, 0.3);
        }
        .iki-gallery-count i {
          font-size: 0.72rem;
          color: var(--brand-blue);
        }

        .iki-gallery-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(7, 24, 46, 0.45);
          opacity: 0;
          transition: opacity 0.25s ease;
        }
        .iki-gallery-card:hover .iki-gallery-overlay,
        .iki-gallery-card:focus-visible .iki-gallery-overlay {
          opacity: 1;
        }
        .iki-gallery-overlay-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.65rem 1.15rem;
          border-radius: 999px;
          background: #ffffff;
          color: var(--brand-navy);
          font-size: 0.8rem;
          font-weight: 800;
          box-shadow: 0 14px 28px -12px rgba(0, 0, 0, 0.5);
          transform: translateY(6px);
          transition: transform 0.25s ease;
        }
        .iki-gallery-card:hover .iki-gallery-overlay-btn {
          transform: translateY(0);
        }

        .iki-gallery-card-body {
          display: flex;
          flex-direction: column;
          gap: 0.55rem;
          padding: 1.15rem 1.25rem 1.25rem;
          flex: 1;
        }
        .iki-gallery-card-body h3 {
          font-family: "Sora", "Inter", sans-serif;
          font-size: 1rem;
          font-weight: 800;
          color: var(--brand-navy);
          margin: 0;
          line-height: 1.35;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .iki-gallery-card-desc {
          font-size: 0.82rem;
          line-height: 1.6;
          color: var(--muted);
          margin: 0;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .iki-gallery-card-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem 0.9rem;
          margin-top: auto;
          padding-top: 0.3rem;
          font-size: 0.74rem;
          color: var(--muted);
        }
        .iki-gallery-card-meta span {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
        }
        .iki-gallery-card-meta i {
          color: var(--brand-blue);
          font-size: 0.78rem;
        }

        .iki-gallery-skel {
          pointer-events: none;
          opacity: 0.55;
        }
        .iki-gallery-skel .iki-gallery-card-media {
          background: #e2e8f0;
        }
        .iki-gallery-skel-bar {
          width: 70%;
          height: 0.9rem;
          background: #e2e8f0;
          border-radius: 4px;
          margin: 1rem 1.25rem 0;
        }
        .iki-gallery-skel-bar.short {
          width: 45%;
          margin-top: 0.5rem;
          margin-bottom: 1.25rem;
        }

        .iki-gallery-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          padding: 3.5rem 1rem;
          border-radius: var(--radius);
          background: #ffffff;
          border: 1px dashed #cbd5e1;
          color: var(--muted);
          text-align: center;
        }
        .iki-gallery-empty i {
          font-size: 2rem;
          color: var(--brand-blue);
        }
        .iki-gallery-empty p {
          margin: 0;
          font-size: 0.9rem;
        }

        .iki-gallery-cta {
          margin-top: clamp(2rem, 4vw, 3rem);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1.25rem 1.75rem;
          border-radius: 16px;
          background: linear-gradient(
            135deg,
            var(--brand-navy) 0%,
            var(--brand-blue) 100%
          );
          color: #ffffff;
          box-shadow: 0 14px 30px -12px rgba(7, 24, 46, 0.35);
        }
        .iki-gallery-cta-text {
          display: flex;
          align-items: center;
          gap: 1rem;
          min-width: 0;
        }
        .iki-gallery-cta-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 52px;
          height: 52px;
          flex: 0 0 52px;
          border-radius: 14px;
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.24),
            rgba(255, 255, 255, 0.12)
          );
          color: #ffffff;
          font-size: 1.45rem;
          line-height: 1;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28),
            0 6px 16px rgba(0, 0, 0, 0.15);
        }
        .iki-gallery-cta-copy strong {
          display: block;
          font-size: 1rem;
          font-weight: 700;
          line-height: 1.25;
          color: #ffffff;
        }
        .iki-gallery-cta-sub {
          display: block;
          margin-top: 2px;
          font-size: 0.85rem;
          opacity: 0.92;
          line-height: 1.45;
        }
        .iki-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.72rem 1.4rem;
          border-radius: 999px;
          border: 1.5px solid #ffffff;
          background: linear-gradient(
            135deg,
            var(--brand-red),
            var(--brand-red-dark)
          );
          color: #ffffff;
          font-size: 0.86rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
          font-family: inherit;
          white-space: nowrap;
          text-decoration: none;
          box-shadow: 0 14px 28px -14px rgba(0, 0, 0, 0.55);
        }
        .iki-btn-primary:hover {
          transform: translateY(-1px);
          color: #ffffff;
          box-shadow: 0 18px 34px -14px rgba(0, 0, 0, 0.65);
        }

        @media (max-width: 992px) {
          .iki-gallery-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 576px) {
          .iki-gallery-stats {
            grid-template-columns: 1fr;
            gap: 0.25rem;
          }
          .iki-gallery-stat {
            display: flex;
            align-items: baseline;
            justify-content: center;
            gap: 0.5rem;
          }
          .iki-gallery-grid {
            grid-template-columns: 1fr;
          }
          .iki-gallery-cta {
            flex-direction: column;
            align-items: stretch;
          }
          .iki-gallery-cta .iki-btn-primary {
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}