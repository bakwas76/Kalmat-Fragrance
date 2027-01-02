import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Resend } from "npm:resend";
import { requireAdmin } from "../_shared/require-admin.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

if (!RESEND_API_KEY) {
  throw new Error("RESEND_API_KEY is missing");
}

const resend = new Resend(RESEND_API_KEY);
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const denied = await requireAdmin(req, corsHeaders);
  if (denied) return denied;

  try {
    const body = await req.json();

    const {
      subject,
      title,
      message,
      subscribers,
    } = body;

    if (!Array.isArray(subscribers) || subscribers.length === 0) {
      return new Response(
        JSON.stringify({ error: "No subscribers found" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    let sent = 0;

    for (const email of subscribers) {
      if (!email || typeof email !== "string") continue;

      try {
        const { error: sendError } = await resend.emails.send({
          from: "Kalmat Fragrance <orders@kalmatfragrance.store>",
          to: email,
          subject: subject || "New Launch — Kalmat Fragrance",

          html: `
            <div style="background:#0F0F0F;padding:30px;font-family:Arial,sans-serif;">
              <div style="max-width:600px;margin:auto;background:#ffffff;padding:40px;border-radius:8px;">

                <div style="text-align:center;">
                  <h1 style="color:#C9A227;font-family:Georgia,serif;">
                    Kalmat Fragrance
                  </h1>

                  <p style="color:#777;font-size:12px;letter-spacing:2px;">
                    THE ART OF LUXURY PERFUMERY
                  </p>
                </div>

                <hr style="border:0;border-top:1px solid #eee;margin:30px 0;">

                <h2 style="color:#111;font-family:Georgia,serif;">
                  ${esc(title || "Something New Has Arrived")}
                </h2>

                <p style="color:#555;font-size:15px;line-height:1.7;">
                  ${esc(message || "Discover our latest fragrance launch from Kalmat Fragrance.")}
                </p>

                <div style="text-align:center;margin-top:30px;">
                  <a
                    href="https://www.kalmatfragrance.store/shop"
                    style="
                      display:inline-block;
                      background:#C9A227;
                      color:#0F0F0F;
                      text-decoration:none;
                      padding:14px 28px;
                      font-weight:bold;
                      border-radius:5px;
                    "
                  >
                    EXPLORE NEW ARRIVALS
                  </a>
                </div>

                <p style="margin-top:40px;color:#999;font-size:11px;text-align:center;">
                  You are receiving this email because you subscribed to the
                  Kalmat Fragrance newsletter.
                </p>

              </div>
            </div>
          `,
        });

        if (sendError) throw new Error(sendError.message);
        sent++;
      } catch (emailError) {
        console.error("EMAIL_FAILED:", email, emailError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent,
        total: subscribers.length,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.error("NEWSLETTER_ERROR:", error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error
          ? error.message
          : String(error),
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});