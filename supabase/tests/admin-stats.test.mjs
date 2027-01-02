// node --experimental-strip-types supabase/tests/admin-stats.test.mjs
import assert from 'node:assert/strict';
import { salesTotal, salesSeries, bestSellers, customerTotals, toCsv } from '../../src/lib/adminStats.ts';

const now = new Date(2027, 0, 2, 12); // Saturday
const at = (y, m, d) => new Date(y, m, d, 23, 30).toISOString();
const item = (id, quantity) => ({ product_id: id, name: id, quantity, price: 100 });
const orders = [
  { total: '1000', order_status: 'confirmed', created_at: at(2027, 0, 2), user_id: 'u1', items: [item('oud', 2)] },
  { total: 500, order_status: 'delivered', created_at: at(2026, 11, 28), user_id: 'u1', items: [item('rose', 5)] },
  { total: 900, order_status: 'cancelled', created_at: at(2027, 0, 2), user_id: 'u1', items: [item('oud', 9)] },
];
assert.equal(salesTotal(orders), 1500);
const days = salesSeries(orders, 'day', 7, now);
assert.deepEqual([days.length, days[6].sales, days[6].orders, days[1].sales], [7, 1000, 1, 500]);
const weeks = salesSeries(orders, 'week', 2, now); // week starts Monday 28 Dec
assert.deepEqual(weeks.map((w) => w.sales), [0, 1500]);
const months = salesSeries(orders, 'month', 2, now);
assert.deepEqual(months.map((m) => m.sales), [500, 1000]);
assert.deepEqual(bestSellers(orders).map((b) => [b.name, b.quantity]), [['rose', 5], ['oud', 2]]);
assert.deepEqual(customerTotals(orders).get('u1'), { orders: 3, spent: 1500 });
assert.equal(toCsv([['=1+1', 'a"b', -5, null]]), `"'=1+1","a""b","-5",""`);
console.log('admin stats ok');
