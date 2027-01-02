import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { requireAdmin } from "../_shared/require-admin.ts";
import { notify } from "../_shared/notify.ts";
import { STATUS_TEXT } from "../_shared/email.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};
const OTHER_TYPES = ["order_confirmation", "admin_new_order", "payment_update", "tracking"];

// Sends (or re-sends) one order email. `new_status` is what older builds of the admin page send.
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  const denied = await requireAdmin(req, corsHeaders);
  if (denied) return denied;

  const json = (status: number, data: unknown) =>
    new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const { order_id, type, new_status } = await req.json();
    const kind = String(type ?? new_status ?? "");
    const isStatus = Object.hasOwn(STATUS_TEXT, kind);
    if (!order_id || !kind) return json(400, { error: "order_id and type are required" });
    if (!isStatus && !OTHER_TYPES.includes(kind)) return json(200, { success: true, email_sent: false });

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: order, error } = await db.from("orders").select("*").eq("id", order_id).single();
    if (error || !order) return json(404, { error: "Order not found" });
    // Never tell a customer about a status the order is no longer in.
    if (isStatus && order.order_status !== kind) return json(409, { error: "The order status has changed since then" });

    const result = await notify(db, order, kind);
    return json(200, { success: true, email_sent: result.sent, skipped: result.skipped ?? false, email_error: result.error ?? null });
  } catch (err) {
    console.error("FUNCTION ERROR:", err instanceof Error ? err.message : String(err));
    return json(500, { error: "Could not send the email" });
  }
});
