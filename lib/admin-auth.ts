import { getAdminClient } from "./supabase-admin";

type Gate = { ok: true } | { ok: false; status: number; error: string };

// Server-side check: valid Supabase session + email on the ADMIN_EMAILS allow-list.
export async function requireAdmin(req: Request): Promise<Gate> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return { ok: false, status: 401, error: "Please sign in." };

  const { data, error } = await getAdminClient().auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (error || !email) return { ok: false, status: 401, error: "Please sign in." };

  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.includes(email) || !data.user?.email_confirmed_at) {
    return { ok: false, status: 403, error: "This account is not allowed here." };
  }
  return { ok: true };
}