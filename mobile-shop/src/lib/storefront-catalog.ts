import type { Brand } from "@/components/home/all-mobiles";
import { createClient } from "@/lib/supabase/client";

const CACHE_MS = 60_000;
let cached: { at: number; promise: Promise<Brand[]> } | null = null;

export function loadStorefrontCatalog(): Promise<Brand[]> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.promise;
  const promise = fetchCatalog();
  cached = { at: Date.now(), promise };
  promise.catch(() => {
    if (cached?.promise === promise) cached = null;
  });
  return promise;
}

async function fetchCatalog(): Promise<Brand[]> {
  const supabase = createClient();
  const { data, error } = await supabase
   .from("brands")
   .select(`
     brand_id,
     brand_name,
     logo_url,
     products (
       product_id,
       product_name,
       slug,
       is_active,
       product_variants (
         variant_id,
         color,
         ram_gb,
         storage_gb,
         price,
         mrp_price,
         image_url,
         stock_quantity,
         is_active
       )
     )
   `)
   .order("brand_name");
  if (error) throw error;
  return (data as Brand[]) ?? [];
}
