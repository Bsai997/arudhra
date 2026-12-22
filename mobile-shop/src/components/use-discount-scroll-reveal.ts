import { useLayoutEffect, useRef } from "react";

const eligibility = "(max-width: 767px) and (prefers-reduced-motion: no-preference)";

type Reveal = {
  start: number;
  target: number;
};

function getReveal(rail: HTMLElement, index: number): Reveal | undefined {
  const card = rail.querySelector<HTMLElement>(".catalog-card");
  if (!card) return;

  const style = getComputedStyle(rail);
  const cardWidth = card.getBoundingClientRect().width;
  const pitch = cardWidth + (Number.parseFloat(style.columnGap) || 0);
  const limit = rail.scrollWidth - rail.clientWidth;
  const start = rail.scrollLeft;
  const padding = Number.parseFloat(style.paddingInlineStart) || 0;
  if (pitch < 1 || limit - start < pitch || start > padding + 2) return;

  const count = index === 0 ? (rail.clientWidth / pitch >= 2.25 ? 3 : 2) : 1;
  const ideal = Math.min(limit, start + pitch * count);
  const left = rail.getBoundingClientRect().left;
  let target = limit;

  // End at a real snap point so restoring native snapping cannot jerk the row.
  for (const tile of rail.children) {
    const snap = Math.min(limit, tile.getBoundingClientRect().left - left + start);
    if (snap - start >= pitch * .85 && Math.abs(snap - ideal) < Math.abs(target - ideal)) target = snap;
  }

  return { start, target };
}

export function useDiscountScrollReveal(productCount: number) {
  const groupRef = useRef<HTMLDivElement>(null);
  const finishedRows = useRef(new Set<number>());

  useLayoutEffect(() => {
    const group = groupRef.current;
    const header = document.querySelector<HTMLElement>(".storefront-header");
    if (!group || !header || !productCount) return;

    const preference = window.matchMedia(eligibility);
    const viewport = window.visualViewport;
    const rows = Array.from(group.querySelectorAll<HTMLElement>(".discounts-product-row")).map((rail, index) => ({
      rail,
      index,
      reveal: undefined as Reveal | undefined,
    }));
    const finished = finishedRows.current;
    let frame: number | undefined;
    let startLine = 0;
    let endLine = 0;

    function finish(row: (typeof rows)[number]) {
      finished.add(row.index);
      row.reveal = undefined;
      row.rail.removeAttribute("data-reveal-moving");
    }

    function measure() {
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportBottom = Math.min(window.innerHeight, viewportTop + (viewport?.height ?? window.innerHeight));
      const navbarBottom = Math.max(viewportTop, header!.getBoundingClientRect().bottom);
      const usableHeight = Math.max(0, viewportBottom - navbarBottom);
      startLine = navbarBottom + usableHeight * 0.6;
      endLine = navbarBottom + usableHeight * 0.22;
      if (!preference.matches || !usableHeight) {
        for (const row of rows) if (row.reveal) finish(row);
      } else {
        schedule();
      }
    }

    function update() {
      frame = undefined;
      if (!preference.matches || startLine <= endLine) return;

      for (const row of rows) {
        if (finished.has(row.index)) continue;
        const bounds = row.rail.getBoundingClientRect();
        // Use the row's natural travel and finish before the following row reaches the trigger.
        const distance = Math.min(startLine - endLine, bounds.height);
        if (!distance) continue;
        const progress = (startLine - bounds.top) / distance;
        if (progress <= 0) {
          if (row.reveal) row.rail.scrollLeft = row.reveal.start;
          return;
        }

        if (!row.reveal) {
          // A fast scroll can skip the entire window. Keep that row at its native position.
          row.reveal = progress < 1 ? getReveal(row.rail, row.index) : undefined;
          if (!row.reveal) {
            finish(row);
            continue;
          }
          row.rail.setAttribute("data-reveal-moving", "");
        }

        const { start, target } = row.reveal;
        const t = Math.min(progress, 1);
        const eased = t * t * (3 - 2 * t);
        row.rail.scrollLeft = start + (target - start) * eased;
        if (t < 1) return;
        finish(row);
      }
    }

    function schedule() {
      if (frame === undefined) frame = requestAnimationFrame(update);
    }

    const detach = rows.map((row) => {
      let touch: { x: number; y: number } | undefined;
      function cancel() {
        if (finished.has(row.index)) return;
        finish(row);
        schedule();
      }
      function touchStart(event: TouchEvent) {
        const point = event.touches[0];
        touch = point ? { x: point.clientX, y: point.clientY } : undefined;
      }
      function touchMove(event: TouchEvent) {
        const point = event.touches[0];
        if (!touch || !point) return;
        const dx = Math.abs(point.clientX - touch.x);
        if (dx > 7 && dx > Math.abs(point.clientY - touch.y)) cancel();
      }
      function wheel(event: WheelEvent) {
        if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) cancel();
      }
      const events = { touchstart: touchStart, touchmove: touchMove, wheel, keydown: cancel, focusin: cancel };
      row.rail.addEventListener("touchstart", events.touchstart, { passive: true });
      row.rail.addEventListener("touchmove", events.touchmove, { passive: true });
      row.rail.addEventListener("wheel", events.wheel, { passive: true });
      row.rail.addEventListener("keydown", events.keydown);
      row.rail.addEventListener("focusin", events.focusin);
      return () => {
        row.rail.removeEventListener("touchstart", events.touchstart);
        row.rail.removeEventListener("touchmove", events.touchmove);
        row.rail.removeEventListener("wheel", events.wheel);
        row.rail.removeEventListener("keydown", events.keydown);
        row.rail.removeEventListener("focusin", events.focusin);
      };
    });

    const resize = new ResizeObserver(measure);
    resize.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    viewport?.addEventListener("resize", measure, { passive: true });
    preference.addEventListener("change", measure);
    measure();

    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      for (const { rail } of rows) rail.removeAttribute("data-reveal-moving");
      detach.forEach((remove) => remove());
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      viewport?.removeEventListener("resize", measure);
      preference.removeEventListener("change", measure);
    };
  }, [productCount]);

  return groupRef;
}
