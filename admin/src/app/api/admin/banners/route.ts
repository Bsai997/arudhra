import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { uploadImage, validateImage } from "@/lib/image-storage";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

type BannerRow = {
  banner_id: number;
  image_url: string;
  storage_path: string;
  alt_text: string;
  sort_order: number;
  is_active: boolean;
};

export async function GET() {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("hero_banners")
    .select("banner_id, image_url, storage_path, alt_text, sort_order, is_active")
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Unable to load hero banners:", error);
    return NextResponse.json({ error: "Unable to load hero banners." }, { status: 500 });
  }
  return NextResponse.json({ banners: (data ?? []) as BannerRow[] });
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const form = await request.formData();
  const file = form.get("image");
  if (!validateImage(file)) {
    return NextResponse.json(
      { error: "Choose a JPG, PNG, WebP, or AVIF image under 8 MB." },
      { status: 400 },
    );
  }
  const altTextValue = form.get("altText");
  const altText = typeof altTextValue === "string" ? altTextValue.trim() : "";
  if (altText.length > 200) {
    return NextResponse.json({ error: "Alt text must be 200 characters or fewer." }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  let uploadedPath: string | null = null;
  try {
    const uploaded = await uploadImage(file, "banners");
    uploadedPath = uploaded.path;
    const { data: lastBanner, error: orderError } = await supabase
      .from("hero_banners")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (orderError) throw orderError;

    const { data, error } = await supabase
      .from("hero_banners")
      .insert({
        image_url: uploaded.url,
        storage_path: uploaded.path,
        alt_text: altText || "Store promotion",
        sort_order: ((lastBanner as { sort_order: number } | null)?.sort_order ?? -1) + 1,
        is_active: true,
        created_by: access.userId,
      })
      .select("banner_id, image_url, storage_path, alt_text, sort_order, is_active")
      .single();
    if (error) throw error;
    return NextResponse.json({ banner: data }, { status: 201 });
  } catch (error) {
    console.error("Unable to upload hero banner:", error);
    if (uploadedPath) {
      const { error: cleanupError } = await supabase.storage
        .from("storefront-assets")
        .remove([uploadedPath]);
      if (cleanupError) console.error("Unable to clean up failed banner upload:", cleanupError);
    }
    return NextResponse.json({ error: "Unable to upload the banner." }, { status: 500 });
  }
}
