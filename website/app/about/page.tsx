"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  services: "/services",
  contact: "/contact",
  team: "/team",
  projects: "/research-projects",
  publications: "/publications",
  partners: "/partners",
} as const;

/* Rotating image sets */
const HERO_FALLBACKS = [IMG.teamGroup, IMG.teamWorking, IMG.fieldTeam];
const VALUES_IMAGES = [IMG.teamWorking, IMG.teamGroup, IMG.dashboardReview];
const EVIDENCE_IMAGES = [IMG.dataToEvidence, IMG.poster, IMG.dashboardReview];
const CONTACT_IMAGES = [IMG.fieldTeam, IMG.analyticsDesk, IMG.surveyCto];

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type StatItem = { value: string; label: string };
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

/* ------------------------------------------------------------------ */
/* Fallback content                                                   */
/* ------------------------------------------------------------------ */

const FALLBACK_ABOUT: AboutData = {
  hero_title: "Building The Future Through Research & Knowledge",
  hero_subtitle:
    "Invest in Knowledge (IKI) is a locally registered non-profit research organization dedicated to building local research capacity of young Malawians while advancing integrated data collection and management solutions.",
  hero_image: IMG.teamGroup,
  introduction:
    "Invest in Knowledge (IKI) is a locally registered non-profit research organization dedicated to building local research capacity of young Malawians while advancing integrated data collection and management solutions. Our staff has unique diverse capabilities and includes experts in research and data management who have managed projects in the fields of education, public health, social science, nutrition, agriculture, economics and environment.",
  mission:
    "To develop and conduct high quality research that responds to existing and emerging social, economic and health challenges while adhering to research's ethical standards and integrity in partnership with national and international stakeholders.",
  vision:
    "To be a leading research institution in Malawi and in the Sub-Saharan region.",
  values: [
    { title: "Integrity", description: "We uphold the highest ethical standards in every study and partnership." },
    { title: "Respect", description: "We value people, communities, and the diverse perspectives they bring." },
    { title: "Good Communication", description: "We keep stakeholders informed with clear, timely, and honest updates." },
    { title: "Quality", description: "We deliver rigorous, reliable, and actionable evidence." },
    { title: "Creativity", description: "We find practical, innovative solutions to complex research challenges." },
    { title: "Honesty", description: "We are transparent about our methods, findings, and limitations." },
  ],
  story:
    "With over 20 years of experience, Invest in Knowledge has grown into a nationally recognized research organization delivering high-quality data collection, management, analysis, and capacity-building services across Malawi.",
  founded_year: 2004,
  stats: [
    { value: "20+", label: "Years of experience" },
    { value: "500+", label: "Projects delivered" },
    { value: "1,000+", label: "Field staff engaged" },
    { value: "28", label: "Districts covered" },
  ],
  location: "P.O. Box 506, Mulima Building, Zomba, Malawi",
  email: "admin@investinknowledge.mw",
  phone:
    "+265 111 265 233 / +265 111 625 848 / +265 999 875 361 / +265 888 370 081",
  facebook_url: "",
  linkedin_url: "",
  x_url: "",
  instagram_url: "",
};

const FALLBACK_SERVICES: Service[] = [
  { id: -1, title: "Research Design & Methodology", summary: "We develop clear, effective study frameworks tailored to meet project objectives.", description: "" },
  { id: -2, title: "Data Collection", summary: "Reliable field data collection using trained enumerators through both digital and paper-based tools.", description: "" },
  { id: -3, title: "Data Management", summary: "Secure data entry, cleaning, and processing to ensure accuracy and consistency.", description: "" },
  { id: -4, title: "Data Analysis & Reporting", summary: "Turning raw data into meaningful insights through statistical analysis and clear reports.", description: "" },
  { id: -5, title: "Capacity Building & Training", summary: "Training programs in research methods, data tools, and field operations for individuals and institutions.", description: "" },
  { id: -6, title: "Monitoring & Evaluation (M&E)", summary: "Assessing project performance and impact to support informed decision-making.", description: "" },
];

const FALLBACK_PARTNERS: Partner[] = [
  { id: -1, name: "World Bank", logo: null, websiteUrl: "" },
  { id: -2, name: "USAID", logo: null, websiteUrl: "" },
  { id: -3, name: "Ministry of Education", logo: null, websiteUrl: "" },
  { id: -4, name: "National AIDS Commission", logo: null, websiteUrl: "" },
  { id: -5, name: "Concern Worldwide", logo: null, websiteUrl: "" },
  { id: -6, name: "Abt Associates", logo: null, websiteUrl: "" },
];

const APPROACH_STEPS = [
  { title: "Design", text: "We shape clear study frameworks, sampling strategies, and tools that answer the right questions." },
  { title: "Collect", text: "Trained enumerators gather reliable data in every district and local language, using digital and paper tools." },
  { title: "Manage", text: "Secure entry, cleaning, and processing ensure accuracy, consistency, and audit-ready datasets." },
  { title: "Analyse & Report", text: "We turn data into credible insights, reports, and recommendations that inform decisions and policy." },
];

const EXTRA_SERVICES = [
  { title: "Research Consultancy", desc: "Qualitative & quantitative data collection, electronic scripting, analysis, cleaning, transcription & translation." },
  { title: "Tablets Hire", desc: "Reliable CAPI devices and field-ready tablets for digital data collection." },
  { title: "Capacity Building", desc: "Scholarships, M&E trainings, and proposal development support." },
  { title: "Car Hire", desc: "Field transport support for research teams across all 28 districts." },
  { title: "Printing Services", desc: "Professional printing and documentation for research outputs." },
];

const CHAPTERS = [
  { id: "story", num: "01", label: "Story" },
  { id: "mission", num: "02", label: "Mission & Vision" },
  { id: "values", num: "03", label: "Values" },
  { id: "evidence", num: "04", label: "Slogan" },
  { id: "track", num: "05", label: "Track Record" },
  { id: "services", num: "06", label: "Services" },
  { id: "approach", num: "07", label: "Approach" },
  { id: "partners", num: "08", label: "Partners" },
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
function stripHtml(input: string): string {
  return String(input)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}
function cleanText(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    const cleaned = stripHtml(value);
    if (cleaned) return cleaned;
  }
  return fallback;
}
function normalizeValues(raw: unknown): AboutValue[] {
  if (!Array.isArray(raw)) return [];
  const out: AboutValue[] = [];
  for (const item of raw) {
    const r = recordOf(item);
    const title = cleanText(r.title ?? r.name, "");
    const description = cleanText(r.description ?? r.text ?? r.summary, "");
    if (title && description) out.push({ title, description });
  }
  return out;
}
function normalizeStats(raw: unknown): StatItem[] {
  if (!Array.isArray(raw)) return [];
  const out: StatItem[] = [];
  for (const item of raw) {
    const r = recordOf(item);
    const value = str(r.value ?? r.number ?? "");
    const label = cleanText(r.label ?? r.title, "");
    if (value && label) out.push({ value, label });
  }
  return out;
}
function parseAboutPayload(raw: unknown): Partial<AboutData> {
  let data = recordOf(raw);
  const nested = recordOf(data.about);
  if (Object.keys(nested).length > 0) data = { ...data, ...nested };

  const foundedRaw = data.founded_year;
  const founded =
    typeof foundedRaw === "number"
      ? foundedRaw
      : typeof foundedRaw === "string" && foundedRaw.trim()
      ? Number(foundedRaw)
      : null;

  const heroImage = str(data.hero_image ?? data.heroImage);

  return {
    hero_title: cleanText(data.hero_title, ""),
    hero_subtitle: cleanText(data.hero_subtitle, ""),
    hero_image: heroImage || null,
    introduction: cleanText(data.introduction ?? data.intro ?? data.description, ""),
    mission: cleanText(data.mission ?? data.our_mission, ""),
    vision: cleanText(data.vision ?? data.our_vision, ""),
    values: normalizeValues(data.values),
    story: cleanText(data.story ?? data.our_story, ""),
    founded_year: founded && Number.isFinite(founded) ? founded : null,
    stats: normalizeStats(data.stats),
    location: cleanText(data.location ?? data.address, ""),
    email: cleanText(data.email ?? data.contact_email, ""),
    phone: cleanText(data.phone ?? data.phone_number, ""),
    facebook_url: str(data.facebook_url),
    linkedin_url: str(data.linkedin_url),
    x_url: str(data.x_url),
    instagram_url: str(data.instagram_url),
  };
}
function transformService(s: BackendService): Service {
  return {
    id: s.id,
    title: s.title || "Research service",
    summary: s.summary || "",
    description: s.description || "",
  };
}
function transformPartner(p: BackendPartner): Partner {
  return {
    id: p.id,
    name: p.name || "Partner",
    logo: p.logo ? mediaUrl(p.logo) : null,
    websiteUrl: p.website_url || "",
  };
}

/* ------------------------------------------------------------------ */
/* Animated counter                                                   */
/* ------------------------------------------------------------------ */

type ParsedStat = { numeric: number; suffix: string; commas: boolean };

function parseStat(raw: string): ParsedStat | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const match = /^([\d.,]+)([\s\S]*)$/.exec(text);
  if (!match) return null;
  const numeric = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(numeric)) return null;
  return { numeric, suffix: match[2] || "", commas: match[1].includes(",") };
}

function StatCounter({ value }: { value: string }) {
  const parsed = useMemo(() => parseStat(value), [value]);
  const nodeRef = useRef<HTMLSpanElement | null>(null);
  const [animated, setAnimated] = useState<string | null>(null);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node || !parsed) return;
    if (typeof window === "undefined") return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const format = (n: number) => {
      const rounded = Math.round(n);
      const body = parsed.commas
        ? rounded.toLocaleString("en-US")
        : String(rounded);
      return `${body}${parsed.suffix}`;
    };

    let frame = 0;
    let started = false;

    const run = () => {
      if (started) return;
      started = true;
      const duration = 1600;
      const startTime = performance.now();

      const tick = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        if (progress < 1) {
          setAnimated(format(parsed.numeric * eased));
          frame = window.requestAnimationFrame(tick);
        } else {
          setAnimated(value);
        }
      };
      frame = window.requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === "undefined") {
      frame = window.requestAnimationFrame(run);
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            run();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.4 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [parsed, value]);

  return <span ref={nodeRef}>{animated ?? value}</span>;
}

/* ------------------------------------------------------------------ */
/* Rotating background (crossfade)                                    */
/* ------------------------------------------------------------------ */

function RotatingBackground({
  images,
  interval = 6500,
}: {
  images: string[];
  interval?: number;
}) {
  const list = useMemo(() => images.filter(Boolean), [images]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (list.length < 2) return;
    if (typeof window === "undefined") return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % list.length);
    }, interval);
    return () => window.clearInterval(timer);
  }, [list.length, interval]);

  if (list.length === 0) return null;
  const currentIndex = list.length ? index % list.length : 0;

  return (
    <>
      {list.map((src, i) => (
        <div
          key={`${src}-${i}`}
          className="ab-rot-bg"
          style={{
            backgroundImage: `url("${src}")`,
            opacity: i === currentIndex ? 1 : 0,
          }}
          aria-hidden="true"
        />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Partner item                                                       */
/* ------------------------------------------------------------------ */

function PartnerItem({ partner }: { partner: Partner }) {
  const content = partner.logo ? (
    <img src={partner.logo} alt={partner.name} loading="lazy" />
  ) : (
    <span>{partner.name}</span>
  );

  if (partner.websiteUrl) {
    return (
      <a
        href={partner.websiteUrl}
        target="_blank"
        rel="noreferrer"
        className="ab-partner"
      >
        {content}
      </a>
    );
  }
  return <div className="ab-partner">{content}</div>;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function AboutPage() {
  const [about, setAbout] = useState<AboutData>(FALLBACK_ABOUT);
  const [services, setServices] = useState<Service[]>(FALLBACK_SERVICES);
  const [partners, setPartners] = useState<Partner[]>(FALLBACK_PARTNERS);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const raw: unknown = await apiFetch("/api/public/about/");
        if (!cancelled && raw) {
          const parsed = parseAboutPayload(raw);
          setAbout((prev) => ({
            ...prev,
            ...parsed,
            hero_title: parsed.hero_title || prev.hero_title,
            hero_subtitle: parsed.hero_subtitle || prev.hero_subtitle,
            introduction: parsed.introduction || prev.introduction,
            mission: parsed.mission || prev.mission,
            vision: parsed.vision || prev.vision,
            story: parsed.story || prev.story,
            location: parsed.location || prev.location,
            email: parsed.email || prev.email,
            phone: parsed.phone || prev.phone,
            values: parsed.values && parsed.values.length ? parsed.values : prev.values,
            stats: parsed.stats && parsed.stats.length ? parsed.stats : prev.stats,
          }));
        }
      } catch { /* keep fallback */ }

      try {
        const raw: unknown = await apiFetch("/api/public/services/");
        if (!cancelled && Array.isArray(raw) && raw.length > 0) {
          setServices((raw as BackendService[]).map(transformService));
        }
      } catch { /* keep fallback */ }

      try {
        const raw: unknown = await apiFetch("/api/public/partners/");
        if (!cancelled && Array.isArray(raw) && raw.length > 0) {
          setPartners((raw as BackendPartner[]).map(transformPartner));
        }
      } catch { /* keep fallback */ }
    })();

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.querySelectorAll(".ab-page .reveal").forEach((el) => el.classList.add("in"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );

    document.querySelectorAll(".ab-page .reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const values = about.values?.length ? about.values : FALLBACK_ABOUT.values;
  const stats = about.stats?.length ? about.stats : FALLBACK_ABOUT.stats;

  const missionText = about.mission || FALLBACK_ABOUT.mission;
  const visionText = about.vision || FALLBACK_ABOUT.vision;
  const introText = about.introduction || FALLBACK_ABOUT.introduction;
  const storyText = about.story || FALLBACK_ABOUT.story;

  /* Hero rotation — API hero first, then fallbacks */
  const heroImages = useMemo(() => {
    const out: string[] = [];
    if (about.hero_image) {
      const url = mediaUrl(about.hero_image);
      if (url) out.push(url);
    }
    for (const f of HERO_FALLBACKS) {
      if (!out.includes(f)) out.push(f);
    }
    return out;
  }, [about.hero_image]);

  const socials = [
    { url: about.facebook_url, icon: "bi-facebook", label: "Facebook" },
    { url: about.linkedin_url, icon: "bi-linkedin", label: "LinkedIn" },
    { url: about.x_url, icon: "bi-twitter-x", label: "X" },
    { url: about.instagram_url, icon: "bi-instagram", label: "Instagram" },
  ].filter((s) => Boolean(s.url));

  const useMarquee = partners.length > 5;
  const marqueeList = useMarquee ? [...partners, ...partners] : partners;

  return (
    <main className="ab-page">
      {/* ============================= HERO ============================= */}
      <PageHero
        badge="About Us"
        title={about.hero_title || "Building The Future Through Research & Knowledge"}
        subtitle={
          about.hero_subtitle ||
          "Invest in Knowledge (IKI) is a locally registered non-profit research organization dedicated to building local research capacity of young Malawians while advancing integrated data collection and management solutions."
        }
        images={heroImages}
        size="compact"
      >
        <Link href={ROUTES.services} className="ab-btn-invert">
          Our Services
          <i className="bi bi-arrow-up-right" />
        </Link>
        <Link href={ROUTES.contact} className="ab-btn-invert-outline">
          Get in Touch
          <i className="bi bi-arrow-right" />
        </Link>
      </PageHero>

      {/* ======================== CHAPTER STRIP ========================= */}
      <nav className="ab-chapters" aria-label="Page sections">
        <div className="ab-container ab-chapters-inner">
          {CHAPTERS.map((chapter) => (
            <a key={chapter.id} href={`#${chapter.id}`}>
              <span>{chapter.num}</span>
              {chapter.label}
            </a>
          ))}
        </div>
      </nav>

      {/* ========================= 01 — STORY =========================== */}
      <section id="story" className="ab-sec">
        <div className="ab-container">
          <div className="ab-row">
            <div className="ab-tag reveal">
              <span className="ab-tag-num">01</span>
              <span className="ab-tag-label">Our Story</span>
              <span className="ab-tag-line" />
            </div>

            <div className="reveal" style={{ transitionDelay: "80ms" }}>
              <h2 className="ab-h2">
                Proven track record <em>across sectors.</em>
              </h2>

              <p className="ab-lead">{introText}</p>
              {storyText && <p className="ab-body">{storyText}</p>}

              {about.founded_year && (
                <p className="ab-founded">
                  <i className="bi bi-calendar-check" />
                  Founded in {about.founded_year}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 02 — MISSION & VISION ===================== */}
      <section id="mission" className="ab-sec ab-sec--tint">
        <div className="ab-container">
          <div className="ab-row">
            <div className="ab-tag reveal">
              <span className="ab-tag-num">02</span>
              <span className="ab-tag-label">Mission &amp; Vision</span>
              <span className="ab-tag-line" />
            </div>

            <div className="reveal" style={{ transitionDelay: "80ms" }}>
              <h2 className="ab-h2">
                What drives us <em>forward.</em>
              </h2>

              <div className="ab-mv-grid">
                <div className="ab-mv-cell">
                  <span className="ab-mv-kicker">Mission</span>
                  <p className="ab-mv-statement">{missionText}</p>
                </div>

                <div className="ab-mv-cell">
                  <span className="ab-mv-kicker">Vision</span>
                  <p className="ab-mv-statement">{visionText}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================== 03 — VALUES =========================== */}
      {/* Blurred rotating background for texture — text stays crisp     */}
      <section id="values" className="ab-sec ab-values-section">
        <div className="ab-values-bg-layer" aria-hidden="true">
          <RotatingBackground images={VALUES_IMAGES} />
        </div>
        <div className="ab-values-shade" aria-hidden="true" />

        <div className="ab-container">
          <div className="ab-row">
            <div className="ab-tag reveal">
              <span className="ab-tag-num">03</span>
              <span className="ab-tag-label">Core Values</span>
              <span className="ab-tag-line" />
            </div>

            <div className="reveal" style={{ transitionDelay: "80ms" }}>
              <h2 className="ab-h2">
                What we <em>stand for.</em>
              </h2>

              <div className="ab-values">
                {values.map((v, i) => (
                  <div key={`${v.title}-${i}`} className="ab-value">
                    <span className="ab-value-num">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3>{v.title}</h3>
                      <p>{v.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================== 04 — DATA TO EVIDENCE =================== */}
      <section id="evidence" className="ab-sec ab-evidence ab-parallax">
        <div className="ab-evidence-bg-layer" aria-hidden="true">
          <RotatingBackground images={EVIDENCE_IMAGES} />
        </div>
        <div className="ab-evidence-shade" aria-hidden="true" />

        <div className="ab-container">
          <div className="ab-row">
            <div className="ab-tag reveal">
              <span className="ab-tag-num">04</span>
              <span className="ab-tag-label">Our Slogan</span>
              <span className="ab-tag-line" />
            </div>

            <div className="reveal" style={{ transitionDelay: "80ms" }}>
              <h2 className="ab-h2 ab-evidence-title">
                Data to <em>Evidence.</em>
              </h2>

              <div className="ab-evidence-copy">
                <p>
                  At Invest in Knowledge, our slogan{" "}
                  <strong>&quot;Data to Evidence&quot;</strong> reflects what we stand for.
                </p>
                <p>
                  We don&apos;t just collect data—data should be transformed into meaningful,
                  credible, and actionable evidence that informs decision-making, shapes
                  policies, and drives positive change.
                </p>
                <p>
                  Through rigorous research design, high-quality data collection, and
                  thorough analysis, we help organizations, governments, and development
                  partners move from assumptions to facts, and from ideas to informed action.
                </p>
                <p className="ab-evidence-emphasis">
                  Because data alone is not enough. It&apos;s what you do with it that
                  creates impact.
                </p>
              </div>

              <div className="ab-evidence-tags">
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
          </div>
        </div>
      </section>

      {/* ====================== 05 — TRACK RECORD ======================= */}
      <section id="track" className="ab-sec ab-track-sec">
        <div className="ab-container">
          <div className="ab-row">
            <div className="ab-tag reveal">
              <span className="ab-tag-num">05</span>
              <span className="ab-tag-label">Track Record</span>
              <span className="ab-tag-line" />
            </div>

            <div className="reveal" style={{ transitionDelay: "80ms" }}>
              <div className="ab-track-grid">
                {stats.map((stat, index) => (
                  <div className="ab-track-cell" key={`${stat.label}-${index}`}>
                    <strong>
                      <StatCounter key={stat.value} value={stat.value} />
                    </strong>
                    <span>{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================== 06 — SERVICES ========================= */}
      <section id="services" className="ab-sec ab-sec--white">
        <div className="ab-container">
          <div className="ab-row">
            <div className="ab-tag reveal">
              <span className="ab-tag-num">06</span>
              <span className="ab-tag-label">Services</span>
              <span className="ab-tag-line" />
            </div>

            <div className="reveal" style={{ transitionDelay: "80ms" }}>
              <h2 className="ab-h2">
                Research solutions, from <em>start to finish.</em>
              </h2>
              <p className="ab-lead">
                From study design to data analysis and reporting, all under one roof.
              </p>

              <div className="ab-services-list">
                {services.slice(0, 6).map((service, index) => (
                  <Link href={ROUTES.services} className="ab-service-row" key={service.id}>
                    <span className="ab-service-num">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="ab-service-main">
                      <h3>{service.title}</h3>
                      <p>{service.summary || service.description}</p>
                    </div>
                    <i className="bi bi-arrow-up-right ab-service-arrow" />
                  </Link>
                ))}
              </div>

              <div className="ab-extras">
                <h3 className="ab-extras-title">
                  Additional consultancy &amp; support services
                </h3>
                <div className="ab-extras-grid">
                  {EXTRA_SERVICES.map((item) => (
                    <div key={item.title} className="ab-extra">
                      <i className="bi bi-dot" />
                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================== 07 — APPROACH ========================= */}
      <section id="approach" className="ab-sec">
        <div className="ab-container">
          <div className="ab-row">
            <div className="ab-tag reveal">
              <span className="ab-tag-num">07</span>
              <span className="ab-tag-label">Our Approach</span>
              <span className="ab-tag-line" />
            </div>

            <div className="reveal" style={{ transitionDelay: "80ms" }}>
              <h2 className="ab-h2">
                From data to credible evidence, <em>step by step.</em>
              </h2>
              <p className="ab-lead">
                A clear process that keeps quality, ethics and communication at the centre
                of every assignment.
              </p>

              <div className="ab-timeline">
                {APPROACH_STEPS.map((step, i) => (
                  <div className="ab-step" key={step.title}>
                    <span className="ab-step-num">
                      STEP {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================== 08 — PARTNERS ========================= */}
      {partners.length > 0 && (
        <section id="partners" className="ab-sec ab-sec--white">
          <div className="ab-container">
            <div className="ab-row">
              <div className="ab-tag reveal">
                <span className="ab-tag-num">08</span>
                <span className="ab-tag-label">Partners</span>
                <span className="ab-tag-line" />
              </div>

              <div className="reveal" style={{ transitionDelay: "80ms" }}>
                <h2 className="ab-h2">
                  Working together for <em>stronger evidence.</em>
                </h2>
                <p className="ab-lead">
                  We value collaboration with organisations and institutions that share our
                  commitment to research and development.
                </p>

                {useMarquee ? (
                  <div className="ab-marquee" aria-label="Our partners and collaborators">
                    <div className="ab-marquee-track">
                      {marqueeList.map((partner, index) => (
                        <PartnerItem key={`${partner.id}-${index}`} partner={partner} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="ab-partners-center">
                    {partners.map((partner) => (
                      <PartnerItem key={partner.id} partner={partner} />
                    ))}
                  </div>
                )}

                <div className="ab-partners-cta">
                  <Link href={ROUTES.partners} className="ab-inline-link">
                    View all partners &amp; collaborators
                    <i className="bi bi-arrow-up-right" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ============================ CONTACT =========================== */}
      <section id="contact" className="ab-contact ab-parallax">
        <div className="ab-contact-bg-layer" aria-hidden="true">
          <RotatingBackground images={CONTACT_IMAGES} />
        </div>
        <div className="ab-contact-shade" aria-hidden="true" />

        <div className="ab-container ab-contact-inner">
          <div className="reveal">
            <span className="ab-contact-kicker">Let&apos;s work together</span>

            <h2 className="ab-contact-title">
              Have a research challenge?
              <br />
              <em>Let&apos;s find the evidence.</em>
            </h2>

            <p className="ab-contact-text">
              Talk to our team about research, data collection, evaluation or
              capacity-building support.
            </p>

            {socials.length > 0 && (
              <div className="ab-contact-socials">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={s.label}
                  >
                    <i className={`bi ${s.icon}`} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="ab-contact-actions reveal">
            <Link href={ROUTES.contact} className="ab-btn">
              Contact our team
              <i className="bi bi-arrow-up-right" />
            </Link>
            <Link href={ROUTES.publications} className="ab-btn-outline">
              Browse publications
              <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </section>

      <style dangerouslySetInnerHTML={{ __html: ABOUT_CSS }} />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* CSS — colour system derived from the IKI logo                      */
/* ------------------------------------------------------------------ */

const ABOUT_CSS = `
.ab-page {
  --ab-paper: #F4F8FD;
  --ab-paper-2: #EAF2FB;
  --ab-tint: #E8F1FC;
  --ab-tint-2: #DCE9F7;
  --ab-white: #FFFFFF;

  --ab-ink: #0B1B30;
  --ab-ink-soft: #2A3C54;
  --ab-mute: #5A6B82;

  --ab-navy: #07182E;
  --ab-navy-2: #0A2444;
  --ab-navy-3: #0D2E55;
  --ab-blue: #1E7AD1;
  --ab-blue-deep: #0E5AA7;
  --ab-sky: #6FC3F0;
  --ab-red: #E31E24;
  --ab-red-dark: #B3121B;
  --ab-green: #7AC143;

  --ab-line: rgba(7, 24, 46, 0.14);
  --ab-line-soft: rgba(7, 24, 46, 0.08);
  --ab-line-blue: rgba(30, 122, 209, 0.18);

  --ab-serif: "Iowan Old Style", "Palatino Linotype", Palatino,
    "Book Antiqua", Georgia, serif;
  --ab-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --ab-sans: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;

  font-family: var(--ab-sans);
  color: var(--ab-ink);
  background: var(--ab-paper);
  overflow-x: hidden;
  line-height: 1.65;
  color-scheme: light;
}
.ab-page *,
.ab-page *::before,
.ab-page *::after { box-sizing: border-box; }
.ab-page img { max-width: 100%; display: block; }
.ab-page a { text-decoration: none; }
.ab-page section[id] { scroll-margin-top: 90px; }

/* Container — matches site header and index page */
.ab-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .ab-container { max-width: 540px; } }
@media (min-width: 768px)  { .ab-container { max-width: 720px; } }
@media (min-width: 992px)  { .ab-container { max-width: 960px; } }
@media (min-width: 1200px) { .ab-container { max-width: 1140px; } }
@media (min-width: 1400px) { .ab-container { max-width: 1320px; } }

/* Sections */
.ab-sec {
  position: relative;
  padding: clamp(3.5rem, 6.5vw, 6rem) 0;
  background: var(--ab-paper);
}
.ab-sec--white { background: var(--ab-white); }
.ab-sec--tint {
  background:
    radial-gradient(600px 300px at 92% 0%, rgba(30, 122, 209, 0.08), transparent 60%),
    radial-gradient(520px 260px at 0% 100%, rgba(122, 193, 67, 0.08), transparent 60%),
    linear-gradient(180deg, #EFF5FD 0%, var(--ab-tint) 100%);
}

/* Shared rotating background layer */
.ab-rot-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  opacity: 0;
  transition: opacity 1.6s ease;
  pointer-events: none;
  will-change: opacity;
}

/* -------- PARALLAX ------------------------------------------------ */
.ab-parallax .ab-rot-bg {
  background-attachment: fixed;
}
.ab-parallax .ab-evidence-shade,
.ab-parallax .ab-contact-shade {
  background-attachment: fixed;
}

@media (hover: none), (max-width: 991px) {
  .ab-parallax .ab-rot-bg,
  .ab-parallax .ab-evidence-shade,
  .ab-parallax .ab-contact-shade {
    background-attachment: scroll;
  }
}

/* Chapter tag */
.ab-row {
  display: grid;
  grid-template-columns: minmax(110px, 160px) 1fr;
  gap: clamp(1.5rem, 4vw, 4rem);
  align-items: start;
  position: relative;
}
.ab-tag {
  position: sticky;
  top: 96px;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.ab-tag-num {
  font-family: var(--ab-serif);
  font-size: clamp(2.4rem, 4vw, 3.1rem);
  font-weight: 700;
  line-height: 1;
  color: var(--ab-navy);
  letter-spacing: -0.02em;
}
.ab-tag-label {
  font-family: var(--ab-mono);
  font-size: 0.68rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ab-red);
  font-weight: 700;
}
.ab-tag-line {
  width: 36px;
  height: 2px;
  background: linear-gradient(90deg, var(--ab-blue), var(--ab-green));
  margin-top: 0.6rem;
}

.ab-h2 {
  font-family: var(--ab-serif);
  font-size: clamp(2rem, 3.8vw, 3rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.08;
  color: var(--ab-navy);
  margin: 0 0 1.4rem;
}
.ab-h2 em { font-style: italic; color: var(--ab-red); }

.ab-lead {
  font-size: clamp(1rem, 1.3vw, 1.13rem);
  line-height: 1.75;
  color: var(--ab-ink-soft);
  margin: 0 0 1.1rem;
  max-width: 68ch;
}
.ab-body {
  font-size: 0.95rem;
  line-height: 1.85;
  color: var(--ab-mute);
  margin: 0 0 1rem;
  max-width: 68ch;
}

.ab-inline-link {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-family: var(--ab-mono);
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ab-navy);
  font-weight: 700;
  padding-bottom: 3px;
  border-bottom: 1px solid var(--ab-navy);
  transition: color 0.15s ease, border-color 0.15s ease;
}
.ab-inline-link:hover { color: var(--ab-red); border-color: var(--ab-red); }
.ab-inline-link i { font-size: 0.9rem; transition: transform 0.15s ease; }
.ab-inline-link:hover i { transform: translate(3px, -3px); }

/* Buttons */
.ab-btn,
.ab-btn-outline,
.ab-btn-invert,
.ab-btn-invert-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  height: 3rem;
  padding: 0 1.35rem;
  border-radius: 2px;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  transition: background 0.18s ease, color 0.18s ease,
    border-color 0.18s ease, transform 0.18s ease;
  cursor: pointer;
}
.ab-btn i,
.ab-btn-outline i,
.ab-btn-invert i,
.ab-btn-invert-outline i { font-size: 0.95rem; }

.ab-btn {
  background: var(--ab-navy);
  color: #FFFFFF;
  border: 1px solid var(--ab-navy);
}
.ab-btn:hover {
  background: var(--ab-red);
  border-color: var(--ab-red);
  color: #FFFFFF;
  transform: translateY(-1px);
}
.ab-btn-outline {
  background: transparent;
  color: var(--ab-navy);
  border: 1px solid var(--ab-navy);
}
.ab-btn-outline:hover {
  background: var(--ab-blue);
  border-color: var(--ab-blue);
  color: #FFFFFF;
}
.ab-btn-invert {
  background: #FFFFFF;
  color: var(--ab-navy);
  border: 1px solid #FFFFFF;
}
.ab-btn-invert:hover {
  background: transparent;
  color: #FFFFFF;
  transform: translateY(-1px);
}
.ab-btn-invert-outline {
  background: transparent;
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.42);
}
.ab-btn-invert-outline:hover {
  background: var(--ab-sky);
  color: var(--ab-navy);
  border-color: var(--ab-sky);
}

/* Chapter strip */
.ab-chapters {
  position: relative;
  z-index: 5;
  background: var(--ab-white);
  border-bottom: 1px solid var(--ab-line);
}
.ab-chapters-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.75rem;
  padding-top: 0.95rem;
  padding-bottom: 0.95rem;
  overflow-x: auto;
  scrollbar-width: none;
}
.ab-chapters-inner::-webkit-scrollbar { display: none; }
.ab-chapters a {
  display: inline-flex;
  align-items: baseline;
  gap: 0.5rem;
  font-family: var(--ab-mono);
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ab-ink-soft);
  white-space: nowrap;
  padding: 0.35rem 0;
  border-bottom: 1px solid transparent;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.ab-chapters a span { color: var(--ab-red); font-weight: 700; }
.ab-chapters a:hover {
  color: var(--ab-navy);
  border-bottom-color: var(--ab-blue);
}

.ab-founded {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--ab-mono);
  font-size: 0.66rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ab-navy);
  padding: 0.45rem 0.8rem;
  border: 1px solid var(--ab-line-blue);
  border-radius: 2px;
  margin: 0.35rem 0 0;
  background: var(--ab-paper);
  font-weight: 700;
}
.ab-founded i { color: var(--ab-green); font-size: 0.85rem; }

/* Mission & Vision — pure colours */
.ab-mv-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  margin-top: 0.5rem;
}
.ab-mv-cell {
  padding: 0 clamp(1rem, 2.5vw, 2.25rem);
  border-left: 1px solid var(--ab-line-blue);
}
.ab-mv-cell:first-child { padding-left: 0; border-left: 0; }
.ab-mv-cell:last-child { padding-right: 0; }
.ab-mv-kicker {
  display: inline-block;
  font-family: var(--ab-mono);
  font-size: 0.66rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ab-red);
  margin-bottom: 1rem;
  font-weight: 700;
}
.ab-mv-cell:nth-child(2) .ab-mv-kicker { color: var(--ab-blue); }
.ab-mv-statement {
  font-family: var(--ab-serif);
  font-size: clamp(1.05rem, 1.55vw, 1.32rem);
  line-height: 1.55;
  color: var(--ab-navy);
  margin: 0;
  font-weight: 500;
  letter-spacing: -0.005em;
}
.ab-mv-statement::before {
  content: "\\201C";
  display: block;
  font-family: var(--ab-serif);
  font-size: 3.6rem;
  line-height: 0.55;
  color: var(--ab-red);
  margin-bottom: 0.55rem;
}
.ab-mv-cell:nth-child(2) .ab-mv-statement::before { color: var(--ab-blue); }

/* -------- VALUES with blurred rotating background ----------------- */
.ab-values-section {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background: var(--ab-white);
}
.ab-values-bg-layer {
  position: absolute;
  inset: -40px;
  z-index: -2;
  pointer-events: none;
  filter: blur(28px) saturate(1.05);
  transform: scale(1.06);
}
.ab-values-bg-layer .ab-rot-bg {
  inset: 0;
}
.ab-values-shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(680px 360px at 90% 0%, rgba(30, 122, 209, 0.10), transparent 60%),
    radial-gradient(560px 320px at 0% 100%, rgba(122, 193, 67, 0.10), transparent 60%),
    linear-gradient(115deg,
      rgba(255, 255, 255, 0.86) 0%,
      rgba(247, 250, 255, 0.82) 55%,
      rgba(238, 245, 253, 0.78) 100%);
}

/* Values list */
.ab-values {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: clamp(1.75rem, 4vw, 3.5rem);
}
.ab-value {
  display: grid;
  grid-template-columns: 48px 1fr;
  gap: 0.85rem;
  padding: 1.35rem 0;
  border-bottom: 1px solid var(--ab-line-soft);
  align-items: start;
}
.ab-value-num {
  font-family: var(--ab-serif);
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--ab-red);
  line-height: 1;
  letter-spacing: -0.02em;
}
.ab-value h3 {
  font-family: var(--ab-serif);
  font-size: 1.12rem;
  font-weight: 700;
  color: var(--ab-navy);
  margin: 0 0 0.3rem;
  line-height: 1.3;
}
.ab-value p {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.72;
  color: var(--ab-mute);
}

/* Data to Evidence — parallax bg + light shade */
.ab-evidence {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background: var(--ab-tint);
  color: var(--ab-ink);
}
.ab-evidence-bg-layer {
  position: absolute;
  inset: 0;
  z-index: -2;
  pointer-events: none;
}
.ab-evidence-shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(700px 360px at 92% 0%, rgba(227, 30, 36, 0.10), transparent 60%),
    radial-gradient(620px 320px at 0% 100%, rgba(30, 122, 209, 0.10), transparent 60%),
    linear-gradient(115deg,
      rgba(255, 255, 255, 0.80) 0%,
      rgba(244, 249, 255, 0.76) 55%,
      rgba(233, 242, 252, 0.70) 100%);
}
.ab-evidence-title { font-size: clamp(2.2rem, 4.4vw, 3.3rem); }
.ab-evidence-copy {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  font-size: clamp(0.92rem, 1.25vw, 1.02rem);
  line-height: 1.85;
  color: var(--ab-ink-soft);
  max-width: 68ch;
}
.ab-evidence-copy p { margin: 0; }
.ab-evidence-copy strong { color: var(--ab-navy); }
.ab-evidence-emphasis {
  margin-top: 0.25rem !important;
  padding-left: 1rem;
  border-left: 3px solid var(--ab-green);
  font-weight: 700;
  color: var(--ab-navy);
  font-family: var(--ab-serif);
  font-size: clamp(1rem, 1.4vw, 1.1rem);
  line-height: 1.55;
  font-style: italic;
}
.ab-evidence-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-top: 1.5rem;
}
.ab-evidence-tags span {
  display: inline-flex;
  align-items: center;
  padding: 0.32rem 0.7rem;
  border: 1px solid var(--ab-line-blue);
  background: rgba(255, 255, 255, 0.85);
  font-family: var(--ab-mono);
  font-size: 0.62rem;
  letter-spacing: 0.1em;
  color: var(--ab-blue-deep);
}

/* Track record band */
.ab-track-sec {
  background: var(--ab-white);
  padding: clamp(2.25rem, 4.5vw, 3.5rem) 0;
}
.ab-track-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-top: 1px solid var(--ab-line);
  border-bottom: 1px solid var(--ab-line);
}
.ab-track-cell {
  padding: clamp(1.35rem, 2.5vw, 2rem) clamp(0.75rem, 2vw, 1.5rem);
  border-left: 1px solid var(--ab-line);
  text-align: left;
}
.ab-track-cell:first-child { border-left: 0; padding-left: 0; }
.ab-track-cell:last-child { padding-right: 0; }
.ab-track-cell strong {
  display: block;
  font-family: var(--ab-serif);
  font-size: clamp(2.4rem, 4.6vw, 3.6rem);
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.03em;
  color: var(--ab-navy);
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum";
  margin-bottom: 0.6rem;
}
.ab-track-cell > span {
  display: block;
  font-family: var(--ab-mono);
  font-size: 0.62rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ab-mute);
  line-height: 1.55;
  font-weight: 700;
}

/* Services */
.ab-services-list { margin-top: 0.5rem; }
.ab-service-row {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: 1.25rem;
  align-items: baseline;
  padding: 1.4rem 0;
  border-top: 1px solid var(--ab-line-soft);
  color: inherit;
  transition: padding-left 0.2s ease, background 0.2s ease;
}
.ab-service-row:last-child { border-bottom: 1px solid var(--ab-line-soft); }
.ab-service-row:hover { padding-left: 0.75rem; background: var(--ab-paper); }
.ab-service-num {
  font-family: var(--ab-mono);
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  color: var(--ab-red);
  font-weight: 700;
}
.ab-service-main h3 {
  font-family: var(--ab-serif);
  font-size: clamp(1.12rem, 1.7vw, 1.35rem);
  font-weight: 700;
  color: var(--ab-navy);
  margin: 0 0 0.3rem;
  line-height: 1.3;
}
.ab-service-main p {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.72;
  color: var(--ab-mute);
  max-width: 62ch;
}
.ab-service-arrow {
  font-size: 1.1rem;
  color: var(--ab-blue);
  transition: transform 0.2s ease, color 0.2s ease;
}
.ab-service-row:hover .ab-service-arrow {
  transform: translate(4px, -4px);
  color: var(--ab-red);
}

.ab-extras { margin-top: 2.25rem; }
.ab-extras-title {
  font-family: var(--ab-mono);
  font-size: 0.66rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ab-mute);
  margin: 0 0 1rem;
  font-weight: 700;
}
.ab-extras-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0.75rem;
}
.ab-extra {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  padding: 0.85rem 0.95rem;
  border: 1px solid var(--ab-line-soft);
  border-radius: 2px;
  background: var(--ab-paper);
}
.ab-extra > i {
  color: var(--ab-green);
  font-size: 1.2rem;
  line-height: 1;
  margin-top: 0.15rem;
}
.ab-extra strong {
  display: block;
  font-size: 0.82rem;
  font-weight: 800;
  color: var(--ab-navy);
  margin-bottom: 0.2rem;
}
.ab-extra p {
  margin: 0;
  font-size: 0.76rem;
  line-height: 1.55;
  color: var(--ab-mute);
}

/* Approach timeline */
.ab-timeline {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.25rem;
  padding-top: 2.25rem;
  margin-top: 0.5rem;
}
.ab-timeline::before {
  content: "";
  position: absolute;
  top: 0.35rem;
  left: 0; right: 0;
  height: 1px;
  background: var(--ab-line);
}
.ab-step { position: relative; }
.ab-step::before {
  content: "";
  position: absolute;
  top: -2.15rem;
  left: 0;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ab-paper);
  border: 2px solid var(--ab-red);
}
.ab-step:nth-child(2)::before { border-color: var(--ab-blue); }
.ab-step:nth-child(3)::before { border-color: var(--ab-green); }
.ab-step:nth-child(4)::before { border-color: var(--ab-navy); }
.ab-step-num {
  display: block;
  font-family: var(--ab-mono);
  font-size: 0.62rem;
  letter-spacing: 0.18em;
  color: var(--ab-mute);
  margin-bottom: 0.5rem;
  font-weight: 700;
}
.ab-step h3 {
  font-family: var(--ab-serif);
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--ab-navy);
  margin: 0 0 0.45rem;
  line-height: 1.25;
}
.ab-step p {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.72;
  color: var(--ab-mute);
}

/* Partners — no borders */
.ab-partner {
  flex: 0 0 auto;
  min-width: 140px;
  min-height: 74px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 1rem;
  font-family: var(--ab-serif);
  font-size: 1rem;
  font-weight: 700;
  color: var(--ab-navy);
  text-align: center;
  background: transparent;
  border: 0;
  opacity: 0.78;
  transition: opacity 0.2s ease, transform 0.2s ease, color 0.2s ease;
}
.ab-partner:hover {
  opacity: 1;
  transform: translateY(-1px);
  color: var(--ab-blue);
}
.ab-partner img {
  max-height: 42px;
  max-width: 140px;
  object-fit: contain;
}

.ab-marquee {
  position: relative;
  margin-top: 1.75rem;
  padding: 1.25rem 0;
  width: 100%;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 8%, #000 92%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0, #000 8%, #000 92%, transparent 100%);
}
.ab-marquee-track {
  display: flex;
  align-items: center;
  gap: 3rem;
  width: max-content;
  animation: abMarquee 40s linear infinite;
  will-change: transform;
}
.ab-marquee:hover .ab-marquee-track { animation-play-state: paused; }
@keyframes abMarquee {
  from { transform: translate3d(0, 0, 0); }
  to   { transform: translate3d(-50%, 0, 0); }
}

.ab-partners-center {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 1.5rem 3rem;
  margin-top: 1.75rem;
  padding: 1.25rem 0;
}
.ab-partners-cta { margin-top: 1.5rem; }

/* Contact closer — parallax bg + light shade */
.ab-contact {
  position: relative;
  overflow: hidden;
  padding: clamp(3.5rem, 6vw, 5.5rem) 0;
  background: var(--ab-tint);
  color: var(--ab-ink);
  isolation: isolate;
  min-height: clamp(460px, 60vh, 620px);
  display: flex;
  align-items: center;
}
.ab-contact-bg-layer {
  position: absolute;
  inset: 0;
  z-index: -2;
  pointer-events: none;
}
.ab-contact-shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(680px 360px at 90% 0%, rgba(227, 30, 36, 0.10), transparent 60%),
    radial-gradient(560px 320px at 0% 100%, rgba(30, 122, 209, 0.10), transparent 60%),
    radial-gradient(440px 260px at 100% 100%, rgba(122, 193, 67, 0.10), transparent 65%),
    linear-gradient(115deg,
      rgba(255, 255, 255, 0.80) 0%,
      rgba(245, 250, 255, 0.76) 100%);
}
.ab-contact-inner {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  flex-wrap: wrap;
  width: 100%;
}
.ab-contact-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  font-family: var(--ab-mono);
  font-size: 0.66rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ab-red);
  margin-bottom: 0.9rem;
  font-weight: 700;
}
.ab-contact-kicker::before {
  content: "";
  width: 22px;
  height: 2px;
  background: var(--ab-red);
}
.ab-contact-title {
  font-family: var(--ab-serif);
  font-size: clamp(2rem, 4.2vw, 3.2rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.08;
  color: var(--ab-navy);
  margin: 0 0 0.85rem;
}
.ab-contact-title em { font-style: italic; color: var(--ab-red); }
.ab-contact-text {
  margin: 0;
  color: var(--ab-ink-soft);
  font-size: 0.92rem;
  line-height: 1.8;
  max-width: 52ch;
}
.ab-contact-socials {
  display: flex;
  gap: 0.5rem;
  margin-top: 1.35rem;
}
.ab-contact-socials a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--ab-line-blue);
  color: var(--ab-navy);
  background: #FFFFFF;
  font-size: 0.88rem;
  transition: background 0.15s ease, border-color 0.15s ease,
    color 0.15s ease, transform 0.15s ease;
}
.ab-contact-socials a:hover {
  background: var(--ab-blue);
  border-color: var(--ab-blue);
  color: #FFFFFF;
  transform: translateY(-2px);
}
.ab-contact-actions {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  align-items: flex-start;
}

/* Reveal */
.ab-page .reveal {
  opacity: 0;
  transform: translateY(22px);
  transition: opacity 0.7s cubic-bezier(0.22, 0.61, 0.36, 1),
    transform 0.7s cubic-bezier(0.22, 0.61, 0.36, 1);
  will-change: opacity, transform;
}
.ab-page .reveal.in { opacity: 1; transform: none; }

/* Responsive */
@media (max-width: 991px) {
  .ab-row { grid-template-columns: 1fr; gap: 1.25rem; }
  .ab-tag {
    position: static;
    flex-direction: row;
    align-items: baseline;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .ab-tag-num { font-size: 2rem; }
  .ab-tag-line { display: none; }
  .ab-values { column-gap: 2rem; }
  .ab-timeline { grid-template-columns: repeat(2, 1fr); row-gap: 1.75rem; }
  .ab-timeline::before { display: none; }
  .ab-step::before { display: none; }
  .ab-step { border-top: 1px solid var(--ab-line-soft); padding-top: 1rem; }
}

@media (max-width: 767px) {
  .ab-mv-grid { grid-template-columns: 1fr; gap: 2rem; }
  .ab-mv-cell {
    padding: 0;
    border-left: 0;
    border-top: 1px solid var(--ab-line-blue);
    padding-top: 1.5rem;
  }
  .ab-mv-cell:first-child { border-top: 0; padding-top: 0; }
  .ab-values { grid-template-columns: 1fr; }
  .ab-track-grid { grid-template-columns: 1fr 1fr; }
  .ab-track-cell:nth-child(1),
  .ab-track-cell:nth-child(3) { border-left: 0; padding-left: 0; }
  .ab-track-cell:nth-child(3),
  .ab-track-cell:nth-child(4) { border-top: 1px solid var(--ab-line); }
  .ab-contact-inner { flex-direction: column; align-items: flex-start; }
  .ab-contact-actions { width: 100%; }
  .ab-marquee-track { gap: 2rem; }
  .ab-contact { min-height: clamp(360px, 55vh, 500px); }
  .ab-values-bg-layer { filter: blur(20px) saturate(1.05); }
}

@media (max-width: 576px) {
  .ab-service-row { grid-template-columns: 36px 1fr auto; gap: 0.75rem; }
  .ab-timeline { grid-template-columns: 1fr; }
  .ab-track-grid { grid-template-columns: 1fr; }
  .ab-track-cell { border-left: 0; padding-left: 0; padding-right: 0; }
  .ab-track-cell + .ab-track-cell { border-top: 1px solid var(--ab-line); }
  .ab-partner { min-width: 110px; min-height: 62px; font-size: 0.9rem; padding: 0.55rem 0.75rem; }
  .ab-partner img { max-height: 34px; max-width: 110px; }
  .ab-marquee-track { gap: 1.5rem; }
  .ab-values-bg-layer { filter: blur(16px) saturate(1.05); }
}

@media (prefers-reduced-motion: reduce) {
  .ab-page .reveal { opacity: 1; transform: none; transition: none; }
  .ab-marquee { overflow-x: auto; -webkit-mask-image: none; mask-image: none; }
  .ab-marquee-track { animation: none; }
  .ab-rot-bg { transition: none; }
  .ab-parallax .ab-rot-bg,
  .ab-parallax .ab-evidence-shade,
  .ab-parallax .ab-contact-shade {
    background-attachment: scroll;
  }
}
`;