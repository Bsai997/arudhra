import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export function getAuthCallbackUrl(nextPath = "/") {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const isLocalDevelopment =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";
  const siteOrigin = isLocalDevelopment
    ? window.location.origin
    : configuredSiteUrl || window.location.origin;
  const callbackUrl = new URL("/auth/callback", siteOrigin);
  callbackUrl.searchParams.set("next", nextPath);
  return callbackUrl.toString();
}

export function signInWithGoogle(nextPath = "/") {
  const supabase = createClient();
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: getAuthCallbackUrl(nextPath),
      queryParams: {
        prompt: "select_account",
      },
    },
  });
}

export async function ensureProfileRecord(user: User): Promise<string | null> {
  const email = user.email?.trim();
  if (!email) return "The authenticated account does not have an email address.";

  const supabase = createClient();
  const { data: profile, error: lookupError } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", user.id)
    .maybeSingle();

  if (lookupError) return `Could not check your profile: ${lookupError.message}`;

  if (!profile) {
    const { error } = await supabase.rpc("ensure_current_profile");
    if (error) return `Could not create your profile: ${error.message}`;
    return null;
  }

  if (profile.email?.trim().toLowerCase() !== email.toLowerCase()) {
    const { error } = await supabase
      .from("profiles")
      .update({ email })
      .eq("id", user.id);
    if (error) return `Could not update your profile email: ${error.message}`;
  }

  return null;
}

export async function verifyProfileIdentity(
  user: User,
  email: string,
  phone = "",
  fullName = "",
  requireStoredPhone = false,
): Promise<string | null> {
  const authEmail = user.email?.trim().toLowerCase() ?? "";
  if (!authEmail || authEmail !== email.trim().toLowerCase()) {
    return "The email must match the signed-in account.";
  }

  const supabase = createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("email, phone, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (error) return `Could not verify your profile: ${error.message}`;
  if (!profile?.email || profile.email.trim().toLowerCase() !== authEmail) {
    return "Your signed-in email was not found in your profile.";
  }

  const normalizePhone = (value: string) =>
    value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const storedPhone = profile.phone?.trim() ?? "";
  if (requireStoredPhone && storedPhone && !phone) {
    return "Enter the phone number saved on your profile.";
  }
  if (
    phone &&
    storedPhone &&
    normalizePhone(storedPhone) !== normalizePhone(phone)
  ) {
    return "The phone number does not match your profile.";
  }

  const normalizeName = (value: string) =>
    value.trim().replace(/\s+/g, " ").toLowerCase();
  if (fullName && normalizeName(profile.full_name ?? "") !== normalizeName(fullName)) {
    return "The name does not match your profile.";
  }

  return null;
}
