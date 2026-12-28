"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiFetch } from "@/lib/api";

// ============================================================
// Types — match Django serializers
// ============================================================

type NewsItem = {
  id: number;
  title: string;
  excerpt?: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

type PublicationItem = {
  id: number;
  title: string;
  authors_apa?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type GalleryItem = {
  id: number;
  title: string;
  category_display?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type NewsletterItem = {
  id: number;
  title: string;
  issue_number?: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

type CareerItem = {
  id: number;
  title: string;
  employment_type_display?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ServiceItem = {
  id: number;
  title: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ResearchItem = {
  id: number;
  title: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type TeamItem = {
  id: number;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type PartnerItem = {
  id: number;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type CharityItem = {
  id: number;
  title: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ContactMessage = {
  id: number;
  name: string;
  email: string;
  subject: string;
  status: string;
  created_at: string;
};

// DRF PageNumberPagination shape — used by /api/contact/messages/
type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

type Stats = {
  totalContent: number;
  published: number;
  drafts: number;
  unreadMessages: number;
};

type ActivityItem = {
  id: string;
  typeLabel: string;
  title: string;
  subtitle?: string;
  date: string;
  href: string;
  bg: string;
  iconColor: string;
  icon: React.ReactNode;
};

type SectionCount = {
  key: string;
  label: string;
  href: string;
  count: number;
  color: string;
};

type DashboardData = {
  news: NewsItem[];
  publications: PublicationItem[];
  galleries: GalleryItem[];
  newsletters: NewsletterItem[];
  careers: CareerItem[];
  services: ServiceItem[];
  research: ResearchItem[];
  team: TeamItem[];
  partners: PartnerItem[];
  charity: CharityItem[];
  messages: ContactMessage[];
  /** Null = count was not fetched (endpoint failed) — caller falls back. */
  unreadCount: number | null;
};

// ============================================================
// Helpers
// ============================================================

function isPaginated<T>(x: unknown): x is Paginated<T> {
  return (
    !!x &&
    typeof x === "object" &&
    "results" in x &&
    Array.isArray((x as { results: unknown }).results)
  );
}

/**
 * Accept either a plain array (most endpoints) or a DRF paginated object
 * ({count, next, previous, results}) and return the items array.
 */
function unwrapList<T>(raw: T[] | Paginated<T> | null | undefined): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (isPaginated<T>(raw)) return raw.results;
  return [];
}

/** Read `.count` from a paginated response, or null if unavailable. */
function readPaginatedCount(raw: unknown): number | null {
  if (raw && typeof raw === "object" && "count" in raw) {
    const c = (raw as { count: unknown }).count;
    if (typeof c === "number") return c;
  }
  return null;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: days > 365 ? "numeric" : undefined,
  });
}

function isPublished(item: {
  is_published?: boolean;
  is_active?: boolean;
}): boolean {
  if (typeof item.is_published === "boolean") return item.is_published;
  if (typeof item.is_active === "boolean") return item.is_active;
  return false;
}

// ============================================================
// Icons
// ============================================================

const ICONS = {
  news: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 6h13v13H6a2 2 0 0 1-2-2V6zM4 6 2 8v9a2 2 0 0 0 2 2M17 10h3v7a2 2 0 0 0 2 2M7 10h7M7 14h7"
      />
    </svg>
  ),
  publication: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V4zM4 18a2 2 0 0 1 2-2h13"
      />
    </svg>
  ),
  gallery: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="11" r="1.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 17-5-5-8 7" />
    </svg>
  ),
  newsletter: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m4 7 8 6 8-6" />
    </svg>
  ),
  career: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="m16 11 2 2 4-4" />
    </svg>
  ),
  message: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16v12H4zM4 6l8 6 8-6" />
    </svg>
  ),
  folder: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"
      />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
    </svg>
  ),
  edit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"
      />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
};

// ============================================================
// PAGE
// ============================================================

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setError(null);

      try {
        const results = await Promise.allSettled([
          apiFetch<NewsItem[]>("/api/news/"),
          apiFetch<PublicationItem[]>("/api/publications/"),
          apiFetch<GalleryItem[]>("/api/galleries/"),
          apiFetch<NewsletterItem[]>("/api/newsletters/"),
          apiFetch<CareerItem[]>("/api/careers/"),
          apiFetch<ServiceItem[]>("/api/services/"),
          apiFetch<ResearchItem[]>("/api/research/"),
          apiFetch<TeamItem[]>("/api/team/"),
          apiFetch<PartnerItem[]>("/api/partners/"),
          apiFetch<CharityItem[]>("/api/charity/"),
          // Recent messages — DRF paginated response
          apiFetch<ContactMessage[] | Paginated<ContactMessage>>(
            "/api/contact/messages/"
          ),
          // Total unread — DRF paginated response, `.count` is accurate
          apiFetch<ContactMessage[] | Paginated<ContactMessage>>(
            "/api/contact/messages/?status=new"
          ),
        ]);

        if (cancelled) return;

        const arrayOrEmpty = <T,>(
          r: PromiseSettledResult<T[]>,
          fallback: T[]
        ): T[] => (r.status === "fulfilled" ? (r.value ?? fallback) : fallback);

        const messagesRaw =
          results[10].status === "fulfilled" ? results[10].value : null;
        const unreadRaw =
          results[11].status === "fulfilled" ? results[11].value : null;

        setData({
          news: arrayOrEmpty(
            results[0] as PromiseSettledResult<NewsItem[]>,
            []
          ),
          publications: arrayOrEmpty(
            results[1] as PromiseSettledResult<PublicationItem[]>,
            []
          ),
          galleries: arrayOrEmpty(
            results[2] as PromiseSettledResult<GalleryItem[]>,
            []
          ),
          newsletters: arrayOrEmpty(
            results[3] as PromiseSettledResult<NewsletterItem[]>,
            []
          ),
          careers: arrayOrEmpty(
            results[4] as PromiseSettledResult<CareerItem[]>,
            []
          ),
          services: arrayOrEmpty(
            results[5] as PromiseSettledResult<ServiceItem[]>,
            []
          ),
          research: arrayOrEmpty(
            results[6] as PromiseSettledResult<ResearchItem[]>,
            []
          ),
          team: arrayOrEmpty(
            results[7] as PromiseSettledResult<TeamItem[]>,
            []
          ),
          partners: arrayOrEmpty(
            results[8] as PromiseSettledResult<PartnerItem[]>,
            []
          ),
          charity: arrayOrEmpty(
            results[9] as PromiseSettledResult<CharityItem[]>,
            []
          ),
          messages: unwrapList(messagesRaw),
          unreadCount: readPaginatedCount(unreadRaw),
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load dashboard."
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

  // ---------- derived ----------
  const stats: Stats = useMemo(() => {
    if (!data) {
      return { totalContent: 0, published: 0, drafts: 0, unreadMessages: 0 };
    }

    const groups: { is_published?: boolean; is_active?: boolean }[][] = [
      data.news,
      data.publications,
      data.galleries,
      data.newsletters,
      data.careers,
      data.services,
      data.research,
      data.team,
      data.partners,
      data.charity,
    ];

    const totalContent = groups.reduce((sum, arr) => sum + arr.length, 0);
    const published = groups.reduce(
      (sum, arr) => sum + arr.filter(isPublished).length,
      0
    );
    const drafts = totalContent - published;

    // Prefer the authoritative count from `?status=new`.
    // If that request failed, count unread among the fetched recent page.
    const unreadMessages =
      data.unreadCount !== null
        ? data.unreadCount
        : data.messages.filter((m) => m.status === "new").length;

    return { totalContent, published, drafts, unreadMessages };
  }, [data]);

  const activity: ActivityItem[] = useMemo(() => {
    if (!data) return [];

    const items: ActivityItem[] = [];

    data.news.slice(0, 4).forEach((item) => {
      items.push({
        id: `news-${item.id}`,
        typeLabel: "News",
        title: item.title || "Untitled",
        subtitle: item.excerpt,
        date: item.updated_at || item.created_at || "",
        href: "/dashboard/news",
        bg: "bg-blue-500/10 dark:bg-blue-500/20",
        iconColor: "text-blue-600 dark:text-blue-400",
        icon: ICONS.news,
      });
    });

    data.publications.slice(0, 4).forEach((item) => {
      items.push({
        id: `pub-${item.id}`,
        typeLabel: "Publication",
        title: item.title || "Untitled",
        subtitle: item.authors_apa,
        date: item.updated_at || item.created_at || "",
        href: "/dashboard/publications",
        bg: "bg-purple-500/10 dark:bg-purple-500/20",
        iconColor: "text-purple-600 dark:text-purple-400",
        icon: ICONS.publication,
      });
    });

    data.galleries.slice(0, 4).forEach((item) => {
      items.push({
        id: `gallery-${item.id}`,
        typeLabel: "Gallery",
        title: item.title || "Untitled",
        subtitle: item.category_display,
        date: item.updated_at || item.created_at || "",
        href: "/dashboard/gallery",
        bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
        iconColor: "text-emerald-600 dark:text-emerald-400",
        icon: ICONS.gallery,
      });
    });

    data.newsletters.slice(0, 4).forEach((item) => {
      items.push({
        id: `newsletter-${item.id}`,
        typeLabel: "Newsletter",
        title: item.title || "Untitled",
        subtitle: item.issue_number,
        date: item.updated_at || item.created_at || "",
        href: "/dashboard/newsletters",
        bg: "bg-amber-500/10 dark:bg-amber-500/20",
        iconColor: "text-amber-600 dark:text-amber-400",
        icon: ICONS.newsletter,
      });
    });

    data.careers.slice(0, 4).forEach((item) => {
      items.push({
        id: `career-${item.id}`,
        typeLabel: "Careers",
        title: item.title || "Untitled",
        subtitle: item.employment_type_display,
        date: item.updated_at || item.created_at || "",
        href: "/dashboard/careers",
        bg: "bg-red-500/10 dark:bg-red-500/20",
        iconColor: "text-red-600 dark:text-red-400",
        icon: ICONS.career,
      });
    });

    items.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    return items.slice(0, 8);
  }, [data]);

  const sectionCounts: SectionCount[] = useMemo(() => {
    if (!data) return [];
    return [
      {
        key: "news",
        label: "News & Activities",
        href: "/dashboard/news",
        count: data.news.length,
        color: "bg-blue-500",
      },
      {
        key: "publications",
        label: "Publications",
        href: "/dashboard/publications",
        count: data.publications.length,
        color: "bg-purple-500",
      },
      {
        key: "galleries",
        label: "Photo Gallery",
        href: "/dashboard/gallery",
        count: data.galleries.length,
        color: "bg-emerald-500",
      },
      {
        key: "newsletters",
        label: "Newsletters",
        href: "/dashboard/newsletters",
        count: data.newsletters.length,
        color: "bg-amber-500",
      },
      {
        key: "careers",
        label: "Careers",
        href: "/dashboard/careers",
        count: data.careers.length,
        color: "bg-red-500",
      },
      {
        key: "research",
        label: "Research & Projects",
        href: "/dashboard/research",
        count: data.research.length,
        color: "bg-indigo-500",
      },
      {
        key: "services",
        label: "Services",
        href: "/dashboard/services",
        count: data.services.length,
        color: "bg-teal-500",
      },
    ];
  }, [data]);

  const recentMessages: ContactMessage[] = useMemo(() => {
    if (!data) return [];
    return [...data.messages]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      )
      .slice(0, 4);
  }, [data]);

  const maxSectionCount = useMemo(
    () => Math.max(1, ...sectionCounts.map((s) => s.count)),
    [sectionCounts]
  );

  // ============================================================
  // render
  // ============================================================
  return (
    <div className="space-y-6 pb-8">
      {/* Hero */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="relative hidden h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm sm:block dark:border-slate-800">
            <Image
              src="/logo.jpg"
              alt="Invest in Knowledge"
              fill
              sizes="56px"
              className="object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              {todayLabel()}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#003B7A] dark:text-blue-300 sm:text-3xl">
              {greeting()}, welcome back
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Here&apos;s what&apos;s happening at Invest in Knowledge today.
            </p>
          </div>
        </div>

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:self-end dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          View public site
          {ICONS.arrow}
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-4 py-3 text-sm text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          <span>{error}</span>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total content"
          value={stats.totalContent}
          loading={loading}
          icon={ICONS.folder}
          iconBg="bg-[#003B7A] text-white shadow-md shadow-[#003B7A]/25"
          accent="from-[#003B7A] to-[#0072CE]"
        />
        <StatCard
          label="Published"
          value={stats.published}
          loading={loading}
          icon={ICONS.check}
          iconBg="bg-[#7AB800] text-white shadow-md shadow-[#7AB800]/25"
          accent="from-[#7AB800] to-[#3d5a00]"
        />
        <StatCard
          label="Drafts & hidden"
          value={stats.drafts}
          loading={loading}
          icon={ICONS.edit}
          iconBg="bg-amber-500 text-white shadow-md shadow-amber-500/25"
          accent="from-amber-500 to-orange-600"
        />
        <StatCard
          label="Unread messages"
          value={stats.unreadMessages}
          loading={loading}
          icon={ICONS.message}
          iconBg="bg-[#E31E24] text-white shadow-md shadow-[#E31E24]/25"
          accent="from-[#E31E24] to-[#c4161c]"
          href="/dashboard/contact"
        />
      </div>

      {/* Main grid */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-2">
          {/* Recent activity */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Recent activity
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Latest updates across content sections
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                {loading ? "…" : `${activity.length} items`}
              </span>
            </header>

            {loading ? (
              <div className="space-y-1 p-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-lg p-3"
                  >
                    <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                      <div className="h-2 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activity.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Nothing here yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Publish your first piece of content to see it here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {activity.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="flex items-start gap-3 px-5 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.bg} ${item.iconColor}`}
                      >
                        {item.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {item.typeLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            {timeAgo(item.date)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </p>
                        {item.subtitle && (
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Content breakdown */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <header className="mb-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Content breakdown
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Number of items per section
              </p>
            </header>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="h-1.5 w-full animate-pulse rounded-full bg-slate-100 dark:bg-slate-800" />
                  </div>
                ))}
              </div>
            ) : (
              <ul className="space-y-3">
                {sectionCounts.map((s) => {
                  const pct = Math.round((s.count / maxSectionCount) * 100);
                  return (
                    <li key={s.key}>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <Link
                          href={s.href}
                          className="truncate text-xs font-medium text-slate-700 transition hover:text-[#003B7A] dark:text-slate-300 dark:hover:text-blue-300"
                        >
                          {s.label}
                        </Link>
                        <span className="shrink-0 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {s.count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${s.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Quick actions */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <header className="mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Quick actions
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Jump straight to creating new content
              </p>
            </header>

            <div className="grid gap-1.5">
              <QuickAction
                href="/dashboard/news"
                label="New news article"
                icon={ICONS.news}
                bg="bg-blue-500/10 dark:bg-blue-500/20"
                iconColor="text-blue-600 dark:text-blue-400"
              />
              <QuickAction
                href="/dashboard/publications"
                label="Upload publication"
                icon={ICONS.publication}
                bg="bg-purple-500/10 dark:bg-purple-500/20"
                iconColor="text-purple-600 dark:text-purple-400"
              />
              <QuickAction
                href="/dashboard/gallery"
                label="Add gallery photos"
                icon={ICONS.gallery}
                bg="bg-emerald-500/10 dark:bg-emerald-500/20"
                iconColor="text-emerald-600 dark:text-emerald-400"
              />
              <QuickAction
                href="/dashboard/newsletters"
                label="Publish newsletter"
                icon={ICONS.newsletter}
                bg="bg-amber-500/10 dark:bg-amber-500/20"
                iconColor="text-amber-600 dark:text-amber-400"
              />
              <QuickAction
                href="/dashboard/careers"
                label="Post a job opening"
                icon={ICONS.career}
                bg="bg-red-500/10 dark:bg-red-500/20"
                iconColor="text-red-600 dark:text-red-400"
              />
            </div>
          </section>

          {/* Recent messages */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Recent messages
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  From the public contact form
                </p>
              </div>
              <Link
                href="/dashboard/contact"
                className="text-[11px] font-medium text-[#0072CE] hover:underline dark:text-blue-400"
              >
                View all
              </Link>
            </header>

            {loading ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-lg p-3">
                    <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="mt-2 h-2 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                ))}
              </div>
            ) : recentMessages.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No messages yet.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentMessages.map((m) => {
                  const isNew = m.status === "new";
                  return (
                    <li key={m.id}>
                      <Link
                        href="/dashboard/contact"
                        className="block px-5 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`truncate text-sm ${
                              isNew
                                ? "font-semibold text-slate-900 dark:text-slate-100"
                                : "font-medium text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {m.name}
                          </p>
                          {isNew && (
                            <span className="shrink-0 rounded-full bg-[#E31E24] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                              New
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {m.subject}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                          {timeAgo(m.created_at)}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// StatCard
// ============================================================

function StatCard({
  label,
  value,
  loading,
  icon,
  iconBg,
  accent,
  href,
}: {
  label: string;
  value: number;
  loading: boolean;
  icon: React.ReactNode;
  iconBg: string;
  accent: string;
  href?: string;
}) {
  const inner = (
    <div
      className={`group relative flex h-full flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 ${
        href ? "cursor-pointer" : ""
      }`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`}
      />

      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconBg}`}
        >
          {icon}
        </div>
      </div>

      <div>
        {loading ? (
          <div className="h-8 w-20 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
        ) : (
          <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {value.toLocaleString()}
          </p>
        )}
      </div>
    </div>
  );

  return href ? (
    <Link href={href} className="block">
      {inner}
    </Link>
  ) : (
    inner
  );
}

// ============================================================
// QuickAction
// ============================================================

function QuickAction({
  href,
  label,
  icon,
  bg,
  iconColor,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  bg: string;
  iconColor: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-lg border border-transparent px-2 py-2 text-sm transition hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800/60"
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${bg} ${iconColor}`}
      >
        {icon}
      </span>
      <span className="flex-1 font-medium text-slate-700 transition group-hover:text-[#003B7A] dark:text-slate-300 dark:group-hover:text-blue-300">
        {label}
      </span>
      <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 dark:text-slate-600 dark:group-hover:text-slate-400">
        {ICONS.arrow}
      </span>
    </Link>
  );
}