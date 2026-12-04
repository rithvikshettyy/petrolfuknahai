-- PFH follower lists on rider profiles. Run in the Supabase SQL Editor AFTER supabase-follows.sql.
-- Riders can only read their own rows in public.follows. This function lets signed-in riders see
-- who follows a rider and who that rider follows, limited to riders who are visible in the
-- community (confirmed, have a username, not hidden). Hidden riders are never listed.
create or replace function public.rider_follows(p_rider uuid)
returns table (rider_id uuid, kind text, followed_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select other.id,
         case when f.following_id = p_rider then 'follower' else 'following' end,
         f.created_at
  from public.follows f
  join auth.users other
    on other.id = case when f.following_id = p_rider then f.follower_id else f.following_id end
  where (select auth.uid()) is not null                 -- signed-in riders only
    and (f.following_id = p_rider or f.follower_id = p_rider)
    and other.email_confirmed_at is not null
    and other.deleted_at is null
    and coalesce(other.raw_user_meta_data->>'hide_from_community', 'false') <> 'true'
    and coalesce(other.raw_user_meta_data->>'username', '') <> ''
  order by f.created_at desc
  limit 1000;
$$;

revoke all on function public.rider_follows(uuid) from public, anon;
grant execute on function public.rider_follows(uuid) to authenticated;

notify pgrst, 'reload schema';
