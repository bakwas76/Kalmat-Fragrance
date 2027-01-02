import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { notify } from "../_shared/notify.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const BRAND_NAME = "Kalmat Fragrance";

const PAYMENT_LABELS: Record<string, string> = {
  cod: "Cash on Delivery",
  manual: "Manual Payment",
};



// WhatsApp Business API credentials (Meta Cloud API)
const ADMIN_WHATSAPP_NUMBER = "923219247773"; // 03219247773 in international format
const WHATSAPP_TOKEN = Deno.env.get("WHATSAPP_ADMIN_TOKEN") || "";
const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";

interface OrderItemInput {
  product_id: string;
  name: string;
  slug: string;
  price: number;
  quantity: number;
  bottle_shape: string;
  bottle_glass: string;
  bottle_cap: string;
  bottle_label: string;
  volume_ml: number;
  image_url?: string | null;
  variant_id?: string | null;
  variant_label?: string | null;
}

interface PlaceOrderBody {
  order_number: string;
  user_id?: string | null;
  customer_name: string;
  email: string;
  phone: string;
  billing_address: object;
  shipping_address: object;
  items: OrderItemInput[];
  subtotal: number;
  discount: number;
  shipping_cost: number;
  tax: number;
  total: number;
  payment_method: "cod" | "manual";
  payment_receipt_url?: string | null;
  coupon_code?: string | null;
  notes?: string | null;
  pdf_base64?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const json = (status: number, data: unknown) =>
    new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const input = (await req.json()) as PlaceOrderBody;

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Who is ordering comes from the session token; guests send the anon key, which has no user.
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    const { data: { user } } = await supabase.auth.getUser(token);

    // Only a receipt in our own bucket (file name, or the older public URL).
    const receipt = input.payment_receipt_url ?? null;
    const fileName = receipt?.replace(`${supabaseUrl}/storage/v1/object/public/payment-receipts/`, "");
    if (fileName && !/^receipt-[\w-]+\.\w{1,5}$/.test(fileName)) return json(400, { error: "Invalid receipt file" });

    // ---- 1. Prices, stock, coupon and totals are decided in the database ----
    const { data: placed, error: orderError } = await supabase.rpc("place_order", {
      p: { ...input, pdf_base64: undefined, user_id: user?.id ?? null },
    });
    if (orderError) {
      console.error("ORDER_ERROR:", orderError.code, orderError.message);
      // P0001 = our own "raise exception" messages, safe to show.
      return orderError.code === "P0001"
        ? json(409, { error: orderError.message })
        : json(500, { error: "Failed to create order. Please try again." });
    }
    const order = placed.order;
    // A retry: the order, stock and emails are already done.
    if (placed.duplicate) return json(200, { success: true, order });

    // Everything below uses the saved order, not what the browser sent.
    const body: PlaceOrderBody = { ...order, pdf_base64: input.pdf_base64 };
    // shortcut: the invoice PDF is still drawn by the browser (size and type checked only); generate it here if it is abused.
    if (body.pdf_base64 && (!body.pdf_base64.startsWith("JVBERi") || body.pdf_base64.length > 2_000_000)) {
      body.pdf_base64 = undefined;
    }

    // ---- 2. Build WhatsApp message ----
    const itemList = body.items
      .map((i) => `• ${i.name} (${i.variant_label || `${i.volume_ml}ml`}) x${i.quantity} — Rs ${(i.price * i.quantity).toLocaleString('en-PK')}`)
      .join("\n");

    const whatsappText =
      `*${BRAND_NAME} — New Order*\n\n` +
      `Order ID: ${body.order_number}\n` +
      `Customer: ${body.customer_name}\n` +
      `Phone: ${body.phone}\n` +
      `Email: ${body.email}\n\n` +
      `*Items:*\n${itemList}\n\n` +
      `Subtotal: Rs ${body.subtotal.toLocaleString('en-PK')}\n` +
      (body.discount > 0 ? `Discount: -Rs ${body.discount.toLocaleString('en-PK')}\n` : "") +
      `Shipping: Rs ${body.shipping_cost.toLocaleString('en-PK')}\n` +
      `*Total: Rs ${body.total.toLocaleString('en-PK')}*\n\n` +
      `Payment: ${body.payment_method === "cod" ? "Cash on Delivery" : PAYMENT_LABELS[body.payment_method] || body.payment_method}${body.payment_receipt_url ? " (Receipt attached)" : ""}\n\n` +
      `Shipping Address:\n${(body.shipping_address as { address_line?: string }).address_line || ""}, ${(body.shipping_address as { city?: string }).city || ""}`;

    // ---- 3. Emails. The order is already saved, so a mail problem never fails it. ----
    const owner = await notify(supabase, order, "admin_new_order", body.pdf_base64);
    const customer = await notify(supabase, order, "order_confirmation", body.pdf_base64);

    // ---- 4. Send WhatsApp Business API notification to admin ----
    if (WHATSAPP_TOKEN && WHATSAPP_PHONE_NUMBER_ID) {
      try {
        const orderTime = new Date().toLocaleString("en-PK", { timeZone: "Asia/Karachi" });
        const adminMessage =
          "📦 New Order Received\n\n" +
          `Order ID: ${body.order_number}\n` +
          `Customer Name: ${body.customer_name}\n` +
          `Phone: ${body.phone}\n` +
          `Email: ${body.email}\n` +
          `Address: ${(body.shipping_address as { address_line?: string }).address_line || ""}\n` +
          `City: ${(body.shipping_address as { city?: string }).city || ""}\n` +
          `Payment Method: ${PAYMENT_LABELS[body.payment_method] || body.payment_method}\n` +
          `Order Total: Rs ${body.total.toLocaleString("en-PK")}\n` +
          "Products:\n" +
          body.items.map((i) => `- ${i.name} (${i.variant_label || `${i.volume_ml}ml`}) × ${i.quantity}`).join("\n") +
          `\nOrder Time: ${orderTime}`;

        const waRes = await fetch(`https://graph.facebook.com/v20.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${WHATSAPP_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: ADMIN_WHATSAPP_NUMBER,
            type: "text",
            text: { body: adminMessage },
          }),
        });

        if (!waRes.ok) {
          console.error("WHATSAPP_ADMIN_ERROR", waRes.status, await waRes.text());
        } else {
          console.log("WHATSAPP_ADMIN_SENT", { order: body.order_number });
        }
      } catch (err) {
        console.error("WHATSAPP_ADMIN_ERROR", err instanceof Error ? err.message : String(err));
      }
    } else {
      console.log("WHATSAPP_ADMIN_SKIPPED");
    }

    return json(200, {
      success: true,
      order,
      whatsapp_text: whatsappText,
      whatsapp_url: `https://wa.me/?text=${encodeURIComponent(whatsappText)}`,
      owner_email_sent: owner.sent,
      customer_email_sent: customer.sent,
    });
  } catch (err) {
    console.error("FUNCTION ERROR:", err instanceof Error ? err.message : String(err));
    return json(500, { error: "Failed to create order. Please try again." });
  }
});
