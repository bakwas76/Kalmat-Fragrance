import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingBag, AlertTriangle, ArrowRight, Star, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order, Product } from '@/types';
import { formatPrice, formatDate } from '@/lib/format';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, ALL_ORDER_STATUSES } from '@/lib/constants';
import { salesTotal, salesSeries, bestSellers, periodStart, type Period } from '@/lib/adminStats';
import { fetchAll } from '@/lib/fetchAll';

interface DashboardData {
  orders: Order[];
  products: Product[];
  customers: number;
  reviews: { rating: number; status: string }[];
}

const RANGES: { period: Period; label: string; count: number; format: Intl.DateTimeFormatOptions }[] = [
  { period: 'day', label: 'Daily', count: 14, format: { day: 'numeric', month: 'short' } },
  { period: 'week', label: 'Weekly', count: 12, format: { day: 'numeric', month: 'short' } },
  { period: 'month', label: 'Monthly', count: 12, format: { month: 'short', year: '2-digit' } },
];

const card = 'border border-ink-800 bg-black-card p-6';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={card}>
      <p className="font-serif text-2xl text-white">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-wide-sm text-ink-500">{label}</p>
    </div>
  );
}

function Bar({ label, value, share }: { label: string; value: string; share: number }) {
  return (
    <li>
      <div className="flex justify-between gap-4 text-sm"><span className="text-ink-300">{label}</span><span className="text-white">{value}</span></div>
      <div className="mt-1 h-1.5 bg-ink-800"><div className="h-full bg-gold" style={{ width: `${share * 100}%` }} /></div>
    </li>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState(RANGES[0]);

  useEffect(() => {
    (async () => {
      try {
        const [orders, products, users, reviews] = await Promise.all([
          fetchAll<Order>('orders'),
          fetchAll<Product>('products'),
          supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_admin', false),
          supabase.from('product_reviews').select('rating, status'),
        ]);
        if (users.error || reviews.error) throw users.error || reviews.error;
        setData({ orders, products, customers: users.count ?? 0, reviews: reviews.data ?? [] });
      } catch (e) {
        setError((e as { message?: string }).message || 'Something went wrong');
      }
    })();
  }, []);

  if (error) return <p role="alert" className="text-sm text-rose-400">Could not load the dashboard: {error}</p>;
  if (!data) {
    return <div className="grid h-64 place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-700 border-t-gold" /></div>;
  }

  const { orders, products } = data;
  const since = (period: Period) => {
    const start = periodStart(new Date(), period);
    return formatPrice(salesTotal(orders.filter((o) => new Date(o.created_at) >= start)));
  };
  const count = (...statuses: string[]) => orders.filter((o) => statuses.includes(o.order_status)).length;
  const pending = count('pending', 'confirmed');
  const lowStock = products.filter((p) => p.stock <= 10).sort((a, b) => a.stock - b.stock);
  const approved = data.reviews.filter((r) => r.status === 'approved');
  const pendingReviews = data.reviews.filter((r) => r.status === 'pending').length;
  const avgRating = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 0;

  const series = salesSeries(orders, range.period, range.count);
  const maxSales = Math.max(1, ...series.map((p) => p.sales));
  const inRange = orders.filter((o) => new Date(o.created_at) >= series[0].start);
  const top = bestSellers(inRange);
  const view = range.label.toLowerCase();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl text-white">Dashboard</h1>
        <p className="mt-2 text-sm text-ink-400">Sales leave out cancelled, declined and refunded orders.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sales today" value={since('day')} />
        <Stat label="Sales this week" value={since('week')} />
        <Stat label="Sales this month" value={since('month')} />
        <Stat label="All-time sales" value={formatPrice(salesTotal(orders))} />
        <Stat label="Total orders" value={orders.length} />
        <Stat label="Pending orders" value={pending} />
        <Stat label="Delivered orders" value={count('delivered')} />
        <Stat label="Cancelled orders" value={count('cancelled')} />
        <Stat label="Customer accounts" value={data.customers} />
        <Stat label="Products" value={products.length} />
        <Stat label="Low stock" value={lowStock.length} />
        <Stat label={`Rating (${approved.length} reviews)`} value={avgRating.toFixed(1)} />
      </div>

      {(pending > 0 || lowStock.length > 0 || pendingReviews > 0) && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { n: pending, to: '/admin/orders', Icon: Clock, text: 'Orders needing attention' },
            { n: pendingReviews, to: '/admin/reviews?status=pending', Icon: Star, text: 'Reviews waiting for approval' },
            { n: lowStock.length, to: '/admin/inventory', Icon: AlertTriangle, text: 'Products low on stock' },
          ].filter((a) => a.n > 0).map((a) => (
            <Link key={a.to} to={a.to} className="flex items-center gap-4 border border-amber-500/30 bg-amber-500/5 p-5 transition-colors hover:bg-amber-500/10">
              <a.Icon className="h-8 w-8 text-amber-400" />
              <p className="text-sm font-medium text-white">{a.text}: {a.n}</p>
            </Link>
          ))}
        </div>
      )}

      <div className={card}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl text-white">Sales</h2>
          <div className="flex gap-2">
            {RANGES.map((r) => (
              <button key={r.period} onClick={() => setRange(r)} aria-pressed={r === range}
                className={`border px-3 py-1.5 text-xs ${r === range ? 'border-gold bg-gold/10 text-gold' : 'border-ink-700 text-ink-400'}`}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        {inRange.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-500">No orders in this period.</p>
        ) : (
          <div className="flex items-stretch gap-1.5" style={{ height: 220 }}>
            {series.map((p) => {
              const label = p.start.toLocaleDateString('en-GB', range.format);
              const summary = `${label}: ${formatPrice(p.sales)}, ${p.orders} orders`;
              return (
                <div key={label} title={summary} role="img" aria-label={summary} className="flex min-w-0 flex-1 flex-col justify-end gap-2">
                  <div className="bg-gradient-to-t from-gold-dark to-gold" style={{ height: `${(p.sales / maxSales) * 85}%`, minHeight: p.sales ? 4 : 1 }} />
                  <span className="truncate text-center text-[10px] text-ink-500">{label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={card}>
          <h2 className="mb-4 font-serif text-xl text-white">Best sellers ({view} view)</h2>
          {top.length === 0 ? <p className="py-6 text-center text-sm text-ink-500">Nothing sold in this period.</p> : (
            <ul className="space-y-3">
              {top.map((t) => <Bar key={t.name} label={t.name} value={`${t.quantity} sold · ${formatPrice(t.amount)}`} share={t.quantity / top[0].quantity} />)}
            </ul>
          )}
        </div>
        <div className={card}>
          <h2 className="mb-4 font-serif text-xl text-white">Orders by status ({view} view)</h2>
          {inRange.length === 0 ? <p className="py-6 text-center text-sm text-ink-500">No orders in this period.</p> : (
            <ul className="space-y-3">
              {ALL_ORDER_STATUSES.map((s) => ({ s, n: inRange.filter((o) => o.order_status === s).length })).filter((x) => x.n > 0)
                .map((x) => <Bar key={x.s} label={ORDER_STATUS_LABELS[x.s]} value={String(x.n)} share={x.n / inRange.length} />)}
            </ul>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent orders */}
        <div className="border border-ink-800 bg-black-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-white">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-gold hover:text-gold-light">View All →</Link>
          </div>
          {orders.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-500">No orders yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between border-b border-ink-800 pb-3 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-white">{o.order_number}</p>
                    <p className="text-xs text-ink-500">{o.customer_name} · {formatDate(o.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gold">{formatPrice(o.total)}</p>
                    <span className={`badge border ${ORDER_STATUS_COLORS[o.order_status]}`}>
                      {ORDER_STATUS_LABELS[o.order_status]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low stock */}
        <div className="border border-ink-800 bg-black-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-white">Low Stock Alerts</h2>
            <Link to="/admin/inventory" className="text-xs text-gold hover:text-gold-light">View All →</Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-500">All products well stocked.</p>
          ) : (
            <div className="space-y-3">
              {lowStock.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between border-b border-ink-800 pb-3 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-white">{p.name}</p>
                    <p className="text-xs text-ink-500">{p.sku}</p>
                  </div>
                  <span className={`badge border ${p.stock === 0 ? 'border-rose-500/30 bg-rose-500/10 text-rose-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                    {p.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Add Product', to: '/admin/products', Icon: Package },
          { label: 'Manage Orders', to: '/admin/orders', Icon: ShoppingBag },
          { label: 'View Reviews', to: '/admin/reviews', Icon: Star },
        ].map((a) => (
          <Link key={a.to} to={a.to} className="flex items-center justify-between border border-ink-800 bg-black-card p-5 transition-colors hover:border-gold/40">
            <div className="flex items-center gap-3">
              <a.Icon className="h-5 w-5 text-gold" />
              <span className="text-sm text-white">{a.label}</span>
            </div>
            <ArrowRight size={16} className="text-ink-500" />
          </Link>
        ))}
      </div>
    </div>
  );
}
