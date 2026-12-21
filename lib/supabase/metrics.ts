"use client";

import { getSupabase } from "./client";

// One finished interview + the person's rating of the review. Fields mirror public.interview_sessions.
// Only counts and the short "what will you improve" note are stored, never the chat itself.
export type SessionRow = {
  client_id: string;
  position: string;
  persona_id: string;
  character_id: string;
  plan_length: number;
  answered: number;
  ended_early: boolean;
  demo: boolean;
  confidence_before: number;
  confidence_after: number;
  feedback_rating: number;
  improvement: string | null;
};

// Best effort: History in the browser is already saved, so a network failure must not block the person.
export async function saveSession(row: SessionRow): Promise<boolean> {
  try {
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return false;
    const { error } = await supabase
      .from("interview_sessions")
      .upsert({ user_id: userId, ...row }, { onConflict: "user_id,client_id" });
    if (error) {
      console.warn("[metrics] could not save the session:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[metrics] could not save the session:", err);
    return false;
  }
}
