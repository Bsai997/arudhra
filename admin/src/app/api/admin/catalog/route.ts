import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import {
  getAssetPathFromPublicUrl,
  removeImage,
  uploadImage,
  validateImage,
} from "@/lib/image-storage";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

type BrandRow = { brand_id: number; brand_name: string; logo_url: string | null };
type ProductRow = {
  product_id: number;
  brand_id: number;
  product_name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};
type VariantRow = {
  variant_id: number;
  product_id: number;
  sku: string;
  ram_gb: number;
  storage_gb: number;
  color: string;
  price: number;
  mrp_price: number | null;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
};
type CatalogForm = {
  productId?: number;
  variantId?: number;
  brandId: number;
  productName: string;
  slug: string;
  description: string;
  sku: string;
  ramGb: number;
  storageGb: number;
  color: string;
  price: number;
  mrpPrice: number;
  stockQuantity: number;
};

function isValidForm(value: unknown): value is CatalogForm {
  if (!value || typeof value !== "object") return false;
  const form = value as Partial<CatalogForm>;
  return (
    Number.isSafeInteger(form.brandId) &&
    Number(form.brandId) > 0 &&
    typeof form.productName === "string" &&
    form.productName.trim().length > 0 &&
    typeof form.slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) &&
    typeof form.description === "string" &&
    typeof form.sku === "string" &&
    form.sku.trim().length > 0 &&
    Number.isSafeInteger(form.ramGb) &&
    Number(form.ramGb) > 0 &&
    Number.isSafeInteger(form.storageGb) &&
    Number(form.storageGb) > 0 &&
    typeof form.color === "string" &&
    form.color.trim().length > 0 &&
    typeof form.price === "number" &&
    Number.isFinite(form.price) &&
    form.price >= 0 &&
    typeof form.mrpPrice === "number" &&
    Number.isFinite(form.mrpPrice) &&
    form.mrpPrice >= form.price &&
    Number.isSafeInteger(form.stockQuantity) &&
    Number(form.stockQuantity) >= 0 &&
    (form.productId === undefined || (Number.isSafeInteger(form.productId) && form.productId > 0)) &&
    (form.variantId === undefined ||
      (Number.isSafeInteger(form.variantId) && form.variantId > 0 && form.productId !== undefined))
  );
}

export async function GET() {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const supabase = createAdminSupabaseClient();
  const [brandResult, productResult, variantResult] = await Promise.all([
    supabase.from("brands").select("brand_id, brand_name, logo_url").order("brand_name"),
    supabase
      .from("products")
      .select("product_id, brand_id, product_name, slug, description, is_active")
      .order("product_name"),
    supabase
      .from("product_variants")
      .select("variant_id, product_id, sku, ram_gb, storage_gb, color, price, mrp_price, stock_quantity, image_url, is_active")
      .order("variant_id"),
  ]);
  if (brandResult.error || productResult.error || variantResult.error) {
    console.error("Unable to load catalog:", brandResult.error, productResult.error, variantResult.error);
    return NextResponse.json({ error: "Unable to load the catalog." }, { status: 500 });
  }

  return NextResponse.json({
    brands: (brandResult.data ?? []) as BrandRow[],
    products: (productResult.data ?? []) as ProductRow[],
    variants: (variantResult.data ?? []) as VariantRow[],
  });
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const formData = await request.formData();
  const rawData = formData.get("data");
  let submitted: unknown;
  try {
    if (typeof rawData !== "string") throw new Error("Missing catalog form data.");
    submitted = JSON.parse(rawData);
  } catch {
    return NextResponse.json({ error: "Invalid catalog form data." }, { status: 400 });
  }
  if (!isValidForm(submitted)) {
    return NextResponse.json({ error: "Complete all required product and variant fields." }, { status: 400 });
  }
  const image = formData.get("image");
  if (image !== null && image !== "" && !validateImage(image)) {
    return NextResponse.json(
      { error: "Choose a JPG, PNG, WebP, or AVIF image under 8 MB." },
      { status: 400 },
    );
  }

  const supabase = createAdminSupabaseClient();
  let uploadedPath: string | null = null;
  let newProductId: number | null = null;
  try {
    const existingVariant = submitted.variantId
      ? await supabase
          .from("product_variants")
          .select("image_url")
          .eq("variant_id", submitted.variantId)
          .eq("product_id", submitted.productId!)
          .maybeSingle()
      : null;
    if (existingVariant?.error) throw existingVariant.error;
    if (submitted.variantId && !existingVariant?.data) {
      return NextResponse.json({ error: "Variant not found." }, { status: 404 });
    }

    let uploadedUrl: string | undefined;
    if (image instanceof File) {
      const uploaded = await uploadImage(image, "products");
      uploadedPath = uploaded.path;
      uploadedUrl = uploaded.url;
    }

    const productValues = {
      brand_id: submitted.brandId,
      product_name: submitted.productName.trim(),
      slug: submitted.slug,
      description: submitted.description.trim() || null,
      is_active: true,
      updated_at: new Date().toISOString(),
    };
    let productId = submitted.productId;
    if (productId) {
      const { error } = await supabase
        .from("products")
        .update(productValues)
        .eq("product_id", productId);
      if (error) throw error;
    } else {
      const { data, error } = await supabase
        .from("products")
        .insert(productValues)
        .select("product_id")
        .single();
      if (error) throw error;
      productId = (data as { product_id: number }).product_id;
      newProductId = productId;
    }

    const variantValues = {
      product_id: productId,
      sku: submitted.sku.trim(),
      ram_gb: submitted.ramGb,
      storage_gb: submitted.storageGb,
      color: submitted.color.trim(),
      price: submitted.price,
      mrp_price: submitted.mrpPrice,
      stock_quantity: submitted.stockQuantity,
      is_active: true,
      updated_at: new Date().toISOString(),
      ...(uploadedUrl ? { image_url: uploadedUrl } : {}),
    };
    const variantQuery = submitted.variantId
      ? supabase
          .from("product_variants")
          .update(variantValues)
          .eq("variant_id", submitted.variantId)
          .eq("product_id", productId)
      : supabase.from("product_variants").insert(variantValues);
    const { error: variantError } = await variantQuery;
    if (variantError) throw variantError;

    if (uploadedUrl && existingVariant?.data) {
      const previousPath = getAssetPathFromPublicUrl(
        (existingVariant.data as { image_url: string | null }).image_url,
      );
      if (previousPath && previousPath !== uploadedPath) {
        try {
          await removeImage(previousPath);
        } catch (error) {
          console.error("Product saved, but previous image cleanup failed:", error);
        }
      }
    }
    return NextResponse.json({ saved: true, productId }, { status: 201 });
  } catch (error) {
    console.error("Unable to save catalog entry:", error);
    if (uploadedPath) {
      try {
        await removeImage(uploadedPath);
      } catch (cleanupError) {
        console.error("Unable to clean up failed product upload:", cleanupError);
      }
    }
    if (newProductId) {
      const { error: cleanupError } = await supabase
        .from("products")
        .delete()
        .eq("product_id", newProductId);
      if (cleanupError) console.error("Unable to clean up new product after save failure:", cleanupError);
    }
    return NextResponse.json({ error: "Unable to save the product. Check SKU and slug are unique." }, { status: 500 });
  }
}
