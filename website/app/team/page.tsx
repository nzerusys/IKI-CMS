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

const ROLE_CAT_META: Record<
  string,
  { label: string; gradient: string; color: string }
> = {
  leadership: {
    label: "Leadership",
    gradient: "linear-gradient(135deg, #E31E24, #B3121B)",
    color: "#E31E24",
  },
  senior: {
    label: "Senior Staff",
    gradient: "linear-gradient(135deg, #0A2444, #0E5AA7)",
    color: "#0E5AA7",
  },
  research: {
    label: "Research Team",
    gradient: "linear-gradient(135deg, #1E7AD1, #0E5AA7)",
    color: "#1E7AD1",
  },
  operations: {
    label: "Operations",
    gradient: "linear-gradient(135deg, #7AC143, #4F8A1F)",
    color: "#4F8A1F",
  },
  support: {
    label: "Support Staff",
    gradient: "linear-gradient(135deg, #6FC3F0, #1E7AD1)",
    color: "#1E7AD1",
  },
  other: {
    label: "Team Member",
    gradient: "linear-gradient(135deg, #64748B, #475569)",
    color: "#64748B",
  },
};

function roleMeta(key: string, label?: string) {
  const found = ROLE_CAT_META[key] || ROLE_CAT_META.other;
  return label ? { ...found, label } : found;
}

// ---------- backend shapes ----------
type ListItem = { type?: "bullet" | "number"; text: string };

type BackendTeamMember = {
  id: number;
  full_name: string;
  position_title: string;
  short_bio: string;
  photo: string | null;
  role_category: string;
  role_category_display?: string;
  display_order: number;
  areas_of_expertise_items: ListItem[];
  technical_skills_items: ListItem[];
  languages_items: ListItem[];
  research_interests_items: ListItem[];
  certifications_items: ListItem[];
  awards_items: ListItem[];
  education_items: ListItem[];
  relevant_experience: string;
  publications_items: ListItem[];
  email: string;
  phone: string;
  location: string;
  facebook_url: string;
  linkedin_url: string;
  x_url: string;
  include_areas_of_expertise: boolean;
  include_technical_skills: boolean;
  include_languages: boolean;
  include_research_interests: boolean;
  include_certifications: boolean;
  include_awards: boolean;
  include_education: boolean;
  include_experience: boolean;
  include_publications: boolean;
  include_email: boolean;
  include_phone: boolean;
  include_location: boolean;
  include_facebook: boolean;
  include_linkedin: boolean;
  include_x: boolean;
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
  roleCategory: string;
  roleCategoryLabel: string;
  shortBio: string;
  photo: string | null;
  relevantExperience: string;
  qualifications: ListItem[];
  publications: ListItem[];
  areasOfExpertise: ListItem[];
  technicalSkills: ListItem[];
  languages: ListItem[];
  researchInterests: ListItem[];
  certifications: ListItem[];
  awards: ListItem[];
  email: string;
  phone: string;
  location: string;
  socials: Record<string, string>;
};

function transform(b: BackendTeamMember): TeamMember {
  const socials: Record<string, string> = {};
  if (b.include_linkedin && b.linkedin_url) socials.linkedin = b.linkedin_url;
  if (b.include_x && b.x_url) socials.twitter = b.x_url;
  if (b.include_facebook && b.facebook_url) socials.facebook = b.facebook_url;

  return {
    id: b.id,
    name: b.full_name || "Team member",
    role: b.position_title || "",
    roleCategory: b.role_category || "other",
    roleCategoryLabel:
      b.role_category_display || roleMeta(b.role_category || "other").label,
    shortBio: b.short_bio || "",
    photo: mediaUrl(b.photo),
    relevantExperience: b.include_experience
      ? b.relevant_experience || ""
      : "",
    qualifications: b.include_education ? b.education_items || [] : [],
    publications: b.include_publications ? b.publications_items || [] : [],
    areasOfExpertise: b.include_areas_of_expertise
      ? b.areas_of_expertise_items || []
      : [],
    technicalSkills: b.include_technical_skills
      ? b.technical_skills_items || []
      : [],
    languages: b.include_languages ? b.languages_items || [] : [],
    researchInterests: b.include_research_interests
      ? b.research_interests_items || []
      : [],
    certifications: b.include_certifications
      ? b.certifications_items || []
      : [],
    awards: b.include_awards ? b.awards_items || [] : [],
    email: b.include_email ? b.email || "" : "",
    phone: b.include_phone ? b.phone || "" : "",
    location: b.include_location ? b.location || "" : "",
    socials,
  };
}

function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (
    parts[0].charAt(0).toUpperCase() +
    parts[parts.length - 1].charAt(0).toUpperCase()
  );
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
      try {
        const data: BackendTeamMember[] = await apiFetch("/api/public/team/");
        if (!cancelled) setMembers(data.map(transform));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load team."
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

  // ---------- hero image from latest featured gallery ----------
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
        // Non-fatal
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

  // ---------- modal: sticky header scroll tracking ----------
  useEffect(() => {
    if (!selected) return;
    const modal = modalRef.current;
    if (!modal) return;

    modal.scrollTop = 0;

    const onScroll = () => {
      const header = headerRef.current;
      if (!header) return;
      const modalRect = modal.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const headerBottomRelative = headerRect.bottom - modalRect.top;
      setScrolled(headerBottomRelative <= 90);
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
                    <div
                      className="iki-team-skel-bar"
                      style={{ width: "60%", height: "0.7rem" }}
                    />
                    <div
                      className="iki-team-skel-bar"
                      style={{ width: "85%" }}
                    />
                    <div
                      className="iki-team-skel-bar"
                      style={{ width: "50%", height: "0.7rem" }}
                    />
                    <div
                      className="iki-team-skel-bar"
                      style={{ width: "100%", height: "0.6rem" }}
                    />
                    <div
                      className="iki-team-skel-bar"
                      style={{ width: "90%", height: "0.6rem" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="iki-team-empty">
              <div className="iki-team-empty-icon">
                <i className="bi bi-exclamation-circle" />
              </div>
              <p className="iki-team-empty-title">Could not load team</p>
              <p className="iki-team-empty-sub">{error}</p>
            </div>
          ) : members.length === 0 ? (
            <div className="iki-team-empty">
              <div className="iki-team-empty-icon">
                <i className="bi bi-people" />
              </div>
              <p className="iki-team-empty-title">No team members yet</p>
              <p className="iki-team-empty-sub">
                Profiles will appear here as team members are added.
              </p>
            </div>
          ) : (
            <div className="iki-team-grid">
              {members.map((m) => {
                const rc = roleMeta(m.roleCategory, m.roleCategoryLabel);
                return (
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
                          {initials(m.name)}
                        </div>
                      )}
                      <span
                        className="iki-team-cat-pill"
                        style={{ background: rc.gradient }}
                      >
                        {rc.label}
                      </span>
                    </div>
                    <div className="iki-team-info">
                      <h5>{m.name}</h5>
                      {m.role && <p className="iki-team-role">{m.role}</p>}
                      {m.shortBio && (
                        <p className="iki-team-bio">{m.shortBio}</p>
                      )}
                      <span className="iki-team-view">
                        View Profile
                        <span className="iki-team-view-icon">
                          <i className="bi bi-arrow-right" />
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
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
            {/* Sticky mini-header */}
            <div className="iki-team-modal-sticky-wrap">
              <div
                className={`iki-team-modal-sticky ${
                  scrolled ? "show" : ""
                }`}
              >
                <div className="iki-team-modal-sticky-photo-wrap">
                  {selected.photo ? (
                    <img
                      src={selected.photo}
                      alt={selected.name}
                      className="iki-team-modal-sticky-photo"
                    />
                  ) : (
                    <div className="iki-team-modal-sticky-initials">
                      {initials(selected.name)}
                    </div>
                  )}
                </div>

                <div className="iki-team-modal-sticky-meta">
                  <div className="iki-team-modal-sticky-name">
                    {selected.name}
                  </div>
                  {selected.role && (
                    <div className="iki-team-modal-sticky-role">
                      {selected.role}
                    </div>
                  )}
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

            {/* Main header */}
            <div className="iki-team-modal-header" ref={headerRef}>
              <div className="iki-team-modal-photo">
                {selected.photo ? (
                  <img src={selected.photo} alt={selected.name} />
                ) : (
                  <div className="iki-team-initials iki-team-initials-lg">
                    {initials(selected.name)}
                  </div>
                )}
              </div>

              <div className="iki-team-modal-headline">
                <span
                  className="iki-team-cat-pill iki-team-cat-pill-lg"
                  style={{
                    background: roleMeta(
                      selected.roleCategory,
                      selected.roleCategoryLabel
                    ).gradient,
                  }}
                >
                  {roleMeta(
                    selected.roleCategory,
                    selected.roleCategoryLabel
                  ).label}
                </span>

                <h2 id="iki-team-modal-title">{selected.name}</h2>
                {selected.role && (
                  <p className="iki-team-modal-role">{selected.role}</p>
                )}
                {selected.shortBio && (
                  <p className="iki-team-modal-bio">{selected.shortBio}</p>
                )}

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

            {/* Body — left: larger/wider | right: smaller/compact */}
            <div className="iki-team-modal-body">
              {/* LEFT — narrative content */}
              <div className="iki-team-modal-main">
                {selected.relevantExperience && (
                  <section>
                    <CVSectionHeading
                      icon="bi-briefcase-fill"
                      title="Professional Experience"
                      gradient="linear-gradient(135deg, #1E7AD1, #0E5AA7)"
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

                {selected.publications.length > 0 && (
                  <section>
                    <CVSectionHeading
                      icon="bi-file-earmark-text-fill"
                      title="Publications"
                      gradient="linear-gradient(135deg, #0A2444, #07182E)"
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
                  selected.publications.length === 0 &&
                  selected.qualifications.length === 0 &&
                  selected.areasOfExpertise.length === 0 &&
                  selected.technicalSkills.length === 0 &&
                  selected.languages.length === 0 &&
                  selected.researchInterests.length === 0 &&
                  selected.certifications.length === 0 &&
                  selected.awards.length === 0 &&
                  !selected.email &&
                  !selected.phone &&
                  !selected.location && (
                    <p className="iki-team-cv-empty">
                      No additional information available.
                    </p>
                  )}
              </div>

              {/* RIGHT — compact / short content */}
              <aside className="iki-team-modal-side">
                {selected.qualifications.length > 0 && (
                  <div className="iki-team-side-block">
                    <SideSectionHeading
                      icon="bi-mortarboard-fill"
                      title="Education & Qualifications"
                      gradient="linear-gradient(135deg, #1E7AD1, #0E5AA7)"
                    />
                    <div className="iki-team-side-numbered">
                      {selected.qualifications.map((q, i) => (
                        <div key={i} className="iki-team-side-num-item">
                          <span className="iki-team-side-num">{i + 1}</span>
                          <span>{q.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected.areasOfExpertise.length > 0 && (
                  <div className="iki-team-side-block">
                    <SideSectionHeading
                      icon="bi-lightning-charge-fill"
                      title="Areas of Expertise"
                      gradient="linear-gradient(135deg, #1E7AD1, #0E5AA7)"
                    />
                    <ul className="iki-team-side-list">
                      {selected.areasOfExpertise.map((item, i) => (
                        <li key={i}>
                          <span className="iki-team-side-dot blue" />
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.technicalSkills.length > 0 && (
                  <div className="iki-team-side-block">
                    <SideSectionHeading
                      icon="bi-tools"
                      title="Technical Skills"
                      gradient="linear-gradient(135deg, #0E5AA7, #07182E)"
                    />
                    <div className="iki-team-side-pills">
                      {selected.technicalSkills.map((item, i) => (
                        <span
                          key={i}
                          className="iki-team-side-pill blue"
                        >
                          <i className="bi bi-gear-fill" />
                          {item.text}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selected.languages.length > 0 && (
                  <div className="iki-team-side-block">
                    <SideSectionHeading
                      icon="bi-translate"
                      title="Languages"
                      gradient="linear-gradient(135deg, #6FC3F0, #1E7AD1)"
                    />
                    <div className="iki-team-side-pills">
                      {selected.languages.map((item, i) => (
                        <span
                          key={i}
                          className="iki-team-side-pill sky"
                        >
                          <i className="bi bi-chat-dots-fill" />
                          {item.text}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selected.researchInterests.length > 0 && (
                  <div className="iki-team-side-block">
                    <SideSectionHeading
                      icon="bi-bookmark-star-fill"
                      title="Research Interests"
                      gradient="linear-gradient(135deg, #7AC143, #4F8A1F)"
                    />
                    <ul className="iki-team-side-list">
                      {selected.researchInterests.map((item, i) => (
                        <li key={i}>
                          <span className="iki-team-side-dot green" />
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.certifications.length > 0 && (
                  <div className="iki-team-side-block">
                    <SideSectionHeading
                      icon="bi-patch-check-fill"
                      title="Certifications"
                      gradient="linear-gradient(135deg, #4F8A1F, #2D5A10)"
                    />
                    <ul className="iki-team-side-list iki-team-side-list-check">
                      {selected.certifications.map((item, i) => (
                        <li key={i}>
                          <i className="bi bi-patch-check-fill"></i>
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.awards.length > 0 && (
                  <div className="iki-team-side-block">
                    <SideSectionHeading
                      icon="bi-trophy-fill"
                      title="Awards & Honours"
                      gradient="linear-gradient(135deg, #D97706, #92400E)"
                    />
                    <ul className="iki-team-side-list iki-team-side-list-award">
                      {selected.awards.map((item, i) => (
                        <li key={i}>
                          <i className="bi bi-trophy-fill"></i>
                          <span>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(selected.email ||
                  selected.phone ||
                  selected.location) && (
                  <div className="iki-team-side-block iki-team-side-contact">
                    <SideSectionHeading
                      icon="bi-person-lines-fill"
                      title="Contact"
                      gradient="linear-gradient(135deg, #E31E24, #B3121B)"
                    />
                    <div className="iki-team-contact-list">
                      {selected.email && (
                        <a
                          href={`mailto:${selected.email}`}
                          className="iki-team-contact-item"
                        >
                          <i className="bi bi-envelope-fill"></i>
                          <span>{selected.email}</span>
                        </a>
                      )}
                      {selected.phone && (
                        <a
                          href={`tel:${selected.phone}`}
                          className="iki-team-contact-item"
                        >
                          <i className="bi bi-telephone-fill"></i>
                          <span>{selected.phone}</span>
                        </a>
                      )}
                      {selected.location && (
                        <div className="iki-team-contact-item">
                          <i className="bi bi-geo-alt-fill"></i>
                          <span>{selected.location}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
    </>
  );
}

// ============================================================
// Left column heading
// ============================================================

function CVSectionHeading({
  icon,
  title,
  gradient,
}: {
  icon: string;
  title: string;
  gradient: string;
}) {
  return (
    <div className="iki-team-cv-heading">
      <span
        className="iki-team-cv-heading-icon"
        style={{ background: gradient }}
      >
        <i className={`bi ${icon}`}></i>
      </span>
      <h4 className="iki-team-cv-heading-title">{title}</h4>
      <span className="iki-team-cv-heading-line" />
    </div>
  );
}

// ============================================================
// Right column heading
// ============================================================

function SideSectionHeading({
  icon,
  title,
  gradient,
}: {
  icon: string;
  title: string;
  gradient: string;
}) {
  return (
    <div className="iki-team-side-heading">
      <span
        className="iki-team-side-heading-icon"
        style={{ background: gradient }}
      >
        <i className={`bi ${icon}`}></i>
      </span>
      <h5 className="iki-team-side-heading-title">{title}</h5>
    </div>
  );
}

// ============================================================
// CSS — container matches the site header exactly
// ============================================================

const PAGE_CSS = `
.iki-team-section {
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
  --team-gap: 1.25rem;

  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--text);
  background:
    radial-gradient(1200px 420px at 15% -10%, rgba(30, 122, 209, 0.10), transparent 60%),
    linear-gradient(180deg, #eaf2fb 0%, #f8fafc 55%, #ffffff 100%);
  padding: clamp(3rem, 7vh, 5rem) 0;
  line-height: 1.65;
  color-scheme: light;
  overflow-x: hidden;
  min-height: 50vh;
}
.iki-team-section *,
.iki-team-section *::before,
.iki-team-section *::after { box-sizing: border-box; }
.iki-team-section img { max-width: 100%; display: block; }

/* ---------- CONTAINER — matches the site header exactly ---------- */
.iki-team-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .iki-team-container { max-width: 540px; } }
@media (min-width: 768px)  { .iki-team-container { max-width: 720px; } }
@media (min-width: 992px)  { .iki-team-container { max-width: 960px; } }
@media (min-width: 1200px) { .iki-team-container { max-width: 1140px; } }
@media (min-width: 1400px) { .iki-team-container { max-width: 1320px; } }

/* ---------- GRID ---------- */
.iki-team-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--team-gap);
  align-items: stretch;
}

/* ---------- CARD ---------- */
.iki-team-card {
  flex: 0 0 calc((100% - var(--team-gap) * 3) / 4);
  max-width: 340px;
  display: flex;
  flex-direction: column;
  background: var(--card);
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 10px 30px -15px rgba(7, 24, 46, 0.25);
  cursor: pointer;
  padding: 0;
  text-align: left;
  font-family: inherit;
  color: inherit;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}
.iki-team-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 22px 42px -16px rgba(7, 24, 46, 0.35);
}
.iki-team-card:focus-visible {
  outline: 3px solid rgba(30, 122, 209, 0.4);
  outline-offset: 3px;
}

/* ---------- CARD PHOTO ---------- */
.iki-team-photo {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  background: linear-gradient(135deg, #dbeafe, #bfdbfe);
}
.iki-team-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}
.iki-team-card:hover .iki-team-photo img { transform: scale(1.06); }

.iki-team-initials {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e7ad1, #0e5aa7);
  color: #ffffff;
  font-size: 2.2rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}
.iki-team-initials-lg { font-size: 3rem; }

/* ---------- CATEGORY PILL ---------- */
.iki-team-cat-pill {
  position: absolute;
  top: 0.75rem;
  left: 0.75rem;
  display: inline-flex;
  align-items: center;
  padding: 0.28rem 0.65rem;
  border-radius: 999px;
  color: #ffffff;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
  line-height: 1.2;
}
.iki-team-cat-pill-lg {
  position: static;
  font-size: 0.68rem;
  padding: 0.32rem 0.75rem;
  margin-bottom: 0.5rem;
}

/* ---------- CARD INFO ---------- */
.iki-team-info {
  padding: 1rem 1.15rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex: 1;
}
.iki-team-info h5 {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
  color: var(--brand-navy);
  line-height: 1.3;
  letter-spacing: -0.01em;
}
.iki-team-role {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--brand-blue-deep);
  line-height: 1.4;
}
.iki-team-bio {
  margin: 0.3rem 0 0;
  font-size: 0.78rem;
  color: var(--muted);
  line-height: 1.55;
  white-space: normal;
  overflow: visible;
  display: block;
}
.iki-team-view {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: auto;
  padding-top: 0.7rem;
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--brand-blue);
  letter-spacing: 0.01em;
}
.iki-team-view-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.35rem;
  height: 1.35rem;
  border-radius: 50%;
  background: rgba(30, 122, 209, 0.12);
  font-size: 0.68rem;
  transition: transform 0.2s ease, background 0.2s ease;
}
.iki-team-card:hover .iki-team-view-icon {
  transform: translateX(3px);
  background: rgba(30, 122, 209, 0.2);
}

/* ---------- SKELETON ---------- */
.iki-team-card-skeleton {
  cursor: default;
  pointer-events: none;
  opacity: 0.6;
}
.iki-team-card-skeleton:hover {
  transform: none;
  box-shadow: 0 10px 30px -15px rgba(7, 24, 46, 0.25);
}
.iki-team-card-skeleton .iki-team-photo { background: #e2e8f0; }
.iki-team-skel-bar {
  height: 0.85rem;
  background: #e2e8f0;
  border-radius: 4px;
  margin-bottom: 0.45rem;
}

/* ---------- EMPTY / ERROR ---------- */
.iki-team-empty {
  text-align: center;
  padding: 3.5rem 1.25rem;
  background: #ffffff;
  border-radius: var(--radius);
  border: 1px dashed #cbd5e1;
}
.iki-team-empty-icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 1rem;
  border-radius: 50%;
  background: #eaf2fb;
  color: var(--brand-blue);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}
.iki-team-empty-title {
  margin: 0 0 0.35rem;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--brand-navy);
}
.iki-team-empty-sub {
  margin: 0;
  font-size: 0.88rem;
  color: var(--muted);
}

/* ============================================================
   MODAL
   ============================================================ */
.iki-team-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(7, 24, 46, 0.68);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(0.75rem, 2.5vw, 2rem);
  z-index: 1060;
  animation: ikiTeamFadeIn 0.2s ease;
}
@keyframes ikiTeamFadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes ikiTeamPopIn {
  from { opacity: 0; transform: translateY(14px) scale(0.98); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

.iki-team-modal {
  position: relative;
  background: #ffffff;
  border-radius: 20px;
  width: 100%;
  max-width: 980px;
  max-height: 92vh;
  overflow-y: auto;
  box-shadow: 0 32px 64px -20px rgba(7, 24, 46, 0.55);
  animation: ikiTeamPopIn 0.22s ease;
  scrollbar-width: thin;
}
.iki-team-modal::-webkit-scrollbar { width: 8px; }
.iki-team-modal::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

/* ---------- STICKY MINI HEADER ---------- */
.iki-team-modal-sticky-wrap {
  position: sticky;
  top: 0;
  z-index: 12;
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
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 8px 24px rgba(7, 24, 46, 0.18);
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
.iki-team-modal-sticky-photo-wrap {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  background: linear-gradient(135deg, #1e7ad1, #0e5aa7);
}
.iki-team-modal-sticky-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.iki-team-modal-sticky-initials {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 700;
}
.iki-team-modal-sticky-meta {
  flex: 1;
  min-width: 0;
}
.iki-team-modal-sticky-name {
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--brand-navy);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.2;
}
.iki-team-modal-sticky-role {
  font-size: 0.7rem;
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
.iki-team-sticky-social:hover { transform: scale(1.1); }

.iki-team-modal-close {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  z-index: 13;
  pointer-events: auto;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid rgba(15, 23, 42, 0.08);
  background: rgba(255, 255, 255, 0.97);
  backdrop-filter: blur(10px);
  color: var(--brand-navy);
  font-size: 0.95rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(7, 24, 46, 0.18);
  transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
}
.iki-team-modal-close:hover {
  background: var(--brand-navy);
  color: #ffffff;
  transform: scale(1.05);
}

/* ---------- MODAL HEADER ---------- */
.iki-team-modal-header {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  padding: 1.85rem 2.25rem 1.5rem;
  background: linear-gradient(135deg, rgba(30, 122, 209, 0.06), rgba(14, 90, 167, 0.08));
  border-bottom: 1px solid rgba(15, 23, 42, 0.06);
}
.iki-team-modal-photo {
  width: 128px;
  height: 128px;
  flex: 0 0 128px;
  border-radius: 16px;
  overflow: hidden;
  background: #e2e8f0;
  border: 3px solid #ffffff;
  box-shadow: 0 10px 26px -10px rgba(7, 24, 46, 0.4);
}
.iki-team-modal-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.iki-team-modal-headline {
  flex: 1;
  min-width: 0;
  padding-top: 0.15rem;
}
.iki-team-modal-headline h2 {
  margin: 0 0 0.25rem;
  font-size: clamp(1.3rem, 2.4vw, 1.65rem);
  font-weight: 800;
  color: var(--brand-navy);
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.iki-team-modal-role {
  margin: 0 0 0.65rem;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--brand-blue-deep);
  line-height: 1.4;
}
.iki-team-modal-bio {
  margin: 0 0 0.9rem;
  font-size: 0.88rem;
  line-height: 1.65;
  color: var(--text-soft);
  max-width: 60ch;
}

/* ---------- SOCIAL PILLS ---------- */
.iki-team-socials {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.iki-team-social-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.8rem;
  border-radius: 999px;
  color: #ffffff;
  font-size: 0.74rem;
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.14);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.iki-team-social-pill:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.22);
}

/* ============================================================
   MODAL BODY — LEFT BIGGER, RIGHT SMALLER & COMPACT
   ============================================================ */
.iki-team-modal-body {
  display: grid;
  grid-template-columns: minmax(0, 1.9fr) minmax(220px, 0.85fr);
  gap: 1.35rem;
  padding: 1.5rem 2rem 2.25rem;
  align-items: start;
}

/* LEFT COLUMN — wide & spacious */
.iki-team-modal-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1.6rem;
}
.iki-team-modal-main section {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 1.25rem 1.35rem;
}

/* Left headings */
.iki-team-cv-heading {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 1rem;
}
.iki-team-cv-heading-icon {
  width: 2rem;
  height: 2rem;
  flex: 0 0 2rem;
  border-radius: 0.55rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 0.86rem;
  box-shadow: 0 3px 10px rgba(7, 24, 46, 0.2);
}
.iki-team-cv-heading-icon i {
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.iki-team-cv-heading-icon i::before {
  line-height: 1;
  vertical-align: 0;
}
.iki-team-cv-heading-title {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--brand-navy);
  white-space: nowrap;
}
.iki-team-cv-heading-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, #cbd5e1 0%, transparent 100%);
}

/* Left narrative text */
.iki-team-cv-text {
  margin: 0 0 0.95rem;
  font-size: 0.93rem;
  line-height: 1.8;
  color: #334155;
  text-align: justify;
  text-align-last: left;
}
.iki-team-cv-text:last-child { margin-bottom: 0; }

/* Left publications list */
.iki-team-cv-list {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}
.iki-team-cv-list-item {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
}
.iki-team-cv-number {
  flex: 0 0 1.5rem;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.45rem;
  background: linear-gradient(135deg, #0a2444, #07182e);
  color: #ffffff;
  font-size: 0.68rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
}
.iki-team-cv-list-text {
  flex: 1;
  font-size: 0.9rem;
  line-height: 1.7;
  color: #334155;
  text-align: justify;
  text-align-last: left;
}
.iki-team-cv-list-text-sm { font-size: 0.86rem; }

.iki-team-cv-empty {
  margin: 0;
  padding: 1.5rem;
  text-align: center;
  color: #94a3b8;
  font-size: 0.88rem;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px dashed #cbd5e1;
}

/* ============================================================
   RIGHT COLUMN — SMALLER & SMALLER FONT SIZES
   ============================================================ */
.iki-team-modal-side {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  font-size: 0.76rem;
  line-height: 1.45;
}
.iki-team-side-block {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 0.75rem 0.8rem;
}

/* Right headings — compact */
.iki-team-side-heading {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: 0.55rem;
}
.iki-team-side-heading-icon {
  width: 1.5rem;
  height: 1.5rem;
  flex: 0 0 1.5rem;
  border-radius: 0.42rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 0.66rem;
  box-shadow: 0 2px 6px rgba(7, 24, 46, 0.18);
}
.iki-team-side-heading-icon i {
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.iki-team-side-heading-icon i::before {
  line-height: 1;
  vertical-align: 0;
}
.iki-team-side-heading-title {
  margin: 0;
  font-size: 0.64rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--brand-navy);
  line-height: 1.2;
}

/* Right numbered list (Education) */
.iki-team-side-numbered {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}
.iki-team-side-num-item {
  display: flex;
  gap: 0.45rem;
  align-items: flex-start;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #334155;
}
.iki-team-side-num {
  flex: 0 0 1.1rem;
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 0.32rem;
  background: linear-gradient(135deg, #1e7ad1, #0e5aa7);
  color: #ffffff;
  font-size: 0.58rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
}

/* Right bullet lists */
.iki-team-side-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}
.iki-team-side-list li {
  display: flex;
  gap: 0.42rem;
  align-items: flex-start;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #334155;
}
.iki-team-side-dot {
  flex: 0 0 0.42rem;
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 50%;
  margin-top: 0.4rem;
}
.iki-team-side-dot.blue { background: #1e7ad1; }
.iki-team-side-dot.green { background: #4f8a1f; }

.iki-team-side-list-check li {
  align-items: flex-start;
}
.iki-team-side-list-check i {
  color: #4f8a1f;
  font-size: 0.76rem;
  margin-top: 1px;
  flex-shrink: 0;
}
.iki-team-side-list-award i {
  color: #d97706;
  font-size: 0.76rem;
  margin-top: 1px;
  flex-shrink: 0;
}

/* Right skill / language pills */
.iki-team-side-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.32rem;
}
.iki-team-side-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  padding: 0.22rem 0.48rem;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 600;
  line-height: 1.3;
  border: 1px solid transparent;
}
.iki-team-side-pill i {
  font-size: 0.62rem;
  line-height: 1;
}
.iki-team-side-pill.blue {
  background: rgba(30, 122, 209, 0.1);
  color: #0e5aa7;
  border-color: rgba(30, 122, 209, 0.22);
}
.iki-team-side-pill.sky {
  background: rgba(111, 195, 240, 0.16);
  color: #0b6fa8;
  border-color: rgba(111, 195, 240, 0.35);
}

/* Right contact list */
.iki-team-side-contact {
  background: #ffffff;
}
.iki-team-contact-list {
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}
.iki-team-contact-item {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.5rem;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 0.72rem;
  color: #334155;
  text-decoration: none;
  word-break: break-word;
  transition: border-color 0.15s ease, background 0.15s ease;
}
a.iki-team-contact-item:hover {
  border-color: #1e7ad1;
  background: #eaf2fb;
  color: #0e5aa7;
}
.iki-team-contact-item i {
  color: var(--brand-blue-deep);
  font-size: 0.72rem;
  flex-shrink: 0;
}

/* ---------- RESPONSIVE ---------- */
@media (max-width: 1024px) {
  .iki-team-card {
    flex: 0 0 calc((100% - var(--team-gap) * 2) / 3);
  }
}

@media (max-width: 860px) {
  .iki-team-modal-body {
    grid-template-columns: 1fr;
    gap: 1.1rem;
    padding: 1.35rem 1.5rem 1.75rem;
  }
  .iki-team-modal-side {
    font-size: 0.78rem;
  }
}

@media (max-width: 768px) {
  .iki-team-card {
    flex: 0 0 calc((100% - var(--team-gap)) / 2);
  }
  .iki-team-modal-header {
    padding: 1.6rem 1.5rem 1.35rem;
    gap: 1rem;
  }
  .iki-team-modal-photo {
    width: 100px;
    height: 100px;
    flex: 0 0 100px;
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
    padding: 1.5rem 1.25rem 1.25rem;
  }
  .iki-team-modal-photo {
    width: 112px;
    height: 112px;
    flex: 0 0 112px;
  }
  .iki-team-socials { justify-content: center; }
  .iki-team-modal-body {
    padding: 1.2rem 1.15rem 1.6rem;
  }
  .iki-team-modal-main section {
    padding: 1rem 1rem;
  }
  .iki-team-modal-sticky { right: 3.5rem; }
}
`;