import { createClient } from "npm:@supabase/supabase-js@2.57.4";

// verify_jwt also accepts the public anon key, so each admin function must check the user itself.
export async function requireAdmin(req: Request, headers: Record<string, string>): Promise<Response | null> {
  const deny = (status: number, error: string) =>
    new Response(JSON.stringify({ error }), { status, headers: { ...headers, "Content-Type": "application/json" } });

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return deny(401, "Sign in required");

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return deny(401, "Sign in required");

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  return profile?.is_admin === true ? null : deny(403, "Admin access required");
}
