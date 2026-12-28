"use client";

import { useEffect, useMemo, useState } from "react";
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

type BackendNewsletter = {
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

type Newsletter = {
  id: number;
  title: string;
  issueNumber: string;
  summary: string;
  content: string;
  fileUrl: string | null;
  fileName: string | null;
  downloadUrl: string | null;
  externalUrl: string;
  coverImage: string | null;
  publishedAt: string | null;
  featured: boolean;
  displayOrder: number;
  tags: string[];
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/* Parse                                                              */
/* ------------------------------------------------------------------ */

function parseNewsletter(raw: BackendNewsletter): Newsletter {
  const tags = String(raw.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    id: raw.id,
    title: raw.title || "Newsletter",
    issueNumber: raw.issue_number || "",
    summary: raw.summary || "",
    content: raw.content || "",
    fileUrl: raw.file_url ? mediaUrl(raw.file_url) : null,
    fileName: raw.file_name || null,
    downloadUrl: raw.download_url ? mediaUrl(raw.download_url) : null,
    externalUrl: raw.external_url || "",
    coverImage: raw.cover_image ? mediaUrl(raw.cover_image) : null,
    publishedAt: raw.published_at,
    featured: Boolean(raw.featured),
    displayOrder: raw.display_order ?? 0,
    tags,
    createdAt: raw.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                      */
/* ------------------------------------------------------------------ */

function formatDateLabel(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function sanitizeFilename(title: string): string {
  const base = (title || "newsletter")
    .replace(/[^\w\s.-]/g, "")
    .replace(/\s+/g, "_")
    .trim();
  return (base || "newsletter") + ".pdf";
}

function extractYear(value: string | null): number | null {
  if (!value) return null;
  const match = /^(\d{4})/.exec(value);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) ? n : null;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function NewslettersPage() {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [onlyFeatured, setOnlyFeatured] = useState(false);

  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [downloadedIds, setDownloadedIds] = useState<
    Record<number, boolean>
  >({});
  const [downloadErrorId, setDownloadErrorId] = useState<number | null>(
    null
  );

  /* ---------- fetch newsletters ---------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const raw: unknown = await apiFetch("/api/public/newsletters/");
        if (cancelled) return;

        let list: BackendNewsletter[] = [];
        if (Array.isArray(raw)) {
          list = raw as BackendNewsletter[];
        } else if (raw && typeof raw === "object") {
          const results = (raw as { results?: unknown }).results;
          if (Array.isArray(results)) {
            list = results as BackendNewsletter[];
          }
        }

        /* No fallback — an empty list is a real state and shows
           the "No newsletters yet" message below. */
        setNewsletters(list.map(parseNewsletter));
      } catch (err) {
        if (!cancelled) {
          setNewsletters([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load newsletters."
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

  /* ---------- download handler ---------- */
  const handleDownload = async (n: Newsletter) => {
    if (downloadingId === n.id) return;

    const url = n.downloadUrl || n.fileUrl;
    if (!url) return;

    setDownloadingId(n.id);
    setDownloadErrorId(null);

    try {
      /* Do NOT send `Accept: application/octet-stream` — DRF's content
         negotiation rejects unknown types with 406 before the view runs.
         The browser's default `Accept: * / *` is accepted and the view
         returns a `FileResponse`, bypassing DRF rendering. */
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Download failed (${response.status})`);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = n.fileName || sanitizeFilename(n.title);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      setDownloadedIds((prev) => ({ ...prev, [n.id]: true }));
      window.setTimeout(() => {
        setDownloadedIds((prev) => {
          const next = { ...prev };
          delete next[n.id];
          return next;
        });
      }, 2600);
    } catch (err) {
      console.error("Newsletter download error:", err);
      setDownloadErrorId(n.id);
      window.setTimeout(() => {
        setDownloadErrorId((curr) => (curr === n.id ? null : curr));
      }, 3200);
    } finally {
      setDownloadingId((curr) => (curr === n.id ? null : curr));
    }
  };

  /* ---------- derived data ---------- */
  const ordered = useMemo(() => {
    return [...newsletters].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      const da = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const db = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return db - da;
    });
  }, [newsletters]);

  const visible = useMemo(() => {
    let base = ordered;
    if (onlyFeatured) base = base.filter((n) => n.featured);

    const q = query.trim().toLowerCase();
    if (!q) return base;

    return base.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.issueNumber.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [ordered, onlyFeatured, query]);

  const totalCount = newsletters.length;
  const featuredCount = useMemo(
    () => newsletters.filter((n) => n.featured).length,
    [newsletters]
  );
  const latestYear = useMemo(() => {
    let max: number | null = null;
    for (const n of newsletters) {
      const y = extractYear(n.publishedAt);
      if (y !== null && (max === null || y > max)) max = y;
    }
    return max;
  }, [newsletters]);

  /* Hero images — featured covers first, fall back to static pool */
  const heroImages = useMemo<string[]>(() => {
    const featuredCovers = ordered
      .filter((n) => n.featured && n.coverImage)
      .map((n) => n.coverImage as string);
    if (featuredCovers.length > 0) return featuredCovers.slice(0, 4);

    const anyCovers = ordered
      .map((n) => n.coverImage)
      .filter((c): c is string => Boolean(c));
    if (anyCovers.length > 0) return anyCovers.slice(0, 4);

    return HERO_FALLBACKS;
  }, [ordered]);

  return (
    <main className="nl-page">
      <PageHero
        badge="Newsletters"
        title="News, updates and field stories."
        subtitle="Download our periodic bulletins — research updates, project news and community stories from across Malawi."
        images={heroImages}
        size="compact"
      >
        <Link href="/contact" className="nl-btn-invert">
          Talk to our team
          <i className="bi bi-arrow-up-right" />
        </Link>
        <a href="#newsletters-list" className="nl-btn-invert-outline">
          Browse newsletters
          <i className="bi bi-arrow-down" />
        </a>
      </PageHero>

      <section id="newsletters-list" className="nl-section">
        <div className="nl-container">
          {/* Stats */}
          {!loading && totalCount > 0 && (
            <div className="nl-stats">
              <div className="nl-stat">
                <span className="nl-stat-num">{totalCount}</span>
                <span className="nl-stat-label">
                  {totalCount === 1 ? "Newsletter" : "Newsletters"}
                </span>
              </div>
              <div className="nl-stat">
                <span className="nl-stat-num">{featuredCount}</span>
                <span className="nl-stat-label">Featured</span>
              </div>
              <div className="nl-stat">
                <span className="nl-stat-num">
                  {latestYear ?? "—"}
                </span>
                <span className="nl-stat-label">Latest year</span>
              </div>
            </div>
          )}

          {/* Head */}
          <div className="nl-head">
            <span className="nl-kicker">Bulletins</span>
            <h2 className="nl-title">Stay in the loop</h2>
            <p className="nl-lead">
              Every issue is available as a PDF download. Browse by keyword
              or filter to featured editions.
            </p>
          </div>

          {/* Loading skeletons */}
          {loading ? (
            <div className="nl-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="nl-card nl-skel">
                  <div className="nl-card-cover" />
                  <div className="nl-card-body">
                    <div className="nl-skel-bar" />
                    <div className="nl-skel-bar short" />
                    <div className="nl-skel-bar" />
                  </div>
                </div>
              ))}
            </div>
          ) : newsletters.length === 0 ? (
            /* Empty state — nothing in the backend */
            <div className="nl-empty">
              <span className="nl-empty-icon" aria-hidden="true">
                <i className="bi bi-envelope-paper" />
              </span>
              <h3 className="nl-empty-title">No newsletters yet</h3>
              <p className="nl-empty-text">
                {error
                  ? `We couldn't reach the server (${error}). Please try again shortly.`
                  : "Our team hasn't published any newsletters yet. New issues will appear here as soon as they're released — subscribe to be notified."}
              </p>
              <div className="nl-empty-actions">
                <Link href="/contact" className="nl-btn-primary">
                  Subscribe / contact us
                  <i className="bi bi-arrow-right ms-1" />
                </Link>
                <Link
                  href="/news-activities"
                  className="nl-empty-link"
                >
                  Read latest news
                  <i className="bi bi-arrow-up-right" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="nl-toolbar">
                <div className="nl-filters">
                  <button
                    type="button"
                    className={`nl-filter ${
                      !onlyFeatured ? "is-active" : ""
                    }`}
                    onClick={() => {
                      setOnlyFeatured(false);
                      setExpandedId(null);
                    }}
                  >
                    All issues
                    <span className="nl-filter-count">{totalCount}</span>
                  </button>
                  <button
                    type="button"
                    className={`nl-filter ${
                      onlyFeatured ? "is-active" : ""
                    }`}
                    onClick={() => {
                      setOnlyFeatured(true);
                      setExpandedId(null);
                    }}
                    disabled={featuredCount === 0}
                  >
                    Featured
                    <span className="nl-filter-count">
                      {featuredCount}
                    </span>
                  </button>
                </div>

                <div className="nl-search">
                  <i className="bi bi-search" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search newsletters, issues, tags..."
                    aria-label="Search newsletters"
                  />
                </div>
              </div>

              {error && (
                <p className="nl-note">
                  Showing what we could load — backend note: {error}
                </p>
              )}

              {/* Grid */}
              {visible.length === 0 ? (
                <div className="nl-empty nl-empty--filter">
                  <span className="nl-empty-icon" aria-hidden="true">
                    <i className="bi bi-search" />
                  </span>
                  <h3 className="nl-empty-title">
                    No matching newsletters
                  </h3>
                  <p className="nl-empty-text">
                    Try a different keyword or clear the featured filter.
                  </p>
                </div>
              ) : (
                <div className="nl-grid">
                  {visible.map((n) => {
                    const hasDownload = Boolean(
                      n.downloadUrl || n.fileUrl
                    );
                    const isDownloading = downloadingId === n.id;
                    const isDownloaded =
                      downloadedIds[n.id] === true;
                    const hasError = downloadErrorId === n.id;
                    const canExpand =
                      n.content.length > 220 ||
                      n.content.split(/\n/).length > 2;
                    const isExpanded = expandedId === n.id;
                    const year = extractYear(n.publishedAt);

                    return (
                      <article className="nl-card" key={n.id}>
                        {/* Cover */}
                        <div className="nl-card-cover">
                          {n.coverImage ? (
                            <img
                              src={n.coverImage}
                              alt={n.title}
                              loading="lazy"
                            />
                          ) : (
                            <div className="nl-cover-fallback">
                              <i
                                className="bi bi-envelope-paper"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          {n.issueNumber && (
                            <span className="nl-issue-pill">
                              {n.issueNumber}
                            </span>
                          )}

                          {n.featured && (
                            <span className="nl-featured-pill">
                              Featured
                            </span>
                          )}

                          {year && (
                            <span className="nl-year-pill">{year}</span>
                          )}
                        </div>

                        {/* Body */}
                        <div className="nl-card-body">
                          <h3 className="nl-card-title">{n.title}</h3>

                          {n.publishedAt && (
                            <p className="nl-card-date">
                              <i
                                className="bi bi-calendar3"
                                aria-hidden="true"
                              />
                              {formatDateLabel(n.publishedAt)}
                            </p>
                          )}

                          {n.summary && (
                            <p className="nl-summary">{n.summary}</p>
                          )}

                          {n.content && (
                            <>
                              <div
                                className={`nl-content ${
                                  isExpanded ? "is-expanded" : ""
                                }`}
                              >
                                {n.content}
                              </div>
                              {canExpand && (
                                <button
                                  type="button"
                                  className="nl-expand"
                                  aria-expanded={isExpanded}
                                  onClick={() =>
                                    setExpandedId((prev) =>
                                      prev === n.id ? null : n.id
                                    )
                                  }
                                >
                                  {isExpanded
                                    ? "Show less"
                                    : "Show more"}
                                  <i
                                    className="bi bi-chevron-down"
                                    aria-hidden="true"
                                  />
                                </button>
                              )}
                            </>
                          )}

                          {n.tags.length > 0 && (
                            <div className="nl-tags">
                              {n.tags.slice(0, 6).map((tag) => (
                                <span key={tag}>#{tag}</span>
                              ))}
                            </div>
                          )}

                          {/* Actions */}
                          <div className="nl-actions">
                            {hasDownload && (
                              <button
                                type="button"
                                className={`nl-dl-btn ${
                                  isDownloading
                                    ? "is-downloading"
                                    : isDownloaded
                                    ? "is-downloaded"
                                    : hasError
                                    ? "is-error"
                                    : ""
                                }`}
                                onClick={() => handleDownload(n)}
                                disabled={isDownloading}
                                aria-label={
                                  isDownloading
                                    ? "Downloading…"
                                    : isDownloaded
                                    ? "Downloaded"
                                    : hasError
                                    ? "Download failed"
                                    : `Download ${n.title}`
                                }
                              >
                                <i
                                  className={`bi ${
                                    isDownloaded
                                      ? "bi-check2"
                                      : hasError
                                      ? "bi-exclamation-circle"
                                      : "bi-download"
                                  } nl-dl-icon`}
                                  aria-hidden="true"
                                />
                                <span className="nl-dl-label">
                                  {isDownloading
                                    ? "Downloading…"
                                    : isDownloaded
                                    ? "Downloaded"
                                    : hasError
                                    ? "Try again"
                                    : "Download PDF"}
                                </span>
                              </button>
                            )}

                            {n.externalUrl && (
                              <a
                                href={n.externalUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="nl-ext-link"
                              >
                                Read online
                                <i
                                  className="bi bi-box-arrow-up-right"
                                  aria-hidden="true"
                                />
                              </a>
                            )}

                            {!hasDownload && !n.externalUrl && (
                              <span className="nl-no-file">
                                <i
                                  className="bi bi-clock-history"
                                  aria-hidden="true"
                                />
                                File coming soon
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* CTA — hidden when empty so the empty state stands alone */}
          {!loading && newsletters.length > 0 && (
            <div className="nl-cta">
              <div className="nl-cta-text">
                <span className="nl-cta-icon" aria-hidden="true">
                  <i className="bi bi-envelope-paper-fill" />
                </span>
                <div className="nl-cta-copy">
                  <strong>Want to be on the mailing list?</strong>
                  <span className="nl-cta-sub">
                    Subscribe to receive new newsletters and field stories
                    straight to your inbox.
                  </span>
                </div>
              </div>
              <Link href="/contact" className="nl-btn-primary">
                Subscribe
                <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Static CSS — no backticks, no template expressions                 */
/*                                                                    */
/* Container mirrors the site header (.navbar-iki-inner) exactly so   */
/* the page content lines up with the header edge-to-edge.            */
/* ------------------------------------------------------------------ */

const PAGE_CSS = `
.nl-page {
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
  overflow-x: hidden;
  line-height: 1.65;
  color-scheme: light;
}
.nl-page *,
.nl-page *::before,
.nl-page *::after { box-sizing: border-box; }
.nl-page img { max-width: 100%; display: block; }
.nl-page a { text-decoration: none; }

/* ---------- CONTAINER — matches the site header exactly ---------- */
.nl-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .nl-container { max-width: 540px; } }
@media (min-width: 768px)  { .nl-container { max-width: 720px; } }
@media (min-width: 992px)  { .nl-container { max-width: 960px; } }
@media (min-width: 1200px) { .nl-container { max-width: 1140px; } }
@media (min-width: 1400px) { .nl-container { max-width: 1320px; } }

.nl-section {
  padding: clamp(3rem, 7vh, 5rem) 0;
}

/* Hero buttons (rendered inside PageHero) */
.nl-btn-invert,
.nl-btn-invert-outline {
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
.nl-btn-invert i,
.nl-btn-invert-outline i {
  font-size: 0.95rem;
}
.nl-btn-invert {
  background: #ffffff;
  color: var(--brand-navy);
  border: 1px solid #ffffff;
  box-shadow: 0 14px 30px -16px rgba(0, 0, 0, 0.45);
}
.nl-btn-invert:hover {
  background: transparent;
  color: #ffffff;
  transform: translateY(-2px);
}
.nl-btn-invert-outline {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.42);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}
.nl-btn-invert-outline:hover {
  background: var(--brand-sky);
  color: var(--brand-navy);
  border-color: var(--brand-sky);
  transform: translateY(-2px);
}

/* Stats strip */
.nl-stats {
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
.nl-stat {
  text-align: center;
  padding: 0.5rem 0;
}
.nl-stat-num {
  display: block;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
}
.nl-stat-label {
  display: block;
  margin-top: 0.35rem;
  font-size: 0.78rem;
  font-weight: 500;
  opacity: 0.9;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.nl-head { margin-bottom: 2rem; }
.nl-kicker {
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
.nl-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 3vw, 2.4rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--brand-navy);
  margin: 0 0 0.75rem;
  line-height: 1.15;
}
.nl-lead {
  font-size: 1rem;
  line-height: 1.75;
  color: var(--muted);
  margin: 0;
  max-width: 56ch;
}

/* Toolbar */
.nl-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.75rem;
}
.nl-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.nl-filter {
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
.nl-filter:hover:not(:disabled) {
  border-color: var(--brand-blue);
  color: var(--brand-navy);
}
.nl-filter:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.nl-filter.is-active {
  background: linear-gradient(135deg, var(--brand-navy), var(--brand-blue));
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 4px 12px rgba(7, 24, 46, 0.25);
}
.nl-filter-count {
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
.nl-filter.is-active .nl-filter-count {
  background: rgba(255, 255, 255, 0.22);
}

.nl-search {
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
.nl-search i {
  color: var(--muted);
  font-size: 0.9rem;
}
.nl-search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 0.85rem;
  color: var(--text);
  width: 100%;
  font-family: inherit;
}

.nl-note {
  font-size: 0.8rem;
  color: #92400e;
  background: #fef3c7;
  border: 1px solid #fde68a;
  padding: 0.65rem 0.9rem;
  border-radius: 10px;
  margin: 0 0 1rem;
}

/* Grid */
.nl-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gap);
  align-items: stretch;
}

.nl-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border-radius: var(--radius);
  border: 1px solid #cbd5e1;
  background: var(--card);
  box-shadow: 0 12px 30px -16px rgba(7, 24, 46, 0.28);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}
.nl-card:hover {
  transform: translateY(-5px);
  border-color: rgba(30, 122, 209, 0.4);
  box-shadow: 0 24px 46px -18px rgba(7, 24, 46, 0.4);
}

.nl-card-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #eaf2fb;
}
.nl-card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.55s ease;
}
.nl-card:hover .nl-card-cover img {
  transform: scale(1.05);
}

.nl-cover-fallback {
  display: grid;
  place-items: center;
  height: 100%;
  background:
    radial-gradient(320px 180px at 85% 0%, rgba(30, 122, 209, 0.25), transparent 65%),
    radial-gradient(280px 180px at 0% 100%, rgba(122, 193, 67, 0.18), transparent 60%),
    linear-gradient(135deg, #e8f3ff, #f2faeb);
  color: var(--brand-blue);
  font-size: 2.6rem;
}

.nl-issue-pill {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: rgba(7, 24, 46, 0.88);
  color: #ffffff;
  font-family: "Sora", "Inter", sans-serif;
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  max-width: 65%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nl-featured-pill {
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
  box-shadow: 0 10px 20px -10px rgba(227, 30, 36, 0.8);
}
.nl-year-pill {
  position: absolute;
  bottom: 12px;
  right: 12px;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.95);
  color: var(--brand-navy);
  font-family: "Sora", "Inter", sans-serif;
  font-size: 0.72rem;
  font-weight: 800;
  box-shadow: 0 8px 18px -8px rgba(0, 0, 0, 0.3);
}

.nl-card-body {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 1.25rem 1.3rem 1.3rem;
  flex: 1;
}

.nl-card-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: 1rem;
  font-weight: 800;
  color: var(--brand-navy);
  margin: 0;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.nl-card-date {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--brand-blue);
}
.nl-card-date i {
  font-size: 0.8rem;
}

.nl-summary {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.7;
  color: var(--text-soft);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Web edition content */
.nl-content {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.7;
  color: var(--muted);
  white-space: pre-line;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.nl-content.is-expanded {
  display: block;
  -webkit-line-clamp: unset;
  overflow: visible;
}

.nl-expand {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  align-self: flex-start;
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: var(--brand-blue-deep);
  font-size: 0.72rem;
  font-weight: 800;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  font-family: inherit;
}
.nl-expand i {
  font-size: 0.78rem;
  transition: transform 0.2s ease;
}
.nl-expand:hover {
  background: var(--brand-blue);
  border-color: var(--brand-blue);
  color: #ffffff;
}
.nl-expand[aria-expanded="true"] {
  background: var(--brand-navy);
  border-color: var(--brand-navy);
  color: #ffffff;
}
.nl-expand[aria-expanded="true"] i {
  transform: rotate(180deg);
}

.nl-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.15rem;
}
.nl-tags span {
  display: inline-flex;
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: var(--brand-blue-deep);
  font-size: 0.64rem;
  font-weight: 600;
}

.nl-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin-top: auto;
  padding-top: 0.9rem;
  border-top: 1px solid #eef2f7;
}

/* Download button with rotating icon */
.nl-dl-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.15rem;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, var(--brand-blue), var(--brand-blue-deep));
  color: #ffffff;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease,
    background 0.2s ease, opacity 0.18s ease;
  font-family: inherit;
  white-space: nowrap;
  box-shadow: 0 12px 24px -12px rgba(30, 122, 209, 0.7);
}
.nl-dl-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 16px 30px -12px rgba(30, 122, 209, 0.85);
}
.nl-dl-btn:disabled {
  cursor: progress;
  opacity: 0.95;
}
.nl-dl-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  line-height: 1;
  transition: transform 0.2s ease;
}

.nl-dl-btn.is-downloading {
  background: linear-gradient(135deg, var(--brand-navy), #0d2e55);
  box-shadow: 0 12px 24px -12px rgba(7, 24, 46, 0.7);
}
.nl-dl-btn.is-downloading .nl-dl-icon {
  animation: nlDlSpin 0.9s linear infinite;
}
@keyframes nlDlSpin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}

.nl-dl-btn.is-downloaded {
  background: linear-gradient(135deg, var(--brand-green), var(--brand-green-deep));
  box-shadow: 0 12px 24px -12px rgba(122, 193, 67, 0.7);
}
.nl-dl-btn.is-downloaded .nl-dl-icon {
  animation: none;
}

.nl-dl-btn.is-error {
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  box-shadow: 0 12px 24px -12px rgba(227, 30, 36, 0.7);
}
.nl-dl-btn.is-error .nl-dl-icon {
  animation: none;
}

.nl-ext-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.6rem 1rem;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  color: var(--brand-navy);
  font-size: 0.76rem;
  font-weight: 700;
  transition: background 0.15s ease, border-color 0.15s ease,
    color 0.15s ease, transform 0.15s ease;
}
.nl-ext-link i {
  font-size: 0.85rem;
  transition: transform 0.18s ease;
}
.nl-ext-link:hover {
  background: var(--brand-navy);
  border-color: var(--brand-navy);
  color: #ffffff;
  transform: translateY(-1px);
}
.nl-ext-link:hover i {
  transform: translate(2px, -2px);
}

.nl-no-file {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 0.85rem;
  border-radius: 999px;
  border: 1px dashed #cbd5e1;
  background: #f8fafc;
  color: var(--muted);
  font-size: 0.72rem;
  font-weight: 600;
}
.nl-no-file i {
  font-size: 0.8rem;
  color: var(--brand-blue);
}

/* Skeleton */
.nl-skel {
  pointer-events: none;
  opacity: 0.55;
}
.nl-skel .nl-card-cover {
  background: #e2e8f0;
}
.nl-skel-bar {
  width: 85%;
  height: 0.9rem;
  background: #e2e8f0;
  border-radius: 4px;
}
.nl-skel-bar.short {
  width: 55%;
}

/* Empty state */
.nl-empty {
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
.nl-empty--filter {
  padding: 2.25rem 1.25rem;
  margin-bottom: 0;
}
.nl-empty-icon {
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
.nl-empty-title {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.15rem, 2vw, 1.45rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--brand-navy);
  line-height: 1.3;
}
.nl-empty-text {
  margin: 0;
  max-width: 56ch;
  font-size: 0.9rem;
  line-height: 1.72;
  color: var(--muted);
}
.nl-empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  margin-top: 0.65rem;
}
.nl-empty-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--brand-blue);
  font-size: 0.82rem;
  font-weight: 700;
  transition: color 0.15s ease;
}
.nl-empty-link i {
  font-size: 0.85rem;
  transition: transform 0.15s ease;
}
.nl-empty-link:hover { color: var(--brand-red); }
.nl-empty-link:hover i { transform: translate(3px, -3px); }

/* CTA strip */
.nl-cta {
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
}
.nl-cta-text {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
}
.nl-cta-icon {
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
.nl-cta-copy strong {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.25;
  color: #ffffff;
}
.nl-cta-sub {
  display: block;
  margin-top: 2px;
  font-size: 0.85rem;
  opacity: 0.92;
  line-height: 1.45;
}
.nl-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.72rem 1.4rem;
  border-radius: 999px;
  border: 1.5px solid #ffffff;
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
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
.nl-btn-primary:hover {
  transform: translateY(-1px);
  color: #ffffff;
  box-shadow: 0 18px 34px -14px rgba(0, 0, 0, 0.65);
}

/* Responsive */
@media (max-width: 992px) {
  .nl-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 576px) {
  .nl-stats {
    grid-template-columns: 1fr;
    gap: 0.25rem;
  }
  .nl-stat {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.5rem;
  }
  .nl-grid {
    grid-template-columns: 1fr;
  }
  .nl-cta {
    flex-direction: column;
    align-items: stretch;
  }
  .nl-cta .nl-btn-primary {
    width: 100%;
  }
  .nl-empty-icon {
    width: 72px;
    height: 72px;
    font-size: 2rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nl-dl-btn.is-downloading .nl-dl-icon {
    animation: none;
  }
  .nl-page *,
  .nl-page *::before,
  .nl-page *::after {
    transition-duration: 0.01ms !important;
  }
}
`;