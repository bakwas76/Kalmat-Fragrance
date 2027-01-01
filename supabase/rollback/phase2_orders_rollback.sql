-- Redeploy the previous place-order function first. The stock_deducted column is kept (no data loss).
begin;
drop trigger if exists sync_order_stock on public.orders;
drop function if exists public.sync_order_stock();
drop function if exists public.place_order(jsonb);
drop policy if exists admin_read_receipts on storage.objects;
update storage.buckets set public = true where id = 'payment-receipts';
commit;
