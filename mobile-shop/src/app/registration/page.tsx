"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  ensureProfileRecord,
  signInWithGoogle as startGoogleSignIn,
  verifyProfileIdentity,
} from "@/lib/supabase/auth";

const pendingKeys = {
  name: "arudhra-registration-name",
  email: "arudhra-registration-email",
  phone: "arudhra-registration-phone",
};

type RegistrationForm = {
  name: string;
  email: string;
  phone: string;
};

const initialForm: RegistrationForm = {
  name: "",
  email: "",
  phone: "",
};

export default function RegistrationPage() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [verifiedUser, setVerifiedUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function updateField(field: keyof RegistrationForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function storePendingForm() {
    window.sessionStorage.setItem(pendingKeys.name, form.name.trim());
    window.sessionStorage.setItem(pendingKeys.email, form.email.trim());
    window.sessionStorage.setItem(pendingKeys.phone, form.phone.replace(/\D/g, ""));
  }

  function clearPendingForm() {
    window.sessionStorage.removeItem(pendingKeys.name);
    window.sessionStorage.removeItem(pendingKeys.email);
    window.sessionStorage.removeItem(pendingKeys.phone);
  }

  async function saveProfile(user: User, values: RegistrationForm) {
    const phone = values.phone.replace(/\D/g, "");
    if (!/^\d{10}$/.test(phone)) {
      setMessage("Enter a valid 10-digit mobile number.");
      return false;
    }

    const identityError = await verifyProfileIdentity(user, values.email);
    if (identityError) {
      setMessage(identityError);
      return false;
    }

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: values.name.trim(),
        email: values.email.trim(),
        phone,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (error) {
      setMessage(`Could not save your profile: ${error.message}`);
      return false;
    }

    return true;
  }

  useEffect(() => {
    let active = true;

    async function checkProfile(user: User) {
      const expectedEmail = window.sessionStorage.getItem(pendingKeys.email);
      const pendingName = window.sessionStorage.getItem(pendingKeys.name) ?? "";
      const pendingPhone = window.sessionStorage.getItem(pendingKeys.phone) ?? "";
      clearPendingForm();

      const profileError = await ensureProfileRecord(user);
      const identityError =
        profileError ??
        (await verifyProfileIdentity(user, expectedEmail?.trim() || user.email || ""));
      if (!active) return;
      if (identityError) {
        const { error } = await createClient().auth.signOut();
        if (!active) return;
        setMessage(
          error
            ? `${identityError} Sign-out failed: ${error.message}`
            : identityError,
        );
        return;
      }

      const values = {
        name:
          pendingName ||
          user.user_metadata.full_name ||
          user.user_metadata.name ||
          "",
        email: user.email ?? expectedEmail ?? "",
        phone: pendingPhone,
      };
      setVerifiedUser(user);
      setForm((current) => ({
        name: values.name || current.name,
        email: values.email || current.email,
        phone: values.phone || current.phone,
      }));

      if (values.name && values.phone) {
        setBusy(true);
        const saved = await saveProfile(user, values);
        if (!active) return;
        setBusy(false);
        if (saved) {
          router.replace("/");
          return;
        }
      } else {
        setMessage("Account verified. Add your full name and mobile number to continue.");
      }
    }

    async function loadSession() {
      const supabase = createClient();
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) {
        setMessage(`Could not check your sign-in status: ${error.message}`);
        return;
      }
      if (data.session?.user) await checkProfile(data.session.user);
    }

    loadSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function signInWithGoogle() {
    setBusy(true);
    setMessage("");
    storePendingForm();

    const { error } = await startGoogleSignIn("/registration");
    if (error) {
      clearPendingForm();
      setBusy(false);
      setMessage(error.message);
    }
  }

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const phone = form.phone.replace(/\D/g, "");
    if (!/^\d{10}$/.test(phone)) {
      setMessage("Enter a valid 10-digit mobile number.");
      return;
    }

    setBusy(true);
    setMessage("");

    if (verifiedUser) {
      const saved = await saveProfile(verifiedUser, form);
      setBusy(false);
      if (saved) router.replace("/");
      return;
    }

    storePendingForm();
    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", "/registration");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: form.email.trim(),
      options: {
        data: { full_name: form.name.trim() },
        shouldCreateUser: true,
        emailRedirectTo: callbackUrl.toString(),
      },
    });

    setBusy(false);
    if (error) {
      clearPendingForm();
      setMessage(error.message);
      return;
    }

    setMessage("Check your email for a secure sign-in link. Your profile will be saved after verification.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-3 sm:p-6 lg:p-8">
      <section className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[28px] bg-white shadow-xl sm:rounded-[36px] lg:min-h-[680px] lg:grid-cols-[.8fr_1.2fr]">
        <div className="relative flex h-[210px] flex-col justify-center overflow-hidden bg-gradient-to-br from-[#f26522] via-orange-500 to-amber-400 px-7 text-white sm:h-[250px] lg:h-auto lg:min-h-[680px] lg:px-12">
          <Link
            href="/login"
            aria-label="Back to login"
            className="absolute left-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/10 text-2xl"
          >
            ‹
          </Link>
          <span aria-hidden="true" className="absolute -bottom-24 -right-20 h-80 w-80 rounded-full border-[34px] border-white/15" />
          <div className="relative z-10 mt-6 max-w-sm">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-50">
              Arudhra Mobiles
            </p>
            <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">
              Trusted by
              <span className="block text-yellow-200">93,000+</span>
            </h1>
            <p className="mt-3 text-base font-semibold text-orange-50 sm:text-lg">
              Happy customers. Better mobile deals.
            </p>
            <div aria-hidden="true" className="mt-5 hidden items-end lg:flex">
              <span className="text-7xl drop-shadow-md">📱</span>
              <span className="-ml-6 mb-2 text-5xl drop-shadow-md">📱</span>
            </div>
          </div>
        </div>

        <div className="flex items-center px-5 py-8 sm:px-9 sm:py-10 lg:px-12 lg:py-12">
          <div className="mx-auto w-full max-w-xl">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange-600">
              New customer
            </p>
            <h2 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">
              Create your account
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Register with your details or continue securely with Google.
            </p>

            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy}
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-4 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
            >
              <span aria-hidden="true" className="rounded-full bg-white px-2 py-0.5 text-base font-black text-blue-600">
                G
              </span>
              {busy && !verifiedUser ? "Connecting to Google..." : "Continue with Google"}
            </button>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-medium text-slate-400">or register with email</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={submitRegistration} className="space-y-4">
              <label className="block text-sm font-medium text-slate-800">
                Full name*
                <input
                  className="auth-field mt-1.5"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  required
                />
              </label>

              <label className="block text-sm font-medium text-slate-800">
                Mobile number*
                <span className="mt-1.5 flex overflow-hidden rounded-full border border-orange-400 bg-[#fffdfa] focus-within:ring-2 focus-within:ring-orange-200">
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
                    value={form.phone}
                    onChange={(event) => updateField("phone", event.target.value.replace(/\D/g, ""))}
                    required
                  />
                </span>
              </label>

              <label className="block text-sm font-medium text-slate-800">
                Email address*
                <input
                  className="auth-field mt-1.5"
                  type="email"
                  autoComplete="email"
                  readOnly={Boolean(verifiedUser)}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  required
                />
              </label>

              {message && (
                <p role="status" className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-900">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-[#f26522] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-wait disabled:opacity-60"
              >
                {busy
                  ? verifiedUser
                    ? "Saving profile..."
                    : "Sending sign-in link..."
                  : verifiedUser
                    ? "Save profile"
                    : "Continue with email"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              Already registered?{" "}
              <Link href="/login" className="font-bold text-[#e85b1b]">
                Login
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
