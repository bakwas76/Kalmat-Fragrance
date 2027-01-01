// Runs the Phase 1 migration on an in-memory Postgres that mimics the live policies.
// npm i --no-save @electric-sql/pglite && node supabase/tests/phase1-security.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const ADMIN = '00000000-0000-0000-0000-000000000001';
const USER = '00000000-0000-0000-0000-000000000002';

await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage;
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text);
create function storage.foldername(n text) returns text[] language sql as $$ select (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
create table public.profiles (id uuid primary key, full_name text, is_admin boolean not null default false);
create table public.orders (id serial, total numeric);
create table public.product_reviews (id serial, user_id uuid, status text, email text);
create table public.announcement_banner (id serial, message text);
create table public.product_images (id serial, url text);
create function public.is_admin() returns boolean language sql stable security definer as $$ select exists (select 1 from public.profiles where id = auth.uid() and is_admin) $$;
create function public.handle_new_user() returns trigger language plpgsql security definer as $$ begin return new; end $$;
create function public.refresh_product_review_stats() returns trigger language plpgsql security definer as $$ begin return new; end $$;
grant usage on schema public, auth, storage to anon, authenticated;
grant all on all tables in schema public, storage to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.product_reviews enable row level security;
alter table public.announcement_banner enable row level security;
alter table public.product_images enable row level security;
alter table storage.objects enable row level security;
create policy select_own_profile on public.profiles for select to authenticated using (auth.uid() = id or public.is_admin());
create policy update_own_profile on public.profiles for update to authenticated using (auth.uid() = id or public.is_admin()) with check (auth.uid() = id or public.is_admin());
create policy insert_own_profile on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy anyone_insert_orders on public.orders for insert to anon, authenticated with check (true);
create policy public_read_reviews on public.product_reviews for select to anon, authenticated using (true);
create policy auth_insert_review on public.product_reviews for insert to authenticated with check (auth.uid() = user_id or user_id is null);
create policy "Admins can update banner" on public.announcement_banner for all to authenticated using (true) with check (true);
create policy "Authenticated users can add product images" on public.product_images for insert to authenticated with check (true);
create policy "Allow uploads 18eicde_0" on storage.objects for insert to anon, authenticated with check (true);
create policy "c4j2lk 1oj01fe_0" on storage.objects for insert to public with check (auth.uid() is not null);
insert into public.profiles values ('${ADMIN}', 'Owner', true), ('${USER}', 'Customer', false);
insert into storage.buckets (id) values ('payment-receipts');
insert into public.product_reviews (user_id, status, email) values (null, 'pending', 'x@y.z'), (null, 'approved', null);
`);

const migration = readFileSync(new URL('../migrations/20270101000000_phase1_security.sql', import.meta.url), 'utf8');
await db.exec(migration);
await db.exec(migration); // must be re-runnable

async function as(role, uid, sql) {
  await db.exec(`reset role; select set_config('test.uid', '${uid}', false); set role ${role};`);
  try { return await db.query(sql); } finally { await db.exec('reset role'); }
}
const denied = (role, uid, sql) => assert.rejects(as(role, uid, sql), /row-level security|Only an admin/, sql);
const up = (bucket, name) => `insert into storage.objects values ('${bucket}', '${name}')`;

await denied('authenticated', USER, `update public.profiles set is_admin = true where id = '${USER}'`);
await as('authenticated', USER, `update public.profiles set full_name = 'New' where id = '${USER}'`);
await as('authenticated', USER, `insert into public.profiles (id, full_name) values ('${USER}', 'Sync') on conflict (id) do update set full_name = excluded.full_name`);
await as('authenticated', ADMIN, `update public.profiles set is_admin = true where id = '${USER}'`);
await as('authenticated', ADMIN, `update public.profiles set is_admin = false where id = '${USER}'`);

await denied('anon', '', 'insert into public.orders (total) values (1)');
await denied('anon', '', up('product-images', 'evil.png'));
await denied('authenticated', USER, up('hero-images', 'evil.png'));
await denied('authenticated', USER, up('avatars', `${ADMIN}/avatar.png`));
await as('anon', '', up('payment-receipts', 'r.png'));
await as('authenticated', USER, up('avatars', `${USER}/avatar.png`));
await as('authenticated', USER, up('review-images', `${USER}/p/1.png`));
await as('authenticated', ADMIN, up('product-images', 'ok.png'));

await denied('authenticated', USER, `insert into public.announcement_banner (message) values ('x')`);
await denied('authenticated', USER, `insert into public.product_images (url) values ('x')`);
await as('authenticated', ADMIN, `insert into public.announcement_banner (message) values ('ok')`);

assert.equal((await as('anon', '', 'select * from public.product_reviews')).rows.length, 1);
assert.equal((await as('authenticated', ADMIN, 'select * from public.product_reviews')).rows.length, 2);
await denied('authenticated', USER, `insert into public.product_reviews (user_id, status) values ('${USER}', 'approved')`);
await as('authenticated', USER, `insert into public.product_reviews (user_id, status) values ('${USER}', 'pending')`);

console.log('phase 1 security: all checks passed');
