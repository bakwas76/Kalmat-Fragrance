// Click-to-chat only: nothing here sends a message. No imports, so node can test it.
export const WHATSAPP_KINDS = {
  confirmation: 'Order confirmation',
  payment: 'Payment verification',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
} as const;
export type WhatsAppKind = keyof typeof WHATSAPP_KINDS;

type MessageOrder = {
  order_number: string; customer_name: string; total: number | string; order_status: string; payment_status: string;
  items: { name: string; quantity: number; variant_label?: string | null; volume_ml: number }[];
  courier_name?: string | null; tracking_number?: string | null; courier_tracking_url?: string | null;
};

const INTRO: Record<WhatsAppKind, string> = {
  confirmation: 'Thank you for your order. We have received it.',
  payment: 'This is an update about your payment.',
  processing: 'Your order is being prepared.',
  shipped: 'Your order has been shipped.',
  delivered: 'Your order has been delivered. We hope you love it.',
  cancelled: 'Your order has been cancelled. Please reply if you have any questions.',
};

export function defaultKind(status: string): WhatsAppKind {
  if (['processing', 'packed'].includes(status)) return 'processing';
  if (['shipped', 'out_for_delivery'].includes(status)) return 'shipped';
  if (status === 'delivered') return 'delivered';
  if (['cancelled', 'declined', 'refund', 'refund_requested', 'refunded'].includes(status)) return 'cancelled';
  return 'confirmation';
}

/** Pakistani numbers as typed by customers (0300..., +92 300..., 0092...) to the digits wa.me wants. */
export function waPhone(phone: string): string | null {
  let digits = phone.replace(/\D/g, '').replace(/^00/, '');
  if (/^0\d{10}$/.test(digits)) digits = `92${digits.slice(1)}`;
  else if (/^3\d{9}$/.test(digits)) digits = `92${digits}`;
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}

const words = (s: string) => s.replace(/_/g, ' ');

export function whatsappMessage(kind: WhatsAppKind, o: MessageOrder, storeName: string): string {
  return [
    `Assalam-o-alaikum ${o.customer_name},`,
    INTRO[kind],
    '',
    `Order: ${o.order_number}`,
    ...o.items.map((i) => `- ${i.name} (${i.variant_label || `${i.volume_ml}ml`}) x${i.quantity}`),
    `Total: Rs ${Number(o.total).toLocaleString('en-PK')}`,
    `Status: ${words(o.order_status)}`,
    kind === 'payment' && `Payment: ${words(o.payment_status)}`,
    o.courier_name && `Courier: ${o.courier_name}`,
    o.tracking_number && `Tracking number: ${o.tracking_number}`,
    o.courier_tracking_url && `Track: ${o.courier_tracking_url}`,
    '',
    storeName,
  ].filter((line) => typeof line === 'string').join('\n');
}
