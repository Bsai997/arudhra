alter table public.profiles enable row level security;
alter table public.addresses enable row level security;

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;

drop policy if exists "Users read their profile" on public.profiles;
create policy "Users read their profile"
on public.profiles for select
to authenticated
using (auth.uid() = id);

drop policy if exists "Users update their profile" on public.profiles;
create policy "Users update their profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Users read their addresses" on public.addresses;
create policy "Users read their addresses"
on public.addresses for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users insert their addresses" on public.addresses;
create policy "Users insert their addresses"
on public.addresses for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users update their addresses" on public.addresses;
create policy "Users update their addresses"
on public.addresses for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users delete their addresses" on public.addresses;
create policy "Users delete their addresses"
on public.addresses for delete
to authenticated
using (auth.uid() = user_id);

create unique index if not exists addresses_one_default_per_user
on public.addresses (user_id)
where is_default = true;
