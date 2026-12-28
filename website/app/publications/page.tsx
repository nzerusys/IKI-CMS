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
  IMG.fieldTeam,
  IMG.teamWorking,
];

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type BackendPublication = {
  id: number;
  title: string;
  authors: unknown;
  authors_apa: string;
  publication_type: string;
  publication_type_display: string;
  abstract: string;
  publication_year: number | null;
  publication_date: string | null;
  file_url: string | null;
  file_name: string | null;
  download_url: string | null;
  external_url: string;
  cover_image: string | null;
  tags: string;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type Publication = {
  id: number;
  title: string;
  authorsApa: string;
  type: string;
  typeLabel: string;
  abstract: string;
  year: number | null;
  date: string | null;
  fileUrl: string | null;
  fileName: string | null;
  downloadUrl: string | null;
  externalUrl: string;
  coverImage: string | null;
  tags: string[];
  featured: boolean;
  displayOrder: number;
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/* Parse                                                              */
/* ------------------------------------------------------------------ */

function parsePublication(raw: BackendPublication): Publication {
  const tags = String(raw.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    id: raw.id,
    title: raw.title || "Publication",
    authorsApa: raw.authors_apa || "",
    type: raw.publication_type || "",
    typeLabel:
      raw.publication_type_display ||
      raw.publication_type ||
      "Publication",
    abstract: raw.abstract || "",
    year: raw.publication_year ?? null,
    date: raw.publication_date,
    fileUrl: raw.file_url ? mediaUrl(raw.file_url) : null,
    fileName: raw.file_name || null,
    downloadUrl: raw.download_url ? mediaUrl(raw.download_url) : null,
    externalUrl: raw.external_url || "",
    coverImage: raw.cover_image ? mediaUrl(raw.cover_image) : null,
    tags,
    featured: Boolean(raw.featured),
    displayOrder: raw.display_order ?? 0,
    createdAt: raw.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                      */
/* ------------------------------------------------------------------ */

function sanitizeFilename(title: string): string {
  const base = (title || "publication")
    .replace(/[^\w\s.-]/g, "")
    .replace(/\s+/g, "_")
    .trim();
  return (base || "publication") + ".pdf";
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function PublicationsPage() {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeType, setActiveType] = useState<string>("all");
  const [query, setQuery] = useState("");

  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [downloadedIds, setDownloadedIds] = useState<
    Record<number, boolean>
  >({});
  const [downloadErrorId, setDownloadErrorId] = useState<number | null>(
    null
  );

  /* ---------- fetch publications ---------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const raw: unknown = await apiFetch("/api/public/publications/");
        if (cancelled) return;

        let list: BackendPublication[] = [];
        if (Array.isArray(raw)) {
          list = raw as BackendPublication[];
        } else if (raw && typeof raw === "object") {
          const results = (raw as { results?: unknown }).results;
          if (Array.isArray(results)) {
            list = results as BackendPublication[];
          }
        }

        /* No fallback — an empty list is a real state and the page
           renders a proper "No publications yet" message. */
        setPublications(list.map(parsePublication));
      } catch (err) {
        if (!cancelled) {
          setPublications([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load publications."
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
  const handleDownload = async (pub: Publication) => {
    if (downloadingId === pub.id) return;

    const url = pub.downloadUrl || pub.fileUrl;
    if (!url) return;

    setDownloadingId(pub.id);
    setDownloadErrorId(null);

    try {
      /* Do NOT send `Accept: application/octet-stream` — DRF's
         content negotiation rejects unknown types with 406 before the
         view runs. The browser default `Accept: * / *` is accepted,
         and the view returns a `FileResponse` which bypasses DRF
         rendering. */
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Download failed (${response.status})`);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = pub.fileName || sanitizeFilename(pub.title);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      setDownloadedIds((prev) => ({ ...prev, [pub.id]: true }));
      window.setTimeout(() => {
        setDownloadedIds((prev) => {
          const next = { ...prev };
          delete next[pub.id];
          return next;
        });
      }, 2600);
    } catch (err) {
      console.error("Download error:", err);
      setDownloadErrorId(pub.id);
      window.setTimeout(() => {
        setDownloadErrorId((curr) => (curr === pub.id ? null : curr));
      }, 3200);
    } finally {
      setDownloadingId((curr) => (curr === pub.id ? null : curr));
    }
  };

  /* ---------- derived data ---------- */
  const ordered = useMemo(() => {
    return [...publications].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      return a.title.localeCompare(b.title);
    });
  }, [publications]);

  const types = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; count: number }
    >();
    ordered.forEach((p) => {
      const key = p.type || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: p.typeLabel || "Other",
          count: 1,
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [ordered]);

  const effectiveType =
    activeType === "all" || types.some((t) => t.key === activeType)
      ? activeType
      : "all";

  const visible = useMemo(() => {
    const base =
      effectiveType === "all"
        ? ordered
        : ordered.filter((p) => (p.type || "other") === effectiveType);

    const q = query.trim().toLowerCase();
    if (!q) return base;

    return base.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.abstract.toLowerCase().includes(q) ||
        p.authorsApa.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [ordered, effectiveType, query]);

  const totalCount = publications.length;
  const featuredCount = useMemo(
    () => publications.filter((p) => p.featured).length,
    [publications]
  );

  /* Hero images — covers first, fall back to static pool */
  const heroImages = useMemo<string[]>(() => {
    const covers = ordered
      .map((p) => p.coverImage)
      .filter((c): c is string => Boolean(c));
    if (covers.length > 0) return covers.slice(0, 4);
    return HERO_FALLBACKS;
  }, [ordered]);

  /* ---------- render ---------- */
  return (
    <main className="pub-page">
      <PageHero
        badge="Publications"
        title="Evidence you can read and cite."
        subtitle="Reports, policy briefs, working papers and journal articles produced by our researchers — ready to download."
        images={heroImages}
        size="compact"
      >
        <Link href="/contact" className="pub-btn-invert">
          Talk to our team
          <i className="bi bi-arrow-up-right" />
        </Link>
        <a href="#publications-list" className="pub-btn-invert-outline">
          Browse publications
          <i className="bi bi-arrow-down" />
        </a>
      </PageHero>

      <section id="publications-list" className="pub-section">
        <div className="pub-container">
          {/* Stats */}
          {!loading && totalCount > 0 && (
            <div className="pub-stats">
              <div className="pub-stat">
                <span className="pub-stat-num">{totalCount}</span>
                <span className="pub-stat-label">
                  {totalCount === 1 ? "Publication" : "Publications"}
                </span>
              </div>
              <div className="pub-stat">
                <span className="pub-stat-num">{types.length}</span>
                <span className="pub-stat-label">
                  {types.length === 1 ? "Type" : "Types"}
                </span>
              </div>
              <div className="pub-stat">
                <span className="pub-stat-num">{featuredCount}</span>
                <span className="pub-stat-label">Featured</span>
              </div>
            </div>
          )}

          {/* Head */}
          <div className="pub-head">
            <span className="pub-kicker">Library</span>
            <h2 className="pub-title">Read and cite our work</h2>
            <p className="pub-lead">
              Download reports, policy briefs, journal articles and working
              papers produced by the IKI research team.
            </p>
          </div>

          {/* Loading skeletons */}
          {loading ? (
            <div className="pub-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="pub-card pub-skel">
                  <div className="pub-card-cover" />
                  <div className="pub-card-body">
                    <div className="pub-skel-bar" />
                    <div className="pub-skel-bar short" />
                    <div className="pub-skel-bar" />
                  </div>
                </div>
              ))}
            </div>
          ) : publications.length === 0 ? (
            /* Empty state — nothing in the backend */
            <div className="pub-empty">
              <span className="pub-empty-icon" aria-hidden="true">
                <i className="bi bi-journal-text" />
              </span>
              <h3 className="pub-empty-title">No publications yet</h3>
              <p className="pub-empty-text">
                {error
                  ? `We couldn't reach the server (${error}). Please try again shortly.`
                  : "Our research team hasn't published any documents yet. New reports, policy briefs and journal articles will appear here as soon as they're added."}
              </p>
              <div className="pub-empty-actions">
                <Link href="/contact" className="pub-btn-primary">
                  Talk to our team
                  <i className="bi bi-arrow-right ms-1" />
                </Link>
                <Link
                  href="/research-projects"
                  className="pub-empty-link"
                >
                  Browse our projects
                  <i className="bi bi-arrow-up-right" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="pub-toolbar">
                <div className="pub-filters">
                  <button
                    type="button"
                    className={`pub-filter ${
                      effectiveType === "all" ? "is-active" : ""
                    }`}
                    onClick={() => {
                      setActiveType("all");
                      setExpandedId(null);
                    }}
                  >
                    All
                    <span className="pub-filter-count">{totalCount}</span>
                  </button>
                  {types.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      className={`pub-filter ${
                        effectiveType === t.key ? "is-active" : ""
                      }`}
                      onClick={() => {
                        setActiveType(t.key);
                        setExpandedId(null);
                      }}
                    >
                      {t.label}
                      <span className="pub-filter-count">{t.count}</span>
                    </button>
                  ))}
                </div>

                <div className="pub-search">
                  <i className="bi bi-search" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search publications, authors, tags..."
                    aria-label="Search publications"
                  />
                </div>
              </div>

              {error && (
                <p className="pub-note">
                  Showing what we could load — backend note: {error}
                </p>
              )}

              {/* Grid */}
              {visible.length === 0 ? (
                <div className="pub-empty pub-empty--filter">
                  <span className="pub-empty-icon" aria-hidden="true">
                    <i className="bi bi-search" />
                  </span>
                  <h3 className="pub-empty-title">
                    No matching publications
                  </h3>
                  <p className="pub-empty-text">
                    Try a different keyword or pick another type filter.
                  </p>
                </div>
              ) : (
                <div className="pub-grid">
                  {visible.map((pub) => {
                    const hasDownload = Boolean(
                      pub.downloadUrl || pub.fileUrl
                    );
                    const isDownloading = downloadingId === pub.id;
                    const isDownloaded =
                      downloadedIds[pub.id] === true;
                    const hasError = downloadErrorId === pub.id;
                    const canExpand =
                      pub.abstract.length > 220 ||
                      pub.abstract.split(/\n/).length > 2;
                    const isExpanded = expandedId === pub.id;

                    return (
                      <article className="pub-card" key={pub.id}>
                        {/* Cover */}
                        <div className="pub-card-cover">
                          {pub.coverImage ? (
                            <img
                              src={pub.coverImage}
                              alt={pub.title}
                              loading="lazy"
                            />
                          ) : (
                            <div className="pub-cover-fallback">
                              <i
                                className="bi bi-journal-text"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          <span className="pub-type-pill">
                            {pub.typeLabel}
                          </span>

                          {pub.featured && (
                            <span className="pub-featured-pill">
                              Featured
                            </span>
                          )}

                          {pub.year && (
                            <span className="pub-year-pill">
                              {pub.year}
                            </span>
                          )}
                        </div>

                        {/* Body */}
                        <div className="pub-card-body">
                          <h3 className="pub-card-title">{pub.title}</h3>

                          {pub.authorsApa && (
                            <p className="pub-authors">
                              {pub.authorsApa}
                            </p>
                          )}

                          {pub.abstract && (
                            <>
                              <p
                                className={`pub-abstract ${
                                  isExpanded ? "is-expanded" : ""
                                }`}
                              >
                                {pub.abstract}
                              </p>
                              {canExpand && (
                                <button
                                  type="button"
                                  className="pub-expand"
                                  aria-expanded={isExpanded}
                                  onClick={() =>
                                    setExpandedId((prev) =>
                                      prev === pub.id ? null : pub.id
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

                          {pub.tags.length > 0 && (
                            <div className="pub-tags">
                              {pub.tags.slice(0, 6).map((tag) => (
                                <span key={tag}>#{tag}</span>
                              ))}
                            </div>
                          )}

                          {/* Actions */}
                          <div className="pub-actions">
                            {hasDownload && (
                              <button
                                type="button"
                                className={`pub-dl-btn ${
                                  isDownloading
                                    ? "is-downloading"
                                    : isDownloaded
                                    ? "is-downloaded"
                                    : hasError
                                    ? "is-error"
                                    : ""
                                }`}
                                onClick={() => handleDownload(pub)}
                                disabled={isDownloading}
                                aria-label={
                                  isDownloading
                                    ? "Downloading…"
                                    : isDownloaded
                                    ? "Downloaded"
                                    : hasError
                                    ? "Download failed"
                                    : `Download ${pub.title}`
                                }
                              >
                                <i
                                  className={`bi ${
                                    isDownloaded
                                      ? "bi-check2"
                                      : hasError
                                      ? "bi-exclamation-circle"
                                      : "bi-download"
                                  } pub-dl-icon`}
                                  aria-hidden="true"
                                />
                                <span className="pub-dl-label">
                                  {isDownloading
                                    ? "Downloading…"
                                    : isDownloaded
                                    ? "Downloaded"
                                    : hasError
                                    ? "Try again"
                                    : "Download"}
                                </span>
                              </button>
                            )}

                            {pub.externalUrl && (
                              <a
                                href={pub.externalUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="pub-ext-link"
                              >
                                View online
                                <i
                                  className="bi bi-box-arrow-up-right"
                                  aria-hidden="true"
                                />
                              </a>
                            )}

                            {!hasDownload && !pub.externalUrl && (
                              <span className="pub-no-file">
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
          {!loading && publications.length > 0 && (
            <div className="pub-cta">
              <div className="pub-cta-text">
                <span className="pub-cta-icon" aria-hidden="true">
                  <i className="bi bi-envelope-paper-fill" />
                </span>
                <div className="pub-cta-copy">
                  <strong>Looking for a specific report?</strong>
                  <span className="pub-cta-sub">
                    Our team can point you to the right evidence, data or
                    publication.
                  </span>
                </div>
              </div>
              <Link href="/contact" className="pub-btn-primary">
                Get in touch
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
.pub-page {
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
.pub-page *,
.pub-page *::before,
.pub-page *::after { box-sizing: border-box; }
.pub-page img { max-width: 100%; display: block; }
.pub-page a { text-decoration: none; }

/* ---------- CONTAINER — matches the site header exactly ---------- */
.pub-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .pub-container { max-width: 540px; } }
@media (min-width: 768px)  { .pub-container { max-width: 720px; } }
@media (min-width: 992px)  { .pub-container { max-width: 960px; } }
@media (min-width: 1200px) { .pub-container { max-width: 1140px; } }
@media (min-width: 1400px) { .pub-container { max-width: 1320px; } }

.pub-section {
  padding: clamp(3rem, 7vh, 5rem) 0;
}

/* Hero buttons (rendered inside PageHero) */
.pub-btn-invert,
.pub-btn-invert-outline {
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
.pub-btn-invert i,
.pub-btn-invert-outline i {
  font-size: 0.95rem;
}
.pub-btn-invert {
  background: #ffffff;
  color: var(--brand-navy);
  border: 1px solid #ffffff;
  box-shadow: 0 14px 30px -16px rgba(0, 0, 0, 0.45);
}
.pub-btn-invert:hover {
  background: transparent;
  color: #ffffff;
  transform: translateY(-2px);
}
.pub-btn-invert-outline {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.42);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}
.pub-btn-invert-outline:hover {
  background: var(--brand-sky);
  color: var(--brand-navy);
  border-color: var(--brand-sky);
  transform: translateY(-2px);
}

/* Stats */
.pub-stats {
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
.pub-stat {
  text-align: center;
  padding: 0.5rem 0;
}
.pub-stat-num {
  display: block;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
}
.pub-stat-label {
  display: block;
  margin-top: 0.35rem;
  font-size: 0.78rem;
  font-weight: 500;
  opacity: 0.9;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.pub-head { margin-bottom: 2rem; }
.pub-kicker {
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
.pub-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.75rem, 3vw, 2.4rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--brand-navy);
  margin: 0 0 0.75rem;
  line-height: 1.15;
}
.pub-lead {
  font-size: 1rem;
  line-height: 1.75;
  color: var(--muted);
  margin: 0;
  max-width: 56ch;
}

/* Toolbar */
.pub-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.75rem;
}
.pub-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.pub-filter {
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
.pub-filter:hover {
  border-color: var(--brand-blue);
  color: var(--brand-navy);
}
.pub-filter.is-active {
  background: linear-gradient(135deg, var(--brand-navy), var(--brand-blue));
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 4px 12px rgba(7, 24, 46, 0.25);
}
.pub-filter-count {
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
.pub-filter.is-active .pub-filter-count {
  background: rgba(255, 255, 255, 0.22);
}

.pub-search {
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
.pub-search i {
  color: var(--muted);
  font-size: 0.9rem;
}
.pub-search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 0.85rem;
  color: var(--text);
  width: 100%;
  font-family: inherit;
}

.pub-note {
  font-size: 0.8rem;
  color: #92400e;
  background: #fef3c7;
  border: 1px solid #fde68a;
  padding: 0.65rem 0.9rem;
  border-radius: 10px;
  margin: 0 0 1rem;
}

/* Grid */
.pub-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gap);
  align-items: stretch;
}

.pub-card {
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
.pub-card:hover {
  transform: translateY(-5px);
  border-color: rgba(30, 122, 209, 0.4);
  box-shadow: 0 24px 46px -18px rgba(7, 24, 46, 0.4);
}

.pub-card-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #eaf2fb;
}
.pub-card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.55s ease;
}
.pub-card:hover .pub-card-cover img {
  transform: scale(1.05);
}

.pub-cover-fallback {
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

.pub-type-pill {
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
}
.pub-featured-pill {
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
.pub-year-pill {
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

.pub-card-body {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding: 1.25rem 1.3rem 1.3rem;
  flex: 1;
}

.pub-card-title {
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

.pub-authors {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--brand-blue);
  line-height: 1.55;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pub-abstract {
  margin: 0;
  font-size: 0.83rem;
  line-height: 1.7;
  color: var(--muted);
  white-space: pre-line;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pub-abstract.is-expanded {
  display: block;
  -webkit-line-clamp: unset;
  overflow: visible;
}

.pub-expand {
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
.pub-expand i {
  font-size: 0.78rem;
  transition: transform 0.2s ease;
}
.pub-expand:hover {
  background: var(--brand-blue);
  border-color: var(--brand-blue);
  color: #ffffff;
}
.pub-expand[aria-expanded="true"] {
  background: var(--brand-navy);
  border-color: var(--brand-navy);
  color: #ffffff;
}
.pub-expand[aria-expanded="true"] i {
  transform: rotate(180deg);
}

.pub-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.15rem;
}
.pub-tags span {
  display: inline-flex;
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: var(--brand-blue-deep);
  font-size: 0.64rem;
  font-weight: 600;
}

.pub-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin-top: auto;
  padding-top: 0.9rem;
  border-top: 1px solid #eef2f7;
}

/* Download button with rotating icon */
.pub-dl-btn {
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
.pub-dl-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 16px 30px -12px rgba(30, 122, 209, 0.85);
}
.pub-dl-btn:disabled {
  cursor: progress;
  opacity: 0.95;
}
.pub-dl-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  line-height: 1;
  transition: transform 0.2s ease;
}

/* Spinning icon while downloading */
.pub-dl-btn.is-downloading {
  background: linear-gradient(135deg, var(--brand-navy), #0d2e55);
  box-shadow: 0 12px 24px -12px rgba(7, 24, 46, 0.7);
}
.pub-dl-btn.is-downloading .pub-dl-icon {
  animation: pubDlSpin 0.9s linear infinite;
}
@keyframes pubDlSpin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}

/* Success flash */
.pub-dl-btn.is-downloaded {
  background: linear-gradient(135deg, var(--brand-green), var(--brand-green-deep));
  box-shadow: 0 12px 24px -12px rgba(122, 193, 67, 0.7);
}
.pub-dl-btn.is-downloaded .pub-dl-icon {
  animation: none;
}

/* Error flash */
.pub-dl-btn.is-error {
  background: linear-gradient(135deg, var(--brand-red), var(--brand-red-dark));
  box-shadow: 0 12px 24px -12px rgba(227, 30, 36, 0.7);
}
.pub-dl-btn.is-error .pub-dl-icon {
  animation: none;
}

/* Secondary actions */
.pub-ext-link {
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
.pub-ext-link i {
  font-size: 0.85rem;
  transition: transform 0.18s ease;
}
.pub-ext-link:hover {
  background: var(--brand-navy);
  border-color: var(--brand-navy);
  color: #ffffff;
  transform: translateY(-1px);
}
.pub-ext-link:hover i {
  transform: translate(2px, -2px);
}

.pub-no-file {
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
.pub-no-file i {
  font-size: 0.8rem;
  color: var(--brand-blue);
}

/* Skeleton */
.pub-skel {
  pointer-events: none;
  opacity: 0.55;
}
.pub-skel .pub-card-cover {
  background: #e2e8f0;
}
.pub-skel-bar {
  width: 85%;
  height: 0.9rem;
  background: #e2e8f0;
  border-radius: 4px;
}
.pub-skel-bar.short {
  width: 55%;
}

/* Empty state */
.pub-empty {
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
.pub-empty--filter {
  padding: 2.25rem 1.25rem;
  margin-bottom: 0;
}
.pub-empty-icon {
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
.pub-empty-title {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.15rem, 2vw, 1.45rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--brand-navy);
  line-height: 1.3;
}
.pub-empty-text {
  margin: 0;
  max-width: 56ch;
  font-size: 0.9rem;
  line-height: 1.72;
  color: var(--muted);
}
.pub-empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  margin-top: 0.65rem;
}
.pub-empty-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--brand-blue);
  font-size: 0.82rem;
  font-weight: 700;
  transition: color 0.15s ease;
}
.pub-empty-link i {
  font-size: 0.85rem;
  transition: transform 0.15s ease;
}
.pub-empty-link:hover {
  color: var(--brand-red);
}
.pub-empty-link:hover i {
  transform: translate(3px, -3px);
}

/* CTA strip */
.pub-cta {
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
.pub-cta-text {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
}
.pub-cta-icon {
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
.pub-cta-copy strong {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.25;
  color: #ffffff;
}
.pub-cta-sub {
  display: block;
  margin-top: 2px;
  font-size: 0.85rem;
  opacity: 0.92;
  line-height: 1.45;
}
.pub-btn-primary {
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
.pub-btn-primary:hover {
  transform: translateY(-1px);
  color: #ffffff;
  box-shadow: 0 18px 34px -14px rgba(0, 0, 0, 0.65);
}

/* ---------- responsive ---------- */
@media (max-width: 992px) {
  .pub-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 576px) {
  .pub-stats {
    grid-template-columns: 1fr;
    gap: 0.25rem;
  }
  .pub-stat {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.5rem;
  }
  .pub-grid {
    grid-template-columns: 1fr;
  }
  .pub-cta {
    flex-direction: column;
    align-items: stretch;
  }
  .pub-cta .pub-btn-primary {
    width: 100%;
  }
  .pub-empty-icon {
    width: 72px;
    height: 72px;
    font-size: 2rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pub-dl-btn.is-downloading .pub-dl-icon {
    animation: none;
  }
  .pub-page *,
  .pub-page *::before,
  .pub-page *::after {
    transition-duration: 0.01ms !important;
  }
}
`;