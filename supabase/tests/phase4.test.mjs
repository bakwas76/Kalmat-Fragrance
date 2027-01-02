// npm i --no-save @electric-sql/pglite && node supabase/tests/phase4.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
await db.exec(`
create role anon; create role authenticated;
create function public.is_admin() returns boolean language sql as $$ select current_setting('test.admin', true) = 'yes' $$;
create table products (id uuid primary key, name text);
alter table products enable row level security;
create policy "public_read_products" on products for select using (true);
create policy "write_products" on products for all using (public.is_admin());
create table orders (id uuid primary key default gen_random_uuid(), items jsonb);
grant usage on schema public to anon, authenticated;
grant all on products, orders to anon, authenticated;
`);
const sql = readFileSync(new URL('../migrations/20270103000000_phase4_admin.sql', import.meta.url), 'utf8');
await db.exec(sql);
await db.exec(sql);

const P = '00000000-0000-0000-0000-0000000000a1', Q = '00000000-0000-0000-0000-0000000000a2';
await db.exec(`insert into products (id,name) values ('${P}','oud'),('${Q}','rose');
  insert into orders (items) values ('[{"product_id":"${P}"}]'); update products set is_visible = false where id = '${Q}';`);
const names = async () => (await db.query('select name from products order by name')).rows.map((r) => r.name);

await db.exec('set role anon');
assert.deepEqual(await names(), ['oud']);
await assert.rejects(db.query('select * from order_admin_notes'), /permission denied|row-level/).catch(async () => {
  assert.equal((await db.query('select * from order_admin_notes')).rows.length, 0);
});
await db.exec(`reset role; set test.admin = 'yes'; set role authenticated`);
assert.deepEqual(await names(), ['oud', 'rose']);
await db.exec('reset role');

// hidden products cannot be ordered, ordered products cannot be deleted
await assert.rejects(db.exec(`insert into orders (items) values ('[{"product_id":"${Q}"}]')`), /no longer available/);
await assert.rejects(db.exec(`delete from products where id = '${P}'`), /Hide it instead/);
await db.exec(`delete from products where id = '${Q}'`);
console.log('phase4 ok');
