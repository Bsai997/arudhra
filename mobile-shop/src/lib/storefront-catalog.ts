import type { Brand } from "@/components/all-mobiles";
import { createClient } from "@/lib/supabase/client";

export async function loadStorefrontCatalog(): Promise<Brand[]> {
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
