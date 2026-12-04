-- PFH unique usernames. Run in the Supabase SQL Editor.
-- Usernames live in each rider's auth metadata, which has no unique constraint.
-- This keeps a claim table with a case-insensitive unique index, filled by a trigger on every
-- signup and every username change, so two riders can never hold the same username
-- ("Thane_Rider" and "thane_rider" count as the same).
begin;

create table if not exists public.usernames (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  claimed_at timestamptz not null default now()
);
create unique index if not exists usernames_lower_key on public.usernames (lower(username));

-- Only the functions below touch this table.
alter table public.usernames enable row level security;
revoke all on public.usernames from anon, authenticated;

-- Existing riders: the earliest account keeps a shared name. See the query at the bottom for clashes.
insert into public.usernames (user_id, username)
select distinct on (lower(btrim(u.raw_user_meta_data->>'username'))) u.id, btrim(u.raw_user_meta_data->>'username')
from auth.users u
where nullif(btrim(u.raw_user_meta_data->>'username'), '') is not null
order by lower(btrim(u.raw_user_meta_data->>'username')), u.created_at
on conflict do nothing;

create or replace function public.claim_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := nullif(btrim(new.raw_user_meta_data->>'username'), '');
begin
  -- Saving other profile fields never trips over an unchanged (even legacy) username.
  if tg_op = 'UPDATE' and wanted is not distinct from nullif(btrim(old.raw_user_meta_data->>'username'), '') then
    return new;
  end if;
  if wanted is null then
    delete from public.usernames where user_id = new.id;
    return new;
  end if;
  if wanted !~ '^[A-Za-z0-9_]{3,30}$' then
    raise exception 'Usernames are 3-30 letters, numbers or underscores.' using errcode = '22023';
  end if;
  if exists (select 1 from public.usernames where lower(username) = lower(wanted) and user_id <> new.id) then
    raise exception 'That username is already taken.' using errcode = '23505';
  end if;
  -- The unique index is the final guard if two riders claim the same name at the same moment.
  insert into public.usernames (user_id, username) values (new.id, wanted)
  on conflict (user_id) do update set username = excluded.username, claimed_at = now();
  return new;
end;
$$;

drop trigger if exists pfh_claim_username on auth.users;
create trigger pfh_claim_username
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function public.claim_username();

-- Lets the signup and profile forms say "taken" before submitting.
-- Your own current username counts as available to you.
create or replace function public.username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(p_username, '') ~ '^[A-Za-z0-9_]{3,30}$'
    and not exists (
      select 1 from public.usernames u
      where lower(u.username) = lower(p_username)
        and u.user_id is distinct from (select auth.uid())
    );
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;
revoke all on function public.claim_username() from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;

-- Optional: riders who currently share a username with someone else (the later accounts lost it).
-- Ask them to pick a new one; until they do, their profile keeps working.
-- select u.email, u.raw_user_meta_data->>'username' as username, u.created_at
-- from auth.users u
-- where nullif(btrim(u.raw_user_meta_data->>'username'), '') is not null
--   and not exists (select 1 from public.usernames n where n.user_id = u.id)
-- order by 2, 3;
