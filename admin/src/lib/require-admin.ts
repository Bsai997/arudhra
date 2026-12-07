import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) {
    console.error("Unable to authenticate admin request:", authError);
  }
  if (!auth.user) {
    return {
      authorized: false as const,
      response: NextResponse.json({ error: "Sign in required." }, { status: 401 }),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Unable to verify dashboard role:", profileError);
    return {
      authorized: false as const,
      response: NextResponse.json({ error: "Unable to verify access." }, { status: 500 }),
    };
  }
  if (profile?.role !== "admin") {
    return {
      authorized: false as const,
      response: NextResponse.json({ error: "Admin access required." }, { status: 403 }),
    };
  }

  return { authorized: true as const, userId: auth.user.id };
}
