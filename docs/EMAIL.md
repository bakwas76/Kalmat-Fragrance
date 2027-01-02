# Email and WhatsApp

## Email (Resend)
- Secret `RESEND_API_KEY`: Supabase > Edge Functions > Secrets. Never in the front end or git.
- Sender `orders@kalmatfragrance.store`; the domain must stay verified in Resend (SPF and DKIM DNS records).
- Free plan (checked 2027-01-02): 100 emails a day, 3000 a month, one newsletter email per subscriber counts. An order uses 2, plus 1 per status change. Past the limit, sends show as Failed in the order's notification log.
- Every order email is logged in `notification_logs`. A failed send is tried twice, then can be re-sent with Retry. There is no scheduled queue. Retried confirmations carry no PDF. Newsletter emails are not logged.
- The sender address does not receive mail. Replies go to the support email set in Admin > Settings, so it must be a real inbox.
- Password reset and sign-up emails are sent by Supabase Auth, not by this code. Set custom SMTP (Resend) under Supabase > Authentication > Emails if the built-in limit is too low.

## WhatsApp
Click-to-chat (`wa.me`) only. It opens WhatsApp with a message ready; a person presses Send. Nothing is sent automatically and delivery cannot be confirmed: "Manually sent" means the admin said so.

## Deploy order
1. Apply `supabase/migrations/20270104000000_phase5_notifications.sql`.
2. Deploy `place-order`, `update-order-status`, `send-tracking-link`, `send-newsletter` (with `_shared`).
3. Deploy the website.
