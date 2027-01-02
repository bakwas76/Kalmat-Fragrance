-- Phase 5: notification log and editable store settings. Safe to run more than once.
begin;

create table if not exists public.notification_logs (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  channel text not null check (channel in ('email','whatsapp')),
  type text not null,
  recipient text not null,
  status text not null check (status in ('pending','sent','failed','prepared','manually_sent')),
  error text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists notification_logs_order on public.notification_logs(order_id);
alter table public.notification_logs enable row level security;
-- Admin reads everything but may only write WhatsApp rows; email rows come from the server.
drop policy if exists admin_read_notifications on public.notification_logs;
create policy admin_read_notifications on public.notification_logs for select to authenticated using (public.is_admin());
drop policy if exists admin_insert_whatsapp on public.notification_logs;
create policy admin_insert_whatsapp on public.notification_logs for insert to authenticated
  with check (public.is_admin() and channel = 'whatsapp' and status = 'prepared');
drop policy if exists admin_update_whatsapp on public.notification_logs;
create policy admin_update_whatsapp on public.notification_logs for update to authenticated
  using (public.is_admin() and channel = 'whatsapp')
  with check (public.is_admin() and channel = 'whatsapp' and status in ('prepared','manually_sent','failed'));

-- Public: shown on the website. Never put secrets here.
create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'Kalmat Fragrance',
  logo_url text not null default '',
  support_email text not null default 'concierge@kalmatfragrance.com',
  support_phone text not null default '+92 321 9247773',
  whatsapp_number text not null default '923219247773' check (whatsapp_number ~ '^[0-9]{10,15}$'),
  shipping_info text not null default 'Delivery within 3-5 business days in Pakistan',
  payment_account_name text not null default 'Nazeer Ahmed',
  payment_account_number text not null default '03219247773'
);
-- Admin only: where alerts go and which emails are switched off.
create table if not exists public.notification_settings (
  id int primary key default 1 check (id = 1),
  admin_email text not null default 'idpes5504@gmail.com',
  disabled text[] not null default '{}'
);
insert into public.store_settings (id) values (1) on conflict do nothing;
insert into public.notification_settings (id) values (1) on conflict do nothing;

alter table public.store_settings enable row level security;
alter table public.notification_settings enable row level security;
drop policy if exists public_read_store on public.store_settings;
create policy public_read_store on public.store_settings for select to anon, authenticated using (true);
drop policy if exists admin_update_store on public.store_settings;
create policy admin_update_store on public.store_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all_notification_settings on public.notification_settings;
create policy admin_all_notification_settings on public.notification_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

commit;
