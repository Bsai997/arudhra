"use client";

import "./hero-carousel.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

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

export function HeroCarousel({ intervalMs = 5000 }: {
  intervalMs?: number;
}) {
  const [visibleSlides, setVisibleSlides] = useState<readonly BannerSlide[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(true);
  const [frame, setFrame] = useState({ current: 0, previous: 0, direction: 1 });
  const [playback, setPlayback] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const pageVisible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden, () => true);
  const playing = !reducedMotion && playback !== false;
  const count = visibleSlides.length;
  const activeIndex = frame.current;

  useEffect(() => {
    let cancelled = false;
    async function loadBanners() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("hero_banners")
        .select("banner_id, image_url, alt_text")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("banner_id", { ascending: true });

      if (error) {
        console.error("Unable to load home page banners:", error.message);
        if (!cancelled) setLoadingBanners(false);
        return;
      }
      if (!cancelled && data?.length) {
        setVisibleSlides(
          data.map((banner) => ({
            id: String(banner.banner_id),
            src: banner.image_url,
            alt: banner.alt_text,
          })),
        );
      }
      if (!cancelled) setLoadingBanners(false);
    }

    void loadBanners();
    return () => {
      cancelled = true;
    };
  }, []);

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
          if (Math.abs(x) < 35 || Math.abs(x) <= Math.abs(y)) return;
          const direction = x < 0 ? 1 : -1;
          navigate(frame.current + direction, direction);
        }}
        onLostPointerCapture={() => { gesture.current = null; setTouching(false); }}
      >
        {visibleSlides.length === 0 && (
          <div className="py-4 text-center text-sm text-stone-500" role="status">
            {loadingBanners ? "Loading promotions…" : "No promotions available."}
          </div>
        )}
        {visibleSlides.map((slide, index) => {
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
              className="hero-slide"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={slide.src} alt={slide.alt} fetchPriority={index === 0 ? "high" : "low"} draggable={false} />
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
            {visibleSlides.map((slide, index) => (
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
