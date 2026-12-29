"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

/* ------------------------------------------------------------------ */
/* Contact + social — single source of truth                          */
/* ------------------------------------------------------------------ */

const CONTACT = {
  phone: "+265888370081",
  phoneDisplay: "+265 (0) 888 370 081",
  email: "admin@investinknowledge.mw",
  location: "Zomba, Malawi",
} as const;

const SOCIAL_LINKS = [
  { href: "#", label: "X", icon: "bi-twitter-x", className: "social-x" },
  { href: "#", label: "Instagram", icon: "bi-instagram", className: "social-instagram" },
  { href: "#", label: "Facebook", icon: "bi-facebook", className: "social-facebook" },
  { href: "#", label: "LinkedIn", icon: "bi-linkedin", className: "social-linkedin" },
] as const;

/* ------------------------------------------------------------------ */
/* Navigation groups                                                  */
/*                                                                     */
/* Icon notes:                                                        */
/* - `bi-handshake` does NOT exist in Bootstrap Icons → replaced       */
/* - `bi-globe2` was added in a later version → replaced with          */
/*   `bi-globe` which exists since v1.0.0 and works everywhere.        */
/*                                                                     */
/* Careers was moved from "About" → "Get Involved" because            */
/* "Join the mission" is the Get Involved eyebrow and careers is the   */
/* most direct way to join.                                            */
/* ------------------------------------------------------------------ */

type NavChild = {
  href: string;
  label: string;
  icon: string;
  desc: string;
};

type NavGroup = {
  key: string;
  label: string;
  eyebrow?: string;
  children: NavChild[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    key: "about",
    label: "About",
    eyebrow: "Who we are",
    children: [
      {
        href: "/about",
        label: "About Us",
        icon: "bi-info-circle",
        desc: "Our mission, vision and story",
      },
      {
        href: "/team",
        label: "Our Team",
        icon: "bi-people",
        desc: "Research, leadership and staff",
      },
    ],
  },
  {
    key: "work",
    label: "Our Work",
    eyebrow: "What we do",
    children: [
      {
        href: "/services",
        label: "Services",
        icon: "bi-gear",
        desc: "End-to-end research solutions",
      },
      {
        href: "/research-projects",
        label: "Research & Projects",
        icon: "bi-diagram-3",
        desc: "Featured studies and impact work",
      },
      {
        href: "/publications",
        label: "Publications",
        icon: "bi-journal-text",
        desc: "Reports, briefs and articles",
      },
    ],
  },
  {
    key: "media",
    label: "Media",
    eyebrow: "Latest updates",
    children: [
      {
        href: "/news-activities",
        label: "News & Activities",
        icon: "bi-newspaper",
        desc: "Latest updates and announcements",
      },
      {
        href: "/gallery",
        label: "Photo Gallery",
        icon: "bi-images",
        desc: "Photos from the field",
      },
      {
        href: "/newsletters",
        label: "Newsletters",
        icon: "bi-journal-bookmark",
        desc: "Periodic email editions",
      },
    ],
  },
  {
    key: "community",
    label: "Get Involved",
    eyebrow: "Join the mission",
    children: [
      {
        href: "/careers",
        label: "Careers",
        icon: "bi-briefcase",
        desc: "Join our growing team",
      },
      {
        href: "/partners",
        label: "Partners",
        icon: "bi-globe",
        desc: "Collaborators, funders and donors",
      },
      {
        href: "/csr",
        label: "CSR",
        icon: "bi-heart",
        desc: "Giving back to communities",
      },
      {
        href: "/queries",
        label: "Anonymous Queries",
        icon: "bi-incognito",
        desc: "Share feedback anonymously",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Static CSS — no backticks or ${} inside                            */
/* ------------------------------------------------------------------ */

const NAVBAR_CSS = `
.navbar-iki {
  --iki-red: #E31E24;
  --iki-red-dark: #B3121B;
  --iki-blue: #1B6CB5;
  --iki-blue-deep: #0E5AA7;
  --iki-sky: #6FC3F0;
  --iki-green: #7AC143;
  --iki-navy: #0A2239;
  --iki-navy-2: #0D2E55;
  --iki-ink: #3F4B5B;
  --iki-muted: #64748B;

  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 1030;
}

/* ---------- Icon safety net (minimal — Bootstrap Icons handles ::before) ---------- */
.navbar-iki i.bi {
  line-height: 1;
  font-style: normal;
  flex-shrink: 0;
}

/* ---------- Utility bar ---------- */
.navbar-utility {
  max-height: 40px;
  opacity: 1;
  overflow: hidden;
  background:
    radial-gradient(700px 100px at 100% 0%, rgba(30, 122, 209, 0.28), transparent 65%),
    radial-gradient(500px 100px at 0% 100%, rgba(227, 30, 36, 0.15), transparent 65%),
    linear-gradient(90deg, var(--iki-navy) 0%, var(--iki-navy-2) 100%);
  color: #c3d3e5;
  transition:
    max-height 0.35s cubic-bezier(0.22, 0.61, 0.36, 1),
    opacity 0.25s ease;
}
.navbar-iki.scrolled .navbar-utility {
  max-height: 0;
  opacity: 0;
}

.navbar-utility-inner {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.78rem;
}
@media (min-width: 576px)  { .navbar-utility-inner { max-width: 540px; } }
@media (min-width: 768px)  { .navbar-utility-inner { max-width: 720px; } }
@media (min-width: 992px)  { .navbar-utility-inner { max-width: 960px; } }
@media (min-width: 1200px) { .navbar-utility-inner { max-width: 1140px; } }
@media (min-width: 1400px) { .navbar-utility-inner { max-width: 1320px; } }

.navbar-utility-left {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  min-width: 0;
}
.utility-link,
.utility-text {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.15s ease;
  line-height: 1;
}
.utility-link:hover { color: #ffffff; }
.utility-link i,
.utility-text i {
  color: var(--iki-sky);
  font-size: 0.8rem;
  flex-shrink: 0;
}
.utility-link span,
.utility-text span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.utility-sep {
  width: 1px;
  height: 14px;
  background: rgba(255, 255, 255, 0.14);
  flex-shrink: 0;
}

.navbar-utility-right {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
}
.utility-label {
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--iki-sky);
  margin-right: 0.15rem;
}

/* Social icons — brand-coloured circles */
.utility-social {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: #ffffff;
  text-decoration: none;
  box-shadow: 0 2px 6px -2px rgba(0, 0, 0, 0.45);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    filter 0.15s ease;
}
.utility-social.social-x { background: #000000; }
.utility-social.social-instagram {
  background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);
}
.utility-social.social-facebook { background: #1877F2; }
.utility-social.social-linkedin { background: #0A66C2; }
.utility-social:hover {
  transform: translateY(-2px) scale(1.08);
  filter: brightness(1.15);
  box-shadow: 0 4px 10px -2px rgba(0, 0, 0, 0.55);
  color: #ffffff;
}
.utility-social i { font-size: 0.75rem; }

/* ---------- Main navbar shell ---------- */
.navbar-iki-main {
  background: rgba(255, 255, 255, 0.94);
  -webkit-backdrop-filter: saturate(180%) blur(14px);
  backdrop-filter: saturate(180%) blur(14px);
  border-bottom: 1px solid rgba(10, 34, 57, 0.06);
  padding: 0.75rem 0;
  transition:
    padding 0.3s ease,
    box-shadow 0.3s ease,
    background 0.3s ease;
}
.navbar-iki.scrolled .navbar-iki-main {
  padding: 0.55rem 0;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 14px 40px -22px rgba(10, 34, 57, 0.35);
}

body { padding-top: 108px; }

.navbar-iki-inner {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
@media (min-width: 576px)  { .navbar-iki-inner { max-width: 540px; } }
@media (min-width: 768px)  { .navbar-iki-inner { max-width: 720px; } }
@media (min-width: 992px)  { .navbar-iki-inner { max-width: 960px; } }
@media (min-width: 1200px) { .navbar-iki-inner { max-width: 1140px; } }
@media (min-width: 1400px) { .navbar-iki-inner { max-width: 1320px; } }

/* ---------- Brand ---------- */
.navbar-iki-brand {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  flex-shrink: 0;
  line-height: 0;
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.navbar-iki-brand:hover { transform: scale(1.02); opacity: 0.92; }
.navbar-iki-brand img { height: 42px; width: auto; display: block; }

/* ---------- Mobile toggle ---------- */
.navbar-iki-toggle {
  display: none;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 5px;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  border: 1px solid rgba(10, 34, 57, 0.1);
  background: #ffffff;
  cursor: pointer;
  padding: 0;
  transition: background 0.2s ease, border-color 0.2s ease,
    transform 0.2s ease;
}
.navbar-iki-toggle:hover {
  background: #f8fafc;
  border-color: rgba(10, 34, 57, 0.18);
}
.navbar-iki-toggle span {
  display: block;
  width: 20px;
  height: 2px;
  border-radius: 2px;
  background: var(--iki-navy);
  transition: transform 0.3s ease, opacity 0.2s ease,
    background 0.2s ease;
}
.navbar-iki-toggle.open {
  background: var(--iki-red);
  border-color: var(--iki-red);
  box-shadow: 0 8px 20px -8px rgba(227, 30, 36, 0.55);
}
.navbar-iki-toggle.open span { background: #ffffff; }
.navbar-iki-toggle.open span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
.navbar-iki-toggle.open span:nth-child(2) { opacity: 0; }
.navbar-iki-toggle.open span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }

/* ---------- Menu ---------- */
.navbar-iki-menu {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  justify-content: flex-end;
}
.navbar-iki-list {
  display: flex;
  align-items: center;
  gap: 0.15rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.nav-link-iki {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.6rem 0.9rem;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--iki-ink);
  text-decoration: none;
  border-radius: 8px;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;
  white-space: nowrap;
  font-family: inherit;
  line-height: 1.2;
}
.nav-link-iki::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: 3px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--iki-red);
  transform: translateX(-50%) scale(0);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  pointer-events: none;
}
.nav-link-iki:hover {
  color: var(--iki-red);
  background: rgba(227, 30, 36, 0.06);
}
.nav-link-iki.active {
  color: var(--iki-red);
  background: rgba(227, 30, 36, 0.09);
  font-weight: 700;
}
.nav-link-iki.active::after {
  transform: translateX(-50%) scale(1);
}

/* ---------- Dropdown ---------- */
.navbar-iki-dropdown { position: relative; }
.dropdown-toggle-iki {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.dropdown-chevron {
  width: 13px;
  height: 13px;
  transition: transform 0.22s ease;
}
.navbar-iki-dropdown.show .dropdown-chevron { transform: rotate(180deg); }

.dropdown-menu-iki {
  position: absolute;
  top: calc(100% + 12px);
  left: 50%;
  transform: translateX(-50%) translateY(-6px) scale(0.96);
  transform-origin: top center;
  min-width: 380px;
  padding: 0.65rem;
  list-style: none;
  margin: 0;
  background: #ffffff;
  border: 1px solid rgba(10, 34, 57, 0.08);
  border-radius: 18px;
  box-shadow:
    0 32px 68px -22px rgba(10, 34, 57, 0.36),
    0 2px 10px rgba(10, 34, 57, 0.07);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition:
    opacity 0.2s ease,
    transform 0.24s cubic-bezier(0.22, 0.61, 0.36, 1),
    visibility 0s linear 0.24s;
  z-index: 20;
}
.dropdown-menu-iki::before {
  content: "";
  position: absolute;
  top: -16px;
  left: 0;
  right: 0;
  height: 16px;
  pointer-events: auto;
}
.navbar-iki-dropdown.show .dropdown-menu-iki {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateX(-50%) translateY(0) scale(1);
  transition:
    opacity 0.2s ease,
    transform 0.24s cubic-bezier(0.22, 0.61, 0.36, 1),
    visibility 0s linear 0s;
}

.dropdown-eyebrow {
  padding: 0.7rem 1.05rem 0.4rem;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--iki-muted);
}

.dropdown-item-iki {
  display: flex;
  align-items: flex-start;
  gap: 0.95rem;
  padding: 0.9rem 1.05rem;
  border-radius: 12px;
  text-decoration: none;
  color: var(--iki-ink);
  transition: background 0.18s ease;
}
.dropdown-item-iki:hover {
  background: rgba(227, 30, 36, 0.05);
}
.dropdown-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 12px;
  background: rgba(227, 30, 36, 0.08);
  color: var(--iki-red);
  font-size: 1.2rem;
  transition: background 0.2s ease, color 0.2s ease, transform 0.3s ease;
}
.dropdown-item-iki:hover .dropdown-icon {
  background: var(--iki-red);
  color: #ffffff;
  transform: scale(1.05);
}
.dropdown-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dropdown-text strong {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--iki-navy);
  line-height: 1.25;
}
.dropdown-text small {
  font-size: 0.85rem;
  color: var(--iki-muted);
  line-height: 1.45;
}

/* ---------- Contact CTA ---------- */
.btn-contact-iki {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.62rem 1.25rem;
  margin-left: 0.6rem;
  font-size: 0.92rem;
  font-weight: 700;
  color: #ffffff;
  text-decoration: none;
  background: linear-gradient(135deg, var(--iki-red) 0%, var(--iki-red-dark) 100%);
  border-radius: 999px;
  box-shadow: 0 8px 20px -8px rgba(227, 30, 36, 0.55);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  white-space: nowrap;
  line-height: 1.2;
}
.btn-contact-iki::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    115deg,
    transparent 30%,
    rgba(255, 255, 255, 0.35) 50%,
    transparent 70%
  );
  transform: translateX(-120%);
  transition: transform 0.65s cubic-bezier(0.22, 0.61, 0.36, 1);
  pointer-events: none;
}
.btn-contact-iki:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 26px -8px rgba(227, 30, 36, 0.65);
  color: #ffffff;
}
.btn-contact-iki:hover::before { transform: translateX(120%); }
.btn-contact-iki svg {
  width: 15px;
  height: 15px;
  transition: transform 0.2s ease;
  position: relative;
  z-index: 1;
}
.btn-contact-iki span { position: relative; z-index: 1; }
.btn-contact-iki:hover svg { transform: translateX(2px); }

/* ---------- Backdrop ---------- */
.navbar-iki-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1029;
  background: rgba(10, 34, 57, 0.5);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.2s ease, visibility 0s linear 0.2s;
}
.navbar-iki-backdrop.show {
  opacity: 1;
  visibility: visible;
  transition: opacity 0.2s ease, visibility 0s linear 0s;
}

/* ---------- Mobile contact footer (hidden on desktop) ---------- */
.navbar-mobile-contact { display: none; }

/* ---------- Responsive ---------- */
@media (max-width: 1200px) {
  .nav-link-iki { padding: 0.5rem 0.65rem; font-size: 0.9rem; }
  .btn-contact-iki { padding: 0.55rem 1rem; font-size: 0.88rem; }
  .navbar-iki-brand img { height: 38px; }
  .dropdown-menu-iki { min-width: 340px; }
  .dropdown-icon { width: 44px; height: 44px; font-size: 1.1rem; }
  .dropdown-text strong { font-size: 1rem; }
  .dropdown-text small { font-size: 0.82rem; }
}

/* ---------- Mobile: keep the utility bar visible (email + socials) ---------- */
@media (max-width: 991px) {
  body { padding-top: 108px; }

  .navbar-utility-inner {
    padding: 0 0.75rem;
    gap: 0.5rem;
    font-size: 0.74rem;
  }
  .navbar-utility-left {
    gap: 0.5rem;
    flex: 1;
    min-width: 0;
  }
  .navbar-utility-left .utility-link {
    min-width: 0;
    max-width: 100%;
  }

  /* Keep the email; hide phone, separators, location and "Follow us" label */
  .navbar-utility-left .utility-link[href^="tel:"],
  .navbar-utility-left .utility-sep,
  .navbar-utility-left .utility-text,
  .utility-label {
    display: none;
  }

  .navbar-utility-right {
    gap: 0.25rem;
  }
  .utility-social {
    width: 22px;
    height: 22px;
  }
  .utility-social i {
    font-size: 0.7rem;
  }
}

/* ============================================================
   MOBILE DRAWER — key fixes
   1. backdrop-filter on .navbar-iki-main creates a containing
      block for position: fixed descendants → drawer was trapped
      inside a 68px-tall box. Remove it on mobile.
   2. Toggle sits above the drawer so the user can close it.
   3. Drawer has a proper header/footer structure and better
      item styling.
   4. Drawer top padding accounts for the now-visible utility bar.
   ============================================================ */
@media (max-width: 992px) {
  .navbar-iki-main {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    background: #ffffff;
  }

  .navbar-iki-toggle {
    display: flex;
    position: relative;
    z-index: 1050;
  }

  .navbar-iki-menu {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: auto;
    width: min(400px, 92vw);
    max-width: 100vw;
    height: 100vh;
    height: 100dvh;
    max-height: 100dvh;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: 0;
    padding: 7rem 0 1.25rem;
    background: #ffffff;
    border-left: 1px solid rgba(10, 34, 57, 0.08);
    box-shadow: -30px 0 80px -22px rgba(10, 34, 57, 0.45);
    transform: translateX(100%);
    transition: transform 0.34s cubic-bezier(0.22, 0.8, 0.28, 1);
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    z-index: 1040;
    border-top-left-radius: 22px;
    border-bottom-left-radius: 22px;
  }

  .navbar-iki-menu.show { transform: translateX(0); }

  .navbar-iki-menu::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--iki-red), var(--iki-blue), var(--iki-green));
  }

  .navbar-iki-list {
    flex-direction: column;
    align-items: stretch;
    gap: 0.35rem;
    width: 100%;
    padding: 0 1rem;
    margin: 0 0 0.75rem;
  }

  .nav-link-iki {
    width: 100%;
    padding: 0.92rem 1rem;
    font-size: 1rem;
    font-weight: 600;
    justify-content: space-between;
    border-radius: 12px;
    background: #f8fafc;
    border: 1px solid rgba(10, 34, 57, 0.06);
    color: var(--iki-navy);
    line-height: 1.25;
    transition: background 0.18s ease, border-color 0.18s ease,
      color 0.18s ease, transform 0.18s ease;
  }
  .nav-link-iki:hover {
    background: rgba(227, 30, 36, 0.06);
    border-color: rgba(227, 30, 36, 0.2);
    color: var(--iki-red);
  }
  .nav-link-iki.active {
    background: linear-gradient(135deg, rgba(227, 30, 36, 0.12), rgba(227, 30, 36, 0.04));
    border-color: rgba(227, 30, 36, 0.28);
    color: var(--iki-red);
    font-weight: 700;
  }
  .nav-link-iki::after { display: none; }

  .navbar-iki-dropdown { width: 100%; }
  .dropdown-toggle-iki { width: 100%; }

  .dropdown-menu-iki {
    position: static;
    transform: none;
    min-width: 0;
    width: 100%;
    padding: 0 0 0 0.75rem;
    margin: 0.4rem 0 0;
    background: transparent;
    border: none;
    border-radius: 0;
    box-shadow: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    display: none;
    border-left: 2px solid rgba(227, 30, 36, 0.25);
    transition: none;
  }
  .dropdown-menu-iki::before { display: none; }

  .navbar-iki-dropdown.show .dropdown-menu-iki {
    display: block;
    transform: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  .dropdown-eyebrow {
    padding: 0.55rem 0.85rem 0.35rem;
    font-size: 0.6rem;
    letter-spacing: 0.16em;
  }

  .dropdown-item-iki {
    padding: 0.72rem 0.85rem;
    border-radius: 10px;
    margin-bottom: 0.3rem;
    background: #ffffff;
    border: 1px solid rgba(10, 34, 57, 0.05);
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .dropdown-item-iki:last-child { margin-bottom: 0; }
  .dropdown-item-iki:hover {
    background: rgba(227, 30, 36, 0.04);
    border-color: rgba(227, 30, 36, 0.18);
  }

  .dropdown-icon {
    width: 40px;
    height: 40px;
    font-size: 1rem;
    border-radius: 10px;
  }
  .dropdown-text strong { font-size: 0.94rem; }
  .dropdown-text small { font-size: 0.76rem; }

  .btn-contact-iki {
    margin: 0.75rem 1rem 0;
    padding: 0.95rem 1.2rem;
    font-size: 0.95rem;
    justify-content: center;
    width: calc(100% - 2rem);
    border-radius: 14px;
  }
  .btn-contact-iki svg { width: 16px; height: 16px; }

  .navbar-mobile-contact {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    margin: 1rem 1rem 0;
    padding: 1.15rem 1rem 1rem;
    border-radius: 14px;
    background: linear-gradient(135deg, var(--iki-navy) 0%, var(--iki-navy-2) 100%);
    color: #c3d3e5;
    font-size: 0.82rem;
  }
  .navbar-mobile-contact-row {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    color: inherit;
    text-decoration: none;
    line-height: 1.35;
    transition: color 0.15s ease;
    word-break: break-word;
  }
  .navbar-mobile-contact-row:hover { color: #ffffff; }
  .navbar-mobile-contact-row i {
    color: var(--iki-sky);
    font-size: 0.9rem;
    flex-shrink: 0;
    width: 18px;
    text-align: center;
  }
  .navbar-mobile-contact-row span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .navbar-mobile-social {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.35rem;
    padding-top: 0.85rem;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
  .navbar-mobile-social a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    color: #ffffff;
    font-size: 0.88rem;
    box-shadow: 0 3px 8px -3px rgba(0, 0, 0, 0.5);
    transition:
      transform 0.15s ease,
      box-shadow 0.15s ease,
      filter 0.15s ease;
  }
  .navbar-mobile-social a.social-x { background: #000000; }
  .navbar-mobile-social a.social-instagram {
    background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);
  }
  .navbar-mobile-social a.social-facebook { background: #1877F2; }
  .navbar-mobile-social a.social-linkedin { background: #0A66C2; }
  .navbar-mobile-social a:hover {
    transform: translateY(-2px) scale(1.08);
    filter: brightness(1.15);
    box-shadow: 0 6px 14px -4px rgba(0, 0, 0, 0.55);
  }
}

@media (max-width: 480px) {
  body { padding-top: 100px; }
  .navbar-iki-brand img { height: 34px; }

  .navbar-utility-inner {
    font-size: 0.7rem;
    padding: 0 0.6rem;
  }
  .utility-social {
    width: 20px;
    height: 20px;
  }
  .utility-social i {
    font-size: 0.66rem;
  }

  .navbar-iki-menu {
    padding-top: 6.5rem;
    width: min(360px, 94vw);
  }
  .nav-link-iki {
    padding: 0.85rem 0.9rem;
    font-size: 0.96rem;
  }
  .dropdown-item-iki { padding: 0.65rem 0.75rem; }
  .dropdown-icon { width: 36px; height: 36px; font-size: 0.95rem; }
  .dropdown-text strong { font-size: 0.9rem; }
  .dropdown-text small { font-size: 0.72rem; }
  .navbar-mobile-contact { padding: 1rem 0.9rem 0.9rem; }
}

@media (prefers-reduced-motion: reduce) {
  .navbar-iki *,
  .navbar-iki *::before,
  .navbar-iki *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

const BOOTSTRAP_ICONS_HREF =
  "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css";

/**
 * Parse a version string like "1.11.3" into [major, minor, patch].
 * Returns [0, 0, 0] if the string cannot be parsed.
 */
function parseVersion(v: string): [number, number, number] {
  const parts = v.split(".").map((n) => parseInt(n, 10));
  return [
    parts[0] || 0,
    parts[1] || 0,
    parts[2] || 0,
  ];
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const pathname = usePathname();

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setOpenDropdown(null);
  }

  /* ----------------------------------------------------------------
     Ensure a MODERN Bootstrap Icons stylesheet is loaded.
     The old safety net skipped loading if ANY link existed — which
     caused problems when the project already had an OLD version
     (e.g. v1.0.0) that lacked newer icons like bi-globe2.
     Now we only skip if the existing link is v1.10+.
     ---------------------------------------------------------------- */
  useEffect(() => {
    if (typeof document === "undefined") return;

    const links = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[href*="bootstrap-icons"]')
    );

    for (const link of links) {
      const href = link.getAttribute("href") || "";
      const match = href.match(/bootstrap-icons@?\/?([\d.]+)/);
      if (match) {
        const [major, minor] = parseVersion(match[1]);
        if (major > 1 || (major === 1 && minor >= 10)) {
          return; // modern enough
        }
      }
    }

    const existingTag = document.querySelector(
      'link[data-iki-bootstrap-icons="true"]'
    );
    if (existingTag) return;

    const newLink = document.createElement("link");
    newLink.rel = "stylesheet";
    newLink.href = BOOTSTRAP_ICONS_HREF;
    newLink.setAttribute("data-iki-bootstrap-icons", "true");
    document.head.appendChild(newLink);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen && !openDropdown) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest(".navbar-iki")) {
        setMobileOpen(false);
        setOpenDropdown(null);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [mobileOpen, openDropdown]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setOpenDropdown(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const close = () => {
    setMobileOpen(false);
    setOpenDropdown(null);
  };

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");

  const linkClass = (href: string) =>
    `nav-link-iki ${isActive(href) ? "active" : ""}`;

  const toggleDropdown = (key: string) =>
    setOpenDropdown((prev) => (prev === key ? null : key));

  const handlePointerEnter = (key: string, pointerType: string) => {
    if (pointerType === "touch") return;
    setOpenDropdown(key);
  };

  const handlePointerLeave = (key: string, pointerType: string) => {
    if (pointerType === "touch") return;
    setOpenDropdown((prev) => (prev === key ? null : prev));
  };

  return (
    <>
      <header className={`navbar-iki ${scrolled ? "scrolled" : ""}`}>
        {/* ---------- Utility bar ---------- */}
        <div className="navbar-utility">
          <div className="navbar-utility-inner">
            <div className="navbar-utility-left">
              <a
                href={`tel:${CONTACT.phone}`}
                className="utility-link"
                aria-label={`Call ${CONTACT.phoneDisplay}`}
              >
                <i className="bi bi-telephone-fill" aria-hidden="true" />
                <span>{CONTACT.phoneDisplay}</span>
              </a>

              <span className="utility-sep" aria-hidden="true" />

              <a
                href={`mailto:${CONTACT.email}`}
                className="utility-link"
                aria-label={`Email ${CONTACT.email}`}
              >
                <i className="bi bi-envelope-fill" aria-hidden="true" />
                <span>{CONTACT.email}</span>
              </a>

              <span className="utility-sep" aria-hidden="true" />

              <span className="utility-text">
                <i className="bi bi-geo-alt-fill" aria-hidden="true" />
                <span>{CONTACT.location}</span>
              </span>
            </div>

            <div className="navbar-utility-right">
              <span className="utility-label">Follow us</span>
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  className={`utility-social ${s.className}`}
                  aria-label={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className={`bi ${s.icon}`} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* ---------- Main navbar ---------- */}
        <div className="navbar-iki-main">
          <nav className="navbar-iki-inner" aria-label="Main navigation">
            <Link
              href="/"
              className="navbar-iki-brand"
              onClick={close}
              aria-label="Invest in Knowledge — Home"
            >
              <Image
                src="/logo.jpg"
                alt="Invest in Knowledge"
                width={375}
                height={120}
                priority
                sizes="(max-width: 480px) 110px, (max-width: 1200px) 120px, 135px"
              />
            </Link>

            <button
              type="button"
              className={`navbar-iki-toggle ${mobileOpen ? "open" : ""}`}
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              aria-controls="iki-main-menu"
            >
              <span />
              <span />
              <span />
            </button>

            <div
              id="iki-main-menu"
              className={`navbar-iki-menu ${mobileOpen ? "show" : ""}`}
            >
              <ul className="navbar-iki-list">
                <li>
                  <Link href="/" className={linkClass("/")} onClick={close}>
                    Home
                  </Link>
                </li>

                {NAV_GROUPS.map((group) => {
                  const groupActive = group.children.some((c) =>
                    isActive(c.href)
                  );
                  const isOpen = openDropdown === group.key;
                  return (
                    <li
                      key={group.key}
                      className={`navbar-iki-dropdown ${isOpen ? "show" : ""}`}
                      onPointerEnter={(e) =>
                        handlePointerEnter(group.key, e.pointerType)
                      }
                      onPointerLeave={(e) =>
                        handlePointerLeave(group.key, e.pointerType)
                      }
                    >
                      <button
                        type="button"
                        className={`nav-link-iki dropdown-toggle-iki ${
                          groupActive ? "active" : ""
                        }`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleDropdown(group.key);
                        }}
                        aria-expanded={isOpen}
                        aria-haspopup="true"
                      >
                        {group.label}
                        <svg
                          className="dropdown-chevron"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 9l6 6 6-6"
                          />
                        </svg>
                      </button>

                      <ul className="dropdown-menu-iki">
                        {group.eyebrow && (
                          <li
                            className="dropdown-eyebrow"
                            aria-hidden="true"
                          >
                            {group.eyebrow}
                          </li>
                        )}
                        {group.children.map((item) => (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              className="dropdown-item-iki"
                              onClick={close}
                            >
                              <span className="dropdown-icon">
                                <i
                                  className={`bi ${item.icon}`}
                                  aria-hidden="true"
                                />
                              </span>
                              <span className="dropdown-text">
                                <strong>{item.label}</strong>
                                <small>{item.desc}</small>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>

              <Link
                href="/contact"
                className="btn-contact-iki"
                onClick={close}
              >
                <span>Contact Us</span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 12h14M13 6l6 6-6 6"
                  />
                </svg>
              </Link>

              {/* Mobile-only contact footer — replaces the hidden utility bar */}
              <div className="navbar-mobile-contact">
                <a
                  href={`tel:${CONTACT.phone}`}
                  className="navbar-mobile-contact-row"
                >
                  <i className="bi bi-telephone-fill" aria-hidden="true" />
                  <span>{CONTACT.phoneDisplay}</span>
                </a>
                <a
                  href={`mailto:${CONTACT.email}`}
                  className="navbar-mobile-contact-row"
                >
                  <i className="bi bi-envelope-fill" aria-hidden="true" />
                  <span>{CONTACT.email}</span>
                </a>
                <span className="navbar-mobile-contact-row">
                  <i className="bi bi-geo-alt-fill" aria-hidden="true" />
                  <span>{CONTACT.location}</span>
                </span>
                <div className="navbar-mobile-social">
                  {SOCIAL_LINKS.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      className={s.className}
                      aria-label={s.label}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className={`bi ${s.icon}`} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </nav>
        </div>
      </header>

      <div
        className={`navbar-iki-backdrop ${mobileOpen ? "show" : ""}`}
        onClick={close}
        aria-hidden="true"
      />

      <style dangerouslySetInnerHTML={{ __html: NAVBAR_CSS }} />
    </>
  );
}