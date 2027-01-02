import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { requireAdmin } from "../_shared/require-admin.ts";
import { notify } from "../_shared/notify.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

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
      if (!/^https?:/i.test(validUrl)) throw new Error("not a web link");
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

    const result = await notify(supabase, order, "tracking");

    return new Response(
      JSON.stringify({ success: true, email_sent: result.sent, email_error: result.error ?? null }),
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
