alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.brands to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.product_variants to anon, authenticated;

drop policy if exists "Public brands can be read" on public.brands;
create policy "Public brands can be read"
on public.brands
for select
to anon, authenticated
using (true);

drop policy if exists "Public active products can be read" on public.products;
create policy "Public active products can be read"
on public.products
for select
to anon, authenticated
using (is_active = true);

drop policy if exists "Public active variants can be read" on public.product_variants;
create policy "Public active variants can be read"
on public.product_variants
for select
to anon, authenticated
using (is_active = true);

insert into storage.buckets (id, name, public)
values ('brand-assets', 'brand-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "Public brand logos can be read" on storage.objects;
create policy "Public brand logos can be read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'brand-assets');
