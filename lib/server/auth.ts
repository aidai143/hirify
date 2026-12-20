import "server-only";
import { createClient } from "@supabase/supabase-js";

// Every /api/* call must carry the Supabase access token of a signed-in user.
// The token is verified by Supabase itself, so it cannot be forged in the browser.
export type AuthResult = { ok: true; userId: string } | { ok: false; status: number; message: string };

// Simple per-user limit so one account cannot burn the AI key.
// In-memory: on serverless hosting each instance counts separately, so this is a brake, not a guarantee.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 120;
const hits = new Map<string, number[]>();

function allowed(userId: string): boolean {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    hits.set(userId, recent);
    return false;
  }
  recent.push(now);
  hits.set(userId, recent);
  return true;
}

export async function requireUser(request: Request): Promise<AuthResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    return { ok: false, status: 503, message: "Вход не настроен: нет ключей Supabase на сервере." };
  }

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return { ok: false, status: 401, message: "Войдите в аккаунт, чтобы пройти интервью." };

  const supabase = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return { ok: false, status: 401, message: "Сессия истекла. Войдите снова." };
  }
  if (!allowed(data.user.id)) {
    return { ok: false, status: 429, message: "Слишком много запросов. Попробуйте через час." };
  }
  return { ok: true, userId: data.user.id };
}
