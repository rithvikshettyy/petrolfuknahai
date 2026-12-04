-- PFH community directory. Run in the Supabase SQL Editor.
-- Riders' details live in their private auth metadata, which other riders cannot read.
-- This function shares only the public-safe fields (never email or date of birth) with signed-in riders.
-- Riders who set hide_from_community = true on their profile are left out.
-- supabase-follows.sql replaces this function with one that also returns follower counts.
-- Once that has run, don't run this file again (the return types differ).

create or replace function public.community_riders(p_username text default null)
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
  joined_at timestamptz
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
    u.created_at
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
