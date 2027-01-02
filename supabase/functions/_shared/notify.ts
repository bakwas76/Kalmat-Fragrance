import { Resend } from "npm:resend";
import { buildEmail, DEFAULT_STORE } from "./email.ts";

const FROM = "orders@kalmatfragrance.store";

export type Notified = { sent: boolean; skipped?: boolean; error?: string };

/** Sends one order email and writes the result to notification_logs. Never throws. */
// deno-lint-ignore no-explicit-any
export async function notify(db: any, order: any, type: string, pdfBase64?: string): Promise<Notified> {
  try {
    const [{ data: store }, { data: prefs }] = await Promise.all([
      db.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      db.from("notification_settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (prefs?.disabled?.includes(type)) return { sent: false, skipped: true };
    const email = buildEmail(type, order, { ...DEFAULT_STORE, ...store });
    if (!email) return { sent: false, skipped: true };
    const to = type === "admin_new_order" ? prefs?.admin_email ?? "idpes5504@gmail.com" : order.email;

    const { data: log } = await db.from("notification_logs")
      .insert({ order_id: order.id, channel: "email", type, recipient: to, status: "pending" })
      .select("id").single();

    const key = Deno.env.get("RESEND_API_KEY");
    let error = key ? "" : "RESEND_API_KEY is not set";
    // shortcut: one immediate retry plus the admin's Retry button, add a scheduled queue if failures become common.
    for (let attempt = 0; key && attempt < 2; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 1200));
      try {
        // Resend reports failures in `error`, it does not throw.
        const res = await new Resend(key).emails.send({
          from: `${(store?.store_name ?? DEFAULT_STORE.store_name).replace(/[<>"]/g, "")} <${FROM}>`,
          to,
          subject: email.subject,
          html: email.html,
          replyTo: store?.support_email || undefined,
          attachments: pdfBase64 ? [{ filename: `invoice-${order.order_number}.pdf`, content: pdfBase64 }] : undefined,
        });
        error = res.error?.message ?? "";
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
      }
      if (!error) break;
    }

    if (error) console.error("EMAIL_FAILED", type, order.order_number, error);
    if (log) await db.from("notification_logs").update({ status: error ? "failed" : "sent", error: error || null }).eq("id", log.id);
    return error ? { sent: false, error } : { sent: true };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error("NOTIFY_ERROR", error);
    return { sent: false, error };
  }
}
