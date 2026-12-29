"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import Year from "@/components/Year";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
const DIRECTIONS_URL = "https://maps.app.goo.gl/zXRByU7UAFkc1rjb7";

/* ------------------------------------------------------------------ */
/* Social links — replace the "#" placeholders with real URLs later   */
/* Order matches the header navbar: X, Instagram, Facebook, LinkedIn  */
/* ------------------------------------------------------------------ */

const SOCIAL_LINKS: {
  href: string;
  label: string;
  icon: string;
  className: string;
}[] = [
  { href: "#", label: "X", icon: "bi-twitter-x", className: "social-x" },
  { href: "#", label: "Instagram", icon: "bi-instagram", className: "social-instagram" },
  { href: "#", label: "Facebook", icon: "bi-facebook", className: "social-facebook" },
  { href: "#", label: "LinkedIn", icon: "bi-linkedin", className: "social-linkedin" },
];

/* ------------------------------------------------------------------ */
/* Footer link groups — grouped like the header nav                    */
/* ------------------------------------------------------------------ */

const EXPLORE_LINKS: { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/team", label: "Our Team" },
  { href: "/careers", label: "Careers" },
  { href: "/services", label: "Services" },
];

const CONTENT_LINKS: { href: string; label: string }[] = [
  { href: "/research-projects", label: "Research & Projects" },
  { href: "/publications", label: "Publications" },
  { href: "/news-activities", label: "News & Activities" },
  { href: "/gallery", label: "Photo Gallery" },
  { href: "/newsletters", label: "Newsletters" },
];

const COMMUNITY_LINKS: { href: string; label: string }[] = [
  { href: "/partners", label: "Partners" },
  { href: "/csr", label: "CSR" },
  { href: "/queries", label: "Anonymous Queries" },
  { href: "/contact", label: "Contact Us" },
];

type SubscribeStatus = "idle" | "loading" | "success" | "error";

/* Static CSS — no backticks or ${} inside, safe for dangerouslySetInnerHTML */
const FOOTER_CSS = `
.footer-iki {
  --iki-navy: #07182E;
  --iki-navy-2: #0A2444;
  --iki-navy-3: #0D2E55;
  --iki-blue: #1E7AD1;
  --iki-sky: #6FC3F0;
  --iki-red: #E31E24;
  --iki-red-dark: #B3121B;
  --iki-green: #7AC143;

  position: relative;
  overflow: hidden;
  color: #c3d3e5;
  font-size: 0.92rem;
  background:
    radial-gradient(760px 380px at 92% -10%, rgba(30, 122, 209, 0.22), transparent 62%),
    radial-gradient(620px 300px at 0% 112%, rgba(122, 193, 67, 0.12), transparent 62%),
    radial-gradient(460px 240px at 100% 105%, rgba(227, 30, 36, 0.14), transparent 64%),
    linear-gradient(155deg, #06172B 0%, #0A2444 52%, #0C2B51 100%);
  padding: clamp(2.5rem, 4.5vw, 3.5rem) 0 0;
  color-scheme: dark;
}
.footer-iki *,
.footer-iki *::before,
.footer-iki *::after { box-sizing: border-box; }
.footer-iki::before {
  content: "";
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--iki-red), var(--iki-blue) 50%, var(--iki-green));
}
.footer-iki a { color: inherit; text-decoration: none; }

/* ---- Container matches .iki-container on every page ---- */
.footer-iki-inner {
  width: 100%;
  margin: 0 auto;
  padding: 0 0.75rem;
}
@media (min-width: 576px)  { .footer-iki-inner { max-width: 540px; } }
@media (min-width: 768px)  { .footer-iki-inner { max-width: 720px; } }
@media (min-width: 992px)  { .footer-iki-inner { max-width: 960px; } }
@media (min-width: 1200px) { .footer-iki-inner { max-width: 1140px; } }
@media (min-width: 1400px) { .footer-iki-inner { max-width: 1320px; } }

/* ---------- Main grid — 5 columns on desktop ---------- */
.footer-main {
  display: grid;
  grid-template-columns: 1.6fr 0.8fr 0.95fr 0.95fr 1.25fr;
  gap: clamp(1.25rem, 2.5vw, 2.25rem);
  align-items: start;
  padding-bottom: clamp(1.1rem, 1.8vw, 1.5rem);
}

/* ---------- Newsletter card ---------- */
.footer-newsletter {
  position: relative;
  overflow: hidden;
  padding: 1.1rem 1.15rem 1.15rem;
  border-radius: 14px;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.055), rgba(255, 255, 255, 0.015));
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow: 0 14px 32px -22px rgba(0, 0, 0, 0.75);
  color: #dbe7f5;
}
.footer-newsletter::before {
  content: "";
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--iki-red), var(--iki-blue), var(--iki-green));
  opacity: 0.9;
}
.footer-newsletter-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: 0.35rem;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--iki-sky);
}
.footer-newsletter-eyebrow::before {
  content: "";
  width: 14px;
  height: 2px;
  border-radius: 2px;
  background: var(--iki-green);
}
.footer-newsletter h3 {
  margin: 0 0 0.3rem;
  font-size: 1rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.25;
  color: #ffffff;
}
.footer-newsletter p {
  margin: 0 0 0.85rem;
  font-size: 0.78rem;
  line-height: 1.55;
  color: #9fb6cf;
}

.footer-newsletter-form { width: 100%; }

.footer-newsletter-pill {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 999px;
  background: #06172B;
  border: 1px solid rgba(111, 195, 240, 0.28);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.footer-newsletter-pill:focus-within {
  background: #06172B;
  border-color: var(--iki-sky);
  box-shadow: 0 0 0 3px rgba(111, 195, 240, 0.15);
}
.footer-newsletter-pill > i {
  color: var(--iki-sky);
  font-size: 0.9rem;
  margin-left: 0.7rem;
  flex-shrink: 0;
}

.footer-newsletter-pill input {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  height: 2.45rem;
  padding: 0 0.35rem;
  border: none;
  outline: none;
  background: transparent !important;
  background-color: transparent !important;
  font-size: 0.85rem;
  color: #eaf2fb !important;
  -webkit-text-fill-color: #eaf2fb !important;
  caret-color: #6FC3F0;
  color-scheme: dark;
  appearance: none;
  -webkit-appearance: none;
}
.footer-newsletter-pill input:focus,
.footer-newsletter-pill input:active,
.footer-newsletter-pill input:valid {
  background: transparent !important;
  background-color: transparent !important;
  color: #eaf2fb !important;
  -webkit-text-fill-color: #eaf2fb !important;
  box-shadow: none !important;
}
.footer-newsletter-pill input::placeholder {
  color: #7089a3;
  opacity: 1;
}
.footer-newsletter-pill input:disabled { opacity: 0.65; }

.footer-newsletter-pill input:-webkit-autofill,
.footer-newsletter-pill input:-webkit-autofill:hover,
.footer-newsletter-pill input:-webkit-autofill:focus,
.footer-newsletter-pill input:-webkit-autofill:active {
  -webkit-text-fill-color: #eaf2fb !important;
  -webkit-box-shadow: 0 0 0 1000px #06172B inset !important;
  box-shadow: 0 0 0 1000px #06172B inset !important;
  caret-color: #6FC3F0;
  transition: background-color 9999s ease-out 0s;
}
.footer-newsletter-pill input:-moz-autofill {
  filter: none;
  color: #eaf2fb !important;
  background-color: transparent !important;
}

.footer-newsletter-pill button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 2.45rem;
  height: 2.45rem;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--iki-blue), #0E5AA7);
  color: #ffffff;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}
.footer-newsletter-pill button:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 10px 20px -10px rgba(30, 122, 209, 0.85);
}
.footer-newsletter-pill button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.footer-plane {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  transition: transform 0.2s ease;
}
.footer-plane i { font-size: 1rem; display: block; }

.footer-newsletter-pill button.is-sending .footer-plane {
  animation: footerPlaneFly 0.95s ease-in-out infinite;
}
@keyframes footerPlaneFly {
  0%   { transform: translate(0, 0) rotate(0deg); }
  20%  { transform: translate(2px, -3px) rotate(10deg); }
  45%  { transform: translate(6px, -5px) rotate(-6deg); }
  70%  { transform: translate(3px, -2px) rotate(8deg); }
  100% { transform: translate(0, 0) rotate(0deg); }
}

.footer-newsletter-msg {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0.55rem 0 0;
  padding: 0.35rem 0.7rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.35;
}
.footer-newsletter-msg.success {
  background: rgba(122, 193, 67, 0.16);
  color: #b9e691;
  border: 1px solid rgba(122, 193, 67, 0.35);
}
.footer-newsletter-msg.error {
  background: rgba(227, 30, 36, 0.16);
  color: #ffb4b7;
  border: 1px solid rgba(227, 30, 36, 0.38);
}

/* Social icons — brand-coloured circles */
.footer-social-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.9rem;
}
.footer-social-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: #ffffff !important;
  font-size: 0.8rem;
  box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.5);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
}
.footer-social-link.social-x { background: #000000; }
.footer-social-link.social-instagram {
  background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);
}
.footer-social-link.social-facebook { background: #1877F2; }
.footer-social-link.social-linkedin { background: #0A66C2; }
.footer-social-link:hover {
  transform: translateY(-2px) scale(1.08);
  filter: brightness(1.15);
  color: #ffffff !important;
  box-shadow: 0 6px 16px -4px rgba(0, 0, 0, 0.55);
}

/* ---------- Link columns ---------- */
.footer-heading {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0 0.95rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #ffffff;
}
.footer-heading::before {
  content: "";
  width: 16px;
  height: 3px;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--iki-red), var(--iki-blue));
  flex-shrink: 0;
}
.footer-links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.footer-links a {
  position: relative;
  display: inline-block;
  font-size: 0.86rem;
  color: #a7b9cd;
  transition: color 0.18s ease, padding-left 0.18s ease;
}
.footer-links a::before {
  content: "";
  position: absolute;
  left: 0; top: 50%;
  width: 0; height: 2px;
  border-radius: 2px;
  background: var(--iki-green);
  transform: translateY(-50%);
  transition: width 0.18s ease;
}
.footer-links a:hover { color: #ffffff; padding-left: 12px; }
.footer-links a:hover::before { width: 7px; }

/* ---------- Office column ---------- */
.footer-contact-row {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  margin-bottom: 0.8rem;
  font-size: 0.86rem;
  line-height: 1.6;
  color: #a7b9cd;
}
.footer-contact-row i {
  color: var(--iki-sky);
  font-size: 0.86rem;
  margin-top: 0.2rem;
  flex-shrink: 0;
}
.footer-contact-row a { color: #cfdcea; transition: color 0.15s ease; }
.footer-contact-row a:hover { color: #ffffff; }

.footer-directions {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.15rem;
  padding: 0.45rem 0.9rem;
  border-radius: 999px;
  border: 1px solid rgba(111, 195, 240, 0.35);
  background: rgba(30, 122, 209, 0.12);
  font-size: 0.76rem;
  font-weight: 600;
  color: #ffffff !important;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.footer-directions:hover {
  background: rgba(30, 122, 209, 0.28);
  border-color: var(--iki-sky);
}
.footer-directions i { color: var(--iki-green); }

/* ---------- Bottom bar ---------- */
.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.55rem 1.25rem;
  padding: 0.95rem 0 1.25rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 0.78rem;
  color: #7b91a8;
}
.footer-credit a {
  color: #c3d3e5;
  font-weight: 600;
  transition: color 0.15s ease;
}
.footer-credit a:hover { color: var(--iki-sky); }

/* ---------- Responsive ---------- */
@media (max-width: 1199px) {
  .footer-main {
    grid-template-columns: 1fr 1fr 1fr;
    gap: 1.5rem;
  }
  .footer-newsletter { grid-column: 1 / -1; }
  .footer-office { grid-column: 1 / -1; }
}

@media (max-width: 767px) {
  .footer-main {
    grid-template-columns: 1fr 1fr;
    gap: 1.25rem;
  }
}

@media (max-width: 575px) {
  .footer-main {
    grid-template-columns: 1fr;
    gap: 1.25rem;
  }
  .footer-newsletter,
  .footer-office { grid-column: auto; }
  .footer-newsletter-pill input { font-size: 0.84rem; }
  .footer-bottom { flex-direction: column; text-align: center; }
}

@media (prefers-reduced-motion: reduce) {
  .footer-newsletter-pill button.is-sending .footer-plane {
    animation: none;
  }
}
`;

export default function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<SubscribeStatus>("idle");
  const [message, setMessage] = useState("");

  const isSending = status === "loading";

  async function handleSubscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim().toLowerCase();

    if (!trimmed) {
      setStatus("error");
      setMessage("Please enter your email address.");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/public/newsletter-subscribe/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ email: trimmed }),
        }
      );

      const data: unknown = await response.json().catch(() => ({}));
      const detail =
        data &&
        typeof data === "object" &&
        "detail" in data &&
        typeof (data as { detail?: unknown }).detail === "string"
          ? (data as { detail: string }).detail
          : "";

      if (!response.ok) {
        throw new Error(detail || "Could not subscribe. Please try again.");
      }

      setStatus("success");
      setMessage(detail || "Thank you for subscribing!");
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not subscribe. Please try again."
      );
    }
  }

  return (
    <footer className="footer-iki">
      <div className="footer-iki-inner">
        {/* Main grid: newsletter + 3 link columns + office */}
        <div className="footer-main">
          {/* Newsletter card */}
          <div className="footer-newsletter">
            <span className="footer-newsletter-eyebrow">Newsletter</span>
            <h3>Stay in the loop</h3>
            <p>Research updates and field stories from Malawi.</p>

            <form
              className="footer-newsletter-form"
              onSubmit={handleSubscribe}
              noValidate
            >
              <div className="footer-newsletter-pill">
                <i className="bi bi-envelope" aria-hidden="true" />
                <input
                  type="email"
                  name="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="your.name@example.com"
                  aria-label="Email address"
                  autoComplete="email"
                  disabled={isSending}
                  required
                />
                <button
                  type="submit"
                  className={isSending ? "is-sending" : ""}
                  disabled={isSending}
                  aria-label={isSending ? "Sending subscription…" : "Subscribe"}
                  title={isSending ? "Sending…" : "Subscribe"}
                >
                  <span className="footer-plane" aria-hidden="true">
                    <i className="bi bi-send-fill" />
                  </span>
                </button>
              </div>

              {message && (
                <p
                  className={`footer-newsletter-msg ${
                    status === "error" ? "error" : "success"
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  <i
                    className={`bi ${
                      status === "error"
                        ? "bi-exclamation-circle"
                        : "bi-check-circle"
                    }`}
                    aria-hidden="true"
                  />
                  {message}
                </p>
              )}
            </form>

            <div className="footer-social-row">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  className={`footer-social-link ${s.className}`}
                  aria-label={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className={`bi ${s.icon}`} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="footer-heading">Explore</h4>
            <ul className="footer-links">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Content */}
          <div>
            <h4 className="footer-heading">Content</h4>
            <ul className="footer-links">
              {CONTENT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Community */}
          <div>
            <h4 className="footer-heading">Community</h4>
            <ul className="footer-links">
              {COMMUNITY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Office */}
          <div className="footer-office">
            <h4 className="footer-heading">Our Office</h4>

            <div className="footer-contact-row">
              <i className="bi bi-geo-alt-fill" aria-hidden="true" />
              <span>
                Mulima Building, Top Floor
                <br />
                Opposite FDH Bank
                <br />
                Post Office Box 506
                <br />
                Zomba, Malawi
              </span>
            </div>

            <div className="footer-contact-row">
              <i className="bi bi-telephone-fill" aria-hidden="true" />
              <span>
                <a href="tel:+265888370081">+265 (0) 888 370 081</a>
                <br />
                <a href="tel:+265888875361">+265 (0) 888 875 361</a>
              </span>
            </div>

            <div className="footer-contact-row">
              <i className="bi bi-envelope-fill" aria-hidden="true" />
              <span>
                <a href="mailto:admin@investinknowledge.mw">
                  admin@investinknowledge.mw
                </a>
              </span>
            </div>

            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-directions"
            >
              <i className="bi bi-signpost-split" aria-hidden="true" />
              Get Directions
            </a>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="footer-bottom">
          <span>
            © <Year /> Invest in Knowledge (IKI). All Rights Reserved.
          </span>
          <span className="footer-credit">
            Designed by{" "}
            <a
              href="https://nzerutechsolutions.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Nzeru Tech Solutions
            </a>
          </span>
          <span>Malawi • Sub-Saharan Africa</span>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: FOOTER_CSS }} />
    </footer>
  );
}