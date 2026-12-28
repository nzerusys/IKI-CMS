"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { apiFetch, mediaUrl } from "@/lib/api";

// ---------- backend shapes ----------
type BackendGallery = {
  id: number;
  cover_image: string | null;
  featured: boolean;
  created_at: string;
  images?: { id: number; image: string | null }[];
};

type BackendPartner = {
  id: number;
  name: string;
  partner_type: string;
  partner_type_display: string;
  logo: string | null;
  logo_name: string | null;
  website_url: string;
  description: string;
  country: string;
  contact_email: string;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

// ---------- frontend shape ----------
type Partner = {
  id: number;
  name: string;
  type: string;
  typeLabel: string;
  logo: string | null;
  website: string;
  description: string;
  country: string;
  email: string;
  featured: boolean;
  displayOrder: number;
};

function transform(p: BackendPartner): Partner {
  return {
    id: p.id,
    name: p.name,
    type: p.partner_type,
    typeLabel: p.partner_type_display || p.partner_type,
    logo: p.logo ? mediaUrl(p.logo) : null,
    website: p.website_url || "",
    description: p.description || "",
    country: p.country || "",
    email: p.contact_email || "",
    featured: p.featured,
    displayOrder: p.display_order ?? 0,
  };
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

const TYPE_ACCENTS: Record<string, string> = {
  government: "#003b7a",
  ngo: "#0ea5e9",
  academic: "#7c3aed",
  private: "#0d9488",
  donor: "#d97706",
  media: "#db2777",
};

function getAccent(type: string): string {
  return TYPE_ACCENTS[type] || "#0072ce";
}

// ============================================================
// PAGE
// ============================================================

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroImage, setHeroImage] = useState<string | null>(null);
  const [selected, setSelected] = useState<Partner | null>(null);
  const [activeType, setActiveType] = useState<string>("all");

  // ---------- fetch partners ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data: BackendPartner[] = await apiFetch("/api/public/partners/");
        if (!cancelled) setPartners(data.map(transform));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load partners."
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

  // ---------- fetch hero image from latest featured gallery ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const galleries: BackendGallery[] = await apiFetch(
          "/api/public/galleries/"
        );
        if (cancelled) return;

        const featured = galleries
          .filter((g) => g.featured)
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          );

        if (featured.length === 0) return;

        const detail: BackendGallery = await apiFetch(
          `/api/public/galleries/${featured[0].id}/`
        );
        if (cancelled) return;

        const firstImage = detail.images?.[0]?.image || detail.cover_image;
        if (firstImage) setHeroImage(mediaUrl(firstImage));
      } catch {
        // Non-fatal — hero simply renders without a background image.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---------- modal: lock body scroll + Escape ----------
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [selected]);

  // ---------- types for the filter bar ----------
  const types = useMemo(() => {
    const m = new Map<string, { key: string; label: string; count: number }>();
    partners.forEach((p) => {
      const existing = m.get(p.type);
      if (existing) existing.count += 1;
      else m.set(p.type, { key: p.type, label: p.typeLabel, count: 1 });
    });
    return Array.from(m.values()).sort((a, b) => b.count - a.count);
  }, [partners]);

  // ---------- filtered & sorted list ----------
  const visible = useMemo(() => {
    const base = [...partners].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      return a.name.localeCompare(b.name);
    });
    return activeType === "all"
      ? base
      : base.filter((p) => p.type === activeType);
  }, [partners, activeType]);

  const featuredPartners = useMemo(
    () =>
      partners
        .filter((p) => p.featured)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [partners]
  );

  return (
    <>
      <PageHero
        badge="Our Partners"
        title="Powering research through collaboration."
        subtitle="We work with government, academia, industry, and development partners to advance evidence-based solutions across Malawi and beyond."
        image={heroImage}
      />

      <section className="iki-partners-section">
        <div className="iki-partners-container">
          {/* ---------- stats ---------- */}
          {!loading && !error && partners.length > 0 && (
            <div className="iki-partners-stats">
              <div className="iki-partners-stat">
                <span className="iki-partners-stat-num">{partners.length}</span>
                <span className="iki-partners-stat-label">
                  {partners.length === 1 ? "Partner" : "Partners"}
                </span>
              </div>
              <div className="iki-partners-stat">
                <span className="iki-partners-stat-num">{types.length}</span>
                <span className="iki-partners-stat-label">
                  {types.length === 1 ? "Sector" : "Sectors"}
                </span>
              </div>
              <div className="iki-partners-stat">
                <span className="iki-partners-stat-num">
                  {featuredPartners.length}
                </span>
                <span className="iki-partners-stat-label">Featured</span>
              </div>
            </div>
          )}

          {/* ---------- featured ---------- */}
          {!loading && !error && featuredPartners.length > 0 && (
            <div className="iki-partners-featured">
              <div className="iki-partners-head">
                <span className="iki-kicker">Featured</span>
                <h2 className="iki-section-title">Strategic partnerships</h2>
                <p className="iki-lead">
                  Long-standing collaborations driving real-world impact.
                </p>
              </div>

              <div className="iki-featured-grid">
                {featuredPartners.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="iki-featured-card"
                    onClick={() => setSelected(p)}
                    aria-label={`View ${p.name}`}
                  >
                    <div className="iki-featured-card-top">
                      <div className="iki-featured-logo">
                        {p.logo ? (
                          <img src={p.logo} alt={p.name} loading="lazy" />
                        ) : (
                          <div
                            className="iki-partner-initials"
                            style={{ background: getAccent(p.type) }}
                          >
                            {getInitials(p.name)}
                          </div>
                        )}
                      </div>
                      <span
                        className="iki-partner-type-pill"
                        style={{
                          color: getAccent(p.type),
                          borderColor: getAccent(p.type) + "33",
                        }}
                      >
                        {p.typeLabel}
                      </span>
                    </div>
                    <h3>{p.name}</h3>
                    {p.country && (
                      <p className="iki-partner-country">
                        <i className="bi bi-geo-alt-fill"></i> {p.country}
                      </p>
                    )}
                    {p.description && (
                      <p className="iki-featured-desc">{p.description}</p>
                    )}
                    <span className="iki-partner-link">
                      View profile <i className="bi bi-arrow-right"></i>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ---------- all partners ---------- */}
          <div className="iki-partners-all">
            <div className="iki-partners-head">
              <span className="iki-kicker">Directory</span>
              <h2 className="iki-section-title">All partners</h2>
              <p className="iki-lead">
                Browse the full network of organizations we collaborate with.
              </p>
            </div>

            {loading ? (
              <div className="iki-partners-grid">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="iki-partner-card iki-partner-skel">
                    <div className="iki-partner-logo" />
                    <div
                      className="iki-partner-skel-bar"
                      style={{ width: "70%" }}
                    />
                    <div
                      className="iki-partner-skel-bar"
                      style={{ width: "40%", height: "0.7rem" }}
                    />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="iki-partners-empty">
                <p className="iki-partners-empty-title">
                  Could not load partners
                </p>
                <p className="iki-partners-empty-sub">{error}</p>
              </div>
            ) : partners.length === 0 ? (
              <div className="iki-partners-empty">
                <p className="iki-partners-empty-sub">No partners yet.</p>
              </div>
            ) : (
              <>
                {types.length > 1 && (
                  <div className="iki-partners-filters">
                    <button
                      type="button"
                      className={`iki-filter-tab ${
                        activeType === "all" ? "is-active" : ""
                      }`}
                      onClick={() => setActiveType("all")}
                    >
                      All{" "}
                      <span className="iki-filter-count">
                        {partners.length}
                      </span>
                    </button>
                    {types.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        className={`iki-filter-tab ${
                          activeType === t.key ? "is-active" : ""
                        }`}
                        onClick={() => setActiveType(t.key)}
                      >
                        {t.label}{" "}
                        <span className="iki-filter-count">{t.count}</span>
                      </button>
                    ))}
                  </div>
                )}

                {visible.length === 0 ? (
                  <div className="iki-partners-empty">
                    <p className="iki-partners-empty-sub">
                      No partners in this category.
                    </p>
                  </div>
                ) : (
                  <div className="iki-partners-grid">
                    {visible.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="iki-partner-card"
                        onClick={() => setSelected(p)}
                        aria-label={`View ${p.name}`}
                      >
                        <div className="iki-partner-logo">
                          {p.logo ? (
                            <img src={p.logo} alt={p.name} loading="lazy" />
                          ) : (
                            <div
                              className="iki-partner-initials"
                              style={{ background: getAccent(p.type) }}
                            >
                              {getInitials(p.name)}
                            </div>
                          )}
                        </div>
                        <div className="iki-partner-card-body">
                          <h4>{p.name}</h4>
                          <span className="iki-partner-type-label">
                            {p.typeLabel}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* ---------- CTA ---------- */}
          <div className="iki-partner-cta">
            <div className="iki-partner-cta-text">
              <span className="iki-partner-cta-icon" aria-hidden="true">
                <i className="bi bi-people-fill"></i>
              </span>
              <div className="iki-partner-cta-copy">
                <strong>Become a partner</strong>
                <span className="iki-partner-cta-sub">
                  Have a project, program, or research idea? Let&apos;s explore
                  how we can work together.
                </span>
              </div>
            </div>
            <Link href="/contact" className="iki-btn-outline">
              Get in touch <i className="bi bi-arrow-right ms-1"></i>
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- modal ---------- */}
      {selected && (
        <div
          className="iki-partner-modal-backdrop"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="iki-partner-modal-title"
        >
          <div
            className="iki-partner-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="iki-partner-modal-close"
              onClick={() => setSelected(null)}
              aria-label="Close"
              autoFocus
            >
              <i className="bi bi-x-lg"></i>
            </button>

            <div className="iki-partner-modal-header">
              <div className="iki-partner-modal-logo">
                {selected.logo ? (
                  <img src={selected.logo} alt={selected.name} />
                ) : (
                  <div
                    className="iki-partner-initials iki-partner-initials-lg"
                    style={{ background: getAccent(selected.type) }}
                  >
                    {getInitials(selected.name)}
                  </div>
                )}
              </div>
              <div className="iki-partner-modal-headline">
                <span
                  className="iki-partner-type-pill"
                  style={{
                    color: getAccent(selected.type),
                    borderColor: getAccent(selected.type) + "33",
                  }}
                >
                  {selected.typeLabel}
                </span>
                <h2 id="iki-partner-modal-title">{selected.name}</h2>
                {selected.country && (
                  <p className="iki-partner-modal-country">
                    <i className="bi bi-geo-alt-fill me-1"></i>
                    {selected.country}
                  </p>
                )}
              </div>
            </div>

            <div className="iki-partner-modal-body">
              {selected.description ? (
                <p className="iki-partner-modal-desc">{selected.description}</p>
              ) : (
                <p className="iki-partner-modal-desc iki-partner-modal-desc-muted">
                  No description available for this partner.
                </p>
              )}

              <div className="iki-partner-modal-actions">
                {selected.website && (
                  <a
                    href={selected.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="iki-partner-action-primary"
                  >
                    <i className="bi bi-globe2 me-2"></i>
                    Visit website
                  </a>
                )}
                {selected.email && (
                  <a
                    href={`mailto:${selected.email}`}
                    className="iki-partner-action-secondary"
                  >
                    <i className="bi bi-envelope me-2"></i>
                    {selected.email}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .iki-partners-section {
          --brand-navy: #003b7a;
          --brand-blue: #0072ce;
          --text: #1e293b;
          --muted: #64748b;
          --card: #ffffff;
          --radius: 20px;
          --shadow: 0 20px 40px -12px rgba(0, 59, 122, 0.15);
          --gap: 1.25rem;

          padding: clamp(3rem, 7vh, 5rem) 0;
          background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
          color: var(--text);
        }

        .iki-partners-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(1rem, 4vw, 2rem);
        }

        .iki-kicker {
          display: inline-block;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--brand-blue);
          margin-bottom: 0.75rem;
        }

        .iki-section-title {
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

        /* ---------- stats ---------- */
        .iki-partners-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: clamp(2rem, 4vw, 3rem);
          padding: 1.5rem;
          border-radius: var(--radius);
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
          box-shadow: 0 14px 30px -12px rgba(0, 59, 122, 0.4);
        }

        .iki-partners-stat {
          text-align: center;
          padding: 0.5rem 0;
        }

        .iki-partners-stat-num {
          display: block;
          font-size: clamp(1.75rem, 4vw, 2.5rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1;
        }

        .iki-partners-stat-label {
          display: block;
          margin-top: 0.35rem;
          font-size: 0.8rem;
          font-weight: 500;
          opacity: 0.9;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }

        /* ---------- sections ---------- */
        .iki-partners-featured {
          margin-bottom: clamp(3rem, 6vw, 4.5rem);
        }

        .iki-partners-head {
          margin-bottom: 2rem;
        }

        .iki-partners-all {
          margin-bottom: clamp(2rem, 4vw, 3rem);
        }

        /* ---------- featured grid ---------- */
        .iki-featured-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: var(--gap);
        }

        .iki-featured-card {
          background: var(--card);
          border-radius: var(--radius);
          padding: 1.5rem;
          border: 1px solid rgba(15, 23, 42, 0.06);
          box-shadow: 0 10px 30px -15px rgba(0, 59, 122, 0.25);
          cursor: pointer;
          text-align: left;
          font-family: inherit;
          color: inherit;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .iki-featured-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px -12px rgba(0, 59, 122, 0.35);
        }

        .iki-featured-card:focus-visible {
          outline: 3px solid rgba(0, 114, 206, 0.4);
          outline-offset: 2px;
        }

        .iki-featured-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          margin-bottom: 0.5rem;
        }

        .iki-featured-logo {
          width: 64px;
          height: 64px;
          flex-shrink: 0;
          border-radius: 12px;
          overflow: hidden;
          background: #f8fafc;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px;
          border: 1px solid rgba(15, 23, 42, 0.06);
        }

        .iki-featured-logo img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
        }

        .iki-featured-card h3 {
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--brand-navy);
          margin: 0;
          letter-spacing: -0.01em;
          line-height: 1.3;
        }

        .iki-featured-desc {
          font-size: 0.85rem;
          line-height: 1.55;
          color: var(--muted);
          margin: 0;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .iki-partner-country {
          font-size: 0.78rem;
          color: var(--muted);
          margin: 0;
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
        }

        .iki-partner-link {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          margin-top: auto;
          padding-top: 0.5rem;
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--brand-blue);
        }

        .iki-partner-link i {
          transition: transform 0.2s ease;
        }

        .iki-featured-card:hover .iki-partner-link i {
          transform: translateX(3px);
        }

        /* ---------- type pill ---------- */
        .iki-partner-type-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.28rem 0.7rem;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          background: rgba(255, 255, 255, 0.5);
          border: 1px solid currentColor;
          white-space: nowrap;
        }

        /* ---------- filters ---------- */
        .iki-partners-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .iki-filter-tab {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.55rem 1rem;
          border-radius: 999px;
          border: 1.5px solid #e2e8f0;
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
          background: linear-gradient(135deg, #003b7a, #0072ce);
          color: #ffffff;
          border-color: transparent;
          box-shadow: 0 4px 12px rgba(0, 59, 122, 0.25);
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
          color: currentColor;
        }

        .iki-filter-tab.is-active .iki-filter-count {
          background: rgba(255, 255, 255, 0.22);
        }

        /* ---------- partner grid ---------- */
        .iki-partners-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: var(--gap);
        }

        .iki-partner-card {
          background: var(--card);
          border-radius: var(--radius);
          padding: 1.25rem 1rem 1.1rem;
          border: 1px solid rgba(15, 23, 42, 0.06);
          box-shadow: 0 10px 30px -15px rgba(0, 59, 122, 0.2);
          cursor: pointer;
          text-align: center;
          font-family: inherit;
          color: inherit;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
          transition: transform 0.2s ease, box-shadow 0.2s ease,
            border-color 0.2s ease;
        }

        .iki-partner-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px -12px rgba(0, 59, 122, 0.3);
          border-color: rgba(0, 114, 206, 0.2);
        }

        .iki-partner-card:focus-visible {
          outline: 3px solid rgba(0, 114, 206, 0.4);
          outline-offset: 2px;
        }

        .iki-partner-logo {
          width: 100%;
          aspect-ratio: 4 / 3;
          border-radius: 12px;
          background: #f8fafc;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          border: 1px solid rgba(15, 23, 42, 0.05);
          overflow: hidden;
        }

        .iki-partner-logo img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          transition: transform 0.3s ease;
        }

        .iki-partner-card:hover .iki-partner-logo img {
          transform: scale(1.05);
        }

        .iki-partner-initials {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-weight: 700;
          font-size: 1.25rem;
          letter-spacing: 0.02em;
        }

        .iki-partner-initials-lg {
          width: 100px;
          height: 100px;
          font-size: 2rem;
        }

        .iki-partner-card-body {
          text-align: center;
        }

        .iki-partner-card-body h4 {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--brand-navy);
          margin: 0 0 0.25rem;
          line-height: 1.35;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .iki-partner-type-label {
          font-size: 0.72rem;
          color: var(--muted);
          font-weight: 500;
        }

        /* ---------- skeleton ---------- */
        .iki-partner-skel {
          cursor: default;
          pointer-events: none;
          opacity: 0.55;
        }

        .iki-partner-skel:hover {
          transform: none;
          box-shadow: 0 10px 30px -15px rgba(0, 59, 122, 0.2);
        }

        .iki-partner-skel .iki-partner-logo {
          background: #e2e8f0;
        }

        .iki-partner-skel-bar {
          height: 0.85rem;
          background: #e2e8f0;
          border-radius: 4px;
          margin: 0.4rem auto 0;
        }

        /* ---------- empty ---------- */
        .iki-partners-empty {
          text-align: center;
          padding: 3rem 1rem;
          border-radius: var(--radius);
          background: #ffffff;
          border: 1px dashed #cbd5e1;
        }

        .iki-partners-empty-title {
          color: #b91c1c;
          font-weight: 600;
          margin: 0 0 0.5rem;
        }

        .iki-partners-empty-sub {
          color: var(--muted);
          font-size: 0.9rem;
          margin: 0;
        }

        /* ---------- CTA strip ---------- */
        .iki-partner-cta {
          margin-top: clamp(2rem, 4vw, 3rem);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1.25rem 1.75rem;
          border-radius: 16px;
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
          box-shadow: 0 14px 30px -12px rgba(0, 59, 122, 0.35);
        }

        .iki-partner-cta-text {
          display: flex;
          align-items: center;
          gap: 1rem;
          min-width: 0;
        }

        .iki-partner-cta-icon {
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
          font-size: 1.5rem;
          line-height: 1;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28),
            0 6px 16px rgba(0, 0, 0, 0.15);
        }

        .iki-partner-cta-icon i {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          font-size: 1.5rem;
          line-height: 1;
          color: #ffffff;
        }

        .iki-partner-cta-icon i::before {
          display: block;
          line-height: 1;
          vertical-align: 0;
        }

        .iki-partner-cta-copy {
          min-width: 0;
        }

        .iki-partner-cta-copy strong {
          display: block;
          font-size: 1rem;
          font-weight: 700;
          line-height: 1.25;
          color: #ffffff;
        }

        .iki-partner-cta-sub {
          display: block;
          margin-top: 2px;
          font-size: 0.85rem;
          opacity: 0.92;
          line-height: 1.45;
        }

        .iki-btn-outline {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.65rem 1.25rem;
          border-radius: 999px;
          border: 1.5px solid rgba(255, 255, 255, 0.7);
          background: transparent;
          color: #ffffff;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.15s ease, transform 0.15s ease;
          font-family: inherit;
          white-space: nowrap;
          text-decoration: none;
        }

        .iki-btn-outline:hover {
          background: rgba(255, 255, 255, 0.14);
          transform: translateY(-1px);
          color: #ffffff;
        }

        /* ---------- modal ---------- */
        .iki-partner-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(1rem, 3vw, 2rem);
          z-index: 1050;
          animation: iki-partner-fade-in 0.2s ease;
        }

        @keyframes iki-partner-fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes iki-partner-pop-in {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .iki-partner-modal {
          position: relative;
          background: #ffffff;
          border-radius: 20px;
          width: 100%;
          max-width: 640px;
          max-height: 92vh;
          overflow-y: auto;
          box-shadow: 0 30px 60px -20px rgba(0, 59, 122, 0.5);
          animation: iki-partner-pop-in 0.22s ease;
          scrollbar-width: thin;
        }

        .iki-partner-modal::-webkit-scrollbar {
          width: 8px;
        }

        .iki-partner-modal::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }

        .iki-partner-modal-close {
          position: absolute;
          top: 1rem;
          right: 1rem;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 1px solid rgba(15, 23, 42, 0.08);
          background: rgba(255, 255, 255, 0.97);
          color: var(--brand-navy);
          font-size: 1rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0, 59, 122, 0.18);
          transition: background 0.15s ease, color 0.15s ease,
            transform 0.15s ease;
          z-index: 2;
        }

        .iki-partner-modal-close:hover {
          background: var(--brand-navy);
          color: #ffffff;
          transform: scale(1.05);
        }

        .iki-partner-modal-header {
          display: flex;
          gap: 1.25rem;
          align-items: center;
          padding: 2rem 2.5rem 1.75rem;
          border-bottom: 1px solid rgba(15, 23, 42, 0.06);
          background: linear-gradient(
            135deg,
            rgba(0, 59, 122, 0.03),
            rgba(0, 114, 206, 0.05)
          );
          border-radius: 20px 20px 0 0;
        }

        .iki-partner-modal-logo {
          width: 100px;
          height: 100px;
          flex-shrink: 0;
          border-radius: 16px;
          overflow: hidden;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px;
          box-shadow: 0 8px 24px -8px rgba(0, 59, 122, 0.35);
          border: 1px solid rgba(15, 23, 42, 0.06);
        }

        .iki-partner-modal-logo img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
        }

        .iki-partner-modal-headline {
          flex: 1;
          min-width: 0;
        }

        .iki-partner-modal-headline h2 {
          font-size: clamp(1.25rem, 2.5vw, 1.6rem);
          font-weight: 800;
          color: var(--brand-navy);
          margin: 0.5rem 0 0.35rem;
          letter-spacing: -0.02em;
          line-height: 1.2;
        }

        .iki-partner-modal-country {
          font-size: 0.85rem;
          color: var(--muted);
          margin: 0;
        }

        .iki-partner-modal-body {
          padding: 1.75rem 2.5rem 2.25rem;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .iki-partner-modal-desc {
          font-size: 0.95rem;
          line-height: 1.75;
          color: #334155;
          margin: 0;
          text-align: justify;
          text-align-last: left;
        }

        .iki-partner-modal-desc-muted {
          color: #94a3b8;
          font-style: italic;
          text-align: center;
        }

        .iki-partner-modal-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
        }

        .iki-partner-action-primary {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.75rem 1.4rem;
          border-radius: 999px;
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
          font-size: 0.85rem;
          font-weight: 600;
          text-decoration: none;
          box-shadow: 0 8px 20px rgba(0, 59, 122, 0.25);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }

        .iki-partner-action-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(0, 59, 122, 0.35);
          color: #ffffff;
        }

        .iki-partner-action-secondary {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.75rem 1.4rem;
          border-radius: 999px;
          border: 1.5px solid #e2e8f0;
          background: #ffffff;
          color: var(--brand-navy);
          font-size: 0.85rem;
          font-weight: 600;
          text-decoration: none;
          transition: border-color 0.15s ease, color 0.15s ease;
        }

        .iki-partner-action-secondary:hover {
          border-color: var(--brand-blue);
          color: var(--brand-blue);
        }

        @media (max-width: 768px) {
          .iki-partners-stats {
            padding: 1.25rem 1rem;
          }
        }

        @media (max-width: 576px) {
          .iki-partners-stats {
            grid-template-columns: 1fr;
            gap: 0.25rem;
          }

          .iki-partners-stat {
            display: flex;
            align-items: baseline;
            justify-content: center;
            gap: 0.5rem;
          }

          .iki-partner-cta {
            flex-direction: column;
            align-items: stretch;
          }

          .iki-partner-cta .iki-btn-outline {
            width: 100%;
          }

          .iki-partner-modal-header {
            flex-direction: column;
            align-items: center;
            text-align: center;
            padding: 1.75rem 1.5rem 1.5rem;
            gap: 1rem;
          }

          .iki-partner-modal-logo {
            width: 90px;
            height: 90px;
          }

          .iki-partner-modal-body {
            padding: 1.5rem 1.5rem 1.75rem;
          }

          .iki-partner-modal-actions {
            flex-direction: column;
          }

          .iki-partner-action-primary,
          .iki-partner-action-secondary {
            justify-content: center;
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}