-- Optional setup. Review in your own Supabase project before running.
-- Existing profiles tables/triggers/policies are intentionally left unchanged.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rider-avatars', 'rider-avatars', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='pfh_avatar_owner_insert') then
    create policy pfh_avatar_owner_insert on storage.objects for insert to authenticated
    with check (bucket_id='rider-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='pfh_avatar_public_select') then
    create policy pfh_avatar_public_select on storage.objects for select to anon, authenticated
    using (bucket_id='rider-avatars');
  end if;
end $$;

-- Only needed if the project has no rides table. Existing tables are preserved.
create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  location text,
  date timestamptz,
  status text not null default 'upcoming',
  registration_url text,
  created_at timestamptz not null default now()
);

-- Apply the read policy only when the expected status column exists.
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='rides' and column_name='status') then
    alter table public.rides enable row level security;
    grant select on public.rides to anon, authenticated;
    if not exists (select 1 from pg_policies where schemaname='public' and tablename='rides' and policyname='pfh_upcoming_rides_read') then
      create policy pfh_upcoming_rides_read on public.rides for select to anon, authenticated using (status='upcoming');
    end if;
  end if;
end $$;

commit;
