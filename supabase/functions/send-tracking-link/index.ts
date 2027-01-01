import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { Resend } from "npm:resend";
import { requireAdmin } from "../_shared/require-admin.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
if (!RESEND_API_KEY) {
  throw new Error("RESEND_API_KEY is missing");
}
const resend = new Resend(RESEND_API_KEY);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const BRAND_NAME = "Kalmat Fragrance";
const FROM_EMAIL = "orders@kalmatfragrance.store";

interface RequestBody {
  order_id: string;
  tracking_url: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const denied = await requireAdmin(req, corsHeaders);
  if (denied) return denied;

  try {
    const { order_id, tracking_url } = (await req.json()) as RequestBody;

    if (!order_id || !tracking_url) {
      return new Response(
        JSON.stringify({ error: "order_id and tracking_url are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let validUrl: string;
    try {
      validUrl = new URL(tracking_url).toString();
    } catch {
      return new Response(
        JSON.stringify({ error: "tracking_url is not a valid URL" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Save the tracking link on the order (idempotent — safe to call again)
    const { data: order, error: updateError } = await supabase
      .from("orders")
      .update({ courier_tracking_url: validUrl })
      .eq("id", order_id)
      .select()
      .single();

    if (updateError || !order) {
      return new Response(
        JSON.stringify({ error: "Order not found or could not be updated", detail: updateError?.message }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const html = `
    <div style="background:#0F0F0F;padding:20px">
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden">
        <div style="background:#0F0F0F;color:#C9A227;padding:30px;text-align:center">
          <h1 style="margin:0;font-size:26px;font-family:Georgia,serif">${BRAND_NAME}</h1>
          <p style="margin:6px 0 0;color:#999;font-size:12px;letter-spacing:2px">THE ART OF LUXURY PERFUMERY</p>
        </div>
        <div style="padding:32px">
          <span style="display:inline-block;padding:6px 14px;border-radius:20px;background:#f9731622;color:#f97316;font-size:12px;font-weight:bold;letter-spacing:0.5px">COURIER TRACKING ADDED</span>
          <h2 style="color:#0F0F0F;font-family:Georgia,serif;font-size:21px;margin:16px 0 4px">Hi ${order.customer_name},</h2>
          <p style="color:#666;font-size:15px;margin:0 0 24px">
            Your order has been handed over to our courier partner. You can now track its delivery in real time using the button below.
          </p>

          <div style="background:#f9f9f9;padding:16px;border-radius:6px;margin-bottom:24px">
            <p style="margin:0 0 6px;font-size:13px;color:#999">Order Number</p>
            <p style="margin:0;font-size:18px;font-weight:bold;color:#0F0F0F">${order.order_number}</p>
            <div style="text-align:center;margin-top:20px">
              <a href="${validUrl}" style="display:inline-block;background:#C9A227;color:#0F0F0F;text-decoration:none;padding:14px 28px;border-radius:6px;font-size:14px;font-weight:bold;letter-spacing:1px;">
                TRACK WITH COURIER
              </a>
            </div>
          </div>

          <p style="margin-top:28px;color:#999;font-size:12px;text-align:center">
            Questions about your order? Just reply to this email or contact ${BRAND_NAME}.
          </p>
        </div>
      </div>
    </div>`;

    let emailSent = false;
    let emailError: string | null = null;

    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: order.email,
        subject: `Your order is trackable with courier - Order #${order.order_number}`,
        html,
      });
      emailSent = true;
    } catch (err) {
      emailError = err instanceof Error ? err.message : String(err);
      console.error("RESEND_ERROR:", emailError);
    }

    return new Response(
      JSON.stringify({ success: true, email_sent: emailSent, email_error: emailError }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("FUNCTION ERROR:", message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});