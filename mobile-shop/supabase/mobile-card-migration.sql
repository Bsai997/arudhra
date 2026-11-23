alter table public.product_variants
  add column if not exists image_url text,
  add column if not exists mrp_price numeric check (mrp_price >= 0);

update public.product_variants
set mrp_price = price
where mrp_price is null;

alter table public.product_variants
  drop constraint if exists product_variants_mrp_price_check,
  add constraint product_variants_mrp_price_check
  check (mrp_price is null or mrp_price >= price);
