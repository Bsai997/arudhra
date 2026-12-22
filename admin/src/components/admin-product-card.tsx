import Link from "next/link";
import type { AdminProduct, AdminVariant } from "./admin-area-provider";

export type ManagedProduct = AdminProduct & { brandName: string; variants: AdminVariant[] };
export const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function discountRate(variant: AdminVariant) {
  const mrp = variant.mrp_price;
  return mrp != null && Number.isFinite(mrp) && Number.isFinite(variant.price) && variant.price > 0 && mrp > variant.price
    ? (mrp - variant.price) / mrp : 0;
}

export function defaultVariant(product: ManagedProduct) {
  return product.variants.find((variant) => variant.is_active && variant.stock_quantity > 0)
    ?? product.variants.find((variant) => variant.is_active) ?? product.variants[0];
}

export function AdminProductCard({ product, variant, onEdit, onAddVariant }: {
  product: ManagedProduct;
  variant?: AdminVariant;
  onEdit: (product: ManagedProduct, variant: AdminVariant) => void;
  onAddVariant: (product: ManagedProduct) => void;
}) {
  const href = `/dashboard/products/${encodeURIComponent(product.slug)}`;
  const mrp = variant?.mrp_price;
  return (
    <article className="admin-product-card group flex min-w-0 shrink-0 snap-start flex-col rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm hover:shadow-md">
      <Link href={href} aria-label={`View ${product.product_name} details`} className="block h-28 overflow-hidden rounded-xl bg-[#FDF1E9] p-2 sm:h-32">
        {variant?.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={variant.image_url} alt="" loading="lazy" className="h-full w-full object-contain" />
        ) : <span className="grid h-full place-items-center text-xs text-orange-800">Image not added</span>}
      </Link>
      <h3 className="mt-2 line-clamp-2 min-h-[2lh] text-sm font-semibold leading-tight sm:text-base"><Link href={href} className="hover:underline">{product.product_name}</Link></h3>
      <p className="mt-1 text-xs text-neutral-600">{variant ? `${variant.ram_gb} GB RAM · ${variant.storage_gb} GB` : "No variants"}</p>
      <div className="mt-auto pt-1">
        {variant ? <div className="card-price">
          <span className="card-price-label">Arudhra&apos;s price</span>
          <div className="card-price-row">
            {mrp != null && discountRate(variant) > 0 && <s className="card-price-mrp">{money.format(mrp)}</s>}
            <strong className="card-price-selling">{money.format(variant.price)}</strong>
          </div>
        </div> : <p className="text-sm font-semibold">Unavailable</p>}
        <div className="mt-2 grid grid-cols-[1fr_auto] gap-1.5">
          {variant ? <button type="button" className="admin-primary" onClick={() => onEdit(product, variant)}>Edit</button> : <Link className="admin-primary" href={href}>Details</Link>}
          <button type="button" className="admin-outline" onClick={() => onAddVariant(product)} aria-label={`Add variant to ${product.product_name}`}>+ Variant</button>
        </div>
        <p className={product.is_active && variant?.is_active && variant.stock_quantity > 0 ? "mt-1 text-xs text-green-800" : "mt-1 text-xs text-neutral-600"}>
          {!product.is_active || (variant && !variant.is_active) ? "Inactive" : variant && variant.stock_quantity > 0 ? "In stock" : "Out of stock"}
        </p>
      </div>
    </article>
  );
}
