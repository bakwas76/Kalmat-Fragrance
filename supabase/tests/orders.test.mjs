// Phase 2 + 3. npm i --no-save @electric-sql/pglite && node supabase/tests/orders.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role;
create schema storage;
create table storage.buckets (id text primary key, public boolean);
create table storage.objects (bucket_id text, name text);
create schema auth;
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create function public.is_admin() returns boolean language sql as $$ select false $$;
create table products (id uuid primary key, name text, slug text, price numeric, stock int check (stock >= 0), volume_ml int,
  bottle_shape text, bottle_glass text, bottle_cap text, bottle_label text, image_url text);
create table product_variants (id uuid primary key, product_id uuid, size_label text, volume_ml int, price numeric, stock int, is_default boolean default true, sort_order int default 0);
create table coupons (id serial, code text, type text, value numeric, min_order numeric default 0, max_discount numeric,
  usage_limit int, used_count int default 0, active boolean default true, expires_at timestamptz);
create table orders (id uuid primary key default gen_random_uuid(), order_number text unique, user_id uuid, customer_name text, email text, phone text,
  billing_address jsonb, shipping_address jsonb, items jsonb, subtotal numeric, discount numeric, shipping_cost numeric,
  tax numeric, total numeric, payment_method text, payment_status text, payment_receipt_url text, order_status text,
  coupon_code text, notes text, created_at timestamptz default now(),
  constraint orders_order_status_check check (order_status in ('confirmed','processing','cancelled','declined','refund')));
insert into products values ('00000000-0000-0000-0000-0000000000a1','Oud','oud',1800,5,100,'c','#000','#000','#000',null);
insert into product_variants values ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000a1','50ml',50,1700,3);
insert into coupons (code,type,value,usage_limit) values ('HLO','percent',40,1);
`);
const sql = readFileSync(new URL('../migrations/20270102000000_phase2_orders.sql', import.meta.url), 'utf8');
await db.exec(sql);
await db.exec(sql);
const sql3 = readFileSync(new URL('../migrations/20270102000002_phase3_orders_stock.sql', import.meta.url), 'utf8');
await db.exec(sql3);
await db.exec(sql3);
// product total follows the sizes
assert.equal(Number((await db.query('select stock from products')).rows[0].stock), 3);

const P = '00000000-0000-0000-0000-0000000000a1', V = '00000000-0000-0000-0000-0000000000b1';
const order = (no, extra = {}) => ({
  order_number: no, customer_name: 'Test Buyer', email: 'a@b.co', phone: '0300-1234567',
  shipping_address: { address_line: 'x', city: 'Karachi' }, billing_address: { address_line: 'x', city: 'Karachi' },
  items: [{ product_id: P, variant_id: V, quantity: 2, price: 1 }], payment_method: 'cod', total: 3650, ...extra,
});
const place = async (o) => (await db.query('select place_order($1) r', [JSON.stringify(o)])).rows[0].r;
const num = async (q) => Number(Object.values((await db.query(q)).rows[0])[0]);
const stock = () => num('select stock from product_variants');

// server price wins; a cheaper total from the browser is refused and takes no stock
await assert.rejects(place(order('KLM-CHEAP1', { total: 252 })), /Prices have changed/);
assert.equal(await stock(), 3);
const r = await place(order('KLM-FIRST1'));
assert.equal(r.order.total, 3650);
assert.equal(r.order.items[0].price, 1700);
assert.equal(await stock(), 1);
// retry is not a second order
assert.equal((await place(order('KLM-FIRST1'))).duplicate, true);
assert.equal(await num('select count(*) from orders'), 1);
assert.equal(await stock(), 1);
await assert.rejects(place(order('KLM-FIRST1', { email: 'z@b.co' })), /already placed/);
// oversell, negative quantity, missing receipt
await assert.rejects(place(order('KLM-MANY01')), /enough stock/);
await assert.rejects(place(order('KLM-NEG001', { items: [{ product_id: P, quantity: -2 }] })), /Invalid quantity/);
await assert.rejects(place(order('KLM-RCPT01', { payment_method: 'manual' })), /receipt/);
// cancel returns stock once, reopening takes it again
await db.exec(`update orders set order_status='cancelled'`);
await db.exec(`update orders set order_status='declined'`);
assert.equal(await stock(), 3);
await db.exec(`update orders set order_status='processing'`);
assert.equal(await stock(), 1);
// coupon: 40% of 1800 + 250, counted once, limit enforced
await db.exec('update product_variants set stock=10');
const one = { items: [{ product_id: P, quantity: 1 }], coupon_code: 'hlo', total: 1330 };
assert.equal((await place(order('KLM-CPN001', one))).order.discount, 720);
assert.equal(await num('select used_count from coupons'), 1);
await assert.rejects(place(order('KLM-CPN002', one)), /coupon/);
// rate limit: 5 per 10 minutes
const plain = { items: [{ product_id: P, quantity: 1 }], total: 2050 };
for (const n of ['1', '2', '3']) await place(order('KLM-RATE0' + n, plain));
await assert.rejects(place(order('KLM-RATE09', plain)), /Too many orders/);
// history, stock log, new statuses, quick add without a size
assert.equal(await num("select count(*) from order_status_history h join orders o on o.id=h.order_id where o.order_number='KLM-FIRST1'"), 4);
assert.ok(await num("select count(*) from stock_movements where order_number='KLM-FIRST1' and change=-2") >= 1);
// the manual stock edit above is logged without an order number
assert.equal(await num('select count(*) from stock_movements where order_number is null'), 1);
await db.exec('delete from orders');
await db.exec('update product_variants set stock=5');
assert.equal(await num('select stock from products'), 5);
const quick = (await place(order('KLM-QUICK1', { items: [{ product_id: P, quantity: 1 }], total: 2050 }))).order;
assert.equal(quick.items[0].variant_id, V);
assert.equal(quick.items[0].price, 1800);
assert.equal(await num('select stock from products'), 4);
await db.exec(`update orders set order_status='shipped'`);
await db.exec(`update orders set order_status='refund_requested'`);
assert.equal(await stock(), 4);
await db.exec(`update orders set order_status='refunded'`);
assert.equal(await stock(), 5);
console.log('orders and stock: all checks passed');
