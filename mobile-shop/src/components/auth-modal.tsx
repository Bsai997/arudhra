"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AuthModal() {
  const [open, setOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: number | null = null;

    function clearTimer() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function openModal() {
      clearTimer();
      window.sessionStorage.setItem("auth-popup-shown", "true");
      setOpen(true);
    }

    window.addEventListener("open-auth-modal", openModal);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        clearTimer();
        setOpen(false);
        window.dispatchEvent(new CustomEvent("auth-session-change"));
      } else if (timer === null && !window.sessionStorage.getItem("auth-popup-shown")) {
        timer = window.setTimeout(openModal, 2000);
      }
    });

    return () => {
      clearTimer();
      window.removeEventListener("open-auth-modal", openModal);
      subscription.unsubscribe();
    };
  }, []);

  function dismiss() {
    setOpen(false);
  }

  function playAudio() {
    if (!audioRef.current) audioRef.current = new Audio("/voicearudra.mpeg");
    const audio = audioRef.current;
    audio.currentTime = 0;
    void audio.play().catch((error: unknown) => {
      console.error("Could not play sign-in audio:", error);
    });
  }

  function goToLogin() {
    router.push("/login");
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in"
      onClickCapture={playAudio}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="relative overflow-hidden bg-gradient-to-br from-orange-500 to-red-600 px-7 py-7 text-white">
          <div className="absolute -right-12 -top-16 h-40 w-40 rounded-full border-[22px] border-white/10" />
          <button
            type="button"
            onClick={dismiss}
            className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-2xl leading-none transition hover:bg-white/25"
            aria-label="Close"
          >
            ×
          </button>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-100">
            Arudhra Mobiles
          </p>
          <h2 className="mt-3 max-w-sm text-3xl font-black leading-tight">
            Welcome back
          </h2>
          <p className="mt-2 max-w-sm text-sm text-orange-50">
            Sign in to save cart items, track orders, and check out faster.
          </p>
        </div>

        <div className="p-7">
          <button
            type="button"
            onClick={goToLogin}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3.5 font-bold text-slate-800 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-lg font-black text-blue-600 shadow-sm">
              G
            </span>
            Continue to sign in
          </button>

          <div className="mt-4 flex items-center justify-center gap-2 text-sm">
            <Link href="/login" className="font-semibold text-orange-700 hover:text-orange-800">
              Sign in with email and phone
            </Link>
            <span className="text-slate-300">·</span>
            <Link href="/registration" className="font-semibold text-orange-700 hover:text-orange-800">
              Create account
            </Link>
          </div>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">or continue browsing</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={dismiss}
            className="w-full rounded-xl bg-slate-100 px-4 py-3.5 font-bold text-slate-700 transition hover:bg-slate-200"
          >
            Continue without signing in
          </button>
        </div>
      </div>
    </div>
  );
}
