"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { apiFetch } from "@/lib/api";

/* ------------------------------------------------------------------ */
/* Static assets                                                       */
/* ------------------------------------------------------------------ */

const HERO_FALLBACKS = [
  "/img/team-group.jpg",
  "/img/team-working.jpg",
  "/img/field-team.jpg",
  "/img/analytics-desk.jpg",
];

/* ------------------------------------------------------------------ */
/* Types — mirror the backend serializer                               */
/* ------------------------------------------------------------------ */

type BackendListItem = { text: string };

type BackendJob = {
  id: number;
  title: string;
  department: string;
  department_display: string;
  employment_type: string;
  employment_type_display: string;
  location: string;
  positions_available: number;
  summary: string;
  description: string;
  responsibilities: BackendListItem[];
  requirements: BackendListItem[];
  nice_to_have: BackendListItem[];
  salary_range: string;
  closing_date: string | null;
  how_to_apply: string;
  contact_email: string;
  application_email?: string;
  featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type Job = {
  id: number;
  title: string;
  department: string;
  departmentLabel: string;
  employmentType: string;
  employmentTypeLabel: string;
  location: string;
  positionsAvailable: number;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  salaryRange: string;
  closingDate: string | null;
  howToApply: string;
  contactEmail: string;
  applicationEmail: string;
  featured: boolean;
  displayOrder: number;
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/* Parse                                                               */
/* ------------------------------------------------------------------ */

function parseList(items: BackendListItem[] | undefined): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "text" in item) {
        return String(item.text ?? "");
      }
      return "";
    })
    .map((t) => t.trim())
    .filter(Boolean);
}

function parseJob(raw: BackendJob): Job {
  return {
    id: raw.id,
    title: raw.title || "Untitled position",
    department: raw.department || "",
    departmentLabel: raw.department_display || raw.department || "Other",
    employmentType: raw.employment_type || "",
    employmentTypeLabel:
      raw.employment_type_display || raw.employment_type || "Full-time",
    location: raw.location || "",
    positionsAvailable: Math.max(1, raw.positions_available || 1),
    summary: raw.summary || "",
    description: raw.description || "",
    responsibilities: parseList(raw.responsibilities),
    requirements: parseList(raw.requirements),
    niceToHave: parseList(raw.nice_to_have),
    salaryRange: raw.salary_range || "",
    closingDate: raw.closing_date,
    howToApply: raw.how_to_apply || "",
    contactEmail: raw.contact_email || "",
    applicationEmail: raw.application_email || "",
    featured: Boolean(raw.featured),
    displayOrder: raw.display_order ?? 0,
    createdAt: raw.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

type ClosingState = {
  state: "open" | "closing" | "closed" | "none";
  days: number | null;
  label: string;
};

function parseClosingDate(dateStr: string): Date | null {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    const fallback = new Date(dateStr);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  const [, y, mo, d] = m;
  const date = new Date(
    Number(y),
    Number(mo) - 1,
    Number(d),
    23,
    59,
    59
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatShortDate(dateStr: string): string {
  const d = parseClosingDate(dateStr);
  if (!d) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function closingState(dateStr: string | null): ClosingState {
  if (!dateStr) return { state: "none", days: null, label: "Open" };
  const end = parseClosingDate(dateStr);
  if (!end) return { state: "none", days: null, label: "Open" };

  const now = new Date();
  const ms = end.getTime() - now.getTime();
  const days = Math.ceil(ms / (1000 * 60 * 60 * 24));

  if (days < 0) return { state: "closed", days, label: "Closed" };
  if (days === 0)
    return { state: "closing", days: 0, label: "Closing today" };
  if (days === 1)
    return { state: "closing", days: 1, label: "Closing tomorrow" };
  if (days <= 14)
    return { state: "closing", days, label: `Closes in ${days} days` };
  return {
    state: "open",
    days,
    label: `Closes ${formatShortDate(dateStr)}`,
  };
}

function departmentIcon(dept: string): string {
  const d = dept.toLowerCase();
  if (d.includes("engineer") || d.includes("tech") || d.includes("develop"))
    return "bi-code-slash";
  if (d.includes("design")) return "bi-palette-fill";
  if (d.includes("market")) return "bi-megaphone-fill";
  if (d.includes("sales")) return "bi-graph-up-arrow";
  if (d.includes("hr") || d.includes("people")) return "bi-people-fill";
  if (d.includes("finance") || d.includes("account")) return "bi-cash-coin";
  if (d.includes("operat")) return "bi-gear-fill";
  if (d.includes("research")) return "bi-clipboard-data";
  if (d.includes("data")) return "bi-bar-chart-fill";
  if (d.includes("product")) return "bi-box-seam-fill";
  if (d.includes("support") || d.includes("customer")) return "bi-headset";
  if (d.includes("legal")) return "bi-shield-check";
  if (d.includes("admin")) return "bi-briefcase-fill";
  return "bi-briefcase-fill";
}

function departmentAccent(dept: string): string {
  const d = dept.toLowerCase();
  if (d.includes("engineer") || d.includes("tech")) return "#1e7ad1";
  if (d.includes("design")) return "#8b5cf6";
  if (d.includes("market")) return "#ec4899";
  if (d.includes("sales")) return "#f59e0b";
  if (d.includes("hr") || d.includes("people")) return "#7ac143";
  if (d.includes("finance")) return "#0e5aa7";
  if (d.includes("operat")) return "#475569";
  if (d.includes("research")) return "#0891b2";
  if (d.includes("data")) return "#06b6d4";
  if (d.includes("product")) return "#6366f1";
  return "#5a6b82";
}

/* ------------------------------------------------------------------ */
/* PAGE CSS — everything in one block                                  */
/*                                                                     */
/* Container padding intentionally matches .navbar-iki-inner so        */
/* content aligns with the logo on every page.                        */
/* ------------------------------------------------------------------ */

const PAGE_CSS = `
/* ============ TOKENS ============ */
:root {
  --cr-red: #E31E24;
  --cr-red-dark: #B3121B;
  --cr-red-light: #FF5158;
  --cr-blue: #1B6CB5;
  --cr-blue-deep: #0E5AA7;
  --cr-sky: #6FC3F0;
  --cr-green: #7AC143;
  --cr-navy: #07182E;
  --cr-navy-2: #0D2E55;
  --cr-ink: #1E293B;
  --cr-ink-soft: #475569;
  --cr-muted: #64748B;
  --cr-border: #E6F0FA;
  --cr-surface: #F8FBFF;
}

/* ============ CONTAINER — matches .navbar-iki-inner exactly ============ */
.cr-container {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
}
@media (min-width: 576px)  { .cr-container { max-width: 540px; } }
@media (min-width: 768px)  { .cr-container { max-width: 720px; } }
@media (min-width: 992px)  { .cr-container { max-width: 960px; } }
@media (min-width: 1200px) { .cr-container { max-width: 1140px; } }
@media (min-width: 1400px) { .cr-container { max-width: 1320px; } }

/* ============ SECTION ============ */
.cr-section {
  padding: 3.5rem 0 5rem;
  background:
    radial-gradient(700px 320px at 85% 0%, rgba(27, 108, 181, 0.05), transparent 60%),
    radial-gradient(600px 280px at 0% 100%, rgba(122, 193, 67, 0.05), transparent 60%),
    linear-gradient(180deg, #F8FBFF 0%, #FFFFFF 100%);
  color: var(--cr-ink);
}

/* ============ BUTTON SYSTEM — unified across the page ============ */
.cr-btn-primary,
.cr-btn-invert,
.cr-btn-invert-outline,
.cr-btn-ghost-dark {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  height: 3rem;
  padding: 0 0.55rem 0 1.45rem;
  border-radius: 999px;
  border: none;
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  overflow: hidden;
  isolation: isolate;
  transition:
    transform 0.26s cubic-bezier(0.22, 0.61, 0.36, 1),
    box-shadow 0.26s ease,
    background 0.26s ease,
    color 0.26s ease,
    border-color 0.26s ease;
}
.cr-btn-primary > span,
.cr-btn-invert > span,
.cr-btn-invert-outline > span,
.cr-btn-ghost-dark > span {
  position: relative;
  z-index: 1;
}

.cr-btn-icon {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  flex-shrink: 0;
  font-size: 0.85rem;
  transition:
    transform 0.35s cubic-bezier(0.22, 0.61, 0.36, 1),
    background 0.26s ease,
    color 0.26s ease;
}
.cr-btn-label {
  display: inline-block;
  line-height: 1.2;
}

/* Primary — red gradient CTA */
.cr-btn-primary {
  color: #ffffff;
  background: linear-gradient(135deg, var(--cr-red) 0%, var(--cr-red-light) 45%, var(--cr-red-dark) 100%);
  background-size: 220% 100%;
  background-position: 0% 50%;
  box-shadow: 0 14px 28px -14px rgba(227, 30, 36, 0.75);
}
.cr-btn-primary::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.45) 50%, transparent 70%);
  transform: translateX(-120%);
  transition: transform 0.8s cubic-bezier(0.22, 0.61, 0.36, 1);
  pointer-events: none;
}
.cr-btn-primary .cr-btn-icon {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.cr-btn-primary:hover:not(:disabled) {
  background-position: 100% 50%;
  transform: translateY(-2px);
  box-shadow: 0 22px 40px -14px rgba(227, 30, 36, 0.95);
}
.cr-btn-primary:hover:not(:disabled)::before { transform: translateX(120%); }
.cr-btn-primary:hover:not(:disabled) .cr-btn-icon {
  background: #ffffff;
  color: var(--cr-red);
  transform: translateX(3px) rotate(-8deg);
}
.cr-btn-primary:active:not(:disabled) { transform: translateY(0); }
.cr-btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* Invert — white bg for dark hero */
.cr-btn-invert {
  color: var(--cr-red);
  background: #ffffff;
  box-shadow: 0 14px 28px -14px rgba(0, 0, 0, 0.4);
}
.cr-btn-invert .cr-btn-icon {
  background: rgba(227, 30, 36, 0.1);
  color: var(--cr-red);
}
.cr-btn-invert:hover {
  transform: translateY(-2px);
  box-shadow: 0 22px 40px -14px rgba(0, 0, 0, 0.5);
}
.cr-btn-invert:hover .cr-btn-icon {
  background: var(--cr-red);
  color: #ffffff;
  transform: translateX(3px) rotate(-8deg);
}

/* Invert-outline — transparent bg for dark hero */
.cr-btn-invert-outline {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.08);
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.cr-btn-invert-outline .cr-btn-icon {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
}
.cr-btn-invert-outline:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.85);
  transform: translateY(-2px);
}
.cr-btn-invert-outline:hover .cr-btn-icon {
  background: #ffffff;
  color: var(--cr-red);
  transform: translateX(3px) rotate(-8deg);
}

/* Ghost — subtle button on light bg */
.cr-btn-ghost-dark {
  color: var(--cr-navy);
  background: #ffffff;
  border: 1.5px solid var(--cr-border);
  box-shadow: 0 10px 22px -16px rgba(7, 24, 46, 0.35);
  padding: 0 0.55rem 0 1.45rem;
}
.cr-btn-ghost-dark .cr-btn-icon {
  background: #EAF2FB;
  color: var(--cr-navy);
}
.cr-btn-ghost-dark:hover {
  background: var(--cr-navy);
  border-color: var(--cr-navy);
  color: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 18px 34px -16px rgba(7, 24, 46, 0.6);
}
.cr-btn-ghost-dark:hover .cr-btn-icon {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  transform: translateX(3px) rotate(-8deg);
}

/* Focus states */
.cr-btn-primary:focus-visible,
.cr-btn-invert:focus-visible,
.cr-btn-invert-outline:focus-visible,
.cr-btn-ghost-dark:focus-visible {
  outline: 2px solid var(--cr-sky);
  outline-offset: 3px;
}

/* ============ STATS ============ */
.cr-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 2.5rem;
}
.cr-stat {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 1.35rem 1rem;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid var(--cr-border);
  box-shadow: 0 14px 30px -22px rgba(7, 24, 46, 0.35);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  overflow: hidden;
}
.cr-stat::before {
  content: "";
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, var(--cr-red), var(--cr-blue), var(--cr-green));
  opacity: 0.85;
}
.cr-stat:hover {
  transform: translateY(-2px);
  border-color: rgba(27, 108, 181, 0.18);
  box-shadow: 0 22px 38px -22px rgba(7, 24, 46, 0.45);
}
.cr-stat-num {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.6rem, 3vw, 2.1rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1;
  color: var(--cr-navy);
  background: linear-gradient(135deg, var(--cr-red), var(--cr-blue));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.cr-stat-label {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--cr-muted);
  text-align: center;
}

/* ============ HEAD ============ */
.cr-head {
  margin-bottom: 2rem;
  max-width: 640px;
}
.cr-kicker {
  display: inline-block;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--cr-blue);
  margin-bottom: 0.6rem;
}
.cr-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.7rem, 3.2vw, 2.35rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--cr-navy);
  margin: 0 0 0.7rem;
}
.cr-lead {
  font-size: 1rem;
  line-height: 1.7;
  color: var(--cr-ink-soft);
  margin: 0;
}

/* ============ TOOLBAR ============ */
.cr-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1rem 1.1rem;
  margin-bottom: 2rem;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid var(--cr-border);
  box-shadow: 0 14px 30px -22px rgba(7, 24, 46, 0.3);
}
.cr-toolbar-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.cr-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  flex: 1;
  min-width: 0;
}
.cr-filter {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.85rem;
  border-radius: 999px;
  border: 1px solid var(--cr-border);
  background: #ffffff;
  color: var(--cr-ink-soft);
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 0.18s ease,
    color 0.18s ease,
    border-color 0.18s ease,
    transform 0.18s ease,
    box-shadow 0.18s ease;
}
.cr-filter i {
  font-size: 0.85rem;
  color: var(--cr-blue);
  transition: color 0.18s ease;
}
.cr-filter:hover {
  border-color: rgba(27, 108, 181, 0.35);
  color: var(--cr-navy);
  transform: translateY(-1px);
  box-shadow: 0 6px 14px -8px rgba(7, 24, 46, 0.25);
}
.cr-filter.is-active {
  background: linear-gradient(135deg, var(--cr-navy), var(--cr-navy-2));
  border-color: var(--cr-navy);
  color: #ffffff;
  box-shadow: 0 10px 22px -12px rgba(7, 24, 46, 0.55);
}
.cr-filter.is-active i { color: var(--cr-sky); }
.cr-filter-count {
  display: inline-block;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background: rgba(7, 24, 46, 0.06);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--cr-muted);
}
.cr-filter.is-active .cr-filter-count {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
}
.cr-filter--type {
  font-size: 0.76rem;
  padding: 0.42rem 0.75rem;
}

.cr-search {
  position: relative;
  flex: 1 1 260px;
  max-width: 340px;
  margin-left: auto;
}
.cr-search i {
  position: absolute;
  top: 50%;
  left: 1rem;
  transform: translateY(-50%);
  color: var(--cr-muted);
  font-size: 0.9rem;
  pointer-events: none;
}
.cr-search input {
  width: 100%;
  height: 2.75rem;
  padding: 0 1rem 0 2.5rem;
  border-radius: 999px;
  border: 1px solid var(--cr-border);
  background: #F8FBFF;
  font-family: inherit;
  font-size: 0.9rem;
  color: var(--cr-ink);
  outline: none;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}
.cr-search input::placeholder { color: #94A3B8; }
.cr-search input:focus {
  background: #ffffff;
  border-color: var(--cr-blue);
  box-shadow: 0 0 0 4px rgba(27, 108, 181, 0.12);
}
.cr-search input::-webkit-search-cancel-button {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748B' stroke-width='2.5'><path stroke-linecap='round' d='M6 6l12 12M6 18L18 6'/></svg>") center/contain no-repeat;
  cursor: pointer;
  opacity: 0.7;
}

.cr-note {
  font-size: 0.78rem;
  color: #B45309;
  background: #FEF3C7;
  border: 1px solid #FDE68A;
  border-radius: 12px;
  padding: 0.65rem 0.9rem;
  margin: -1rem 0 1.5rem;
}

/* ============ GRID ============ */
.cr-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
}
@media (min-width: 768px) {
  .cr-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1200px) {
  .cr-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

/* ============ JOB CARD ============ */
.cr-card {
  position: relative;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-radius: 20px;
  border: 1px solid var(--cr-border);
  overflow: hidden;
  cursor: pointer;
  transition:
    transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1),
    box-shadow 0.28s ease,
    border-color 0.28s ease;
  box-shadow: 0 14px 30px -22px rgba(7, 24, 46, 0.35);
}
.cr-card::before {
  content: "";
  position: absolute;
  inset: 0 0 auto 0;
  height: 4px;
  background: var(--cr-accent, var(--cr-blue));
  opacity: 0.9;
  transition: opacity 0.25s ease;
}
.cr-card:hover {
  transform: translateY(-4px);
  border-color: rgba(27, 108, 181, 0.2);
  box-shadow:
    0 26px 50px -22px rgba(7, 24, 46, 0.45),
    0 8px 18px -8px rgba(27, 108, 181, 0.25);
}
.cr-card:hover::before { opacity: 1; }

.cr-card-body {
  padding: 1.5rem 1.35rem 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  flex: 1;
}

.cr-card-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}
.cr-dept-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.32rem 0.7rem;
  border-radius: 999px;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #ffffff;
  background: var(--cr-accent, var(--cr-blue));
  box-shadow: 0 6px 14px -6px rgba(0, 0, 0, 0.35);
}
.cr-dept-pill i { font-size: 0.72rem; }
.cr-type-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.32rem 0.7rem;
  border-radius: 999px;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--cr-navy);
  background: #EAF2FB;
  border: 1px solid #D6E3F5;
}
.cr-featured-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.32rem 0.7rem;
  border-radius: 999px;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #ffffff;
  background: linear-gradient(135deg, var(--cr-red), var(--cr-red-dark));
  box-shadow: 0 8px 16px -8px rgba(227, 30, 36, 0.7);
}

.cr-card-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--cr-navy);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.2s ease;
}
.cr-card:hover .cr-card-title { color: var(--cr-blue-deep); }

.cr-card-summary {
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--cr-ink-soft);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cr-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 0.95rem;
  font-size: 0.82rem;
  color: var(--cr-muted);
  margin: 0;
}
.cr-card-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
.cr-card-meta-item i {
  font-size: 0.85rem;
  color: var(--cr-blue);
}
.cr-card-meta-item.is-closing {
  color: #92400E;
  font-weight: 700;
}
.cr-card-meta-item.is-closing i { color: #D97706; }
.cr-card-meta-item.is-closed {
  color: #991B1B;
  font-weight: 700;
}
.cr-card-meta-item.is-closed i { color: #DC2626; }

.cr-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem 1.35rem;
  border-top: 1px solid var(--cr-border);
  background: linear-gradient(180deg, #ffffff 0%, #F8FBFF 100%);
}
.cr-card-salary {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--cr-ink-soft);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cr-card-salary i {
  color: var(--cr-green);
  font-size: 0.85rem;
  flex-shrink: 0;
}

/* View-details button inside cards — matches the button system */
.cr-card-view {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.5rem 0.95rem;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, var(--cr-navy), var(--cr-navy-2));
  color: #ffffff;
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
  box-shadow: 0 8px 18px -10px rgba(7, 24, 46, 0.55);
}
.cr-card-view i {
  font-size: 0.78rem;
  transition: transform 0.22s ease;
}
.cr-card:hover .cr-card-view {
  transform: translateY(-1px);
  box-shadow: 0 12px 22px -10px rgba(7, 24, 46, 0.7);
}
.cr-card:hover .cr-card-view i { transform: translateX(2px); }

/* ============ SKELETON ============ */
.cr-skel {
  padding: 1.5rem 1.35rem 1.35rem;
  cursor: default;
  pointer-events: none;
}
.cr-skel::before { display: none; }
.cr-skel-pills {
  height: 22px;
  width: 60%;
  border-radius: 999px;
  background: linear-gradient(90deg, #EAF2FB 0%, #F5FAFF 50%, #EAF2FB 100%);
  background-size: 200% 100%;
  animation: crShimmer 1.4s ease infinite;
  margin-bottom: 1rem;
}
.cr-skel-bar {
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, #EAF2FB 0%, #F5FAFF 50%, #EAF2FB 100%);
  background-size: 200% 100%;
  animation: crShimmer 1.4s ease infinite;
  margin-bottom: 0.6rem;
}
.cr-skel-bar.short { width: 55%; }
@keyframes crShimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* ============ EMPTY STATES ============ */
.cr-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 3.5rem 1.5rem;
  border-radius: 22px;
  background: #ffffff;
  border: 1px dashed var(--cr-border);
}
.cr-empty--filter {
  padding: 2.5rem 1.5rem;
}
.cr-empty-icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 20px;
  background: linear-gradient(135deg, #EAF2FB, #F5FAFF);
  color: var(--cr-blue);
  font-size: 1.7rem;
  margin-bottom: 1rem;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 8px 20px -12px rgba(27, 108, 181, 0.35);
}
.cr-empty-title {
  font-family: "Sora", "Inter", sans-serif;
  font-size: 1.2rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--cr-navy);
  margin: 0 0 0.4rem;
}
.cr-empty-text {
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--cr-muted);
  margin: 0;
  max-width: 460px;
}
.cr-empty-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
}
.cr-empty-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--cr-blue);
  text-decoration: none;
  padding: 0.6rem 0.9rem;
  border-radius: 999px;
  transition: background 0.18s ease, color 0.18s ease;
}
.cr-empty-link:hover {
  background: rgba(27, 108, 181, 0.08);
  color: var(--cr-blue-deep);
}
.cr-empty-link i { font-size: 0.85rem; }

/* ============ MODAL BASE (shared by JobModal + ApplyModal) ============ */
.cr-modal-backdrop,
.cr-apply-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(6, 16, 30, 0.78);
  -webkit-backdrop-filter: blur(10px) saturate(1.1);
  backdrop-filter: blur(10px) saturate(1.1);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(0.75rem, 2.5vw, 1.75rem);
  z-index: 9999;
  animation: crModalFade 0.22s ease;
}
@keyframes crModalFade {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes crModalPop {
  from { opacity: 0; transform: translateY(14px) scale(0.985); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

.cr-modal-close {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.94);
  color: var(--cr-navy);
  font-size: 1rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 18px -8px rgba(0, 0, 0, 0.4);
  transition: background 0.22s ease, transform 0.22s ease,
    box-shadow 0.22s ease, color 0.22s ease;
  z-index: 5;
}
.cr-modal-close:hover {
  background: var(--cr-red);
  color: #ffffff;
  transform: rotate(90deg) scale(1.08);
  box-shadow: 0 12px 24px -8px rgba(227, 30, 36, 0.65);
}
.cr-modal-close:focus-visible {
  outline: 2px solid var(--cr-sky);
  outline-offset: 3px;
}

.cr-modal-accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
}

/* Modal CTA buttons — reuse the button system */
.cr-modal-btn,
.cr-modal-btn-ghost {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  height: 3.25rem;
  border-radius: 999px;
  border: none;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  text-decoration: none;
  font-family: inherit;
  white-space: nowrap;
  overflow: hidden;
  isolation: isolate;
  transition:
    transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1),
    box-shadow 0.28s ease,
    background 0.28s ease,
    color 0.28s ease,
    border-color 0.28s ease,
    background-position 0.6s ease;
}
.cr-modal-btn {
  padding: 0 0.55rem 0 1.65rem;
  color: #ffffff;
  background: linear-gradient(135deg, var(--cr-red) 0%, var(--cr-red-light) 45%, var(--cr-red-dark) 100%);
  background-size: 220% 100%;
  background-position: 0% 50%;
  box-shadow:
    0 18px 36px -16px rgba(227, 30, 36, 0.9),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}
.cr-modal-btn::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.5) 50%, transparent 70%);
  transform: translateX(-120%);
  transition: transform 0.85s cubic-bezier(0.22, 0.61, 0.36, 1);
  pointer-events: none;
}
.cr-modal-btn:hover:not(:disabled) {
  background-position: 100% 50%;
  transform: translateY(-3px);
  box-shadow:
    0 26px 48px -14px rgba(227, 30, 36, 1),
    inset 0 1px 0 rgba(255, 255, 255, 0.32);
}
.cr-modal-btn:hover:not(:disabled)::before { transform: translateX(120%); }
.cr-modal-btn:active:not(:disabled) { transform: translateY(-1px); }
.cr-modal-btn:focus-visible {
  outline: 2px solid var(--cr-sky);
  outline-offset: 3px;
}
.cr-modal-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  transform: none;
}

.cr-modal-btn-ghost {
  padding: 0 1.65rem 0 0.55rem;
  color: var(--cr-navy);
  background: #ffffff;
  border: 1.5px solid #E2E8F0;
  box-shadow: 0 12px 26px -18px rgba(7, 24, 46, 0.45);
}
.cr-modal-btn-ghost:hover {
  background: var(--cr-navy);
  border-color: var(--cr-navy);
  color: #ffffff;
  transform: translateY(-3px);
  box-shadow: 0 22px 42px -16px rgba(7, 24, 46, 0.7);
}
.cr-modal-btn-ghost:active { transform: translateY(-1px); }
.cr-modal-btn-ghost:focus-visible {
  outline: 2px solid var(--cr-sky);
  outline-offset: 3px;
}

.cr-modal-btn-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 0.95rem;
  flex-shrink: 0;
  transition:
    background 0.28s ease,
    color 0.28s ease,
    transform 0.4s cubic-bezier(0.22, 0.61, 0.36, 1);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28);
}
.cr-modal-btn .cr-modal-btn-icon {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.cr-modal-btn:hover:not(:disabled) .cr-modal-btn-icon {
  background: #ffffff;
  color: var(--cr-red);
  transform: translateX(4px) rotate(-8deg);
}
.cr-modal-btn-ghost .cr-modal-btn-icon {
  background: #F1F5F9;
  color: var(--cr-navy);
  box-shadow: none;
}
.cr-modal-btn-ghost:hover .cr-modal-btn-icon {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  transform: translateX(-4px);
}
.cr-modal-btn-label {
  display: inline-block;
  line-height: 1.2;
}

.cr-modal-closed {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  height: 3.25rem;
  padding: 0 1.35rem;
  border-radius: 999px;
  background: #FEF2F2;
  border: 1.5px solid #FECACA;
  color: #B91C1C;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.cr-modal-closed i { font-size: 1rem; }

/* ============ JOB MODAL ============ */
.cr-modal {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 720px;
  max-height: 92vh;
  overflow-y: auto;
  background: #ffffff;
  border-radius: 20px;
  box-shadow: 0 30px 70px -20px rgba(7, 24, 46, 0.65);
  animation: crModalPop 0.26s ease;
  scrollbar-width: thin;
}
.cr-modal::-webkit-scrollbar { width: 8px; }
.cr-modal::-webkit-scrollbar-thumb {
  background: #CBD5E1;
  border-radius: 4px;
}

.cr-modal-header {
  position: relative;
  padding: clamp(1.5rem, 3.5vw, 2rem) clamp(1.5rem, 3.5vw, 2.5rem) 1.25rem;
  background:
    radial-gradient(400px 200px at 100% 0%, rgba(30, 122, 209, 0.08), transparent 65%),
    linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%);
  border-bottom: 1px solid #EEF2F7;
}
.cr-modal-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.85rem;
}
.cr-modal-title {
  margin: 0 0 0.75rem;
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.35rem, 2.8vw, 1.85rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--cr-navy);
}
.cr-modal-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.3rem;
  font-size: 0.84rem;
  color: var(--cr-muted);
}
.cr-modal-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.cr-modal-meta-item i {
  color: var(--cr-blue);
  font-size: 0.9rem;
}
.cr-modal-meta-item.cr-closing-closing {
  color: #92400E;
  font-weight: 700;
}
.cr-modal-meta-item.cr-closing-closing i { color: #D97706; }
.cr-modal-meta-item.cr-closing-closed {
  color: #B91C1C;
  font-weight: 700;
}
.cr-modal-meta-item.cr-closing-closed i { color: #DC2626; }

.cr-modal-body {
  display: flex;
  flex-direction: column;
  gap: 1.35rem;
  padding: clamp(1.25rem, 3vw, 1.85rem) clamp(1.5rem, 3.5vw, 2.5rem) clamp(1.35rem, 3vw, 2.25rem);
}
.cr-modal-summary {
  margin: 0;
  font-size: 1.02rem;
  line-height: 1.7;
  font-weight: 500;
  color: var(--cr-ink-soft);
}
.cr-modal-section {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.cr-modal-section-title {
  margin: 0;
  font-family: "Sora", "Inter", sans-serif;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--cr-navy);
}
.cr-modal-desc {
  font-size: 0.94rem;
  line-height: 1.8;
  color: var(--cr-ink-soft);
  white-space: pre-line;
}
.cr-modal-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.cr-modal-list li {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--cr-ink-soft);
}
.cr-modal-list li i {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin-top: 2px;
  border-radius: 50%;
  background: rgba(30, 122, 209, 0.12);
  color: var(--cr-blue);
  font-size: 0.72rem;
}
.cr-modal-list--soft li i {
  background: rgba(122, 193, 67, 0.16);
  color: #4F8A1F;
}

.cr-modal-info {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1rem 1.15rem;
  border-radius: 14px;
  background: linear-gradient(135deg, #F8FAFC, #EEF4FB);
  border: 1px solid #E2E8F0;
}
.cr-modal-info-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.cr-modal-info-label {
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--cr-muted);
}
.cr-modal-info-value {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--cr-navy);
}
.cr-modal-info-text {
  font-weight: 500;
  line-height: 1.65;
  white-space: pre-line;
  color: var(--cr-ink-soft);
}

.cr-modal-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  padding-top: 1.15rem;
  border-top: 1px solid #EEF2F7;
}

/* ============ APPLY MODAL ============ */
.cr-apply-modal {
  position: relative;
  width: 100%;
  max-width: 640px;
  max-height: 92vh;
  overflow-y: auto;
  background: #ffffff;
  border-radius: 20px;
  box-shadow: 0 30px 70px -20px rgba(7, 24, 46, 0.65);
  animation: crModalPop 0.26s ease;
  padding: clamp(1.5rem, 3.5vw, 2.25rem);
  scrollbar-width: thin;
}
.cr-apply-modal::-webkit-scrollbar { width: 8px; }
.cr-apply-modal::-webkit-scrollbar-thumb {
  background: #CBD5E1;
  border-radius: 4px;
}

.cr-apply-header {
  position: relative;
  padding-bottom: 1rem;
  margin-bottom: 1.15rem;
  border-bottom: 1px solid #EEF2F7;
}
.cr-apply-header h2 {
  font-family: "Sora", "Inter", sans-serif;
  font-size: clamp(1.25rem, 2.6vw, 1.55rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--cr-navy);
  margin: 0.75rem 0 0.35rem;
}
.cr-apply-sub {
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--cr-muted);
  margin: 0;
}

.cr-apply-alert {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  padding: 0.9rem 1rem;
  border-radius: 12px;
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #991B1B;
  margin-bottom: 1rem;
  font-size: 0.88rem;
  line-height: 1.5;
}
.cr-apply-alert i {
  font-size: 1.05rem;
  color: #EF4444;
  margin-top: 2px;
}
.cr-apply-alert strong {
  display: block;
  font-weight: 700;
  margin-bottom: 0.1rem;
}

.cr-apply-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}
.cr-apply-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}
@media (max-width: 576px) {
  .cr-apply-row { grid-template-columns: 1fr; }
}
.cr-apply-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.cr-apply-field label {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--cr-navy);
}
.cr-apply-field input[type="text"],
.cr-apply-field input[type="email"],
.cr-apply-field input[type="tel"],
.cr-apply-field textarea {
  width: 100%;
  padding: 0.75rem 0.9rem;
  border-radius: 10px;
  border: 1.5px solid #E2E8F0;
  background: #ffffff;
  font-size: 0.92rem;
  color: var(--cr-ink);
  font-family: inherit;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.cr-apply-field input:focus,
.cr-apply-field textarea:focus {
  outline: none;
  border-color: var(--cr-blue);
  box-shadow: 0 0 0 3px rgba(27, 108, 181, 0.15);
}
.cr-apply-field input[aria-invalid="true"],
.cr-apply-field textarea[aria-invalid="true"] {
  border-color: var(--cr-red);
}
.cr-apply-field textarea {
  resize: vertical;
  min-height: 120px;
  line-height: 1.55;
}
.cr-apply-error {
  font-size: 0.78rem;
  color: var(--cr-red);
  font-weight: 600;
}
.cr-apply-file {
  position: relative;
}
.cr-apply-file input[type="file"] {
  width: 100%;
  padding: 0.65rem 0.9rem;
  border-radius: 10px;
  border: 1.5px dashed #CBD5E1;
  background: #F8FAFC;
  font-size: 0.85rem;
  color: var(--cr-ink-soft);
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.cr-apply-file input[type="file"]:hover {
  border-color: var(--cr-blue);
  background: #EFF6FF;
}
.cr-apply-file input[type="file"]::file-selector-button {
  margin-right: 0.75rem;
  padding: 0.4rem 0.85rem;
  border-radius: 999px;
  border: none;
  background: var(--cr-navy);
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.15s ease;
}
.cr-apply-file input[type="file"]::file-selector-button:hover {
  background: var(--cr-blue-deep);
}
.cr-apply-file-name {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--cr-blue-deep);
  margin-top: 0.15rem;
}
.cr-apply-file-name i {
  font-size: 0.78rem;
}

.cr-apply-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  padding-top: 0.5rem;
  border-top: 1px solid #EEF2F7;
  margin-top: 0.35rem;
}

.cr-apply-spinner {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  animation: crSpin 0.75s linear infinite;
}
@keyframes crSpin {
  to { transform: rotate(360deg); }
}

/* Success state */
.cr-apply-success {
  text-align: center;
  padding: 1rem 0.5rem;
}
.cr-apply-success-icon {
  display: inline-grid;
  place-items: center;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #DCFCE7, #F0FDF4);
  color: #16A34A;
  font-size: 2rem;
  margin-bottom: 1rem;
  box-shadow: 0 12px 28px -14px rgba(22, 163, 74, 0.55);
}
.cr-apply-success h2 {
  font-family: "Sora", "Inter", sans-serif;
  font-size: 1.4rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--cr-navy);
  margin: 0 0 0.55rem;
}
.cr-apply-success p {
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--cr-ink-soft);
  margin: 0 0 0.55rem;
}
.cr-apply-success-role strong {
  color: var(--cr-navy);
  font-weight: 800;
}
.cr-apply-success-note {
  font-size: 0.82rem;
  color: var(--cr-muted);
  margin-bottom: 1.35rem;
}
.cr-apply-success-note strong {
  color: var(--cr-blue-deep);
  font-weight: 700;
}
.cr-apply-success .cr-modal-btn {
  margin: 0 auto;
}

/* ============ RESPONSIVE ============ */
@media (max-width: 768px) {
  .cr-section { padding: 2.5rem 0 3.5rem; }
  .cr-stats { gap: 0.6rem; }
  .cr-stat { padding: 1rem 0.65rem; }
  .cr-stat-label { font-size: 0.62rem; letter-spacing: 0.1em; }
  .cr-search { max-width: none; margin-left: 0; flex-basis: 100%; }
  .cr-toolbar { padding: 0.85rem; }
  .cr-card-body { padding: 1.35rem 1.15rem 1rem; }
  .cr-card-footer { padding: 0.85rem 1.15rem; }
}

@media (max-width: 576px) {
  .cr-modal { max-height: 95vh; border-radius: 16px; }
  .cr-modal-close { top: 0.6rem; right: 0.6rem; width: 38px; height: 38px; }
  .cr-modal-body { padding: 1rem 1rem 1.35rem; }
  .cr-modal-header { padding: 1.25rem 1rem 1rem; }
  .cr-modal-footer { flex-direction: column; align-items: stretch; }
  .cr-modal-btn,
  .cr-modal-btn-ghost,
  .cr-modal-closed {
    width: 100%;
    justify-content: center;
  }
  .cr-apply-actions { flex-direction: column-reverse; align-items: stretch; }
  .cr-apply-actions .cr-modal-btn,
  .cr-apply-actions .cr-modal-btn-ghost {
    width: 100%;
    justify-content: center;
  }
  .cr-card-footer {
    flex-direction: column;
    align-items: stretch;
    gap: 0.75rem;
  }
  .cr-card-view { justify-content: center; }
}

@media (prefers-reduced-motion: reduce) {
  .cr-card,
  .cr-card::before,
  .cr-card-view,
  .cr-card-view i,
  .cr-modal-backdrop,
  .cr-apply-backdrop,
  .cr-modal,
  .cr-apply-modal,
  .cr-modal-close,
  .cr-modal-btn,
  .cr-modal-btn-ghost,
  .cr-modal-btn-icon,
  .cr-btn-primary,
  .cr-btn-invert,
  .cr-btn-invert-outline,
  .cr-btn-ghost-dark,
  .cr-btn-icon,
  .cr-filter,
  .cr-stat,
  .cr-skel-pills,
  .cr-skel-bar {
    transition: none !important;
    animation: none !important;
  }
}
`;

/* ------------------------------------------------------------------ */
/* Apply modal                                                        */
/* ------------------------------------------------------------------ */

type ApplyFieldErrors = {
  full_name?: string;
  email?: string;
  phone?: string;
  cover_letter?: string;
  cv_file?: string;
  cover_letter_file?: string;
};

function ApplyModal({
  job,
  onClose,
}: {
  job: Job;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<ApplyFieldErrors>({});
  const [serverError, setServerError] = useState("");
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [successMsg, setSuccessMsg] = useState("");

  const cvInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const accent = departmentAccent(job.department);

  function clearError(field: keyof ApplyFieldErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (status === "error") {
      setStatus("idle");
      setServerError("");
    }
  }

  function validate(): boolean {
    const next: ApplyFieldErrors = {};

    if (!fullName.trim()) {
      next.full_name = "Full name is required.";
    }

    if (!email.trim()) {
      next.email = "Email address is required.";
    } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }

    if (!cvFile) {
      next.cv_file = "Please attach your CV (PDF, DOC, or DOCX).";
    } else {
      const nameLower = cvFile.name.toLowerCase();
      if (!/\.(pdf|doc|docx)$/.test(nameLower)) {
        next.cv_file = "CV must be a PDF, DOC, or DOCX file.";
      } else if (cvFile.size > 10 * 1024 * 1024) {
        next.cv_file = "CV must be 10 MB or smaller.";
      }
    }

    if (!coverLetter.trim() && !coverFile) {
      next.cover_letter =
        "Please type a cover letter or attach a cover letter file.";
    }

    if (coverFile) {
      const nameLower = coverFile.name.toLowerCase();
      if (!/\.(pdf|doc|docx)$/.test(nameLower)) {
        next.cover_letter_file =
          "Cover letter must be a PDF, DOC, or DOCX file.";
      } else if (coverFile.size > 10 * 1024 * 1024) {
        next.cover_letter_file =
          "Cover letter must be 10 MB or smaller.";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;

    setServerError("");
    setStatus("submitting");

    const fd = new FormData();
    fd.append("full_name", fullName.trim());
    fd.append("email", email.trim().toLowerCase());
    fd.append("phone", phone.trim());
    fd.append("cover_letter", coverLetter.trim());
    if (cvFile) fd.append("cv_file", cvFile);
    if (coverFile) fd.append("cover_letter_file", coverFile);

    try {
      const res = await fetch(`/api/public/careers/${job.id}/apply/`, {
        method: "POST",
        body: fd,
      });

      const data: { errors?: ApplyFieldErrors; detail?: string } =
        await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        setServerError(
          data.detail ||
            "Could not submit your application. Please try again."
        );
        setStatus("error");
        return;
      }

      setSuccessMsg(
        data.detail ||
          "Application submitted successfully. A confirmation email has been sent to you."
      );
      setStatus("success");
    } catch {
      setServerError(
        "Network error. Please check your connection and try again."
      );
      setStatus("error");
    }
  }

  const content = (
    <div
      className="cr-apply-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cr-apply-title"
    >
      <div
        className="cr-apply-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="cr-modal-close"
          onClick={onClose}
          aria-label="Close application form"
          autoFocus
        >
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>

        {status === "success" ? (
          <div className="cr-apply-success">
            <span className="cr-apply-success-icon" aria-hidden="true">
              <i className="bi bi-check-circle-fill" />
            </span>
            <h2>Application sent!</h2>
            <p>{successMsg}</p>
            <p className="cr-apply-success-role">
              <strong>{job.title}</strong>
            </p>
            <p className="cr-apply-success-note">
              A confirmation email has been sent to{" "}
              <strong>{email.trim().toLowerCase()}</strong>.
            </p>
            <button
              type="button"
              className="cr-modal-btn"
              onClick={onClose}
            >
              <span className="cr-modal-btn-label">Done</span>
              <span className="cr-modal-btn-icon">
                <i className="bi bi-check2" aria-hidden="true" />
              </span>
            </button>
          </div>
        ) : (
          <>
            <div className="cr-apply-header">
              <div
                className="cr-modal-accent"
                style={{ background: accent }}
                aria-hidden="true"
              />
              <span
                className="cr-dept-pill"
                style={{ background: accent }}
              >
                <i
                  className={departmentIcon(job.department)}
                  aria-hidden="true"
                />
                {job.departmentLabel}
              </span>
              <h2 id="cr-apply-title">Apply for {job.title}</h2>
              <p className="cr-apply-sub">
                Fill in your details and attach your CV and cover letter.
              </p>
            </div>

            {status === "error" && serverError && (
              <div className="cr-apply-alert" role="alert">
                <i
                  className="bi bi-exclamation-triangle-fill"
                  aria-hidden="true"
                />
                <div>
                  <strong>Could not submit application</strong>
                  <span>{serverError}</span>
                </div>
              </div>
            )}

            <form
              className="cr-apply-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="cr-apply-row">
                <div className="cr-apply-field">
                  <label htmlFor="cr-apply-name">Full Name *</label>
                  <input
                    id="cr-apply-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearError("full_name");
                    }}
                    placeholder="Your full name"
                    aria-invalid={!!errors.full_name}
                  />
                  {errors.full_name && (
                    <span className="cr-apply-error">
                      {errors.full_name}
                    </span>
                  )}
                </div>

                <div className="cr-apply-field">
                  <label htmlFor="cr-apply-email">Email Address *</label>
                  <input
                    id="cr-apply-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError("email");
                    }}
                    placeholder="you@email.com"
                    aria-invalid={!!errors.email}
                  />
                  {errors.email && (
                    <span className="cr-apply-error">{errors.email}</span>
                  )}
                </div>
              </div>

              <div className="cr-apply-row">
                <div className="cr-apply-field">
                  <label htmlFor="cr-apply-phone">Phone Number</label>
                  <input
                    id="cr-apply-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearError("phone");
                    }}
                    placeholder="+265 ..."
                  />
                  {errors.phone && (
                    <span className="cr-apply-error">{errors.phone}</span>
                  )}
                </div>

                <div className="cr-apply-field">
                  <label htmlFor="cr-apply-cv">
                    Attach CV (PDF, DOC, DOCX) *
                  </label>
                  <div className="cr-apply-file">
                    <input
                      ref={cvInputRef}
                      id="cr-apply-cv"
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setCvFile(file);
                        clearError("cv_file");
                      }}
                      aria-invalid={!!errors.cv_file}
                    />
                  </div>
                  {cvFile && (
                    <span className="cr-apply-file-name">
                      <i className="bi bi-paperclip" aria-hidden="true" />
                      {cvFile.name}
                    </span>
                  )}
                  {errors.cv_file && (
                    <span className="cr-apply-error">
                      {errors.cv_file}
                    </span>
                  )}
                </div>
              </div>

              <div className="cr-apply-field">
                <label htmlFor="cr-apply-cover">Cover Letter</label>
                <textarea
                  id="cr-apply-cover"
                  rows={6}
                  value={coverLetter}
                  onChange={(e) => {
                    setCoverLetter(e.target.value);
                    clearError("cover_letter");
                  }}
                  placeholder="Tell us why you are a great fit for this role..."
                  aria-invalid={!!errors.cover_letter}
                />
                {errors.cover_letter && (
                  <span className="cr-apply-error">
                    {errors.cover_letter}
                  </span>
                )}
              </div>

              <div className="cr-apply-field">
                <label htmlFor="cr-apply-cover-file">
                  Or attach a cover letter file (optional)
                </label>
                <div className="cr-apply-file">
                  <input
                    ref={coverInputRef}
                    id="cr-apply-cover-file"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setCoverFile(file);
                      clearError("cover_letter_file");
                    }}
                    aria-invalid={!!errors.cover_letter_file}
                  />
                </div>
                {coverFile && (
                  <span className="cr-apply-file-name">
                    <i className="bi bi-paperclip" aria-hidden="true" />
                    {coverFile.name}
                  </span>
                )}
                {errors.cover_letter_file && (
                  <span className="cr-apply-error">
                    {errors.cover_letter_file}
                  </span>
                )}
              </div>

              <div className="cr-apply-actions">
                <button
                  type="submit"
                  className="cr-modal-btn"
                  disabled={status === "submitting"}
                >
                  <span className="cr-modal-btn-label">
                    {status === "submitting"
                      ? "Sending..."
                      : "Submit application"}
                  </span>
                  <span className="cr-modal-btn-icon">
                    {status === "submitting" ? (
                      <span
                        className="cr-apply-spinner"
                        aria-hidden="true"
                      />
                    ) : (
                      <i className="bi bi-send" aria-hidden="true" />
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className="cr-modal-btn-ghost"
                  onClick={onClose}
                >
                  <span className="cr-modal-btn-icon">
                    <i className="bi bi-x-lg" aria-hidden="true" />
                  </span>
                  <span className="cr-modal-btn-label">Cancel</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

/* ------------------------------------------------------------------ */
/* Job modal                                                          */
/* ------------------------------------------------------------------ */

function JobModal({
  job,
  onClose,
  onApply,
}: {
  job: Job;
  onClose: () => void;
  onApply: (job: Job) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const closing = closingState(job.closingDate);
  const closed = closing.state === "closed";
  const accent = departmentAccent(job.department);

  const content = (
    <div
      className="cr-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cr-modal-title"
    >
      <div className="cr-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="cr-modal-close"
          onClick={onClose}
          aria-label="Close position"
          autoFocus
        >
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>

        <div className="cr-modal-header">
          <div
            className="cr-modal-accent"
            style={{ background: accent }}
            aria-hidden="true"
          />
          <div className="cr-modal-badges">
            <span
              className="cr-dept-pill"
              style={{ background: accent }}
            >
              <i
                className={departmentIcon(job.department)}
                aria-hidden="true"
              />
              {job.departmentLabel}
            </span>
            <span className="cr-type-pill">
              {job.employmentTypeLabel}
            </span>
            {job.featured && (
              <span className="cr-featured-pill">Featured</span>
            )}
          </div>

          <h2 id="cr-modal-title" className="cr-modal-title">
            {job.title}
          </h2>

          <div className="cr-modal-meta">
            {job.location && (
              <span className="cr-modal-meta-item">
                <i className="bi bi-geo-alt" aria-hidden="true" />
                {job.location}
              </span>
            )}
            <span className="cr-modal-meta-item">
              <i className="bi bi-people" aria-hidden="true" />
              {job.positionsAvailable}{" "}
              {job.positionsAvailable === 1 ? "position" : "positions"}
            </span>
            {closing.state !== "none" && (
              <span
                className={`cr-modal-meta-item cr-closing-${closing.state}`}
              >
                <i className="bi bi-calendar3" aria-hidden="true" />
                {closing.label}
              </span>
            )}
          </div>
        </div>

        <div className="cr-modal-body">
          {job.summary && (
            <p className="cr-modal-summary">{job.summary}</p>
          )}

          {job.description && (
            <div className="cr-modal-section">
              <h3 className="cr-modal-section-title">
                About the role
              </h3>
              <div className="cr-modal-desc">{job.description}</div>
            </div>
          )}

          {job.responsibilities.length > 0 && (
            <div className="cr-modal-section">
              <h3 className="cr-modal-section-title">
                Responsibilities
              </h3>
              <ul className="cr-modal-list">
                {job.responsibilities.map((item, i) => (
                  <li key={i}>
                    <i className="bi bi-check2" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.requirements.length > 0 && (
            <div className="cr-modal-section">
              <h3 className="cr-modal-section-title">Requirements</h3>
              <ul className="cr-modal-list">
                {job.requirements.map((item, i) => (
                  <li key={i}>
                    <i className="bi bi-check2" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.niceToHave.length > 0 && (
            <div className="cr-modal-section">
              <h3 className="cr-modal-section-title">
                Nice to have
              </h3>
              <ul className="cr-modal-list cr-modal-list--soft">
                {job.niceToHave.map((item, i) => (
                  <li key={i}>
                    <i className="bi bi-plus-lg" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(job.salaryRange || job.howToApply) && (
            <div className="cr-modal-info">
              {job.salaryRange && (
                <div className="cr-modal-info-item">
                  <span className="cr-modal-info-label">Salary</span>
                  <span className="cr-modal-info-value">
                    {job.salaryRange}
                  </span>
                </div>
              )}
              {job.howToApply && (
                <div className="cr-modal-info-item">
                  <span className="cr-modal-info-label">
                    How to apply
                  </span>
                  <span className="cr-modal-info-value cr-modal-info-text">
                    {job.howToApply}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="cr-modal-footer">
            {closed ? (
              <span className="cr-modal-closed">
                <i
                  className="bi bi-x-circle-fill"
                  aria-hidden="true"
                />
                Applications closed
              </span>
            ) : (
              <button
                type="button"
                className="cr-modal-btn"
                onClick={() => onApply(job)}
              >
                <span className="cr-modal-btn-label">Apply now</span>
                <span className="cr-modal-btn-icon">
                  <i
                    className="bi bi-arrow-right"
                    aria-hidden="true"
                  />
                </span>
              </button>
            )}

            <button
              type="button"
              className="cr-modal-btn-ghost"
              onClick={onClose}
            >
              <span className="cr-modal-btn-icon">
                <i className="bi bi-arrow-left" aria-hidden="true" />
              </span>
              <span className="cr-modal-btn-label">
                Back to careers
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

/* ------------------------------------------------------------------ */
/* Job card                                                           */
/* ------------------------------------------------------------------ */

function JobCard({
  job,
  onView,
}: {
  job: Job;
  onView: () => void;
}) {
  const closing = closingState(job.closingDate);
  const accent = departmentAccent(job.department);

  return (
    <article
      className="cr-card"
      style={{ ["--cr-accent" as string]: accent }}
      onClick={onView}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onView();
        }
      }}
      aria-label={`View details for ${job.title}`}
    >
      <div className="cr-card-body">
        <div className="cr-card-badges">
          <span
            className="cr-dept-pill"
            style={{ background: accent }}
          >
            <i
              className={departmentIcon(job.department)}
              aria-hidden="true"
            />
            {job.departmentLabel}
          </span>
          <span className="cr-type-pill">
            {job.employmentTypeLabel}
          </span>
          {job.featured && (
            <span className="cr-featured-pill">
              <i className="bi bi-star-fill" aria-hidden="true" />
              Featured
            </span>
          )}
        </div>

        <h3 className="cr-card-title">{job.title}</h3>

        {job.summary && (
          <p className="cr-card-summary">{job.summary}</p>
        )}

        <div className="cr-card-meta">
          {job.location && (
            <span className="cr-card-meta-item">
              <i className="bi bi-geo-alt" aria-hidden="true" />
              {job.location}
            </span>
          )}
          <span className="cr-card-meta-item">
            <i className="bi bi-people" aria-hidden="true" />
            {job.positionsAvailable}{" "}
            {job.positionsAvailable === 1 ? "opening" : "openings"}
          </span>
          {closing.state !== "none" && (
            <span
              className={`cr-card-meta-item ${
                closing.state === "closed"
                  ? "is-closed"
                  : closing.state === "closing"
                    ? "is-closing"
                    : ""
              }`}
            >
              <i className="bi bi-calendar3" aria-hidden="true" />
              {closing.label}
            </span>
          )}
        </div>
      </div>

      <div className="cr-card-footer">
        {job.salaryRange ? (
          <span className="cr-card-salary">
            <i className="bi bi-cash-coin" aria-hidden="true" />
            {job.salaryRange}
          </span>
        ) : (
          <span className="cr-card-salary" style={{ opacity: 0.6 }}>
            <i className="bi bi-cash-coin" aria-hidden="true" />
            Negotiable
          </span>
        )}

        <button
          type="button"
          className="cr-card-view"
          onClick={(e) => {
            e.stopPropagation();
            onView();
          }}
          aria-label={`View details for ${job.title}`}
        >
          View details
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function CareersPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeDept, setActiveDept] = useState("all");
  const [activeType, setActiveType] = useState("all");
  const [query, setQuery] = useState("");

  const [selected, setSelected] = useState<Job | null>(null);
  const [applyJob, setApplyJob] = useState<Job | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw: unknown = await apiFetch("/api/public/careers/");
        if (cancelled) return;

        let list: BackendJob[] = [];
        if (Array.isArray(raw)) {
          list = raw as BackendJob[];
        } else if (raw && typeof raw === "object") {
          const results = (raw as { results?: unknown }).results;
          if (Array.isArray(results)) {
            list = results as BackendJob[];
          }
        }

        setJobs(list.map(parseJob));
      } catch (err) {
        if (!cancelled) {
          setJobs([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load open positions."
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

  const ordered = useMemo(() => {
    return [...jobs].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder)
        return a.displayOrder - b.displayOrder;
      const ca = closingState(a.closingDate);
      const cb = closingState(b.closingDate);
      const da = ca.days ?? 99999;
      const db = cb.days ?? 99999;
      return da - db;
    });
  }, [jobs]);

  const departments = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        count: number;
        icon: string;
        accent: string;
      }
    >();
    ordered.forEach((j) => {
      const key = j.department || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: j.departmentLabel || "Other",
          count: 1,
          icon: departmentIcon(key),
          accent: departmentAccent(key),
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [ordered]);

  const employmentTypes = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; count: number }
    >();
    ordered.forEach((j) => {
      const key = j.employmentType || "other";
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else
        map.set(key, {
          key,
          label: j.employmentTypeLabel || "Other",
          count: 1,
        });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [ordered]);

  const effectiveDept =
    activeDept === "all" ||
    departments.some((d) => d.key === activeDept)
      ? activeDept
      : "all";

  const effectiveType =
    activeType === "all" ||
    employmentTypes.some((t) => t.key === activeType)
      ? activeType
      : "all";

  const visible = useMemo(() => {
    let list = ordered;

    if (effectiveDept !== "all") {
      list = list.filter(
        (j) => (j.department || "other") === effectiveDept
      );
    }
    if (effectiveType !== "all") {
      list = list.filter(
        (j) => (j.employmentType || "other") === effectiveType
      );
    }

    const q = query.trim().toLowerCase();
    if (!q) return list;

    return list.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.summary.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.departmentLabel.toLowerCase().includes(q)
    );
  }, [ordered, effectiveDept, effectiveType, query]);

  const openPositions = useMemo(
    () =>
      jobs
        .filter((j) => closingState(j.closingDate).state !== "closed")
        .reduce((sum, j) => sum + j.positionsAvailable, 0),
    [jobs]
  );

  const uniqueLocations = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => {
      if (j.location) set.add(j.location.toLowerCase());
    });
    return set.size;
  }, [jobs]);

  const hasFilters =
    effectiveDept !== "all" || effectiveType !== "all" || query.trim() !== "";

  const clearFilters = useCallback(() => {
    setActiveDept("all");
    setActiveType("all");
    setQuery("");
  }, []);

  const openApply = useCallback((job: Job) => {
    setSelected(null);
    setApplyJob(job);
  }, []);

  return (
    <>
      <PageHero
        badge="Careers"
        title="Build your career with us."
        subtitle="Join a team that turns data and research into real-world impact. We are looking for curious, driven people who want to make a difference across Malawi and beyond."
        images={HERO_FALLBACKS}
        size="compact"
      >
        <a href="#careers-list" className="cr-btn-invert">
          <span className="cr-btn-label">Browse open roles</span>
          <span className="cr-btn-icon">
            <i className="bi bi-arrow-down" aria-hidden="true" />
          </span>
        </a>
        <Link href="/contact" className="cr-btn-invert-outline">
          <span className="cr-btn-label">Get in touch</span>
          <span className="cr-btn-icon">
            <i className="bi bi-envelope" aria-hidden="true" />
          </span>
        </Link>
      </PageHero>

      <section id="careers-list" className="cr-section">
        <div className="cr-container">
          {/* Stats */}
          {!loading && jobs.length > 0 && (
            <div className="cr-stats">
              <div className="cr-stat">
                <span className="cr-stat-num">{openPositions}</span>
                <span className="cr-stat-label">
                  {openPositions === 1
                    ? "Open position"
                    : "Open positions"}
                </span>
              </div>
              <div className="cr-stat">
                <span className="cr-stat-num">{departments.length}</span>
                <span className="cr-stat-label">
                  {departments.length === 1
                    ? "Department"
                    : "Departments"}
                </span>
              </div>
              <div className="cr-stat">
                <span className="cr-stat-num">{uniqueLocations}</span>
                <span className="cr-stat-label">
                  {uniqueLocations === 1 ? "Location" : "Locations"}
                </span>
              </div>
            </div>
          )}

          {/* Head */}
          <div className="cr-head">
            <span className="cr-kicker">Open positions</span>
            <h2 className="cr-title">Find the role that fits you</h2>
            <p className="cr-lead">
              We hire across research, engineering, design, operations and
              more. Every position is an opportunity to shape how data and
              evidence drive real change.
            </p>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="cr-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="cr-card cr-skel">
                  <div className="cr-skel-pills" />
                  <div className="cr-skel-bar" />
                  <div className="cr-skel-bar short" />
                  <div className="cr-skel-bar" />
                  <div className="cr-skel-bar short" />
                </div>
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="cr-empty">
              <span className="cr-empty-icon" aria-hidden="true">
                <i className="bi bi-briefcase" />
              </span>
              <h3 className="cr-empty-title">
                No open positions right now
              </h3>
              <p className="cr-empty-text">
                {error
                  ? `We could not reach the server (${error}). Please try again shortly.`
                  : "We are not actively hiring at the moment, but new roles open regularly. Send us your CV and we will reach out when something matches your profile."}
              </p>
              <div className="cr-empty-actions">
                <Link href="/contact" className="cr-btn-primary">
                  <span className="cr-btn-label">Send us your CV</span>
                  <span className="cr-btn-icon">
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </span>
                </Link>
                <Link href="/about" className="cr-empty-link">
                  <span>Learn about us</span>
                  <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="cr-toolbar">
                <div className="cr-toolbar-row">
                  <div className="cr-filters">
                    <button
                      type="button"
                      className={`cr-filter ${
                        effectiveDept === "all" ? "is-active" : ""
                      }`}
                      onClick={() => setActiveDept("all")}
                    >
                      <i className="bi bi-grid" aria-hidden="true" />
                      All departments
                      <span className="cr-filter-count">
                        {jobs.length}
                      </span>
                    </button>
                    {departments.map((d) => (
                      <button
                        key={d.key}
                        type="button"
                        className={`cr-filter ${
                          effectiveDept === d.key ? "is-active" : ""
                        }`}
                        onClick={() => setActiveDept(d.key)}
                      >
                        <i
                          className={`bi ${d.icon}`}
                          aria-hidden="true"
                        />
                        {d.label}
                        <span className="cr-filter-count">{d.count}</span>
                      </button>
                    ))}
                  </div>

                  <div className="cr-search">
                    <i className="bi bi-search" aria-hidden="true" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search roles, locations..."
                      aria-label="Search open positions"
                    />
                  </div>
                </div>

                {employmentTypes.length > 1 && (
                  <div className="cr-toolbar-row">
                    <div className="cr-filters">
                      <button
                        type="button"
                        className={`cr-filter cr-filter--type ${
                          effectiveType === "all" ? "is-active" : ""
                        }`}
                        onClick={() => setActiveType("all")}
                      >
                        <i
                          className="bi bi-briefcase"
                          aria-hidden="true"
                        />
                        All types
                      </button>
                      {employmentTypes.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          className={`cr-filter cr-filter--type ${
                            effectiveType === t.key ? "is-active" : ""
                          }`}
                          onClick={() => setActiveType(t.key)}
                        >
                          {t.label}
                          <span className="cr-filter-count">
                            {t.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <p className="cr-note">
                  Showing what we could load — backend note: {error}
                </p>
              )}

              {visible.length === 0 ? (
                <div className="cr-empty cr-empty--filter">
                  <span className="cr-empty-icon" aria-hidden="true">
                    <i className="bi bi-search" />
                  </span>
                  <h3 className="cr-empty-title">
                    No matching positions
                  </h3>
                  <p className="cr-empty-text">
                    Try a different keyword or clear the filters to see
                    all open roles.
                  </p>
                  {hasFilters && (
                    <div className="cr-empty-actions">
                      <button
                        type="button"
                        className="cr-btn-ghost-dark"
                        onClick={clearFilters}
                      >
                        <span className="cr-btn-label">
                          Clear filters
                        </span>
                        <span className="cr-btn-icon">
                          <i
                            className="bi bi-x-lg"
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="cr-grid">
                  {visible.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onView={() => setSelected(job)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {selected && (
        <JobModal
          job={selected}
          onClose={() => setSelected(null)}
          onApply={openApply}
        />
      )}
      {applyJob && (
        <ApplyModal job={applyJob} onClose={() => setApplyJob(null)} />
      )}

      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
    </>
  );
}