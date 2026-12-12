"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function HomeReveals({ children }: { children: ReactNode }) {
  const main = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = main.current;
    if (!root || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const seen = new WeakSet<Element>();
    const threshold = 0.15;
    const intersection = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < threshold) continue;
        if (entry.target.getAttribute("data-reveal") === "pending") {
          entry.target.setAttribute("data-reveal", "entered");
        }
        intersection.unobserve(entry.target);
      }
    }, { threshold });

    function observeNewTargets() {
      root?.querySelectorAll('[data-reveal="pending"]').forEach((target) => {
        if (seen.has(target)) return;
        seen.add(target);
        intersection.observe(target);
      });
    }

    observeNewTargets();
    const footer = document.querySelector('.storefront-footer-inner[data-reveal="pending"]');
    if (footer) intersection.observe(footer);
    // Catalog cards and brand logos can arrive after the initial render.
    const mutations = new MutationObserver(observeNewTargets);
    mutations.observe(root, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      intersection.disconnect();
      footer?.setAttribute("data-reveal", "pending");
    };
  }, []);

  return (
    <div ref={main} onFocus={(event) => {
      // Show focused content immediately, even if its reveal is in progress.
      if (!event.target.matches(":focus-visible")) return;
      const target = event.target.closest("[data-reveal]");
      if (target?.matches('[data-reveal="pending"], [data-reveal="entered"]')) {
        target.setAttribute("data-reveal", "visible");
      }
    }}>
      {children}
    </div>
  );
}
