"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

type ReviewVideo = {
  id: number;
  title: string;
  video_url: string;
};

function subscribeToVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

function ReviewCard({ review, videoRef, onPlay, onEnded }: {
  review: ReviewVideo;
  videoRef: (video: HTMLVideoElement | null) => void;
  onPlay: () => void;
  onEnded: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playError, setPlayError] = useState(false);
  const playerRef = useRef<HTMLVideoElement | null>(null);

  return (
    <article className="w-[165px] shrink-0 snap-start overflow-hidden rounded-2xl border border-neutral-200 bg-white sm:w-[200px]">
      <div className="relative">
        <video
          ref={(video) => {
            playerRef.current = video;
            videoRef(video);
          }}
          className="aspect-[9/16] w-full bg-white object-contain"
          src={review.video_url}
          controls
          muted={muted}
          playsInline
          preload="none"
          aria-label={review.title}
          onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
          onPlay={onPlay}
          onEnded={onEnded}
          onError={() => {
            console.error("Unable to load review video:", review.id);
            setFailed(true);
          }}
        />
        <button
          type="button"
          aria-label={`${muted ? "Turn on sound for" : "Mute"} ${review.title}`}
          aria-pressed={!muted}
          className="absolute inset-x-0 top-0 bottom-14 rounded-t-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-orange-700"
          onClick={() => {
            const video = playerRef.current;
            if (!video) return;
            video.muted = !video.muted;
            setMuted(video.muted);
            if (video.paused) {
              setPlayError(false);
              void video.play().catch((error: unknown) => {
                console.error("Unable to play review video:", error);
                setPlayError(true);
              });
            }
          }}
        />

      </div>
      {/* <h3 className="p-3 text-sm font-semibold">{review.title}</h3> */}
      {failed && <p role="alert" className="px-3 pb-3 text-sm text-red-700">Unable to play this video.</p>}
      {playError && !failed && <p role="alert" className="px-3 pb-3 text-sm text-red-700">Unable to play this video. Please use the controls to try again.</p>}
    </article>
  );
}

export function ReviewVideos() {
  const [reviews, setReviews] = useState<ReviewVideo[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(0);
  const [playbackNotice, setPlaybackNotice] = useState("");
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef(new Map<number, HTMLVideoElement>());
  const pageVisible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden, () => false);

  useEffect(() => {
    let active = true;
    async function loadReviews() {
      const { data, error } = await createClient()
        .from("review_videos")
        .select("id, title, video_url")
        .eq("is_active", true)
        .order("sort_order")
        .order("id");

      if (!active) return;
      if (error) {
        console.error("Unable to load review videos:", error);
        setStatus("error");
        return;
      }
      setReviews(data);
      setStatus("ready");
    }

    void loadReviews();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setActiveIndex((index) => index ?? 0);
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !pageVisible || activeIndex === null) return;
    const review = reviews[activeIndex];
    if (!review) return;
    const video = videoRefs.current.get(review.id);
    if (!video) return;

    let cancelled = false;
    void video.play().catch((error: unknown) => {
      if (cancelled) return;
      console.error("Unable to autoplay review video:", error);
      setPlaybackNotice("Autoplay is unavailable. Use the video controls to play.");
    });
    return () => {
      cancelled = true;
      video.pause();
    };
  }, [activeIndex, pageVisible, reviews, visible]);

  return (
    <section ref={sectionRef} id="reviews" className="mt-6 min-w-0" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="mb-3 text-xl font-bold tracking-tight">Customer Reviews</h2>
      {playbackNotice && <p role="status" className="mb-3 text-sm text-neutral-600">{playbackNotice}</p>}
      {status === "loading" ? (
        <p role="status" className="text-sm text-neutral-600">Loading reviews...</p>
      ) : status === "error" ? (
        <p role="alert" className="text-sm text-red-700">Unable to load reviews. Please try again later.</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-neutral-600">No video reviews yet.</p>
      ) : (
        <div ref={railRef} role="region" aria-label="Review videos" tabIndex={0} className="flex snap-x snap-proximity gap-3 overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-orange-700">
          {reviews.map((review, index) => (
            <ReviewCard
              key={review.id}
              review={review}
              videoRef={(video) => {
                if (video) videoRefs.current.set(review.id, video);
                else videoRefs.current.delete(review.id);
              }}
              onPlay={() => {
                setPlaybackNotice("");
                setActiveIndex(index);
              }}
              onEnded={() => {
                const next = reviews[index + 1];
                const rail = railRef.current;
                const nextVideo = next && videoRefs.current.get(next.id);
                if (rail && nextVideo) {
                  const offset = nextVideo.getBoundingClientRect().left - rail.getBoundingClientRect().left;
                  rail.scrollBy({
                    left: offset,
                    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                  });
                }
                setActiveIndex(next ? index + 1 : null);
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
