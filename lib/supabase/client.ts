"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser Supabase client. The URL and the anon key are public by design:
// what a user may do is decided by Supabase (Auth + Row Level Security), not by hiding these.
let client: SupabaseClient | null = null;

export function isAuthConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function getSupabase(): SupabaseClient {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  return client;
}

// Header with the signed-in user's token for calls to our own /api/* routes.
export async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
