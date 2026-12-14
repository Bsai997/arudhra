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

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <video
        ref={videoRef}
        className="aspect-[9/16] w-full bg-neutral-900 object-contain"
        src={review.video_url}
        controls
        muted
        playsInline
        preload="none"
        // aria-label={review.title}
        onPlay={onPlay}
        onEnded={onEnded}
        onError={() => {
          console.error("Unable to load review video:", review.id);
          setFailed(true);
        }}
      />
      {/* <h3 className="p-3 text-sm font-semibold">{review.title}</h3> */}
      {failed && <p role="alert" className="px-3 pb-3 text-sm text-red-700">Unable to play this video.</p>}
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
              onEnded={() => setActiveIndex(index + 1 < reviews.length ? index + 1 : null)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
