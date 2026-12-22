"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthPresentation } from "@/components/shared/customer-flow";
import { createClient } from "@/lib/supabase/client";
import {
  signInWithGoogle as startGoogleSignIn,
  verifyProfileIdentity,
} from "@/lib/supabase/auth";

const pendingEmailKey = "arudhra-login-email";
const pendingPhoneKey = "arudhra-login-phone";
const pendingMethodKey = "arudhra-login-method";

function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAuthenticatedProfile() {
      const supabase = createClient();
      const { data: auth, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionError) {
        setMessage(`Could not check your sign-in status: ${sessionError.message}`);
        return;
      }

      const user = auth.session?.user;
      if (!user) return;

      const requestedEmail = window.sessionStorage.getItem(pendingEmailKey);
      const requestedPhone = window.sessionStorage.getItem(pendingPhoneKey) ?? "";
      const method = window.sessionStorage.getItem(pendingMethodKey);
      window.sessionStorage.removeItem(pendingEmailKey);
      window.sessionStorage.removeItem(pendingPhoneKey);
      window.sessionStorage.removeItem(pendingMethodKey);

      const verifiedEmail = requestedEmail?.trim() || user.email || "";
      setEmail(verifiedEmail);
      setPhone(requestedPhone);

      if (method === "google-direct") {
        const identityError = await verifyProfileIdentity(user, verifiedEmail);
        if (!active) return;
        if (identityError) {
                  const { error } = await supabase.auth.signOut({ scope: "local" });
          if (!active) return;
          const displayMessage =
            identityError === "Your signed-in email was not found in your profile."
              ? "User not found. Please register."
              : identityError;
          setMessage(
            error
              ? `${displayMessage} Sign-out failed: ${error.message}`
              : displayMessage,
          );
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("phone")
          .eq("id", user.id)
          .maybeSingle();
        if (!active) return;
        if (profileError || !profile?.phone || normalizePhone(profile.phone).length !== 10) {
          if (profileError) {
            console.error("Unable to verify saved phone number:", profileError);
          }
          const { error } = await supabase.auth.signOut({ scope: "local" });
          if (!active) return;
          const displayMessage = profileError
            ? "Unable to verify your saved phone number. Please try again."
            : "Your account needs a valid saved phone number. Please sign in with email and phone or update your profile.";
          setMessage(
            error
              ? `${displayMessage} Sign-out failed: ${error.message}`
              : displayMessage,
          );
          return;
        }

        router.replace("/");
        return;
      }

      if (!method && !requestedEmail && !requestedPhone) {
        router.replace("/");
        return;
      }

      if (method !== "google" || !verifiedEmail || !requestedPhone) {
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (!active) return;
        setMessage(
          error
            ? `Enter your email and phone number before signing in. Sign-out failed: ${error.message}`
            : "Enter your email and phone number before signing in.",
        );
        return;
      }

      const identityError = await verifyProfileIdentity(
        user,
        verifiedEmail,
        requestedPhone,
        "",
        true,
      );
      if (!active) return;
      if (identityError) {
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (!active) return;
        const displayMessage =
          identityError === "Your signed-in email was not found in your profile."
            ? "User not found. Please register."
            : identityError;
        setMessage(
          error
            ? `${displayMessage} Sign-out failed: ${error.message}`
            : displayMessage,
        );
        return;
      }

      router.replace("/");
    }

    checkAuthenticatedProfile();
    return () => {
      active = false;
    };
  }, [router]);

  async function loginWithGoogle() {
    const submittedEmail = email.trim();
    const digits = normalizePhone(phone);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submittedEmail)) {
      setMessage("Enter a valid email address.");
      return;
    }
    if (!/^\d{10}$/.test(digits)) {
      setMessage("Enter a valid 10-digit phone number.");
      return;
    }

    setBusy(true);
    setMessage("");
    window.sessionStorage.setItem(pendingEmailKey, submittedEmail);
    window.sessionStorage.setItem(pendingPhoneKey, digits);
    window.sessionStorage.setItem(pendingMethodKey, "google");

    const { error } = await startGoogleSignIn("/login");
    if (error) {
      window.sessionStorage.removeItem(pendingEmailKey);
      window.sessionStorage.removeItem(pendingPhoneKey);
      window.sessionStorage.removeItem(pendingMethodKey);
      setBusy(false);
      setMessage(error.message);
    }
  }

  async function continueWithGoogle() {
    setBusy(true);
    setMessage("");
    window.sessionStorage.removeItem(pendingEmailKey);
    window.sessionStorage.removeItem(pendingPhoneKey);
    window.sessionStorage.setItem(pendingMethodKey, "google-direct");

    const { error } = await startGoogleSignIn("/login");
    if (error) {
      window.sessionStorage.removeItem(pendingMethodKey);
      setBusy(false);
      setMessage(error.message);
    }
  }

  return (
    <AuthPresentation>
      <h1>Login Here</h1>
      <p className="mt-3 text-sm leading-6 text-slate-500">
        Enter the email and phone number saved on your account to continue with Google.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          loginWithGoogle();
        }}
        className="mt-5 space-y-4"
      >
        <label className="block text-sm font-semibold text-slate-800">
          Email address*
          <input
            className="auth-field mt-2"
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

        {message && (
          <p role="status" className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-900">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="flow-button w-full"
        >
          {busy ? "Redirecting to Google..." : "Login into Arudra"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium text-slate-400">or</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <button
        type="button"
        onClick={continueWithGoogle}
        disabled={busy}
        className="flex w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className="rounded-full bg-white px-2 py-0.5 text-base font-black text-blue-600"
        >
          G
        </span>
        {busy ? "Connecting to Google..." : "Continue with Google"}
      </button>

      <p className="mt-6 text-center text-sm text-slate-600">
        New to Arudra?{" "}
        <Link href="/registration" className="font-bold text-[#e85b1b]">
          Create an account
        </Link>
      </p>
    </AuthPresentation>
  );
}