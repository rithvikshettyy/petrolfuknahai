-- Ride thumbnails. Run in the Supabase SQL Editor AFTER supabase-admin.sql (needs public.is_admin()).
-- Adds a thumbnail + orientation to rides and a public bucket that only admins can write to.
begin;

alter table public.rides add column if not exists thumbnail_url text;
alter table public.rides add column if not exists thumbnail_orientation text not null default 'horizontal';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'rides_thumbnail_orientation_check') then
    alter table public.rides add constraint rides_thumbnail_orientation_check
      check (thumbnail_orientation in ('horizontal', 'vertical'));
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ride-thumbnails', 'ride-thumbnails', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='pfh_ride_thumbs_public_select') then
    create policy pfh_ride_thumbs_public_select on storage.objects for select to anon, authenticated
    using (bucket_id = 'ride-thumbnails');
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='pfh_ride_thumbs_admin_insert') then
    create policy pfh_ride_thumbs_admin_insert on storage.objects for insert to authenticated
    with check (bucket_id = 'ride-thumbnails' and (select public.is_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='pfh_ride_thumbs_admin_delete') then
    create policy pfh_ride_thumbs_admin_delete on storage.objects for delete to authenticated
    using (bucket_id = 'ride-thumbnails' and (select public.is_admin()));
  end if;
end $$;

-- Tell the API about the new columns straight away.
notify pgrst, 'reload schema';

commit;
