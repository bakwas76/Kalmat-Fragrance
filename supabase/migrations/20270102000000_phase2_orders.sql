-- Phase 2: prices, stock and coupons are decided here, never by the browser. Safe to run more than once.
begin;

-- null = order placed before this migration (stock was never taken), true = taken, false = returned.
alter table public.orders add column if not exists stock_deducted boolean;

create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_no text := p->>'order_number';
  v_name text := btrim(coalesce(p->>'customer_name',''));
  v_email text := lower(btrim(coalesce(p->>'email','')));
  v_phone text := btrim(coalesce(p->>'phone',''));
  v_method text := p->>'payment_method';
  v_receipt text := nullif(p->>'payment_receipt_url','');
  v_code text := nullif(upper(btrim(coalesce(p->>'coupon_code',''))),'');
  v_ship_to jsonb := p->'shipping_address';
  v_bill_to jsonb := p->'billing_address';
  v_order orders; v_prod products; v_var product_variants; v_coupon coupons;
  v_item record; v_items jsonb := '[]';
  v_qty int; v_price numeric;
  v_sub numeric := 0; v_disc numeric := 0; v_after numeric; v_shipping numeric; v_total numeric;
begin
  if coalesce(v_no,'') !~ '^KLM-[A-Z0-9]{5,16}$' then raise exception 'Invalid order number'; end if;
  if length(v_name) not between 2 and 100 then raise exception 'Please enter your full name'; end if;
  if length(v_email) > 200 or v_email !~ '^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$' then raise exception 'Please enter a valid email'; end if;
  if v_phone !~ '^\+?[0-9 ()-]{7,20}$' then raise exception 'Please enter a valid phone number'; end if;
  if v_method is null or v_method not in ('cod','manual') then raise exception 'Choose a payment method'; end if;
  if v_method = 'manual' and v_receipt is null then raise exception 'Please upload your payment receipt'; end if;
  if jsonb_typeof(v_ship_to) is distinct from 'object' or jsonb_typeof(v_bill_to) is distinct from 'object'
     or coalesce(v_ship_to->>'address_line','') = '' or coalesce(v_ship_to->>'city','') = ''
     or length(v_ship_to::text) > 1500 or length(v_bill_to::text) > 1500 then
    raise exception 'Please check your address';
  end if;
  if length(coalesce(p->>'notes','')) > 1000 then raise exception 'Order notes are too long'; end if;
  if jsonb_typeof(p->'items') is distinct from 'array' or jsonb_array_length(p->'items') not between 1 and 30 then
    raise exception 'Your bag is empty or too large';
  end if;

  -- A retry of the same checkout returns the first order instead of creating another.
  perform pg_advisory_xact_lock(hashtext(v_no));
  select * into v_order from orders where order_number = v_no;
  if found then
    if lower(v_order.email) = v_email and abs(v_order.total - coalesce((p->>'total')::numeric, -1)) < 0.01 then
      return jsonb_build_object('order', to_jsonb(v_order), 'duplicate', true);
    end if;
    raise exception 'This order was already placed. Please refresh the page.';
  end if;

  if (select count(*) from orders where created_at > now() - interval '10 minutes'
      and (lower(email) = v_email or phone = v_phone)) >= 5 then
    raise exception 'Too many orders in a short time. Please try again later.';
  end if;

  for v_item in
    select * from jsonb_to_recordset(p->'items') as x(product_id uuid, variant_id uuid, quantity numeric)
    order by product_id, variant_id
  loop
    if v_item.quantity is null or v_item.quantity <> trunc(v_item.quantity) or v_item.quantity not between 1 and 50 then
      raise exception 'Invalid quantity';
    end if;
    v_qty := v_item.quantity;
    select * into v_prod from products where id = v_item.product_id;
    if not found then raise exception 'A product in your bag is no longer available'; end if;

    v_var := null;
    if v_item.variant_id is not null then
      update product_variants set stock = stock - v_qty
        where id = v_item.variant_id and product_id = v_prod.id and stock >= v_qty returning * into v_var;
      if not found then raise exception '% does not have enough stock', v_prod.name; end if;
    else
      update products set stock = stock - v_qty where id = v_prod.id and stock >= v_qty;
      if not found then raise exception '% does not have enough stock', v_prod.name; end if;
    end if;

    v_price := coalesce(v_var.price, v_prod.price);
    v_sub := v_sub + v_price * v_qty;
    v_items := v_items || jsonb_build_object(
      'product_id', v_prod.id, 'name', v_prod.name, 'slug', v_prod.slug, 'price', v_price, 'quantity', v_qty,
      'bottle_shape', v_prod.bottle_shape, 'bottle_glass', v_prod.bottle_glass,
      'bottle_cap', v_prod.bottle_cap, 'bottle_label', v_prod.bottle_label,
      'volume_ml', coalesce(v_var.volume_ml, v_prod.volume_ml), 'image_url', v_prod.image_url,
      'variant_id', v_var.id, 'variant_label', v_var.size_label);
  end loop;

  if v_code is not null then
    select * into v_coupon from coupons where upper(code) = v_code and active
      and (expires_at is null or expires_at > now()) for update;
    if not found or (v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit) then
      raise exception 'This coupon is no longer valid. Remove it from your bag.';
    end if;
    if v_sub >= v_coupon.min_order then
      if v_coupon.type = 'percent' then
        v_disc := v_sub * v_coupon.value / 100;
        if coalesce(v_coupon.max_discount,0) > 0 then v_disc := least(v_disc, v_coupon.max_discount); end if;
      else
        v_disc := v_coupon.value;
      end if;
      v_disc := least(v_disc, v_sub);
      update coupons set used_count = used_count + 1 where id = v_coupon.id;
    else
      v_code := null;
    end if;
  end if;

  -- Same numbers as SHIPPING_FLAT_RATE, FREE_SHIPPING_THRESHOLD and TAX_RATE (0) in src/lib/constants.ts.
  v_after := v_sub - v_disc;
  v_shipping := case when v_after = 0 or v_after >= 5000 then 0 else 250 end;
  v_total := v_after + v_shipping;
  if abs(v_total - coalesce((p->>'total')::numeric, -1)) >= 0.01 then
    raise exception 'Prices have changed. Please remove the items from your bag and add them again.';
  end if;

  insert into orders (order_number, user_id, customer_name, email, phone, billing_address, shipping_address,
    items, subtotal, discount, shipping_cost, tax, total, payment_method, payment_status, payment_receipt_url,
    order_status, coupon_code, notes, stock_deducted)
  values (v_no, (p->>'user_id')::uuid, v_name, v_email, v_phone, v_bill_to, v_ship_to,
    v_items, v_sub, v_disc, v_shipping, 0, v_total, v_method,
    case when v_method = 'cod' then 'pending' else 'pending_verification' end, v_receipt,
    'confirmed', v_code, nullif(p->>'notes',''), true)
  returning * into v_order;

  return jsonb_build_object('order', to_jsonb(v_order), 'duplicate', false);
end $$;

revoke execute on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;

-- Cancelled, declined or refunded orders give their stock back; reopening takes it again.
create or replace function public.sync_order_stock() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_closed boolean := new.order_status in ('cancelled','declined','refund');
  v_sign int; i record;
begin
  if old.stock_deducted is null or v_closed <> old.stock_deducted then return new; end if;
  v_sign := case when v_closed then 1 else -1 end;
  for i in select * from jsonb_to_recordset(new.items) as x(product_id uuid, variant_id uuid, quantity int) loop
    if i.variant_id is not null then
      update product_variants set stock = stock + v_sign * i.quantity where id = i.variant_id and stock + v_sign * i.quantity >= 0;
      if not found and exists (select 1 from product_variants where id = i.variant_id) then
        raise exception 'Not enough stock to reopen this order';
      end if;
    else
      update products set stock = stock + v_sign * i.quantity where id = i.product_id and stock + v_sign * i.quantity >= 0;
      if not found and exists (select 1 from products where id = i.product_id) then
        raise exception 'Not enough stock to reopen this order';
      end if;
    end if;
  end loop;
  new.stock_deducted := not v_closed;
  return new;
end $$;
revoke execute on function public.sync_order_stock() from public, anon, authenticated;

drop trigger if exists sync_order_stock on public.orders;
create trigger sync_order_stock before update of order_status on public.orders
  for each row execute function public.sync_order_stock();

-- Admin can open receipts through signed links (needed before the bucket is made private).
drop policy if exists admin_read_receipts on storage.objects;
create policy admin_read_receipts on storage.objects for select to authenticated
  using (bucket_id = 'payment-receipts' and public.is_admin());

commit;
