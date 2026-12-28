"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

/* ------------------------------------------------------------------ */
/* Routes — every "view more" link opens its own page                 */
/* ------------------------------------------------------------------ */

const ROUTES = {
  about: "/about",
  services: "/services",
  projects: "/research-projects",
  news: "/news-activities",
  gallery: "/gallery",
  publications: "/publications",
  contact: "/contact",
} as const;

const IMAGE = {
  hero: "/img/charity.jpg",
  hero2: "/img/Hero-image_v3.png",
  hero3: "/img/des.jpg",
  about: "/img/team-working.jpg",
  design: "/img/research.jpg",
  collection: "/img/data1.png",
  management: "/img/man.jpg",
  analysis: "/img/analysis.jpg",
  training: "/img/field-team.jpg",
  evaluation: "/img/car.png",
  project: "/img/prr.png",
};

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
};

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type Stat = { value: string; label: string };

type Service = {
  id: number;
  title: string;
  summary: string;
  description: string;
  icon: string;
  image: string;
};

type Project = {
  id: number;
  title: string;
  area: string;
  status: string;
  funder: string;
  description: string;
  image: string;
  featured?: boolean;
};

type Partner = {
  id: number;
  name: string;
  logo: string;
  website: string;
};

type GalleryItem = {
  id: number;
  title: string;
  description: string;
  category: string;
  image: string;
  images: string[];
  location: string;
  date: string;
  photographer: string;
  featured: boolean;
};

type NewsItem = {
  id: number;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  image: string;
  author: string;
  location: string;
  date: string;
  featured: boolean;
};

type PublicationItem = {
  id: number;
  title: string;
  type: string;
  year: string;
  authors: string;
  cover: string;
  file: string;
  external: string;
  abstract: string;
  tags: string;
  featured: boolean;
};

type About = {
  introduction: string;
  mission: string;
  vision: string;
  email: string;
  phone: string;
  location: string;
  stats: Stat[];
};

type HeroSlide = {
  image: string;
  eyebrow: string;
  title: string;
  text: string;
};

/* ------------------------------------------------------------------ */
/* Fallback content                                                   */
/* ------------------------------------------------------------------ */

const fallbackAbout: About = {
  introduction:
    "Invest in Knowledge (IKI) is a locally registered non-profit research organization dedicated to building local research capacity among young Malawians while advancing integrated data collection and management solutions. Our team brings together experts in research and data management with experience in education, public health, social science, nutrition, agriculture, economics and environment.",
  mission:
    "To develop and conduct high quality research that responds to existing and emerging social, economic and health challenges while adhering to research's ethical standards and integrity in partnership with national and international stakeholders.",
  vision:
    "To be a leading research institution in Malawi and in the Sub-Saharan region.",
  email: "admin@investinknowledge.mw",
  phone: "+265 (0) 888 370 081 / +265 (0) 888 875 361",
  location:
    "Mulima Building, Top Floor, Opposite FDH Bank, P.O. Box 506, Zomba, Malawi",
  stats: [
    { value: "20+", label: "Years of experience" },
    { value: "500+", label: "Projects delivered" },
    { value: "1,000+", label: "Field staff engaged" },
    { value: "28", label: "Districts covered" },
  ],
};

const fallbackServices: Service[] = [
  {
    id: 1,
    title: "Research Design & Methodology",
    summary:
      "Developing robust research frameworks and methodologies that respond to specific study objectives.",
    description: "",
    icon: "research",
    image: IMAGE.design,
  },
  {
    id: 2,
    title: "Data Collection",
    summary:
      "Reliable quantitative and qualitative data collection using experienced field teams and appropriate tools.",
    description: "",
    icon: "data",
    image: IMAGE.collection,
  },
  {
    id: 3,
    title: "Data Management",
    summary:
      "Data entry, cleaning, processing, validation and quality assurance for dependable research outputs.",
    description: "",
    icon: "data",
    image: IMAGE.management,
  },
  {
    id: 4,
    title: "Data Analysis & Reporting",
    summary:
      "Turning research data into meaningful insights, clear reports and practical recommendations.",
    description: "",
    icon: "advisory",
    image: IMAGE.analysis,
  },
  {
    id: 5,
    title: "Capacity Building & Training",
    summary:
      "Building practical research, data management and fieldwork skills through targeted training.",
    description: "",
    icon: "training",
    image: IMAGE.training,
  },
  {
    id: 6,
    title: "Monitoring & Evaluation",
    summary:
      "Assessing programme performance, outcomes and impact through credible evaluation approaches.",
    description: "",
    icon: "policy",
    image: IMAGE.evaluation,
  },
];

const fallbackProjects: Project[] = [
  {
    id: 1,
    title: "Community Based Rural Land Development Project",
    area: "Rural Development",
    status: "Completed",
    funder: "Ministry of Lands",
    description:
      "Research and evaluation focusing on community-based land development, tenure security and rural livelihoods.",
    image: IMAGE.project,
    featured: false,
  },
  {
    id: 2,
    title:
      "Building Education Foundations through Innovation & Technology (BEFIT)",
    area: "Education",
    status: "Ongoing",
    funder: "World Bank",
    description:
      "Evaluation of an initiative integrating innovation and technology into foundational literacy and numeracy instruction.",
    image: IMAGE.project,
    featured: true,
  },
  {
    id: 3,
    title: "Technical Vocational Skills Training Impact Evaluation",
    area: "Vocational Training",
    status: "Completed",
    funder: "World Bank",
    description:
      "Evaluation of technical vocational skills training targeting vulnerable and affected youth in Malawi.",
    image: IMAGE.project,
    featured: true,
  },
  {
    id: 4,
    title: "ICT to Improve Health Services for Mothers and Children",
    area: "Health",
    status: "Completed",
    funder: "Concern Worldwide",
    description:
      "Evaluation of ICT-enabled health service interventions aimed at improving maternal and child health.",
    image: IMAGE.project,
    featured: false,
  },
  {
    id: 5,
    title:
      "Voluntary Medical Male Circumcision Demand-Generation Evaluation",
    area: "Health",
    status: "Completed",
    funder: "National AIDS Commission",
    description:
      "Research examining demand-generation strategies for voluntary medical male circumcision in Malawi.",
    image: IMAGE.project,
    featured: false,
  },
  {
    id: 6,
    title:
      "Early Grade Reading Activity and National Reading Programme Evaluation",
    area: "Education",
    status: "Completed",
    funder: "USAID",
    description:
      "Research examining the implementation and impact of early grade reading interventions in Malawi.",
    image: IMAGE.project,
    featured: true,
  },
];

const fallbackPartners: Partner[] = [
  { id: 1, name: "World Bank", logo: "", website: "" },
  { id: 2, name: "USAID", logo: "", website: "" },
  { id: 3, name: "Ministry of Education", logo: "", website: "" },
  { id: 4, name: "National AIDS Commission", logo: "", website: "" },
  { id: 5, name: "Concern Worldwide", logo: "", website: "" },
  { id: 6, name: "Abt Associates", logo: "", website: "" },
];

const fallbackGallery: GalleryItem[] = [
  {
    id: 1,
    title: "Fieldwork across Zomba District",
    description:
      "Our field teams collecting household data with trained local enumerators.",
    category: "Field Work",
    image: IMAGE.hero,
    images: [IMAGE.hero, IMAGE.hero2],
    location: "Zomba",
    date: "2025-03-12",
    photographer: "",
    featured: true,
  },
  {
    id: 2,
    title: "Team planning workshop",
    description:
      "Researchers and data managers reviewing study tools ahead of fieldwork.",
    category: "Team",
    image: IMAGE.about,
    images: [IMAGE.about, IMAGE.management],
    location: "Zomba",
    date: "2025-02-04",
    photographer: "",
    featured: true,
  },
  {
    id: 3,
    title: "Data quality review session",
    description:
      "Checking validation rules and cleaning outputs before analysis.",
    category: "Research",
    image: IMAGE.analysis,
    images: [IMAGE.analysis, IMAGE.collection],
    location: "Zomba",
    date: "2025-01-22",
    photographer: "",
    featured: false,
  },
  {
    id: 4,
    title: "Enumerator training",
    description:
      "Practical sessions on research instruments, ethics and informed consent.",
    category: "Training",
    image: IMAGE.training,
    images: [IMAGE.training],
    location: "Zomba",
    date: "2024-12-10",
    photographer: "",
    featured: false,
  },
];

const fallbackNews: NewsItem[] = [
  {
    id: 1,
    title: "IKI completes nationwide data collection for education study",
    category: "News",
    excerpt:
      "Field teams reached schools across all 28 districts, delivering clean and validated data ahead of schedule.",
    content: "",
    image: IMAGE.project,
    author: "IKI Communications",
    location: "Malawi",
    date: "2025-03-20",
    featured: true,
  },
  {
    id: 2,
    title: "New training programme builds local research capacity",
    category: "Activity",
    excerpt:
      "Young researchers completed hands-on training in survey design, data management and ethical practice.",
    content: "",
    image: IMAGE.training,
    author: "IKI Team",
    location: "Zomba",
    date: "2025-02-18",
    featured: false,
  },
  {
    id: 3,
    title: "IKI partners with national stakeholders on health evaluation",
    category: "Announcement",
    excerpt:
      "A new evaluation will examine the reach and quality of maternal and child health services.",
    content: "",
    image: IMAGE.evaluation,
    author: "IKI Team",
    location: "Lilongwe",
    date: "2025-01-30",
    featured: false,
  },
];

/* ------------------------------------------------------------------ */
/* Hero copy + static fallback images                                 */
/* ------------------------------------------------------------------ */

const HERO_COPY = [
  {
    eyebrow: "INVEST IN KNOWLEDGE | MALAWI",
    title: "Research that turns knowledge into action.",
    text:
      "We generate credible evidence, strengthen local research capacity and support decisions that improve lives.",
  },
  {
    eyebrow: "LOCAL EXPERTISE | NATIONAL REACH",
    title: "Evidence rooted in local understanding.",
    text:
      "Our field experience and nationwide reach help partners understand communities, programmes and the issues that matter.",
  },
  {
    eyebrow: "FROM DATA TO EVIDENCE",
    title: "Better data. Stronger decisions. Lasting impact.",
    text:
      "From research design and data collection to analysis and reporting, we bring the research process together.",
  },
];

const STATIC_HERO_IMAGES = [IMAGE.hero, IMAGE.hero2, IMAGE.hero3];

/* ------------------------------------------------------------------ */
/* Safe, typed accessors for API payloads                             */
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

function num(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function bool(value: unknown): boolean {
  return Boolean(value);
}

function pickStr(record: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function mediaUrl(path?: string | null): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

async function getPublicData(path: string): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${path}`);
  }

  return response.json();
}

async function getFirst(paths: string[]): Promise<unknown> {
  let lastError: unknown = null;
  for (const path of paths) {
    try {
      return await getPublicData(path);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Request failed");
}

function asArray(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const record = recordOf(data);
  if (Array.isArray(record.results)) return record.results;
  return [];
}

/* Strip HTML tags/entities so mission, vision and intros always render
   as clean, readable text even if the API sends rich-text back. */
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

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string") {
      const cleaned = stripHtml(value);
      if (cleaned) return cleaned;
    }
  }
  return "";
}

function formatDate(value?: string) {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatAuthors(raw: unknown): string {
  let authors: unknown = raw;

  if (typeof authors === "string") {
    const trimmed = authors.trim();
    if (!trimmed) return "";
    if (!trimmed.startsWith("[")) return trimmed;
    try {
      authors = JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }

  if (!Array.isArray(authors)) return "";

  const parts: string[] = [];

  for (const author of authors) {
    if (typeof author === "string") {
      const text = author.trim();
      if (text) parts.push(text);
      continue;
    }

    if (!author || typeof author !== "object") continue;

    const a = author as Record<string, unknown>;
    const first = (str(a.first_name) || str(a.firstName)).trim();
    const middle = (str(a.middle_name) || str(a.middleName)).trim();
    const last = (str(a.last_name) || str(a.lastName)).trim();
    const suffix = str(a.suffix).trim();

    if (!first && !last) continue;

    const initials = middle
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => `${part.charAt(0).toUpperCase()}.`)
      .join(" ");

    const lastPart = `${last}${suffix ? ` ${suffix}` : ""}`.trim();

    let name = lastPart ? `${lastPart}, ${first}` : first;
    if (initials) name = `${name} ${initials}`;

    parts.push(name.trim());
  }

  if (!parts.length) return "";
  if (parts.length === 1) return parts[0];

  return `${parts.slice(0, -1).join(", ")}, & ${parts[parts.length - 1]}`;
}

/* ------------------------------------------------------------------ */
/* Stat number parsing + animated counter                             */
/* ------------------------------------------------------------------ */

type ParsedStat = { numeric: number; suffix: string; commas: boolean };

function parseStat(raw: string): ParsedStat | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;

  const match = /^([\d.,]+)([\s\S]*)$/.exec(text);
  if (!match) return null;

  const numeric = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(numeric)) return null;

  return {
    numeric,
    suffix: match[2] || "",
    commas: match[1].includes(","),
  };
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
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic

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
      { threshold: 0.35 }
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
/* Mappers                                                            */
/* ------------------------------------------------------------------ */

function mapService(item: unknown, index: number): Service {
  const r = recordOf(item);
  const fallback = fallbackServices[index % fallbackServices.length];

  return {
    id: num(r.id) ?? index,
    title: pickStr(r, "title") || "Research service",
    summary: pickStr(r, "summary", "description"),
    description: pickStr(r, "description"),
    icon: (pickStr(r, "icon") || fallback.icon || "other").toLowerCase(),
    image: mediaUrl(pickStr(r, "cover_image", "image")) || fallback.image,
  };
}

function mapProject(item: unknown, index: number): Project {
  const r = recordOf(item);

  return {
    id: num(r.id) ?? index,
    title: pickStr(r, "title") || "Research project",
    area:
      pickStr(r, "research_area_display", "research_area") || "Research",
    status: pickStr(r, "status_display", "status") || "Completed",
    funder: pickStr(r, "funder"),
    description: pickStr(r, "description"),
    image: mediaUrl(pickStr(r, "cover_image", "image")) || IMAGE.project,
    featured: bool(r.featured),
  };
}

function mapPartner(item: unknown, index: number): Partner {
  const r = recordOf(item);

  return {
    id: num(r.id) ?? index,
    name: pickStr(r, "name", "title") || "Partner",
    logo: mediaUrl(pickStr(r, "logo")),
    website: pickStr(r, "website_url", "website"),
  };
}

function mapGallery(item: unknown, index: number): GalleryItem {
  const r = recordOf(item);
  const rawImages = r.images ?? r.gallery_images ?? r.photos ?? [];

  const images: string[] = [];

  if (Array.isArray(rawImages)) {
    for (const entry of rawImages) {
      const src =
        typeof entry === "string"
          ? mediaUrl(entry)
          : mediaUrl(pickStr(recordOf(entry), "image", "url", "file"));
      if (src && !images.includes(src)) images.push(src);
    }
  }

  const cover = mediaUrl(pickStr(r, "cover_image", "cover", "image"));
  if (cover && !images.includes(cover)) images.unshift(cover);

  return {
    id: num(r.id) ?? index,
    title: pickStr(r, "title") || "Gallery",
    description: pickStr(r, "description"),
    category: pickStr(r, "category_display", "category"),
    image: cover || images[0] || "",
    images,
    location: pickStr(r, "location"),
    date: pickStr(r, "event_date", "created_at"),
    photographer: pickStr(r, "photographer"),
    featured: bool(r.featured),
  };
}

function mapNews(item: unknown, index: number): NewsItem {
  const r = recordOf(item);
  const content = pickStr(r, "content");
  let excerpt = pickStr(r, "excerpt");

  if (!excerpt && content) {
    excerpt =
      content.length > 180 ? `${content.slice(0, 180).trim()}…` : content;
  }

  return {
    id: num(r.id) ?? index,
    title: pickStr(r, "title") || "News",
    category: pickStr(r, "category_display", "category") || "News",
    excerpt,
    content,
    image: mediaUrl(pickStr(r, "cover_image", "image")),
    author: pickStr(r, "author"),
    location: pickStr(r, "location"),
    date: pickStr(r, "published_at", "event_date", "created_at"),
    featured: bool(r.featured),
  };
}

function mapPublication(item: unknown, index: number): PublicationItem {
  const r = recordOf(item);
  const yearRaw = r.publication_year;

  return {
    id: num(r.id) ?? index,
    title: pickStr(r, "title") || "Publication",
    type:
      pickStr(r, "publication_type_display", "publication_type") ||
      "Publication",
    year:
      typeof yearRaw === "number" || typeof yearRaw === "string"
        ? String(yearRaw)
        : "",
    authors: pickStr(r, "authors_apa") || formatAuthors(r.authors),
    cover: mediaUrl(pickStr(r, "cover_image")),
    file: mediaUrl(pickStr(r, "file")),
    external: pickStr(r, "external_url"),
    abstract: pickStr(r, "abstract"),
    tags: pickStr(r, "tags"),
    featured: bool(r.featured),
  };
}

/* ------------------------------------------------------------------ */
/* Small components                                                   */
/* ------------------------------------------------------------------ */

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
}) {
  return (
    <div className="iki-heading">
      <span className="iki-eyebrow">{eyebrow}</span>
      <h2 className="iki-title">{title}</h2>
      {description && <p className="iki-head-sub">{description}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function HomePage() {
  const [about, setAbout] = useState<About>(fallbackAbout);
  const [services, setServices] = useState<Service[]>(fallbackServices);
  const [projects, setProjects] = useState<Project[]>(fallbackProjects);
  const [partners, setPartners] = useState<Partner[]>(fallbackPartners);
  const [galleries, setGalleries] = useState<GalleryItem[]>(fallbackGallery);
  const [news, setNews] = useState<NewsItem[]>(fallbackNews);

  /* Publications start empty — the section only renders when data exists. */
  const [publications, setPublications] = useState<PublicationItem[]>([]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  /* ---------------- Data loading ---------------- */

  useEffect(() => {
    let active = true;

    async function loadData() {
      const results = await Promise.allSettled([
        getFirst(["/api/public/about/", "/api/public/about-page/"]),
        getFirst(["/api/public/services/"]),
        getFirst([
          "/api/public/research/",
          "/api/public/research-projects/",
          "/api/public/projects/",
        ]),
        getFirst(["/api/public/partners/"]),
        getFirst(["/api/public/gallery/", "/api/public/galleries/"]),
        getFirst([
          "/api/public/news/",
          "/api/public/news-articles/",
          "/api/public/news-activities/",
        ]),
        getFirst(["/api/public/publications/"]),
      ]);

      if (!active) return;

      const [
        aboutResult,
        serviceResult,
        projectResult,
        partnerResult,
        galleryResult,
        newsResult,
        publicationResult,
      ] = results;

      /* --- About: only overwrite fields that actually carry text --- */
      if (aboutResult.status === "fulfilled") {
        const raw = aboutResult.value;
        let data: Record<string, unknown> = recordOf(raw);

        const aboutField = data.about;
        if (
          aboutField &&
          typeof aboutField === "object" &&
          !Array.isArray(aboutField)
        ) {
          data = aboutField as Record<string, unknown>;
        }

        const rawStats = Array.isArray(data.stats) ? data.stats : [];
        const stats: Stat[] = rawStats
          .map((stat) => {
            const s = recordOf(stat);
            return {
              value: (str(s.value) || str(s.number)).trim(),
              label: (str(s.label) || str(s.title)).trim(),
            };
          })
          .filter((stat) => Boolean(stat.value) && Boolean(stat.label));

        setAbout({
          introduction:
            firstText(
              data.introduction,
              data.intro,
              data.about,
              data.description
            ) || fallbackAbout.introduction,
          mission:
            firstText(
              data.mission,
              data.our_mission,
              data.mission_statement
            ) || fallbackAbout.mission,
          vision:
            firstText(
              data.vision,
              data.our_vision,
              data.vision_statement
            ) || fallbackAbout.vision,
          email:
            firstText(data.email, data.contact_email) || fallbackAbout.email,
          phone:
            firstText(data.phone, data.phone_number, data.telephone) ||
            fallbackAbout.phone,
          location:
            firstText(data.location, data.address) || fallbackAbout.location,
          stats: stats.length ? stats : fallbackAbout.stats,
        });
      }

      if (serviceResult.status === "fulfilled") {
        const list = asArray(serviceResult.value).map(mapService);
        if (list.length) setServices(list);
      }

      if (projectResult.status === "fulfilled") {
        const list = asArray(projectResult.value).map(mapProject);
        if (list.length) setProjects(list);
      }

      if (partnerResult.status === "fulfilled") {
        const list = asArray(partnerResult.value).map(mapPartner);
        if (list.length) setPartners(list);
      }

      if (galleryResult.status === "fulfilled") {
        const list = asArray(galleryResult.value)
          .map(mapGallery)
          .filter((item) => item.images.length > 0 || item.image);

        if (list.length) setGalleries(list);
      }

      if (newsResult.status === "fulfilled") {
        const list = asArray(newsResult.value).map(mapNews);
        if (list.length) setNews(list);
      }

      if (publicationResult.status === "fulfilled") {
        const list = asArray(publicationResult.value)
          .map(mapPublication)
          .filter((item) => Boolean(item.title));

        setPublications(list);
      }
    }

    loadData().catch(() => {
      // Fallbacks remain visible when the API is unavailable.
    });

    return () => {
      active = false;
    };
  }, []);

  /* ---------------- Hero slides (featured gallery images) ---------------- */

  const heroSlides = useMemo<HeroSlide[]>(() => {
    const picked: string[] = [];

    const ordered = [...galleries].sort(
      (a, b) => Number(b.featured) - Number(a.featured)
    );

    ordered.forEach((gallery) => {
      if (!gallery.featured) return;

      const sources = gallery.images.length
        ? gallery.images
        : gallery.image
        ? [gallery.image]
        : [];

      sources.forEach((src) => {
        if (picked.length < 6 && src && !picked.includes(src)) {
          picked.push(src);
        }
      });
    });

    if (!picked.length) {
      return HERO_COPY.map((copy, index) => ({
        ...copy,
        image: STATIC_HERO_IMAGES[index % STATIC_HERO_IMAGES.length],
      }));
    }

    return picked.map((image, index) => ({
      ...HERO_COPY[index % HERO_COPY.length],
      image,
    }));
  }, [galleries]);

  useEffect(() => {
    if (paused || heroSlides.length < 2) return;

    const timer = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % heroSlides.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, [paused, heroSlides.length]);

  const activeIndex = heroSlides.length ? slideIndex % heroSlides.length : 0;
  const currentSlide = heroSlides[activeIndex] || heroSlides[0];

  /* ---------------- Derived content ---------------- */

  const featuredProjects = useMemo(() => {
    return [...projects]
      .sort((a, b) => Number(b.featured) - Number(a.featured))
      .slice(0, 3);
  }, [projects]);

  const galleryShowcase = useMemo(() => {
    const items: {
      id: string;
      image: string;
      title: string;
      category: string;
    }[] = [];

    const ordered = [...galleries].sort(
      (a, b) => Number(b.featured) - Number(a.featured)
    );

    ordered.forEach((gallery) => {
      const sources = gallery.images.length
        ? gallery.images
        : gallery.image
        ? [gallery.image]
        : [];

      sources.forEach((src, index) => {
        if (items.length >= 5) return;
        items.push({
          id: `${gallery.id}-${index}`,
          image: src,
          title: gallery.title,
          category: gallery.category || "Gallery",
        });
      });
    });

    return items;
  }, [galleries]);

  const impactBackground = useMemo(() => {
    const pick = (gallery?: GalleryItem) =>
      gallery ? gallery.images[0] || gallery.image : "";

    const featured = galleries.filter((gallery) => gallery.featured);

    return pick(featured[1]) || pick(featured[0]) || IMAGE.hero2;
  }, [galleries]);

  /* Mission & Vision always have readable content */
  const missionText = about.mission || fallbackAbout.mission;
  const visionText = about.vision || fallbackAbout.vision;
  const introText = about.introduction || fallbackAbout.introduction;

  /* ---------------- Render ---------------- */

  return (
    <main className="iki-home">
      {/* ============================= HERO ============================= */}
      <section
        className="iki-hero"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div
          className="iki-hero-bg"
          style={{ backgroundImage: `url("${currentSlide.image}")` }}
        />
        <div className="iki-hero-shade" />

        <div className="iki-container iki-hero-inner">
          <div className="iki-hero-copy" key={activeIndex}>
            <span className="iki-hero-eyebrow">
              <i className="iki-pulse" />
              {currentSlide.eyebrow}
            </span>

            <h1>{currentSlide.title}</h1>

            <p>{currentSlide.text}</p>

            <div className="iki-hero-actions">
              <Link
                href={ROUTES.projects}
                className="iki-btn iki-btn-primary"
              >
                Explore our work
                <i className="bi bi-arrow-up-right" />
              </Link>

              <Link href={ROUTES.contact} className="iki-btn iki-btn-ghost">
                Talk to our team
                <i className="bi bi-arrow-right" />
              </Link>
            </div>

            <ul className="iki-hero-facts">
              <li>
                <i className="bi bi-geo-alt" />
                Across all 28 districts
              </li>
              <li>
                <i className="bi bi-shield-check" />
                Ethical and rigorous research
              </li>
            </ul>
          </div>

          <aside className="iki-hero-aside" aria-hidden="true">
            <span />
            <strong>DATA TO EVIDENCE</strong>
            <small>Research · Insight · Impact</small>
          </aside>
        </div>

        <div className="iki-container iki-hero-foot">
          {/* Bars only — no numbers */}
          <div className="iki-hero-dots">
            {heroSlides.map((slide, index) => (
              <button
                type="button"
                key={`${slide.image}-${index}`}
                className={activeIndex === index ? "active" : ""}
                onClick={() => setSlideIndex(index)}
                aria-label={`Show slide ${index + 1}`}
              />
            ))}
          </div>

          <span className="iki-hero-scroll">
            Scroll to explore
            <i className="bi bi-arrow-down" />
          </span>
        </div>
      </section>

      {/* ======================= CREDIBILITY STRIP ====================== */}
      <section className="iki-cred">
        <div className="iki-container iki-cred-grid">
          <div className="iki-cred-intro">
            <span>OUR STRENGTH</span>
            <strong>
              Local knowledge.
              <br />
              Research excellence.
            </strong>
          </div>

          <div className="iki-cred-item">
            <i className="bi bi-globe-africa" />
            <div>
              <strong>National reach</strong>
              <span>Research across Malawi</span>
            </div>
          </div>

          <div className="iki-cred-item">
            <i className="bi bi-people" />
            <div>
              <strong>Local expertise</strong>
              <span>Skilled Malawian teams</span>
            </div>
          </div>

          <div className="iki-cred-item">
            <i className="bi bi-graph-up-arrow" />
            <div>
              <strong>Evidence-led</strong>
              <span>Insight that informs action</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ ABOUT ============================= */}
      <section className="iki-section iki-about">
        <div className="iki-container iki-about-grid">
          <div className="iki-about-visual">
            <div className="iki-about-main">
              <img
                src={IMAGE.about}
                alt="Invest in Knowledge team and research activities"
              />
            </div>

            <div className="iki-about-small">
              <img
                src={
                  galleryShowcase[1]?.image ||
                  galleryShowcase[0]?.image ||
                  IMAGE.hero2
                }
                alt="Research field activities"
              />
            </div>

            <div className="iki-about-badge">
              <strong>
                20<span>+</span>
              </strong>
              <small>
                YEARS OF
                <br />
                EXPERIENCE
              </small>
            </div>

            <span className="iki-about-caption">
              <i className="bi bi-geo-alt-fill" />
              Working with communities across Malawi
            </span>
          </div>

          <div className="iki-about-copy">
            <span className="iki-eyebrow">INVEST IN KNOWLEDGE</span>
            <h2 className="iki-title">
              Knowledge that makes a <em>difference.</em>
            </h2>

            <p className="iki-lead">{introText}</p>

            <div className="iki-mv">
              <article>
                <span className="iki-mv-icon">
                  <i className="bi bi-bullseye" />
                </span>
                <div>
                  <h3>Our Mission</h3>
                  <p>{missionText}</p>
                </div>
              </article>

              <article>
                <span className="iki-mv-icon">
                  <i className="bi bi-eye" />
                </span>
                <div>
                  <h3>Our Vision</h3>
                  <p>{visionText}</p>
                </div>
              </article>
            </div>

            <Link href={ROUTES.about} className="iki-link">
              Discover our organisation
              <i className="bi bi-arrow-up-right" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================ IMPACT ============================ */}
      <section className="iki-impact">
        <div
          className="iki-impact-bg"
          style={{ backgroundImage: `url("${impactBackground}")` }}
        />
        <div className="iki-impact-shade" />

        <div className="iki-container iki-impact-inner">
          <div>
            <span className="iki-eyebrow">OUR TRACK RECORD</span>
            <h2 className="iki-title">
              Experience you can <em>build on.</em>
            </h2>
            <p className="iki-impact-sub">
              Our experience, people and national reach help us deliver
              meaningful research across sectors and communities.
            </p>
          </div>

          <div className="iki-stats">
            {about.stats.map((stat, index) => (
              <div className="iki-stat" key={`${stat.label}-${index}`}>
                <strong>
                  <StatCounter key={stat.value} value={stat.value} />
                </strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================== SERVICES =========================== */}
      <section className="iki-section iki-services">
        <div className="iki-container">
          <div className="iki-head-row">
            <SectionHeading
              eyebrow="WHAT WE DO"
              title={
                <>
                  Research solutions, from <em>start to finish.</em>
                </>
              }
              description="A connected range of services to help organisations generate, understand and use reliable evidence."
            />

            <Link href={ROUTES.services} className="iki-link">
              All services
              <i className="bi bi-arrow-up-right" />
            </Link>
          </div>

          <div className="iki-services-grid">
            {services.slice(0, 6).map((service) => (
              <article className="iki-service" key={service.id}>
                <div className="iki-service-media">
                  <img
                    src={service.image}
                    alt={service.title}
                    loading="lazy"
                  />
                  <span className="iki-service-icon">
                    <i
                      className={`bi ${
                        ICON_MAP[service.icon] || ICON_MAP.other
                      }`}
                    />
                  </span>
                </div>

                <div className="iki-service-body">
                  <h3>{service.title}</h3>
                  <p>{service.summary}</p>
                  <Link href={ROUTES.services}>
                    Explore service
                    <i className="bi bi-arrow-up-right" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =========================== PROJECTS =========================== */}
      <section className="iki-section iki-projects">
        <div className="iki-container">
          <div className="iki-head-row">
            <SectionHeading
              eyebrow="OUR WORK"
              title={
                <>
                  Research with purpose. <em>Results that matter.</em>
                </>
              }
              description="Explore selected assignments and research initiatives delivered with national and international stakeholders."
            />

            <Link href={ROUTES.projects} className="iki-link">
              View all projects
              <i className="bi bi-arrow-up-right" />
            </Link>
          </div>

          <div className="iki-projects-grid">
            {featuredProjects.map((project, index) => (
              <Link
                href={ROUTES.projects}
                className="iki-project"
                key={project.id}
              >
                <div className="iki-project-media">
                  <img
                    src={project.image}
                    alt={project.title}
                    loading="lazy"
                  />

                  {project.status && (
                    <span
                      className={`iki-status ${
                        project.status.toLowerCase().includes("ongoing") ||
                        project.status.toLowerCase().includes("active")
                          ? "ongoing"
                          : ""
                      }`}
                    >
                      {project.status}
                    </span>
                  )}
                </div>

                <div className="iki-project-body">
                  <div className="iki-project-meta">
                    <span>{project.area}</span>
                    <span>0{index + 1}</span>
                  </div>

                  <h3>{project.title}</h3>

                  {project.funder && (
                    <p className="iki-project-funder">
                      <i className="bi bi-building" />
                      {project.funder}
                    </p>
                  )}

                  <span className="iki-more">
                    Project details
                    <i className="bi bi-arrow-up-right" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============================= NEWS ============================= */}
      <section className="iki-section iki-news">
        <div className="iki-container">
          <div className="iki-head-row">
            <SectionHeading
              eyebrow="LATEST NEWS"
              title={
                <>
                  Stories, updates and <em>activities.</em>
                </>
              }
              description="What our teams are doing in the field, in the office and with partners across Malawi."
            />

            <Link href={ROUTES.news} className="iki-link">
              All news &amp; activities
              <i className="bi bi-arrow-up-right" />
            </Link>
          </div>

          <div className="iki-news-grid">
            {news.slice(0, 3).map((item) => (
              <Link href={ROUTES.news} className="iki-news-card" key={item.id}>
                <div className="iki-news-media">
                  {item.image ? (
                    <img src={item.image} alt={item.title} loading="lazy" />
                  ) : (
                    <div className="iki-news-placeholder">
                      <i className="bi bi-newspaper" />
                    </div>
                  )}

                  {item.category && (
                    <span className="iki-chip">{item.category}</span>
                  )}
                </div>

                <div className="iki-news-body">
                  {item.date && (
                    <span className="iki-news-date">
                      {formatDate(item.date)}
                    </span>
                  )}
                  <h3>{item.title}</h3>
                  <p>{item.excerpt}</p>
                  <span className="iki-more">
                    Read more
                    <i className="bi bi-arrow-up-right" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ GALLERY =========================== */}
      <section className="iki-section iki-gallery">
        <div className="iki-container">
          <div className="iki-head-row">
            <SectionHeading
              eyebrow="PHOTO GALLERY"
              title={
                <>
                  Moments from <em>the field.</em>
                </>
              }
              description="Featured photographs from our research projects, training sessions and community engagements."
            />

            <Link href={ROUTES.gallery} className="iki-link">
              Open gallery
              <i className="bi bi-arrow-up-right" />
            </Link>
          </div>

          <div className="iki-gallery-grid">
            {galleryShowcase.slice(0, 5).map((item, index) => (
              <Link
                href={ROUTES.gallery}
                key={item.id}
                className={`iki-gallery-item ${index === 0 ? "big" : ""}`}
              >
                <img src={item.image} alt={item.title} loading="lazy" />
                <span className="iki-gallery-cap">
                  <small>{item.category}</small>
                  <strong>{item.title}</strong>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ========================= PUBLICATIONS ========================= */}
      {publications.length > 0 && (
        <section className="iki-section iki-pubs">
          <div className="iki-container">
            <div className="iki-head-row">
              <SectionHeading
                eyebrow="PUBLICATIONS"
                title={
                  <>
                    Evidence you can <em>read and cite.</em>
                  </>
                }
                description="Reports, policy briefs, working papers and journal articles produced by our researchers."
              />

              <Link href={ROUTES.publications} className="iki-link">
                All publications
                <i className="bi bi-arrow-up-right" />
              </Link>
            </div>

            <div className="iki-pub-list">
              {publications.slice(0, 4).map((pub) => (
                <article className="iki-pub" key={pub.id}>
                  <div className="iki-pub-cover">
                    {pub.cover ? (
                      <img src={pub.cover} alt={pub.title} loading="lazy" />
                    ) : (
                      <i className="bi bi-journal-text" />
                    )}
                  </div>

                  <div className="iki-pub-body">
                    <span className="iki-pub-type">
                      {pub.type}
                      {pub.year ? ` · ${pub.year}` : ""}
                    </span>

                    <h3>{pub.title}</h3>

                    {pub.authors && (
                      <p className="iki-pub-authors">{pub.authors}</p>
                    )}

                    {pub.abstract && (
                      <p className="iki-pub-abstract">
                        {pub.abstract.length > 190
                          ? `${pub.abstract.slice(0, 190).trim()}…`
                          : pub.abstract}
                      </p>
                    )}

                    <div className="iki-pub-actions">
                      {pub.file && (
                        <a
                          href={pub.file}
                          target="_blank"
                          rel="noreferrer"
                          className="iki-link"
                        >
                          Download
                          <i className="bi bi-download" />
                        </a>
                      )}

                      {pub.external && (
                        <a
                          href={pub.external}
                          target="_blank"
                          rel="noreferrer"
                          className="iki-link"
                        >
                          View online
                          <i className="bi bi-box-arrow-up-right" />
                        </a>
                      )}

                      {!pub.file && !pub.external && (
                        <Link href={ROUTES.publications} className="iki-link">
                          Details
                          <i className="bi bi-arrow-up-right" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =========================== PARTNERS =========================== */}
      {partners.length > 0 && (
        <section className="iki-section iki-partners">
          <div className="iki-container">
            <div className="iki-partners-head">
              <span className="iki-eyebrow">OUR PARTNERS</span>
              <h2 className="iki-title">
                Working together for <em>stronger evidence.</em>
              </h2>
              <p>
                We value collaboration with organisations and institutions that
                share our commitment to research and development.
              </p>
            </div>

            <div className="iki-partners-grid">
              {partners.slice(0, 8).map((partner) => {
                const content = partner.logo ? (
                  <img
                    src={partner.logo}
                    alt={partner.name}
                    loading="lazy"
                  />
                ) : (
                  <span>{partner.name}</span>
                );

                return partner.website ? (
                  <a
                    href={partner.website}
                    target="_blank"
                    rel="noreferrer"
                    className="iki-partner"
                    key={partner.id}
                  >
                    {content}
                  </a>
                ) : (
                  <div className="iki-partner" key={partner.id}>
                    {content}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============================ CONTACT =========================== */}
      <section className="iki-contact">
        <div className="iki-container iki-contact-inner">
          <div>
            <span className="iki-eyebrow">LET&apos;S WORK TOGETHER</span>

            <h2 className="iki-title">
              Have a research challenge?
              <br />
              <em>Let&apos;s find the evidence.</em>
            </h2>

            <p>
              Talk to our team about research, data collection, evaluation or
              capacity-building support.
            </p>
          </div>

          <div className="iki-contact-actions">
            <Link href={ROUTES.contact} className="iki-btn iki-btn-primary">
              Contact our team
              <i className="bi bi-arrow-up-right" />
            </Link>
          </div>
        </div>
      </section>

      <style dangerouslySetInnerHTML={{ __html: HOME_CSS }} />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Static CSS (no backticks, no template expressions)                 */
/* ------------------------------------------------------------------ */

const HOME_CSS = `
.iki-home {
  --iki-red: #E31E24;
  --iki-red-dark: #B3121B;
  --iki-blue: #1B6CB5;
  --iki-blue-deep: #0E4B82;
  --iki-green: #7AC143;
  --iki-sky: #9BD5F5;
  --iki-navy: #0A2239;
  --iki-ink: #1F2D42;
  --iki-muted: #64748B;
  --iki-line: rgba(10, 34, 57, 0.10);
  --iki-bg: #F5F8FC;
  --iki-white: #FFFFFF;
  --iki-shadow: 0 26px 60px -30px rgba(10, 34, 57, 0.35);
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--iki-ink);
  background: var(--iki-white);
  overflow-x: hidden;
  line-height: 1.6;
}
.iki-home *,
.iki-home *::before,
.iki-home *::after { box-sizing: border-box; }
.iki-home img { max-width: 100%; display: block; }
.iki-home a { text-decoration: none; }

/* Container mirrors the fixed header (.navbar-iki-inner) exactly */
.iki-container { width: 100%; padding: 0 0.75rem; margin: 0 auto; }
@media (min-width: 576px) { .iki-container { max-width: 540px; } }
@media (min-width: 768px) { .iki-container { max-width: 720px; } }
@media (min-width: 992px) { .iki-container { max-width: 960px; } }
@media (min-width: 1200px) { .iki-container { max-width: 1140px; } }
@media (min-width: 1400px) { .iki-container { max-width: 1320px; } }

.iki-section { padding: clamp(3.75rem, 6.5vw, 6.5rem) 0; }

.iki-eyebrow {
  display: inline-flex; align-items: center; gap: 0.6rem;
  margin-bottom: 0.9rem;
  color: var(--iki-red);
  font-size: 0.7rem; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase;
}
.iki-eyebrow::before {
  content: ""; width: 20px; height: 2px; border-radius: 2px;
  background: linear-gradient(90deg, var(--iki-red), var(--iki-blue));
}

.iki-title {
  color: var(--iki-navy);
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.85rem, 3.3vw, 2.85rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
  margin: 0;
}
.iki-title em { font-style: normal; color: var(--iki-red); }

.iki-head-sub {
  margin: 0.9rem 0 0;
  max-width: 640px;
  color: var(--iki-muted);
  font-size: 0.95rem;
  line-height: 1.8;
}
.iki-head-row {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 1.5rem; flex-wrap: wrap;
  margin-bottom: 2.25rem;
}

.iki-link {
  display: inline-flex; align-items: center; gap: 0.5rem;
  color: var(--iki-blue);
  font-size: 0.84rem; font-weight: 700;
  transition: color 0.2s ease;
}
.iki-link i { transition: transform 0.2s ease; }
.iki-link:hover { color: var(--iki-red); }
.iki-link:hover i { transform: translate(3px, -3px); }

/* Buttons */
.iki-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.6rem;
  min-height: 3.1rem; padding: 0 1.5rem;
  border-radius: 999px; border: 1px solid transparent;
  font-size: 0.88rem; font-weight: 700;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease, color 0.2s ease;
}
.iki-btn i { font-size: 1rem; }
.iki-btn-primary {
  color: #FFFFFF;
  background: linear-gradient(135deg, var(--iki-red), var(--iki-red-dark));
  box-shadow: 0 16px 34px -16px rgba(227, 30, 36, 0.7);
}
.iki-btn-primary:hover {
  color: #FFFFFF; transform: translateY(-2px);
  box-shadow: 0 22px 40px -16px rgba(227, 30, 36, 0.8);
}
.iki-btn-ghost {
  color: var(--iki-navy);
  border-color: rgba(10, 34, 57, 0.18);
  background: rgba(255, 255, 255, 0.72);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}
.iki-btn-ghost:hover {
  color: #FFFFFF; background: var(--iki-navy); border-color: var(--iki-navy);
}

/* HERO — light treatment */
.iki-hero {
  position: relative;
  display: flex; flex-direction: column; justify-content: center;
  min-height: max(600px, calc(100vh - 68px));
  color: var(--iki-navy);
  background: #F3F8FE;
  overflow: hidden;
  isolation: isolate;
}
.iki-hero-bg {
  position: absolute; inset: 0; z-index: -3;
  background-position: center; background-size: cover;
  animation: ikiHeroZoom 22s ease-in-out infinite alternate;
}
@keyframes ikiHeroZoom {
  from { transform: scale(1.03); }
  to { transform: scale(1.09); }
}
.iki-hero-shade {
  position: absolute; inset: 0; z-index: -2;
  background:
    radial-gradient(700px 420px at 90% 8%, rgba(227, 30, 36, 0.08), transparent 60%),
    radial-gradient(620px 380px at 2% 94%, rgba(122, 193, 67, 0.10), transparent 60%),
    linear-gradient(95deg, rgba(255, 255, 255, 0.97) 0%, rgba(255, 255, 255, 0.93) 42%, rgba(244, 249, 255, 0.68) 72%, rgba(244, 249, 255, 0.28) 100%);
}
.iki-hero-inner {
  display: flex; align-items: center; justify-content: space-between;
  gap: 2rem; flex: 1;
  padding-top: 3.5rem; padding-bottom: 5.5rem;
}
.iki-hero-copy { max-width: 720px; animation: ikiRise 0.7s ease both; }
@keyframes ikiRise {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}
.iki-hero-eyebrow {
  display: inline-flex; align-items: center; gap: 0.65rem;
  margin-bottom: 1.1rem;
  color: var(--iki-red);
  font-size: 0.68rem; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase;
}
.iki-pulse {
  width: 9px; height: 9px; border-radius: 50%;
  background: var(--iki-green);
  box-shadow: 0 0 0 6px rgba(122, 193, 67, 0.16);
}
.iki-hero h1 {
  color: var(--iki-navy);
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(2.5rem, 6vw, 4.5rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.05;
  max-width: 760px;
  margin: 0;
}
.iki-hero-copy > p {
  margin: 1.35rem 0 1.8rem;
  max-width: 560px;
  color: #4B5B70;
  font-size: clamp(0.96rem, 1.3vw, 1.06rem);
  line-height: 1.8;
}
.iki-hero-actions { display: flex; flex-wrap: wrap; gap: 0.8rem; }
.iki-hero-facts {
  list-style: none; display: flex; flex-wrap: wrap; gap: 1.25rem 1.75rem;
  margin: 1.8rem 0 0; padding: 0;
}
.iki-hero-facts li {
  display: inline-flex; align-items: center; gap: 0.5rem;
  color: #3D4C61; font-size: 0.8rem;
}
.iki-hero-facts i { color: var(--iki-blue); font-size: 1rem; }

/* Hero aside — now a visible chip so it stays legible over the image */
.iki-hero-aside {
  display: flex; flex-direction: column; gap: 0.45rem;
  align-self: flex-end; margin-bottom: 0.75rem;
  flex-shrink: 0;
  color: var(--iki-navy);
  padding: 0.9rem 1.15rem;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(10, 34, 57, 0.08);
  box-shadow: 0 18px 38px -22px rgba(10, 34, 57, 0.4);
}
.iki-hero-aside > span {
  width: 46px; height: 3px; border-radius: 2px;
  background: var(--iki-green); margin-bottom: 0.35rem;
}
.iki-hero-aside strong {
  font-size: 0.68rem; letter-spacing: 0.2em; color: var(--iki-navy);
  font-weight: 800;
}
.iki-hero-aside small { color: #4B5B70; font-size: 0.76rem; font-weight: 500; }

.iki-hero-foot {
  position: absolute; left: 0; right: 0; bottom: 1.5rem;
  display: flex; align-items: center; justify-content: space-between; gap: 1rem;
}
.iki-hero-dots { display: flex; align-items: center; gap: 0.45rem; }
.iki-hero-dots button {
  width: 30px; height: 4px; padding: 0;
  border: 0; border-radius: 999px; cursor: pointer;
  background: rgba(10, 34, 57, 0.18);
  transition: width 0.25s ease, background 0.25s ease;
}
.iki-hero-dots button:hover { background: rgba(10, 34, 57, 0.32); }
.iki-hero-dots button.active {
  width: 52px;
  background: linear-gradient(90deg, var(--iki-red), var(--iki-blue));
}

/* Scroll cue — visible chip */
.iki-hero-scroll {
  display: inline-flex; align-items: center; gap: 0.6rem;
  color: var(--iki-navy);
  font-size: 0.66rem; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase;
  padding: 0.55rem 0.95rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(10, 34, 57, 0.08);
  box-shadow: 0 14px 30px -18px rgba(10, 34, 57, 0.35);
}
.iki-hero-scroll i { color: var(--iki-red); font-size: 0.95rem; }

/* CREDIBILITY */
.iki-cred {
  position: relative; z-index: 2;
  background: #FFFFFF;
  border-bottom: 1px solid var(--iki-line);
  box-shadow: 0 18px 40px -30px rgba(10, 34, 57, 0.4);
}
.iki-cred-grid {
  display: grid; grid-template-columns: 1.2fr 1fr 1fr 1fr;
  align-items: center; gap: 1.5rem;
  padding-top: 1.6rem; padding-bottom: 1.6rem;
}
.iki-cred-intro { display: flex; flex-direction: column; gap: 0.35rem; }
.iki-cred-intro span {
  color: var(--iki-red); font-size: 0.62rem; font-weight: 800; letter-spacing: 0.16em;
}
.iki-cred-intro strong {
  color: var(--iki-navy); font-family: "Sora", sans-serif;
  font-size: 1.02rem; line-height: 1.35;
}
.iki-cred-item { display: flex; align-items: center; gap: 0.85rem; }
.iki-cred-item > i {
  display: grid; place-items: center;
  width: 44px; height: 44px; flex: 0 0 44px;
  border-radius: 13px;
  color: var(--iki-blue);
  background: linear-gradient(135deg, #E8F3FF, #F0FAE9);
  font-size: 1.15rem;
}
.iki-cred-item div { display: flex; flex-direction: column; }
.iki-cred-item strong { color: var(--iki-navy); font-size: 0.84rem; }
.iki-cred-item span { color: var(--iki-muted); font-size: 0.72rem; }

/* ABOUT */
.iki-about { background: #FFFFFF; }
.iki-about-grid {
  display: grid; grid-template-columns: 0.95fr 1.05fr;
  align-items: center; gap: clamp(2rem, 5vw, 4.5rem);
}
.iki-about-visual { position: relative; padding: 0 2.5rem 2.5rem 0; }
.iki-about-main {
  width: 86%; height: 400px;
  border-radius: 20px; overflow: hidden;
  background: #E8EEF5; box-shadow: var(--iki-shadow);
}
.iki-about-main img { width: 100%; height: 100%; object-fit: cover; }
.iki-about-small {
  position: absolute; right: 0; bottom: 3.5rem;
  width: 48%; height: 200px;
  border-radius: 16px; overflow: hidden;
  border: 6px solid #FFFFFF;
  background: #E8EEF5;
  box-shadow: 0 18px 36px -18px rgba(10, 34, 57, 0.45);
}
.iki-about-small img { width: 100%; height: 100%; object-fit: cover; }
.iki-about-badge {
  position: absolute; top: 1.75rem; right: 0;
  display: flex; flex-direction: column; justify-content: center;
  width: 118px; height: 112px; padding: 0.9rem;
  border-radius: 16px; color: #FFFFFF;
  background: linear-gradient(135deg, var(--iki-red), var(--iki-red-dark));
  box-shadow: 0 18px 34px -16px rgba(227, 30, 36, 0.7);
}
.iki-about-badge strong { font-family: "Sora", sans-serif; font-size: 2.1rem; line-height: 1; }
.iki-about-badge strong span { font-size: 1.2rem; }
.iki-about-badge small {
  margin-top: 0.35rem; font-size: 0.55rem; font-weight: 800;
  letter-spacing: 0.12em; line-height: 1.5;
}
.iki-about-caption {
  position: absolute; left: 0; bottom: 0;
  display: inline-flex; align-items: center; gap: 0.45rem;
  color: var(--iki-muted); font-size: 0.72rem;
}
.iki-about-caption i { color: var(--iki-green); }
.iki-lead { color: var(--iki-muted); font-size: 0.93rem; line-height: 1.9; margin: 1rem 0 0; }

.iki-mv { display: grid; gap: 0.9rem; margin: 1.6rem 0; }
.iki-mv article {
  display: flex; gap: 0.9rem; padding: 1rem;
  border: 1px solid var(--iki-line); border-radius: 14px;
  background: #FAFCFF;
}
.iki-mv-icon {
  display: grid; place-items: center;
  width: 42px; height: 42px; flex: 0 0 42px;
  border-radius: 12px; color: var(--iki-blue);
  background: linear-gradient(135deg, #E8F3FF, #F0FAE9);
  font-size: 1.05rem;
}
.iki-mv h3 {
  color: var(--iki-navy); font-size: 0.95rem; font-weight: 700;
  margin: 0 0 0.35rem;
}
.iki-mv p { margin: 0; color: var(--iki-muted); font-size: 0.82rem; line-height: 1.75; }

/* IMPACT — light, with big, high-contrast animated stats */
.iki-impact {
  position: relative; overflow: hidden;
  padding: clamp(3.75rem, 6.5vw, 6rem) 0;
  background: linear-gradient(135deg, #F8FBFF 0%, #EEF6FF 52%, #F3FBF0 100%);
  border-top: 1px solid rgba(10, 34, 57, 0.06);
  border-bottom: 1px solid rgba(10, 34, 57, 0.06);
}
.iki-impact-bg {
  position: absolute; inset: 0;
  background-position: center; background-size: cover;
  opacity: 0.16;
}
.iki-impact-shade {
  position: absolute; inset: 0;
  background:
    radial-gradient(640px 360px at 88% 8%, rgba(227, 30, 36, 0.06), transparent 60%),
    linear-gradient(110deg, rgba(255, 255, 255, 0.97) 0%, rgba(255, 255, 255, 0.92) 48%, rgba(244, 249, 255, 0.82) 100%);
}
.iki-impact-inner {
  position: relative;
  display: grid; grid-template-columns: 0.9fr 1.1fr;
  gap: clamp(2rem, 5vw, 4.5rem); align-items: center;
}
.iki-impact-sub {
  margin: 1rem 0 0; max-width: 420px;
  color: #4B5B70; font-size: 0.9rem; line-height: 1.8;
}
.iki-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.iki-stat {
  padding: 1.5rem 1.55rem; border-radius: 18px;
  border: 1px solid rgba(10, 34, 57, 0.08);
  background: #FFFFFF;
  box-shadow: 0 20px 44px -28px rgba(10, 34, 57, 0.55);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.iki-stat:hover {
  transform: translateY(-3px);
  box-shadow: 0 26px 50px -28px rgba(10, 34, 57, 0.6);
}
.iki-stat strong {
  display: block; color: var(--iki-navy);
  font-family: "Sora", sans-serif;
  font-size: clamp(2.4rem, 4.4vw, 3.2rem);
  font-weight: 800; letter-spacing: -0.03em; line-height: 1.05;
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum";
}
.iki-stat strong span { display: inline-block; }
.iki-stat > span {
  display: block; margin-top: 0.55rem;
  color: #475569; font-size: 0.85rem; font-weight: 600;
  letter-spacing: 0.01em;
}

/* SERVICES */
.iki-services { background: var(--iki-bg); }
.iki-services-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
.iki-service {
  display: flex; flex-direction: column; overflow: hidden;
  border-radius: 20px; border: 1px solid var(--iki-line);
  background: #FFFFFF;
  box-shadow: 0 14px 34px -26px rgba(10, 34, 57, 0.45);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.iki-service:hover {
  transform: translateY(-6px);
  box-shadow: 0 26px 50px -28px rgba(10, 34, 57, 0.5);
}
.iki-service-media {
  position: relative; height: 200px; overflow: hidden; background: #E8F0F8;
}
.iki-service-media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.iki-service:hover .iki-service-media img { transform: scale(1.06); }
.iki-service-icon {
  position: absolute; left: 14px; bottom: 14px;
  display: grid; place-items: center;
  width: 44px; height: 44px; border-radius: 12px;
  color: #FFFFFF;
  background: linear-gradient(135deg, var(--iki-blue), var(--iki-blue-deep));
  box-shadow: 0 12px 24px -12px rgba(27, 108, 181, 0.7);
  font-size: 1.15rem;
}
.iki-service-body { padding: 1.4rem 1.35rem 1.45rem; display: flex; flex-direction: column; flex: 1; }
.iki-service-body h3 {
  color: var(--iki-navy); font-size: 1.04rem; font-weight: 700;
  line-height: 1.4; margin: 0 0 0.6rem;
}
.iki-service-body p { margin: 0 0 1.1rem; color: var(--iki-muted); font-size: 0.84rem; line-height: 1.75; flex: 1; }
.iki-service-body a {
  display: inline-flex; align-items: center; gap: 0.45rem;
  color: var(--iki-blue); font-size: 0.76rem; font-weight: 800;
}
.iki-service-body a:hover { color: var(--iki-red); }

/* PROJECTS — equal-height cards with footer pinned to bottom */
.iki-projects { background: #FFFFFF; }
.iki-projects-grid {
  display: grid; grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem; align-items: stretch;
}
.iki-project {
  display: flex; flex-direction: column; overflow: hidden;
  height: 100%;
  border-radius: 20px; border: 1px solid var(--iki-line);
  background: #FFFFFF; color: inherit;
  box-shadow: 0 14px 34px -26px rgba(10, 34, 57, 0.45);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.iki-project:hover {
  transform: translateY(-6px);
  box-shadow: 0 26px 50px -28px rgba(10, 34, 57, 0.5);
}
.iki-project-media {
  position: relative; height: 200px; flex: 0 0 200px; overflow: hidden; background: #E8F0F8;
}
.iki-project-media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.iki-project:hover .iki-project-media img { transform: scale(1.05); }
.iki-status {
  position: absolute; top: 12px; left: 12px;
  padding: 0.35rem 0.65rem; border-radius: 999px;
  background: #FFFFFF; color: var(--iki-navy);
  font-size: 0.58rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
}
.iki-status.ongoing { background: var(--iki-green); color: #FFFFFF; }
.iki-project-body {
  display: flex; flex-direction: column; flex: 1;
  padding: 1.3rem;
}
.iki-project-meta {
  display: flex; justify-content: space-between; gap: 0.75rem;
  margin-bottom: 0.7rem;
  color: var(--iki-blue);
  font-size: 0.6rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
}
.iki-project-meta span:last-child { color: #A5B0C0; }
.iki-project-body h3 {
  color: var(--iki-navy); font-size: 0.98rem; font-weight: 700;
  line-height: 1.5; margin: 0 0 0.75rem; min-height: 3rem;
}
.iki-project-funder {
  display: inline-flex; align-items: center; gap: 0.45rem;
  margin: 0 0 1.15rem; color: var(--iki-muted); font-size: 0.72rem;
}
.iki-project .iki-more {
  margin-top: auto;
  padding-top: 0.15rem;
  border-top: 1px solid var(--iki-line);
}
.iki-more {
  display: inline-flex; align-items: center; gap: 0.45rem;
  color: var(--iki-blue); font-size: 0.72rem; font-weight: 800;
  padding-top: 0.9rem;
}

/* NEWS */
.iki-news { background: var(--iki-bg); }
.iki-news-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; align-items: stretch; }
.iki-news-card {
  display: flex; flex-direction: column; overflow: hidden;
  height: 100%;
  border-radius: 20px; border: 1px solid var(--iki-line);
  background: #FFFFFF; color: inherit;
  box-shadow: 0 14px 34px -26px rgba(10, 34, 57, 0.45);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.iki-news-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 26px 50px -28px rgba(10, 34, 57, 0.5);
}
.iki-news-media {
  position: relative; height: 200px; overflow: hidden; background: #E8F0F8;
}
.iki-news-media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.iki-news-card:hover .iki-news-media img { transform: scale(1.05); }
.iki-news-placeholder {
  display: grid; place-items: center; height: 100%;
  color: var(--iki-blue); font-size: 2rem;
  background: linear-gradient(135deg, #E8F3FF, #F0FAE9);
}
.iki-chip {
  position: absolute; left: 12px; bottom: 12px;
  padding: 0.35rem 0.65rem; border-radius: 999px;
  background: rgba(10, 34, 57, 0.85); color: #FFFFFF;
  font-size: 0.58rem; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase;
}
.iki-news-body { padding: 1.3rem; display: flex; flex-direction: column; flex: 1; }
.iki-news-date {
  color: var(--iki-red); font-size: 0.64rem; font-weight: 800;
  letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 0.55rem;
}
.iki-news-body h3 {
  color: var(--iki-navy); font-size: 1rem; font-weight: 700;
  line-height: 1.5; margin: 0 0 0.6rem;
}
.iki-news-body p { margin: 0 0 1.1rem; color: var(--iki-muted); font-size: 0.82rem; line-height: 1.75; flex: 1; }
.iki-news-body .iki-more { margin-top: auto; padding-top: 0; }

/* GALLERY — exactly 5 photos: 1 big + 4 small */
.iki-gallery { background: #FFFFFF; }
.iki-gallery-grid {
  display: grid;
  grid-template-columns: 1.65fr 1fr 1fr;
  grid-template-rows: 175px 175px;
  gap: 0.85rem;
}
.iki-gallery-item {
  position: relative; display: block;
  overflow: hidden; border-radius: 16px; background: #E8F0F8;
}
.iki-gallery-item.big { grid-column: 1; grid-row: 1 / span 2; }
.iki-gallery-item img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.55s ease; }
.iki-gallery-item:hover img { transform: scale(1.07); }
.iki-gallery-cap {
  position: absolute; inset: auto 0 0 0;
  padding: 1.1rem 0.95rem 0.8rem;
  background: linear-gradient(0deg, rgba(6, 22, 40, 0.88), transparent);
  color: #FFFFFF;
  display: flex; flex-direction: column; gap: 0.15rem;
}
.iki-gallery-cap small {
  font-size: 0.56rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;
  color: var(--iki-sky);
}
.iki-gallery-cap strong {
  font-family: "Sora", sans-serif; font-size: 0.78rem; line-height: 1.35;
}
.iki-gallery-item.big .iki-gallery-cap strong { font-size: 1.02rem; }

/* PUBLICATIONS */
.iki-pubs { background: var(--iki-bg); }
.iki-pub-list { display: grid; gap: 1rem; }
.iki-pub {
  display: grid; grid-template-columns: 120px 1fr; gap: 1.25rem;
  padding: 1.1rem;
  border-radius: 18px; border: 1px solid var(--iki-line);
  background: #FFFFFF;
  box-shadow: 0 14px 34px -28px rgba(10, 34, 57, 0.45);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.iki-pub:hover {
  transform: translateY(-3px);
  box-shadow: 0 22px 44px -30px rgba(10, 34, 57, 0.5);
}
.iki-pub-cover {
  display: grid; place-items: center;
  height: 140px; border-radius: 12px; overflow: hidden;
  background: linear-gradient(135deg, #E8F3FF, #F0FAE9);
  color: var(--iki-blue); font-size: 2rem;
}
.iki-pub-cover img { width: 100%; height: 100%; object-fit: cover; }
.iki-pub-type {
  display: inline-flex; align-items: center; gap: 0.4rem;
  color: var(--iki-red);
  font-size: 0.6rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase;
}
.iki-pub-body h3 {
  color: var(--iki-navy); font-size: 1rem; font-weight: 700;
  line-height: 1.45; margin: 0.45rem 0 0.5rem;
}
.iki-pub-authors {
  margin: 0 0 0.5rem; color: var(--iki-blue);
  font-size: 0.78rem; font-weight: 600; line-height: 1.6;
}
.iki-pub-abstract { margin: 0 0 0.9rem; color: var(--iki-muted); font-size: 0.82rem; line-height: 1.7; }
.iki-pub-actions { display: flex; flex-wrap: wrap; gap: 1.1rem; }

/* PARTNERS — compact cards */
.iki-partners { background: #FFFFFF; }
.iki-partners-head { text-align: center; max-width: 620px; margin: 0 auto 2rem; }
.iki-partners-head .iki-eyebrow { justify-content: center; }
.iki-partners-head p { margin: 0.9rem 0 0; color: var(--iki-muted); font-size: 0.9rem; line-height: 1.8; }
.iki-partners-grid {
  display: flex; flex-wrap: wrap; justify-content: center;
  gap: 0.65rem;
}
.iki-partner {
  flex: 0 0 auto;
  width: 128px;
  min-height: 66px;
  padding: 0.5rem 0.65rem;
  display: flex; align-items: center; justify-content: center;
  border-radius: 12px; border: 1px solid var(--iki-line);
  background: #FFFFFF; color: var(--iki-navy);
  text-align: center; font-size: 0.66rem; font-weight: 800; line-height: 1.3;
  overflow: hidden;
  box-shadow: 0 10px 22px -20px rgba(10, 34, 57, 0.45);
  transition: transform 0.25s ease, border-color 0.25s ease, background 0.25s ease;
}
.iki-partner:hover {
  transform: translateY(-2px);
  border-color: rgba(27, 108, 181, 0.35);
  background: #FAFCFF;
}
.iki-partner img {
  width: auto; height: auto;
  max-width: 100%; max-height: 36px;
  object-fit: contain;
  background: transparent;
}

/* CONTACT — light */
.iki-contact {
  position: relative; overflow: hidden;
  padding: clamp(3rem, 5.5vw, 4.5rem) 0;
  background:
    radial-gradient(700px 380px at 88% 0%, rgba(227, 30, 36, 0.08), transparent 60%),
    radial-gradient(600px 340px at 0% 100%, rgba(122, 193, 67, 0.10), transparent 60%),
    linear-gradient(135deg, #FFFFFF 0%, #F3F9FF 100%);
  border-top: 1px solid rgba(10, 34, 57, 0.07);
}
.iki-contact-inner {
  display: flex; align-items: center; justify-content: space-between;
  gap: 2rem; flex-wrap: wrap;
}
.iki-contact p {
  margin: 0.9rem 0 0; max-width: 520px;
  color: var(--iki-muted); font-size: 0.9rem; line-height: 1.8;
}
.iki-contact-actions {
  display: flex; flex-direction: column; align-items: flex-start; gap: 1rem;
}

/* RESPONSIVE */
@media (max-width: 1199px) {
  .iki-cred-grid { grid-template-columns: 1fr 1fr; }
  .iki-cred-intro { grid-column: 1 / -1; }
  .iki-hero-aside { display: none; }
}

@media (max-width: 991px) {
  .iki-about-grid,
  .iki-impact-inner { grid-template-columns: 1fr; }
  .iki-services-grid,
  .iki-projects-grid,
  .iki-news-grid { grid-template-columns: repeat(2, 1fr); }
  .iki-about-visual { max-width: 520px; }
  .iki-gallery-grid {
    grid-template-columns: 1.5fr 1fr 1fr;
    grid-template-rows: 150px 150px;
  }
}

@media (max-width: 767px) {
  .iki-hero { min-height: max(580px, calc(100vh - 60px)); }
  .iki-hero-inner { padding-top: 2.5rem; padding-bottom: 4.75rem; }
  .iki-hero h1 { font-size: clamp(2.05rem, 9.5vw, 2.9rem); letter-spacing: -0.02em; }
  .iki-hero-copy > p { font-size: 0.92rem; }
  .iki-hero-facts { flex-direction: column; gap: 0.55rem; }
  .iki-hero-scroll { display: none; }
  .iki-head-row { align-items: flex-start; }
  .iki-services-grid,
  .iki-projects-grid,
  .iki-news-grid { grid-template-columns: 1fr; }
  .iki-stats { grid-template-columns: 1fr 1fr; gap: 0.7rem; }
  .iki-stat { padding: 1.15rem 1.05rem; }
  .iki-stat strong { font-size: clamp(1.9rem, 8vw, 2.4rem); }
  .iki-stat > span { font-size: 0.78rem; }
  .iki-about-visual { padding: 0 1.75rem 2rem 0; }
  .iki-about-main { height: 300px; }
  .iki-about-small { height: 150px; bottom: 2.5rem; }
  .iki-about-badge { width: 100px; height: 96px; }
  .iki-pub { grid-template-columns: 92px 1fr; gap: 0.9rem; padding: 0.9rem; }
  .iki-pub-cover { height: 112px; }
  .iki-partners-grid { gap: 0.5rem; }
  .iki-partner { width: 110px; min-height: 60px; padding: 0.45rem 0.55rem; font-size: 0.6rem; border-radius: 11px; }
  .iki-partner img { max-height: 30px; }
  .iki-contact-inner { flex-direction: column; align-items: flex-start; }
  .iki-contact-actions { width: 100%; }

  /* Gallery: big image on top, 4 small below (2 x 2) */
  .iki-gallery-grid {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 200px 130px 130px;
    gap: 0.65rem;
  }
  .iki-gallery-item.big {
    grid-column: 1 / -1;
    grid-row: 1;
  }
  .iki-gallery-item.big .iki-gallery-cap strong { font-size: 0.92rem; }
}

@media (max-width: 420px) {
  .iki-hero-actions { flex-direction: column; align-items: stretch; }
  .iki-btn { width: 100%; }
  .iki-hero-dots { gap: 0.35rem; }
  .iki-hero-dots button { width: 22px; }
  .iki-hero-dots button.active { width: 36px; }
  .iki-cred-grid { grid-template-columns: 1fr; }
  .iki-gallery-grid { grid-template-rows: 180px 115px 115px; }
  .iki-partner { width: 100px; min-height: 56px; }
  .iki-stats { grid-template-columns: 1fr 1fr; }
  .iki-stat { padding: 1rem 0.9rem; }
  .iki-stat strong { font-size: 1.85rem; }
}

@media (prefers-reduced-motion: reduce) {
  .iki-hero-bg { animation: none; }
  .iki-home *,
  .iki-home *::before,
  .iki-home *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;