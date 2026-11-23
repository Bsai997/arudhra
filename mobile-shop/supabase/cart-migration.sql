create unique index if not exists cart_items_cart_variant_unique
on public.cart_items (cart_id, variant_id);

alter table public.carts enable row level security;
alter table public.cart_items enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.carts to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant usage, select on sequence public.carts_cart_id_seq to authenticated;
grant usage, select on sequence public.cart_items_cart_item_id_seq to authenticated;

drop policy if exists "Users read their cart" on public.carts;
create policy "Users read their cart"
on public.carts for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users create their cart" on public.carts;
create policy "Users create their cart"
on public.carts for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users update their cart" on public.carts;
create policy "Users update their cart"
on public.carts for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users read their cart items" on public.cart_items;
create policy "Users read their cart items"
on public.cart_items for select
to authenticated
using (
  exists (
    select 1 from public.carts
    where carts.cart_id = cart_items.cart_id
      and carts.user_id = auth.uid()
  )
);

drop policy if exists "Users insert cart items" on public.cart_items;
create policy "Users insert cart items"
on public.cart_items for insert
to authenticated
with check (
  exists (
    select 1 from public.carts
    where carts.cart_id = cart_items.cart_id
      and carts.user_id = auth.uid()
  )
);

drop policy if exists "Users update cart items" on public.cart_items;
create policy "Users update cart items"
on public.cart_items for update
to authenticated
using (
  exists (
    select 1 from public.carts
    where carts.cart_id = cart_items.cart_id
      and carts.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.carts
    where carts.cart_id = cart_items.cart_id
      and carts.user_id = auth.uid()
  )
);

drop policy if exists "Users delete cart items" on public.cart_items;
create policy "Users delete cart items"
on public.cart_items for delete
to authenticated
using (
  exists (
    select 1 from public.carts
    where carts.cart_id = cart_items.cart_id
      and carts.user_id = auth.uid()
  )
);

