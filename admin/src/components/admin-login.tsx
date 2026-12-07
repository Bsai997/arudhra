"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  clearPendingAdminLogin,
  normalizeAdminPhone,
  savePendingAdminLogin,
  type AdminLoginMethod,
} from "@/lib/admin-auth";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function AdminLogin() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busyMethod, setBusyMethod] = useState<AdminLoginMethod | null>(null);
  const [notice, setNotice] = useState("");

  const queryNotice =
    searchParams.get("authError") === "1"
      ? "Google sign-in could not be completed. Please try again."
      : searchParams.get("loginError") === "identity"
        ? "The email and phone number do not match this admin account."
        : searchParams.get("loginError") === "verify"
          ? "Unable to verify your profile. Please try signing in again."
          : "";

  async function signIn(method: AdminLoginMethod) {
    const submittedEmail = email.trim();
    const submittedPhone = normalizeAdminPhone(phone);
    if (method === "email-phone") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submittedEmail)) {
        setNotice("Enter a valid email address.");
        return;
      }
      if (!/^\d{10}$/.test(submittedPhone)) {
        setNotice("Enter a valid 10-digit phone number.");
        return;
      }
    }

    setNotice("");
    setBusyMethod(method);
    savePendingAdminLogin({
      method,
      email: submittedEmail,
      phone: submittedPhone,
    });

    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", "/dashboard");
    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl.toString(),
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      clearPendingAdminLogin();
      setBusyMethod(null);
      setNotice(error.message);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-3 sm:p-6 lg:p-8">
      <section className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[28px] bg-white shadow-xl sm:rounded-[36px] lg:min-h-[680px] lg:grid-cols-[1.05fr_.95fr]">
        <div className="relative flex h-[280px] flex-col items-center justify-center overflow-hidden bg-[#f26522] px-5 text-center sm:h-[340px] lg:h-auto lg:min-h-[680px]">
          <div className="absolute -top-14 left-1/2 h-[390px] w-[390px] -translate-x-1/2 rounded-full bg-yellow-300 sm:h-[460px] sm:w-[460px] lg:h-[560px] lg:w-[560px]" />
          <Image
            src="/promotions/logo.png"
            alt="Arudhra Mobiles"
            width={390}
            height={390}
            priority
            className="relative z-10 h-[205px] w-[205px] object-contain drop-shadow-md sm:h-[255px] sm:w-[255px] lg:h-[390px] lg:w-[390px]"
          />
          <p className="relative z-10 -mt-2 flex items-center text-sm font-bold tracking-wide text-white">
            <Image
              src="/promotions/favicon.ico"
              alt=""
              width={24}
              height={24}
              className="mr-2 h-6 w-6 object-contain"
            />
            ARUDRA MOBILES
          </p>
        </div>

        <div className="flex items-center px-6 py-9 sm:px-10 sm:py-12 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
              Admin access
            </p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">
              Login to Arudhra
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Enter the email and phone number saved on your admin profile to continue with Google.
            </p>

            <form
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                void signIn("email-phone");
              }}
              className="mt-7 space-y-5"
            >
              <label className="block text-sm font-semibold text-slate-800">
                Email address*
                <input
                  className="mt-2 w-full rounded-full border border-orange-400 bg-[#fffdfa] px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-orange-200"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label className="block text-sm font-semibold text-slate-800">
                Phone number*
                <span className="mt-2 flex overflow-hidden rounded-full border border-orange-400 bg-[#fffdfa] focus-within:ring-2 focus-within:ring-orange-200">
                  <span className="flex items-center border-r border-orange-200 px-4 text-sm text-slate-600">
                    +91
                  </span>
                  <input
                    className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    placeholder="10-digit number"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value.replace(/\D/g, ""))}
                    required
                  />
                </span>
              </label>

              <button
                type="submit"
                disabled={busyMethod !== null}
                className="w-full rounded-full bg-[#f26522] px-5 py-4 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-wait disabled:opacity-60"
              >
                {busyMethod === "email-phone" ? "Redirecting to Google..." : "Login now"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-medium text-slate-400">or</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={() => void signIn("google-direct")}
              disabled={busyMethod !== null}
              className="flex w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
            >
              <span aria-hidden="true" className="rounded-full bg-white px-2 py-0.5 text-base font-black text-blue-600">
                G
              </span>
              {busyMethod === "google-direct" ? "Connecting to Google..." : "Continue with Google"}
            </button>

            {(notice || queryNotice) && (
              <p role="alert" className="mt-4 rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-900">
                {notice || queryNotice}
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
