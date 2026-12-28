"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import beneficiaries from "./charityData";

const CATEGORIES = ["All", "Students", "Graduates", "Community"];

const CATEGORY_META = {
  Students: { icon: "bi-mortarboard-fill", label: "Students" },
  Graduates: { icon: "bi-award-fill", label: "Graduates" },
  Community: { icon: "bi-people-fill", label: "Community" },
};

function statusClass(status) {
  if (!status) return "";
  if (status === "Ongoing") return "ongoing";
  if (status === "Graduated" || status === "Completed") return "graduated";
  return "";
}

export default function CharityPage() {
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const modalRef = useRef(null);
  const headerRef = useRef(null);

  // Lock body scroll + Escape to close
  useEffect(() => {
    if (!selected) return;

    const onKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };

    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [selected]);

  // Reset modal scroll + track scroll for sticky bar
  useEffect(() => {
    setScrolled(false);

    if (!selected) return;
    const modal = modalRef.current;
    if (!modal) return;

    modal.scrollTop = 0;

    const onScroll = () => {
      const header = headerRef.current;
      if (!header) return;
      const headerBottom = header.offsetTop + header.offsetHeight;
      setScrolled(modal.scrollTop + 40 >= headerBottom);
    };

    modal.addEventListener("scroll", onScroll, { passive: true });
    return () => modal.removeEventListener("scroll", onScroll);
  }, [selected]);

  const filtered =
    filter === "All"
      ? beneficiaries
      : beneficiaries.filter((b) => b.category === filter);

  const countByCategory = (cat) =>
    cat === "All"
      ? beneficiaries.length
      : beneficiaries.filter((b) => b.category === cat).length;

  return (
    <>
      <PageHero
        badge="Charity Activities"
        title="Research with a heart. Changing lives."
        subtitle="Behind every study is a community. These are real students, graduates, and communities whose lives have been transformed by IKI's charity initiatives — school fees paid, careers launched, water restored."
      />

      {/* ============ STATS ============ */}
      <section className="section" style={{ paddingBottom: "2rem" }}>
        <div className="container">
          <div className="charity-stats">
            <div className="charity-stat-card reveal">
              <div className="charity-stat-num">20+</div>
              <div className="charity-stat-label">School Fees Paid</div>
            </div>
            <div className="charity-stat-card reveal" data-delay="80">
              <div className="charity-stat-num">8</div>
              <div className="charity-stat-label">Graduates Supported</div>
            </div>
            <div className="charity-stat-card reveal" data-delay="160">
              <div className="charity-stat-num">10+</div>
              <div className="charity-stat-label">Community Projects</div>
            </div>
            <div className="charity-stat-card reveal" data-delay="240">
              <div className="charity-stat-num">500+</div>
              <div className="charity-stat-label">Youth Empowered</div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ BENEFICIARIES ============ */}
      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="container">
          <div className="row align-items-end mb-4 g-3">
            <div className="col-lg-8 reveal">
              <span className="kicker">Beneficiaries</span>
              <h2 className="section-title">Lives changed by IKI.</h2>
              <p className="section-lead mt-3">
                Click any card to read the full story — the initiative, the
                support provided, and the lasting impact on the beneficiary and
                their community.
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="ben-filter-bar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`ben-filter-btn ${filter === cat ? "active" : ""}`}
                onClick={() => setFilter(cat)}
              >
                {cat}
                <span className="count">{countByCategory(cat)}</span>
              </button>
            ))}
          </div>

          {/* Grid */}
          <div className="row g-4">
            {filtered.map((b) => (
              <div key={b.id} className="col-md-6 col-lg-4">
                <button
                  type="button"
                  className="ben-card"
                  onClick={() => setSelected(b)}
                  aria-label={`View full story of ${b.name}`}
                >
                  <div className="ben-photo">
                    <img src={b.photo} alt={b.name} loading="lazy" />
                    <span className="ben-cat-badge">
                      <i
                        className={
                          (CATEGORY_META[b.category] || {}).icon ||
                          "bi-heart-fill"
                        }
                      ></i>
                      {b.category}
                    </span>
                    <span className={`ben-status ${statusClass(b.status)}`}>
                      {b.status}
                    </span>
                  </div>
                  <div className="ben-info">
                    <div className="ben-program">{b.program}</div>
                    <h5>{b.name}</h5>
                    <div className="ben-meta">
                      <span>
                        <i className="bi bi-geo-alt-fill"></i>
                        {b.location}
                      </span>
                      <span>
                        <i className="bi bi-calendar3"></i>
                        {b.year}
                      </span>
                    </div>
                    <p className="ben-summary">{b.summary}</p>
                    <span className="ben-view">
                      View Full Story <i className="bi bi-arrow-right"></i>
                    </span>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CTA ============ */}
      <section className="charity-section">
        <div className="container">
          <div className="charity-wrap reveal">
            <div className="row align-items-center g-5">
              <div className="col-lg-8">
                <span className="kicker text-white">
                  <i className="bi bi-heart-fill me-2"></i>Support Our Work
                </span>
                <h2 className="section-title text-white mb-3">
                  Every contribution changes a life.
                </h2>
                <p className="charity-lead mb-0">
                  Partner with us to sponsor more students, fund community
                  projects, and empower the next generation of Malawian
                  researchers. Whether you contribute school fees, mentorship,
                  or a borehole — the impact is generational.
                </p>
              </div>
              <div className="col-lg-4 text-lg-end">
                <Link
                  href="/contact"
                  className="btn btn-light btn-lg-pill text-danger fw-bold"
                >
                  Get Involved <i className="bi bi-arrow-right ms-2"></i>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ BENEFICIARY MODAL ============ */}
      {selected && (
        <div
          className="team-modal-backdrop"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ben-modal-title"
        >
          <div
            className="team-modal"
            ref={modalRef}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky bar + close */}
            <div className="team-modal-sticky-wrap">
              <div className={`team-modal-sticky ${scrolled ? "show" : ""}`}>
                <img
                  src={selected.photo}
                  alt={selected.name}
                  className="team-modal-sticky-photo"
                />
                <div className="team-modal-sticky-meta">
                  <div className="team-modal-sticky-name">{selected.name}</div>
                  <div className="team-modal-sticky-role">
                    {selected.type} • {selected.location}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="team-modal-close"
                onClick={() => setSelected(null)}
                aria-label="Close profile"
                autoFocus
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {/* Header */}
            <div className="team-modal-header" ref={headerRef}>
              <div className="team-modal-photo">
                <img src={selected.photo} alt={selected.name} />
              </div>

              <div className="team-modal-headline">
                <span className="ben-program-chip">
                  <i className="bi bi-heart-fill"></i>
                  {selected.program}
                </span>
                <h2 id="ben-modal-title">{selected.name}</h2>
                <p className="role">
                  {selected.type} • {selected.location} • {selected.year}
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="team-modal-body">
              <div className="team-modal-section">
                <h4>The Story</h4>
                <p>{selected.story}</p>
              </div>

              {selected.supportProvided &&
                selected.supportProvided.length > 0 && (
                  <div className="team-modal-section">
                    <h4>Support Provided</h4>
                    <ul className="team-list">
                      {selected.supportProvided.map((s) => (
                        <li key={s}>
                          <i className="bi bi-gift-fill"></i>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {selected.impact && selected.impact.length > 0 && (
                <div className="team-modal-section">
                  <h4>Impact</h4>
                  <ul className="team-list">
                    {selected.impact.map((s) => (
                      <li key={s}>
                        <i className="bi bi-stars"></i>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.outcome && (
                <div className="team-modal-section">
                  <h4>Outcome</h4>
                  <div className="ben-outcome-box">
                    <i className="bi bi-trophy-fill"></i>
                    <span>{selected.outcome}</span>
                  </div>
                </div>
              )}

              {selected.quote && (
                <blockquote className="ben-quote">
                  “{selected.quote}”
                  <footer>— {selected.name}</footer>
                </blockquote>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}