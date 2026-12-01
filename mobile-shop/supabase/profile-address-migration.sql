alter table public.profiles enable row level security;
alter table public.addresses enable row level security;

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
revoke insert on public.profiles from authenticated;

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
with check (
  auth.uid() = id
  and (email is null or lower(email) = lower(auth.jwt() ->> 'email'))
);

drop policy if exists "Users insert their profile" on public.profiles;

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

create or replace function public.ensure_current_profile()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_user_email text;
  current_user_metadata jsonb;
  profile_name text;
begin
  if current_user_id is null then
    raise exception 'Authentication is required';
  end if;

  select users.email, users.raw_user_meta_data
  into current_user_email, current_user_metadata
  from auth.users as users
  where users.id = current_user_id;

  if current_user_email is null then
    raise exception 'The authenticated account does not have an email address';
  end if;

  profile_name := coalesce(
    nullif(current_user_metadata ->> 'full_name', ''),
    nullif(current_user_metadata ->> 'name', ''),
    split_part(current_user_email, '@', 1)
  );

  insert into public.profiles (id, full_name, email)
  values (current_user_id, profile_name, current_user_email)
  on conflict (id) do update
  set email = excluded.email,
      updated_at = now();
end;
$$;

revoke all on function public.ensure_current_profile() from public;
grant execute on function public.ensure_current_profile() to authenticated;

create unique index if not exists addresses_one_default_per_user
on public.addresses (user_id)
where is_default = true;
