-- PFH admin access. Run in the Supabase SQL Editor AFTER supabase-setup.sql (which creates public.rides).
-- The /admin page only hides buttons; these policies are what actually stop non-admins changing rides.
begin;

-- Who is an admin. Add rows by hand (see the bottom of this file); there is no way to do it from the website.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- security definer so it can read public.admins, which riders cannot read directly.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Admins can see every ride (drafts, past, cancelled) and create, edit and delete them.
-- Everyone else keeps the existing read-only access to upcoming rides.
alter table public.rides enable row level security;
grant select, insert, update, delete on public.rides to authenticated;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rides' and policyname='pfh_admin_rides_select') then
    create policy pfh_admin_rides_select on public.rides for select to authenticated using ((select public.is_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rides' and policyname='pfh_admin_rides_insert') then
    create policy pfh_admin_rides_insert on public.rides for insert to authenticated with check ((select public.is_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rides' and policyname='pfh_admin_rides_update') then
    create policy pfh_admin_rides_update on public.rides for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rides' and policyname='pfh_admin_rides_delete') then
    create policy pfh_admin_rides_delete on public.rides for delete to authenticated using ((select public.is_admin()));
  end if;
end $$;

commit;

-- Make the PFH crew admins. Each person must have signed up on the site first.
-- Fill in the email each one signed up with, then run this block on its own.
-- insert into public.admins (user_id)
-- select id from auth.users where email in (
--   'EMAIL_HERE',  -- Aaditya Naik
--   'EMAIL_HERE',  -- Saif Shaikh
--   'EMAIL_HERE',  -- Chinmay
--   'EMAIL_HERE',  -- Abhishek Yadav
--   'EMAIL_HERE'   -- Nimish Bandal
-- )
-- on conflict do nothing;
--
-- Check who is an admin:
-- select u.email, a.added_at from public.admins a join auth.users u on u.id = a.user_id;
