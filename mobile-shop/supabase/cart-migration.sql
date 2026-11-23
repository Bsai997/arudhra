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

create or replace function public.ensure_my_cart()
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  result_cart_id bigint;
begin
  if current_user_id is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.profiles (id, full_name, email)
  select
    users.id,
    coalesce(
      users.raw_user_meta_data ->> 'full_name',
      users.raw_user_meta_data ->> 'name',
      'New User'
    ),
    users.email
  from auth.users users
  where users.id = current_user_id
  on conflict (id) do nothing;

  insert into public.carts (user_id)
  values (current_user_id)
  on conflict (user_id) do nothing;

  select cart_id
  into result_cart_id
  from public.carts
  where user_id = current_user_id;

  return result_cart_id;
end;
$$;

revoke all on function public.ensure_my_cart() from public;
grant execute on function public.ensure_my_cart() to authenticated;

