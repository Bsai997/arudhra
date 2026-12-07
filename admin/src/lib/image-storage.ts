import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const ASSET_BUCKET = "storefront-assets";
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

export function validateImage(file: FormDataEntryValue | null): file is File {
  return (
    file instanceof File &&
    allowedTypes.has(file.type) &&
    file.size > 0 &&
    file.size <= MAX_IMAGE_BYTES
  );
}

export async function uploadImage(file: File, folder: string) {
  const extension = allowedTypes.get(file.type);
  if (!extension) throw new Error("Unsupported image format.");

  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.storage
    .from(ASSET_BUCKET)
    .upload(path, new Uint8Array(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });
  if (error) throw error;

  const { data } = supabase.storage.from(ASSET_BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

export async function removeImage(path: string) {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.storage.from(ASSET_BUCKET).remove([path]);
  if (error) throw error;
}

export function getAssetPathFromPublicUrl(url: string | null | undefined) {
  const marker = `/storage/v1/object/public/${ASSET_BUCKET}/`;
  const index = url?.indexOf(marker) ?? -1;
  return index < 0 ? null : url!.slice(index + marker.length);
}
