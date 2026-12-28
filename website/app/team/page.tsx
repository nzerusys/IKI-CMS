"use client";

import { useEffect, useRef, useState } from "react";
import PageHero from "@/components/PageHero";
import { apiFetch, mediaUrl } from "@/lib/api";

// ---------- constants ----------
const SOCIAL_META = {
  linkedin: { icon: "bi-linkedin", label: "LinkedIn", color: "#0A66C2" },
  twitter: { icon: "bi-twitter-x", label: "X (Twitter)", color: "#000000" },
  facebook: { icon: "bi-facebook", label: "Facebook", color: "#1877F2" },
} as const;

// ---------- backend shapes ----------
type ListItem = { type: "bullet" | "number"; text: string };

type BackendTeamMember = {
  id: number;
  full_name: string;
  position_title: string;
  photo: string | null;
  education_items: ListItem[];
  relevant_experience: string;
  facebook_url: string;
  linkedin_url: string;
  x_url: string;
  publications_items: ListItem[];
  include_education: boolean;
  include_experience: boolean;
  include_facebook: boolean;
  include_linkedin: boolean;
  include_x: boolean;
  include_publications: boolean;
};

type BackendGallery = {
  id: number;
  cover_image: string | null;
  featured: boolean;
  created_at: string;
  images?: { id: number; image: string | null }[];
};

// ---------- frontend shape ----------
type TeamMember = {
  id: number;
  name: string;
  role: string;
  photo: string | null;
  relevantExperience: string;
  qualifications: ListItem[];
  publications: ListItem[];
  socials: Record<string, string>;
};

function transform(b: BackendTeamMember): TeamMember {
  const socials: Record<string, string> = {};
  if (b.include_linkedin && b.linkedin_url) socials.linkedin = b.linkedin_url;
  if (b.include_x && b.x_url) socials.twitter = b.x_url;
  if (b.include_facebook && b.facebook_url) socials.facebook = b.facebook_url;

  return {
    id: b.id,
    name: b.full_name,
    role: b.position_title,
    photo: mediaUrl(b.photo),
    relevantExperience: b.include_experience ? b.relevant_experience || "" : "",
    qualifications: b.include_education ? b.education_items : [],
    publications: b.include_publications ? b.publications_items : [],
    socials,
  };
}

// ============================================================
// PAGE
// ============================================================

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroImage, setHeroImage] = useState<string | null>(null);

  const [selected, setSelected] = useState<TeamMember | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // ---------- fetch team ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const data: BackendTeamMember[] = await apiFetch("/api/public/team/");
        if (!cancelled) setMembers(data.map(transform));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load team.");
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
        const galleries: BackendGallery[] = await apiFetch("/api/public/galleries/");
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
        // Non-fatal — the hero just renders without a background image.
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

  // ---------- modal: scroll tracking for sticky bar ----------
  useEffect(() => {
    if (!selected) return;
    const modal = modalRef.current;
    if (!modal) return;

    modal.scrollTop = 0;

    const onScroll = () => {
      const header = headerRef.current;
      if (!header) return;
      const headerBottom = header.offsetTop + header.offsetHeight;
      setScrolled(modal.scrollTop + 40 >= headerBottom);
    };
    modal.addEventListener("scroll", onScroll, { passive: true });
    return () => modal.removeEventListener("scroll", onScroll);
  }, [selected]);

  function openMember(m: TeamMember) {
    setScrolled(false);
    setSelected(m);
  }

  return (
    <>
      <PageHero
        badge="Our Team"
        title="Dedicated & Experienced Team Members"
        subtitle="Leadership, researchers, management, and key personnel driving IKI's mission. Click any profile to view their full background."
        image={heroImage}
      />

      <section className="iki-team-section">
        <div className="iki-team-container">
          {loading ? (
            <div className="iki-team-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="iki-team-card iki-team-card-skeleton">
                  <div className="iki-team-photo" />
                  <div className="iki-team-info">
                    <div className="iki-team-skel-bar" style={{ width: "80%" }} />
                    <div
                      className="iki-team-skel-bar"
                      style={{ width: "55%", height: "0.7rem" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="iki-team-empty">
              <p className="iki-team-empty-title">Could not load team</p>
              <p className="iki-team-empty-sub">{error}</p>
            </div>
          ) : members.length === 0 ? (
            <div className="iki-team-empty">
              <p className="iki-team-empty-sub">No team members yet.</p>
            </div>
          ) : (
            <div className="iki-team-grid">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="iki-team-card"
                  onClick={() => openMember(m)}
                  aria-label={`View profile of ${m.name}`}
                >
                  <div className="iki-team-photo">
                    {m.photo ? (
                      <img src={m.photo} alt={m.name} loading="lazy" />
                    ) : (
                      <div className="iki-team-initials">
                        {m.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="iki-team-info">
                    <h5>{m.name}</h5>
                    <p>{m.role}</p>
                    <span className="iki-team-view">
                      View Profile <i className="bi bi-arrow-right"></i>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {selected && (
        <div
          className="iki-team-modal-backdrop"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="iki-team-modal-title"
        >
          <div
            className="iki-team-modal"
            ref={modalRef}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky bar */}
            <div className="iki-team-modal-sticky-wrap">
              <div
                className={`iki-team-modal-sticky ${
                  scrolled ? "show" : ""
                }`}
              >
                {selected.photo && (
                  <img
                    src={selected.photo}
                    alt={selected.name}
                    className="iki-team-modal-sticky-photo"
                  />
                )}
                <div className="iki-team-modal-sticky-meta">
                  <div className="iki-team-modal-sticky-name">
                    {selected.name}
                  </div>
                  <div className="iki-team-modal-sticky-role">
                    {selected.role}
                  </div>
                </div>

                {Object.keys(selected.socials).length > 0 && (
                  <div className="iki-team-modal-sticky-socials">
                    {Object.entries(selected.socials).map(([key, url]) => {
                      const meta =
                        SOCIAL_META[key as keyof typeof SOCIAL_META];
                      if (!url || !meta) return null;
                      return (
                        <a
                          key={key}
                          href={url}
                          className="iki-team-sticky-social"
                          style={{ background: meta.color }}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${selected.name} on ${meta.label}`}
                          title={meta.label}
                        >
                          <i className={`bi ${meta.icon}`}></i>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="iki-team-modal-close"
                onClick={() => setSelected(null)}
                aria-label="Close profile"
                autoFocus
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {/* Header */}
            <div className="iki-team-modal-header" ref={headerRef}>
              <div className="iki-team-modal-photo">
                {selected.photo ? (
                  <img src={selected.photo} alt={selected.name} />
                ) : (
                  <div className="iki-team-initials iki-team-initials-lg">
                    {selected.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="iki-team-modal-headline">
                <h2 id="iki-team-modal-title">{selected.name}</h2>
                <p className="iki-team-modal-role">{selected.role}</p>

                {Object.keys(selected.socials).length > 0 && (
                  <div className="iki-team-socials">
                    {Object.entries(selected.socials).map(([key, url]) => {
                      const meta =
                        SOCIAL_META[key as keyof typeof SOCIAL_META];
                      if (!url || !meta) return null;
                      return (
                        <a
                          key={key}
                          href={url}
                          className="iki-team-social-pill"
                          style={{ background: meta.color }}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${selected.name} on ${meta.label}`}
                        >
                          <i className={`bi ${meta.icon}`}></i>
                          {meta.label}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* CV-style body */}
            <div className="iki-team-modal-body">
              {selected.relevantExperience && (
                <section>
                  <CVSectionHeading
                    icon="bi-briefcase-fill"
                    title="Professional Experience"
                  />
                  {selected.relevantExperience
                    .split(/\n\s*\n/)
                    .map((para, i) => (
                      <p key={i} className="iki-team-cv-text">
                        {para}
                      </p>
                    ))}
                </section>
              )}

              {selected.qualifications.length > 0 && (
                <section>
                  <CVSectionHeading
                    icon="bi-mortarboard-fill"
                    title="Education & Qualifications"
                  />
                  <div className="iki-team-cv-list">
                    {selected.qualifications.map((q, i) => (
                      <div key={i} className="iki-team-cv-list-item">
                        <span className="iki-team-cv-bullet" />
                        <span className="iki-team-cv-list-text">{q.text}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {selected.publications.length > 0 && (
                <section>
                  <CVSectionHeading
                    icon="bi-file-earmark-text-fill"
                    title="Publications"
                  />
                  <div className="iki-team-cv-list">
                    {selected.publications.map((p, i) => (
                      <div key={i} className="iki-team-cv-list-item">
                        <span className="iki-team-cv-number">{i + 1}</span>
                        <span className="iki-team-cv-list-text iki-team-cv-list-text-sm">
                          {p.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {!selected.relevantExperience &&
                selected.qualifications.length === 0 &&
                selected.publications.length === 0 && (
                  <p className="iki-team-cv-empty">
                    No additional information available.
                  </p>
                )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .iki-team-section {
          --brand-navy: #003b7a;
          --brand-blue: #0072ce;
          --brand-red: #e31e24;
          --text: #1e293b;
          --muted: #64748b;
          --card: #ffffff;
          --radius: 20px;
          --shadow: 0 20px 40px -12px rgba(0, 59, 122, 0.15);
          --team-gap: 1.25rem;

          padding: clamp(3rem, 7vh, 5rem) 0;
          background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
          color: var(--text);
          min-height: 50vh;
        }

        .iki-team-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(1rem, 4vw, 2rem);
        }

        .iki-team-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: var(--team-gap);
        }

        .iki-team-card {
          flex: 0 0 calc((100% - var(--team-gap) * 3) / 4);
          max-width: 340px;
          display: flex;
          flex-direction: column;
          background: var(--card);
          border-radius: var(--radius);
          overflow: hidden;
          border: 1px solid rgba(15, 23, 42, 0.06);
          box-shadow: 0 10px 30px -15px rgba(0, 59, 122, 0.25);
          cursor: pointer;
          padding: 0;
          text-align: left;
          font-family: inherit;
          color: inherit;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .iki-team-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px -12px rgba(0, 59, 122, 0.35);
        }

        .iki-team-card:focus-visible {
          outline: 3px solid rgba(0, 114, 206, 0.4);
          outline-offset: 2px;
        }

        .iki-team-photo {
          position: relative;
          width: 100%;
          aspect-ratio: 1 / 1;
          overflow: hidden;
          background: #e2e8f0;
        }

        .iki-team-photo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.35s ease;
        }

        .iki-team-card:hover .iki-team-photo img {
          transform: scale(1.05);
        }

        .iki-team-initials {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #e2e8f0, #cbd5e1);
          color: #64748b;
          font-size: 2rem;
          font-weight: 700;
        }

        .iki-team-initials-lg {
          font-size: 3rem;
        }

        .iki-team-info {
          padding: 1.1rem 1.25rem 1.35rem;
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }

        .iki-team-info h5 {
          margin: 0;
          font-size: 1rem;
          font-weight: 700;
          color: var(--brand-navy);
          letter-spacing: -0.01em;
          line-height: 1.3;
        }

        .iki-team-info p {
          margin: 0;
          font-size: 0.82rem;
          color: var(--muted);
          line-height: 1.45;
        }

        .iki-team-view {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          margin-top: 0.55rem;
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--brand-blue);
        }

        .iki-team-view i {
          font-size: 0.72rem;
          transition: transform 0.2s ease;
        }

        .iki-team-card:hover .iki-team-view i {
          transform: translateX(3px);
        }

        /* Skeleton */
        .iki-team-card-skeleton {
          cursor: default;
          pointer-events: none;
          opacity: 0.55;
        }

        .iki-team-card-skeleton:hover {
          transform: none;
          box-shadow: 0 10px 30px -15px rgba(0, 59, 122, 0.25);
        }

        .iki-team-skel-bar {
          height: 0.9rem;
          background: #e2e8f0;
          border-radius: 4px;
          margin-bottom: 0.4rem;
        }

        .iki-team-empty {
          text-align: center;
          padding: 3rem 1rem;
        }

        .iki-team-empty-title {
          color: #b91c1c;
          font-weight: 600;
          margin: 0 0 0.5rem;
        }

        .iki-team-empty-sub {
          color: var(--muted);
          font-size: 0.9rem;
          margin: 0;
        }

        /* Modal */
        .iki-team-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(1rem, 3vw, 2rem);
          z-index: 1050;
          animation: iki-team-fade-in 0.2s ease;
        }

        @keyframes iki-team-fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes iki-team-pop-in {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .iki-team-modal {
          position: relative;
          background: #ffffff;
          border-radius: 20px;
          width: 100%;
          max-width: 760px;
          max-height: 92vh;
          overflow-y: auto;
          box-shadow: 0 30px 60px -20px rgba(0, 59, 122, 0.5);
          animation: iki-team-pop-in 0.22s ease;
          scrollbar-width: thin;
        }

        .iki-team-modal::-webkit-scrollbar {
          width: 8px;
        }

        .iki-team-modal::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }

        .iki-team-modal-sticky-wrap {
          position: sticky;
          top: 0;
          z-index: 10;
          height: 0;
          pointer-events: none;
        }

        .iki-team-modal-sticky {
          position: absolute;
          top: 0.85rem;
          left: 0.85rem;
          right: 3.85rem;
          display: flex;
          align-items: center;
          gap: 0.65rem;
          padding: 0.4rem 0.85rem 0.4rem 0.4rem;
          background: rgba(255, 255, 255, 0.97);
          backdrop-filter: blur(10px);
          border-radius: 999px;
          box-shadow: 0 8px 24px rgba(0, 59, 122, 0.18);
          border: 1px solid rgba(15, 23, 42, 0.06);
          opacity: 0;
          transform: translateY(-10px);
          transition: opacity 0.22s ease, transform 0.22s ease;
          pointer-events: none;
          min-width: 0;
        }

        .iki-team-modal-sticky.show {
          opacity: 1;
          transform: translateY(0);
          pointer-events: auto;
        }

        .iki-team-modal-sticky-photo {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          object-fit: cover;
          flex-shrink: 0;
          background: #e2e8f0;
        }

        .iki-team-modal-sticky-meta {
          flex: 1;
          min-width: 0;
        }

        .iki-team-modal-sticky-name {
          font-size: 0.88rem;
          font-weight: 700;
          color: var(--brand-navy);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          line-height: 1.2;
        }

        .iki-team-modal-sticky-role {
          font-size: 0.72rem;
          color: var(--muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          line-height: 1.3;
        }

        .iki-team-modal-sticky-socials {
          display: flex;
          gap: 0.35rem;
          flex-shrink: 0;
        }

        .iki-team-sticky-social {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-size: 0.7rem;
          text-decoration: none;
          transition: transform 0.15s ease;
        }

        .iki-team-sticky-social:hover {
          transform: scale(1.1);
        }

        .iki-team-modal-close {
          position: absolute;
          top: 0.85rem;
          right: 0.85rem;
          z-index: 11;
          pointer-events: auto;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 1px solid rgba(15, 23, 42, 0.08);
          background: rgba(255, 255, 255, 0.97);
          backdrop-filter: blur(10px);
          color: var(--brand-navy);
          font-size: 1rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0, 59, 122, 0.18);
          transition: background 0.15s ease, color 0.15s ease,
            transform 0.15s ease;
        }

        .iki-team-modal-close:hover {
          background: var(--brand-navy);
          color: #ffffff;
          transform: scale(1.05);
        }

        .iki-team-modal-header {
          display: flex;
          gap: 1.75rem;
          align-items: flex-start;
          padding: 2rem 2.5rem 1.75rem;
          border-bottom: 1px solid rgba(15, 23, 42, 0.06);
          background: linear-gradient(
            135deg,
            rgba(0, 59, 122, 0.03),
            rgba(0, 114, 206, 0.05)
          );
        }

        .iki-team-modal-photo {
          width: 160px;
          height: 160px;
          flex-shrink: 0;
          border-radius: 16px;
          overflow: hidden;
          background: #e2e8f0;
          box-shadow: 0 8px 24px -8px rgba(0, 59, 122, 0.35);
          border: 3px solid #ffffff;
        }

        .iki-team-modal-photo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .iki-team-modal-headline {
          flex: 1;
          min-width: 0;
          padding-top: 0.25rem;
        }

        .iki-team-modal-headline h2 {
          font-size: clamp(1.35rem, 2.5vw, 1.75rem);
          font-weight: 800;
          color: var(--brand-navy);
          margin: 0 0 0.35rem;
          letter-spacing: -0.02em;
          line-height: 1.2;
        }

        .iki-team-modal-role {
          font-size: 0.95rem;
          color: var(--brand-blue);
          font-weight: 600;
          margin: 0 0 1rem;
          line-height: 1.4;
        }

        .iki-team-socials {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .iki-team-social-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.45rem 0.85rem;
          border-radius: 999px;
          color: #ffffff;
          font-size: 0.78rem;
          font-weight: 600;
          text-decoration: none;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.12);
        }

        .iki-team-social-pill:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.2);
        }

        .iki-team-modal-body {
          padding: 2rem 2.5rem 2.5rem;
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .iki-team-cv-text {
          text-align: justify;
          text-align-last: left;
          line-height: 1.8;
          color: #334155;
          font-size: 0.95rem;
          margin: 0 0 1rem;
        }

        .iki-team-cv-text:last-child {
          margin-bottom: 0;
        }

        .iki-team-cv-list {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }

        .iki-team-cv-list-item {
          display: flex;
          gap: 0.9rem;
          align-items: flex-start;
        }

        .iki-team-cv-bullet {
          flex-shrink: 0;
          width: 0.55rem;
          height: 0.55rem;
          border-radius: 50%;
          background: linear-gradient(135deg, #003b7a, #0072ce);
          margin-top: 0.55rem;
          box-shadow: 0 0 0 3px rgba(0, 114, 206, 0.12);
        }

        .iki-team-cv-number {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 1.6rem;
          height: 1.6rem;
          border-radius: 0.5rem;
          background: linear-gradient(135deg, #003b7a, #0072ce);
          color: #ffffff;
          font-size: 0.72rem;
          font-weight: 700;
          box-shadow: 0 2px 6px rgba(0, 114, 206, 0.25);
        }

        .iki-team-cv-list-text {
          text-align: justify;
          text-align-last: left;
          line-height: 1.7;
          color: #334155;
          font-size: 0.95rem;
          flex: 1;
        }

        .iki-team-cv-list-text-sm {
          font-size: 0.9rem;
        }

        .iki-team-cv-empty {
          text-align: center;
          color: #94a3b8;
          font-size: 0.9rem;
          margin: 1rem 0;
        }

        @media (max-width: 992px) {
          .iki-team-card {
            flex: 0 0 calc((100% - var(--team-gap)) / 2);
          }
        }

        @media (max-width: 576px) {
          .iki-team-card {
            flex: 0 0 100%;
            max-width: 100%;
          }

          .iki-team-modal-header {
            flex-direction: column;
            align-items: center;
            text-align: center;
            padding: 1.75rem 1.5rem 1.5rem;
            gap: 1rem;
          }

          .iki-team-modal-photo {
            width: 130px;
            height: 130px;
          }

          .iki-team-modal-headline {
            padding-top: 0;
          }

          .iki-team-socials {
            justify-content: center;
          }

          .iki-team-modal-body {
            padding: 1.75rem 1.5rem 2rem;
            gap: 1.5rem;
          }

          .iki-team-modal-sticky {
            right: 3.5rem;
          }
        }
      `}</style>
    </>
  );
}

// ============================================================
// CV section heading
// ============================================================

function CVSectionHeading({
  icon,
  title,
}: {
  icon: string;
  title: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        marginBottom: "1.25rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "2.2rem",
          height: "2.2rem",
          borderRadius: "0.6rem",
          background: "linear-gradient(135deg, #003B7A, #0072CE)",
          color: "white",
          flexShrink: 0,
          boxShadow: "0 3px 10px rgba(0, 59, 122, 0.25)",
        }}
      >
        <i className={`bi ${icon}`} style={{ fontSize: "0.95rem" }}></i>
      </div>
      <h4
        style={{
          fontSize: "0.82rem",
          fontWeight: 700,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "#0f172a",
          margin: 0,
        }}
      >
        {title}
      </h4>
      <div
        style={{
          flex: 1,
          height: "1px",
          background:
            "linear-gradient(to right, #cbd5e1 0%, transparent 100%)",
        }}
      />
    </div>
  );
}