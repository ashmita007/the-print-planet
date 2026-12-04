"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

/**
 * Runs the storefront's markup motion hooks for everything inside it. It must sit inside the
 * page (not the layout): its effect then runs after its own children hydrate, so the DOM it
 * animates is the DOM React keeps.
 *  - [data-wipe]       section opens with a circle wipe as it scrolls in (once)
 *  - [data-reveal]     children of a wiped/marked section rise in, staggered (once)
 *  - [data-count]      number counts up from 0 when it enters the screen (once)
 *  - [data-scrub-line] progress line fills with the scroll through its section
 *  - .eyebrow          sticker label slaps on when it enters the screen (once)
 *  - .marquee-tape     tape strip skews with scroll speed, then settles
 *  - [data-spotlight]  section tracks the pointer in --mx/--my for a CSS glow
 * Nothing is hidden before script runs, and reduced motion leaves everything at rest.
 */
export default function MotionScope({ children }: { children: React.ReactNode }) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return;
    const cleanups: Array<() => void> = [];
    const all = <T extends HTMLElement>(selector: string) => Array.from(scope.querySelectorAll<T>(selector));

    const ctx = gsap.context(() => {
      all<HTMLElement>("[data-wipe]").forEach((section) => {
        gsap.fromTo(
          section,
          { clipPath: "circle(12% at 50% 100%)" },
          {
            clipPath: "circle(150% at 50% 100%)",
            duration: 1.1,
            ease: "power3.inOut",
            clearProps: "clipPath",
            scrollTrigger: { trigger: section, start: "top 85%", once: true },
          },
        );
      });

      // Group reveals by their section so each block staggers on its own.
      const groups = new Map<Element, HTMLElement[]>();
      all<HTMLElement>("[data-reveal]").forEach((el) => {
        const key = el.closest("section") ?? scope;
        groups.set(key, [...(groups.get(key) ?? []), el]);
      });
      groups.forEach((els, section) => {
        gsap.from(els, {
          yPercent: 60,
          skewY: 4,
          autoAlpha: 0,
          duration: 0.8,
          ease: "print",
          stagger: 0.08,
          clearProps: "transform,opacity,visibility",
          scrollTrigger: { trigger: section, start: "top 75%", once: true },
        });
      });

      all<HTMLElement>("[data-count]").forEach((el) => {
        const text = el.textContent ?? "";
        const match = text.match(/[\d,]+/);
        if (!match) return;
        const target = Number(match[0].replace(/,/g, ""));
        if (!Number.isFinite(target) || target <= 0) return;
        const [before, after] = text.split(match[0]);
        // Text stays as rendered until the number is on screen, so crawlers and no-scroll visits see the real value.
        ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () => {
            const state = { n: 0 };
            const tween = gsap.to(state, {
              n: target,
              duration: 1.4,
              ease: "power2.out",
              onUpdate: () => {
                el.textContent = `${before}${Math.round(state.n).toLocaleString("en-IN")}${after}`;
              },
              onComplete: () => {
                el.textContent = text;
              },
            });
            // Created after the context ran, so it is not reverted with it: stop it and restore the text here.
            cleanups.push(() => {
              tween.kill();
              el.textContent = text;
            });
          },
        });
      });

      all<HTMLElement>("[data-scrub-line]").forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0, transformOrigin: "0 50%" },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { trigger: line.closest("section") ?? line, start: "top 70%", end: "bottom 60%", scrub: 0.6 },
          },
        );
      });

      all<HTMLElement>(".eyebrow").forEach((label) => {
        gsap.from(label, {
          scale: 1.7,
          rotate: -14,
          autoAlpha: 0,
          duration: 0.55,
          ease: "back.out(2.2)",
          clearProps: "transform,opacity,visibility",
          scrollTrigger: { trigger: label, start: "top 88%", once: true },
        });
      });

      all<HTMLElement>(".marquee-tape").forEach((tape) => {
        const skewTo = gsap.quickTo(tape, "skewX", { duration: 0.5, ease: "power3.out" });
        ScrollTrigger.create({
          trigger: tape,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => skewTo(gsap.utils.clamp(-10, 10, self.getVelocity() / -250)),
          onLeave: () => skewTo(0),
          onLeaveBack: () => skewTo(0),
        });
      });
    });

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      all<HTMLElement>("[data-spotlight]").forEach((zone) => {
        let frame = 0;
        const move = (e: PointerEvent) => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            const r = zone.getBoundingClientRect();
            zone.style.setProperty("--mx", `${e.clientX - r.left}px`);
            zone.style.setProperty("--my", `${e.clientY - r.top}px`);
          });
        };
        zone.addEventListener("pointermove", move);
        cleanups.push(() => {
          cancelAnimationFrame(frame);
          zone.removeEventListener("pointermove", move);
        });
      });
    }

    // Images and fonts change section heights after first paint; re-measure once they settle.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    cleanups.push(() => window.removeEventListener("load", refresh));

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  // display: contents keeps the page layout exactly as if this wrapper were not there.
  return (
    <div ref={scopeRef} className="contents">
      {children}
    </div>
  );
}
