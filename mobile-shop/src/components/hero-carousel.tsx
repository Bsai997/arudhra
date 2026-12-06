"use client";

import Image from "next/image";
import "./hero-carousel.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type BannerSlide = { id: string; src: string; alt: string };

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

export function HeroCarousel({ slides, intervalMs = 5000 }: {
  slides: readonly [BannerSlide, ...BannerSlide[]];
  intervalMs?: number;
}) {
  const [frame, setFrame] = useState({ current: 0, previous: 0, direction: 1 });
  const [playback, setPlayback] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const pageVisible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden, () => true);
  const playing = !reducedMotion && playback !== false;
  const count = slides.length;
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
      data-reveal="entered"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setHovered(false); }}
      onFocus={() => setFocused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          const direction = event.key === "ArrowLeft" ? -1 : 1;
          navigate(frame.current + direction, direction);
        }
      }}
    >
      <div
        className="relative aspect-[2464/820] touch-pan-y overflow-hidden rounded-[2.7%/8%] bg-orange-50"
        aria-live={playing && !hovered && !focused && !touching ? "off" : "polite"}
        onPointerDown={(event) => {
          if (event.pointerType !== "touch" || !event.isPrimary) return;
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
          if (Math.abs(x) < 35 || Math.abs(x) <= Math.abs(y)) return;
          const direction = x < 0 ? 1 : -1;
          navigate(frame.current + direction, direction);
        }}
        onLostPointerCapture={() => { gesture.current = null; setTouching(false); }}
      >
        {slides.map((slide, index) => {
          const active = index === frame.current;
          const moving = frame.previous !== frame.current;
          const departing = moving && index === frame.previous;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              aria-hidden={!active}
              hidden={!active && !departing}
              data-slide-motion={moving && (active || departing) ? active ? "enter" : "leave" : undefined}
              data-slide-direction={frame.direction < 0 ? "back" : "forward"}
              className="absolute inset-0"
            >
              <Image src={slide.src} alt={slide.alt} fill preload={index === 0} sizes="(min-width: 1280px) 1216px, 95vw" draggable={false} className="object-contain" />
            </div>
          );
        })}
      </div>
      {count > 1 && (
        <>
          {!reducedMotion && (
            <button
              type="button"
              className="hero-pause"
              onClick={() => setPlayback(!playing)}
            >
              {playing ? "Pause banner autoplay" : "Play banner autoplay"}
            </button>
          )}
          <button type="button" className="hero-arrow hero-arrow-prev" aria-label="Previous banner" onClick={() => navigate(frame.current - 1, -1)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6" /></svg>
          </button>
          <div className="hero-pagination" role="group" aria-label="Select a banner">
            {slides.map((slide, index) => (
              <button key={slide.id} type="button" className="hero-dot" aria-label={`Go to banner ${index + 1}`} aria-current={index === frame.current ? "true" : undefined} onClick={() => navigate(index, index < frame.current ? -1 : 1)}>
                <span aria-hidden="true" />
              </button>
            ))}
          </div>
          <button type="button" className="hero-arrow hero-arrow-next" aria-label="Next banner" onClick={() => navigate(frame.current + 1, 1)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
          </button>
        </>
      )}
    </section>
  );
}
