"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import StatsStrip from "@/components/StatsStrip";
import type { StatItem } from "@/components/StatsStrip";
import { apiFetch, mediaUrl } from "@/lib/api";

// ---------- public/img ----------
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

type BackendService = {
  id: number;
  title: string;
  summary: string;
  description: string;
  cover_image: string | null;
  featured: boolean;
  display_order: number;
};

type Service = {
  id: number;
  title: string;
  summary: string;
  description: string;
  coverImage: string | null;
};

type BackendPartner = {
  id: number;
  name: string;
  logo: string | null;
  website_url: string;
  description: string;
  featured: boolean;
  display_order: number;
};

type Partner = {
  id: number;
  name: string;
  logo: string | null;
  websiteUrl: string;
};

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
  values: [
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
  ],
  story:
    "With over 20 years of experience, Invest in Knowledge has grown into a nationally recognized research organization delivering high-quality data collection, management, analysis, and capacity-building services across Malawi.",
  founded_year: 2004,
  stats: [
    { value: "20+", label: "Years of Research Experience" },
    { value: "500", label: "Projects Successfully Delivered" },
    { value: "1,000", label: "Field Staff Engaged Annually" },
    { value: "28", label: "Districts Covered Across Malawi" },
  ],
  location: "P.O. Box 506, Mulima Building, Zomba, Malawi",
  email: "info@investinknowledge.org",
  phone:
    "+265 111 265 233 / +265 111 625 848 / +265 999 875 361 / +265 888 370 081",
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
  },
  {
    id: -2,
    title: "Data Collection",
    summary:
      "Reliable field data collection using trained enumerators through both digital and paper-based tools.",
    description:
      "Reliable field data collection using trained enumerators through both digital and paper-based tools.",
    coverImage: IMG.surveyCto,
  },
  {
    id: -3,
    title: "Data Management",
    summary:
      "Secure data entry, cleaning, and processing to ensure accuracy and consistency.",
    description:
      "Secure data entry, cleaning, and processing to ensure accuracy and consistency.",
    coverImage: IMG.dataEntry,
  },
  {
    id: -4,
    title: "Data Analysis & Reporting",
    summary:
      "Turning raw data into meaningful insights through statistical analysis and clear reports.",
    description:
      "Turning raw data into meaningful insights through statistical analysis and clear reports.",
    coverImage: IMG.analyticsDesk,
  },
  {
    id: -5,
    title: "Capacity Building & Training",
    summary:
      "Training programs in research methods, data tools, and field operations for individuals and institutions.",
    description:
      "Training programs in research methods, data tools, and field operations for individuals and institutions.",
    coverImage: IMG.teamWorking,
  },
  {
    id: -6,
    title: "Monitoring & Evaluation (M&E)",
    summary:
      "Assessing project performance and impact to support informed decision-making.",
    description:
      "Assessing project performance and impact to support informed decision-making.",
    coverImage: IMG.teamGroup,
  },
];

const FALLBACK_PARTNERS: Partner[] = [
  { id: -1, name: "World Bank", logo: null, websiteUrl: "" },
  { id: -2, name: "USAID", logo: null, websiteUrl: "" },
  { id: -3, name: "Ministry of Education", logo: null, websiteUrl: "" },
  { id: -4, name: "National AIDS Commission", logo: null, websiteUrl: "" },
  { id: -5, name: "Concern Worldwide", logo: null, websiteUrl: "" },
  { id: -6, name: "Abt Associates", logo: null, websiteUrl: "" },
];

const VALUE_ICONS = [
  "bi-shield-check",
  "bi-hand-thumbs-up",
  "bi-chat-dots",
  "bi-award",
  "bi-lightbulb",
  "bi-check2-circle",
];

const SERVICE_ICONS = [
  "bi-diagram-3",
  "bi-clipboard-data",
  "bi-database-check",
  "bi-bar-chart-line",
  "bi-mortarboard",
  "bi-clipboard2-pulse",
];

const APPROACH_STEPS = [
  {
    icon: "bi-pencil-square",
    title: "1. Design",
    text: "We shape clear study frameworks, sampling strategies, and tools that answer the right questions.",
  },
  {
    icon: "bi-clipboard2-data",
    title: "2. Collect",
    text: "Trained enumerators gather reliable data in every district and local language, using digital and paper tools.",
  },
  {
    icon: "bi-database-check",
    title: "3. Manage",
    text: "Secure entry, cleaning, and processing ensure accuracy, consistency, and audit-ready datasets.",
  },
  {
    icon: "bi-graph-up-arrow",
    title: "4. Analyse & Report",
    text: "We turn data into credible insights, reports, and recommendations that inform decisions and policy.",
  },
];

function transformService(s: BackendService): Service {
  return {
    id: s.id,
    title: s.title,
    summary: s.summary || "",
    description: s.description || "",
    coverImage: s.cover_image ? mediaUrl(s.cover_image) : null,
  };
}

function transformPartner(p: BackendPartner): Partner {
  return {
    id: p.id,
    name: p.name,
    logo: p.logo ? mediaUrl(p.logo) : null,
    websiteUrl: p.website_url || "",
  };
}

// ============================================================
// ABOUT PAGE
// ============================================================

export default function AboutPage() {
  const [about, setAbout] = useState<AboutData>(FALLBACK_ABOUT);
  const [services, setServices] = useState<Service[]>(FALLBACK_SERVICES);
  const [partners, setPartners] = useState<Partner[]>(FALLBACK_PARTNERS);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await apiFetch("/api/public/about/");
        if (!cancelled && data) {
          setAbout({ ...FALLBACK_ABOUT, ...data });
        }
      } catch {
        // keep fallback
      }

      try {
        const data: BackendService[] = await apiFetch("/api/public/services/");
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setServices(data.map(transformService));
        }
      } catch {
        // keep fallback
      }

      try {
        const data: BackendPartner[] = await apiFetch("/api/public/partners/");
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setPartners(data.map(transformPartner));
        }
      } catch {
        // keep fallback
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const values = about.values?.length ? about.values : FALLBACK_ABOUT.values;
  const stats = about.stats?.length ? about.stats : FALLBACK_ABOUT.stats;

  const aboutImage = about.hero_image
    ? mediaUrl(about.hero_image)
    : IMG.teamGroup;

  const socials = [
    { url: about.facebook_url, icon: "bi-facebook", label: "Facebook" },
    { url: about.linkedin_url, icon: "bi-linkedin", label: "LinkedIn" },
    { url: about.x_url, icon: "bi-twitter-x", label: "X" },
    { url: about.instagram_url, icon: "bi-instagram", label: "Instagram" },
  ].filter((s) => Boolean(s.url));

  return (
    <div className="iki-about-page">
      <PageHero
        badge="About Us"
        title={
          about.hero_title ||
          "Building The Future Through Research & Knowledge"
        }
        subtitle={
          about.hero_subtitle ||
          "Invest in Knowledge (IKI) is a locally registered non-profit research organization dedicated to building local research capacity of young Malawians while advancing integrated data collection and management solutions."
        }
        image={aboutImage}
        size="compact"
      >
        <Link href="/services" className="iki-about-btn-primary">
          Our Services <i className="bi bi-arrow-right" />
        </Link>
        <Link href="/contact" className="iki-about-btn-glass">
          Get in Touch
        </Link>
      </PageHero>

      {/* ================= INTRO ================= */}
      <section className="iki-about-section iki-about-intro">
        <div className="iki-container iki-about-intro-grid">
          <div className="iki-about-intro-copy reveal">
            <span className="iki-pill">Who We Are</span>
            <h2 className="iki-about-h2">
              Proven Track Record Across Sectors
            </h2>

            <p className="iki-about-lead">{about.introduction}</p>

            {about.story && <p className="iki-about-text">{about.story}</p>}

            {about.founded_year && (
              <p className="iki-about-founded">
                <i className="bi bi-calendar-check" /> Founded in{" "}
                {about.founded_year}
              </p>
            )}
          </div>

          <div className="iki-about-intro-media reveal" data-delay="120">
            <div
              className="iki-about-intro-image"
              style={{ backgroundImage: `url(${IMG.teamWorking})` }}
            />
            <div
              className="iki-about-intro-thumb"
              style={{ backgroundImage: `url(${IMG.teamGroup})` }}
            />
            <div className="iki-about-intro-card">
              <strong>20+</strong>
              <span>Years of Research Experience</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= DATA TO EVIDENCE ================= */}
      <section
        className="iki-about-evidence"
        style={{
          backgroundImage: `url(${IMG.dataToEvidence}), url(${IMG.poster})`,
        }}
      >
        <div className="iki-about-evidence-overlay" />
        <div className="iki-container iki-about-evidence-inner reveal">
          <span className="iki-about-evidence-kicker">Our Slogan</span>
          <h2 className="iki-about-evidence-title">Data to Evidence</h2>

          <div className="iki-about-evidence-copy">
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
            <p className="iki-about-evidence-emphasis">
              Because data alone is not enough. It’s what you do with it that
              creates impact.
            </p>
          </div>

          <div className="iki-about-evidence-tags">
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

      {/* ================= MISSION / VISION ================= */}
      <section className="iki-about-section iki-about-mv">
        <div className="iki-container">
          <div className="iki-about-section-head center reveal">
            <span className="iki-pill">Mission & Vision</span>
            <h2 className="iki-about-h2">What drives us forward</h2>
          </div>

          <div className="iki-about-mv-grid">
            <article className="iki-about-mv-card reveal">
              <span className="iki-about-mv-icon">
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

            <article className="iki-about-mv-card reveal" data-delay="100">
              <span className="iki-about-mv-icon">
                <i className="bi bi-eye" />
              </span>
              <h3>Vision</h3>
              <p>
                To be a leading research institution in Malawi and in the
                Sub-Saharan region.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ================= CORE VALUES ================= */}
      <section className="iki-about-section iki-about-values">
        <div className="iki-container">
          <div className="iki-about-section-head center reveal">
            <span className="iki-pill">Core Values</span>
            <h2 className="iki-about-h2">What we stand for</h2>
          </div>

          <div className="iki-about-values-grid">
            {values.map((v, i) => (
              <div
                key={`${v.title}-${i}`}
                className="iki-about-value-card iki-anim-up"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <span className="iki-about-value-icon">
                  <i
                    className={`bi ${
                      VALUE_ICONS[i % VALUE_ICONS.length]
                    }`}
                  />
                </span>
                <h3>{v.title}</h3>
                <p>{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= STATS ================= */}
      <section className="iki-about-stats">
        <div className="iki-container">
          <div className="iki-anim-up">
            <StatsStrip stats={stats} variant="gradient" />
          </div>
        </div>
      </section>

      {/* ================= SERVICES ================= */}
      <section className="iki-about-section iki-about-services">
        <div className="iki-container">
          <div className="iki-about-section-head reveal">
            <span className="iki-pill">What We Do</span>
            <h2 className="iki-about-h2">Services That We Offer</h2>
            <p className="iki-about-lead">
              From study design to data analysis and reporting, all under one
              roof.
            </p>
          </div>

          <div className="iki-about-services-grid">
            {services.slice(0, 6).map((s, i) => (
              <div
                key={s.id}
                className="iki-about-service-item iki-anim-up"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <i
                  className={`bi ${SERVICE_ICONS[i % SERVICE_ICONS.length]}`}
                />
                <div>
                  <h4>{s.title}</h4>
                  <p>{s.summary || s.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="iki-about-extra-services iki-anim-up">
            <h3 className="iki-about-extra-title">
              Additional Consultancy & Support Services
            </h3>

            <div className="iki-about-extra-grid">
              {[
                {
                  icon: "bi-clipboard-check",
                  title: "Research Consultancy",
                  desc: "Data collection (Qualitative & Quantitative), Electronic data collection scripting, Data analysis, Data cleaning, Transcription & Translation.",
                },
                {
                  icon: "bi-tablet",
                  title: "Tablets Hire",
                  desc: "Reliable CAPI devices and field-ready tablets for digital data collection.",
                },
                {
                  icon: "bi-mortarboard",
                  title: "Capacity Building",
                  desc: "Scholarships, M&E trainings, and proposal development support.",
                },
                {
                  icon: "bi-car-front",
                  title: "Car Hire",
                  desc: "Field transport support for research teams across all 28 districts.",
                },
                {
                  icon: "bi-printer",
                  title: "Printing Services",
                  desc: "Professional printing and documentation for research outputs.",
                },
              ].map((item) => (
                <div key={item.title} className="iki-about-extra-card">
                  <i className={`bi ${item.icon}`} />
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= APPROACH (replaces duplicate gallery) ================= */}
      <section className="iki-about-section iki-about-approach">
        <div className="iki-container">
          <div className="iki-about-section-head center reveal">
            <span className="iki-pill">Our Approach</span>
            <h2 className="iki-about-h2">
              From data to credible evidence, step by step
            </h2>
            <p className="iki-about-lead">
              A clear process that keeps quality, ethics, and communication at
              the centre of every assignment.
            </p>
          </div>

          <div className="iki-about-approach-grid">
            {APPROACH_STEPS.map((step, i) => (
              <div
                key={step.title}
                className="iki-about-approach-card iki-anim-up"
                style={{ animationDelay: `${i * 90}ms` }}
              >
                <span className="iki-about-approach-icon">
                  <i className={`bi ${step.icon}`} />
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= PARTNERS ================= */}
      {partners.length > 0 && (
        <section className="iki-about-partners reveal">
          <div className="iki-container">
            <div className="iki-about-section-head center">
              <span className="iki-pill">Partners</span>
              <h2 className="iki-about-h2">Working together for impact</h2>
            </div>

            <div className="iki-about-partners-row">
              {partners.map((p) => (
                <div key={p.id} className="iki-about-partner">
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

      {/* ================= CONTACT ================= */}
      <section className="iki-about-contact">
        <div className="iki-container iki-about-contact-inner">
          <div className="iki-about-contact-copy reveal">
            <span className="iki-pill">Get in Touch</span>
            <h2>Let’s build the future through research and knowledge.</h2>
            <p>
              Reach out to discuss a study, evaluation, training, or data
              collection assignment.
            </p>
          </div>

          <div className="iki-about-contact-details reveal" data-delay="120">
            <p>
              <i className="bi bi-geo-alt" />
              <span>
                P.O. Box 506, Mulima Building,
                <br />
                Zomba, Malawi
              </span>
            </p>

            <p>
              <i className="bi bi-telephone" />
              <span>
                +265 111 265 233
                <br />
                +265 111 625 848
                <br />
                +265 999 875 361
                <br />
                +265 888 370 081
              </span>
            </p>

            {about.email && (
              <p>
                <i className="bi bi-envelope" />{" "}
                <a href={`mailto:${about.email}`}>{about.email}</a>
              </p>
            )}

            <div className="iki-about-socials">
              {socials.length > 0 ? (
                socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={s.label}
                  >
                    <i className={`bi ${s.icon}`} />
                  </a>
                ))
              ) : (
                <a href="/contact" aria-label="Website">
                  <i className="bi bi-globe" />
                </a>
              )}
            </div>

            <Link href="/contact" className="iki-about-contact-btn">
              Contact us <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </section>

      <style jsx global>{`
        .iki-about-page .reveal {
          opacity: 0;
          transform: translateY(26px);
          transition: opacity 0.7s cubic-bezier(0.22, 0.61, 0.36, 1),
            transform 0.7s cubic-bezier(0.22, 0.61, 0.36, 1);
          will-change: opacity, transform;
        }

        .iki-about-page .reveal.in {
          opacity: 1;
          transform: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .iki-about-page .reveal {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>

      <style jsx>{`
        .iki-about-page {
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

        .iki-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(1rem, 4vw, 2rem);
        }

        /* PageHero children buttons (rendered from this file) */
        .iki-about-btn-primary,
        .iki-about-btn-glass {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.85rem 1.45rem;
          border-radius: 999px;
          font-size: 0.88rem;
          font-weight: 800;
          text-decoration: none;
          transition: transform 0.2s ease, background 0.2s ease,
            color 0.2s ease, box-shadow 0.2s ease;
        }

        .iki-about-btn-primary {
          background: linear-gradient(135deg, #0072ce, #003b7a);
          color: #ffffff;
          box-shadow: 0 14px 30px -10px rgba(0, 114, 206, 0.7);
        }

        .iki-about-btn-primary:hover {
          transform: translateY(-2px);
          color: #ffffff;
        }

        .iki-about-btn-glass {
          background: rgba(255, 255, 255, 0.1);
          border: 1.5px solid rgba(255, 255, 255, 0.72);
          color: #ffffff;
          backdrop-filter: blur(8px);
        }

        .iki-about-btn-glass:hover {
          background: #ffffff;
          color: var(--navy);
          transform: translateY(-2px);
        }

        /* ---------- SHARED ---------- */
        .iki-about-section {
          padding: clamp(3.5rem, 8vw, 6rem) 0;
        }

        .iki-pill {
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

        .iki-about-h2 {
          font-size: clamp(1.8rem, 3.5vw, 2.6rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--navy);
          margin: 0 0 0.75rem;
          line-height: 1.15;
        }

        .iki-about-lead {
          font-size: 1.02rem;
          line-height: 1.8;
          color: #334155;
          margin: 0 0 1rem;
          max-width: 64ch;
        }

        .iki-about-text {
          font-size: 0.95rem;
          line-height: 1.78;
          color: var(--muted);
          margin: 0 0 1rem;
          max-width: 64ch;
        }

        .iki-about-section-head {
          margin-bottom: 2.25rem;
        }

        .iki-about-section-head.center {
          text-align: center;
        }

        .iki-about-section-head.center .iki-about-lead {
          margin-left: auto;
          margin-right: auto;
        }

        .iki-anim-up {
          animation: ikiAboutUp 0.65s cubic-bezier(0.22, 0.61, 0.36, 1) both;
        }

        @keyframes ikiAboutUp {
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
        .iki-about-intro {
          background: linear-gradient(180deg, #ffffff, #f8fafc);
        }

        .iki-about-intro-grid {
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          gap: clamp(2rem, 5vw, 4rem);
          align-items: center;
        }

        .iki-about-founded {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.85rem;
          font-weight: 800;
          color: var(--navy);
          background: #eaf2fb;
          padding: 0.55rem 0.9rem;
          border-radius: 999px;
          border: 1px solid #cbd5e1;
          margin: 0.5rem 0 0;
        }

        .iki-about-intro-media {
          position: relative;
          min-height: 380px;
        }

        .iki-about-intro-image {
          width: 100%;
          aspect-ratio: 4 / 3;
          border-radius: 24px;
          background-size: cover;
          background-position: center;
          box-shadow: 0 30px 60px -24px rgba(0, 59, 122, 0.45);
        }

        .iki-about-intro-thumb {
          position: absolute;
          right: -1rem;
          bottom: -1.5rem;
          width: 42%;
          aspect-ratio: 1 / 1;
          border-radius: 20px;
          background-size: cover;
          background-position: center;
          border: 5px solid #ffffff;
          box-shadow: 0 20px 44px -18px rgba(0, 59, 122, 0.5);
        }

        .iki-about-intro-card {
          position: absolute;
          left: -1rem;
          top: 1.5rem;
          background: #ffffff;
          border: 1px solid #dbeafe;
          border-radius: 18px;
          padding: 1rem 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.1rem;
          box-shadow: 0 18px 36px -14px rgba(0, 59, 122, 0.35);
        }

        .iki-about-intro-card strong {
          font-size: 1.9rem;
          font-weight: 800;
          color: var(--navy);
          line-height: 1;
        }

        .iki-about-intro-card span {
          font-size: 0.72rem;
          color: var(--muted);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        /* ---------- DATA TO EVIDENCE ---------- */
        .iki-about-evidence {
          position: relative;
          padding: clamp(4rem, 10vw, 7rem) 0;
          background-size: cover;
          background-position: center;
          background-attachment: fixed;
          color: #ffffff;
          overflow: hidden;
        }

        .iki-about-evidence-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            120deg,
            rgba(0, 27, 55, 0.94) 0%,
            rgba(0, 59, 122, 0.84) 55%,
            rgba(0, 114, 206, 0.6) 100%
          );
        }

        .iki-about-evidence-inner {
          position: relative;
          z-index: 1;
          max-width: 920px;
        }

        .iki-about-evidence-kicker {
          display: inline-block;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #93c5fd;
          margin-bottom: 0.75rem;
        }

        .iki-about-evidence-title {
          font-size: clamp(2.1rem, 5vw, 3.5rem);
          font-weight: 800;
          letter-spacing: -0.04em;
          margin: 0 0 1.25rem;
          line-height: 1.1;
        }

        .iki-about-evidence-copy {
          display: flex;
          flex-direction: column;
          gap: 0.9rem;
          font-size: clamp(0.95rem, 1.4vw, 1.08rem);
          line-height: 1.82;
          color: rgba(255, 255, 255, 0.94);
        }

        .iki-about-evidence-copy p {
          margin: 0;
        }

        .iki-about-evidence-emphasis {
          font-weight: 800;
          color: #ffffff;
          border-left: 3px solid #60a5fa;
          padding-left: 1rem;
        }

        .iki-about-evidence-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 1.75rem;
        }

        .iki-about-evidence-tags span {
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

        /* ---------- MISSION / VISION ---------- */
        .iki-about-mv {
          background: #ffffff;
        }

        .iki-about-mv-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1.5rem;
        }

        .iki-about-mv-card {
          border-radius: 22px;
          padding: 2rem;
          border: 1px solid #dbeafe;
          box-shadow: 0 18px 40px -24px rgba(0, 59, 122, 0.3);
          background: linear-gradient(135deg, #f8fbff, #ffffff);
          position: relative;
          overflow: hidden;
        }

        .iki-about-mv-card::after {
          content: "";
          position: absolute;
          width: 180px;
          height: 180px;
          border-radius: 50%;
          right: -60px;
          top: -60px;
          background: radial-gradient(
            circle,
            rgba(0, 114, 206, 0.14),
            transparent 70%
          );
        }

        .iki-about-mv-icon {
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

        .iki-about-mv-card h3 {
          font-size: 1.05rem;
          font-weight: 800;
          color: var(--navy);
          margin: 0 0 0.65rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        .iki-about-mv-card p {
          font-size: 0.93rem;
          line-height: 1.78;
          color: var(--muted);
          margin: 0;
          position: relative;
          z-index: 1;
        }

        /* ---------- CORE VALUES ---------- */
        .iki-about-values {
          background: linear-gradient(180deg, #f8fafc, #eef6ff);
        }

        .iki-about-values-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1.25rem;
        }

        .iki-about-value-card {
          background: #ffffff;
          border: 1px solid var(--line);
          border-radius: 18px;
          padding: 1.75rem 1.5rem;
          text-align: center;
          box-shadow: 0 12px 30px -18px rgba(0, 59, 122, 0.25);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .iki-about-value-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px -20px rgba(0, 59, 122, 0.35);
        }

        .iki-about-value-icon {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #003b7a, #0072ce);
          color: #ffffff;
          font-size: 1.5rem;
          margin-bottom: 1rem;
          box-shadow: 0 10px 20px -8px rgba(0, 59, 122, 0.45);
        }

        .iki-about-value-card h3 {
          font-size: 1.05rem;
          font-weight: 800;
          color: var(--navy);
          margin: 0 0 0.5rem;
        }

        .iki-about-value-card p {
          font-size: 0.88rem;
          line-height: 1.65;
          color: var(--muted);
          margin: 0;
        }

        /* ---------- STATS ---------- */
        .iki-about-stats {
          padding: 0 0 clamp(3rem, 6vw, 4.5rem);
          background: linear-gradient(180deg, #eef6ff, #ffffff);
        }

        /* ---------- SERVICES ---------- */
        .iki-about-services {
          background: #ffffff;
        }

        .iki-about-services-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1rem;
        }

        .iki-about-service-item {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
          padding: 1.25rem;
          border-radius: 16px;
          border: 1px solid var(--line);
          background: #ffffff;
          box-shadow: 0 10px 24px -18px rgba(0, 59, 122, 0.25);
          transition: border-color 0.2s ease, transform 0.2s ease;
        }

        .iki-about-service-item:hover {
          border-color: #bfdbfe;
          transform: translateY(-2px);
        }

        .iki-about-service-item > i {
          font-size: 1.4rem;
          color: var(--blue);
          flex: 0 0 auto;
          margin-top: 0.15rem;
        }

        .iki-about-service-item h4 {
          font-size: 0.95rem;
          font-weight: 800;
          color: var(--navy);
          margin: 0 0 0.3rem;
        }

        .iki-about-service-item p {
          font-size: 0.85rem;
          line-height: 1.6;
          color: var(--muted);
          margin: 0;
        }

        .iki-about-extra-services {
          margin-top: 2rem;
          padding: 1.75rem;
          border-radius: 20px;
          background: linear-gradient(135deg, #f8fbff, #eef6ff);
          border: 1px solid #dbeafe;
        }

        .iki-about-extra-title {
          font-size: 0.85rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--navy);
          margin: 0 0 1.25rem;
        }

        .iki-about-extra-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
          gap: 1rem;
        }

        .iki-about-extra-card {
          display: flex;
          gap: 0.85rem;
          align-items: flex-start;
          background: #ffffff;
          border: 1px solid var(--line);
          border-radius: 14px;
          padding: 1rem;
          box-shadow: 0 8px 20px -16px rgba(0, 59, 122, 0.25);
        }

        .iki-about-extra-card i {
          font-size: 1.25rem;
          color: var(--blue);
          margin-top: 0.1rem;
        }

        .iki-about-extra-card strong {
          display: block;
          font-size: 0.88rem;
          font-weight: 800;
          color: var(--navy);
          margin-bottom: 0.25rem;
        }

        .iki-about-extra-card p {
          font-size: 0.8rem;
          line-height: 1.55;
          color: var(--muted);
          margin: 0;
        }

        /* ---------- APPROACH ---------- */
        .iki-about-approach {
          background: #f8fafc;
          border-top: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
        }

        .iki-about-approach-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 1rem;
        }

        .iki-about-approach-card {
          background: #ffffff;
          border: 1px solid var(--line);
          border-radius: 18px;
          padding: 1.5rem 1.25rem;
          box-shadow: 0 12px 30px -18px rgba(0, 59, 122, 0.25);
          transition: transform 0.2s ease, border-color 0.2s ease;
        }

        .iki-about-approach-card:hover {
          transform: translateY(-4px);
          border-color: #bfdbfe;
        }

        .iki-about-approach-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #e0f2fe, #dbeafe);
          color: var(--navy);
          font-size: 1.35rem;
          margin-bottom: 0.9rem;
        }

        .iki-about-approach-card h3 {
          font-size: 0.95rem;
          font-weight: 800;
          color: var(--navy);
          margin: 0 0 0.4rem;
        }

        .iki-about-approach-card p {
          font-size: 0.84rem;
          line-height: 1.62;
          color: var(--muted);
          margin: 0;
        }

        /* ---------- PARTNERS ---------- */
        .iki-about-partners {
          padding: clamp(3rem, 6vw, 4.5rem) 0;
          background: #ffffff;
        }

        .iki-about-partners-row {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 1rem;
        }

        .iki-about-partner {
          min-width: 150px;
          min-height: 70px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0.85rem 1.25rem;
          background: #ffffff;
          border: 1px solid var(--line);
          border-radius: 14px;
          font-size: 0.82rem;
          font-weight: 800;
          color: var(--navy);
          text-align: center;
          box-shadow: 0 8px 20px -14px rgba(0, 59, 122, 0.25);
        }

        .iki-about-partner img {
          max-height: 42px;
          max-width: 130px;
          object-fit: contain;
        }

        /* ---------- CONTACT ---------- */
        .iki-about-contact {
          padding: clamp(3.5rem, 8vw, 6rem) 0;
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
        }

        .iki-about-contact-inner {
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: clamp(2rem, 5vw, 4rem);
          align-items: center;
        }

        .iki-about-contact-copy h2 {
          font-size: clamp(1.8rem, 3.5vw, 2.6rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          margin: 0 0 0.75rem;
          line-height: 1.15;
        }

        .iki-about-contact-copy p {
          margin: 0;
          font-size: 1rem;
          line-height: 1.7;
          opacity: 0.92;
          max-width: 55ch;
        }

        .iki-about-contact-details {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 20px;
          padding: 1.75rem;
          backdrop-filter: blur(10px);
          display: flex;
          flex-direction: column;
          gap: 0.9rem;
        }

        .iki-about-contact-details p {
          margin: 0;
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
          font-size: 0.9rem;
          line-height: 1.55;
          color: #ffffff;
        }

        .iki-about-contact-details i {
          font-size: 1rem;
          color: #93c5fd;
          margin-top: 0.15rem;
        }

        .iki-about-contact-details a {
          color: #ffffff;
          text-decoration: none;
        }

        .iki-about-contact-details a:hover {
          text-decoration: underline;
        }

        .iki-about-socials {
          display: flex;
          gap: 0.6rem;
          margin-top: 0.25rem;
        }

        .iki-about-socials a {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.25);
          color: #ffffff;
          font-size: 1rem;
          transition: background 0.2s ease, transform 0.2s ease;
        }

        .iki-about-socials a:hover {
          background: #ffffff;
          color: var(--navy);
          transform: translateY(-2px);
        }

        .iki-about-contact-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.85rem 1.5rem;
          border-radius: 999px;
          background: #ffffff;
          color: var(--navy);
          font-size: 0.88rem;
          font-weight: 800;
          text-decoration: none;
          margin-top: 0.5rem;
          align-self: flex-start;
          transition: transform 0.2s ease, background 0.2s ease;
        }

        .iki-about-contact-btn:hover {
          background: #eaf2fb;
          color: var(--navy);
          transform: translateY(-2px);
        }

        /* ---------- RESPONSIVE ---------- */
        @media (max-width: 1024px) {
          .iki-about-intro-grid,
          .iki-about-contact-inner {
            grid-template-columns: 1fr;
          }

          .iki-about-values-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .iki-about-approach-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .iki-about-intro-media {
            max-width: 620px;
          }
        }

        @media (max-width: 768px) {
          .iki-about-mv-grid {
            grid-template-columns: 1fr;
          }

          .iki-about-evidence {
            background-attachment: scroll;
          }

          .iki-about-intro-thumb {
            right: 0.5rem;
            bottom: -1rem;
            width: 40%;
          }

          .iki-about-intro-card {
            left: 0.75rem;
          }
        }

        @media (max-width: 576px) {
          .iki-about-values-grid,
          .iki-about-services-grid,
          .iki-about-approach-grid {
            grid-template-columns: 1fr;
          }

          .iki-about-contact-inner {
            gap: 1.5rem;
          }

          .iki-about-contact-details {
            padding: 1.35rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .iki-anim-up {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}