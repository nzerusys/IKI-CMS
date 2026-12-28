"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function ClientEffects() {
  const pathname = usePathname();

  // Back-to-top visibility + click
  useEffect(() => {
    const backTop = document.getElementById("backTop");
    const onScroll = () =>
      backTop?.classList.toggle("show", window.scrollY > 500);

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const click = () =>
      window.scrollTo({ top: 0, behavior: "smooth" });
    backTop?.addEventListener("click", click);

    return () => {
      window.removeEventListener("scroll", onScroll);
      backTop?.removeEventListener("click", click);
    };
  }, [pathname]);

  // Reveal-on-scroll + legacy counters + quote form
  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let revealObserver: IntersectionObserver | undefined;
    let statsObserver: IntersectionObserver | undefined;
    let form: HTMLFormElement | null = null;
    let formHandler: ((e: Event) => void) | undefined;
    let hideSuccessTimer: number | undefined;

    const timer = window.setTimeout(() => {
      // ---------- Reveal ----------
      const reveals = document.querySelectorAll<HTMLElement>(".reveal");

      if (reveals.length) {
        if (reduceMotion) {
          reveals.forEach((el) => el.classList.add("in"));
        } else {
          revealObserver = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target as HTMLElement;
                const rawDelay = Number(el.dataset.delay || 0);
                const delay = Number.isNaN(rawDelay) ? 0 : rawDelay;

                window.setTimeout(() => {
                  el.classList.add("in");
                }, delay);

                revealObserver?.unobserve(el);
              });
            },
            { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
          );

          reveals.forEach((el) => revealObserver?.observe(el));
        }
      }

      // ---------- Legacy .counter support ----------
      const counters = document.querySelectorAll<HTMLElement>(".counter");
      const statsSection = document.querySelector<HTMLElement>(".stats-strip");

      if (counters.length) {
        if (reduceMotion) {
          counters.forEach((el) => {
            const target = Number(el.dataset.target);
            const suffix = el.dataset.suffix || "";
            if (!Number.isNaN(target)) {
              el.textContent = target.toLocaleString() + suffix;
            }
          });
        } else if (statsSection) {
          let started = false;

          const animate = (el: HTMLElement) => {
            const target = Number(el.dataset.target);
            const suffix = el.dataset.suffix || "";
            if (Number.isNaN(target)) return;

            const duration = 1800;
            const start = performance.now();

            const step = (now: number) => {
              const progress = Math.min((now - start) / duration, 1);
              const eased = 1 - Math.pow(1 - progress, 3);
              const value = Math.floor(eased * target);

              el.textContent =
                value.toLocaleString() + (progress === 1 ? suffix : "");

              if (progress < 1) requestAnimationFrame(step);
            };

            requestAnimationFrame(step);
          };

          statsObserver = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting && !started) {
                  started = true;
                  counters.forEach(animate);
                  statsObserver?.disconnect();
                }
              });
            },
            { threshold: 0.35 }
          );

          statsObserver.observe(statsSection);
        }
      }

      // ---------- Quote form ----------
      form = document.getElementById("quoteForm") as HTMLFormElement | null;
      const success = document.getElementById("formSuccess");

      if (form) {
        formHandler = (e: Event) => {
          e.preventDefault();
          e.stopPropagation();

          if (!form!.checkValidity()) {
            form!.classList.add("was-validated");
            return;
          }

          success?.classList.remove("d-none");
          form!.reset();
          form!.classList.remove("was-validated");

          if (hideSuccessTimer) window.clearTimeout(hideSuccessTimer);
          hideSuccessTimer = window.setTimeout(() => {
            success?.classList.add("d-none");
          }, 6000);
        };

        form.addEventListener("submit", formHandler);
      }
    }, 60);

    return () => {
      window.clearTimeout(timer);
      if (hideSuccessTimer) window.clearTimeout(hideSuccessTimer);
      revealObserver?.disconnect();
      statsObserver?.disconnect();
      if (form && formHandler) {
        form.removeEventListener("submit", formHandler);
      }
    };
  }, [pathname]);

  return null;
}