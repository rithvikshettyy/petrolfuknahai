-- PFH follows. Run in the Supabase SQL Editor AFTER supabase-community.sql.
-- Riders can follow each other. Each rider can only add or remove their own follows.
-- Also replaces public.community_riders so it returns follower counts.
begin;

create table if not exists public.follows (
  follower_id uuid not null references auth.users (id) on delete cascade,
  following_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_not_self check (follower_id <> following_id)
);

create index if not exists follows_following_id_idx on public.follows (following_id);

alter table public.follows enable row level security;

drop policy if exists pfh_follows_select_own on public.follows;
create policy pfh_follows_select_own on public.follows for select to authenticated
  using (follower_id = (select auth.uid()) or following_id = (select auth.uid()));

drop policy if exists pfh_follows_insert_own on public.follows;
create policy pfh_follows_insert_own on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid()));

drop policy if exists pfh_follows_delete_own on public.follows;
create policy pfh_follows_delete_own on public.follows for delete to authenticated
  using (follower_id = (select auth.uid()));

revoke all on public.follows from anon;
grant select, insert, delete on public.follows to authenticated;

-- The return type changes, so the old function has to be dropped first.
drop function if exists public.community_riders(text);

create function public.community_riders(p_username text default null)
returns table (
  id uuid,
  username text,
  full_name text,
  city text,
  bike_name text,
  bike_cc integer,
  bio text,
  avatar_url text,
  bike_photo_url text,
  joined_at timestamptz,
  followers bigint,
  following bigint,
  followed_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id,
    u.raw_user_meta_data->>'username',
    u.raw_user_meta_data->>'full_name',
    u.raw_user_meta_data->>'city',
    u.raw_user_meta_data->>'bike_name',
    case when u.raw_user_meta_data->>'bike_cc' ~ '^[0-9]{1,5}$' then (u.raw_user_meta_data->>'bike_cc')::integer end,
    left(u.raw_user_meta_data->>'bio', 500),
    u.raw_user_meta_data->>'avatar_url',
    u.raw_user_meta_data->>'bike_photo_url',
    u.created_at,
    (select count(*) from public.follows f where f.following_id = u.id),
    (select count(*) from public.follows f where f.follower_id = u.id),
    exists (select 1 from public.follows f where f.follower_id = (select auth.uid()) and f.following_id = u.id)
  from auth.users u
  where (select auth.uid()) is not null                 -- signed-in riders only
    and u.email_confirmed_at is not null                -- confirmed accounts only
    and u.deleted_at is null
    and coalesce(u.raw_user_meta_data->>'hide_from_community', 'false') <> 'true'
    and coalesce(u.raw_user_meta_data->>'username', '') <> ''
    and (p_username is null or lower(u.raw_user_meta_data->>'username') = lower(p_username))
  order by u.created_at desc
  limit 500;
$$;

revoke all on function public.community_riders(text) from public, anon;
grant execute on function public.community_riders(text) to authenticated;

notify pgrst, 'reload schema';

commit;
