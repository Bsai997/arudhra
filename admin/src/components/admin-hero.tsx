"use client";

import "./hero-carousel.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { AdminBanner } from "./admin-area-provider";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function subscribeToVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

export function AdminHero({ banners, loading, controls, intervalMs = 5000 }: {
  banners: AdminBanner[];
  loading: boolean;
  controls: (banner: AdminBanner | undefined) => ReactNode;
  intervalMs?: number;
}) {
  const [frame, setFrame] = useState({ current: 0, previous: 0, direction: 1 });
  const [autoplay, setAutoplay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const pageVisible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden, () => true);
  const playing = !reducedMotion && autoplay;
  const count = banners.length;
  const activeIndex = frame.current;

  useEffect(() => {
    if (count < 2 || !playing || hovered || focused || touching || !pageVisible) return;

    const timer = window.setTimeout(() => {
      setFrame({ current: (activeIndex + 1) % count, previous: activeIndex, direction: 1 });
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [count, activeIndex, intervalMs, playing, hovered, focused, touching, pageVisible]);

  function navigate(index: number, direction: number) {
    setFrame(({ current, ...rest }) => {
      const next = (index + count) % count;
      return next === current ? { current, ...rest } : { current: next, previous: current, direction };
    });
  }

  return (
    <section
      aria-label="Store promotions"
      aria-roledescription="carousel"
      className="storefront-hero-carousel"
      tabIndex={count > 1 && reducedMotion ? 0 : undefined}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setHovered(false); }}
      onFocus={() => setFocused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => {
        if (count < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          const direction = event.key === "ArrowLeft" ? -1 : 1;
          navigate(frame.current + direction, direction);
        }
      }}
    >
      <div
        className="hero-viewport"
        aria-live={playing && !hovered && !focused && !touching ? "off" : "polite"}
        onPointerDown={(event) => {
          if (count < 2 || event.pointerType !== "touch" || !event.isPrimary) return;
          gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
          setTouching(true);
        }}
        onPointerUp={(event) => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId) return;
          gesture.current = null;
          setTouching(false);
          const x = event.clientX - start.x;
          const y = event.clientY - start.y;
          if (!reducedMotion && Math.abs(x) < 10 && Math.abs(y) < 10) {
            setAutoplay((enabled) => !enabled);
          }
          if (Math.abs(x) < 35 || Math.abs(x) <= Math.abs(y)) return;
          const direction = x < 0 ? 1 : -1;
          navigate(frame.current + direction, direction);
        }}
        onLostPointerCapture={() => { gesture.current = null; setTouching(false); }}
      >
        {banners.length === 0 && (
          <div className="py-4 text-center text-sm text-stone-500" role="status">
            {loading ? "Loading promotions…" : "No promotions available."}
          </div>
        )}
        {banners.map((slide, index) => {
          const active = index === frame.current;
          const moving = frame.previous !== frame.current;
          const departing = moving && index === frame.previous;
          return (
            <div
              key={slide.banner_id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              aria-hidden={!active}
              hidden={!active && !departing}
              data-slide-motion={moving && (active || departing) ? active ? "enter" : "leave" : undefined}
              data-slide-direction={frame.direction < 0 ? "back" : "forward"}
              className="hero-slide"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={slide.image_url} alt={slide.alt_text} fetchPriority={index === 0 ? "high" : "low"} draggable={false} />
            </div>
          );
        })}
      </div>
      <div className="admin-hero-actions">{controls(banners[activeIndex])}</div>
      {count > 1 && (
        <div className="admin-hero-dots" aria-label="Choose banner">
          {banners.map((banner, index) => <button key={banner.banner_id} type="button" aria-label={`Show banner ${index + 1}`} aria-current={index === activeIndex} onClick={() => navigate(index, index < activeIndex ? -1 : 1)} />)}
        </div>
      )}
      {count > 1 && !reducedMotion && (
        <button type="button" className="sr-only hero-playback" onClick={() => setAutoplay((enabled) => !enabled)}>
          {autoplay ? "Pause banner autoplay" : "Play banner autoplay"}
        </button>
      )}
    </section>
  );
}
