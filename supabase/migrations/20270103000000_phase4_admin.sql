-- Phase 4: hide products, protect ordered products, courier details, private admin notes. Safe to run more than once.
begin;

alter table public.products add column if not exists is_visible boolean not null default true;
drop policy if exists "public_read_products" on public.products;
create policy "public_read_products" on public.products
  for select to anon, authenticated using (is_visible or public.is_admin());

create or replace function public.guard_hidden_products() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from jsonb_array_elements(new.items) i
             join products p on p.id = (i->>'product_id')::uuid where not p.is_visible) then
    raise exception 'A product in your bag is no longer available';
  end if;
  return new;
end $$;
drop trigger if exists guard_hidden_products on public.orders;
create trigger guard_hidden_products before insert on public.orders
  for each row execute function public.guard_hidden_products();

create or replace function public.guard_product_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from orders where items @> jsonb_build_array(jsonb_build_object('product_id', old.id))) then
    raise exception 'This product is part of past orders. Hide it instead of deleting it.';
  end if;
  return old;
end $$;
drop trigger if exists guard_product_delete on public.products;
create trigger guard_product_delete before delete on public.products
  for each row execute function public.guard_product_delete();

alter table public.orders add column if not exists courier_name text;
alter table public.orders add column if not exists tracking_number text;

-- A separate table because customers can read their own order rows.
create table if not exists public.order_admin_notes (
  order_id uuid primary key references public.orders(id) on delete cascade,
  note text not null check (length(note) <= 2000),
  updated_at timestamptz not null default now()
);
alter table public.order_admin_notes enable row level security;
drop policy if exists admin_all_order_notes on public.order_admin_notes;
create policy admin_all_order_notes on public.order_admin_notes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke execute on function public.guard_hidden_products(), public.guard_product_delete() from public, anon, authenticated;

commit;
