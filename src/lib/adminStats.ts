// Pure helpers for the admin pages (no imports, so node can test them).
export type StatOrder = {
  total: number | string; order_status: string; created_at: string; user_id?: string | null;
  items?: { product_id?: string; name: string; quantity: number; price: number }[];
};

const CLOSED = ['cancelled', 'declined', 'refund', 'refunded'];
export const isSale = (o: StatOrder) => !CLOSED.includes(o.order_status);
export const salesTotal = (orders: StatOrder[]) => orders.filter(isSale).reduce((s, o) => s + Number(o.total), 0);

export type Period = 'day' | 'week' | 'month';

/** Start of the day, Monday week or month, in the admin's own time zone. */
export function periodStart(date: Date, period: Period): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (period === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (period === 'month') d.setDate(1);
  return d;
}

export function salesSeries(orders: StatOrder[], period: Period, count: number, now = new Date()) {
  const points = Array.from({ length: count }, (_, i) => {
    const start = periodStart(now, period);
    const back = count - 1 - i;
    if (period === 'month') start.setMonth(start.getMonth() - back);
    else start.setDate(start.getDate() - back * (period === 'week' ? 7 : 1));
    return { start, sales: 0, orders: 0 };
  });
  for (const o of orders.filter(isSale)) {
    const key = periodStart(new Date(o.created_at), period).getTime();
    const point = points.find((p) => p.start.getTime() === key);
    if (point) { point.sales += Number(o.total); point.orders += 1; }
  }
  return points;
}

export function bestSellers(orders: StatOrder[], limit = 5) {
  const map = new Map<string, { name: string; quantity: number; amount: number }>();
  for (const item of orders.filter(isSale).flatMap((o) => o.items ?? [])) {
    const key = item.product_id ?? item.name;
    const row = map.get(key) ?? { name: item.name, quantity: 0, amount: 0 };
    row.quantity += Number(item.quantity);
    row.amount += Number(item.price) * Number(item.quantity);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.quantity - a.quantity).slice(0, limit);
}

export function customerTotals(orders: StatOrder[]) {
  const map = new Map<string, { orders: number; spent: number }>();
  for (const o of orders) {
    if (!o.user_id) continue;
    const row = map.get(o.user_id) ?? { orders: 0, spent: 0 };
    row.orders += 1;
    if (isSale(o)) row.spent += Number(o.total);
    map.set(o.user_id, row);
  }
  return map;
}

/** CSV for Excel/Sheets. Text starting with = + - @ is quoted so it never runs as a formula. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    let s = String(v ?? '');
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
