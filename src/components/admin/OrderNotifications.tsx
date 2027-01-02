import { useCallback, useEffect, useState } from 'react';
import { MessageCircle, RotateCcw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/types';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/contexts/ToastContext';
import { useStoreSettings } from '@/lib/storeSettings';
import { WHATSAPP_KINDS, defaultKind, waPhone, whatsappMessage, type WhatsAppKind } from '@/lib/whatsapp';

interface Log {
  id: number; channel: 'email' | 'whatsapp'; type: string; recipient: string; error: string | null; created_at: string;
  status: 'pending' | 'sent' | 'failed' | 'prepared' | 'manually_sent';
}

const STATUS_LABELS = { pending: 'Sending', sent: 'Sent', failed: 'Failed', prepared: 'Prepared', manually_sent: 'Manually sent' };

export default function OrderNotifications({ order }: { order: Order }) {
  const { toast } = useToast();
  const { store_name } = useStoreSettings();
  const [logs, setLogs] = useState<Log[]>([]);
  const [kind, setKind] = useState<WhatsAppKind>(defaultKind(order.order_status));
  const [busy, setBusy] = useState(false);
  const phone = waPhone(order.phone);

  const load = useCallback(async () => {
    const { data } = await supabase.from('notification_logs').select('*').eq('order_id', order.id).order('id', { ascending: false });
    setLogs((data as Log[]) ?? []);
  }, [order.id]);
  // Reload when the order changes; the server writes email rows a moment later.
  useEffect(() => {
    load();
    const timer = setTimeout(load, 4000);
    return () => clearTimeout(timer);
  }, [load, order.order_status, order.payment_status]);
  useEffect(() => { setKind(defaultKind(order.order_status)); }, [order.order_status]);

  const prepared = async () => {
    const { error } = await supabase.from('notification_logs')
      .insert({ order_id: order.id, channel: 'whatsapp', type: kind, recipient: phone, status: 'prepared' });
    if (error) toast(error.message, 'error');
    load();
  };

  const mark = async (id: number, status: 'manually_sent' | 'failed') => {
    const { error } = await supabase.from('notification_logs').update({ status }).eq('id', id);
    if (error) toast(error.message, 'error');
    load();
  };

  const retry = async (log: Log) => {
    setBusy(true);
    const { data, error } = await supabase.functions.invoke('update-order-status', { body: { order_id: order.id, type: log.type } });
    setBusy(false);
    if (data?.email_sent) toast('Email sent');
    else toast(data?.email_error || (data?.skipped ? 'This email type is switched off or no longer applies' : error?.message) || 'Email was not sent', 'error');
    load();
  };

  const link = 'text-xs text-gold underline hover:text-gold-light disabled:opacity-50';

  return (
    <div className="mt-6 border-t border-ink-800 pt-6">
      <p className="text-xs uppercase tracking-wide-sm text-gold">WhatsApp</p>
      {phone ? (
        <>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <select value={kind} onChange={(e) => setKind(e.target.value as WhatsAppKind)} className="input-luxe flex-1" aria-label="WhatsApp message">
              {Object.entries(WHATSAPP_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <a href={`https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage(kind, order, store_name))}`} target="_blank" rel="noopener noreferrer" onClick={prepared} className="btn-outline flex items-center justify-center gap-2">
              <MessageCircle size={14} /> Open WhatsApp
            </a>
          </div>
          <p className="mt-2 text-xs text-ink-500">This only opens WhatsApp with the message ready. Press Send there, then mark it as sent here.</p>
          {!logs.some((l) => l.channel === 'whatsapp') && <p className="mt-1 text-xs text-ink-500">Status: Not sent</p>}
        </>
      ) : <p className="mt-2 text-sm text-rose-400">This phone number cannot be used on WhatsApp.</p>}

      <p className="mt-6 text-xs uppercase tracking-wide-sm text-gold">Notification log</p>
      {logs.length === 0 && <p className="mt-2 text-sm text-ink-400">Nothing recorded for this order.</p>}
      <ul className="mt-2 space-y-2 text-sm">
        {logs.map((l) => (
          <li key={l.id} className="border-b border-ink-800/60 pb-2">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-white">{l.channel === 'email' ? 'Email' : 'WhatsApp'}: {l.type.replace(/_/g, ' ')}</span>
              <span className={l.status === 'failed' ? 'text-rose-400' : 'text-ink-300'}>{STATUS_LABELS[l.status]}</span>
            </div>
            <p className="text-xs text-ink-500">{l.recipient} · {formatDateTime(l.created_at)}</p>
            {l.error && <p className="break-words text-xs text-rose-400">{l.error}</p>}
            {l.channel === 'email' && l.status === 'failed' && (
              <button onClick={() => retry(l)} disabled={busy} className={`${link} mt-1 inline-flex items-center gap-1`}><RotateCcw size={11} /> Retry</button>
            )}
            {l.channel === 'whatsapp' && l.status === 'prepared' && (
              <div className="mt-1 flex gap-4">
                <button onClick={() => mark(l.id, 'manually_sent')} className={link}>I sent it</button>
                <button onClick={() => mark(l.id, 'failed')} className={link}>It failed</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
