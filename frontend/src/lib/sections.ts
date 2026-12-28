export type GroupKey = "content" | "pages" | "organisation";

export type Section = {
  key: string;
  label: string;
  href: string;
  description: string;
  /** If set, the item is rendered inside a collapsible group. */
  group?: GroupKey;
};

export type SectionGroup = {
  key: GroupKey;
  label: string;
  /** The group that opens by default on mount/refresh. Only ONE should be true. */
  defaultExpanded: boolean;
};

export const GROUPS: SectionGroup[] = [
  { key: "content", label: "Content", defaultExpanded: true },
  { key: "pages", label: "Pages", defaultExpanded: false },
  { key: "organisation", label: "Organisation", defaultExpanded: false },
];

export const SECTIONS: Section[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    description: "Overview of recent activity",
  },

  // ── Content (default expanded — most-used items) ─────────────
  {
    key: "news",
    label: "News & Activities",
    href: "/dashboard/news",
    description:
      "News, workshops, conferences, meetings, field activities, training sessions and events.",
    group: "content",
  },
  {
    key: "gallery",
    label: "Photo Gallery",
    href: "/dashboard/gallery",
    description:
      "Photographs from research activities, stakeholder engagements, workshops and events.",
    group: "content",
  },
  {
    key: "newsletters",
    label: "Newsletters",
    href: "/dashboard/newsletters",
    description: "Current and previous institutional newsletter editions.",
    group: "content",
  },
  {
    key: "publications",
    label: "Publications & Resources",
    href: "/dashboard/publications",
    description:
      "Research reports, policy briefs, journal articles, working papers and other institutional publications.",
    group: "content",
  },
  {
    key: "careers",
    label: "Careers",
    href: "/dashboard/careers",
    description:
      "Job openings, consultancy opportunities, internships and volunteer positions at the organization.",
    group: "content",
  },

  // ── Pages (collapsed) ───────────────────────────────────────
  {
    key: "home",
    label: "Home Page",
    href: "/dashboard/home",
    description:
      "Landing page content — introduction, mission, vision, latest activities, featured research, announcements and updates.",
    group: "pages",
  },
  {
    key: "about",
    label: "About Us",
    href: "/dashboard/about",
    description:
      "Organization background, history, objectives, mission, vision and institutional mandate.",
    group: "pages",
  },
  {
    key: "services",
    label: "Services",
    href: "/dashboard/services",
    description:
      "Services offered by the organization — research, training, advisory, policy development, data and community services.",
    group: "pages",
  },

  // ── Organisation (collapsed) ────────────────────────────────
  {
    key: "team",
    label: "Our Team",
    href: "/dashboard/team",
    description:
      "Leadership, researchers, management and key personnel profiles and backgrounds.",
    group: "organisation",
  },
  {
    key: "research",
    label: "Research & Projects",
    href: "/dashboard/research",
    description:
      "Ongoing and completed research projects — descriptions, objectives and key findings.",
    group: "organisation",
  },
  {
    key: "partners",
    label: "Partners & Collaborators",
    href: "/dashboard/partners",
    description:
      "Development partners, funding organizations, academic institutions and collaborators.",
    group: "organisation",
  },
  {
    key: "csr",
    label: "CSR",
    href: "/dashboard/csr",
    description:
      "Corporate social responsibility activities — education support, community drives, health outreach and more.",
    group: "organisation",
  },

  // ── Inbox (standalone, bottom) ──────────────────────────────
  {
    key: "contact",
    label: "Contact Us",
    href: "/dashboard/contact",
    description:
      "Messages from the public contact form — read and reply.",
  },
  {
    key: "queries",
    label: "Anonymous Queries",
    href: "/dashboard/queries",
    description:
      "Anonymous submissions from the public — feedback, concerns, suggestions. Review and resolve.",
  },
];