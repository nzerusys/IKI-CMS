
type PageHeroProps = {
  badge: string;
  title: string;
  subtitle?: string;
  image?: string | null;
  /**
   * compact — Half-height hero for inner pages.
   * default — Tall hero for homepage and landing pages.
   */
  size?: "default" | "compact";
};

export default function PageHero({
  badge,
  title,
  subtitle,
  image,
  size = "compact",
}: PageHeroProps) {
  const isCompact = size === "compact";

  return (
    <>
      <section
        className={`page-hero-premium ${
          isCompact
            ? "page-hero-premium-compact"
            : "page-hero-premium-default"
        } ${image ? "has-image" : "no-image"}`}
      >
        {/* Background image with independent blur */}
        {image && (
          <div
            className="hero-background-image"
            style={{
              backgroundImage: `url("${image}")`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Image contrast and colour overlays */}
        <div className="hero-background-overlay" />

        {/* Decorative grid */}
        <div className="hero-grid" />

        {/* Subtle ambient glow */}
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />

        {/* Main content */}
        <div className="hero-container container">
          <div className="hero-content">

            {/* Badge */}
            <div className="hero-badge">
              <span className="hero-badge-indicator" />
              <span>{badge}</span>
            </div>

            {/* Main heading */}
            <h1 className="hero-title">
              {title}
            </h1>

            {/* Description */}
            {subtitle && (
              <p className="hero-subtitle">
                {subtitle}
              </p>
            )}

            {/* Brand accent */}
            <div className="hero-accent">
              <span />
              <span />
            </div>
          </div>
        </div>

        {/* Bottom decorative border */}
        <div className="hero-bottom-border" />
      </section>

      <style jsx>{`
        /* =========================================
           MAIN HERO SECTION
        ========================================= */

        .page-hero-premium {
          position: relative;
          isolation: isolate;
          display: flex;
          align-items: center;
          width: 100%;
          overflow: hidden;
          background-color: #071b32;
          color: #ffffff;
        }

        .page-hero-premium-compact {
          min-height: 50vh;
          padding: clamp(3rem, 7vh, 5rem) 0;
        }

        .page-hero-premium-default {
          min-height: 78vh;
          padding: clamp(5rem, 10vh, 8rem) 0;
        }

        /* =========================================
           BACKGROUND IMAGE
           Blur is applied ONLY to the image layer.
           Text and other content remain sharp.
        ========================================= */

        .hero-background-image {
          position: absolute;
          z-index: -3;
          inset: -12px;

          background-size: cover;
          background-position: center center;
          background-repeat: no-repeat;

          filter: blur(1.5px);
          transform: scale(1.025);

          opacity: 1;
          pointer-events: none;
        }

        /* =========================================
           IMAGE OVERLAY
           Allows the photograph to remain visible
           while maintaining excellent text contrast.
        ========================================= */

        .hero-background-overlay {
          position: absolute;
          z-index: -2;
          inset: 0;

          background:
            linear-gradient(
              90deg,
              rgba(4, 20, 39, 0.82) 0%,
              rgba(4, 20, 39, 0.65) 42%,
              rgba(4, 20, 39, 0.34) 100%
            ),
            linear-gradient(
              0deg,
              rgba(4, 20, 39, 0.52) 0%,
              rgba(4, 20, 39, 0.08) 60%,
              rgba(4, 20, 39, 0.20) 100%
            );
        }

        .no-image .hero-background-overlay {
          background:
            radial-gradient(
              ellipse at 85% 40%,
              rgba(14, 165, 233, 0.17),
              transparent 45%
            ),
            linear-gradient(
              135deg,
              #06182d,
              #0b2945
            );
        }

        /* =========================================
           DECORATIVE GRID
        ========================================= */

        .hero-grid {
          position: absolute;
          z-index: -1;
          inset: 0;
          opacity: 0.10;
          pointer-events: none;

          background-image:
            linear-gradient(
              rgba(255, 255, 255, 0.15) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.15) 1px,
              transparent 1px
            );

          background-size: 65px 65px;

          mask-image: linear-gradient(
            90deg,
            black,
            transparent 90%
          );
        }

        /* =========================================
           AMBIENT LIGHT EFFECTS
        ========================================= */

        .hero-glow {
          position: absolute;
          z-index: -1;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(85px);
        }

        .hero-glow-one {
          width: 350px;
          height: 350px;
          right: -120px;
          top: 10%;
          background: rgba(14, 165, 233, 0.13);
        }

        .hero-glow-two {
          width: 250px;
          height: 250px;
          right: 25%;
          bottom: -180px;
          background: rgba(34, 197, 94, 0.10);
        }

        /* =========================================
           CONTENT CONTAINER
        ========================================= */

        .hero-container {
          position: relative;
          z-index: 2;
          width: 100%;
        }

        .hero-content {
          max-width: 850px;
          animation: heroReveal 0.8s ease both;
        }

        /* =========================================
           BADGE
        ========================================= */

        .hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 11px;

          padding: 9px 16px;
          margin-bottom: 25px;

          border: 1px solid rgba(255, 255, 255, 0.22);
          border-radius: 50px;

          background: rgba(255, 255, 255, 0.10);

          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);

          color: #f1f5f9;

          font-size: 0.73rem;
          font-weight: 700;
          letter-spacing: 0.13em;
          text-transform: uppercase;
        }

        .hero-badge-indicator {
          width: 8px;
          height: 8px;
          flex-shrink: 0;
          border-radius: 50%;

          background: #38bdf8;

          box-shadow:
            0 0 0 4px rgba(56, 189, 248, 0.13),
            0 0 12px rgba(56, 189, 248, 0.7);
        }

        /* =========================================
           HEADING
        ========================================= */

        .hero-title {
          max-width: 900px;
          margin: 0;

          color: #ffffff;

          font-size: clamp(2.5rem, 5.5vw, 4.6rem);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.045em;

          text-wrap: balance;

          text-shadow: 0 2px 18px rgba(0, 0, 0, 0.12);
        }

        /* =========================================
           SUBTITLE
        ========================================= */

        .hero-subtitle {
          max-width: 650px;
          margin: 23px 0 0;

          color: rgba(255, 255, 255, 0.88);

          font-size: clamp(0.95rem, 1.5vw, 1.12rem);
          font-weight: 400;
          line-height: 1.85;
          letter-spacing: 0.005em;

          text-shadow: 0 1px 10px rgba(0, 0, 0, 0.2);
        }

        /* =========================================
           BLUE-GREEN BRAND ACCENT
        ========================================= */

        .hero-accent {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 30px;
        }

        .hero-accent span:first-child {
          width: 48px;
          height: 4px;
          border-radius: 10px;
          background: #38bdf8;
        }

        .hero-accent span:last-child {
          width: 17px;
          height: 4px;
          border-radius: 10px;
          background: #22c55e;
        }

        /* =========================================
           BOTTOM BORDER
        ========================================= */

        .hero-bottom-border {
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 1px;

          background: linear-gradient(
            90deg,
            transparent,
            rgba(56, 189, 248, 0.55),
            rgba(34, 197, 94, 0.45),
            transparent
          );
        }

        /* =========================================
           COMPACT VARIANT
        ========================================= */

        .page-hero-premium-compact .hero-title {
          font-size: clamp(2rem, 4vw, 3.5rem);
        }

        .page-hero-premium-compact .hero-subtitle {
          max-width: 620px;
          margin-top: 18px;
          font-size: 0.98rem;
        }

        .page-hero-premium-compact .hero-badge {
          margin-bottom: 20px;
        }

        .page-hero-premium-compact .hero-accent {
          margin-top: 25px;
        }

        /* =========================================
           ANIMATION
        ========================================= */

        @keyframes heroReveal {
          from {
            opacity: 0;
            transform: translateY(20px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* =========================================
           TABLET
        ========================================= */

        @media (max-width: 768px) {
          .page-hero-premium-compact {
            min-height: 42vh;
            padding: 4rem 0;
          }

          .page-hero-premium-default {
            min-height: 65vh;
            padding: 5rem 0;
          }

          .hero-title {
            font-size: clamp(2rem, 8vw, 3.2rem);
          }

          .page-hero-premium-compact .hero-title {
            font-size: clamp(1.85rem, 7vw, 2.8rem);
          }

          .hero-subtitle {
            margin-top: 18px;
            font-size: 0.95rem;
            line-height: 1.7;
          }

          .hero-badge {
            margin-bottom: 19px;
            font-size: 0.68rem;
          }

          .hero-background-image {
            background-position: center center;
            filter: blur(1.5px);
          }
        }

        /* =========================================
           MOBILE
        ========================================= */

        @media (max-width: 480px) {
          .page-hero-premium-compact {
            min-height: 38vh;
            padding: 3.5rem 0;
          }

          .page-hero-premium-default {
            min-height: 55vh;
            padding: 4rem 0;
          }

          .hero-title {
            font-size: 2rem;
            line-height: 1.15;
          }

          .page-hero-premium-compact .hero-title {
            font-size: 1.8rem;
          }

          .hero-subtitle {
            font-size: 0.88rem;
            line-height: 1.7;
          }

          .hero-badge {
            padding: 8px 13px;
            font-size: 0.65rem;
          }

          .hero-accent {
            margin-top: 23px;
          }

          .hero-background-image {
            background-position: center center;
          }

          .hero-glow-one {
            width: 220px;
            height: 220px;
          }
        }

        /* =========================================
           ACCESSIBILITY
        ========================================= */

        @media (prefers-reduced-motion: reduce) {
          .hero-content {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}
