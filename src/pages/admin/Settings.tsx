import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/contexts/ToastContext';
import { clearSettingsCache, type StoreSettings } from '@/lib/storeSettings';

const FIELDS: [keyof StoreSettings, string, string?][] = [
  ['store_name', 'Store name'],
  ['logo_url', 'Logo image link (used in emails)', 'Leave empty to show the store name'],
  ['support_email', 'Store / support email', 'Shown on the site; customer replies go here'],
  ['support_phone', 'Support phone'],
  ['whatsapp_number', 'WhatsApp business number', 'Digits only with country code, e.g. 923001234567'],
  ['shipping_info', 'Shipping information (order confirmation email)'],
  ['payment_account_name', 'Payment receiver name'],
  ['payment_account_number', 'JazzCash / account number'],
];

const EMAILS = {
  order_confirmation: 'Order confirmation (customer)',
  admin_new_order: 'New order alert (you)',
  payment_update: 'Payment verification update',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  tracking: 'Courier tracking link',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  declined: 'Declined',
  refund_requested: 'Refund requested',
  refunded: 'Refunded',
};

export default function AdminSettings() {
  const { toast } = useToast();
  const [store, setStore] = useState<StoreSettings | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [disabled, setDisabled] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      supabase.from('store_settings').select('*').eq('id', 1).single(),
      supabase.from('notification_settings').select('*').eq('id', 1).single(),
    ]).then(([s, n]) => {
      if (s.error || n.error) { setError((s.error || n.error)!.message); return; }
      setStore(s.data as StoreSettings);
      setAdminEmail(n.data.admin_email);
      setDisabled(n.data.disabled);
    });
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setSaving(true);
    const values = Object.fromEntries(FIELDS.map(([k]) => [k, store[k].trim()]));
    const results = await Promise.all([
      supabase.from('store_settings').update(values).eq('id', 1),
      supabase.from('notification_settings').update({ admin_email: adminEmail.trim(), disabled }).eq('id', 1),
    ]);
    setSaving(false);
    const failed = results.find((r) => r.error)?.error;
    if (failed) { toast(failed.message, 'error'); return; }
    clearSettingsCache();
    toast('Settings saved');
  };

  if (error) return <p role="alert" className="text-sm text-rose-400">Could not load settings: {error}</p>;
  if (!store) return <p className="text-sm text-ink-400">Loading...</p>;

  return (
    <form onSubmit={save} className="max-w-2xl space-y-8">
      <h1 className="font-serif text-3xl text-white">Settings</h1>

      <section className="space-y-4">
        {FIELDS.map(([key, label, hint]) => (
          <label key={key} className="block text-sm text-ink-300">{label}
            <input
              value={store[key]}
              onChange={(e) => setStore({ ...store, [key]: e.target.value })}
              required={!['logo_url', 'support_email', 'shipping_info'].includes(key)}
              type={key === 'support_email' ? 'email' : key === 'logo_url' ? 'url' : 'text'}
              pattern={key === 'whatsapp_number' ? '[0-9]{10,15}' : undefined}
              maxLength={300}
              className="input-luxe mt-1 block w-full"
            />
            {hint && <span className="mt-1 block text-xs text-ink-500">{hint}</span>}
          </label>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">Email notifications</h2>
        <label className="block text-sm text-ink-300">Send new order alerts to
          <input type="email" required value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} className="input-luxe mt-1 block w-full" />
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(EMAILS).map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 py-1 text-sm text-ink-300">
              <input type="checkbox" className="h-4 w-4 accent-gold" checked={!disabled.includes(key)}
                onChange={(e) => setDisabled(e.target.checked ? disabled.filter((d) => d !== key) : [...disabled, key])} />
              {label}
            </label>
          ))}
        </div>
      </section>

      <button type="submit" disabled={saving} className="btn-outline disabled:opacity-50">{saving ? 'Saving...' : 'Save settings'}</button>
    </form>
  );
}
