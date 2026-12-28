// app/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, mediaUrl } from "@/lib/api";
import StatsStrip from "@/components/StatsStrip";
import type { StatItem } from "@/components/StatsStrip";

// ---------- local images in public/img (fallback only) ----------
const IMG = {
  teamGroup: "/img/team-group.jpg",
  teamWorking: "/img/team-working.jpg",
  dashboardReview: "/img/dashboard-review.jpg",
  surveyCto: "/img/surveycto-mobile.jpg",
  analyticsDesk: "/img/analytics-desk.jpg",
  dataEntry: "/img/data-entry.jpg",
  poster: "/img/iki-poster.jpg",
  dataToEvidence: "/img/data-to-evidence.jpg",
} as const;

const LOCAL_FALLBACK_HERO: string[] = [
  IMG.teamGroup,
  IMG.teamWorking,
  IMG.dashboardReview,
  IMG.surveyCto,
  IMG.analyticsDesk,
];

// ---------- types ----------
type AboutValue = { title: string; description: string };

type AboutData = {
  hero_title: string;
  hero_subtitle: string;
  hero_image: string | null;
  introduction: string;
  mission: string;
  vision: string;
  values: AboutValue[];
  story: string;
  founded_year: number | null;
  stats: StatItem[];
  location: string;
  email: string;
  phone: string;
  facebook_url: string;
  linkedin_url: string;
  x_url: string;
  instagram_url: string;
};

type BackendGallery = {
  id: number;
  title: string;
  cover_image: string | null;
  featured: boolean;
  display_order: number;
  created_at: string;
};

type BackendGalleryImage = {
  id: number;
  image: string | null;
};

type BackendGalleryDetail = BackendGallery & {
  images?: BackendGalleryImage[];
};

type BackendService = {
  id: number;
  title: string;
  summary: string;
  description: string;
  cover_image: string | null;
  features?: { text?: string | null }[];
  featured?: boolean;
  display_order?: number;
};

type Service = {
  id: number;
  title: string;
  summary: string;
  description: string;
  coverImage: string | null;
  features: string[];
  featured: boolean;
  displayOrder: number;
};

type BackendProject = {
  id: number;
  title: string;
  research_area?: string;
  research_area_display?: string;
  status?: string;
  status_display?: string;
  description?: string;
  funder?: string;
  cover_image?: string | null;
  featured?: boolean;
  display_order?: number;
};

type Project = {
  id: number;
  title: string;
  funder: string;
  status: string;
  area: string;
  description: string;
  coverImage: string | null;
  featured: boolean;
  displayOrder: number;
};

type BackendPartner = {
  id: number;
  name: string;
  logo: string | null;
  website_url?: string;
  description?: string;
  featured?: boolean;
  display_order?: number;
};

type Partner = {
  id: number;
  name: string;
  logo: string | null;
  websiteUrl: string;
  description: string;
};

// ---------- safe media helper (fixes string | null TS error) ----------
function toMedia(path: string | null | undefined): string | null {
  if (typeof path !== "string" || path.trim().length === 0) return null;
  return mediaUrl(path);
}

// ---------- hero copy templates ----------
const HERO_COPY = [
  {
    kicker: "Building The Future Through Research & Knowledge",
    title: "Nationwide Reach, Local Expertise",
    subtitle:
      "Data collection across all 28 districts in Malawi, in every local language.",
  },
  {
    kicker: "Building The Future Through Research & Knowledge",
    title: "Data-Driven Solutions for Impact",
    subtitle:
      "Turning raw data into credible, actionable evidence that shapes policy and practice.",
  },
  {
    kicker: "Building The Future Through Research & Knowledge",
    title: "End-to-End Research Solutions",
    subtitle:
      "From study design to data analysis and reporting, all under one roof.",
  },
  {
    kicker: "Building The Future Through Research & Knowledge",
    title: "Building Future Researchers",
    subtitle:
      "Training & employing young Malawians annually to grow local research capacity.",
  },
];

const FALLBACK_STATS: StatItem[] = [
  { value: "20+", label: "Years of Research Experience" },
  { value: "500", label: "Projects Successfully Delivered" },
  { value: "1,000", label: "Field Staff Engaged Annually" },
  { value: "28", label: "Districts Covered Across Malawi" },
];

const FALLBACK_VALUES: AboutValue[] = [
  {
    title: "Integrity",
    description:
      "We uphold the highest ethical standards in every study and partnership.",
  },
  {
    title: "Respect",
    description:
      "We value people, communities, and the diverse perspectives they bring.",
  },
  {
    title: "Good Communication",
    description:
      "We keep stakeholders informed with clear, timely, and honest updates.",
  },
  {
    title: "Quality",
    description: "We deliver rigorous, reliable, and actionable evidence.",
  },
  {
    title: "Creativity",
    description:
      "We find practical, innovative solutions to complex research challenges.",
  },
  {
    title: "Honesty",
    description:
      "We are transparent about our methods, findings, and limitations.",
  },
];

const FALLBACK_ABOUT: AboutData = {
  hero_title: "Building The Future Through Research & Knowledge",
  hero_subtitle:
    "Invest in Knowledge (IKI) is a locally registered non-profit research organization dedicated to building local research capacity of young Malawians while advancing integrated data collection and management solutions.",
  hero_image: IMG.teamGroup,
  introduction:
    "Invest in Knowledge (IKI) is a locally registered non-profit research organization dedicated to building local research capacity of young Malawians while advancing integrated data collection and management solutions. Our staff has unique diverse capabilities and includes experts in research and data management who have managed projects in the fields of education, public health, social science, nutrition, agriculture, economics and environment.",
  mission:
    "To develop and conduct high quality research that responds to existing and emerging social, economic and health challenges while adhering to research’s ethical standards and integrity in partnership with national and international stakeholders.",
  vision:
    "To be a leading research institution in Malawi and in the Sub-Saharan region.",
  values: FALLBACK_VALUES,
  story:
    "With over 20 years of experience, Invest in Knowledge has grown into a nationally recognized research organization delivering high-quality data collection, management, analysis, and capacity-building services across Malawi.",
  founded_year: 2004,
  stats: FALLBACK_STATS,
  location: "P.O. Box 506, Mulima Building, Zomba, Malawi",
  email: "info@investinknowledge.org",
  phone: "+265 111 265 233 / +265 111 625 848",
  facebook_url: "",
  linkedin_url: "",
  x_url: "",
  instagram_url: "",
};

const FALLBACK_SERVICES: Service[] = [
  {
    id: -1,
    title: "Research Design & Methodology",
    summary:
      "We develop clear, effective study frameworks tailored to meet project objectives.",
    description:
      "We develop clear, effective study frameworks tailored to meet project objectives.",
    coverImage: IMG.dashboardReview,
    features: [],
    featured: true,
    displayOrder: 1,
  },
  {
    id: -2,
    title: "Data Collection",
    summary:
      "Reliable field data collection using trained enumerators through both digital and paper-based tools.",
    description:
      "Reliable field data collection using trained enumerators through both digital and paper-based tools.",
    coverImage: IMG.surveyCto,
    features: [],
    featured: true,
    displayOrder: 2,
  },
  {
    id: -3,
    title: "Data Management",
    summary:
      "Secure data entry, cleaning, and processing to ensure accuracy and consistency.",
    description:
      "Secure data entry, cleaning, and processing to ensure accuracy and consistency.",
    coverImage: IMG.dataEntry,
    features: [],
    featured: true,
    displayOrder: 3,
  },
  {
    id: -4,
    title: "Data Analysis & Reporting",
    summary:
      "Turning raw data into meaningful insights through statistical analysis and clear reports.",
    description:
      "Turning raw data into meaningful insights through statistical analysis and clear reports.",
    coverImage: IMG.analyticsDesk,
    features: [],
    featured: true,
    displayOrder: 4,
  },
  {
    id: -5,
    title: "Capacity Building & Training",
    summary:
      "Training programs in research methods, data tools, and field operations for individuals and institutions.",
    description:
      "Training programs in research methods, data tools, and field operations for individuals and institutions.",
    coverImage: IMG.teamWorking,
    features: [],
    featured: true,
    displayOrder: 5,
  },
  {
    id: -6,
    title: "Monitoring & Evaluation (M&E)",
    summary:
      "Assessing project performance and impact to support informed decision-making.",
    description:
      "Assessing project performance and impact to support informed decision-making.",
    coverImage: IMG.teamGroup,
    features: [],
    featured: true,
    displayOrder: 6,
  },
];

const FALLBACK_PROJECTS: Project[] = [
  {
    id: -1,
    title:
      "Building Education Foundations through Innovation & Technology (BEFIT) Evaluation — World Bank (2024–2025)",
    funder: "World Bank",
    status: "Ongoing",
    area: "Education",
    description:
      "Impact evaluation of the BEFIT programme, which integrates innovation and technology into foundational literacy and numeracy instruction in Malawian primary schools.",
    coverImage: IMG.dashboardReview,
    featured: true,
    displayOrder: 1,
  },
  {
    id: -2,
    title:
      "Impact Evaluation of the Early Grade Reading Activity (EGRA) / National Reading Program — Abt Associates, USAID / Ministry of Education (2014–2020)",
    funder: "Abt Associates, USAID / Ministry of Education",
    status: "Completed",
    area: "Education",
    description:
      "Impact evaluation of the Early Grade Reading Activity (EGRA) and National Reading Program in Malawi.",
    coverImage: IMG.analyticsDesk,
    featured: true,
    displayOrder: 2,
  },
  {
    id: -3,
    title:
      "Prospective Impact Evaluation of Incentivized Voluntary Medical Male Circumcision Demand-Generation Strategies — World Bank / National AIDS Commission (2014–2016)",
    funder: "World Bank / National AIDS Commission",
    status: "Completed",
    area: "Health",
    description:
      "Prospective impact evaluation of demand-generation strategies for voluntary medical male circumcision (VMMC) in Malawi.",
    coverImage: IMG.surveyCto,
    featured: true,
    displayOrder: 3,
  },
];

const FALLBACK_PARTNERS: Partner[] = [
  { id: -1, name: "World Bank", logo: null, websiteUrl: "", description: "" },
  { id: -2, name: "USAID", logo: null, websiteUrl: "", description: "" },
  {
    id: -3,
    name: "Ministry of Education",
    logo: null,
    websiteUrl: "",
    description: "",
  },
  {
    id: -4,
    name: "National AIDS Commission",
    logo: null,
    websiteUrl: "",
    description: "",
  },
  {
    id: -5,
    name: "Concern Worldwide",
    logo: null,
    websiteUrl: "",
    description: "",
  },
  {
    id: -6,
    name: "Abt Associates",
    logo: null,
    websiteUrl: "",
    description: "",
  },
];

const SERVICE_ICONS = [
  "bi-diagram-3",
  "bi-clipboard-data",
  "bi-database-check",
  "bi-bar-chart-line",
  "bi-mortarboard",
  "bi-clipboard2-pulse",
];

// ---------- transforms ----------
function transformService(s: BackendService): Service {
  return {
    id: s.id,
    title: s.title,
    summary: s.summary || "",
    description: s.description || "",
    coverImage: toMedia(s.cover_image),
    features: (s.features || [])
      .map((f) => (f?.text ?? "").trim())
      .filter(Boolean),
    featured: Boolean(s.featured),
    displayOrder: s.display_order ?? 0,
  };
}

function transformProject(p: BackendProject): Project {
  return {
    id: p.id,
    title: p.title,
    funder: p.funder || "",
    status: p.status_display || p.status || "",
    area: p.research_area_display || p.research_area || "",
    description: p.description || "",
    coverImage: toMedia(p.cover_image),
    featured: Boolean(p.featured),
    displayOrder: p.display_order ?? 0,
  };
}

function transformPartner(p: BackendPartner): Partner {
  return {
    id: p.id,
    name: p.name,
    logo: toMedia(p.logo),
    websiteUrl: p.website_url || "",
    description: p.description || "",
  };
}

// ---------- scroll reveal hook (no dependency on external ClientEffects) ----------
function useRevealOnScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduce || !("IntersectionObserver" in window)) return;

    const els = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]")
    );
    if (els.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

// ============================================================
// HOME PAGE
// ============================================================

export default function HomePage() {
  const [about, setAbout] = useState<AboutData>(FALLBACK_ABOUT);
  const [services, setServices] = useState<Service[]>(FALLBACK_SERVICES);
  const [featuredProjects, setFeaturedProjects] =
    useState<Project[]>(FALLBACK_PROJECTS);
  const [partners, setPartners] = useState<Partner[]>(FALLBACK_PARTNERS);

  const [backendImages, setBackendImages] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useRevealOnScroll();

  // ---------- fetch everything ----------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      // About
      try {
        const data = await apiFetch("/api/public/about/");
        if (!cancelled && data && typeof data === "object") {
          setAbout({ ...FALLBACK_ABOUT, ...(data as Partial<AboutData>) });
        }
      } catch {
        /* keep fallback */
      }

      // Services
      try {
        const data: BackendService[] = await apiFetch(
          "/api/public/services/"
        );
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setServices(data.map(transformService));
        }
      } catch {
        /* keep fallback */
      }

      // Featured research
      try {
        const data: BackendProject[] = await apiFetch(
          "/api/public/research/"
        );
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          const mapped = data.map(transformProject);
          const featured = mapped.filter((p) => p.featured);
          const source = featured.length > 0 ? featured : mapped;
          setFeaturedProjects(
            [...source]
              .sort((a, b) => a.displayOrder - b.displayOrder)
              .slice(0, 3)
          );
        }
      } catch {
        /* keep fallback */
      }

      // Partners
      try {
        const data: BackendPartner[] = await apiFetch(
          "/api/public/partners/"
        );
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setPartners(data.map(transformPartner));
        }
      } catch {
        /* keep fallback */
      }

      // Galleries → hero images
      try {
        const galleries: BackendGallery[] = await apiFetch(
          "/api/public/galleries/"
        );

        if (
          !cancelled &&
          Array.isArray(galleries) &&
          galleries.length > 0
        ) {
          const sorted = [...galleries].sort((a, b) => {
            if (a.featured !== b.featured) return a.featured ? -1 : 1;
            if (a.display_order !== b.display_order) {
              return a.display_order - b.display_order;
            }
            return (
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
            );
          });

          const collected: string[] = [];

          sorted.forEach((g) => {
            const url = toMedia(g.cover_image);
            if (url) collected.push(url);
          });

          const topGalleries = sorted.slice(0, 3);
          const detailResults = await Promise.all(
            topGalleries.map(async (g) => {
              try {
                const detail: BackendGalleryDetail = await apiFetch(
                  `/api/public/galleries/${g.id}/`
                );
                return detail.images || [];
              } catch {
                return [];
              }
            })
          );

          detailResults.flat().forEach((img) => {
            const url = toMedia(img?.image);
            if (url) collected.push(url);
          });

          const unique = Array.from(new Set(collected)).filter(
            (u): u is string => typeof u === "string" && u.length > 0
          );

          if (!cancelled && unique.length > 0) {
            setBackendImages(unique);
          }
        }
      } catch {
        /* keep local fallbacks */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ---------- hero images + slides ----------
  const heroImages = useMemo<string[]>(() => {
    const merged = [...backendImages, ...LOCAL_FALLBACK_HERO];
    return Array.from(new Set(merged)).filter(
      (u): u is string => typeof u === "string" && u.length > 0
    );
  }, [backendImages]);

  const slides = useMemo(() => {
    const count = Math.max(HERO_COPY.length, heroImages.length);
    return Array.from({ length: count }).map((_, i) => {
      const copy = HERO_COPY[i % HERO_COPY.length];
      const image =
        heroImages[i % heroImages.length] || IMG.teamGroup;
      return { ...copy, image };
    });
  }, [heroImages]);

  // safe active index (no setState inside effect)
  const safeActive = slides.length > 0 ? active % slides.length : 0;

  // autoplay
  useEffect(() => {
    if (paused) return;
    if (typeof window === "undefined") return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduce) return;

    const id = window.setInterval(() => {
      setActive((a) => a + 1);
    }, 6500);

    return () => window.clearInterval(id);
  }, [paused]);

  const stats = about.stats?.length ? about.stats : FALLBACK_STATS;

  const galleryPreview: string[] =
    backendImages.length > 0
      ? backendImages.slice(0, 6)
      : [
          IMG.teamGroup,
          IMG.teamWorking,
          IMG.dashboardReview,
          IMG.surveyCto,
          IMG.analyticsDesk,
          IMG.dataEntry,
        ];

  const introMain =
    backendImages[0] || IMG.teamWorking;
  const introSmall =
    backendImages[1] || IMG.teamGroup;
  const evidenceBg =
    backendImages[2] || IMG.dataToEvidence;

  return (
    <div className="iki-home-page">
      {/* ================= HERO ================= */}
      <section
        className="iki-hero"
        aria-label="Invest in Knowledge highlights"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="iki-hero-slides">
          {slides.map((s, i) => (
            <div
              key={`${s.image}-${i}`}
              className={`iki-hero-slide ${
                i === safeActive ? "is-active" : ""
              }`}
              style={{ backgroundImage: `url("${s.image}")` }}
              aria-hidden={i !== safeActive}
            />
          ))}
        </div>

        <div className="iki-hero-shade" />

        <div className="iki-hero-content">
          <div className="iki-container">
            <div className="iki-hero-copy" key={safeActive}>
              <span className="iki-hero-badge">
                <span className="iki-hero-badge-dot" />
                {slides[safeActive]?.kicker}
              </span>

              <h1 className="iki-hero-title">
                {slides[safeActive]?.title}
              </h1>

              <p className="iki-hero-sub">
                {slides[safeActive]?.subtitle}
              </p>

              <div className="iki-hero-cta">
                <Link
                  href="/services"
                  className="iki-btn iki-btn-primary"
                >
                  Explore our services <i className="bi bi-arrow-right" />
                </Link>

                <Link href="/contact" className="iki-btn iki-btn-glass">
                  Partner with us
                </Link>
              </div>

              <div className="iki-hero-meta">
                <span>
                  <i className="bi bi-geo-alt" /> 28 districts
                </span>
                <span>
                  <i className="bi bi-translate" /> Every local language
                </span>
                <span>
                  <i className="bi bi-shield-check" /> Ethical &amp; rigorous
                </span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="iki-hero-arrow left"
          onClick={() =>
            setActive(
              (a) =>
                (a - 1 + Math.max(slides.length, 1)) %
                Math.max(slides.length, 1)
            )
          }
          aria-label="Previous slide"
        >
          <i className="bi bi-chevron-left" />
        </button>

        <button
          type="button"
          className="iki-hero-arrow right"
          onClick={() =>
            setActive((a) => a + 1)
          }
          aria-label="Next slide"
        >
          <i className="bi bi-chevron-right" />
        </button>

        <div className="iki-hero-controls">
          <div className="iki-hero-dots">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`iki-dot ${
                  i === safeActive ? "is-active" : ""
                }`}
                onClick={() => setActive(i)}
                aria-label={`Go to slide ${i + 1}`}
              >
                <span />
              </button>
            ))}
          </div>

          <div className="iki-hero-count">
            <strong>
              {String(safeActive + 1).padStart(2, "0")}
            </strong>
            <span>/ {String(slides.length).padStart(2, "0")}</span>
          </div>
        </div>
      </section>

      {/* ================= STATS ================= */}
      <section className="iki-stats-wrap">
        <div className="iki-container">
          <div className="iki-anim-up">
            <StatsStrip stats={stats} variant="card" />
          </div>
        </div>
      </section>

      {/* ================= INTRO ================= */}
      <section className="iki-section iki-intro">
        <div className="iki-container iki-intro-grid">
          <div className="iki-intro-copy" data-reveal>
            <span className="iki-pill">Who We Are</span>
            <h2 className="iki-h2">Proven Track Record Across Sectors</h2>
            <p className="iki-lead">{about.introduction}</p>

            <div className="iki-mini-stats">
              <div>
                <strong>20+</strong>
                <span>Years experience</span>
              </div>
              <div>
                <strong>28</strong>
                <span>Districts</span>
              </div>
              <div>
                <strong>1,000</strong>
                <span>Field staff annually</span>
              </div>
            </div>

            <Link href="/about" className="iki-text-link">
              Learn more about us <i className="bi bi-arrow-right" />
            </Link>
          </div>

          <div className="iki-intro-media" data-reveal>
            <div
              className="iki-intro-img main"
              style={{ backgroundImage: `url("${introMain}")` }}
            />
            <div
              className="iki-intro-img small"
              style={{ backgroundImage: `url("${introSmall}")` }}
            />
            <div className="iki-intro-badge">
              <strong>20+</strong>
              <span>Years of Impact</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= DATA TO EVIDENCE ================= */}
      <section
        className="iki-evidence"
        style={{
          backgroundImage: `url("${evidenceBg}"), url("${IMG.poster}")`,
        }}
      >
        <div className="iki-evidence-overlay" />
        <div className="iki-container iki-evidence-inner" data-reveal>
          <span className="iki-evidence-kicker">Our Slogan</span>
          <h2 className="iki-evidence-title">Data to Evidence</h2>

          <div className="iki-evidence-copy">
            <p>
              At Invest in Knowledge, our slogan{" "}
              <strong>&quot;Data to Evidence&quot;</strong> reflects what we
              stand for.
            </p>
            <p>
              We don&apos;t just collect data—data should be transformed into
              meaningful, credible, and actionable evidence that informs
              decision-making, shapes policies, and drives positive change.
            </p>
            <p>
              Through rigorous research design, high-quality data collection,
              and thorough analysis, we help organizations, governments, and
              development partners move from assumptions to facts, and from
              ideas to informed action.
            </p>
            <p className="iki-evidence-emphasis">
              Because data alone is not enough. It’s what you do with it that
              creates impact.
            </p>
          </div>

          <div className="iki-evidence-tags">
            {[
              "#DataToEvidence",
              "#ResearchMatters",
              "#EvidenceBasedDecisions",
              "#MonitoringAndEvaluation",
              "#PolicyResearch",
              "#ImpactDriven",
            ].map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ================= SERVICES ================= */}
      <section className="iki-section iki-services">
        <div className="iki-container">
          <div className="iki-section-head" data-reveal>
            <span className="iki-pill">Our Services</span>
            <h2 className="iki-h2">Services That We Offer</h2>
            <p className="iki-lead">
              From study design to data analysis and reporting, all under one
              roof.
            </p>
          </div>

          <div className="iki-services-grid">
            {services.slice(0, 6).map((s, i) => (
              <article
                key={s.id}
                className="iki-service-card iki-anim-up"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <span className="iki-service-icon">
                  <i
                    className={`bi ${
                      SERVICE_ICONS[i % SERVICE_ICONS.length]
                    }`}
                  />
                </span>
                <h3>{s.title}</h3>
                <p>{s.summary || s.description}</p>
                {s.features.length > 0 && (
                  <ul>
                    {s.features.slice(0, 3).map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>

          <div className="iki-center">
            <Link href="/services" className="iki-btn-outline-dark">
              View all services <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= FEATURED RESEARCH ================= */}
      <section className="iki-section iki-projects">
        <div className="iki-container">
          <div className="iki-section-head" data-reveal>
            <span className="iki-pill">Featured Research</span>
            <h2 className="iki-h2">
              Evidence that drives real-world impact
            </h2>
            <p className="iki-lead">
              Signature evaluations and research programmes delivered with
              government, development partners, and academic institutions.
            </p>
          </div>

          <div className="iki-projects-grid">
            {featuredProjects.map((p, i) => {
              const fallbackImg =
                heroImages[(i + 1) % Math.max(heroImages.length, 1)] ||
                LOCAL_FALLBACK_HERO[i % LOCAL_FALLBACK_HERO.length] ||
                IMG.teamGroup;

              const imgSrc = p.coverImage || fallbackImg;

              return (
                <Link
                  key={p.id}
                  href="/projects"
                  className="iki-project-card iki-anim-up"
                  style={{ animationDelay: `${i * 90}ms` }}
                >
                  <div className="iki-project-media">
                    <img
                      src={imgSrc}
                      alt={p.title}
                      loading="lazy"
                    />
                    {p.status && (
                      <span className="iki-project-status">
                        {p.status}
                      </span>
                    )}
                  </div>

                  <div className="iki-project-body">
                    {p.area && (
                      <span className="iki-project-area">{p.area}</span>
                    )}
                    <h3>{p.title}</h3>
                    {p.funder && (
                      <p className="iki-project-funder">
                        <i className="bi bi-bank2" /> {p.funder}
                      </p>
                    )}
                    <span className="iki-text-link">
                      View project <i className="bi bi-arrow-right" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="iki-center">
            <Link href="/projects" className="iki-btn-outline-dark">
              Explore all projects <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= MISSION / VISION / WHY ================= */}
      <section className="iki-section iki-mv-section">
        <div className="iki-container">
          <div className="iki-mv-grid">
            <article className="iki-mv-card" data-reveal>
              <span className="iki-mv-icon">
                <i className="bi bi-bullseye" />
              </span>
              <h3>Mission</h3>
              <p>
                To develop and conduct high quality research that responds to
                existing and emerging social, economic and health challenges
                while adhering to research’s ethical standards and integrity in
                partnership with national and international stakeholders.
              </p>
            </article>

            <article className="iki-mv-card" data-reveal>
              <span className="iki-mv-icon">
                <i className="bi bi-eye" />
              </span>
              <h3>Vision</h3>
              <p>
                To be a leading research institution in Malawi and in the
                Sub-Saharan region.
              </p>
            </article>
          </div>

          <div className="iki-why-card" data-reveal>
            <div className="iki-why-copy">
              <span className="iki-pill">Why Choose Us</span>
              <h2 className="iki-h2">Few Reasons Why People Choose Us!</h2>
              <p className="iki-lead">
                Our strength lies in how we work. We are responsive,
                collaborative, and flexible, able to adjust to different project
                needs while maintaining high standards. Whether working in
                fast-paced environments or complex field conditions, we ensure
                smooth execution and clear communication at every stage.
              </p>
            </div>

            <div className="iki-why-points">
              <div>
                <i className="bi bi-emoji-smile" />
                <strong>100% Satisfaction</strong>
              </div>
              <div>
                <i className="bi bi-people" />
                <strong>Dedicated Team</strong>
              </div>
              <div>
                <i className="bi bi-cpu" />
                <strong>Modern Equipment</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= GALLERY STRIP ================= */}
      {galleryPreview.length > 0 && (
        <section className="iki-section iki-gallery">
          <div className="iki-container">
            <div className="iki-section-head center" data-reveal>
              <span className="iki-pill">From the Field</span>
              <h2 className="iki-h2">Moments that tell our story</h2>
            </div>

            <div className="iki-gallery-grid">
              {galleryPreview.map((img, i) => (
                <div
                  key={`${img}-${i}`}
                  className="iki-gallery-item iki-anim-up"
                  style={{
                    backgroundImage: `url("${img}")`,
                    animationDelay: `${i * 60}ms`,
                  }}
                />
              ))}
            </div>

            <div className="iki-center">
              <Link href="/gallery" className="iki-btn-outline-dark">
                View gallery <i className="bi bi-arrow-right" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ================= PARTNERS ================= */}
      {partners.length > 0 && (
        <section className="iki-partners">
          <div className="iki-container">
            <div className="iki-section-head center" data-reveal>
              <span className="iki-pill">Our Partners</span>
              <h2 className="iki-h2">
                Trusted by national and international stakeholders
              </h2>
            </div>

            <div className="iki-partners-row">
              {partners.slice(0, 8).map((p) => (
                <div key={p.id} className="iki-partner">
                  {p.logo ? (
                    <img src={p.logo} alt={p.name} loading="lazy" />
                  ) : (
                    <span>{p.name}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= CTA ================= */}
      <section className="iki-cta">
        <div className="iki-container iki-cta-inner" data-reveal>
          <div>
            <h2>Ready to turn your data into evidence?</h2>
            <p>
              Partner with our team to design, collect, analyse, and communicate
              rigorous evidence.
            </p>
          </div>

          <Link href="/contact" className="iki-btn iki-btn-light">
            Get in touch <i className="bi bi-arrow-right" />
          </Link>
        </div>
      </section>

      {/*
        ALL styles are global (scoped by .iki-home-page) so that
        <Link className="..."> buttons are always styled.
        styled-jsx only adds its hash to native DOM elements,
        never to custom components like Link.
      */}
      <style jsx global>{`
        .iki-home-page {
          --navy: #003b7a;
          --blue: #0072ce;
          --sky: #38bdf8;
          --ink: #0f172a;
          --muted: #475569;
          --line: #e2e8f0;
          --bg: #f8fafc;
          color: var(--ink);
          background: #ffffff;
          overflow-x: hidden;
        }

        /* ---------- reveal on scroll (default visible) ---------- */
        .iki-home-page [data-reveal].is-revealed {
          animation: ikiRevealIn 0.7s cubic-bezier(0.22, 0.61, 0.36, 1) both;
        }
        @keyframes ikiRevealIn {
          from {
            opacity: 0;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .iki-home-page [data-reveal].is-revealed {
            animation: none;
          }
        }

        /* ---------- Bootstrap container widths (matches navbar) ---------- */
        .iki-home-page .iki-container {
          width: 100%;
          padding: 0 0.75rem;
          margin: 0 auto;
        }
        @media (min-width: 576px) {
          .iki-home-page .iki-container {
            max-width: 540px;
          }
        }
        @media (min-width: 768px) {
          .iki-home-page .iki-container {
            max-width: 720px;
          }
        }
        @media (min-width: 992px) {
          .iki-home-page .iki-container {
            max-width: 960px;
          }
        }
        @media (min-width: 1200px) {
          .iki-home-page .iki-container {
            max-width: 1140px;
          }
        }
        @media (min-width: 1400px) {
          .iki-home-page .iki-container {
            max-width: 1320px;
          }
        }

        /* ---------- HERO ---------- */
        .iki-home-page .iki-hero {
          position: relative;
          min-height: clamp(620px, 90vh, 860px);
          display: flex;
          align-items: center;
          overflow: hidden;
          color: #ffffff;
          isolation: isolate;
          background: #06182d;
        }
        .iki-home-page .iki-hero-slides {
          position: absolute;
          inset: 0;
          z-index: -2;
        }
        .iki-home-page .iki-hero-slide {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
          opacity: 0;
          transform: scale(1.06);
          transition: opacity 1.35s cubic-bezier(0.22, 0.61, 0.36, 1),
            transform 9s linear;
        }
        .iki-home-page .iki-hero-slide.is-active {
          opacity: 1;
          transform: scale(1.16);
        }
        .iki-home-page .iki-hero-shade {
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(
              90deg,
              rgba(0, 22, 44, 0.92) 0%,
              rgba(0, 36, 72, 0.72) 46%,
              rgba(0, 59, 122, 0.28) 100%
            ),
            linear-gradient(0deg, rgba(0, 0, 0, 0.48), transparent 46%);
        }
        .iki-home-page .iki-hero-content {
          position: relative;
          z-index: 1;
          width: 100%;
          padding: clamp(5rem, 11vh, 8rem) 0;
        }
        .iki-home-page .iki-hero-copy {
          max-width: 820px;
          animation: ikiHeroIn 0.75s cubic-bezier(0.22, 0.61, 0.36, 1) both;
        }
        @keyframes ikiHeroIn {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .iki-home-page .iki-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.45rem 0.95rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.22);
          color: #dbeafe;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          backdrop-filter: blur(10px);
          margin-bottom: 1.15rem;
        }
        .iki-home-page .iki-hero-badge-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--sky);
          box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.16),
            0 0 14px rgba(56, 189, 248, 0.75);
        }
        .iki-home-page .iki-hero-title {
          font-size: clamp(2.35rem, 6vw, 4.5rem);
          font-weight: 800;
          line-height: 1.07;
          letter-spacing: -0.045em;
          margin: 0 0 1rem;
          text-wrap: balance;
        }
        .iki-home-page .iki-hero-sub {
          font-size: clamp(1rem, 1.6vw, 1.22rem);
          line-height: 1.75;
          color: rgba(255, 255, 255, 0.92);
          margin: 0 0 1.9rem;
          max-width: 60ch;
        }
        .iki-home-page .iki-hero-cta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
        }

        /* ---------- BUTTONS (global so Link renders styled) ---------- */
        .iki-home-page .iki-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.9rem 1.55rem;
          border-radius: 999px;
          font-size: 0.9rem;
          font-weight: 800;
          line-height: 1.2;
          text-decoration: none;
          cursor: pointer;
          border: 2px solid transparent;
          transition: transform 0.2s ease, box-shadow 0.2s ease,
            background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
          white-space: nowrap;
        }
        .iki-home-page .iki-btn-primary {
          background: linear-gradient(135deg, #0072ce, #003b7a);
          color: #ffffff;
          box-shadow: 0 14px 30px -10px rgba(0, 114, 206, 0.7);
        }
        .iki-home-page .iki-btn-primary:hover {
          transform: translateY(-2px);
          color: #ffffff;
          box-shadow: 0 18px 36px -10px rgba(0, 114, 206, 0.85);
        }
        .iki-home-page .iki-btn-glass {
          background: rgba(255, 255, 255, 0.09);
          border-color: rgba(255, 255, 255, 0.72);
          color: #ffffff;
          backdrop-filter: blur(8px);
        }
        .iki-home-page .iki-btn-glass:hover {
          background: #ffffff;
          color: var(--navy);
          transform: translateY(-2px);
        }
        .iki-home-page .iki-btn-light {
          background: #ffffff;
          color: var(--navy);
          box-shadow: 0 12px 24px -8px rgba(0, 0, 0, 0.3);
        }
        .iki-home-page .iki-btn-light:hover {
          background: #eaf2fb;
          color: var(--navy);
          transform: translateY(-2px);
        }
        .iki-home-page .iki-btn i {
          font-size: 1rem;
          transition: transform 0.2s ease;
        }
        .iki-home-page .iki-btn:hover i {
          transform: translateX(3px);
        }

        .iki-home-page .iki-btn-outline-dark {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.78rem 1.45rem;
          border-radius: 999px;
          border: 1.5px solid var(--blue);
          color: var(--navy);
          font-size: 0.85rem;
          font-weight: 800;
          text-decoration: none;
          background: #ffffff;
          transition: all 0.2s ease;
          white-space: nowrap;
        }
        .iki-home-page .iki-btn-outline-dark:hover {
          background: var(--navy);
          color: #ffffff;
          border-color: var(--navy);
          transform: translateY(-1px);
        }

        .iki-home-page .iki-text-link {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.85rem;
          font-weight: 800;
          color: var(--blue);
          text-decoration: none;
          margin-top: 0.4rem;
        }
        .iki-home-page .iki-text-link i {
          transition: transform 0.2s ease;
        }
        .iki-home-page .iki-text-link:hover i {
          transform: translateX(4px);
        }

        .iki-home-page .iki-hero-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.65rem 1.35rem;
          margin-top: 1.7rem;
          font-size: 0.82rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.86);
        }
        .iki-home-page .iki-hero-meta span {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
        }
        .iki-home-page .iki-hero-meta i {
          color: var(--sky);
        }
        .iki-home-page .iki-hero-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 3;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.35);
          background: rgba(0, 24, 48, 0.35);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          backdrop-filter: blur(8px);
          transition: background 0.2s ease, transform 0.2s ease;
        }
        .iki-home-page .iki-hero-arrow:hover {
          background: rgba(0, 114, 206, 0.9);
          transform: translateY(-50%) scale(1.06);
        }
        .iki-home-page .iki-hero-arrow.left {
          left: clamp(0.75rem, 3vw, 2rem);
        }
        .iki-home-page .iki-hero-arrow.right {
          right: clamp(0.75rem, 3vw, 2rem);
        }
        .iki-home-page .iki-hero-controls {
          position: absolute;
          left: 50%;
          bottom: 1.8rem;
          transform: translateX(-50%);
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .iki-home-page .iki-hero-dots {
          display: flex;
          gap: 0.45rem;
        }
        .iki-home-page .iki-dot {
          width: 28px;
          height: 4px;
          border-radius: 999px;
          border: none;
          background: rgba(255, 255, 255, 0.35);
          cursor: pointer;
          padding: 0;
          overflow: hidden;
          transition: width 0.3s ease, background 0.3s ease;
        }
        .iki-home-page .iki-dot span {
          display: block;
          width: 0;
          height: 100%;
          background: #ffffff;
        }
        .iki-home-page .iki-dot.is-active {
          width: 54px;
          background: rgba(255, 255, 255, 0.4);
        }
        .iki-home-page .iki-dot.is-active span {
          animation: ikiDotProgress 6.5s linear forwards;
        }
        @keyframes ikiDotProgress {
          from {
            width: 0;
          }
          to {
            width: 100%;
          }
        }
        .iki-home-page .iki-hero-count {
          display: inline-flex;
          align-items: baseline;
          gap: 0.3rem;
          font-size: 0.78rem;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.7);
          font-variant-numeric: tabular-nums;
        }
        .iki-home-page .iki-hero-count strong {
          font-size: 1.05rem;
          color: #ffffff;
        }

        /* ---------- STATS ---------- */
        .iki-home-page .iki-stats-wrap {
          position: relative;
          z-index: 5;
          margin-top: -3.6rem;
          padding-bottom: 1rem;
        }

        /* ---------- SHARED SECTION PADDING ---------- */
        .iki-home-page .iki-section {
          padding: clamp(3.5rem, 8vw, 6rem) 0;
        }
        .iki-home-page .iki-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.38rem 0.88rem;
          border-radius: 999px;
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
          font-size: 0.7rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          margin-bottom: 0.9rem;
          box-shadow: 0 6px 16px -6px rgba(0, 59, 122, 0.45);
        }
        .iki-home-page .iki-h2 {
          font-size: clamp(1.8rem, 3.5vw, 2.6rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--navy);
          margin: 0 0 0.75rem;
          line-height: 1.15;
        }
        .iki-home-page .iki-lead {
          font-size: 1rem;
          line-height: 1.78;
          color: var(--muted);
          margin: 0;
          max-width: 64ch;
        }
        .iki-home-page .iki-section-head {
          margin-bottom: 2.25rem;
        }
        .iki-home-page .iki-section-head.center {
          text-align: center;
        }
        .iki-home-page .iki-section-head.center .iki-lead {
          margin-left: auto;
          margin-right: auto;
        }
        .iki-home-page .iki-center {
          display: flex;
          justify-content: center;
          margin-top: 2rem;
        }
        .iki-home-page .iki-anim-up {
          animation: ikiUp 0.65s cubic-bezier(0.22, 0.61, 0.36, 1) both;
        }
        @keyframes ikiUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }

        /* ---------- INTRO ---------- */
        .iki-home-page .iki-intro {
          background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
        }
        .iki-home-page .iki-intro-grid {
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          gap: clamp(2rem, 5vw, 4rem);
          align-items: center;
        }
        .iki-home-page .iki-mini-stats {
          display: flex;
          gap: 2rem;
          margin: 1.75rem 0;
          padding: 1.25rem 0;
          border-top: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
        }
        .iki-home-page .iki-mini-stats div {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .iki-home-page .iki-mini-stats strong {
          font-size: 1.75rem;
          font-weight: 800;
          color: var(--navy);
          line-height: 1;
        }
        .iki-home-page .iki-mini-stats span {
          font-size: 0.75rem;
          color: var(--muted);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .iki-home-page .iki-intro-media {
          position: relative;
          min-height: 380px;
        }
        .iki-home-page .iki-intro-img {
          background-size: cover;
          background-position: center;
          border-radius: 24px;
          box-shadow: 0 30px 60px -24px rgba(0, 59, 122, 0.45);
        }
        .iki-home-page .iki-intro-img.main {
          width: 100%;
          aspect-ratio: 4 / 3;
        }
        .iki-home-page .iki-intro-img.small {
          position: absolute;
          right: -1rem;
          bottom: -1.5rem;
          width: 42%;
          aspect-ratio: 1 / 1;
          border: 5px solid #ffffff;
          border-radius: 20px;
          box-shadow: 0 20px 44px -18px rgba(0, 59, 122, 0.5);
        }
        .iki-home-page .iki-intro-badge {
          position: absolute;
          left: -1rem;
          top: 1.5rem;
          background: linear-gradient(135deg, #003b7a, #0072ce);
          color: #ffffff;
          border-radius: 18px;
          padding: 0.9rem 1.15rem;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
          box-shadow: 0 18px 36px -14px rgba(0, 59, 122, 0.5);
          border: 3px solid #ffffff;
        }
        .iki-home-page .iki-intro-badge strong {
          font-size: 1.75rem;
          font-weight: 800;
          line-height: 1;
        }
        .iki-home-page .iki-intro-badge span {
          font-size: 0.68rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          opacity: 0.94;
        }

        /* ---------- DATA TO EVIDENCE ---------- */
        .iki-home-page .iki-evidence {
          position: relative;
          padding: clamp(4rem, 10vw, 7rem) 0;
          background-size: cover;
          background-position: center;
          background-attachment: fixed;
          color: #ffffff;
          overflow: hidden;
        }
        .iki-home-page .iki-evidence-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            120deg,
            rgba(0, 27, 55, 0.94) 0%,
            rgba(0, 59, 122, 0.84) 55%,
            rgba(0, 114, 206, 0.6) 100%
          );
        }
        .iki-home-page .iki-evidence-inner {
          position: relative;
          z-index: 1;
          max-width: 920px;
        }
        .iki-home-page .iki-evidence-kicker {
          display: inline-block;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #93c5fd;
          margin-bottom: 0.75rem;
        }
        .iki-home-page .iki-evidence-title {
          font-size: clamp(2.1rem, 5vw, 3.5rem);
          font-weight: 800;
          letter-spacing: -0.04em;
          margin: 0 0 1.25rem;
          line-height: 1.1;
        }
        .iki-home-page .iki-evidence-copy {
          display: flex;
          flex-direction: column;
          gap: 0.9rem;
          font-size: clamp(0.95rem, 1.4vw, 1.08rem);
          line-height: 1.82;
          color: rgba(255, 255, 255, 0.94);
        }
        .iki-home-page .iki-evidence-copy p {
          margin: 0;
        }
        .iki-home-page .iki-evidence-emphasis {
          font-weight: 800;
          color: #ffffff;
          border-left: 3px solid #60a5fa;
          padding-left: 1rem;
        }
        .iki-home-page .iki-evidence-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 1.75rem;
        }
        .iki-home-page .iki-evidence-tags span {
          display: inline-flex;
          align-items: center;
          padding: 0.4rem 0.8rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.22);
          font-size: 0.78rem;
          font-weight: 600;
          color: #dbeafe;
          backdrop-filter: blur(4px);
        }

        /* ---------- SERVICES ---------- */
        .iki-home-page .iki-services {
          background: #f8fafc;
        }
        .iki-home-page .iki-services-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1.25rem;
        }
        .iki-home-page .iki-service-card {
          background: #ffffff;
          border: 1px solid var(--line);
          border-radius: 18px;
          padding: 1.75rem 1.5rem;
          box-shadow: 0 12px 30px -18px rgba(0, 59, 122, 0.25);
          transition: transform 0.2s ease, box-shadow 0.2s ease,
            border-color 0.2s ease;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .iki-home-page .iki-service-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 22px 42px -18px rgba(0, 59, 122, 0.35);
          border-color: #bfdbfe;
        }
        .iki-home-page .iki-service-icon {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #e0f2fe, #dbeafe);
          color: var(--navy);
          font-size: 1.5rem;
          box-shadow: inset 0 1px 0 #ffffff;
        }
        .iki-home-page .iki-service-card h3 {
          font-size: 1.05rem;
          font-weight: 800;
          color: var(--navy);
          margin: 0;
          line-height: 1.3;
        }
        .iki-home-page .iki-service-card p {
          font-size: 0.9rem;
          line-height: 1.65;
          color: var(--muted);
          margin: 0;
        }
        .iki-home-page .iki-service-card ul {
          margin: 0.25rem 0 0;
          padding-left: 1.1rem;
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          font-size: 0.82rem;
          color: #334155;
        }
        .iki-home-page .iki-service-card li::marker {
          color: var(--blue);
        }

        /* ---------- PROJECTS ---------- */
        .iki-home-page .iki-projects {
          background: #ffffff;
        }
        .iki-home-page .iki-projects-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1.5rem;
        }
        .iki-home-page .iki-project-card {
          display: flex;
          flex-direction: column;
          text-decoration: none;
          color: inherit;
          background: #ffffff;
          border-radius: 20px;
          overflow: hidden;
          border: 1px solid var(--line);
          box-shadow: 0 16px 36px -22px rgba(0, 59, 122, 0.35);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          height: 100%;
        }
        .iki-home-page .iki-project-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 26px 50px -22px rgba(0, 59, 122, 0.45);
        }
        .iki-home-page .iki-project-media {
          position: relative;
          aspect-ratio: 16 / 10;
          background: linear-gradient(135deg, #e0f2fe, #dbeafe);
          overflow: hidden;
        }
        .iki-home-page .iki-project-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.4s ease;
        }
        .iki-home-page .iki-project-card:hover .iki-project-media img {
          transform: scale(1.06);
        }
        .iki-home-page .iki-project-status {
          position: absolute;
          top: 1rem;
          left: 1rem;
          padding: 0.28rem 0.65rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          color: var(--navy);
          font-size: 0.68rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          backdrop-filter: blur(4px);
        }
        .iki-home-page .iki-project-body {
          padding: 1.35rem 1.35rem 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          flex: 1;
        }
        .iki-home-page .iki-project-area {
          font-size: 0.7rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--blue);
        }
        .iki-home-page .iki-project-body h3 {
          font-size: 1rem;
          font-weight: 800;
          color: var(--navy);
          margin: 0;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .iki-home-page .iki-project-funder {
          font-size: 0.8rem;
          color: var(--muted);
          margin: 0;
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }

        /* ---------- MISSION / VISION / WHY ---------- */
        .iki-home-page .iki-mv-section {
          background: linear-gradient(180deg, #f8fafc, #eef6ff);
        }
        .iki-home-page .iki-mv-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1.5rem;
          margin-bottom: 2.5rem;
        }
        .iki-home-page .iki-mv-card {
          background: #ffffff;
          border-radius: 20px;
          padding: 2rem;
          border: 1px solid #dbeafe;
          box-shadow: 0 16px 36px -22px rgba(0, 59, 122, 0.3);
          position: relative;
          overflow: hidden;
        }
        .iki-home-page .iki-mv-card::before {
          content: "";
          position: absolute;
          inset: 0 auto 0 0;
          width: 5px;
          background: linear-gradient(180deg, #0072ce, #003b7a);
        }
        .iki-home-page .iki-mv-icon {
          width: 52px;
          height: 52px;
          border-radius: 14px;
          background: linear-gradient(135deg, #003b7a, #0072ce);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 1.4rem;
          margin-bottom: 1rem;
          box-shadow: 0 10px 20px -8px rgba(0, 59, 122, 0.45);
        }
        .iki-home-page .iki-mv-card h3 {
          font-size: 1.05rem;
          font-weight: 800;
          color: var(--navy);
          margin: 0 0 0.65rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .iki-home-page .iki-mv-card p {
          font-size: 0.93rem;
          line-height: 1.78;
          color: var(--muted);
          margin: 0;
        }
        .iki-home-page .iki-why-card {
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 2rem;
          align-items: center;
          background: #ffffff;
          border-radius: 24px;
          padding: clamp(1.75rem, 4vw, 2.75rem);
          border: 1px solid var(--line);
          box-shadow: 0 20px 45px -25px rgba(0, 59, 122, 0.3);
        }
        .iki-home-page .iki-why-points {
          display: grid;
          gap: 0.75rem;
        }
        .iki-home-page .iki-why-points div {
          display: flex;
          align-items: center;
          gap: 0.9rem;
          padding: 1rem 1.15rem;
          border-radius: 14px;
          background: linear-gradient(135deg, #f0f7ff, #e6f0fa);
          border: 1px solid #dbeafe;
          font-size: 0.9rem;
          font-weight: 800;
          color: var(--navy);
        }
        .iki-home-page .iki-why-points i {
          font-size: 1.25rem;
          color: var(--blue);
        }

        /* ---------- GALLERY STRIP ---------- */
        .iki-home-page .iki-gallery {
          background: #ffffff;
        }
        .iki-home-page .iki-gallery-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }
        .iki-home-page .iki-gallery-item {
          aspect-ratio: 4 / 3;
          border-radius: 16px;
          background-size: cover;
          background-position: center;
          box-shadow: 0 14px 30px -18px rgba(0, 59, 122, 0.35);
          transition: transform 0.25s ease;
        }
        .iki-home-page .iki-gallery-item:hover {
          transform: scale(1.02);
        }

        /* ---------- PARTNERS ---------- */
        .iki-home-page .iki-partners {
          padding: clamp(3rem, 6vw, 4.5rem) 0;
          background: #f8fafc;
          border-top: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
        }
        .iki-home-page .iki-partners-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 1rem 1.5rem;
        }
        .iki-home-page .iki-partner {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 150px;
          min-height: 72px;
          padding: 0.85rem 1.25rem;
          background: #ffffff;
          border: 1px solid var(--line);
          border-radius: 14px;
          box-shadow: 0 8px 20px -14px rgba(0, 59, 122, 0.25);
          font-size: 0.82rem;
          font-weight: 800;
          color: var(--navy);
          text-align: center;
        }
        .iki-home-page .iki-partner img {
          max-height: 42px;
          max-width: 130px;
          object-fit: contain;
          display: block;
        }

        /* ---------- CTA ---------- */
        .iki-home-page .iki-cta {
          padding: clamp(3rem, 6vw, 4.5rem) 0;
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
        }
        .iki-home-page .iki-cta-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
          flex-wrap: wrap;
        }
        .iki-home-page .iki-cta h2 {
          font-size: clamp(1.5rem, 3vw, 2.2rem);
          font-weight: 800;
          margin: 0 0 0.4rem;
          letter-spacing: -0.03em;
        }
        .iki-home-page .iki-cta p {
          margin: 0;
          font-size: 0.95rem;
          opacity: 0.9;
        }

        /* ---------- RESPONSIVE ---------- */
        @media (max-width: 1024px) {
          .iki-home-page .iki-intro-grid,
          .iki-home-page .iki-why-card {
            grid-template-columns: 1fr;
          }
          .iki-home-page .iki-intro-media {
            max-width: 620px;
          }
          .iki-home-page .iki-services-grid,
          .iki-home-page .iki-projects-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 768px) {
          .iki-home-page .iki-evidence {
            background-attachment: scroll;
          }
          .iki-home-page .iki-hero-arrow {
            display: none;
          }
          .iki-home-page .iki-hero-controls {
            bottom: 1.2rem;
          }
          .iki-home-page .iki-mini-stats {
            gap: 1.25rem;
            flex-wrap: wrap;
          }
          .iki-home-page .iki-intro-img.small {
            right: 0.5rem;
            bottom: -1rem;
            width: 40%;
          }
          .iki-home-page .iki-intro-badge {
            left: 0.75rem;
          }
          .iki-home-page .iki-gallery-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 576px) {
          .iki-home-page .iki-services-grid,
          .iki-home-page .iki-projects-grid,
          .iki-home-page .iki-mv-grid,
          .iki-home-page .iki-gallery-grid {
            grid-template-columns: 1fr;
          }
          .iki-home-page .iki-hero-cta {
            flex-direction: column;
            align-items: stretch;
          }
          .iki-home-page .iki-hero-cta .iki-btn {
            justify-content: center;
            width: 100%;
          }
          .iki-home-page .iki-cta-inner {
            flex-direction: column;
            align-items: flex-start;
          }
          .iki-home-page .iki-why-card {
            padding: 1.5rem;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .iki-home-page .iki-hero-slide,
          .iki-home-page .iki-hero-copy,
          .iki-home-page .iki-anim-up,
          .iki-home-page .iki-dot.is-active span {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}