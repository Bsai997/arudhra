import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { removeImage, uploadImage, validateImage } from "@/lib/image-storage";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ bannerId: string }> },
) {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const { bannerId: rawId } = await context.params;
  const bannerId = Number(rawId);
  if (!Number.isSafeInteger(bannerId) || bannerId <= 0) {
    return NextResponse.json({ error: "Invalid banner ID." }, { status: 400 });
  }
  const form = await request.formData();
  const file = form.get("image");
  if (
    file !== null &&
    file !== "" &&
    (!(file instanceof File) || file.size > 0) &&
    !validateImage(file)
  ) {
    return NextResponse.json({ error: "Choose an image under 8 MB." }, { status: 400 });
  }
  const altTextValue = form.get("altText");
  const altText = typeof altTextValue === "string" ? altTextValue.trim() : "";
  if (altText.length > 200) {
    return NextResponse.json({ error: "Alt text must be 200 characters or fewer." }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const { data: existing, error: findError } = await supabase
    .from("hero_banners")
    .select("storage_path")
    .eq("banner_id", bannerId)
    .maybeSingle();
  if (findError) {
    console.error("Unable to find banner:", findError);
    return NextResponse.json({ error: "Unable to update the banner." }, { status: 500 });
  }
  if (!existing) return NextResponse.json({ error: "Banner not found." }, { status: 404 });

  let uploadedPath: string | null = null;
  try {
    const uploaded = file instanceof File && file.size > 0 ? await uploadImage(file, "banners") : null;
    uploadedPath = uploaded?.path ?? null;
    const { error } = await supabase
      .from("hero_banners")
      .update({
        alt_text: altText || "Store promotion",
        ...(uploaded ? { image_url: uploaded.url, storage_path: uploaded.path } : {}),
      })
      .eq("banner_id", bannerId);
    if (error) throw error;

    if (uploaded && (existing as { storage_path: string }).storage_path !== uploaded.path) {
      try {
        await removeImage((existing as { storage_path: string }).storage_path);
      } catch (cleanupError) {
        console.error("Banner updated, but previous image cleanup failed:", cleanupError);
      }
    }
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Unable to update banner:", error);
    if (uploadedPath) {
      try {
        await removeImage(uploadedPath);
      } catch (cleanupError) {
        console.error("Unable to clean up failed banner update:", cleanupError);
      }
    }
    return NextResponse.json({ error: "Unable to update the banner." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ bannerId: string }> },
) {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const { bannerId: rawId } = await context.params;
  const bannerId = Number(rawId);
  if (!Number.isSafeInteger(bannerId) || bannerId <= 0) {
    return NextResponse.json({ error: "Invalid banner ID." }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const { data: banner, error: findError } = await supabase
    .from("hero_banners")
    .select("storage_path")
    .eq("banner_id", bannerId)
    .maybeSingle();
  if (findError) {
    console.error("Unable to find banner:", findError);
    return NextResponse.json({ error: "Unable to remove the banner." }, { status: 500 });
  }
  if (!banner) return NextResponse.json({ error: "Banner not found." }, { status: 404 });

  const { error: deleteError } = await supabase
    .from("hero_banners")
    .delete()
    .eq("banner_id", bannerId);
  if (deleteError) {
    console.error("Unable to remove banner metadata:", deleteError);
    return NextResponse.json({ error: "Unable to remove the banner." }, { status: 500 });
  }

  try {
    await removeImage((banner as { storage_path: string }).storage_path);
  } catch (error) {
    console.error("Banner removed, but its storage object could not be deleted:", error);
    return NextResponse.json(
      { error: "Banner was removed, but its image could not be cleaned up." },
      { status: 500 },
    );
  }
  return NextResponse.json({ deleted: true });
}
