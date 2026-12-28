"use client";

import { useEffect, useRef } from "react";

export type StatItem = { value: string; label: string };

type ParsedStat = { prefix: string; target: number; suffix: string };

function parseStatValue(raw: string): ParsedStat {
  const str = (raw || "").trim();
  const match = str.match(/^([^\d]*)([\d,]+)([^\d]*)$/);
  if (!match) return { prefix: "", target: 0, suffix: str };

  const prefix = match[1] || "";
  const parsed = parseInt(match[2].replace(/,/g, ""), 10);
  const suffix = match[3] || "";
  return {
    prefix,
    target: Number.isNaN(parsed) ? 0 : parsed,
    suffix,
  };
}

export default function StatsStrip({
  stats,
  variant = "card",
}: {
  stats: StatItem[];
  variant?: "card" | "gradient";
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const valueRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const startedRef = useRef(false);

  useEffect(() => {
    valueRefs.current.forEach((el) => {
      if (el) el.textContent = "0";
    });
    startedRef.current = false;

    const root = rootRef.current;
    if (!root) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      valueRefs.current.forEach((el, i) => {
        if (el) el.textContent = stats[i]?.value ?? "";
      });
      return;
    }

    const parsed = stats.map((s) => parseStatValue(s.value));
    const duration = 1800;
    let raf = 0;

    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;

      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min((now - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);

        valueRefs.current.forEach((el, i) => {
          if (!el) return;
          const item = parsed[i];
          if (!item) return;

          if (p < 1) {
            const val = Math.round(eased * item.target);
            el.textContent = `${item.prefix}${val.toLocaleString()}${item.suffix}`;
          } else {
            el.textContent =
              stats[i]?.value ??
              `${item.prefix}${item.target.toLocaleString()}${item.suffix}`;
          }
        });

        if (p < 1) raf = requestAnimationFrame(tick);
      };

      raf = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            start();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.3 }
    );

    observer.observe(root);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [stats]);

  return (
    <div
      ref={rootRef}
      className={`stats-strip ${
        variant === "gradient" ? "is-gradient" : "is-card"
      }`}
    >
      <div className="stats-strip-grid">
        {stats.map((stat, i) => (
          <div key={`${stat.label}-${i}`} className="stats-strip-item">
            <span
              ref={(el) => {
                valueRefs.current[i] = el;
              }}
              className="stats-strip-value"
              aria-hidden="true"
            >
              {stat.value}
            </span>
            <span className="stats-strip-label">{stat.label}</span>
          </div>
        ))}
      </div>

      <style jsx>{`
        .stats-strip {
          width: 100%;
          border-radius: 20px;
          overflow: hidden;
        }

        .stats-strip.is-card {
          background: #ffffff;
          border: 1px solid rgba(0, 114, 206, 0.12);
          box-shadow: 0 24px 50px -20px rgba(0, 59, 122, 0.35);
        }

        .stats-strip.is-gradient {
          background: linear-gradient(135deg, #003b7a 0%, #0072ce 100%);
          color: #ffffff;
          box-shadow: 0 24px 50px -20px rgba(0, 59, 122, 0.4);
        }

        .stats-strip-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }

        .stats-strip-item {
          position: relative;
          padding: 1.65rem 1rem;
          text-align: center;
        }

        .stats-strip-item + .stats-strip-item::before {
          content: "";
          position: absolute;
          left: 0;
          top: 22%;
          bottom: 22%;
          width: 1px;
          background: linear-gradient(
            180deg,
            transparent,
            #dbeafe,
            transparent
          );
        }

        .stats-strip.is-gradient .stats-strip-item + .stats-strip-item::before {
          background: rgba(255, 255, 255, 0.22);
        }

        .stats-strip-value {
          display: block;
          font-size: clamp(1.7rem, 3.2vw, 2.4rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1;
          color: #003b7a;
          font-variant-numeric: tabular-nums;
        }

        .stats-strip.is-gradient .stats-strip-value {
          color: #ffffff;
        }

        .stats-strip-label {
          display: block;
          margin-top: 0.55rem;
          font-size: 0.76rem;
          font-weight: 600;
          line-height: 1.35;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #475569;
        }

        .stats-strip.is-gradient .stats-strip-label {
          color: rgba(255, 255, 255, 0.9);
        }

        @media (max-width: 768px) {
          .stats-strip-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .stats-strip-item:nth-child(3)::before {
            display: none;
          }
        }

        @media (max-width: 520px) {
          .stats-strip-grid {
            grid-template-columns: 1fr;
          }

          .stats-strip-item + .stats-strip-item::before {
            display: none;
          }

          .stats-strip-item + .stats-strip-item {
            border-top: 1px solid rgba(15, 23, 42, 0.06);
          }

          .stats-strip.is-gradient .stats-strip-item + .stats-strip-item {
            border-top-color: rgba(255, 255, 255, 0.16);
          }
        }
      `}</style>
    </div>
  );
}