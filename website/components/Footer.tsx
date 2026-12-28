import Link from "next/link";
import Image from "next/image";
import Year from "@/components/Year";

const DIRECTIONS_URL = "https://maps.app.goo.gl/zXRByU7UAFkc1rjb7";

const EXPLORE_LINKS: { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/team", label: "Our Team" },
  { href: "/services", label: "Services" },
  { href: "/research-projects", label: "Research & Projects" },
  { href: "/publications", label: "Publications" },
];

const MEDIA_LINKS: { href: string; label: string }[] = [
  { href: "/news-activities", label: "News & Activities" },
  { href: "/gallery", label: "Photo Gallery" },
  { href: "/newsletters", label: "Newsletters" },
  { href: "/partners", label: "Partners & Collaborators" },
  { href: "/charity", label: "Charity Activities" },
  { href: "/careers", label: "Careers" },
];

/* Static CSS — no backticks or ${} inside, safe for dangerouslySetInnerHTML */
const FOOTER_CSS = `
.footer-iki {
  --iki-red: #E31E24;
  --iki-red-dark: #B3121B;
  --iki-blue: #1B6CB5;
  --iki-green: #7AC143;
  --iki-navy: #0A2239;
  position: relative;
  overflow: hidden;
  color: #c7d2e0;
  font-size: 0.92rem;
  background:
    radial-gradient(900px 420px at 88% -10%, rgba(27, 108, 181, 0.22), transparent 60%),
    radial-gradient(720px 320px at 0% 110%, rgba(122, 193, 67, 0.1), transparent 60%),
    radial-gradient(520px 260px at 100% 100%, rgba(227, 30, 36, 0.12), transparent 65%),
    linear-gradient(160deg, #081c31 0%, #0a2239 55%, #0c2a46 100%);
  padding: clamp(2.75rem, 5vw, 4rem) 0 0;
}
.footer-iki::before {
  content: "";
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--iki-red), var(--iki-blue), var(--iki-green));
}
.footer-iki-inner {
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 1.25rem;
}
.footer-iki a { color: inherit; text-decoration: none; }

.footer-cta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 1.5rem;
  padding: 1.15rem 1.5rem;
  margin-bottom: clamp(2rem, 4vw, 3rem);
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(227, 30, 36, 0.95) 0%, rgba(179, 18, 27, 0.95) 100%);
  box-shadow: 0 20px 44px -20px rgba(227, 30, 36, 0.55);
  color: #ffffff;
}
.footer-cta-text h3 {
  margin: 0 0 0.2rem;
  font-size: 1.05rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: #ffffff;
}
.footer-cta-text p {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.88);
}
.footer-cta-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.65rem 1.3rem;
  border-radius: 999px;
  background: #ffffff;
  color: var(--iki-red-dark) !important;
  font-size: 0.85rem;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 10px 24px -10px rgba(0, 0, 0, 0.35);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.footer-cta-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px -10px rgba(0, 0, 0, 0.4);
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.7fr 0.9fr 1fr 1.35fr;
  gap: clamp(1.75rem, 3.5vw, 3.25rem);
  padding-bottom: clamp(2rem, 4vw, 3rem);
}
.footer-logo-chip {
  display: inline-flex;
  align-items: center;
  background: #ffffff;
  padding: 7px 12px;
  border-radius: 14px;
  box-shadow: 0 10px 26px -14px rgba(0, 0, 0, 0.5);
  margin-bottom: 1.1rem;
}
.footer-brand-desc {
  margin: 0 0 1.25rem;
  max-width: 40ch;
  font-size: 0.88rem;
  line-height: 1.75;
  color: #9fb3c8;
}
.footer-social-row { display: flex; gap: 0.55rem; }
.footer-social-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #e2e8f0 !important;
  font-size: 0.95rem;
  transition: background 0.15s ease, border-color 0.15s ease,
    transform 0.15s ease, color 0.15s ease;
}
.footer-social-link:hover {
  background: var(--iki-red);
  border-color: var(--iki-red);
  color: #ffffff !important;
  transform: translateY(-2px);
}

.footer-heading {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin: 0 0 1.1rem;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #ffffff;
}
.footer-heading::before {
  content: "";
  width: 18px;
  height: 3px;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--iki-red), #ff5a60);
  flex-shrink: 0;
}
.footer-links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.footer-links a {
  position: relative;
  display: inline-block;
  font-size: 0.88rem;
  color: #a9b8c9;
  transition: color 0.18s ease, padding-left 0.18s ease;
}
.footer-links a::before {
  content: "";
  position: absolute;
  left: 0; top: 50%;
  width: 0; height: 2px;
  border-radius: 2px;
  background: var(--iki-red);
  transform: translateY(-50%);
  transition: width 0.18s ease;
}
.footer-links a:hover { color: #ffffff; padding-left: 13px; }
.footer-links a:hover::before { width: 8px; }

.footer-contact-row {
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
  margin-bottom: 0.9rem;
  font-size: 0.88rem;
  line-height: 1.65;
  color: #a9b8c9;
}
.footer-contact-row i {
  color: var(--iki-red);
  font-size: 0.9rem;
  margin-top: 0.18rem;
  flex-shrink: 0;
}
.footer-contact-row a { color: #c7d2e0; transition: color 0.15s ease; }
.footer-contact-row a:hover { color: #ffffff; }

.footer-directions {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  font-size: 0.8rem;
  font-weight: 600;
  color: #ffffff !important;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.footer-directions:hover {
  background: rgba(227, 30, 36, 0.18);
  border-color: var(--iki-red);
}
.footer-directions i { color: var(--iki-green); }

.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1.25rem;
  padding: 1.1rem 0 1.4rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 0.8rem;
  color: #7f92a6;
}
.footer-credit a {
  color: #c7d2e0;
  font-weight: 600;
  transition: color 0.15s ease;
}
.footer-credit a:hover { color: var(--iki-red); }

@media (max-width: 992px) {
  .footer-grid { grid-template-columns: 1fr 1fr; }
  .footer-brand { grid-column: 1 / -1; }
}
@media (max-width: 640px) {
  .footer-grid { grid-template-columns: 1fr; }
  .footer-brand { grid-column: auto; }
  .footer-cta { flex-direction: column; align-items: stretch; }
  .footer-cta-btn { justify-content: center; width: 100%; }
  .footer-bottom { flex-direction: column; text-align: center; }
}
`;

export default function Footer() {
  return (
    <footer className="footer-iki">
      <div className="footer-iki-inner">
        {/* CTA band */}
        <div className="footer-cta">
          <div className="footer-cta-text">
            <h3>Ready to invest in knowledge?</h3>
            <p>
              Research, data, training or partnership — let&apos;s talk about
              your next project.
            </p>
          </div>
          <Link href="/contact" className="footer-cta-btn">
            Start a Conversation
            <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
          </Link>
        </div>

        {/* Main grid */}
        <div className="footer-grid">
          <div className="footer-brand">
            <Link
              href="/"
              className="footer-logo-chip"
              aria-label="Invest in Knowledge — Home"
            >
              <Image
                src="/logo.jpg"
                alt="Invest in Knowledge"
                width={375}
                height={120}
                loading="lazy"
                style={{ height: 40, width: "auto", display: "block" }}
              />
            </Link>

            <p className="footer-brand-desc">
              A locally registered non-profit research organisation dedicated
              to building the research capacity of young Malawians while
              advancing integrated data collection and management solutions.
            </p>

            <div className="footer-social-row">
              <a href="#" className="footer-social-link" aria-label="Facebook">
                <i className="bi bi-facebook" aria-hidden="true" />
              </a>
              <a href="#" className="footer-social-link" aria-label="LinkedIn">
                <i className="bi bi-linkedin" aria-hidden="true" />
              </a>
              <a href="#" className="footer-social-link" aria-label="Twitter / X">
                <i className="bi bi-twitter-x" aria-hidden="true" />
              </a>
            </div>
          </div>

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

          <div>
            <h4 className="footer-heading">Media &amp; More</h4>
            <ul className="footer-links">
              {MEDIA_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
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