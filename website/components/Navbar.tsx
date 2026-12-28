"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

type NavChild = {
  href: string;
  label: string;
  icon: string;
  desc: string;
};

type NavGroup = {
  key: string;
  label: string;
  children: NavChild[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    key: "about",
    label: "About",
    children: [
      {
        href: "/about",
        label: "About Us",
        icon: "bi-info-circle",
        desc: "Who we are and what we stand for",
      },
      {
        href: "/team",
        label: "Our Team",
        icon: "bi-people",
        desc: "Meet the researchers behind IKI",
      },
      {
        href: "/careers",
        label: "Careers",
        icon: "bi-briefcase",
        desc: "Join our growing team",
      },
    ],
  },
  {
    key: "work",
    label: "Work",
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
        desc: "Featured studies and impact evaluations",
      },
      {
        href: "/publications",
        label: "Publications",
        icon: "bi-journal-text",
        desc: "Reports, briefs and journal articles",
      },
    ],
  },
  {
    key: "media",
    label: "Media",
    children: [
      {
        href: "/news-activities",
        label: "News & Activities",
        icon: "bi-newspaper",
        desc: "Latest updates & stories",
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
        desc: "Periodic publications",
      },
    ],
  },
  {
    key: "community",
    label: "Community",
    children: [
      {
        href: "/partners",
        label: "Partners",
        icon: "bi-handshake",
        desc: "Collaborators, funders & donors",
      },
      {
        href: "/charity",
        label: "Charity Activities",
        icon: "bi-heart",
        desc: "Giving back to communities",
      },
    ],
  },
];

/* Static CSS — no backticks or ${} inside, safe for dangerouslySetInnerHTML.
   Colours come from the logo (red wordmark, blue globe, green accent).
   Header inner mirrors Bootstrap .container so it aligns with page content. */
const NAVBAR_CSS = `
.navbar-iki {
  --iki-red: #E31E24;
  --iki-red-dark: #B3121B;
  --iki-blue: #1B6CB5;
  --iki-green: #7AC143;
  --iki-navy: #0A2239;
  --iki-ink: #3F4B5B;
  --iki-muted: #64748B;

  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 1030;
  background: #ffffff;
  transition: box-shadow 0.25s ease, padding 0.25s ease;
  padding: 0.75rem 0;
}
.navbar-iki.scrolled {
  padding: 0.55rem 0;
  box-shadow: 0 12px 30px -18px rgba(10, 34, 57, 0.35);
}

/* Push page content below the fixed header */
body {
  padding-top: 68px;
}
@media (max-width: 480px) {
  body { padding-top: 60px; }
}

/* Mirror Bootstrap .container so the header aligns with page content */
.navbar-iki-inner {
  width: 100%;
  padding: 0 0.75rem;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
@media (min-width: 576px) { .navbar-iki-inner { max-width: 540px; } }
@media (min-width: 768px) { .navbar-iki-inner { max-width: 720px; } }
@media (min-width: 992px) { .navbar-iki-inner { max-width: 960px; } }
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
.navbar-iki-brand:hover {
  transform: scale(1.02);
  opacity: 0.92;
}
.navbar-iki-brand img {
  height: 42px;
  width: auto;
  display: block;
}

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
  transition: background 0.2s ease, border-color 0.2s ease;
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
  transition: transform 0.3s ease, opacity 0.2s ease;
}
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
  gap: 0.2rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.nav-link-iki {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.55rem 0.85rem;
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
.nav-link-iki:hover {
  color: var(--iki-red);
  background: rgba(227, 30, 36, 0.07);
}
.nav-link-iki.active {
  color: var(--iki-red);
  background: rgba(227, 30, 36, 0.09);
  font-weight: 700;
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
  transition: transform 0.2s ease;
}
.navbar-iki-dropdown.show .dropdown-chevron { transform: rotate(180deg); }

.dropdown-menu-iki {
  position: absolute;
  top: calc(100% + 12px);
  left: 50%;
  transform: translateX(-50%) translateY(-6px);
  min-width: 310px;
  padding: 0.5rem;
  list-style: none;
  margin: 0;
  background: #ffffff;
  border: 1px solid rgba(10, 34, 57, 0.08);
  border-radius: 14px;
  box-shadow: 0 24px 50px -16px rgba(10, 34, 57, 0.28),
              0 2px 8px rgba(10, 34, 57, 0.06);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease, visibility 0s linear 0.18s;
  z-index: 20;
}
.navbar-iki-dropdown.show .dropdown-menu-iki {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateX(-50%) translateY(0);
  transition: opacity 0.18s ease, transform 0.18s ease, visibility 0s linear 0s;
}
.dropdown-item-iki {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
  padding: 0.7rem 0.8rem;
  border-radius: 10px;
  text-decoration: none;
  color: var(--iki-ink);
  transition: background 0.15s ease;
}
.dropdown-item-iki:hover { background: rgba(227, 30, 36, 0.05); }
.dropdown-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  border-radius: 10px;
  background: rgba(227, 30, 36, 0.08);
  color: var(--iki-red);
  font-size: 1.1rem;
  transition: background 0.15s ease, color 0.15s ease;
}
.dropdown-item-iki:hover .dropdown-icon {
  background: var(--iki-red);
  color: #ffffff;
}
.dropdown-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.dropdown-text strong {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--iki-navy);
  line-height: 1.25;
}
.dropdown-text small {
  font-size: 0.8rem;
  color: var(--iki-muted);
  line-height: 1.4;
}

/* ---------- CTA button ---------- */
.btn-contact-iki {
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
.btn-contact-iki:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 26px -8px rgba(227, 30, 36, 0.65);
  color: #ffffff;
}
.btn-contact-iki svg {
  width: 15px;
  height: 15px;
  transition: transform 0.2s ease;
}
.btn-contact-iki:hover svg { transform: translateX(2px); }

/* ---------- Backdrop ---------- */
.navbar-iki-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1029;
  background: rgba(10, 34, 57, 0.38);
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

/* ---------- Responsive ---------- */
@media (max-width: 1200px) {
  .nav-link-iki { padding: 0.5rem 0.65rem; font-size: 0.9rem; }
  .btn-contact-iki { padding: 0.55rem 1rem; font-size: 0.88rem; }
  .navbar-iki-brand img { height: 38px; }
  .dropdown-menu-iki { min-width: 280px; }
}

@media (max-width: 992px) {
  .navbar-iki-toggle { display: flex; }

  .navbar-iki-menu {
    position: fixed;
    top: 0; right: 0; bottom: 0;
    width: min(360px, 90vw);
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: 0;
    padding: 5.5rem 1.25rem 1.5rem;
    background: #ffffff;
    border-left: 1px solid rgba(10, 34, 57, 0.08);
    box-shadow: -24px 0 60px -20px rgba(10, 34, 57, 0.35);
    transform: translateX(100%);
    transition: transform 0.32s cubic-bezier(0.22, 0.8, 0.28, 1);
    overflow-y: auto;
    z-index: 1040;
  }
  .navbar-iki-menu.show { transform: translateX(0); }

  .navbar-iki-list {
    flex-direction: column;
    align-items: stretch;
    gap: 0.2rem;
    width: 100%;
  }
  .nav-link-iki {
    width: 100%;
    padding: 0.9rem 1rem;
    font-size: 1rem;
    justify-content: space-between;
  }
  .navbar-iki-dropdown { width: 100%; }
  .dropdown-toggle-iki { width: 100%; }

  .dropdown-menu-iki {
    position: static;
    transform: none;
    min-width: 0;
    width: 100%;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: 0;
    box-shadow: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    display: none;
    margin-top: 0.25rem;
    transition: none;
  }
  .navbar-iki-dropdown.show .dropdown-menu-iki {
    display: block;
    transform: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
  .dropdown-item-iki {
    padding: 0.75rem 1rem;
    background: rgba(227, 30, 36, 0.04);
    margin-bottom: 0.25rem;
  }
  .dropdown-text strong { font-size: 0.95rem; }
  .dropdown-text small { font-size: 0.8rem; }

  .btn-contact-iki {
    margin-top: 1rem;
    margin-left: 0;
    justify-content: center;
    width: 100%;
    padding: 0.9rem 1.2rem;
    font-size: 0.95rem;
  }
}

@media (max-width: 480px) {
  .navbar-iki-brand img { height: 34px; }
}
`;

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const pathname = usePathname();

  /* Adjust state when the route changes — React-recommended pattern. */
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setOpenDropdown(null);
  }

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

  return (
    <>
      <header className={`navbar-iki ${scrolled ? "scrolled" : ""}`}>
        <nav className="navbar-iki-inner" aria-label="Main navigation">
          {/* Brand — logo sits bare on the white header */}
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

            <Link href="/contact" className="btn-contact-iki" onClick={close}>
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
          </div>
        </nav>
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