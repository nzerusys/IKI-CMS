"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { apiFetch, mediaUrl } from "@/lib/api";

// ---------- shapes ----------
type ListItem = { type: "bullet" | "number"; text: string };

type BackendGallery = {
  id: number;
  cover_image: string | null;
  featured: boolean;
  created_at: string;
  images?: { id: number; image: string | null }[];
};

type BackendProject = {
  id: number;
  title: string;
  project_code: string;
  research_area: string;
  research_area_display: string;
  status: string;
  status_display: string;
  description: string;
  objectives: ListItem[];
  key_findings: ListItem[];
  methodology: string;
  start_date: string | null;
  end_date: string | null;
  location: string;
  funder: string;
  lead_researcher: string;
  partners: string[];
  related_publications: ListItem[];
  cover_image: string | null;
  include_objectives: boolean;
  include_key_findings: boolean;
  include_methodology: boolean;
  include_timeline: boolean;
  include_location: boolean;
  include_funder: boolean;
  include_lead: boolean;
  include_partners: boolean;
  include_publications_refs: boolean;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type Project = {
  id: number;
  title: string;
  code: string;
  area: string;
  areaLabel: string;
  status: string;
  statusLabel: string;
  description: string;
  objectives: ListItem[];
  keyFindings: ListItem[];
  methodology: string;
  startDate: string | null;
  endDate: string | null;
  location: string;
  funder: string;
  leadResearcher: string;
  partners: string[];
  publications: ListItem[];
  coverImage: string | null;
  include: {
    objectives: boolean;
    keyFindings: boolean;
    methodology: boolean;
    timeline: boolean;
    location: boolean;
    funder: boolean;
    lead: boolean;
    partners: boolean;
    publications: boolean;
  };
  featured: boolean;
  displayOrder: number;
};

function transformProject(b: BackendProject): Project {
  return {
    id: b.id,
    title: b.title,
    code: b.project_code || "",
    area: b.research_area || "",
    areaLabel: b.research_area_display || b.research_area || "",
    status: b.status || "",
    statusLabel: b.status_display || b.status || "",
    description: b.description || "",
    objectives: b.objectives || [],
    keyFindings: b.key_findings || [],
    methodology: b.methodology || "",
    startDate: b.start_date,
    endDate: b.end_date,
    location: b.location || "",
    funder: b.funder || "",
    leadResearcher: b.lead_researcher || "",
    partners: b.partners || [],
    publications: b.related_publications || [],
    coverImage: b.cover_image ? mediaUrl(b.cover_image) : null,
    include: {
      objectives: b.include_objectives,
      keyFindings: b.include_key_findings,
      methodology: b.include_methodology,
      timeline: b.include_timeline,
      location: b.include_location,
      funder: b.include_funder,
      lead: b.include_lead,
      partners: b.include_partners,
      publications: b.include_publications_refs,
    },
    featured: b.featured,
    displayOrder: b.display_order ?? 0,
  };
}

// ---------- fallback seed projects (used only if backend returns empty) ----------
const FALLBACK_PROJECTS: Project[] = [
  {
    id: -1,
    title: "Community Based Rural Land Development Project — Ministry of Lands (2010)",
    code: "IKI-2010-001",
    area: "rural_development",
    areaLabel: "Rural Development",
    status: "completed",
    statusLabel: "Completed",
    description:
      "An evaluation of the Community Based Rural Land Development Project implemented with the Ministry of Lands in 2010, focusing on land tenure security, community participation, and rural livelihoods in Malawi.",
    objectives: [
      { type: "bullet", text: "Assess the impact of community-based land development on rural livelihoods." },
      { type: "bullet", text: "Evaluate community participation and land governance outcomes." },
    ],
    keyFindings: [
      { type: "bullet", text: "Improved land tenure documentation and community awareness of land rights." },
      { type: "bullet", text: "Strengthened local land management committees and dispute-resolution mechanisms." },
    ],
    methodology:
      "Mixed-methods evaluation combining household surveys, focus group discussions, key informant interviews, and desk review of land records.",
    startDate: "2010-01-01",
    endDate: "2010-12-31",
    location: "Malawi",
    funder: "Ministry of Lands",
    leadResearcher: "IKI Research Team",
    partners: ["Ministry of Lands"],
    publications: [],
    coverImage: null,
    include: {
      objectives: true,
      keyFindings: true,
      methodology: true,
      timeline: true,
      location: true,
      funder: true,
      lead: true,
      partners: true,
      publications: false,
    },
    featured: true,
    displayOrder: 1,
  },
  {
    id: -2,
    title: "Building Education Foundations through Innovation & Technology (BEFIT) Evaluation — World Bank (2024–2025)",
    code: "IKI-2024-002",
    area: "education",
    areaLabel: "Education",
    status: "ongoing",
    statusLabel: "Ongoing",
    description:
      "Impact evaluation of the BEFIT programme, which integrates innovation and technology into foundational literacy and numeracy instruction in Malawian primary schools.",
    objectives: [
      { type: "bullet", text: "Measure the effect of BEFIT on early grade literacy and numeracy outcomes." },
      { type: "bullet", text: "Assess implementation fidelity and classroom technology adoption." },
    ],
    keyFindings: [
      { type: "bullet", text: "Interim results show improved foundational reading fluency in supported schools." },
      { type: "bullet", text: "Teacher coaching and digital materials are key drivers of implementation quality." },
    ],
    methodology:
      "Cluster-randomised controlled trial with baseline and endline assessments, classroom observations, and teacher surveys.",
    startDate: "2024-01-01",
    endDate: "2025-12-31",
    location: "Malawi",
    funder: "World Bank",
    leadResearcher: "IKI Evaluation Team",
    partners: ["World Bank", "Ministry of Education"],
    publications: [],
    coverImage: null,
    include: {
      objectives: true,
      keyFindings: true,
      methodology: true,
      timeline: true,
      location: true,
      funder: true,
      lead: true,
      partners: true,
      publications: false,
    },
    featured: true,
    displayOrder: 2,
  },
  {
    id: -3,
    title:
      "The World Bank Baseline and Impact Evaluation of Malawi's Technical Vocational Skills Training for Orphans, Vulnerable and Affected Youth — World Bank (2010–2011)",
    code: "IKI-2010-003",
    area: "vocational_training",
    areaLabel: "Vocational Training",
    status: "completed",
    statusLabel: "Completed",
    description:
      "Baseline and impact evaluation of technical vocational skills training targeting orphans, vulnerable, and affected youth in Malawi, commissioned by the World Bank.",
    objectives: [
      { type: "bullet", text: "Establish baseline skills and employment status of vulnerable youth." },
      { type: "bullet", text: "Evaluate the impact of TVET training on employability and income." },
    ],
    keyFindings: [
      { type: "bullet", text: "TVET participation increased post-training employment and self-employment rates." },
      { type: "bullet", text: "Targeted support for vulnerable youth improved retention in training programmes." },
    ],
    methodology:
      "Baseline and follow-up surveys with treatment and comparison groups, plus qualitative interviews with trainees and trainers.",
    startDate: "2010-01-01",
    endDate: "2011-12-31",
    location: "Malawi",
    funder: "World Bank",
    leadResearcher: "IKI Research Team",
    partners: ["World Bank", "Ministry of Youth"],
    publications: [],
    coverImage: null,
    include: {
      objectives: true,
      keyFindings: true,
      methodology: true,
      timeline: true,
      location: true,
      funder: true,
      lead: true,
      partners: true,
      publications: false,
    },
    featured: false,
    displayOrder: 3,
  },
  {
    id: -4,
    title:
      "Information and Communications Technology (ICT) to Improve Health Services for Mothers & Children in Malawi — Concern / University (2010–2013)",
    code: "IKI-2010-004",
    area: "health",
    areaLabel: "Health",
    status: "completed",
    statusLabel: "Completed",
    description:
      "Evaluation of ICT-enabled health service interventions aimed at improving maternal and child health outcomes in Malawi, conducted with Concern and university partners.",
    objectives: [
      { type: "bullet", text: "Assess the use of ICT tools in maternal and child health service delivery." },
      { type: "bullet", text: "Measure improvements in service access, timeliness, and quality." },
    ],
    keyFindings: [
      { type: "bullet", text: "ICT-supported reporting improved timeliness of maternal health data." },
      { type: "bullet", text: "Community health workers reported better coordination with facilities." },
    ],
    methodology:
      "Mixed-methods evaluation with facility audits, health worker surveys, and household interviews.",
    startDate: "2010-01-01",
    endDate: "2013-12-31",
    location: "Malawi",
    funder: "Concern Worldwide / University Partner",
    leadResearcher: "IKI Health Research Team",
    partners: ["Concern Worldwide", "University Partner"],
    publications: [],
    coverImage: null,
    include: {
      objectives: true,
      keyFindings: true,
      methodology: true,
      timeline: true,
      location: true,
      funder: true,
      lead: true,
      partners: true,
      publications: false,
    },
    featured: false,
    displayOrder: 4,
  },
  {
    id: -5,
    title:
      "Prospective Impact Evaluation of Incentivized Voluntary Medical Male Circumcision Demand-Generation Strategies — World Bank / National AIDS Commission (2014–2016)",
    code: "IKI-2014-005",
    area: "health",
    areaLabel: "Health",
    status: "completed",
    statusLabel: "Completed",
    description:
      "Prospective impact evaluation of demand-generation strategies for voluntary medical male circumcision (VMMC) in Malawi, commissioned by the World Bank and the National AIDS Commission.",
    objectives: [
      { type: "bullet", text: "Evaluate the effectiveness of incentivized VMMC demand-generation approaches." },
      { type: "bullet", text: "Assess uptake, equity, and cost-effectiveness of demand strategies." },
    ],
    keyFindings: [
      { type: "bullet", text: "Incentivized demand generation significantly increased VMMC uptake among target age groups." },
      { type: "bullet", text: "Community outreach and peer mobilisation enhanced referral completion." },
    ],
    methodology:
      "Prospective quasi-experimental design with catchment-area comparisons, client exit interviews, and cost analysis.",
    startDate: "2014-01-01",
    endDate: "2016-12-31",
    location: "Malawi",
    funder: "World Bank / National AIDS Commission",
    leadResearcher: "IKI HIV & Health Team",
    partners: ["World Bank", "National AIDS Commission"],
    publications: [],
    coverImage: null,
    include: {
      objectives: true,
      keyFindings: true,
      methodology: true,
      timeline: true,
      location: true,
      funder: true,
      lead: true,
      partners: true,
      publications: false,
    },
    featured: false,
    displayOrder: 5,
  },
  {
    id: -6,
    title:
      "Impact Evaluation of the Early Grade Reading Activity (EGRA) / National Reading Program — Abt Associates, USAID / Ministry of Education (2014–2020)",
    code: "IKI-2014-006",
    area: "education",
    areaLabel: "Education",
    status: "completed",
    statusLabel: "Completed",
    description:
      "Impact evaluation of the Early Grade Reading Activity (EGRA) and National Reading Program in Malawi, in partnership with Abt Associates, USAID, and the Ministry of Education.",
    objectives: [
      { type: "bullet", text: "Measure early grade reading outcomes under the National Reading Program." },
      { type: "bullet", text: "Assess the effectiveness of teacher training and reading materials." },
    ],
    keyFindings: [
      { type: "bullet", text: "Significant gains in oral reading fluency and letter-sound knowledge in supported schools." },
      { type: "bullet", text: "Regular coaching and access to decodable readers were associated with stronger outcomes." },
    ],
    methodology:
      "Longitudinal impact evaluation using EGRA assessments, school and classroom observations, and teacher surveys.",
    startDate: "2014-01-01",
    endDate: "2020-12-31",
    location: "Malawi",
    funder: "Abt Associates, USAID / Ministry of Education",
    leadResearcher: "IKI Education Evaluation Team",
    partners: ["Abt Associates", "USAID", "Ministry of Education"],
    publications: [],
    coverImage: null,
    include: {
      objectives: true,
      keyFindings: true,
      methodology: true,
      timeline: true,
      location: true,
      funder: true,
      lead: true,
      partners: true,
      publications: false,
    },
    featured: false,
    displayOrder: 6,
  },
];

function formatDate(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short" });
}

function formatTimeline(p: Project): string {
  const s = formatDate(p.startDate);
  const e = formatDate(p.endDate);
  if (s && e) return `${s} – ${e}`;
  if (s) return `From ${s}`;
  if (e) return `Until ${e}`;
  return "";
}

function getInitials(title: string): string {
  return (
    title
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "P"
  );
}

function readDeepLinkProjectId(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("project");
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n)) return n;
    }
    const match = /^#project-(\d+)$/.exec(window.location.hash);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) return n;
    }
  } catch {
    /* ignore */
  }
  return null;
}

// ============================================================
// PAGE
// ============================================================

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroImage, setHeroImage] = useState<string | null>(null);

  // Deep-link target id captured once on mount (client only).
  const [deepLinkId] = useState<number | null>(() => readDeepLinkProjectId());

  // Id of a project the user clicked directly.
  const [manualSelectedId, setManualSelectedId] = useState<number | null>(null);

  // When the user closes a deep-linked modal we must not reopen it.
  const [deepLinkDismissed, setDeepLinkDismissed] = useState(false);

  const [activeArea, setActiveArea] = useState<string>("all");
  const [query, setQuery] = useState("");

  // ---------- fetch projects (with fallback endpoint) ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        let data: BackendProject[];
        try {
          data = await apiFetch("/api/public/research/");
        } catch {
          data = await apiFetch("/api/public/projects/");
        }
        if (cancelled) return;
        if (data && data.length > 0) {
          setProjects(data.map(transformProject));
        } else {
          setProjects(FALLBACK_PROJECTS);
        }
      } catch (err) {
        if (!cancelled) {
          setProjects(FALLBACK_PROJECTS);
          setError(
            err instanceof Error ? err.message : "Could not load projects."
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
        // Non-fatal
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---------- derived selected project (no setState in effect!) ----------
  const selectedId: number | null =
    manualSelectedId !== null
      ? manualSelectedId
      : deepLinkDismissed
      ? null
      : deepLinkId;

  const selected = useMemo<Project | null>(() => {
    if (selectedId === null) return null;
    return projects.find((p) => p.id === selectedId) ?? null;
  }, [selectedId, projects]);

  // ---------- close modal + clear deep-link params ----------
  const closeModal = useCallback(() => {
    setManualSelectedId(null);
    setDeepLinkDismissed(true);

    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    let changed = false;

    if (url.searchParams.has("project")) {
      url.searchParams.delete("project");
      changed = true;
    }
    if (/^#project-\d+$/.test(url.hash)) {
      url.hash = "";
      changed = true;
    }
    if (changed) {
      window.history.replaceState(
        {},
        "",
        url.pathname + (url.search || "") + (url.hash || "")
      );
    }
  }, []);

  // ---------- modal: lock scroll + Escape ----------
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [selected, closeModal]);

  const openProject = (p: Project) => {
    setDeepLinkDismissed(false);
    setManualSelectedId(p.id);
  };

  // ---------- areas for filter ----------
  const areas = useMemo(() => {
    const m = new Map<string, { key: string; label: string; count: number }>();
    projects.forEach((p) => {
      const existing = m.get(p.area);
      if (existing) existing.count += 1;
      else m.set(p.area, { key: p.area, label: p.areaLabel, count: 1 });
    });
    return Array.from(m.values()).sort((a, b) => b.count - a.count);
  }, [projects]);

  // ---------- filtered & sorted ----------
  const visible = useMemo(() => {
    const base = [...projects].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      return a.title.localeCompare(b.title);
    });

    const byArea =
      activeArea === "all"
        ? base
        : base.filter((p) => p.area === activeArea);

    const q = query.trim().toLowerCase();
    if (!q) return byArea;
    return byArea.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.funder.toLowerCase().includes(q) ||
        p.partners.some((x) => x.toLowerCase().includes(q))
    );
  }, [projects, activeArea, query]);

  const featuredProjects = useMemo(
    () =>
      projects
        .filter((p) => p.featured)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [projects]
  );

  // ---------- context-aware "Get in touch" link ----------
  const contactHref = useMemo(() => {
    const params = new URLSearchParams();

    if (selected) {
      params.set("subject", `Project enquiry: ${selected.title}`);
      params.set("project", String(selected.id));
    } else if (activeArea !== "all") {
      const area = areas.find((a) => a.key === activeArea);
      params.set(
        "subject",
        `Research enquiry: ${area?.label ?? activeArea}`
      );
    } else {
      params.set("subject", "Research & projects enquiry");
    }

    const qs = params.toString();
    return qs ? `/contact?${qs}` : "/contact";
  }, [selected, activeArea, areas]);

  return (
    <>
      <PageHero
        badge="Research & Projects"
        title="Evidence that drives real-world impact."
        subtitle="Explore our evaluations, baseline studies, and research programmes delivered with government, development partners, and academic institutions across Malawi and beyond."
        image={heroImage}
      />

      <section className="iki-projects-section">
        <div className="iki-projects-container">
          {/* Stats */}
          {!loading && projects.length > 0 && (
            <div className="iki-projects-stats">
              <div className="iki-projects-stat">
                <span className="iki-projects-stat-num">
                  {projects.length}
                </span>
                <span className="iki-projects-stat-label">
                  {projects.length === 1 ? "Project" : "Projects"}
                </span>
              </div>
              <div className="iki-projects-stat">
                <span className="iki-projects-stat-num">{areas.length}</span>
                <span className="iki-projects-stat-label">
                  {areas.length === 1 ? "Sector" : "Sectors"}
                </span>
              </div>
              <div className="iki-projects-stat">
                <span className="iki-projects-stat-num">
                  {featuredProjects.length}
                </span>
                <span className="iki-projects-stat-label">Featured</span>
              </div>
            </div>
          )}

          {/* Featured */}
          {!loading && featuredProjects.length > 0 && (
            <div className="iki-projects-featured">
              <div className="iki-projects-head">
                <span className="iki-kicker-pill">Featured Projects</span>
                <h2 className="iki-section-title">Signature research</h2>
                <p className="iki-lead">
                  High-impact studies shaping policy and programmes.
                </p>
              </div>

              <div className="iki-projects-featured-grid">
                {featuredProjects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="iki-project-featured-card"
                    onClick={() => openProject(p)}
                    aria-label={`View ${p.title}`}
                  >
                    <div className="iki-project-circle-wrap">
                      <div className="iki-project-circle">
                        {p.coverImage ? (
                          <img
                            src={p.coverImage}
                            alt={p.title}
                            loading="lazy"
                          />
                        ) : (
                          <div className="iki-project-circle-initials">
                            {getInitials(p.title)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="iki-project-featured-body">
                      <span className="iki-project-status-pill">
                        {p.statusLabel}
                      </span>
                      <h3>{p.title}</h3>
                      {p.funder && (
                        <p className="iki-project-funder">
                          <i className="bi bi-bank2"></i> {p.funder}
                        </p>
                      )}
                      <span className="iki-project-link">
                        View project <i className="bi bi-arrow-right"></i>
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Directory */}
          <div className="iki-projects-all">
            <div className="iki-projects-head">
              <span className="iki-kicker-pill">Project Portfolio</span>
              <h2 className="iki-section-title">All research projects</h2>
              <p className="iki-lead">
                Browse evaluations, baseline studies, and research assignments.
              </p>
            </div>

            {loading ? (
              <div className="iki-projects-grid">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="iki-project-tile iki-project-skel">
                    <div className="iki-project-tile-circle" />
                    <div className="iki-project-skel-bar" />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="iki-projects-toolbar">
                  <div className="iki-projects-filters">
                    <button
                      type="button"
                      className={`iki-filter-tab ${
                        activeArea === "all" ? "is-active" : ""
                      }`}
                      onClick={() => setActiveArea("all")}
                    >
                      All{" "}
                      <span className="iki-filter-count">
                        {projects.length}
                      </span>
                    </button>
                    {areas.map((a) => (
                      <button
                        key={a.key}
                        type="button"
                        className={`iki-filter-tab ${
                          activeArea === a.key ? "is-active" : ""
                        }`}
                        onClick={() => setActiveArea(a.key)}
                      >
                        {a.label}{" "}
                        <span className="iki-filter-count">{a.count}</span>
                      </button>
                    ))}
                  </div>

                  <div className="iki-projects-search">
                    <i className="bi bi-search"></i>
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search projects, funders, partners..."
                      aria-label="Search projects"
                    />
                  </div>
                </div>

                {error && (
                  <p className="iki-projects-note">
                    Showing local sample projects — backend note: {error}
                  </p>
                )}

                {visible.length === 0 ? (
                  <div className="iki-projects-empty">
                    <p>No projects match your filter.</p>
                  </div>
                ) : (
                  <div className="iki-projects-grid">
                    {visible.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="iki-project-tile"
                        onClick={() => openProject(p)}
                        aria-label={`View ${p.title}`}
                      >
                        {/* Circle image only — title now lives BELOW */}
                        <div className="iki-project-tile-circle">
                          {p.coverImage ? (
                            <img
                              src={p.coverImage}
                              alt={p.title}
                              loading="lazy"
                            />
                          ) : (
                            <div className="iki-project-circle-initials">
                              {getInitials(p.title)}
                            </div>
                          )}

                          {/* Hover overlay — actions only */}
                          <div className="iki-project-tile-overlay">
                            <div className="iki-project-tile-actions">
                              <span className="iki-project-eye-btn">
                                <i className="bi bi-eye-fill"></i>
                              </span>
                              <span className="iki-project-eye-btn">
                                <i className="bi bi-arrow-up-right"></i>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Title row — always visible, below the circle */}
                        <div className="iki-project-tile-title">
                          {p.title}
                        </div>

                        {/* Meta row */}
                        <div className="iki-project-tile-meta">
                          <span className="iki-project-status-pill">
                            {p.statusLabel}
                          </span>
                          {p.funder && (
                            <span className="iki-project-tile-funder">
                              {p.funder}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* CTA */}
          <div className="iki-projects-cta">
            <div className="iki-projects-cta-text">
              <span className="iki-projects-cta-icon" aria-hidden="true">
                <i className="bi bi-clipboard2-data-fill"></i>
              </span>
              <div className="iki-projects-cta-copy">
                <strong>Have a research or evaluation idea?</strong>
                <span className="iki-projects-cta-sub">
                  Partner with our team to design, collect, analyse, and
                  communicate rigorous evidence.
                </span>
              </div>
            </div>
            <Link href={contactHref} className="iki-btn-primary">
              Get in touch <i className="bi bi-arrow-right ms-1"></i>
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Modal ---------- */}
      {selected && (
        <div
          className="iki-project-modal-backdrop"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="iki-project-modal-title"
        >
          <div
            className="iki-project-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="iki-project-modal-close"
              onClick={closeModal}
              aria-label="Close project details"
              autoFocus
            >
              <i className="bi bi-x-lg"></i>
            </button>

            <div className="iki-project-modal-header">
              <div className="iki-project-modal-thumb">
                {selected.coverImage ? (
                  <img src={selected.coverImage} alt={selected.title} />
                ) : (
                  <div className="iki-project-circle-initials">
                    {getInitials(selected.title)}
                  </div>
                )}
              </div>
              <div className="iki-project-modal-headline">
                <div className="iki-project-badges">
                  <span className="iki-project-status-pill">
                    {selected.statusLabel}
                  </span>
                  {selected.areaLabel && (
                    <span className="iki-project-area-pill">
                      {selected.areaLabel}
                    </span>
                  )}
                  {selected.code && (
                    <span className="iki-project-code-pill">
                      {selected.code}
                    </span>
                  )}
                </div>
                <h2 id="iki-project-modal-title">{selected.title}</h2>
              </div>
            </div>

            <div className="iki-project-modal-body">
              {selected.description && (
                <p className="iki-project-desc">{selected.description}</p>
              )}

              {/* Meta grid */}
              <div className="iki-project-meta-grid">
                {selected.include.timeline && formatTimeline(selected) && (
                  <div className="iki-project-meta-item">
                    <span className="iki-project-meta-label">
                      <i className="bi bi-calendar3"></i> Timeline
                    </span>
                    <span className="iki-project-meta-value">
                      {formatTimeline(selected)}
                    </span>
                  </div>
                )}
                {selected.include.location && selected.location && (
                  <div className="iki-project-meta-item">
                    <span className="iki-project-meta-label">
                      <i className="bi bi-geo-alt"></i> Location
                    </span>
                    <span className="iki-project-meta-value">
                      {selected.location}
                    </span>
                  </div>
                )}
                {selected.include.funder && selected.funder && (
                  <div className="iki-project-meta-item">
                    <span className="iki-project-meta-label">
                      <i className="bi bi-bank2"></i> Funder
                    </span>
                    <span className="iki-project-meta-value">
                      {selected.funder}
                    </span>
                  </div>
                )}
                {selected.include.lead && selected.leadResearcher && (
                  <div className="iki-project-meta-item">
                    <span className="iki-project-meta-label">
                      <i className="bi bi-person-badge"></i> Lead Researcher
                    </span>
                    <span className="iki-project-meta-value">
                      {selected.leadResearcher}
                    </span>
                  </div>
                )}
              </div>

              {/* Partners */}
              {selected.include.partners && selected.partners.length > 0 && (
                <section>
                  <h4 className="iki-project-section-title">Partners</h4>
                  <div className="iki-project-tags">
                    {selected.partners.map((partner, i) => (
                      <span key={i} className="iki-project-tag">
                        {partner}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Objectives */}
              {selected.include.objectives &&
                selected.objectives.length > 0 && (
                  <section>
                    <h4 className="iki-project-section-title">Objectives</h4>
                    <ul className="iki-project-list">
                      {selected.objectives.map((item, i) => (
                        <li key={i}>{item.text}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {/* Key findings */}
              {selected.include.keyFindings &&
                selected.keyFindings.length > 0 && (
                  <section>
                    <h4 className="iki-project-section-title">Key Findings</h4>
                    <ul className="iki-project-list">
                      {selected.keyFindings.map((item, i) => (
                        <li key={i}>{item.text}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {/* Methodology */}
              {selected.include.methodology && selected.methodology && (
                <section>
                  <h4 className="iki-project-section-title">Methodology</h4>
                  <p className="iki-project-text">{selected.methodology}</p>
                </section>
              )}

              {/* Publications */}
              {selected.include.publications &&
                selected.publications.length > 0 && (
                  <section>
                    <h4 className="iki-project-section-title">
                      Related Publications
                    </h4>
                    <ol className="iki-project-list iki-project-list-numbered">
                      {selected.publications.map((pub, i) => (
                        <li key={i}>{pub.text}</li>
                      ))}
                    </ol>
                  </section>
                )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .iki-projects-section {
          --brand-navy: #003b7a;
          --brand-blue: #0072ce;
          --text: #1e293b;
          --muted: #475569;
          --card: #ffffff;
          --radius: 20px;
          --shadow: 0 20px 40px -12px rgba(0, 59, 122, 0.15);
          --gap: 1.5rem;

          padding: clamp(3rem, 7vh, 5rem) 0;
          background:
            radial-gradient(
              1200px 420px at 15% -10%,
              rgba(0, 114, 206, 0.1),
              transparent 60%
            ),
            linear-gradient(180deg, #eaf2fb 0%, #f8fafc 55%, #ffffff 100%);
          color: var(--text);
        }

        .iki-projects-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(1rem, 4vw, 2rem);
        }

        .iki-kicker-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.38rem 0.85rem;
          border-radius: 999px;
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          margin-bottom: 0.9rem;
          box-shadow: 0 6px 16px -6px rgba(0, 59, 122, 0.45);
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

        /* Stats */
        .iki-projects-stats {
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

        .iki-projects-stat {
          text-align: center;
          padding: 0.5rem 0;
        }

        .iki-projects-stat-num {
          display: block;
          font-size: clamp(1.75rem, 4vw, 2.5rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1;
        }

        .iki-projects-stat-label {
          display: block;
          margin-top: 0.35rem;
          font-size: 0.8rem;
          font-weight: 500;
          opacity: 0.9;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }

        .iki-projects-featured {
          margin-bottom: clamp(3rem, 6vw, 4.5rem);
        }

        .iki-projects-head {
          margin-bottom: 2rem;
        }

        .iki-projects-all {
          margin-bottom: clamp(2rem, 4vw, 3rem);
        }

        /* Featured cards — smaller circles, centered */
        .iki-projects-featured-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: var(--gap);
        }

        .iki-project-featured-card {
          flex: 0 1 260px;
          background: var(--card);
          border-radius: var(--radius);
          padding: 1.25rem 1.1rem 1.5rem;
          border: 1px solid #cbd5e1;
          box-shadow: 0 12px 30px -16px rgba(0, 59, 122, 0.28);
          cursor: pointer;
          text-align: left;
          font-family: inherit;
          color: inherit;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.9rem;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .iki-project-featured-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 22px 42px -14px rgba(0, 59, 122, 0.38);
        }

        .iki-project-circle-wrap {
          width: 130px;
          height: 130px;
          border-radius: 50%;
          padding: 5px;
          background: linear-gradient(135deg, #003b7a, #0072ce);
          box-shadow: 0 10px 22px -10px rgba(0, 59, 122, 0.45);
        }

        .iki-project-circle {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          overflow: hidden;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 3px solid #ffffff;
        }

        .iki-project-circle img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .iki-project-circle-initials {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #003b7a, #0072ce);
          color: #ffffff;
          font-weight: 800;
          font-size: 1.5rem;
          letter-spacing: 0.04em;
        }

        .iki-project-featured-body {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.45rem;
          width: 100%;
        }

        .iki-project-featured-body h3 {
          font-size: 0.95rem;
          font-weight: 700;
          color: var(--brand-navy);
          margin: 0;
          line-height: 1.4;
        }

        .iki-project-funder {
          font-size: 0.78rem;
          color: var(--muted);
          margin: 0;
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          flex-wrap: wrap;
          justify-content: center;
        }

        .iki-project-link {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          margin-top: 0.35rem;
          font-size: 0.76rem;
          font-weight: 700;
          color: var(--brand-blue);
        }

        .iki-project-link i {
          transition: transform 0.2s ease;
        }

        .iki-project-featured-card:hover .iki-project-link i {
          transform: translateX(3px);
        }

        /* Toolbar */
        .iki-projects-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 1.75rem;
        }

        .iki-projects-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .iki-filter-tab {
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

        .iki-projects-search {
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

        .iki-projects-search i {
          color: var(--muted);
          font-size: 0.9rem;
        }

        .iki-projects-search input {
          border: none;
          outline: none;
          background: transparent;
          font-size: 0.85rem;
          color: var(--text);
          width: 100%;
          font-family: inherit;
        }

        .iki-projects-note {
          font-size: 0.8rem;
          color: #92400e;
          background: #fef3c7;
          border: 1px solid #fde68a;
          padding: 0.65rem 0.9rem;
          border-radius: 10px;
          margin: 0 0 1rem;
        }

        /* All projects — centered flex grid, smaller circles */
        .iki-projects-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: clamp(1.75rem, 3.5vw, 2.75rem);
          align-items: flex-start;
        }

        .iki-project-tile {
          flex: 0 0 240px;
          max-width: 240px;
          background: transparent;
          border: none;
          padding: 0;
          margin: 0;
          cursor: pointer;
          font-family: inherit;
          color: inherit;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.85rem;
          text-align: center;
        }

        .iki-project-tile-circle {
          position: relative;
          width: 200px;
          height: 200px;
          border-radius: 50%;
          overflow: hidden;
          background: #f1f5f9;
          box-shadow: 0 14px 30px -14px rgba(0, 59, 122, 0.35);
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }

        .iki-project-tile:hover .iki-project-tile-circle {
          transform: translateY(-5px) scale(1.02);
          box-shadow: 0 22px 42px -14px rgba(0, 59, 122, 0.48);
        }

        .iki-project-tile-circle img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.4s ease;
        }

        .iki-project-tile:hover .iki-project-tile-circle img {
          transform: scale(1.06);
        }

        /* Hover overlay — actions only, no title */
        .iki-project-tile-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 30, 60, 0.42);
          opacity: 0;
          transition: opacity 0.25s ease;
        }

        .iki-project-tile:hover .iki-project-tile-overlay,
        .iki-project-tile:focus-visible .iki-project-tile-overlay {
          opacity: 1;
        }

        .iki-project-tile-actions {
          display: flex;
          gap: 0.5rem;
        }

        .iki-project-eye-btn {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.94);
          color: #003b7a;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.95rem;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
        }

        /* Title row — always visible BELOW the picture */
        .iki-project-tile-title {
          font-size: 0.86rem;
          font-weight: 700;
          color: var(--brand-navy);
          line-height: 1.4;
          padding: 0 0.25rem;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          transition: color 0.15s ease;
        }

        .iki-project-tile:hover .iki-project-tile-title {
          color: var(--brand-blue);
        }

        /* Meta row */
        .iki-project-tile-meta {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.35rem;
          padding: 0 0.5rem;
        }

        .iki-project-tile-funder {
          font-size: 0.76rem;
          color: var(--muted);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        /* Pills */
        .iki-project-status-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.22rem 0.65rem;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          background: rgba(0, 114, 206, 0.12);
          color: #003b7a;
          border: 1px solid rgba(0, 114, 206, 0.25);
        }

        .iki-project-area-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.22rem 0.65rem;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          background: rgba(13, 148, 136, 0.12);
          color: #0f766e;
          border: 1px solid rgba(13, 148, 136, 0.25);
        }

        .iki-project-code-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.22rem 0.65rem;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 700;
          background: #f1f5f9;
          color: #475569;
          border: 1px solid #cbd5e1;
        }

        /* Skeleton */
        .iki-project-skel {
          pointer-events: none;
          opacity: 0.55;
        }

        .iki-project-skel .iki-project-tile-circle {
          background: #e2e8f0;
        }

        .iki-project-skel-bar {
          width: 70%;
          height: 0.9rem;
          background: #e2e8f0;
          border-radius: 4px;
        }

        .iki-projects-empty {
          text-align: center;
          padding: 3rem 1rem;
          border-radius: var(--radius);
          background: #ffffff;
          border: 1px dashed #cbd5e1;
          color: var(--muted);
        }

        /* CTA strip */
        .iki-projects-cta {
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

        .iki-projects-cta-text {
          display: flex;
          align-items: center;
          gap: 1rem;
          min-width: 0;
        }

        .iki-projects-cta-icon {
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
          font-size: 1.45rem;
          line-height: 1;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28),
            0 6px 16px rgba(0, 0, 0, 0.15);
        }

        .iki-projects-cta-icon i {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          line-height: 1;
        }

        .iki-projects-cta-copy {
          min-width: 0;
        }

        .iki-projects-cta-copy strong {
          display: block;
          font-size: 1rem;
          font-weight: 700;
          line-height: 1.25;
          color: #ffffff;
        }

        .iki-projects-cta-sub {
          display: block;
          margin-top: 2px;
          font-size: 0.85rem;
          opacity: 0.92;
          line-height: 1.45;
        }

        /* Solid primary CTA — matches the index page button */
        .iki-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.72rem 1.4rem;
          border-radius: 999px;
          border: 1.5px solid #ffffff;
          background: linear-gradient(135deg, #e31e24, #b3121b);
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

        .iki-btn-primary:hover {
          transform: translateY(-1px);
          color: #ffffff;
          box-shadow: 0 18px 34px -14px rgba(0, 0, 0, 0.65);
        }

        /* Modal */
        .iki-project-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(1rem, 3vw, 2rem);
          z-index: 1050;
          animation: iki-project-fade-in 0.2s ease;
        }

        @keyframes iki-project-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes iki-project-pop-in {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .iki-project-modal {
          position: relative;
          background: #ffffff;
          border-radius: 20px;
          width: 100%;
          max-width: 740px;
          max-height: 92vh;
          overflow-y: auto;
          box-shadow: 0 30px 60px -20px rgba(0, 59, 122, 0.5);
          animation: iki-project-pop-in 0.22s ease;
          scrollbar-width: thin;
        }

        .iki-project-modal::-webkit-scrollbar {
          width: 8px;
        }

        .iki-project-modal::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }

        .iki-project-modal-close {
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

        .iki-project-modal-close:hover {
          background: var(--brand-navy);
          color: #ffffff;
          transform: scale(1.05);
        }

        .iki-project-modal-header {
          display: flex;
          gap: 1.25rem;
          align-items: center;
          padding: 2rem 2.5rem 1.75rem;
          border-bottom: 1px solid rgba(15, 23, 42, 0.06);
          background: linear-gradient(
            135deg,
            rgba(0, 59, 122, 0.04),
            rgba(0, 114, 206, 0.06)
          );
          border-radius: 20px 20px 0 0;
        }

        .iki-project-modal-thumb {
          width: 100px;
          height: 100px;
          flex: 0 0 100px;
          border-radius: 50%;
          overflow: hidden;
          background: #f1f5f9;
          border: 3px solid #ffffff;
          box-shadow: 0 10px 24px -8px rgba(0, 59, 122, 0.4);
        }

        .iki-project-modal-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .iki-project-modal-headline {
          flex: 1;
          min-width: 0;
        }

        .iki-project-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          margin-bottom: 0.55rem;
        }

        .iki-project-modal-headline h2 {
          font-size: clamp(1.2rem, 2.5vw, 1.55rem);
          font-weight: 800;
          color: var(--brand-navy);
          margin: 0;
          letter-spacing: -0.02em;
          line-height: 1.25;
        }

        .iki-project-modal-body {
          padding: 1.75rem 2.5rem 2.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.6rem;
        }

        .iki-project-desc {
          font-size: 0.95rem;
          line-height: 1.8;
          color: #334155;
          margin: 0;
          text-align: justify;
          text-align-last: left;
        }

        .iki-project-meta-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }

        .iki-project-meta-item {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 0.85rem 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }

        .iki-project-meta-label {
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--brand-blue);
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
        }

        .iki-project-meta-value {
          font-size: 0.88rem;
          font-weight: 600;
          color: var(--brand-navy);
          line-height: 1.45;
        }

        .iki-project-section-title {
          font-size: 0.82rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #0f172a;
          margin: 0 0 0.85rem;
          padding-bottom: 0.45rem;
          border-bottom: 1px solid #e2e8f0;
        }

        .iki-project-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .iki-project-tag {
          display: inline-flex;
          align-items: center;
          padding: 0.35rem 0.75rem;
          border-radius: 999px;
          background: #eaf2fb;
          color: var(--brand-navy);
          font-size: 0.8rem;
          font-weight: 600;
          border: 1px solid #cbd5e1;
        }

        .iki-project-list {
          margin: 0;
          padding-left: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.55rem;
          color: #334155;
          font-size: 0.93rem;
          line-height: 1.7;
        }

        .iki-project-list li::marker {
          color: var(--brand-blue);
          font-weight: 700;
        }

        .iki-project-text {
          margin: 0;
          font-size: 0.93rem;
          line-height: 1.75;
          color: #334155;
          text-align: justify;
          text-align-last: left;
        }

        /* ---------- responsive ---------- */
        @media (max-width: 768px) {
          .iki-project-tile {
            flex: 0 0 220px;
            max-width: 220px;
          }

          .iki-project-tile-circle {
            width: 180px;
            height: 180px;
          }
        }

        @media (max-width: 576px) {
          .iki-projects-stats {
            grid-template-columns: 1fr;
            gap: 0.25rem;
          }

          .iki-projects-stat {
            display: flex;
            align-items: baseline;
            justify-content: center;
            gap: 0.5rem;
          }

          .iki-projects-grid {
            gap: 1.5rem;
          }

          .iki-project-tile {
            flex: 0 0 100%;
            max-width: 300px;
          }

          .iki-project-tile-circle {
            width: 200px;
            height: 200px;
          }

          .iki-project-featured-card {
            flex: 1 1 100%;
            max-width: 320px;
          }

          .iki-projects-cta {
            flex-direction: column;
            align-items: stretch;
          }

          .iki-projects-cta .iki-btn-primary {
            width: 100%;
          }

          .iki-project-modal-header {
            flex-direction: column;
            align-items: center;
            text-align: center;
            padding: 1.75rem 1.5rem 1.5rem;
            gap: 1rem;
          }

          .iki-project-badges {
            justify-content: center;
          }

          .iki-project-modal-body {
            padding: 1.5rem 1.5rem 1.75rem;
          }
        }
      `}</style>
    </>
  );
}