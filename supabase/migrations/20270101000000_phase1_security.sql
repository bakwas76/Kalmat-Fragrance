-- Phase 1 security fixes. Safe to run more than once. No data is changed or deleted.
begin;

-- 1. A signed-in user could set is_admin=true on their own profile.
create or replace function public.guard_profile_admin() returns trigger
language plpgsql set search_path = public as $$
begin
  -- auth.uid() is null for the signup trigger, service role and the SQL editor.
  if auth.uid() is not null and not public.is_admin() then
    if (tg_op = 'INSERT' and new.is_admin)
       or (tg_op = 'UPDATE' and new.is_admin is distinct from old.is_admin) then
      raise exception 'Only an admin can change admin access' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_profile_admin on public.profiles;
create trigger guard_profile_admin before insert or update on public.profiles
  for each row execute function public.guard_profile_admin();

alter function public.is_admin() set search_path = public;
alter function public.handle_new_user() set search_path = public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.refresh_product_review_stats() from public, anon, authenticated;

-- 2. Orders are created by the place-order function (service role) only.
drop policy if exists anyone_insert_orders on public.orders;

-- 3. Storage: drop every write policy (and receipt listing), then recreate tight ones.
do $$
declare p record;
begin
  for p in select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (cmd <> 'SELECT' or policyname = 'public_read_payment_receipts')
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy admin_write_site_images on storage.objects for all to authenticated
  using (bucket_id in ('product-images','category-images','hero-images') and public.is_admin())
  with check (bucket_id in ('product-images','category-images','hero-images') and public.is_admin());

create policy own_folder_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','review-images') and (storage.foldername(name))[1] = auth.uid()::text);
create policy own_avatar_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists own_avatar_select on storage.objects;
create policy own_avatar_select on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Guests upload receipts at checkout, so anon may insert into this bucket only.
create policy receipt_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'payment-receipts');
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif']
  where id = 'payment-receipts';

-- 4. Banner and product gallery were writable by any signed-in user.
do $$
declare p record;
begin
  for p in select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('announcement_banner','product_images') and cmd <> 'SELECT'
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;
create policy admin_write_banner on public.announcement_banner for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy admin_write_product_images on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 5. Reviews: unapproved ones (with emails) were public, and users could self-approve.
drop policy if exists public_read_reviews on public.product_reviews;
create policy public_read_reviews on public.product_reviews for select to anon, authenticated
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());
drop policy if exists auth_insert_review on public.product_reviews;
create policy auth_insert_review on public.product_reviews for insert to authenticated
  with check (public.is_admin() or (user_id = auth.uid() and status = 'pending'));

commit;
