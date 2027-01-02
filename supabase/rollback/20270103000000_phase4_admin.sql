-- Undoes Phase 4. Hidden products become visible again; courier details and admin notes are lost.
begin;
drop trigger if exists guard_hidden_products on public.orders;
drop trigger if exists guard_product_delete on public.products;
drop function if exists public.guard_hidden_products();
drop function if exists public.guard_product_delete();
drop policy if exists "public_read_products" on public.products;
create policy "public_read_products" on public.products for select to anon, authenticated using (true);
alter table public.products drop column if exists is_visible;
alter table public.orders drop column if exists courier_name;
alter table public.orders drop column if exists tracking_number;
drop table if exists public.order_admin_notes;
commit;
