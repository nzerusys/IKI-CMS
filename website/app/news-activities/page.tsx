"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
} as const;

const HERO_FALLBACKS = [
  IMG.dataToEvidence,
  IMG.analyticsDesk,
  IMG.teamWorking,
  IMG.fieldTeam,
];

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type BackendNews = {
  id: number;
  title: string;
  category: string;
  category_display: string;
  excerpt: string;
  content?: string;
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

type NewsItem = {
  id: number;
  title: string;
  category: string;
  categoryLabel: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  author: string;
  location: string;
  eventDate: string | null;
  publishedAt: string | null;
  featured: boolean;
  displayOrder: number;
  tags: string[];
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/* Parse                                                              */
/* ------------------------------------------------------------------ */

function parseNews(raw: BackendNews): NewsItem {
  const tags = String(raw.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    id: raw.id,
    title: raw.title || "News article",
    category: raw.category || "",
    categoryLabel: raw.category_display || raw.category || "News",
    excerpt: raw.excerpt || "",
    content: raw.content || "",
    coverImage: raw.cover_image ? mediaUrl(raw.cover_image) : null,
    author: raw.author || "",
    location: raw.location || "",
    eventDate: raw.event_date,
    publishedAt: raw.published_at,
    featured: Boolean(raw.featured),
    displayOrder: raw.display_order ?? 0,
    tags,
    createdAt: raw.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function readDeepLinkArticleId(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("article");
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n)) return n;
    }
    const match = /^#article-(\d+)$/.exec(window.location.hash);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) return n;
    }
  } catch {
    /* ignore */
  }
  return null;
}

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

function looksLikeHtml(text: string): boolean {
  return /<[a-z][^>]*>/i.test(text || "");
}

/* ------------------------------------------------------------------ */
/* Article modal                                                      */
/* ------------------------------------------------------------------ */

function ArticleModal({
  article,
  loadingContent,
  onClose,
}: {
  article: NewsItem;
  loadingContent: boolean;
  onClose: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const [showSticky, setShowSticky] = useState(false);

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

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;

    const onScroll = () => {
      const heroHeight = heroRef.current?.offsetHeight ?? 320;
      setShowSticky(node.scrollTop > heroHeight - 40);
    };

    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, []);

  if (typeof document === "undefined") return null;

  const dateLabel = formatDate(article.publishedAt || article.eventDate);
  const hasContent = article.content.trim().length > 0;
  const contentIsHtml = hasContent && looksLikeHtml(article.content);

  const content = (
    <>
      <div
        className="news-modal-backdrop"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="news-modal-title"
      >
        <div
          className="news-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="news-modal-close"
            onClick={onClose}
            aria-label="Close article"
            autoFocus
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>

          <div
            className={`news-modal-floating ${
              showSticky ? "visible" : ""
            }`}
            aria-hidden={!showSticky}
          >
            <div className="news-modal-floating-avatar">
              {article.coverImage ? (
                <img
                  src={article.coverImage}
                  alt=""
                  aria-hidden="true"
                />
              ) : (
                <div className="news-modal-floating-avatar-fallback">
                  <i className="bi bi-newspaper" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="news-modal-floating-text">
              <span className="news-modal-floating-title">
                {article.title}
              </span>
              <span className="news-modal-floating-meta">
                {dateLabel && (
                  <span>
                    <i
                      className="bi bi-calendar3"
                      aria-hidden="true"
                    />
                    {dateLabel}
                  </span>
                )}
                {article.author && (
                  <span>
                    <i className="bi bi-person" aria-hidden="true" />
                    {article.author}
                  </span>
                )}
              </span>
            </div>
          </div>

          <div className="news-modal-scroll" ref={scrollRef}>
            <div className="news-modal-hero" ref={heroRef}>
              <div className="news-modal-cover">
                {article.coverImage ? (
                  <img src={article.coverImage} alt={article.title} />
                ) : (
                  <div className="news-modal-cover-fallback">
                    <i className="bi bi-newspaper" aria-hidden="true" />
                  </div>
                )}
                <div
                  className="news-modal-cover-shade"
                  aria-hidden="true"
                />
                <div className="news-modal-badges">
                  <span className="news-modal-cat">
                    {article.categoryLabel}
                  </span>
                  {article.featured && (
                    <span className="news-modal-feat">Featured</span>
                  )}
                </div>
              </div>

              <div className="news-modal-hero-body">
                <h2
                  id="news-modal-title"
                  className="news-modal-title"
                >
                  {article.title}
                </h2>

                <div className="news-modal-meta">
                  {dateLabel && (
                    <span className="news-modal-meta-item">
                      <i
                        className="bi bi-calendar3"
                        aria-hidden="true"
                      />
                      {dateLabel}
                    </span>
                  )}
                  {article.author && (
                    <span className="news-modal-meta-item">
                      <i className="bi bi-person" aria-hidden="true" />
                      {article.author}
                    </span>
                  )}
                  {article.location && (
                    <span className="news-modal-meta-item">
                      <i
                        className="bi bi-geo-alt"
                        aria-hidden="true"
                      />
                      {article.location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="news-modal-body">
              {loadingContent ? (
                <div className="news-modal-loading">
                  <div
                    className="news-modal-spinner"
                    aria-hidden="true"
                  />
                  <span>Loading article…</span>
                </div>
              ) : hasContent ? (
                contentIsHtml ? (
                  <div
                    className="news-modal-content"
                    dangerouslySetInnerHTML={{
                      __html: article.content,
                    }}
                  />
                ) : (
                  <div className="news-modal-content news-modal-content-plain">
                    {article.content}
                  </div>
                )
              ) : article.excerpt ? (
                <div className="news-modal-content news-modal-content-plain">
                  {article.excerpt}
                </div>
              ) : (
                <p className="news-modal-empty">
                  The full article content is not available yet.
                </p>
              )}

              {article.tags.length > 0 && (
                <div className="news-modal-tags">
                  {article.tags.map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>
              )}

              <div className="news-modal-footer">
                <Link href="/contact" className="news-modal-btn">
                  <span className="news-modal-btn-label">
                    Enquire about this
                  </span>
                  <span className="news-modal-btn-icon">
                    <i
                      className="bi bi-arrow-right"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
                <button
                  type="button"
                  className="news-modal-btn-ghost"
                  onClick={onClose}
                >
                  <span className="news-modal-btn-icon news-modal-btn-icon-left">
                    <i
                      className="bi bi-arrow-left"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="news-modal-btn-label">
                    Back to news
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .news-modal-backdrop {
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
          animation: newsModalFade 0.22s ease;
        }
        @keyframes newsModalFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes newsModalPop {
          from { opacity: 0; transform: translateY(14px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes newsModalSpin {
          to { transform: rotate(360deg); }
        }

        .news-modal {
          position: relative;
          display: flex;
          flex-direction: column;
          width: 100%;
          max-width: 820px;
          max-height: 92vh;
          overflow: hidden;
          background: #ffffff;
          border-radius: 20px;
          box-shadow: 0 30px 70px -20px rgba(7, 24, 46, 0.65);
          animation: newsModalPop 0.26s ease;
        }

        .news-modal-close {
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
          z-index: 8;
        }
        .news-modal-close:hover {
          background: var(--brand-red);
          color: #ffffff;
          transform: rotate(90deg) scale(1.08);
          box-shadow: 0 12px 24px -8px rgba(227, 30, 36, 0.65);
        }
        .news-modal-close:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        /* Floating sticky header */
        .news-modal-floating {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          z-index: 5;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.6rem 3.6rem 0.6rem 1.25rem;
          background: rgba(255, 255, 255, 0.96);
          -webkit-backdrop-filter: blur(12px);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid #eef2f7;
          box-shadow: 0 8px 20px -14px rgba(7, 24, 46, 0.35);
          opacity: 0;
          transform: translateY(-100%);
          pointer-events: none;
          transition: opacity 0.22s ease,
            transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1);
        }
        .news-modal-floating.visible {
          opacity: 1;
          transform: translateY(0);
          pointer-events: auto;
        }
        .news-modal-floating-avatar {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          overflow: hidden;
          flex-shrink: 0;
          background: #eaf2fb;
          border: 2px solid #ffffff;
          box-shadow: 0 6px 14px -6px rgba(7, 24, 46, 0.35);
        }
        .news-modal-floating-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .news-modal-floating-avatar-fallback {
          display: grid;
          place-items: center;
          width: 100%;
          height: 100%;
          background: linear-gradient(135deg, #e8f3ff, #f2faeb);
          color: var(--brand-blue);
          font-size: 1.05rem;
        }
        .news-modal-floating-text {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .news-modal-floating-title {
          display: block;
          font-family: "Sora", "Inter", sans-serif;
          font-size: 0.86rem;
          font-weight: 800;
          color: var(--brand-navy);
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .news-modal-floating-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.3rem 0.85rem;
          font-size: 0.68rem;
          color: var(--muted);
        }
        .news-modal-floating-meta span {
          display: inline-flex;
          align-items: center;
          gap: 0.28rem;
        }
        .news-modal-floating-meta i {
          color: var(--brand-blue);
          font-size: 0.72rem;
        }

        /* Scroll container */
        .news-modal-scroll {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          scrollbar-width: thin;
        }
        .news-modal-scroll::-webkit-scrollbar { width: 8px; }
        .news-modal-scroll::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }

        /* Hero */
        .news-modal-hero { display: block; }
        .news-modal-cover {
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 9;
          max-height: 380px;
          background: #eaf2fb;
          overflow: hidden;
        }
        .news-modal-cover img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .news-modal-cover-fallback {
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
        .news-modal-cover-shade {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to bottom,
            rgba(6, 16, 30, 0) 55%,
            rgba(6, 16, 30, 0.55) 100%
          );
          pointer-events: none;
        }
        .news-modal-badges {
          position: absolute;
          left: 1.1rem;
          bottom: 1rem;
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          z-index: 2;
        }
        .news-modal-cat,
        .news-modal-feat {
          display: inline-flex;
          align-items: center;
          padding: 0.32rem 0.7rem;
          border-radius: 999px;
          color: #ffffff;
          font-size: 0.6rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .news-modal-cat {
          background: rgba(7, 24, 46, 0.85);
          -webkit-backdrop-filter: blur(6px);
          backdrop-filter: blur(6px);
        }
        .news-modal-feat {
          background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
          box-shadow: 0 8px 18px -8px rgba(227, 30, 36, 0.85);
        }

        .news-modal-hero-body {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          padding: 1.5rem clamp(1.25rem, 3vw, 2.25rem) 1.15rem;
          border-bottom: 1px solid #eef2f7;
        }
        .news-modal-title {
          margin: 0;
          font-family: "Sora", "Inter", sans-serif;
          font-size: clamp(1.25rem, 2.6vw, 1.8rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.2;
          color: var(--brand-navy);
        }
        .news-modal-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem 1.25rem;
          font-size: 0.8rem;
          color: var(--muted);
        }
        .news-modal-meta-item {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
        }
        .news-modal-meta-item i {
          color: var(--brand-blue);
          font-size: 0.85rem;
        }

        .news-modal-body {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          padding: clamp(1.15rem, 2.5vw, 1.75rem) clamp(1.25rem, 3vw, 2.25rem) clamp(1.35rem, 3vw, 2.25rem);
        }

        .news-modal-content {
          font-size: 0.95rem;
          line-height: 1.8;
          color: var(--text-soft);
        }
        .news-modal-content-plain { white-space: pre-line; }
        .news-modal-content :global(p) { margin: 0 0 1rem; }
        .news-modal-content :global(p:last-child) { margin-bottom: 0; }
        .news-modal-content :global(h2),
        .news-modal-content :global(h3) {
          font-family: "Sora", "Inter", sans-serif;
          color: var(--brand-navy);
          font-weight: 800;
          letter-spacing: -0.01em;
          margin: 1.5rem 0 0.75rem;
          line-height: 1.3;
        }
        .news-modal-content :global(h2) { font-size: 1.15rem; }
        .news-modal-content :global(h3) { font-size: 1rem; }
        .news-modal-content :global(ul),
        .news-modal-content :global(ol) {
          padding-left: 1.35rem;
          margin: 0 0 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }
        .news-modal-content :global(a) {
          color: var(--brand-blue);
          text-decoration: underline;
        }
        .news-modal-content :global(img) {
          max-width: 100%;
          height: auto;
          border-radius: 12px;
          margin: 0.85rem 0;
        }
        .news-modal-content :global(blockquote) {
          margin: 1rem 0;
          padding: 0.75rem 1rem;
          border-left: 3px solid var(--brand-green);
          background: #f8fafc;
          font-style: italic;
          border-radius: 0 8px 8px 0;
          color: var(--brand-navy);
        }

        .news-modal-loading {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1.5rem 0;
          color: var(--muted);
          font-size: 0.9rem;
        }
        .news-modal-spinner {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          border: 3px solid rgba(30, 122, 209, 0.18);
          border-top-color: var(--brand-blue);
          animation: newsModalSpin 0.85s linear infinite;
        }
        .news-modal-empty {
          margin: 0;
          color: var(--muted);
          font-size: 0.9rem;
          font-style: italic;
        }

        .news-modal-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          padding-top: 0.35rem;
        }
        .news-modal-tags span {
          display: inline-flex;
          padding: 0.24rem 0.6rem;
          border-radius: 999px;
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          color: var(--brand-blue-deep);
          font-size: 0.68rem;
          font-weight: 600;
        }

        /* ---------- Modal buttons — same style as page buttons ---------- */
        .news-modal-footer {
          display: flex;
          flex-wrap: wrap;
          gap: 0.65rem;
          align-items: center;
          padding-top: 1rem;
          border-top: 1px solid #eef2f7;
        }

        .news-modal-btn,
        .news-modal-btn-ghost {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 0.6rem;
          height: 3rem;
          padding: 0 0.5rem 0 1.4rem;
          border-radius: 999px;
          border: 1px solid transparent;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          cursor: pointer;
          text-decoration: none;
          font-family: inherit;
          white-space: nowrap;
          overflow: hidden;
          isolation: isolate;
          transition: transform 0.22s ease, box-shadow 0.22s ease,
            background 0.22s ease, color 0.22s ease,
            border-color 0.22s ease;
        }

        /* Diagonal sheen sweep on hover — same effect as page buttons */
        .news-modal-btn::after,
        .news-modal-btn-ghost::after {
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
        .news-modal-btn:hover::after,
        .news-modal-btn-ghost:hover::after {
          transform: translateX(120%);
        }

        /* Primary — red gradient (Enquire about this) */
        .news-modal-btn {
          background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
          color: #ffffff;
          box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.85);
        }
        .news-modal-btn:hover {
          color: #ffffff;
          transform: translateY(-2px);
          box-shadow: 0 22px 42px -16px rgba(227, 30, 36, 0.95);
        }
        .news-modal-btn:active {
          transform: translateY(0);
        }
        .news-modal-btn:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        /* Ghost — white pill with border (Back to news) */
        .news-modal-btn-ghost {
          padding: 0 1.4rem 0 0.5rem;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          color: var(--brand-navy);
          box-shadow: 0 12px 26px -18px rgba(7, 24, 46, 0.4);
        }
        /* Blue sheen on the white ghost button so it's visible */
        .news-modal-btn-ghost::after {
          background: linear-gradient(
            115deg,
            transparent 30%,
            rgba(30, 122, 209, 0.18) 45%,
            rgba(30, 122, 209, 0.04) 60%,
            transparent 80%
          );
        }
        .news-modal-btn-ghost:hover {
          background: var(--brand-navy);
          border-color: var(--brand-navy);
          color: #ffffff;
          transform: translateY(-2px);
          box-shadow: 0 20px 38px -16px rgba(7, 24, 46, 0.6);
        }
        .news-modal-btn-ghost:active {
          transform: translateY(0);
        }
        .news-modal-btn-ghost:focus-visible {
          outline: 2px solid var(--brand-sky);
          outline-offset: 3px;
        }

        /* Icon bubble — 34px, matching page buttons */
        .news-modal-btn-icon {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.24);
          color: #ffffff;
          font-size: 0.95rem;
          transition: background 0.22s ease, color 0.22s ease,
            transform 0.28s ease;
          flex-shrink: 0;
        }
        .news-modal-btn:hover .news-modal-btn-icon {
          background: rgba(255, 255, 255, 0.4);
          transform: translateX(3px);
        }
        .news-modal-btn-ghost .news-modal-btn-icon {
          background: #f1f5f9;
          color: var(--brand-navy);
        }
        .news-modal-btn-ghost:hover .news-modal-btn-icon {
          background: rgba(255, 255, 255, 0.18);
          color: #ffffff;
        }
        .news-modal-btn-ghost:hover .news-modal-btn-icon-left {
          transform: translateX(-3px);
        }

        .news-modal-btn-label {
          display: inline-block;
          line-height: 1.2;
        }

        @media (max-width: 576px) {
          .news-modal {
            max-height: 95vh;
            border-radius: 16px;
          }
          .news-modal-cover {
            aspect-ratio: 16 / 10;
            max-height: 240px;
          }
          .news-modal-close {
            top: 0.6rem;
            right: 0.6rem;
            width: 38px;
            height: 38px;
          }
          .news-modal-floating {
            padding: 0.55rem 3.2rem 0.55rem 0.9rem;
          }
          .news-modal-floating-avatar {
            width: 36px;
            height: 36px;
          }
          .news-modal-floating-title { font-size: 0.78rem; }
          .news-modal-badges {
            left: 0.75rem;
            bottom: 0.75rem;
          }
          .news-modal-hero-body {
            padding: 1rem 1rem 0.85rem;
          }
          .news-modal-body {
            padding: 1rem 1rem 1.35rem;
          }
          .news-modal-footer {
            flex-direction: column;
            align-items: stretch;
          }
          .news-modal-btn,
          .news-modal-btn-ghost {
            width: 100%;
            justify-content: center;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .news-modal-backdrop,
          .news-modal { animation: none; }
          .news-modal-spinner { animation-duration: 1.5s; }
          .news-modal-close,
          .news-modal-btn,
          .news-modal-btn-ghost,
          .news-modal-btn-icon,
          .news-modal-floating,
          .news-modal-btn::after,
          .news-modal-btn-ghost::after { transition: none; }
        }
      `}</style>
    </>
  );

  return createPortal(content, document.body);
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function NewsPage() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");

  const [deepLinkId] = useState<number | null>(() =>
    readDeepLinkArticleId()
  );
  const [manualId, setManualId] = useState<number | null>(null);
  const [deepLinkDismissed, setDeepLinkDismissed] = useState(false);

  const [detailsById, setDetailsById] = useState<
    Record<number, NewsItem | null>
  >({});

  const inflightRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const raw: unknown = await apiFetch("/api/public/news/");
        if (cancelled) return;

        let list: BackendNews[] = [];
        if (Array.isArray(raw)) {
          list = raw as BackendNews[];
        } else if (raw && typeof raw === "object") {
          const results = (raw as { results?: unknown }).results;
          if (Array.isArray(results)) {
            list = results as BackendNews[];
          }
        }
        setNews(list.map(parseNews));
      } catch (err) {
        if (!cancelled) {
          setNews([]);
          setError(
            err instanceof Error ? err.message : "Could not load news."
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

  const selectedId: number | null =
    manualId !== null
      ? manualId
      : deepLinkDismissed
      ? null
      : deepLinkId;

  const selectedArticle = useMemo<NewsItem | null>(() => {
    if (selectedId === null) return null;
    return news.find((n) => n.id === selectedId) ?? null;
  }, [selectedId, news]);

  const selectedDetailValue =
    selectedId !== null ? detailsById[selectedId] : undefined;

  const selectedArticleFull: NewsItem | null = useMemo(() => {
    if (!selectedArticle) return null;
    if (selectedDetailValue && typeof selectedDetailValue === "object") {
      return selectedDetailValue;
    }
    return selectedArticle;
  }, [selectedArticle, selectedDetailValue]);

  const loadingSelectedDetail =
    selectedId !== null && selectedDetailValue === undefined;

  useEffect(() => {
    if (selectedId === null) return;
    if (selectedId in detailsById) return;
    if (inflightRef.current.has(selectedId)) return;

    const id = selectedId;
    inflightRef.current.add(id);

    (async () => {
      try {
        const raw: unknown = await apiFetch(
          `/api/public/news/${id}/`
        );
        if (raw && typeof raw === "object") {
          const detail = parseNews(raw as BackendNews);
          setDetailsById((prev) => ({ ...prev, [id]: detail }));
        } else {
          setDetailsById((prev) => ({ ...prev, [id]: null }));
        }
      } catch {
        setDetailsById((prev) => ({ ...prev, [id]: null }));
      } finally {
        inflightRef.current.delete(id);
      }
    })();
  }, [selectedId, detailsById]);

  const closeModal = useCallback(() => {
    setManualId(null);
    setDeepLinkDismissed(true);

    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    let changed = false;

    if (url.searchParams.has("article")) {
      url.searchParams.delete("article");
      changed = true;
    }
    if (/^#article-\d+$/.test(url.hash)) {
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

  const openArticle = (n: NewsItem) => {
    setDeepLinkDismissed(false);
    setManualId(n.id);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("article", String(n.id));
      window.history.replaceState(
        {},
        "",
        url.pathname + (url.search || "") + (url.hash || "")
      );
    }
  };

  const categories = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; count: number }
    >();
    news.forEach((n) => {
      const key = n.category || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: n.categoryLabel || "News",
          count: 1,
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [news]);

  const effectiveCategory =
    activeCategory === "all" ||
    categories.some((c) => c.key === activeCategory)
      ? activeCategory
      : "all";

  const visible = useMemo(() => {
    const base = [...news].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      const da = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const db = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return db - da;
    });

    const byCat =
      effectiveCategory === "all"
        ? base
        : base.filter((n) => (n.category || "other") === effectiveCategory);

    const q = query.trim().toLowerCase();
    if (!q) return byCat;

    return byCat.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.excerpt.toLowerCase().includes(q) ||
        n.author.toLowerCase().includes(q) ||
        n.location.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [news, effectiveCategory, query]);

  const totalCount = news.length;
  const featuredCount = useMemo(
    () => news.filter((n) => n.featured).length,
    [news]
  );
  const latestYear = useMemo(() => {
    let max: number | null = null;
    for (const n of news) {
      const raw = n.publishedAt || n.eventDate;
      if (!raw) continue;
      const m = /^(\d{4})/.exec(raw);
      if (!m) continue;
      const y = Number(m[1]);
      if (Number.isFinite(y) && (max === null || y > max)) max = y;
    }
    return max;
  }, [news]);

  const heroImages = useMemo<string[]>(() => {
    const featuredCovers = news
      .filter((n) => n.featured && n.coverImage)
      .map((n) => n.coverImage as string);
    if (featuredCovers.length > 0) return featuredCovers.slice(0, 4);

    const anyCovers = news
      .map((n) => n.coverImage)
      .filter((c): c is string => Boolean(c));
    if (anyCovers.length > 0) return anyCovers.slice(0, 4);

    return HERO_FALLBACKS;
  }, [news]);

  return (
    <>
      <PageHero
        badge="News & Activities"
        title="Stories, updates and activities."
        subtitle="What our teams are doing in the field, in the office and with partners across Malawi — latest news, events and announcements."
        images={heroImages}
        size="compact"
      >
        <Link href="/contact" className="news-btn-invert">
          <span className="news-btn-label">Talk to our team</span>
          <span className="news-btn-icon">
            <i className="bi bi-arrow-up-right" aria-hidden="true" />
          </span>
        </Link>
        <a href="#news-list" className="news-btn-invert-outline">
          <span className="news-btn-label">Browse articles</span>
          <span className="news-btn-icon">
            <i className="bi bi-arrow-down" aria-hidden="true" />
          </span>
        </a>
      </PageHero>

      <section id="news-list" className="news-section">
        <div className="news-container">
          {!loading && totalCount > 0 && (
            <div className="news-stats">
              <div className="news-stat">
                <span className="news-stat-num">{totalCount}</span>
                <span className="news-stat-label">
                  {totalCount === 1 ? "Article" : "Articles"}
                </span>
              </div>
              <div className="news-stat">
                <span className="news-stat-num">{featuredCount}</span>
                <span className="news-stat-label">Featured</span>
              </div>
              <div className="news-stat">
                <span className="news-stat-num">
                  {latestYear ?? "—"}
                </span>
                <span className="news-stat-label">Latest year</span>
              </div>
            </div>
          )}

          <div className="news-head">
            <span className="news-kicker">Latest updates</span>
            <h2 className="news-title">What&apos;s new at IKI</h2>
            <p className="news-lead">
              Field updates, research milestones, announcements and partner
              news — click any article to read it in full.
            </p>
          </div>

          {loading ? (
            <div className="news-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="news-card news-skel">
                  <div className="news-card-cover" />
                  <div className="news-card-body">
                    <div className="news-skel-bar" />
                    <div className="news-skel-bar short" />
                    <div className="news-skel-bar" />
                  </div>
                </div>
              ))}
            </div>
          ) : news.length === 0 ? (
            <div className="news-empty">
              <span className="news-empty-icon" aria-hidden="true">
                <i className="bi bi-newspaper" />
              </span>
              <h3 className="news-empty-title">No news yet</h3>
              <p className="news-empty-text">
                {error
                  ? `We couldn't reach the server (${error}). Please try again shortly.`
                  : "Our team hasn't published any updates yet. New articles, announcements and field stories will appear here as soon as they're released."}
              </p>
              <div className="news-empty-actions">
                <Link href="/contact" className="news-btn-primary">
                  <span className="news-btn-label">Talk to our team</span>
                  <span className="news-btn-icon">
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </span>
                </Link>
                <Link
                  href="/research-projects"
                  className="news-empty-link"
                >
                  <span>Browse our projects</span>
                  <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="news-toolbar">
                <div className="news-filters">
                  <button
                    type="button"
                    className={`news-filter ${
                      effectiveCategory === "all" ? "is-active" : ""
                    }`}
                    onClick={() => setActiveCategory("all")}
                  >
                    All
                    <span className="news-filter-count">{totalCount}</span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      className={`news-filter ${
                        effectiveCategory === cat.key ? "is-active" : ""
                      }`}
                      onClick={() => setActiveCategory(cat.key)}
                    >
                      {cat.label}
                      <span className="news-filter-count">
                        {cat.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="news-search">
                  <i className="bi bi-search" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search news, authors, tags..."
                    aria-label="Search news"
                  />
                </div>
              </div>

              {error && (
                <p className="news-note">
                  Showing what we could load — backend note: {error}
                </p>
              )}

              {visible.length === 0 ? (
                <div className="news-empty news-empty--filter">
                  <span className="news-empty-icon" aria-hidden="true">
                    <i className="bi bi-search" />
                  </span>
                  <h3 className="news-empty-title">
                    No matching articles
                  </h3>
                  <p className="news-empty-text">
                    Try a different keyword or pick another category filter.
                  </p>
                </div>
              ) : (
                <div className="news-grid">
                  {visible.map((n) => {
                    const dateLabel = formatDate(
                      n.publishedAt || n.eventDate
                    );
                    return (
                      <button
                        key={n.id}
                        type="button"
                        className="news-card"
                        onClick={() => openArticle(n)}
                        aria-label={`Read article: ${n.title}`}
                      >
                        <div className="news-card-cover">
                          {n.coverImage ? (
                            <img
                              src={n.coverImage}
                              alt={n.title}
                              loading="lazy"
                            />
                          ) : (
                            <div className="news-cover-fallback">
                              <i
                                className="bi bi-newspaper"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          <span className="news-cat-pill">
                            {n.categoryLabel}
                          </span>

                          {n.featured && (
                            <span className="news-featured-pill">
                              Featured
                            </span>
                          )}

                          <div className="news-cover-overlay">
                            <span className="news-cover-btn">
                              <span className="news-cover-btn-icon">
                                <i
                                  className="bi bi-eye-fill"
                                  aria-hidden="true"
                                />
                              </span>
                              <span>Read article</span>
                            </span>
                          </div>
                        </div>

                        <div className="news-card-body">
                          {dateLabel && (
                            <span className="news-card-date">
                              <i
                                className="bi bi-calendar3"
                                aria-hidden="true"
                              />
                              {dateLabel}
                            </span>
                          )}

                          <h3 className="news-card-title">{n.title}</h3>

                          {n.excerpt && (
                            <p className="news-card-excerpt">
                              {n.excerpt}
                            </p>
                          )}

                          <div className="news-card-meta">
                            {n.author && (
                              <span className="news-card-meta-item">
                                <i
                                  className="bi bi-person"
                                  aria-hidden="true"
                                />
                                {n.author}
                              </span>
                            )}
                            {n.location && (
                              <span className="news-card-meta-item">
                                <i
                                  className="bi bi-geo-alt"
                                  aria-hidden="true"
                                />
                                {n.location}
                              </span>
                            )}
                          </div>

                          <span className="news-card-more">
                            <span className="news-card-more-label">
                              Read more
                            </span>
                            <span className="news-card-more-icon">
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

          {!loading && news.length > 0 && (
            <div className="news-cta">
              <div className="news-cta-text">
                <span className="news-cta-icon" aria-hidden="true">
                  <i className="bi bi-megaphone-fill" />
                </span>
                <div className="news-cta-copy">
                  <strong>Have a story to share?</strong>
                  <span className="news-cta-sub">
                    Partner news, a project milestone or a community
                    story — let us know.
                  </span>
                </div>
              </div>
              <Link href="/contact" className="news-btn-primary">
                <span className="news-btn-label">Get in touch</span>
                <span className="news-btn-icon">
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {selectedArticleFull && (
        <ArticleModal
          key={selectedArticleFull.id}
          article={selectedArticleFull}
          loadingContent={loadingSelectedDetail}
          onClose={closeModal}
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
.news-section {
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
.news-section *,
.news-section *::before,
.news-section *::after { box-sizing: border-box; }
.news-section img { max-width: 100%; display: block; }
.news-section a { text-decoration: none; }

.news-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .news-container { max-width: 540px; } }
@media (min-width: 768px)  { .news-container { max-width: 720px; } }
@media (min-width: 992px)  { .news-container { max-width: 960px; } }
@media (min-width: 1200px) { .news-container { max-width: 1140px; } }
@media (min-width: 1400px) { .news-container { max-width: 1320px; } }

.news-btn-invert,
.news-btn-invert-outline,
.news-btn-primary {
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

.news-btn-invert::after,
.news-btn-invert-outline::after,
.news-btn-primary::after {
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
.news-btn-invert:hover::after,
.news-btn-invert-outline:hover::after,
.news-btn-primary:hover::after {
  transform: translateX(120%);
}

.news-btn-label {
  display: inline-block;
  line-height: 1.2;
}

.news-btn-icon {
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

.news-btn-invert {
  background: #ffffff;
  color: var(--brand-navy);
  box-shadow: 0 14px 30px -14px rgba(0, 0, 0, 0.55);
}
.news-btn-invert .news-btn-icon {
  background: var(--brand-navy);
  color: #ffffff;
}
.news-btn-invert:hover {
  background: #ffffff;
  color: var(--brand-navy);
  transform: translateY(-2px);
  box-shadow: 0 20px 40px -14px rgba(0, 0, 0, 0.65);
}
.news-btn-invert:hover .news-btn-icon {
  background: var(--brand-red);
  transform: translate(2px, -2px) rotate(0deg);
}
.news-btn-invert:active { transform: translateY(0); }
.news-btn-invert:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
}

.news-btn-invert-outline {
  background: rgba(255, 255, 255, 0.10);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.42);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.news-btn-invert-outline .news-btn-icon {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.news-btn-invert-outline:hover {
  background: var(--brand-sky);
  border-color: var(--brand-sky);
  color: var(--brand-navy);
  transform: translateY(-2px);
  box-shadow: 0 16px 32px -14px rgba(111, 195, 240, 0.55);
}
.news-btn-invert-outline:hover .news-btn-icon {
  background: var(--brand-navy);
  color: #ffffff;
  transform: translateY(2px);
}
.news-btn-invert-outline:active { transform: translateY(0); }
.news-btn-invert-outline:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
}

.news-btn-primary {
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  color: #ffffff;
  box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.85);
}
.news-btn-primary .news-btn-icon {
  background: rgba(255, 255, 255, 0.24);
  color: #ffffff;
}
.news-btn-primary:hover {
  color: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 22px 42px -16px rgba(227, 30, 36, 0.95);
}
.news-btn-primary:hover .news-btn-icon {
  background: rgba(255, 255, 255, 0.38);
  transform: translateX(3px);
}
.news-btn-primary:active { transform: translateY(0); }
.news-btn-primary:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

.news-stats {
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
.news-stat {
  text-align: center;
  padding: 0.5rem 0;
}
.news-stat-num {
  display: block;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
}
.news-stat-label {
  display: block;
  margin-top: 0.35rem;
  font-size: 0.78rem;
  font-weight: 500;
  opacity: 0.9;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.news-head { margin-bottom: 2rem; }
.news-kicker {
  display: inline-flex;
  align-items: center;
  padding: 0.38rem 0.85rem;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--brand-navy) 0%, var(--brand-blue) 100%);
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  margin-bottom: 0.9rem;
  box-shadow: 0 6px 16px -6px rgba(7, 24, 46, 0.45);
}
.news-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 3vw, 2.4rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--brand-navy);
  margin: 0 0 0.75rem;
  line-height: 1.15;
}
.news-lead {
  font-size: 1rem;
  line-height: 1.75;
  color: var(--muted);
  margin: 0;
  max-width: 56ch;
}

.news-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.75rem;
}
.news-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.news-filter {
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
.news-filter::before {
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
.news-filter:hover {
  border-color: var(--brand-blue);
  color: var(--brand-navy);
  transform: translateY(-1px);
  box-shadow: 0 10px 22px -12px rgba(30, 122, 209, 0.45);
}
.news-filter:hover::before { transform: translateX(120%); }
.news-filter:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 2px;
}
.news-filter.is-active {
  background: linear-gradient(135deg, var(--brand-navy), var(--brand-blue));
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 10px 24px -12px rgba(7, 24, 46, 0.55);
}
.news-filter.is-active:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px -12px rgba(7, 24, 46, 0.65);
}

.news-filter-count {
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
.news-filter.is-active .news-filter-count {
  background: rgba(255, 255, 255, 0.22);
}
.news-filter:hover .news-filter-count {
  background: rgba(30, 122, 209, 0.14);
  color: var(--brand-blue);
}
.news-filter.is-active:hover .news-filter-count {
  background: rgba(255, 255, 255, 0.32);
  color: #ffffff;
}

.news-search {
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
.news-search:focus-within {
  border-color: var(--brand-blue);
  box-shadow: 0 0 0 3px rgba(30, 122, 209, 0.14);
}
.news-search i {
  color: var(--muted);
  font-size: 0.9rem;
  transition: color 0.18s ease;
}
.news-search:focus-within i { color: var(--brand-blue); }
.news-search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 0.85rem;
  color: var(--text);
  width: 100%;
  font-family: inherit;
}

.news-note {
  font-size: 0.8rem;
  color: #92400e;
  background: #fef3c7;
  border: 1px solid #fde68a;
  padding: 0.65rem 0.9rem;
  border-radius: 10px;
  margin: 0 0 1rem;
}

.news-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gap);
  align-items: stretch;
}

.news-card {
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
.news-card::after {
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
.news-card:hover {
  transform: translateY(-6px);
  border-color: rgba(30, 122, 209, 0.5);
  box-shadow: 0 28px 52px -22px rgba(7, 24, 46, 0.45);
}
.news-card:hover::after { opacity: 1; }
.news-card:focus-visible {
  outline: 3px solid var(--brand-sky);
  outline-offset: 4px;
}
.news-card:active { transform: translateY(-2px); }

.news-card-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #eaf2fb;
}
.news-card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.65s cubic-bezier(0.22, 0.61, 0.36, 1),
    filter 0.35s ease;
}
.news-card:hover .news-card-cover img {
  transform: scale(1.08);
  filter: brightness(0.95) saturate(1.08);
}

.news-cover-fallback {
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
.news-card:hover .news-cover-fallback { transform: scale(1.08); }

.news-cat-pill {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: rgba(7, 24, 46, 0.88);
  color: #ffffff;
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  max-width: 65%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  z-index: 2;
}
.news-featured-pill {
  position: absolute;
  top: 12px;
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

.news-cover-overlay {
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
.news-card:hover .news-cover-overlay,
.news-card:focus-visible .news-cover-overlay { opacity: 1; }

.news-cover-btn {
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
.news-card:hover .news-cover-btn,
.news-card:focus-visible .news-cover-btn {
  transform: translateY(0) scale(1);
}
.news-cover-btn-icon {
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
.news-card:hover .news-cover-btn-icon {
  background: var(--brand-red);
  transform: scale(1.1);
}

.news-card-body {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 1.15rem 1.25rem 1.25rem;
  flex: 1;
  position: relative;
  z-index: 2;
}

.news-card-date {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--brand-red);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.news-card-date i { font-size: 0.75rem; }

.news-card-title {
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
.news-card:hover .news-card-title { color: var(--brand-blue); }

.news-card-excerpt {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.65;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.news-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 0.85rem;
  font-size: 0.72rem;
  color: var(--muted);
  margin-top: auto;
  padding-top: 0.4rem;
}
.news-card-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.news-card-meta-item i {
  color: var(--brand-blue);
  font-size: 0.78rem;
}

.news-card-more {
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
.news-card-more-label {
  display: inline-block;
  line-height: 1.2;
  transition: letter-spacing 0.22s ease;
}
.news-card-more-icon {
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
.news-card:hover .news-card-more { color: var(--brand-red); }
.news-card:hover .news-card-more-label { letter-spacing: 0.04em; }
.news-card:hover .news-card-more-icon {
  background: var(--brand-red);
  color: #ffffff;
  transform: translateX(4px);
}

.news-skel {
  pointer-events: none;
  opacity: 0.55;
}
.news-skel .news-card-cover { background: #e2e8f0; }
.news-skel-bar {
  width: 85%;
  height: 0.9rem;
  background: #e2e8f0;
  border-radius: 4px;
}
.news-skel-bar.short { width: 55%; }

.news-empty {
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
.news-empty--filter {
  padding: 2.25rem 1.25rem;
  margin-bottom: 0;
}
.news-empty-icon {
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
.news-empty-title {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.15rem, 2vw, 1.45rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--brand-navy);
  line-height: 1.3;
}
.news-empty-text {
  margin: 0;
  max-width: 56ch;
  font-size: 0.9rem;
  line-height: 1.72;
  color: var(--muted);
}
.news-empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  margin-top: 0.65rem;
}
.news-empty-link {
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
.news-empty-link::after {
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
.news-empty-link i {
  font-size: 0.85rem;
  transition: transform 0.24s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.news-empty-link:hover { color: var(--brand-red); }
.news-empty-link:hover::after { transform: scaleX(1); }
.news-empty-link:hover i { transform: translate(3px, -3px); }
.news-empty-link:focus-visible {
  outline: 2px solid var(--brand-sky);
  outline-offset: 3px;
  border-radius: 3px;
}

.news-cta {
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
.news-cta::before {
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
.news-cta-text {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
  position: relative;
}
.news-cta-icon {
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
.news-cta-copy strong {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.25;
  color: #ffffff;
}
.news-cta-sub {
  display: block;
  margin-top: 2px;
  font-size: 0.85rem;
  opacity: 0.92;
  line-height: 1.45;
}
.news-cta .news-btn-primary {
  position: relative;
  z-index: 1;
}

@media (max-width: 992px) {
  .news-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 576px) {
  .news-stats {
    grid-template-columns: 1fr;
    gap: 0.25rem;
  }
  .news-stat {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.5rem;
  }
  .news-grid { grid-template-columns: 1fr; }
  .news-cta {
    flex-direction: column;
    align-items: stretch;
  }
  .news-cta .news-btn-primary {
    width: 100%;
    justify-content: center;
  }
  .news-empty-icon {
    width: 72px;
    height: 72px;
    font-size: 2rem;
  }
  .news-empty-actions .news-btn-primary {
    width: 100%;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .news-section *,
  .news-section *::before,
  .news-section *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;