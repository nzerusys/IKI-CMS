"use client";

import { useEffect, useRef, useState } from "react";
import PageHero from "@/components/PageHero";
import { apiFetch, mediaUrl } from "@/lib/api";

// ---------- backend gallery shape ----------
type BackendGallery = {
  id: number;
  cover_image: string | null;
  featured: boolean;
  created_at: string;
  images?: { id: number; image: string | null }[];
};

const OFFICE_COORDS = "-15.38115,35.3247";
const DIRECTIONS_URL = "https://maps.app.goo.gl/zXRByU7UAFkc1rjb7";

const SERVICE_OPTIONS = [
  "Research Design & Methodology",
  "Data Collection",
  "Data Management",
  "Data Analysis & Reporting",
  "Capacity Building & Training",
  "Monitoring & Evaluation (M&E)",
  "Partnership / Donation Inquiry",
  "Other",
];

const INITIAL_FORM = {
  name: "",
  email: "",
  organization: "",
  subject: "",
  message: "",
};

type FormField = keyof typeof INITIAL_FORM;

type FormErrors = {
  name?: string;
  email?: string;
  organization?: string;
  subject?: string;
  message?: string;
};

type SubmitStatus = "idle" | "submitting" | "success" | "error";

export default function ContactPage() {
  const [form, setForm] = useState<typeof INITIAL_FORM>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [serverError, setServerError] = useState("");
  const [heroImage, setHeroImage] = useState<string | null>(null);
  const formCardRef = useRef<HTMLDivElement>(null);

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

        const firstImage =
          detail.images?.[0]?.image || detail.cover_image;
        if (firstImage) setHeroImage(mediaUrl(firstImage));
      } catch {
        // Non-fatal — hero renders without a background image.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateField = (field: FormField, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (status === "error") {
      setStatus("idle");
      setServerError("");
    }
  };

  const validate = () => {
    const next: FormErrors = {};
    if (!form.name.trim()) next.name = "Please enter your full name.";
    if (!form.email.trim()) {
      next.email = "Please enter your email address.";
    } else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (!form.subject) next.subject = "Please select a subject.";
    if (!form.message.trim()) {
      next.message = "Please write a short message.";
    } else if (form.message.length > 5000) {
      next.message = "Message is too long (max 5000 characters).";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus("submitting");
    setServerError("");

    const organization = form.organization.trim();
    const messageBody = organization
      ? `Organization: ${organization}\n\n${form.message.trim()}`
      : form.message.trim();

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      subject: form.subject,
      message: messageBody,
    };

    try {
      const res = await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data: { errors?: FormErrors; detail?: string } = await res
        .json()
        .catch(() => ({}));

      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        setServerError(
          data.detail || "Something went wrong. Please try again."
        );
        setStatus("error");
        return;
      }

      setStatus("success");
      setForm(INITIAL_FORM);
      setErrors({});
    } catch {
      setServerError(
        "Network error. Please check your connection and try again."
      );
      setStatus("error");
    }
  };

  const handlePartnerClick = () => {
    setForm((prev) => ({
      ...prev,
      subject: "Partnership / Donation Inquiry",
    }));
    formCardRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <>
      <PageHero
        badge="Contact Us"
        title="Let's build knowledge together."
        subtitle="Whether you need research expertise, want to partner, or wish to support our mission, we're here to help."
        image={heroImage}
      />

      <section className="iki-contact-section">
        <div className="container">
          <div className="iki-contact-grid">
            {/* LEFT: Contact info */}
            <div className="iki-contact-info iki-contact-panel">
              <span className="iki-kicker-pill">Get in Touch</span>
              <h2 className="iki-section-title">
                Ready to invest in knowledge?
              </h2>
              <p className="iki-lead">
                Tell us about your study, partnership idea, or how you&apos;d
                like to support our work. We typically respond within one
                business day.
              </p>

              <div className="iki-contact-points">
                <div className="iki-contact-point">
                  <span className="iki-icon-wrap">
                    <i className="bi bi-geo-alt-fill"></i>
                  </span>
                  <div>
                    <strong>Visit our office</strong>
                    <p>
                      Mulima Building, Top Floor, Opposite FDH Bank, Zomba,
                      Malawi
                    </p>
                  </div>
                </div>

                <div className="iki-contact-point">
                  <span className="iki-icon-wrap">
                    <i className="bi bi-telephone-fill"></i>
                  </span>
                  <div>
                    <strong>Call us</strong>
                    <p>
                      <a href="tel:+265888370081">+265 (0) 888 370 081</a>
                      <br />
                      <a href="tel:+265888875361">+265 (0) 888 875 361</a>
                    </p>
                  </div>
                </div>

                <div className="iki-contact-point">
                  <span className="iki-icon-wrap">
                    <i className="bi bi-envelope-fill"></i>
                  </span>
                  <div>
                    <strong>Email us</strong>
                    <p>
                      <a href="mailto:admin@investinknowledge.mw">
                        admin@investinknowledge.mw
                      </a>
                    </p>
                  </div>
                </div>
              </div>

              <div className="iki-social-row">
                <a href="#" className="iki-social-link" aria-label="Facebook">
                  <i className="bi bi-facebook"></i>
                </a>
                <a href="#" className="iki-social-link" aria-label="LinkedIn">
                  <i className="bi bi-linkedin"></i>
                </a>
                <a href="#" className="iki-social-link" aria-label="Twitter / X">
                  <i className="bi bi-twitter-x"></i>
                </a>
              </div>
            </div>

            {/* RIGHT: Contact form */}
            <div className="iki-contact-form-col" ref={formCardRef}>
              <div className="iki-form-card">
                <div className="iki-form-head">
                  <h3>Send us a message</h3>
                  <p>Fill in the form and we&apos;ll get back to you shortly.</p>
                </div>

                {status === "success" && (
                  <div className="iki-alert iki-alert-success" role="status">
                    <i className="bi bi-check-circle-fill"></i>
                    <div>
                      <strong>Message sent!</strong>
                      <span>Thank you — we&apos;ll be in touch soon.</span>
                    </div>
                  </div>
                )}

                {status === "error" && serverError && (
                  <div className="iki-alert iki-alert-error" role="alert">
                    <i className="bi bi-exclamation-triangle-fill"></i>
                    <div>
                      <strong>Could not send message</strong>
                      <span>{serverError}</span>
                    </div>
                  </div>
                )}

                <form className="iki-form" onSubmit={handleSubmit} noValidate>
                  <div className="iki-form-row">
                    <div className="iki-field">
                      <label htmlFor="contact-name">Full Name *</label>
                      <input
                        id="contact-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        placeholder="Your name"
                        aria-invalid={!!errors.name}
                        aria-describedby={
                          errors.name ? "contact-name-error" : undefined
                        }
                      />
                      {errors.name && (
                        <span
                          className="iki-field-error"
                          id="contact-name-error"
                        >
                          {errors.name}
                        </span>
                      )}
                    </div>

                    <div className="iki-field">
                      <label htmlFor="contact-email">Email Address *</label>
                      <input
                        id="contact-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        placeholder="you@organisation.org"
                        aria-invalid={!!errors.email}
                        aria-describedby={
                          errors.email ? "contact-email-error" : undefined
                        }
                      />
                      {errors.email && (
                        <span
                          className="iki-field-error"
                          id="contact-email-error"
                        >
                          {errors.email}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="iki-form-row">
                    <div className="iki-field">
                      <label htmlFor="contact-organization">Organization</label>
                      <input
                        id="contact-organization"
                        type="text"
                        value={form.organization}
                        onChange={(e) =>
                          updateField("organization", e.target.value)
                        }
                        placeholder="Organization / Institution"
                      />
                    </div>

                    <div className="iki-field">
                      <label htmlFor="contact-subject">
                        Subject / Service *
                      </label>
                      <select
                        id="contact-subject"
                        value={form.subject}
                        onChange={(e) =>
                          updateField("subject", e.target.value)
                        }
                        aria-invalid={!!errors.subject}
                        aria-describedby={
                          errors.subject ? "contact-subject-error" : undefined
                        }
                      >
                        <option value="" disabled>
                          Select a subject...
                        </option>
                        {SERVICE_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      {errors.subject && (
                        <span
                          className="iki-field-error"
                          id="contact-subject-error"
                        >
                          {errors.subject}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="iki-field">
                    <label htmlFor="contact-message">Message *</label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={form.message}
                      onChange={(e) => updateField("message", e.target.value)}
                      placeholder="Tell us about your project, partnership idea, or how we can help..."
                      aria-invalid={!!errors.message}
                      aria-describedby={
                        errors.message ? "contact-message-error" : undefined
                      }
                    />
                    {errors.message && (
                      <span
                        className="iki-field-error"
                        id="contact-message-error"
                      >
                        {errors.message}
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="iki-btn-primary"
                    disabled={status === "submitting"}
                  >
                    {status === "submitting" ? (
                      <>
                        <span
                          className="iki-spinner"
                          aria-hidden="true"
                        ></span>
                        Sending...
                      </>
                    ) : (
                      <>
                        Send Message <i className="bi bi-send ms-2"></i>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* COMPACT DONOR / PARTNERSHIP STRIP */}
          <div className="iki-donor-strip">
            <div className="iki-donor-strip-text">
              <span className="iki-donor-strip-icon" aria-hidden="true">
                <i className="bi bi-heart-pulse-fill"></i>
              </span>
              <div className="iki-donor-strip-copy">
                <strong>Support Our Mission</strong>
                <span className="iki-donor-strip-sub">
                  Help us train young Malawian researchers and drive
                  evidence-based change.
                </span>
              </div>
            </div>
            <button
              type="button"
              className="iki-btn-outline"
              onClick={handlePartnerClick}
            >
              Discuss a Partnership <i className="bi bi-arrow-right ms-1"></i>
            </button>
          </div>

          {/* MAP */}
          <div className="iki-map-section">
            <div className="iki-map-header">
              <div>
                <span className="iki-kicker-pill">Visit Us</span>
                <h2 className="iki-section-title">Find Our Office</h2>
                <p className="iki-lead mb-0">
                  Mulima Building, Top Floor, Opposite FDH Bank, Zomba, Malawi.
                </p>
              </div>
              <a
                href={DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="iki-btn-primary iki-btn-map"
              >
                <i className="bi bi-signpost-split me-2"></i> Get Directions
              </a>
            </div>

            <div className="iki-map-card">
              <iframe
                title="Invest in Knowledge (IKI) Office — Zomba, Malawi"
                src={`https://www.google.com/maps?q=${OFFICE_COORDS}&z=16&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </div>
      </section>

      <style jsx>{`
        .iki-contact-section {
          --brand-navy: #003b7a;
          --brand-blue: #0072ce;
          --brand-red: #e31e24;
          --brand-green: #22c55e;
          --text: #1e293b;
          --muted: #475569;
          --card: #ffffff;
          --radius: 20px;
          --shadow: 0 20px 45px -14px rgba(0, 59, 122, 0.22);

          padding: clamp(3rem, 7vh, 5rem) 0;
          background:
            radial-gradient(
              1200px 420px at 85% -10%,
              rgba(0, 114, 206, 0.12),
              transparent 60%
            ),
            linear-gradient(180deg, #eaf2fb 0%, #f8fafc 55%, #ffffff 100%);
          color: var(--text);
        }

        .iki-contact-grid {
          display: grid;
          grid-template-columns: 1fr 1.1fr;
          gap: clamp(2rem, 4vw, 3.5rem);
          align-items: start;
        }

        /* Distinct panel behind left info so "Get in Touch" stands out clearly */
        .iki-contact-panel {
          background: #ffffff;
          border-radius: var(--radius);
          padding: clamp(1.75rem, 3vw, 2.5rem);
          border: 1px solid #cbd5e1;
          box-shadow: 0 16px 36px -18px rgba(0, 59, 122, 0.25);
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
          font-size: clamp(1.75rem, 3vw, 2.3rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--brand-navy);
          margin: 0 0 1rem;
          line-height: 1.15;
        }

        .iki-lead {
          font-size: 1rem;
          line-height: 1.75;
          color: var(--muted);
          margin-bottom: 2rem;
          max-width: 48ch;
        }

        .iki-contact-points {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          margin-bottom: 1.75rem;
        }

        .iki-contact-point {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
        }

        .iki-icon-wrap {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 46px;
          height: 46px;
          flex: 0 0 46px;
          border-radius: 12px;
          background: linear-gradient(
            135deg,
            rgba(0, 59, 122, 0.12),
            rgba(0, 114, 206, 0.16)
          );
          color: var(--brand-blue);
          font-size: 1.1rem;
          line-height: 1;
        }

        .iki-icon-wrap i {
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }

        .iki-icon-wrap i::before {
          line-height: 1;
          vertical-align: 0;
        }

        .iki-contact-point strong {
          display: block;
          font-size: 0.92rem;
          font-weight: 700;
          color: var(--brand-navy);
          margin-bottom: 0.15rem;
        }

        .iki-contact-point p {
          margin: 0;
          font-size: 0.9rem;
          line-height: 1.6;
          color: var(--muted);
        }

        .iki-contact-point a {
          color: var(--brand-blue);
          text-decoration: none;
          font-weight: 600;
        }

        .iki-contact-point a:hover {
          text-decoration: underline;
        }

        .iki-social-row {
          display: flex;
          gap: 0.6rem;
        }

        .iki-social-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          color: var(--brand-navy);
          font-size: 1rem;
          text-decoration: none;
          transition: transform 0.15s ease, box-shadow 0.15s ease,
            background 0.15s ease, color 0.15s ease;
        }

        .iki-social-link:hover {
          transform: translateY(-2px);
          background: var(--brand-navy);
          border-color: var(--brand-navy);
          color: #ffffff;
          box-shadow: 0 8px 20px rgba(0, 59, 122, 0.25);
        }

        /* Compact donor strip */
        .iki-donor-strip {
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
          box-shadow: 0 16px 34px -12px rgba(0, 59, 122, 0.45);
        }

        .iki-donor-strip-text {
          display: flex;
          align-items: center;
          gap: 1rem;
          min-width: 0;
        }

        .iki-donor-strip-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 48px;
          height: 48px;
          flex: 0 0 48px;
          border-radius: 12px;
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.24),
            rgba(255, 255, 255, 0.12)
          );
          color: #ffffff;
          font-size: 1.35rem;
          line-height: 1;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28),
            0 6px 16px rgba(0, 0, 0, 0.15);
        }

        .iki-donor-strip-icon i {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          line-height: 1;
        }

        .iki-donor-strip-icon i::before {
          display: block;
          line-height: 1;
          vertical-align: 0;
        }

        .iki-donor-strip-copy {
          min-width: 0;
        }

        .iki-donor-strip-copy strong {
          display: block;
          font-size: 1rem;
          font-weight: 700;
          line-height: 1.25;
          color: #ffffff;
        }

        .iki-donor-strip-sub {
          display: block;
          margin-top: 2px;
          font-size: 0.85rem;
          opacity: 0.92;
          line-height: 1.45;
          color: #ffffff;
        }

        .iki-btn-outline {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.68rem 1.3rem;
          border-radius: 999px;
          border: 1.5px solid #ffffff;
          background: #ffffff;
          color: #003b7a;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s ease, transform 0.15s ease,
            box-shadow 0.15s ease;
          font-family: inherit;
          white-space: nowrap;
        }

        .iki-btn-outline:hover {
          background: #eaf2fb;
          transform: translateY(-1px);
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.18);
        }

        /* Form card */
        .iki-form-card {
          background: var(--card);
          border-radius: var(--radius);
          padding: clamp(1.5rem, 3vw, 2.25rem);
          box-shadow: var(--shadow);
          border: 1px solid #cbd5e1;
        }

        .iki-form-head {
          margin-bottom: 1.5rem;
        }

        .iki-form-head h3 {
          font-size: 1.4rem;
          font-weight: 800;
          color: var(--brand-navy);
          margin: 0 0 0.35rem;
          letter-spacing: -0.02em;
        }

        .iki-form-head p {
          margin: 0;
          font-size: 0.9rem;
          color: var(--muted);
        }

        .iki-alert {
          display: flex;
          gap: 0.75rem;
          align-items: flex-start;
          padding: 0.9rem 1rem;
          border-radius: 12px;
          margin-bottom: 1.25rem;
          font-size: 0.88rem;
          line-height: 1.5;
        }

        .iki-alert i {
          font-size: 1.1rem;
          margin-top: 2px;
        }

        .iki-alert-success {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          color: #166534;
        }

        .iki-alert-success i {
          color: #22c55e;
        }

        .iki-alert-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
        }

        .iki-alert-error i {
          color: #ef4444;
        }

        .iki-alert strong {
          display: block;
          font-weight: 700;
          margin-bottom: 0.1rem;
        }

        .iki-form {
          display: flex;
          flex-direction: column;
          gap: 1.1rem;
        }

        .iki-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }

        .iki-field {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .iki-field label {
          font-size: 0.82rem;
          font-weight: 700;
          color: var(--brand-navy);
        }

        .iki-field input,
        .iki-field select,
        .iki-field textarea {
          width: 100%;
          padding: 0.78rem 0.95rem;
          border-radius: 10px;
          border: 1.5px solid #cbd5e1;
          background: #ffffff;
          font-size: 0.9rem;
          color: var(--text);
          font-family: inherit;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }

        .iki-field input:focus,
        .iki-field select:focus,
        .iki-field textarea:focus {
          outline: none;
          border-color: var(--brand-blue);
          box-shadow: 0 0 0 3px rgba(0, 114, 206, 0.15);
        }

        .iki-field input[aria-invalid="true"],
        .iki-field select[aria-invalid="true"],
        .iki-field textarea[aria-invalid="true"] {
          border-color: var(--brand-red);
        }

        .iki-field textarea {
          resize: vertical;
          min-height: 120px;
        }

        .iki-field-error {
          font-size: 0.78rem;
          color: var(--brand-red);
          font-weight: 500;
        }

        .iki-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.85rem 1.6rem;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
          font-size: 0.9rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
          box-shadow: 0 8px 20px rgba(0, 59, 122, 0.25);
          font-family: inherit;
          margin-top: 0.25rem;
          text-decoration: none;
        }

        .iki-btn-primary:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(0, 59, 122, 0.35);
          color: #ffffff;
        }

        .iki-btn-primary:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .iki-spinner {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.4);
          border-top-color: #ffffff;
          animation: iki-spin 0.7s linear infinite;
        }

        @keyframes iki-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .iki-map-section {
          margin-top: clamp(2.5rem, 5vw, 4rem);
          background: #ffffff;
          border-radius: var(--radius);
          padding: clamp(1.5rem, 3vw, 2.25rem);
          border: 1px solid #cbd5e1;
          box-shadow: 0 16px 36px -18px rgba(0, 59, 122, 0.22);
        }

        .iki-map-header {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: flex-end;
          gap: 1.25rem;
          margin-bottom: 1.5rem;
        }

        .iki-btn-map {
          margin-top: 0.5rem;
        }

        .iki-map-card {
          border-radius: 16px;
          overflow: hidden;
          box-shadow: var(--shadow);
          border: 1px solid #cbd5e1;
          height: 380px;
          background: #e2e8f0;
        }

        .iki-map-card iframe {
          width: 100%;
          height: 100%;
          border: 0;
          display: block;
        }

        @media (max-width: 992px) {
          .iki-contact-grid {
            grid-template-columns: 1fr;
          }

          .iki-contact-info {
            order: 2;
          }

          .iki-contact-form-col {
            order: 1;
          }
        }

        @media (max-width: 576px) {
          .iki-form-row {
            grid-template-columns: 1fr;
          }

          .iki-donor-strip {
            flex-direction: column;
            align-items: stretch;
          }

          .iki-donor-strip .iki-btn-outline {
            width: 100%;
          }

          .iki-map-header {
            flex-direction: column;
            align-items: flex-start;
          }

          .iki-map-card {
            height: 300px;
          }
        }
      `}</style>
    </>
  );
}