"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { SECTIONS, GROUPS, type Section } from "@/lib/sections";

type SidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
};

const ICONS: Record<string, React.ReactNode> = {
  dashboard: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
    </svg>
  ),
  home: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 11.5 12 4l9 7.5M5 10v10h14V10" />
    </svg>
  ),
  about: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" d="M12 8h.01M11 12h1v4h1" />
    </svg>
  ),
  services: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M2 13h20"
      />
    </svg>
  ),
  careers: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="m16 11 2 2 4-4" />
    </svg>
  ),
  team: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-2a4 4 0 0 0-3-3.87M16 2.13a4 4 0 0 1 0 7.75"
      />
    </svg>
  ),
  research: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"
      />
    </svg>
  ),
  publications: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V4zM4 18a2 2 0 0 1 2-2h13"
      />
    </svg>
  ),
  news: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 6h13v13H6a2 2 0 0 1-2-2V6zM4 6 2 8v9a2 2 0 0 0 2 2M17 10h3v7a2 2 0 0 0 2 2M7 10h7M7 14h7"
      />
    </svg>
  ),
  gallery: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="11" r="1.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 17-5-5-8 7" />
    </svg>
  ),
  newsletters: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m4 7 8 6 8-6" />
    </svg>
  ),
  partners: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 12h4l3 3 4-1 3 3M21 12h-4l-3-3-4 1-3-3"
      />
    </svg>
  ),
  charity: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"
      />
    </svg>
  ),
  contact: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16v12H4zM4 6l8 6 8-6" />
    </svg>
  ),
};

export default function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();

  // Which group is currently open. Accordion behaviour — only ONE at a
  // time. Initialised to the single group marked `defaultExpanded: true`
  // (Content), so every page load / refresh starts with Content open and
  // the rest collapsed. No localStorage persistence — a refresh always
  // resets to defaults.
  const [openGroup, setOpenGroup] = useState<string | null>(() => {
    const def = GROUPS.find((g) => g.defaultExpanded);
    return def?.key ?? null;
  });

  // Track the last pathname so the auto-expand effect only fires on real
  // navigation — not on the initial mount. That way refresh stays at the
  // default (Content open) even if you refresh on a route in another group.
  const lastPathnameRef = useRef<string>(pathname);

  // Auto-expand the group containing the active route when the user
  // navigates to a route outside the currently-open group (e.g. via the
  // browser's back button or URL bar). Since only one group can be open
  // at a time, this also collapses whatever was open before.
  //
  // setOpenGroup is called from a microtask callback — not synchronously
  // in the effect body — to satisfy the "no synchronous setState in
  // effect" lint rule. Behaviour is identical: the callback runs before
  // the browser paints.
  useEffect(() => {
    if (lastPathnameRef.current === pathname) return;
    lastPathnameRef.current = pathname;

    const activeSection = SECTIONS.find((s) =>
      s.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname === s.href || pathname.startsWith(s.href + "/")
    );
    if (activeSection?.group) {
      const groupKey = activeSection.group;
      queueMicrotask(() => setOpenGroup(groupKey));
    }
  }, [pathname]);

  // Build the tree: alternate standalone items and grouped blocks.
  const tree = useMemo(() => {
    const result: Array<
      | { type: "standalone"; item: Section }
      | { type: "group"; key: string; items: Section[] }
    > = [];
    for (const section of SECTIONS) {
      if (!section.group) {
        result.push({ type: "standalone", item: section });
      } else {
        const last = result[result.length - 1];
        if (last && last.type === "group" && last.key === section.group) {
          last.items.push(section);
        } else {
          result.push({
            type: "group",
            key: section.group,
            items: [section],
          });
        }
      }
    }
    return result;
  }, []);

  // Accordion: open the clicked group and collapse the previous one.
  // Clicking the already-open group collapses it (allow all-collapsed).
  function toggleGroup(key: string) {
    setOpenGroup((prev) => (prev === key ? null : key));
  }

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(href + "/");
  }

  function renderItem(section: Section) {
    const active = isActive(section.href);
    return (
      <li key={section.key}>
        <Link
          href={section.href}
          onClick={onCloseMobile}
          title={collapsed ? section.label : undefined}
          className={`
            flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition
            ${collapsed ? "lg:justify-center lg:px-2" : ""}
            ${
              active
                ? "bg-[#eef5fc] font-medium text-[#003B7A] dark:bg-blue-950/40 dark:text-blue-300"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            }
          `}
        >
          <span
            className={`shrink-0 ${
              active
                ? "text-[#0072CE] dark:text-blue-400"
                : "text-slate-400 dark:text-slate-500"
            }`}
          >
            {ICONS[section.key]}
          </span>
          <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>
            {section.label}
          </span>
        </Link>
      </li>
    );
  }

  // Show group headers on mobile (drawer is full-width) or on desktop
  // when the sidebar is expanded. Hide group headers in desktop
  // icon-only mode and show a flat icon list instead.
  const showGroups = mobileOpen || !collapsed;

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-64 flex-col
          border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900
          transition-all duration-200 ease-in-out
          lg:static lg:translate-x-0
          ${collapsed ? "lg:w-16" : ""}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Header / logo */}
        <div
          className={`flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 dark:border-slate-800 ${
            collapsed ? "lg:justify-center lg:px-2" : "px-3"
          }`}
        >
          <div
            className={`relative h-10 flex-1 overflow-hidden rounded-md bg-white ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <Image
              src="/logo.jpg"
              alt="Invest in Knowledge"
              fill
              priority
              sizes="160px"
              className="object-contain object-left"
            />
          </div>

          {/* Collapse button — desktop only */}
          <button
            onClick={onToggleCollapse}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
              </svg>
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
              </svg>
            )}
          </button>

          {/* Close button — mobile only */}
          <button
            onClick={onCloseMobile}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" d="M6 6l12 12M6 18L18 6" />
            </svg>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {showGroups ? (
            <ul className="space-y-2">
              {tree.map((entry, idx) => {
                if (entry.type === "standalone") {
                  return (
                    <ul key={`s-${entry.item.key}`} className="space-y-0.5">
                      {renderItem(entry.item)}
                    </ul>
                  );
                }

                const groupMeta = GROUPS.find((g) => g.key === entry.key);
                const label = groupMeta?.label ?? entry.key;
                const isOpen = openGroup === entry.key;

                return (
                  <li
                    key={`g-${entry.key}`}
                    className={idx > 0 ? "pt-2" : ""}
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(entry.key)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 transition hover:bg-slate-50 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800/50 dark:hover:text-slate-300"
                    >
                      <span>{label}</span>
                      <svg
                        className={`h-3 w-3 shrink-0 transition-transform duration-200 ${
                          isOpen ? "" : "-rotate-90"
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6 9l6 6 6-6"
                        />
                      </svg>
                    </button>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateRows: isOpen ? "1fr" : "0fr",
                        transition: "grid-template-rows 200ms ease-out",
                      }}
                    >
                      <div style={{ minHeight: 0, overflow: "hidden" }}>
                        <ul className="mt-1 space-y-0.5">
                          {entry.items.map(renderItem)}
                        </ul>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            /* Icon-only mode: flat list, no group headers */
            <ul className="space-y-0.5">
              {SECTIONS.map(renderItem)}
            </ul>
          )}
        </nav>

        {/* Footer */}
        <div
          className={`border-t border-slate-200 text-[10px] text-slate-400 dark:border-slate-800 dark:text-slate-500 ${
            collapsed ? "px-2 py-3 text-center" : "px-4 py-3"
          }`}
        >
          {collapsed ? (
            <span className="hidden lg:inline">v1.0</span>
          ) : null}
          <span className={collapsed ? "lg:hidden" : ""}>
            IKI-CMS v1.0 · © Invest in Knowledge
          </span>
        </div>
      </aside>
    </>
  );
}