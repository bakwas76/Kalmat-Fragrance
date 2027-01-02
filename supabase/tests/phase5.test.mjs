// npm i --no-save @electric-sql/pglite && node --experimental-strip-types supabase/tests/phase5.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
await db.exec(`
create role anon; create role authenticated;
create schema auth; create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create function public.is_admin() returns boolean language sql as $$ select current_setting('test.admin', true) = 'yes' $$;
create table orders (id uuid primary key);
insert into orders values ('00000000-0000-0000-0000-0000000000a1');
grant usage on schema public, auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
`);
const sql = readFileSync(new URL('../migrations/20270104000000_phase5_notifications.sql', import.meta.url), 'utf8');
await db.exec(sql);
await db.exec(sql);

const log = (channel, status) => db.exec(`insert into notification_logs (order_id, channel, type, recipient, status)
  values ('00000000-0000-0000-0000-0000000000a1', '${channel}', 'shipped', '923001234567', '${status}')`);
const count = async (table) => (await db.query(`select * from ${table}`)).rows.length;

await db.exec('set role anon');
assert.equal(await count('store_settings'), 1);
assert.equal(await count('notification_settings'), 0);
await assert.rejects(log('whatsapp', 'prepared'), /row-level/);
await db.exec(`reset role; set role authenticated`);
await assert.rejects(log('whatsapp', 'prepared'), /row-level/);
await db.exec(`set test.admin = 'yes'`);
await log('whatsapp', 'prepared');
await assert.rejects(log('email', 'sent'), /row-level/); // only the server records emails
await db.exec(`update notification_logs set status = 'manually_sent'`);
await assert.rejects(db.exec(`update notification_logs set status = 'sent'`), /row-level/);
assert.equal(await count('notification_settings'), 1);
console.log('phase5 database ok');

const { buildEmail, DEFAULT_STORE } = await import(new URL('../functions/_shared/email.ts', import.meta.url));
const { whatsappMessage, waPhone, defaultKind } = await import(new URL('../../src/lib/whatsapp.ts', import.meta.url));
const order = { order_number: 'KLM-TEST1', customer_name: '<img src=x>', email: 'a@b.co', phone: '0300-1234567', total: 1950,
  subtotal: 1700, discount: 0, shipping_cost: 250, order_status: 'shipped', payment_status: 'pending', payment_method: 'cod',
  shipping_address: { address_line: '<b>x</b>', city: 'Karachi' }, courier_tracking_url: 'javascript:alert(1)', tracking_number: 'TN1',
  items: [{ name: 'Oud', quantity: 1, price: 1700, volume_ml: 50 }] };

const mail = buildEmail('shipped', order, DEFAULT_STORE);
assert.match(mail.subject, /shipped - Order #KLM-TEST1/);
assert.ok(!mail.html.includes('<img src=x>') && !mail.html.includes('<b>x</b>') && !mail.html.includes('javascript:'));
assert.ok(mail.html.includes('TN1') && mail.html.includes('Rs 1,950'));
assert.equal(buildEmail('tracking', order, DEFAULT_STORE), null);
assert.equal(buildEmail('payment_update', order, DEFAULT_STORE), null);
assert.match(buildEmail('payment_update', { ...order, payment_status: 'rejected' }, DEFAULT_STORE).subject, /could not verify/);
assert.equal(buildEmail('pending', order, DEFAULT_STORE), null);

for (const typed of ['0300-1234567', '+92 300 1234567', '00923001234567', '3001234567']) assert.equal(waPhone(typed), '923001234567');
assert.equal(waPhone('12345'), null);
assert.equal(defaultKind('out_for_delivery'), 'shipped');
const text = whatsappMessage('shipped', order, 'Kalmat');
for (const part of ['KLM-TEST1', 'Oud (50ml) x1', 'Rs 1,950', 'Status: shipped', 'Tracking number: TN1']) assert.ok(text.includes(part), part);
console.log('phase5 templates ok');
