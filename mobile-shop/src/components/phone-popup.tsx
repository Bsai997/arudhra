"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function PhonePopup() {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let timer: number | null = null;

    function clearTimer() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function closeForSignIn() {
      clearTimer();
      window.sessionStorage.setItem("phone-popup-shown", "true");
      setOpen(false);
    }

    window.addEventListener("open-auth-modal", closeForSignIn);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        clearTimer();
        setOpen(false);
      } else if (timer === null && !window.sessionStorage.getItem("phone-popup-shown")) {
        timer = window.setTimeout(() => {
          timer = null;
          window.sessionStorage.setItem("phone-popup-shown", "true");
          setOpen(true);
        }, 2000);
      }
    });

    return () => {
      clearTimer();
      window.removeEventListener("open-auth-modal", closeForSignIn);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    inputRef.current?.focus();
    return () => {
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open]);

  function closePopup() {
    if (!audioRef.current) audioRef.current = new Audio("/voicearudra.mpeg");
    const audio = audioRef.current;
    audio.currentTime = 0;
    void audio.play().catch((playError: unknown) => {
      console.error("Could not play welcome audio:", playError);
    });
    setOpen(false);
    setPhone("");
    setError("");
  }

  function submitPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    closePopup();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4" role="dialog" aria-modal="true" aria-label="Enter your mobile number">
      <form onSubmit={submitPhone} noValidate className="w-full max-w-lg rounded-[32px] border-2 border-neutral-400 bg-white p-6 shadow-xl">
        <label htmlFor="welcome-phone" className="sr-only">Mobile number</label>
        <input
          id="welcome-phone"
          ref={inputRef}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
            setError("");
          }}
          placeholder="Enter Mobile Number"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "welcome-phone-error" : undefined}
          className="w-full rounded-2xl border border-neutral-400 px-5 py-4 text-lg outline-none focus:border-[#F26921]"
        />
        {error && <p id="welcome-phone-error" role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        <button type="submit" className="mt-3 w-full rounded-2xl bg-[#F26921] px-4 py-4 text-lg font-bold text-white hover:bg-[#db4e0e]">Enter into Arudra</button>
        <button type="button" onClick={closePopup} className="mt-3 w-full py-1 text-lg font-semibold text-[#F26921]">Cancel</button>
      </form>
    </div>
  );
}
