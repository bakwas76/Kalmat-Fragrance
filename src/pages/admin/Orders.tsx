import { useEffect, useState, useCallback } from 'react';
import {
  Search, Eye, X, Download, Copy, Phone, ArrowUpDown, Loader2,
  Image as ImageIcon, ChevronDown, Package, Printer, FileSpreadsheet,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import type { Order, OrderStatus } from '@/types';
import { formatPrice, formatDateTime } from '@/lib/format';
import { generateInvoicePdf } from '@/lib/invoice';
import {
  ORDER_STATUS_LABELS, ORDER_STATUS_COLORS,
  PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS,
  PAYMENT_VERIFICATION_STATUSES,
  ALL_ORDER_STATUSES,
} from '@/lib/constants';
import { useToast } from '@/contexts/ToastContext';
import { fetchAll } from '@/lib/fetchAll';
import { toCsv } from '@/lib/adminStats';
import OrderNotifications from '@/components/admin/OrderNotifications';

type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

const QUICK_FILTERS: { label: string; value: string }[] = [
  { label: 'All Orders', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Processing', value: 'processing' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Declined', value: 'declined' },
  { label: 'Refund Requested', value: 'refund_requested' },
];

interface InvoiceableOrder extends Order {
  pdfBase64?: string;
}

export default function AdminOrders() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [viewing, setViewing] = useState<Order | null>(null);

  const [receiptLink, setReceiptLink] = useState<string>();
  const receipt = viewing?.payment_receipt_url;
  useEffect(() => {
    setReceiptLink(undefined);
    if (!receipt) return;
    // Older orders saved a public URL, newer ones the file name.
    const name = receipt.split('/payment-receipts/').pop()!;
    supabase.storage.from('payment-receipts').createSignedUrl(name, 3600).then(({ data }) => setReceiptLink(data?.signedUrl));
  }, [receipt]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setOrders(await fetchAll<Order>('orders'));
    } catch (error) {
      toast(`Failed to load orders: ${(error as { message?: string }).message}`, 'error');
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();

    const channel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        () => load(),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

// The change is already saved; a mail problem is reported but does not undo it.
const emailCustomer = async (id: string, type: string) => {
  const { data, error } = await supabase.functions.invoke('update-order-status', {
    body: { order_id: id, type },
  });
  if (error || data?.email_error) toast(`Saved, but the email failed: ${data?.email_error || error?.message}`, 'error');
};

const updateStatus = async (id: string, status: OrderStatus) => {
  setUpdatingId(id);

  try {
    const currentOrder = orders.find((o) => o.id === id);

    if (!currentOrder) {
      toast('Order not found', 'error');
      return;
    }

    // Stock is handled by the database (taken at checkout, returned on cancel/refund).
    // Order status update
    const { error } = await supabase
      .from('orders')
      .update({ order_status: status })
      .eq('id', id);

    if (error) {
      throw error;
    }

    toast(`Order status updated to ${ORDER_STATUS_LABELS[status]}`);

    const updatedOrder = {
      ...currentOrder,
      order_status: status,
    };

    setOrders((prev) =>
      prev.map((o) => (o.id === id ? updatedOrder : o))
    );

    if (viewing?.id === id) {
      setViewing(updatedOrder);
    }

    // Notify the customer by email about the status change (fire-and-forget)
    emailCustomer(id, status);
  } catch (error) {
    // Supabase errors are plain objects with a message.
    const message = (error as { message?: string })?.message || 'Something went wrong';

    toast(message, 'error');
  } finally {
    setUpdatingId(null);
  }
};

  const updatePaymentStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('orders').update({ payment_status: status }).eq('id', id);
    if (error) { toast(error.message, 'error'); return; }
    toast(`Payment status updated to ${PAYMENT_STATUS_LABELS[status] || status}`);
    setOrders((prev) => prev.map((o) => o.id === id ? { ...o, payment_status: status as Order['payment_status'] } : o));
    if (viewing?.id === id) setViewing({ ...viewing, payment_status: status as Order['payment_status'] });
    if (['verified', 'rejected', 'paid', 'failed', 'refunded'].includes(status)) emailCustomer(id, 'payment_update');
  };

  const copyText = useCallback((text: string, label: string) => {
    navigator.clipboard.writeText(text).then(
      () => toast(`${label} copied to clipboard`),
      () => toast('Failed to copy', 'error'),
    );
  }, [toast]);

  const downloadInvoice = useCallback(async (order: InvoiceableOrder, print = false) => {
    // Opened before any await, or the browser blocks it as a pop-up.
    const printWindow = print ? window.open('', '_blank') : null;
    setDownloadingInvoice(order.id);
    try {
      if (order.pdfBase64 && !print) {
        const bytes = Uint8Array.from(atob(order.pdfBase64), (c) => c.charCodeAt(0));
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `invoice-${order.order_number}.pdf`; a.click();
        URL.revokeObjectURL(url);
      } else {
        const doc = await generateInvoicePdf({
          orderNumber: order.order_number,
          customerName: order.customer_name,
          email: order.email,
          phone: order.phone,
          shippingAddress: order.shipping_address,
          billingAddress: order.shipping_address,
          items: order.items,
          subtotal: order.subtotal,
          discount: order.discount,
          shippingCost: order.shipping_cost,
          tax: order.tax,
          total: order.total,
          paymentMethod: order.payment_method,
          notes: order.notes,
          createdAt: order.created_at,
        });
        if (printWindow) {
          doc.autoPrint();
          printWindow.location.href = String(doc.output('bloburl'));
        } else {
          doc.save(`invoice-${order.order_number}.pdf`);
        }
      }
      if (!printWindow) toast('Invoice downloaded');
    } catch {
      printWindow?.close();
      toast('Could not generate invoice', 'error');
    }
    setDownloadingInvoice(null);
  }, [toast]);

  // Merge quick filter into status filter (quick filter takes priority when set)
  const activeStatusFilter = quickFilter || statusFilter;

  const filtered = orders
    .filter((o) => {
      const q = search.toLowerCase();
      const matchSearch =
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q);
      const matchStatus = !activeStatusFilter || o.order_status === activeStatusFilter;
      // en-CA gives YYYY-MM-DD in local time, the same shape as a date input.
      const day = new Date(o.created_at).toLocaleDateString('en-CA');
      const matchDate = (!from || day >= from) && (!to || day <= to);
      const matchPayment = !paymentFilter || o.payment_status === paymentFilter;
      return matchSearch && matchStatus && matchDate && matchPayment;
    })
    .sort((a, b) => {
      switch (sortKey) {
        case 'oldest': return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'highest': return b.total - a.total;
        case 'lowest': return a.total - b.total;
        default: return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

  const exportCsv = () => {
    const rows = [
      ['Order', 'Date', 'Name', 'Email', 'Phone', 'Address', 'City', 'Items', 'Subtotal', 'Discount', 'Shipping', 'Total', 'Payment method', 'Payment status', 'Order status', 'Courier', 'Tracking number'],
      ...filtered.map((o) => [
        o.order_number, new Date(o.created_at).toLocaleString('en-CA', { hour12: false }), o.customer_name, o.email, o.phone,
        o.shipping_address.address_line, o.shipping_address.city,
        o.items.map((i) => `${i.quantity} x ${i.name} ${i.variant_label || `${i.volume_ml}ml`}`).join('; '),
        Number(o.subtotal), Number(o.discount), Number(o.shipping_cost), Number(o.total),
        PAYMENT_METHOD_LABELS[o.payment_method] || o.payment_method,
        PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status,
        ORDER_STATUS_LABELS[o.order_status], o.courier_name, o.tracking_number,
      ]),
    ];
    // The BOM makes Excel read the file as UTF-8.
    const url = URL.createObjectURL(new Blob(['\uFEFF' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `orders-${new Date().toLocaleDateString('en-CA')}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-white">Orders</h1>
        <p className="mt-1 text-sm text-ink-400">{orders.length} total orders · {filtered.length} shown</p>
      </div>

      {/* Quick filters */}
      <div className="flex flex-wrap gap-2">
        {QUICK_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => { setQuickFilter(f.value); setStatusFilter(''); }}
            className={`border px-3 py-1.5 text-xs transition-colors ${
              quickFilter === f.value
                ? 'border-gold bg-gold/10 text-gold'
                : 'border-ink-700 text-ink-400 hover:border-ink-600 hover:text-ink-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Search + sort + full status dropdown */}
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, name, phone, email..."
            className="input-luxe pl-10"
          />
        </div>
        <div className="flex gap-3">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setQuickFilter(''); }}
            className="input-luxe lg:w-44"
          >
            <option value="">All Statuses</option>
            {ALL_ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
          </select>
          <div className="relative">
            <ArrowUpDown size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="input-luxe cursor-pointer pl-9 lg:w-40"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest">Highest Amount</option>
              <option value="lowest">Lowest Amount</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-ink-500">From
          <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="input-luxe mt-1 block" />
        </label>
        <label className="text-xs text-ink-500">To
          <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="input-luxe mt-1 block" />
        </label>
        <label className="text-xs text-ink-500">Payment status
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="input-luxe mt-1 block">
            <option value="">All</option>
            {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button onClick={exportCsv} disabled={filtered.length === 0} className="btn-outline ml-auto flex items-center gap-2 disabled:opacity-50">
          <FileSpreadsheet size={14} /> Export CSV ({filtered.length})
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto border border-ink-800 bg-black-card lg:block">
        <table className="w-full text-sm">
          <thead className="border-b border-ink-800 text-left text-xs uppercase tracking-wide-sm text-ink-500">
            <tr>
              <th className="whitespace-nowrap p-4">Order ID</th>
              <th className="whitespace-nowrap p-4">Customer Name</th>
              <th className="whitespace-nowrap p-4">Phone</th>
              <th className="whitespace-nowrap p-4">Email</th>
              <th className="whitespace-nowrap p-4">Full Address</th>
              <th className="whitespace-nowrap p-4">City</th>
              <th className="whitespace-nowrap p-4">Payment Method</th>
              <th className="whitespace-nowrap p-4">Payment Status</th>
              <th className="whitespace-nowrap p-4">Date & Time</th>
              <th className="whitespace-nowrap p-4">Total</th>
              <th className="whitespace-nowrap p-4">Status</th>
              <th className="whitespace-nowrap p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={12} className="p-8 text-center text-ink-500">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={12} className="p-8 text-center text-ink-500">No orders found</td></tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="border-b border-ink-800/60 last:border-0 hover:bg-black-soft">
                  <td className="whitespace-nowrap p-4 font-medium text-white">{o.order_number}</td>
                  <td className="whitespace-nowrap p-4 text-white">{o.customer_name}</td>
                  <td className="whitespace-nowrap p-4 text-ink-300">{o.phone}</td>
                  <td className="whitespace-nowrap p-4 text-ink-300">{o.email}</td>
                  <td className="max-w-[200px] truncate p-4 text-ink-300" title={o.shipping_address.address_line}>{o.shipping_address.address_line}</td>
                  <td className="whitespace-nowrap p-4 text-ink-300">{o.shipping_address.city}</td>
                  <td className="whitespace-nowrap p-4 text-xs text-ink-300">{PAYMENT_METHOD_LABELS[o.payment_method] || o.payment_method}</td>
                  <td className="whitespace-nowrap p-4">
                    <span className={`badge border text-[10px] ${PAYMENT_STATUS_COLORS[o.payment_status] || ''}`}>{PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status}</span>
                  </td>
                  <td className="whitespace-nowrap p-4 text-ink-300">{formatDateTime(o.created_at)}</td>
                  <td className="whitespace-nowrap p-4 text-gold">{formatPrice(o.total)}</td>
                  <td className="whitespace-nowrap p-4">
                    <StatusSelect
                      value={o.order_status}
                      updating={updatingId === o.id}
                      onChange={(s) => updateStatus(o.id, s)}
                      paymentMethod={o.payment_method}
                    />
                  </td>
                  <td className="whitespace-nowrap p-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => setViewing(o)} className="grid h-8 w-8 place-items-center border border-ink-700 text-ink-300 hover:border-gold hover:text-gold" aria-label="View order"><Eye size={14} /></button>
                      <button onClick={() => downloadInvoice(o)} disabled={downloadingInvoice === o.id} className="grid h-8 w-8 place-items-center border border-ink-700 text-ink-300 hover:border-gold hover:text-gold disabled:opacity-50" aria-label="Download invoice">
                        {downloadingInvoice === o.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                      </button>
                      <button onClick={() => copyText(o.order_number, 'Order ID')} className="grid h-8 w-8 place-items-center border border-ink-700 text-ink-300 hover:border-gold hover:text-gold" aria-label="Copy order ID"><Copy size={14} /></button>
                      <button onClick={() => copyText(o.phone, 'Phone number')} className="grid h-8 w-8 place-items-center border border-ink-700 text-ink-300 hover:border-gold hover:text-gold" aria-label="Copy phone"><Phone size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile / tablet cards */}
      <div className="space-y-3 lg:hidden">
        {loading ? (
          <div className="border border-ink-800 bg-black-card p-8 text-center text-sm text-ink-500">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="border border-ink-800 bg-black-card p-8 text-center text-sm text-ink-500">No orders found</div>
        ) : (
          filtered.map((o) => (
            <div key={o.id} className="border border-ink-800 bg-black-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-white">{o.order_number}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{formatDateTime(o.created_at)}</p>
                </div>
                <span className={`badge border text-[10px] ${ORDER_STATUS_COLORS[o.order_status]}`}>{ORDER_STATUS_LABELS[o.order_status]}</span>
              </div>
              <div className="mt-3 space-y-1 text-sm">
                <p className="text-white">{o.customer_name}</p>
                <p className="text-xs text-ink-400">{o.email}</p>
                <p className="text-xs text-ink-400">{o.phone}</p>
                <p className="text-xs text-ink-400">{o.shipping_address.address_line}, {o.shipping_address.city}</p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-ink-800 pt-3">
                <div>
                  <p className="text-xs text-ink-500">{PAYMENT_METHOD_LABELS[o.payment_method] || o.payment_method}</p>
                  <span className={`badge border text-[10px] ${PAYMENT_STATUS_COLORS[o.payment_status] || ''}`}>{PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status}</span>
                  <p className="mt-1 text-sm text-gold">{formatPrice(o.total)}</p>
                </div>
                <StatusSelect value={o.order_status} updating={updatingId === o.id} onChange={(s) => updateStatus(o.id, s)} paymentMethod={o.payment_method} />
              </div>
              <div className="mt-3 flex items-center gap-1.5 border-t border-ink-800 pt-3">
                <button onClick={() => setViewing(o)} className="flex flex-1 items-center justify-center gap-1.5 border border-ink-700 py-2 text-xs text-ink-300 hover:border-gold hover:text-gold"><Eye size={13} /> View</button>
                <button onClick={() => downloadInvoice(o)} disabled={downloadingInvoice === o.id} className="flex flex-1 items-center justify-center gap-1.5 border border-ink-700 py-2 text-xs text-ink-300 hover:border-gold hover:text-gold disabled:opacity-50">
                  {downloadingInvoice === o.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} Invoice
                </button>
                <button onClick={() => copyText(o.order_number, 'Order ID')} className="grid h-8 w-8 place-items-center border border-ink-700 text-ink-300 hover:border-gold hover:text-gold" aria-label="Copy order ID"><Copy size={13} /></button>
                <button onClick={() => copyText(o.phone, 'Phone number')} className="grid h-8 w-8 place-items-center border border-ink-700 text-ink-300 hover:border-gold hover:text-gold" aria-label="Copy phone"><Phone size={13} /></button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Order detail modal */}
      <AnimatePresence>
        {viewing && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4" onClick={() => setViewing(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
              className="mx-auto my-8 max-w-2xl border border-ink-700 bg-black-deep" onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-ink-800 p-5">
                <div>
                  <h2 className="font-serif text-xl text-white">{viewing.order_number}</h2>
                  <p className="text-xs text-ink-500">{formatDateTime(viewing.created_at)}</p>
                </div>
                <button onClick={() => setViewing(null)} className="text-ink-400 hover:text-gold"><X size={20} /></button>
              </div>
              <div className="max-h-[70vh] overflow-y-auto p-6">
                {/* Customer + Shipping */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <h3 className="mb-3 text-xs uppercase tracking-wide-sm text-gold">Customer Information</h3>
                    <p className="text-sm text-white">{viewing.customer_name}</p>
                    <p className="text-sm text-ink-300">{viewing.email}</p>
                    <p className="text-sm text-ink-300">{viewing.phone}</p>
                  </div>
                  <div>
                    <h3 className="mb-3 text-xs uppercase tracking-wide-sm text-gold">Shipping Address</h3>
                    <p className="text-sm text-ink-300">{viewing.shipping_address.address_line}</p>
                    <p className="text-sm text-ink-300">{viewing.shipping_address.city}, {viewing.shipping_address.postal_code}</p>
                    <p className="text-sm text-ink-300">{viewing.shipping_address.country}</p>
                  </div>
                </div>

                {/* Items */}
                <div className="mt-6 border-t border-ink-800 pt-6">
                  <h3 className="mb-3 text-xs uppercase tracking-wide-sm text-gold">Ordered Products</h3>
                  <div className="space-y-3">
                    {viewing.items.map((item, i) => (
                      <div key={i} className="flex justify-between border-b border-ink-800/60 pb-3 text-sm">
                        <div>
                          <p className="text-white">{item.name} ({item.variant_label || `${item.volume_ml}ml`})</p>
                          <p className="text-xs text-ink-500">Qty: {item.quantity} × {formatPrice(item.price)}</p>
                        </div>
                        <span className="text-white">{formatPrice(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="mt-6 space-y-2 border-t border-ink-800 pt-6 text-sm">
                  <div className="flex justify-between text-ink-300"><span>Subtotal</span><span className="text-white">{formatPrice(viewing.subtotal)}</span></div>
                  {viewing.discount > 0 && <div className="flex justify-between text-emerald-400"><span>Discount</span><span>-{formatPrice(viewing.discount)}</span></div>}
                  <div className="flex justify-between text-ink-300"><span>Shipping</span><span className="text-white">{formatPrice(viewing.shipping_cost)}</span></div>
                  <div className="flex justify-between text-ink-300"><span>Tax</span><span className="text-white">{formatPrice(viewing.tax)}</span></div>
                  <div className="flex justify-between border-t border-ink-800 pt-2 font-serif text-lg"><span className="text-white">Total</span><span className="text-gold">{formatPrice(viewing.total)}</span></div>
                </div>

                {/* Payment + status */}
                <div className="mt-6 grid gap-4 border-t border-ink-800 pt-6 sm:grid-cols-2">
                  <div>
                    <p className="text-xs uppercase tracking-wide-sm text-ink-500">Payment Method</p>
                    <p className="mt-1 text-sm text-white">{PAYMENT_METHOD_LABELS[viewing.payment_method] || viewing.payment_method}</p>
                    <div className="mt-2">
                      <p className="text-xs uppercase tracking-wide-sm text-ink-500">Payment Status</p>
                      <select
                        value={viewing.payment_status}
                        onChange={(e) => updatePaymentStatus(viewing.id, e.target.value)}
                        className={`mt-1 cursor-pointer border bg-transparent px-2 py-1 text-xs ${PAYMENT_STATUS_COLORS[viewing.payment_status] || ''}`}
                      >
                        {(viewing.payment_method === 'manual' ? PAYMENT_VERIFICATION_STATUSES : []).map((s) => (
                          <option key={s} value={s} className="bg-black-card text-white">{PAYMENT_STATUS_LABELS[s]}</option>
                        ))}
                        {(['pending','paid','failed','refunded'] as const).map((s) => (
                          <option key={s} value={s} className="bg-black-card text-white">{PAYMENT_STATUS_LABELS[s]}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide-sm text-ink-500">Order Status</p>
                    <div className="mt-1">
                      <StatusSelect value={viewing.order_status} updating={updatingId === viewing.id} onChange={(s) => updateStatus(viewing.id, s)} paymentMethod={viewing.payment_method} />
                    </div>
                  </div>
                </div>

                <StatusHistory orderId={viewing.id} status={viewing.order_status} />

                <ShipmentForm key={viewing.id} order={viewing} onSaved={(patch) => {
                  setViewing({ ...viewing, ...patch });
                  setOrders((prev) => prev.map((o) => (o.id === viewing.id ? { ...o, ...patch } : o)));
                }} />

                <AdminNote key={`note-${viewing.id}`} orderId={viewing.id} />

                <OrderNotifications key={`notify-${viewing.id}`} order={viewing} />

                {/* Courier tracking link */}
                <div className="mt-6 border-t border-ink-800 pt-6">
                  <p className="text-xs uppercase tracking-wide-sm text-gold">Courier Tracking Link (TCS, Leopard, etc.)</p>
                  <CourierLinkForm order={viewing} onSaved={(url) => {
                    const updated = { ...viewing, courier_tracking_url: url };
                    setViewing(updated);
                    setOrders((prev) => prev.map((o) => (o.id === viewing.id ? updated : o)));
                  }} />
                </div>

                {/* Payment receipt */}
                {viewing.payment_receipt_url && (
                  <div className="mt-6 border-t border-ink-800 pt-6">
                    <p className="mb-2 text-xs uppercase tracking-wide-sm text-gold">Payment Receipt</p>
                    <div className="overflow-hidden border border-ink-700 bg-black-soft">
                      <a href={receiptLink} target="_blank" rel="noopener noreferrer">
                        <img src={receiptLink} alt="Payment receipt" className="max-h-80 w-full object-contain" />
                      </a>
                    </div>
                    <p className="mt-2 text-xs text-ink-500">Click image to open full size</p>
                  </div>
                )}
                {!viewing.payment_receipt_url && viewing.payment_method !== 'cod' && (
                  <div className="mt-6 border-t border-ink-800 pt-6">
                    <p className="text-xs uppercase tracking-wide-sm text-ink-500">Payment Receipt</p>
                    <p className="mt-2 flex items-center gap-2 text-sm text-ink-400"><ImageIcon size={16} /> No receipt uploaded</p>
                  </div>
                )}

                {/* Notes */}
                <div className="mt-6 border-t border-ink-800 pt-6">
                  <p className="text-xs uppercase tracking-wide-sm text-ink-500">Order Notes</p>
                  {viewing.notes ? (
                    <p className="mt-1 text-sm text-ink-300">{viewing.notes}</p>
                  ) : (
                    <p className="mt-1 text-sm text-ink-600">No notes for this order.</p>
                  )}
                </div>

                {/* Invoice download */}
                <div className="mt-6 border-t border-ink-800 pt-6">
                  <button onClick={() => downloadInvoice(viewing, true)} disabled={downloadingInvoice === viewing.id} className="btn-outline mb-3 flex w-full items-center justify-center gap-2">
                    <Printer size={14} /> Print Invoice
                  </button>
                  <button
                    onClick={() => downloadInvoice(viewing)}
                    disabled={downloadingInvoice === viewing.id}
                    className="flex w-full items-center justify-center gap-2 border border-gold/40 bg-gold/10 py-3 text-sm font-medium text-gold transition-colors hover:bg-gold/20 disabled:opacity-50"
                  >
                    {downloadingInvoice === viewing.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Download Invoice
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CourierLinkForm({ order, onSaved }: { order: Order; onSaved: (url: string) => void }) {
  const { toast } = useToast();
  const [url, setUrl] = useState(order.courier_tracking_url || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      toast('Please paste the courier tracking link first', 'error');
      return;
    }

    try {
      new URL(trimmed);
    } catch {
      toast('That does not look like a valid link', 'error');
      return;
    }

    setSaving(true);
    const { data, error } = await supabase.functions.invoke('send-tracking-link', {
      body: { order_id: order.id, tracking_url: trimmed },
    });
    setSaving(false);

    if (error) {
      toast(`Failed to save/send: ${error.message}`, 'error');
      return;
    }

    if (data?.email_sent) toast('Tracking link saved and emailed to customer');
    else toast(`Tracking link saved, but no email was sent${data?.email_error ? `: ${data.email_error}` : ''}`, 'error');
    onSaved(trimmed);
  };

  return (
    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://www.tcsexpress.com/track/..."
        className="input-luxe flex-1"
      />
      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center justify-center gap-2 border border-gold/40 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition-colors hover:bg-gold/20 disabled:opacity-50"
      >
        {saving ? <Loader2 size={13} className="animate-spin" /> : <Package size={13} />}
        {order.courier_tracking_url ? 'Update & Notify' : 'Save & Notify'}
      </button>
    </div>
  );
}

function ShipmentForm({ order, onSaved }: { order: Order; onSaved: (patch: Partial<Order>) => void }) {
  const { toast } = useToast();
  const [courier, setCourier] = useState(order.courier_name || '');
  const [tracking, setTracking] = useState(order.tracking_number || '');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const patch = { courier_name: courier.trim() || null, tracking_number: tracking.trim() || null };
    const { error } = await supabase.from('orders').update(patch).eq('id', order.id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Courier details saved');
    onSaved(patch);
  };

  return (
    <form onSubmit={save} className="mt-6 grid gap-2 border-t border-ink-800 pt-6 sm:grid-cols-[1fr_1fr_auto]">
      <input value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={60} placeholder="Courier name" aria-label="Courier name" className="input-luxe" />
      <input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={80} placeholder="Tracking number" aria-label="Tracking number" className="input-luxe" />
      <button type="submit" className="btn-outline">Save</button>
    </form>
  );
}

function AdminNote({ orderId }: { orderId: string }) {
  const { toast } = useToast();
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('order_admin_notes').select('note').eq('order_id', orderId).maybeSingle()
      .then(({ data, error }) => { if (!error) setNote(data?.note ?? ''); });
  }, [orderId]);

  const save = async () => {
    const { error } = await supabase.from('order_admin_notes')
      .upsert({ order_id: orderId, note: (note ?? '').trim(), updated_at: new Date().toISOString() });
    toast(error ? error.message : 'Note saved', error ? 'error' : undefined);
  };

  // Stays disabled until the saved note has loaded, so it cannot be overwritten blank.
  return (
    <div className="mt-6 border-t border-ink-800 pt-6">
      <label className="text-xs uppercase tracking-wide-sm text-gold" htmlFor="admin-note">Private admin note</label>
      <textarea id="admin-note" rows={3} maxLength={2000} value={note ?? ''} disabled={note === null} onChange={(e) => setNote(e.target.value)} className="input-luxe mt-2 w-full" />
      <button onClick={save} disabled={note === null} className="btn-outline mt-2 disabled:opacity-50">Save note</button>
    </div>
  );
}

function StatusHistory({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [rows, setRows] = useState<{ id: number; new_status: OrderStatus; created_at: string; changed_by: string | null }[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    setRows([]);
    (async () => {
      const { data } = await supabase.from('order_status_history').select('id, new_status, created_at, changed_by').eq('order_id', orderId).order('id');
      const ids = [...new Set((data ?? []).map((r) => r.changed_by).filter(Boolean))];
      const { data: people } = ids.length ? await supabase.from('profiles').select('id, full_name').in('id', ids) : { data: [] };
      if (!live) return;
      setRows(data ?? []);
      setNames(Object.fromEntries((people ?? []).map((p) => [p.id, p.full_name || 'Admin'])));
    })();
    return () => { live = false; };
  }, [orderId, status]);

  return (
    <div className="mt-6 border-t border-ink-800 pt-6">
      <p className="text-xs uppercase tracking-wide-sm text-gold">Status History</p>
      {rows.length === 0 && <p className="mt-2 text-sm text-ink-400">No changes recorded for this order.</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="flex justify-between gap-4">
            <span className="text-white">{ORDER_STATUS_LABELS[r.new_status]}{r.changed_by && names[r.changed_by] && <span className="text-ink-500"> by {names[r.changed_by]}</span>}</span>
            <span className="text-ink-500">{formatDateTime(r.created_at)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusSelect({ value, updating, onChange, paymentMethod }: { value: OrderStatus; updating: boolean; onChange: (s: OrderStatus) => void; paymentMethod: Order['payment_method']; }) {
  const available = ALL_ORDER_STATUSES.filter((s) => {
    if (s === 'pending_verification' && paymentMethod !== 'manual') return false;
    return true;
  });
  return (
    <div className="relative inline-flex items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as OrderStatus)}
        disabled={updating}
        className={`cursor-pointer appearance-none border bg-transparent py-1 pl-2 pr-7 text-[10px] ${ORDER_STATUS_COLORS[value]} disabled:cursor-wait`}
        aria-label="Change order status"
      >
        {available.map((s) => (
          <option key={s} value={s} className="bg-black-card text-white">{ORDER_STATUS_LABELS[s]}</option>
        ))}
      </select>
      <ChevronDown size={12} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-ink-500" />
      {updating && <Loader2 size={12} className="ml-1 animate-spin text-gold" />}
    </div>
  );
}
