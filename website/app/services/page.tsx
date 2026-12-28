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
  dashboardReview: "/img/dashboard-review.jpg",
  surveyCto: "/img/surveycto-mobile.jpg",
  analyticsDesk: "/img/analytics-desk.jpg",
  dataEntry: "/img/data-entry.jpg",
  poster: "/img/iki-poster.jpg",
  dataToEvidence: "/img/data-to-evidence.jpg",
  fieldTeam: "/img/field-team.jpg",
} as const;

const ROUTES = {
  contact: "/contact",
  projects: "/research-projects",
  about: "/about",
  publications: "/publications",
} as const;

const HERO_IMAGES = [
  IMG.dataToEvidence,
  IMG.fieldTeam,
  IMG.analyticsDesk,
  IMG.teamWorking,
];

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type ServiceItem = {
  id: number;
  title: string;
  summary: string;
  description: string;
  icon: string;
  category: string;
  categoryDisplay: string;
  coverImage: string | null;
  features: string[];
  tags: string[];
  featured: boolean;
  displayOrder: number;
};

/* ------------------------------------------------------------------ */
/* Icon mapping — matches backend Service.icon keys                   */
/* ------------------------------------------------------------------ */

const ICON_MAP: Record<string, string> = {
  research: "bi-search",
  training: "bi-mortarboard",
  advisory: "bi-lightbulb",
  policy: "bi-file-earmark-text",
  data: "bi-bar-chart-line",
  community: "bi-people",
  health: "bi-heart-pulse",
  partnership: "bi-handshake",
  innovation: "bi-stars",
  other: "bi-grid-1x2",
  longitudinal: "bi-activity",
  qualitative: "bi-chat-quote",
  quantitative: "bi-clipboard-data",
  experimental: "bi-bezier2",
};

function iconFor(key: string): string {
  const k = String(key || "other").toLowerCase().trim();
  if (ICON_MAP[k]) return ICON_MAP[k];
  if (k.startsWith("bi-")) return k;
  return ICON_MAP.other;
}

/* ------------------------------------------------------------------ */
/* Fallback services — used when the backend returns nothing yet      */
/* ------------------------------------------------------------------ */

const FALLBACK_SERVICES: ServiceItem[] = [
  {
    id: -1,
    title: "Longitudinal Studies",
    summary:
      "Cohort, panel and multi-wave follow-up studies that track change over time with rigour.",
    description:
      "We design and deliver longitudinal studies — from baseline to multiple follow-up waves — with robust tracking, retention and panel data analysis. Our team supports sample design, wave-by-wave instrument development, enumerator training, respondent tracking, attrition management and analysis of change over time.",
    icon: "longitudinal",
    category: "longitudinal",
    categoryDisplay: "Longitudinal Studies",
    coverImage: IMG.teamWorking,
    features: [
      "Baseline & multi-wave follow-up design",
      "Cohort and panel tracking systems",
      "Retention & attrition management",
      "Panel data analysis & reporting",
    ],
    tags: ["Cohort", "Panel", "Follow-up"],
    featured: true,
    displayOrder: 1,
  },
  {
    id: -2,
    title: "Qualitative Research",
    summary:
      "Rich, contextual insight through interviews, focus groups, observation and careful interpretation.",
    description:
      "Qualitative studies that uncover lived experience, community perspectives and the reasons behind numbers. We handle recruitment, moderation, transcription, translation, coding and thematic or framework analysis — delivering clear narrative reports with verbatim evidence.",
    icon: "qualitative",
    category: "qualitative",
    categoryDisplay: "Qualitative Research",
    coverImage: IMG.fieldTeam,
    features: [
      "In-depth interviews (IDIs)",
      "Focus group discussions (FGDs)",
      "Key informant interviews (KIIs)",
      "Coding, thematic & framework analysis",
    ],
    tags: ["IDIs", "FGDs", "Thematic Analysis"],
    featured: true,
    displayOrder: 2,
  },
  {
    id: -3,
    title: "Quantitative Research",
    summary:
      "Large-scale surveys and statistical studies built on solid sampling and quality control.",
    description:
      "Reliable quantitative data through probability sampling, digital data collection and rigorous analysis. From sampling design and weighting to CAPI programming, enumerator training, quality assurance and statistical analysis (Stata, R, SPSS) — we deliver datasets and reports you can defend.",
    icon: "quantitative",
    category: "quantitative",
    categoryDisplay: "Quantitative Research",
    coverImage: IMG.surveyCto,
    features: [
      "Sampling design & weighting",
      "CAPI / digital surveys (SurveyCTO, ODK)",
      "Household, facility & school surveys",
      "Statistical analysis & modelling",
    ],
    tags: ["Surveys", "CAPI", "Sampling"],
    featured: true,
    displayOrder: 3,
  },
  {
    id: -4,
    title: "Mixed-Methods & Experimental Studies",
    summary:
      "Combining qualitative and quantitative approaches — including RCTs and quasi-experimental evaluations.",
    description:
      "When one method is not enough: mixed-methods designs, randomised controlled trials, quasi-experiments and impact evaluations. We help you define counterfactuals, randomise and monitor treatment arms, integrate qualitative and quantitative evidence, and communicate findings for decision makers.",
    icon: "experimental",
    category: "experimental",
    categoryDisplay: "Experimental & Mixed",
    coverImage: IMG.analyticsDesk,
    features: [
      "Randomised controlled trials (RCTs)",
      "Quasi-experimental designs",
      "Mixed-methods integration",
      "Impact evaluation & counterfactuals",
    ],
    tags: ["RCT", "Mixed Methods", "Impact"],
    featured: false,
    displayOrder: 4,
  },
  {
    id: -5,
    title: "Cross-Sectional & Rapid Assessments",
    summary:
      "Point-in-time studies and rapid assessments that deliver timely evidence for decisions.",
    description:
      "Fast, focused studies when decisions cannot wait — from rapid needs assessments to baseline/endline surveys and knowledge, attitudes and practices (KAP) studies. Designed for tight timelines without sacrificing data quality.",
    icon: "research",
    category: "cross-sectional",
    categoryDisplay: "Cross-sectional",
    coverImage: IMG.dataEntry,
    features: [
      "Rapid needs assessments",
      "Baseline & endline surveys",
      "KAP studies",
      "Market & price surveys",
    ],
    tags: ["Rapid Assessment", "Baseline", "Endline"],
    featured: false,
    displayOrder: 5,
  },
  {
    id: -6,
    title: "Desk Reviews & Secondary Data Analysis",
    summary:
      "Synthesis of existing evidence and rigorous analysis of secondary datasets.",
    description:
      "Evidence synthesis and secondary analysis using national and international datasets to answer policy and programme questions. We deliver literature and evidence reviews, secondary data analysis (DHS, MICS and others), policy briefs, case studies and documentation products.",
    icon: "policy",
    category: "secondary",
    categoryDisplay: "Desk & Secondary",
    coverImage: IMG.dashboardReview,
    features: [
      "Literature & evidence reviews",
      "Secondary data analysis (DHS, MICS, etc.)",
      "Policy briefs & evidence summaries",
      "Case studies & documentation",
    ],
    tags: ["Desk Review", "Secondary Data", "Evidence"],
    featured: false,
    displayOrder: 6,
  },
  {
    id: -7,
    title: "Data Management & Analysis",
    summary:
      "Secure data pipelines, cleaning, validation and statistical analysis for dependable results.",
    description:
      "End-to-end data handling: entry, cleaning, validation, secure storage and analysis you can defend. We build auditable pipelines, run validation checks, document every step and deliver cleaned datasets plus analysis outputs and dashboards.",
    icon: "data",
    category: "data",
    categoryDisplay: "Data & Analysis",
    coverImage: IMG.dataEntry,
    features: [
      "Data entry & cleaning",
      "Validation & quality assurance",
      "Statistical analysis (Stata, R, SPSS)",
      "Dashboards & reporting",
    ],
    tags: ["Data Cleaning", "Analysis", "QA"],
    featured: false,
    displayOrder: 7,
  },
  {
    id: -8,
    title: "Monitoring, Evaluation & Learning",
    summary:
      "Credible evaluations and learning systems for programmes and policies.",
    description:
      "MEL frameworks, process and impact evaluations, performance audits and learning products. We help teams define theories of change, set indicators, collect credible performance data and turn findings into practical learning briefs.",
    icon: "advisory",
    category: "evaluation",
    categoryDisplay: "Monitoring & Evaluation",
    coverImage: IMG.teamGroup,
    features: [
      "Theory of change & MEL frameworks",
      "Process & impact evaluations",
      "Performance audits",
      "Learning briefs & dissemination",
    ],
    tags: ["MEL", "Evaluation", "Learning"],
    featured: false,
    displayOrder: 8,
  },
  {
    id: -9,
    title: "Capacity Building & Training",
    summary:
      "Practical training in research methods, data tools and field operations.",
    description:
      "Hands-on training for individuals and institutions — building practical research and data skills that last. Sessions cover research methods, CAPI and data tools, M&E trainings and field team coaching, tailored to your team's level.",
    icon: "training",
    category: "training",
    categoryDisplay: "Capacity Building",
    coverImage: IMG.teamWorking,
    features: [
      "Research methods training",
      "CAPI & data tools",
      "M&E trainings",
      "Field team coaching",
    ],
    tags: ["Training", "M&E", "Capacity"],
    featured: false,
    displayOrder: 9,
  },
];

/* ------------------------------------------------------------------ */
/* Study types — always shown, independent of backend                */
/* ------------------------------------------------------------------ */

const STUDY_TYPES = [
  {
    icon: "bi-activity",
    title: "Longitudinal Studies",
    text: "Cohort, panel and follow-up studies that track change over time with rigour.",
    points: [
      "Baseline & multi-wave follow-up design",
      "Cohort and panel tracking systems",
      "Retention & attrition management",
      "Panel data analysis & reporting",
    ],
  },
  {
    icon: "bi-chat-quote",
    title: "Qualitative Research",
    text: "Rich, contextual insight through conversations, observation and careful interpretation.",
    points: [
      "In-depth interviews (IDIs)",
      "Focus group discussions (FGDs)",
      "Key informant interviews (KIIs)",
      "Coding, thematic & framework analysis",
    ],
  },
  {
    icon: "bi-clipboard-data",
    title: "Quantitative Research",
    text: "Large-scale surveys and statistical studies built on solid sampling and quality control.",
    points: [
      "Sampling design & weighting",
      "CAPI / digital surveys (SurveyCTO, ODK)",
      "Household, facility & school surveys",
      "Statistical analysis & modelling",
    ],
  },
  {
    icon: "bi-bezier2",
    title: "Mixed-Methods, Experimental & Other",
    text: "We combine methods and designs to answer complex questions — including impact and rapid evidence needs.",
    points: [
      "RCTs & quasi-experimental evaluations",
      "Mixed-methods integration",
      "Cross-sectional & rapid assessments",
      "Case studies, desk reviews & secondary data analysis",
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Process + expectations                                             */
/* ------------------------------------------------------------------ */

const PROCESS_STEPS = [
  {
    title: "Design",
    text: "Study framing, sampling and tools built around your research question.",
  },
  {
    title: "Collect",
    text: "Trained field teams and digital tools gather reliable data across all 28 districts.",
  },
  {
    title: "Manage",
    text: "Cleaning, validation and secure data pipelines for audit-ready datasets.",
  },
  {
    title: "Analyse & Report",
    text: "Credible insights, reports and recommendations you can act on.",
  },
];

const EXPECTATIONS = [
  "Ethical approvals & informed consent",
  "Nationwide field teams & local languages",
  "Digital data collection with quality checks",
  "Clear timelines & regular progress updates",
  "Secure data storage & confidentiality",
  "Actionable reports & presentations",
];

/* ------------------------------------------------------------------ */
/* Safe API normalization                                             */
/* ------------------------------------------------------------------ */

function recordOf(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseService(raw: unknown, index: number): ServiceItem | null {
  const r = recordOf(raw);
  const title = str(r.title);
  if (!title) return null;

  const featuresRaw = Array.isArray(r.features) ? r.features : [];
  const features: string[] = [];
  for (const f of featuresRaw) {
    const text =
      typeof f === "string" ? f.trim() : str(recordOf(f).text);
    if (text) features.push(text);
  }

  const tagsRaw = str(r.tags);
  const tags = tagsRaw
    ? tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const idNum = Number(r.id);
  const orderNum = Number(r.display_order);

  return {
    id: Number.isFinite(idNum) ? idNum : index,
    title,
    summary: str(r.summary),
    description: str(r.description),
    icon: str(r.icon) || "other",
    category: str(r.category),
    categoryDisplay:
      str(r.category_display) || str(r.category) || "Services",
    coverImage: mediaUrl(str(r.cover_image)) || null,
    features,
    tags,
    featured: Boolean(r.featured),
    displayOrder: Number.isFinite(orderNum) ? orderNum : index,
  };
}

function sortServices(list: ServiceItem[]): ServiceItem[] {
  return [...list].sort((a, b) => {
    const f = Number(b.featured) - Number(a.featured);
    if (f !== 0) return f;
    if (a.displayOrder !== b.displayOrder) {
      return a.displayOrder - b.displayOrder;
    }
    return a.id - b.id;
  });
}

/* ------------------------------------------------------------------ */
/* Service card — full summary + Show more toggle for description     */
/* ------------------------------------------------------------------ */

function ServiceCard({ service }: { service: ServiceItem }) {
  const [expanded, setExpanded] = useState(false);

  const iconClass = iconFor(service.icon);

  const summary = service.summary.trim();
  const description = service.description.trim();

  /* Primary text shown by default:
     - summary if present
     - otherwise the description (so cards are never empty) */
  const primaryText = summary || description;

  /* Show the "Show more" toggle only when there really is a longer
     description that differs from what is already visible. */
  const hasExtraDescription =
    Boolean(summary) &&
    Boolean(description) &&
    description.toLowerCase() !== summary.toLowerCase();

  const descId = `sv-desc-${service.id}`;

  return (
    <article className="sv-card">
      <div className="sv-card-media">
        {service.coverImage ? (
          <img
            src={service.coverImage}
            alt={service.title}
            loading="lazy"
          />
        ) : (
          <div className="sv-card-fallback" aria-hidden="true">
            <i className={`bi ${iconClass}`} />
          </div>
        )}

        <span className="sv-chip">{service.categoryDisplay}</span>

        {service.featured && (
          <span className="sv-featured">Featured</span>
        )}
      </div>

      <div className="sv-card-body">
        <div className="sv-card-head">
          <span className="sv-card-icon" aria-hidden="true">
            <i className={`bi ${iconClass}`} />
          </span>
          <h3>{service.title}</h3>
        </div>

        {/* Summary — rendered in FULL, no truncation */}
        {primaryText && (
          <p className="sv-card-summary">{primaryText}</p>
        )}

        {/* Show more / Show less toggle for the full description */}
        {hasExtraDescription && (
          <>
            <button
              type="button"
              className="sv-card-desc-toggle"
              aria-expanded={expanded}
              aria-controls={descId}
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? "Show less" : "Show more"}
              <i className="bi bi-chevron-down" aria-hidden="true" />
            </button>

            {expanded && (
              <p className="sv-card-description" id={descId}>
                {description}
              </p>
            )}
          </>
        )}

        {service.features.length > 0 && (
          <ul className="sv-features">
            {service.features.slice(0, 4).map((feature, i) => (
              <li key={`${service.id}-f-${i}`}>
                <i
                  className="bi bi-check2-circle"
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        )}

        {service.tags.length > 0 && (
          <div className="sv-tags">
            {service.tags.slice(0, 5).map((tag) => (
              <span key={`${service.id}-t-${tag}`}>#{tag}</span>
            ))}
          </div>
        )}

        <div className="sv-card-foot">
          <Link href={ROUTES.contact} className="sv-card-link">
            Discuss this service
            <i className="bi bi-arrow-up-right" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>(FALLBACK_SERVICES);
  const [activeCategory, setActiveCategory] = useState("all");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const raw: unknown = await apiFetch("/api/public/services/");
        const rec = recordOf(raw);
        const list: unknown[] = Array.isArray(raw)
          ? raw
          : Array.isArray(rec.results)
          ? (rec.results as unknown[])
          : [];

        const parsed = list
          .map((item, i) => parseService(item, i))
          .filter((s): s is ServiceItem => s !== null);

        if (!cancelled && parsed.length > 0) {
          setServices(sortServices(parsed));
        }
      } catch {
        /* keep fallback */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const orderedServices = useMemo(() => sortServices(services), [services]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of orderedServices) {
      map.set(s.categoryDisplay, (map.get(s.categoryDisplay) || 0) + 1);
    }
    return map;
  }, [orderedServices]);

  const categories = useMemo(
    () => Array.from(categoryCounts.keys()),
    [categoryCounts]
  );

  const effectiveCategory =
    activeCategory === "all" || categoryCounts.has(activeCategory)
      ? activeCategory
      : "all";

  const visibleServices = useMemo(() => {
    if (effectiveCategory === "all") return orderedServices;
    return orderedServices.filter(
      (s) => s.categoryDisplay === effectiveCategory
    );
  }, [orderedServices, effectiveCategory]);

  return (
    <main className="sv-page">
      {/* ============================= HERO ============================= */}
      <PageHero
        badge="Services"
        title="Research services, from start to finish."
        subtitle="From study design and data collection to analysis, reporting and capacity building — we deliver reliable research and evidence support across Malawi."
        images={HERO_IMAGES}
        size="compact"
      >
        <Link href={ROUTES.contact} className="sv-btn-invert">
          Talk to our team
          <i className="bi bi-arrow-up-right" />
        </Link>
        <a href="#services-list" className="sv-btn-invert-outline">
          Browse services
          <i className="bi bi-arrow-down" />
        </a>
      </PageHero>

      {/* ======================== TRUST STRIP =========================== */}
      <section className="sv-strip">
        <div className="sv-container sv-strip-grid">
          <div className="sv-strip-item">
            <i className="bi bi-globe-africa" />
            <div>
              <strong>National reach</strong>
              <span>Field teams across all 28 districts</span>
            </div>
          </div>
          <div className="sv-strip-item">
            <i className="bi bi-people" />
            <div>
              <strong>Local expertise</strong>
              <span>Skilled Malawian researchers</span>
            </div>
          </div>
          <div className="sv-strip-item">
            <i className="bi bi-shield-check" />
            <div>
              <strong>Ethical &amp; rigorous</strong>
              <span>Quality checks at every stage</span>
            </div>
          </div>
          <div className="sv-strip-item">
            <i className="bi bi-graph-up-arrow" />
            <div>
              <strong>Evidence-led</strong>
              <span>Insight that informs action</span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================= SERVICES ============================= */}
      <section id="services-list" className="sv-section sv-services">
        <div className="sv-container">
          <div className="sv-section-head">
            <span className="sv-eyebrow">OUR SERVICES</span>
            <h2 className="sv-h2">
              Capabilities across the <em>research cycle.</em>
            </h2>
            <p className="sv-lead">
              From study design and fieldwork to analysis and reporting — a
              connected range of services to help you generate, understand and
              use reliable evidence.
            </p>
          </div>

          {/* Category filters */}
          <div
            className="sv-filters"
            role="tablist"
            aria-label="Filter services by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveCategory === "all"}
              className={`sv-filter ${
                effectiveCategory === "all" ? "is-active" : ""
              }`}
              onClick={() => setActiveCategory("all")}
            >
              All services
              <span className="sv-filter-count">{orderedServices.length}</span>
            </button>

            {categories.map((cat) => (
              <button
                type="button"
                role="tab"
                key={cat}
                aria-selected={effectiveCategory === cat}
                className={`sv-filter ${
                  effectiveCategory === cat ? "is-active" : ""
                }`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
                <span className="sv-filter-count">
                  {categoryCounts.get(cat) || 0}
                </span>
              </button>
            ))}
          </div>

          {/* Grid */}
          {visibleServices.length > 0 ? (
            <div className="sv-grid">
              {visibleServices.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          ) : (
            <div className="sv-empty">
              No services found in this category yet.
            </div>
          )}
        </div>
      </section>

      {/* ======================== STUDY TYPES =========================== */}
      <section id="study-types" className="sv-section sv-study-types">
        <div className="sv-container">
          <div className="sv-section-head">
            <span className="sv-eyebrow">TYPES OF STUDIES</span>
            <h2 className="sv-h2">
              We design and deliver <em>every kind of study.</em>
            </h2>
            <p className="sv-lead">
              Longitudinal, qualitative, quantitative and beyond — matched to
              your research question, timeline and budget.
            </p>
          </div>

          <div className="sv-types-grid">
            {STUDY_TYPES.map((type, index) => (
              <article className="sv-type-card" key={type.title}>
                <div className="sv-type-top">
                  <span className="sv-type-num">0{index + 1}</span>
                  <span className="sv-type-icon" aria-hidden="true">
                    <i className={`bi ${type.icon}`} />
                  </span>
                </div>

                <h3>{type.title}</h3>
                <p>{type.text}</p>

                <ul>
                  {type.points.map((point) => (
                    <li key={point}>
                      <i className="bi bi-dot" aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="sv-types-foot">
            <strong>Also delivered:</strong> case studies · desk &amp; evidence
            reviews · secondary data analysis (DHS, MICS) · KAP studies · rapid
            needs assessments
          </div>
        </div>
      </section>

      {/* ========================== PROCESS ============================= */}
      <section className="sv-section sv-process">
        <div className="sv-container">
          <div className="sv-section-head">
            <span className="sv-eyebrow">HOW WE DELIVER</span>
            <h2 className="sv-h2">
              From question to <em>credible evidence.</em>
            </h2>
            <p className="sv-lead">
              A clear, quality-focused process that keeps ethics and
              communication at the centre of every assignment.
            </p>
          </div>

          <div className="sv-process-grid">
            {PROCESS_STEPS.map((step, index) => (
              <div className="sv-process-card" key={step.title}>
                <span className="sv-process-num">
                  STEP {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================= WHY WORK WITH US ===================== */}
      <section className="sv-section sv-why">
        <div className="sv-container sv-why-grid">
          <div>
            <span className="sv-eyebrow">WHY WORK WITH US</span>
            <h2 className="sv-h2">
              Evidence you can <em>trust and use.</em>
            </h2>
            <p className="sv-lead">
              Every engagement is grounded in ethical practice, transparent
              methods and close collaboration with your team.
            </p>
          </div>

          <ul className="sv-expectations">
            {EXPECTATIONS.map((item) => (
              <li key={item}>
                <i className="bi bi-check2-circle" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============================ CTA =============================== */}
      <section className="sv-cta">
        <div className="sv-container sv-cta-inner">
          <div>
            <span className="sv-cta-eyebrow">LET&apos;S TALK</span>
            <h2>
              Have a study in mind?
              <br />
              <em>Let&apos;s design the evidence.</em>
            </h2>
            <p>
              Tell us about your research question, evaluation need or training
              plan — we&apos;ll help shape the right approach.
            </p>
          </div>

          <div className="sv-cta-actions">
            <Link href={ROUTES.contact} className="sv-btn-primary">
              Start a conversation
              <i className="bi bi-arrow-up-right" />
            </Link>
            <Link href={ROUTES.projects} className="sv-btn-ghost">
              See our projects
              <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </section>

      <style dangerouslySetInnerHTML={{ __html: SERVICES_CSS }} />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* CSS — logo-derived palette, modern card system                     */
/* ------------------------------------------------------------------ */

const SERVICES_CSS = `
.sv-page {
  --sv-paper: #F6FAFE;
  --sv-white: #FFFFFF;
  --sv-ink: #0B1B30;
  --sv-ink-soft: #2A3C54;
  --sv-mute: #5A6B82;
  --sv-navy: #07182E;
  --sv-navy-2: #0A2444;
  --sv-blue: #1E7AD1;
  --sv-blue-deep: #0E5AA7;
  --sv-sky: #6FC3F0;
  --sv-red: #E31E24;
  --sv-red-dark: #B3121B;
  --sv-green: #7AC143;
  --sv-line: rgba(7, 24, 46, 0.12);
  --sv-line-soft: rgba(7, 24, 46, 0.07);
  --sv-tint: #EAF2FB;

  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--sv-ink);
  background: var(--sv-paper);
  overflow-x: hidden;
  line-height: 1.65;
  color-scheme: light;
}
.sv-page *,
.sv-page *::before,
.sv-page *::after { box-sizing: border-box; }
.sv-page img { max-width: 100%; display: block; }
.sv-page a { text-decoration: none; }

/* Container — matches site header */
.sv-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .sv-container { max-width: 540px; } }
@media (min-width: 768px)  { .sv-container { max-width: 720px; } }
@media (min-width: 992px)  { .sv-container { max-width: 960px; } }
@media (min-width: 1200px) { .sv-container { max-width: 1140px; } }
@media (min-width: 1400px) { .sv-container { max-width: 1320px; } }

/* Sections */
.sv-section {
  position: relative;
  padding: clamp(3.5rem, 6.5vw, 6rem) 0;
}

.sv-section-head {
  max-width: 720px;
  margin: 0 0 clamp(1.75rem, 3vw, 2.5rem);
}
.sv-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 0.85rem;
  color: var(--sv-red);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.sv-eyebrow::before {
  content: "";
  width: 20px;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, var(--sv-red), var(--sv-blue));
}
.sv-h2 {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.9rem, 3.4vw, 2.85rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.12;
  color: var(--sv-navy);
}
.sv-h2 em { font-style: normal; color: var(--sv-red); }
.sv-lead {
  margin: 0.9rem 0 0;
  max-width: 640px;
  color: var(--sv-mute);
  font-size: 0.95rem;
  line-height: 1.8;
}

/* Hero button variants (rendered inside PageHero) */
.sv-btn-invert,
.sv-btn-invert-outline {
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
    color 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.sv-btn-invert i,
.sv-btn-invert-outline i { font-size: 0.95rem; }
.sv-btn-invert {
  background: #FFFFFF;
  color: var(--sv-navy);
  border: 1px solid #FFFFFF;
  box-shadow: 0 14px 30px -16px rgba(0, 0, 0, 0.45);
}
.sv-btn-invert:hover {
  background: transparent;
  color: #FFFFFF;
  transform: translateY(-2px);
}
.sv-btn-invert-outline {
  background: rgba(255, 255, 255, 0.08);
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.42);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}
.sv-btn-invert-outline:hover {
  background: var(--sv-sky);
  color: var(--sv-navy);
  border-color: var(--sv-sky);
  transform: translateY(-2px);
}

/* Strip */
.sv-strip {
  position: relative;
  z-index: 2;
  background: var(--sv-white);
  border-bottom: 1px solid var(--sv-line);
  box-shadow: 0 18px 40px -30px rgba(7, 24, 46, 0.35);
}
.sv-strip-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.25rem;
  padding-top: 1.4rem;
  padding-bottom: 1.4rem;
}
.sv-strip-item {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}
.sv-strip-item > i {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  border-radius: 12px;
  background: linear-gradient(135deg, #E8F3FF, #F0FAE9);
  color: var(--sv-blue);
  font-size: 1.1rem;
}
.sv-strip-item div { display: flex; flex-direction: column; }
.sv-strip-item strong {
  color: var(--sv-navy);
  font-size: 0.84rem;
  font-weight: 700;
}
.sv-strip-item span {
  color: var(--sv-mute);
  font-size: 0.72rem;
}

/* Services section */
.sv-services { background: var(--sv-paper); }

/* Filters */
.sv-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.75rem;
}
.sv-filter {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.55rem 0.95rem;
  border-radius: 999px;
  border: 1px solid var(--sv-line);
  background: var(--sv-white);
  color: var(--sv-ink-soft);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease,
    border-color 0.15s ease, transform 0.15s ease;
  white-space: nowrap;
}
.sv-filter:hover {
  border-color: rgba(30, 122, 209, 0.4);
  color: var(--sv-navy);
  transform: translateY(-1px);
}
.sv-filter.is-active {
  background: var(--sv-navy);
  border-color: var(--sv-navy);
  color: #FFFFFF;
}
.sv-filter-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(7, 24, 46, 0.08);
  color: inherit;
  font-size: 0.66rem;
  font-weight: 800;
}
.sv-filter.is-active .sv-filter-count {
  background: rgba(255, 255, 255, 0.18);
}

/* Grid */
.sv-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
  align-items: stretch;
}

/* Card */
.sv-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border-radius: 20px;
  border: 1px solid var(--sv-line);
  background: var(--sv-white);
  box-shadow: 0 16px 38px -28px rgba(7, 24, 46, 0.5);
  transition: transform 0.3s ease, box-shadow 0.3s ease,
    border-color 0.3s ease;
}
.sv-card:hover {
  transform: translateY(-6px);
  border-color: rgba(30, 122, 209, 0.3);
  box-shadow: 0 28px 54px -30px rgba(7, 24, 46, 0.55);
}

.sv-card-media {
  position: relative;
  height: 190px;
  flex: 0 0 190px;
  overflow: hidden;
  background: var(--sv-tint);
}
.sv-card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.55s ease;
}
.sv-card:hover .sv-card-media img { transform: scale(1.06); }

.sv-card-fallback {
  display: grid;
  place-items: center;
  height: 100%;
  background:
    radial-gradient(320px 180px at 85% 0%, rgba(30, 122, 209, 0.25), transparent 65%),
    radial-gradient(280px 180px at 0% 100%, rgba(122, 193, 67, 0.18), transparent 60%),
    linear-gradient(135deg, #E8F3FF, #F2FAEB);
  color: var(--sv-blue);
  font-size: 2.4rem;
}

.sv-chip {
  position: absolute;
  left: 12px;
  bottom: 12px;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: rgba(7, 24, 46, 0.86);
  color: #FFFFFF;
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}
.sv-featured {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 0.32rem 0.65rem;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--sv-red), var(--sv-red-dark));
  color: #FFFFFF;
  font-size: 0.56rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 10px 20px -10px rgba(227, 30, 36, 0.8);
}

.sv-card-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 1.25rem 1.3rem 1.3rem;
}
.sv-card-head {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 0.65rem;
}
.sv-card-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  border-radius: 11px;
  background: linear-gradient(135deg, var(--sv-blue), var(--sv-blue-deep));
  color: #FFFFFF;
  font-size: 1.05rem;
  box-shadow: 0 10px 20px -12px rgba(30, 122, 209, 0.75);
}
.sv-card-head h3 {
  margin: 0.15rem 0 0;
  color: var(--sv-navy);
  font-size: 1.02rem;
  font-weight: 800;
  line-height: 1.35;
}

/* Summary — FULL TEXT, never truncated */
.sv-card-summary {
  margin: 0 0 0.95rem;
  color: var(--sv-ink-soft);
  font-size: 0.86rem;
  line-height: 1.72;
  white-space: pre-line;
}

/* Show more / Show less toggle */
.sv-card-desc-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  align-self: flex-start;
  margin: 0 0 0.9rem;
  padding: 0.42rem 0.85rem;
  border-radius: 999px;
  border: 1px solid var(--sv-line);
  background: var(--sv-paper);
  color: var(--sv-blue-deep);
  font-size: 0.74rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease,
    color 0.15s ease, transform 0.15s ease;
}
.sv-card-desc-toggle i {
  font-size: 0.82rem;
  transition: transform 0.2s ease;
}
.sv-card-desc-toggle:hover {
  background: var(--sv-blue);
  border-color: var(--sv-blue);
  color: #FFFFFF;
  transform: translateY(-1px);
}
.sv-card-desc-toggle[aria-expanded="true"] {
  background: var(--sv-navy);
  border-color: var(--sv-navy);
  color: #FFFFFF;
}
.sv-card-desc-toggle[aria-expanded="true"] i {
  transform: rotate(180deg);
}

/* Expanded full description */
.sv-card-description {
  margin: 0 0 1rem;
  padding: 0.9rem 1rem;
  border-radius: 12px;
  border: 1px solid var(--sv-line-soft);
  border-left: 3px solid var(--sv-blue);
  background: var(--sv-paper);
  color: var(--sv-ink-soft);
  font-size: 0.82rem;
  line-height: 1.78;
  white-space: pre-line;
  animation: svDescIn 0.25s ease both;
}
@keyframes svDescIn {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: none; }
}

.sv-features {
  list-style: none;
  margin: 0 0 1rem;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}
.sv-features li {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  color: var(--sv-ink-soft);
  font-size: 0.78rem;
  line-height: 1.5;
}
.sv-features i {
  color: var(--sv-green);
  font-size: 0.82rem;
  margin-top: 0.16rem;
  flex-shrink: 0;
}

.sv-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 1rem;
}
.sv-tags span {
  display: inline-flex;
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--sv-line-soft);
  background: var(--sv-paper);
  color: var(--sv-blue-deep);
  font-size: 0.64rem;
  font-weight: 600;
}

.sv-card-foot {
  margin-top: auto;
  padding-top: 0.85rem;
  border-top: 1px solid var(--sv-line-soft);
}
.sv-card-link {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--sv-blue);
  font-size: 0.76rem;
  font-weight: 800;
  transition: color 0.15s ease;
}
.sv-card-link i {
  font-size: 0.9rem;
  transition: transform 0.18s ease;
}
.sv-card-link:hover { color: var(--sv-red); }
.sv-card-link:hover i { transform: translate(3px, -3px); }

.sv-empty {
  padding: 2.5rem;
  border-radius: 18px;
  border: 1px dashed var(--sv-line);
  background: var(--sv-white);
  color: var(--sv-mute);
  text-align: center;
  font-size: 0.9rem;
}

/* Study types */
.sv-study-types {
  background:
    radial-gradient(720px 360px at 92% 0%, rgba(30, 122, 209, 0.08), transparent 60%),
    radial-gradient(560px 300px at 0% 100%, rgba(122, 193, 67, 0.08), transparent 60%),
    linear-gradient(180deg, #EFF5FD 0%, var(--sv-tint) 100%);
  border-top: 1px solid var(--sv-line-soft);
  border-bottom: 1px solid var(--sv-line-soft);
}
.sv-types-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}
.sv-type-card {
  position: relative;
  overflow: hidden;
  padding: 1.6rem 1.5rem;
  border-radius: 20px;
  border: 1px solid var(--sv-line);
  background: var(--sv-white);
  box-shadow: 0 16px 38px -30px rgba(7, 24, 46, 0.5);
  transition: transform 0.28s ease, box-shadow 0.28s ease,
    border-color 0.28s ease;
}
.sv-type-card:hover {
  transform: translateY(-4px);
  border-color: rgba(30, 122, 209, 0.3);
  box-shadow: 0 26px 50px -30px rgba(7, 24, 46, 0.55);
}
.sv-type-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}
.sv-type-num {
  font-family: "Sora", "Inter", sans-serif;
  font-size: 1.1rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--sv-red);
}
.sv-type-card:nth-child(2) .sv-type-num { color: var(--sv-blue); }
.sv-type-card:nth-child(3) .sv-type-num { color: #4F8A1F; }
.sv-type-card:nth-child(4) .sv-type-num { color: var(--sv-navy); }

.sv-type-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 13px;
  color: #FFFFFF;
  font-size: 1.15rem;
  box-shadow: 0 12px 22px -14px rgba(7, 24, 46, 0.6);
}
.sv-type-card:nth-child(1) .sv-type-icon {
  background: linear-gradient(135deg, #E31E24, #B3121B);
}
.sv-type-card:nth-child(2) .sv-type-icon {
  background: linear-gradient(135deg, #1E7AD1, #0E5AA7);
}
.sv-type-card:nth-child(3) .sv-type-icon {
  background: linear-gradient(135deg, #7AC143, #4F8A1F);
}
.sv-type-card:nth-child(4) .sv-type-icon {
  background: linear-gradient(135deg, #07182E, #0D2E55);
}

.sv-type-card h3 {
  margin: 0 0 0.5rem;
  font-family: "Sora", "Inter", sans-serif;
  color: var(--sv-navy);
  font-size: clamp(1.05rem, 1.6vw, 1.25rem);
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.3;
}
.sv-type-card > p {
  margin: 0 0 0.95rem;
  color: var(--sv-mute);
  font-size: 0.86rem;
  line-height: 1.72;
  max-width: 56ch;
}
.sv-type-card ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.sv-type-card li {
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  color: var(--sv-ink-soft);
  font-size: 0.8rem;
  line-height: 1.55;
}
.sv-type-card li i {
  color: var(--sv-blue);
  font-size: 1.1rem;
  line-height: 1;
  margin-top: 0.15rem;
  flex-shrink: 0;
}
.sv-types-foot {
  margin-top: 1.5rem;
  padding: 0.95rem 1.15rem;
  border-radius: 12px;
  border: 1px solid rgba(30, 122, 209, 0.18);
  background: rgba(255, 255, 255, 0.75);
  color: var(--sv-ink-soft);
  font-size: 0.8rem;
  line-height: 1.65;
}
.sv-types-foot strong {
  color: var(--sv-navy);
  font-weight: 800;
}

/* Process */
.sv-process { background: var(--sv-white); }
.sv-process-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.1rem;
}
.sv-process-card {
  position: relative;
  padding: 1.5rem 1.35rem;
  border-radius: 18px;
  border: 1px solid var(--sv-line);
  background: var(--sv-paper);
  transition: transform 0.25s ease, background 0.25s ease,
    box-shadow 0.25s ease;
}
.sv-process-card:hover {
  transform: translateY(-4px);
  background: var(--sv-white);
  box-shadow: 0 22px 44px -30px rgba(7, 24, 46, 0.5);
}
.sv-process-num {
  display: inline-block;
  margin-bottom: 0.6rem;
  color: var(--sv-blue);
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.sv-process-card h3 {
  margin: 0 0 0.35rem;
  font-family: "Sora", "Inter", sans-serif;
  color: var(--sv-navy);
  font-size: 1.02rem;
  font-weight: 800;
  line-height: 1.3;
}
.sv-process-card p {
  margin: 0;
  color: var(--sv-mute);
  font-size: 0.8rem;
  line-height: 1.68;
}

/* Why */
.sv-why {
  background: var(--sv-paper);
  border-top: 1px solid var(--sv-line-soft);
}
.sv-why-grid {
  display: grid;
  grid-template-columns: 1fr 1.05fr;
  gap: clamp(1.75rem, 4vw, 3.5rem);
  align-items: start;
}
.sv-expectations {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}
.sv-expectations li {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.95rem 1rem;
  border-radius: 14px;
  border: 1px solid var(--sv-line);
  background: var(--sv-white);
  color: var(--sv-ink-soft);
  font-size: 0.82rem;
  line-height: 1.55;
  box-shadow: 0 12px 28px -24px rgba(7, 24, 46, 0.45);
}
.sv-expectations i {
  color: var(--sv-green);
  font-size: 0.95rem;
  margin-top: 0.1rem;
  flex-shrink: 0;
}

/* CTA */
.sv-cta {
  position: relative;
  overflow: hidden;
  padding: clamp(3rem, 5.5vw, 4.5rem) 0;
  background:
    radial-gradient(680px 360px at 90% 0%, rgba(227, 30, 36, 0.08), transparent 60%),
    radial-gradient(560px 300px at 0% 100%, rgba(30, 122, 209, 0.10), transparent 60%),
    radial-gradient(420px 240px at 100% 100%, rgba(122, 193, 67, 0.10), transparent 65%),
    linear-gradient(135deg, #FFFFFF 0%, #EFF5FD 100%);
  border-top: 1px solid var(--sv-line-soft);
}
.sv-cta-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  flex-wrap: wrap;
}
.sv-cta-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 0.8rem;
  color: var(--sv-red);
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.sv-cta-eyebrow::before {
  content: "";
  width: 22px;
  height: 2px;
  background: var(--sv-red);
}
.sv-cta h2 {
  margin: 0 0 0.75rem;
  font-family: "Sora", "Inter", sans-serif;
  color: var(--sv-navy);
  font-size: clamp(1.8rem, 3.5vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.12;
}
.sv-cta h2 em { font-style: normal; color: var(--sv-red); }
.sv-cta p {
  margin: 0;
  max-width: 52ch;
  color: var(--sv-ink-soft);
  font-size: 0.9rem;
  line-height: 1.8;
}
.sv-cta-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.7rem;
}
.sv-btn-primary,
.sv-btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  height: 3.1rem;
  padding: 0 1.5rem;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 0.84rem;
  font-weight: 700;
  transition: transform 0.18s ease, background 0.18s ease,
    color 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.sv-btn-primary i,
.sv-btn-ghost i { font-size: 0.95rem; }
.sv-btn-primary {
  background: linear-gradient(135deg, var(--sv-red), var(--sv-red-dark));
  color: #FFFFFF;
  box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.7);
}
.sv-btn-primary:hover {
  color: #FFFFFF;
  transform: translateY(-2px);
  box-shadow: 0 22px 40px -16px rgba(227, 30, 36, 0.8);
}
.sv-btn-ghost {
  background: var(--sv-white);
  color: var(--sv-navy);
  border-color: var(--sv-line);
}
.sv-btn-ghost:hover {
  background: var(--sv-navy);
  border-color: var(--sv-navy);
  color: #FFFFFF;
  transform: translateY(-2px);
}

/* Responsive */
@media (max-width: 1199px) {
  .sv-strip-grid { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 991px) {
  .sv-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sv-process-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sv-why-grid { grid-template-columns: 1fr; }
  .sv-filters {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 0.35rem;
    scrollbar-width: none;
  }
  .sv-filters::-webkit-scrollbar { display: none; }
}

@media (max-width: 767px) {
  .sv-types-grid { grid-template-columns: 1fr; }
  .sv-expectations { grid-template-columns: 1fr; }
  .sv-cta-inner { flex-direction: column; align-items: flex-start; }
  .sv-cta-actions { width: 100%; }
  .sv-btn-primary,
  .sv-btn-ghost { width: 100%; }
}

@media (max-width: 576px) {
  .sv-grid { grid-template-columns: 1fr; }
  .sv-process-grid { grid-template-columns: 1fr; }
  .sv-strip-grid { grid-template-columns: 1fr; }
  .sv-card-media { height: 170px; flex-basis: 170px; }
}

@media (prefers-reduced-motion: reduce) {
  .sv-page *,
  .sv-page *::before,
  .sv-page *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;