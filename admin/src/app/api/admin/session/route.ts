import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";

export async function GET() {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;
  return NextResponse.json({ isAdmin: true });
}
