// Email templates. No imports, so node can test them.
export const STATUS_TEXT: Record<string, [subject: string, message: string]> = {
  confirmed: ["Your order has been confirmed", "Your order is confirmed and our team is getting it ready."],
  processing: ["Your order is being processed", "Your fragrances are being prepared for packing."],
  packed: ["Your order has been packed", "Your order is packed and ready for the courier."],
  shipped: ["Your order has been shipped", "Your order is with the courier and on its way to you."],
  out_for_delivery: ["Your order is out for delivery", "Please keep your phone reachable for the courier."],
  delivered: ["Your order has been delivered", "We hope you love your new fragrance. Thank you for choosing us."],
  cancelled: ["Your order has been cancelled", "Your order has been cancelled. If you did not ask for this, please contact us."],
  declined: ["Your order has been declined", "Your order could not be accepted. Please contact us for more information."],
  refund_requested: ["Your refund request is being reviewed", "We have recorded your refund request and will contact you after review."],
  refunded: ["Your order has been refunded", "A refund has been issued. It can take a few business days to appear."],
};

const PAYMENT_TEXT: Record<string, [string, string]> = {
  verified: ["Your payment is verified", "We have checked your payment. Thank you."],
  paid: ["Your payment is received", "Your payment has been received. Thank you."],
  rejected: ["We could not verify your payment", "Your payment receipt could not be verified. Please contact us."],
  failed: ["Your payment did not go through", "The payment for this order failed. Please contact us."],
  refunded: ["Your payment has been refunded", "Your payment has been refunded. It can take a few business days to appear."],
};

export type Store = { store_name: string; logo_url: string; support_email: string; support_phone: string; shipping_info: string };
export const DEFAULT_STORE: Store = {
  store_name: "Kalmat Fragrance", logo_url: "", support_email: "", support_phone: "+92 321 9247773",
  shipping_info: "Delivery within 3-5 business days in Pakistan",
};

// deno-lint-ignore no-explicit-any
type Order = any;

export const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rs = (v: unknown) => `Rs ${Number(v).toLocaleString("en-PK")}`;
const isWeb = (url: unknown) => typeof url === "string" && /^https?:\/\//i.test(url);
const METHOD: Record<string, string> = { cod: "Cash on Delivery", manual: "Manual Payment" };

/** Returns null when there is nothing to tell for this type. */
export function buildEmail(type: string, order: Order, store: Store): { subject: string; html: string } | null {
  let text: [string, string] | undefined;
  if (type === "order_confirmation") text = ["Order Confirmation", "Thank you for your order. We will prepare your fragrances with care."];
  else if (type === "admin_new_order") text = ["New Order Received", "A new order has been placed."];
  else if (type === "payment_update") text = PAYMENT_TEXT[order.payment_status];
  else if (type === "tracking") text = isWeb(order.courier_tracking_url) ? ["Your order can now be tracked", "Your order has been handed to our courier."] : undefined;
  else text = STATUS_TEXT[type];
  if (!text) return null;

  const [subject, message] = text;
  const admin = type === "admin_new_order";
  const ship = order.shipping_address ?? {};
  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 0;color:#6b5b5e">${label}</td><td style="padding:4px 0;text-align:right">${value}</td></tr>`;
  const button = (url: string, label: string) =>
    `<p style="text-align:center;margin:24px 0 0"><a href="${esc(url)}" style="display:inline-block;background:#A10B2B;color:#F5F5B8;text-decoration:none;padding:14px 28px;border-radius:24px;font-weight:bold;font-size:13px">${label}</a></p>`;
  const items = (order.items ?? []).map((i: Order) =>
    row(`${esc(i.name)} (${esc(i.variant_label || `${i.volume_ml}ml`)}) × ${esc(i.quantity)}`, rs(i.price * i.quantity))).join("");
  const tracking = [
    order.courier_name && row("Courier", esc(order.courier_name)),
    order.tracking_number && row("Tracking number", esc(order.tracking_number)),
  ].filter(Boolean).join("");
  const table = (rows: string) => `<table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #eadfdf;margin-top:16px">${rows}</table>`;
  const trackUrl = `https://www.kalmatfragrance.store/track-order?order=${encodeURIComponent(order.order_number)}&email=${encodeURIComponent(order.email)}`;

  const html = `<div style="background:#2a0a10;padding:20px;font-family:Arial,sans-serif;color:#1c1012">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">
<div style="background:#A10B2B;color:#F5F5B8;padding:24px;text-align:center">
${isWeb(store.logo_url) ? `<img src="${esc(store.logo_url)}" alt="${esc(store.store_name)}" style="max-height:64px">` : `<h1 style="margin:0;font-family:Georgia,serif;font-size:26px">${esc(store.store_name)}</h1>`}
</div>
<div style="padding:28px">
<h2 style="font-family:Georgia,serif;font-size:20px;margin:0 0 8px">${esc(subject)}</h2>
<p style="margin:0;line-height:1.6">${admin ? "" : `Hi ${esc(order.customer_name)}, `}${esc(message)}</p>
<p style="margin:16px 0 0">Order <strong>${esc(order.order_number)}</strong></p>
${table(items + row("Subtotal", rs(order.subtotal)) + (Number(order.discount) > 0 ? row("Discount", `-${rs(order.discount)}`) : "") + row("Shipping", Number(order.shipping_cost) === 0 ? "Free" : rs(order.shipping_cost)) + row("<strong>Total</strong>", `<strong>${rs(order.total)}</strong>`))}
${table(row("Payment", esc(METHOD[order.payment_method] ?? order.payment_method)) + row("Payment status", esc(String(order.payment_status ?? "").replace(/_/g, " "))))}
${table((admin ? row("Name", esc(order.customer_name)) + row("Email", esc(order.email)) : "") + row("Phone", esc(order.phone)) + row("Address", `${esc(ship.address_line)}, ${esc(ship.city)}`) + tracking)}
${isWeb(order.courier_tracking_url) ? button(order.courier_tracking_url, "TRACK WITH COURIER") : ""}
${admin ? "" : button(trackUrl, "TRACK YOUR ORDER")}
${type === "order_confirmation" && store.shipping_info ? `<p style="text-align:center;font-size:12px;color:#6b5b5e">${esc(store.shipping_info)}</p>` : ""}
<p style="margin:28px 0 0;text-align:center;font-size:12px;color:#6b5b5e">${esc([store.store_name, store.support_phone, store.support_email].filter(Boolean).join(" · "))}</p>
</div></div></div>`;

  return { subject: `${subject} - Order #${order.order_number}`, html };
}
