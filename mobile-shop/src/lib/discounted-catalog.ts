import type { Brand, CatalogProduct, Variant } from "@/components/home/all-mobiles";

export function discountRate(variant?: Variant) {
  const mrp = variant?.mrp_price;
  if (!variant || mrp == null || !Number.isFinite(mrp) || !Number.isFinite(variant.price)
    || variant.price <= 0 || mrp <= variant.price) return 0;
  return (mrp - variant.price) / mrp;
}

type DiscountedVariant = Variant & { mrp_price: number };

export function isDiscountedVariant(variant: Variant): variant is DiscountedVariant {
  return variant.is_active !== false && discountRate(variant) > 0;
}

export function selectDiscountedMobiles(
  brands: Brand[],
  sort = "",
  matchesVariant: (variant: DiscountedVariant) => boolean = () => true,
) {
  function compare(a: DiscountedVariant, b: DiscountedVariant) {
    if (sort === "low") return a.price - b.price;
    if (sort === "high") return b.price - a.price;
    if (sort === "savings") return (b.mrp_price - b.price) - (a.mrp_price - a.price);
    return discountRate(b) - discountRate(a);
  }

  return brands.flatMap((brand) => brand.products.flatMap((model) => {
    if (model.is_active === false) return [];
    const variant = model.product_variants.filter(isDiscountedVariant).filter(matchesVariant).sort(compare)[0];
    if (!variant) return [];
    const product: CatalogProduct = { ...model, brand_name: brand.brand_name };
    return [{ product, variant }];
  })).sort((a, b) => compare(a.variant, b.variant));
}
