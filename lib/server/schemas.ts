import "server-only";
import { z } from "zod";
import { QUESTION_BANK } from "../questions";
import { INTERVIEW_LENGTHS, LIMITS } from "../types";

export const CharacterIdSchema = z.enum(["friendly", "strict", "hurried"]);
export const PersonaIdSchema = z.enum(["aigerim", "timur", "olga"]);
export const PositionSchema = z.string().trim().min(1).max(LIMITS.positionChars);

export const PlanStepSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("main"), question: z.number().int().min(0).max(QUESTION_BANK.length - 1) }),
  z.object({ kind: z.literal("followup") }),
]);

export const PlanSchema = z
  .array(PlanStepSchema)
  .refine((plan) => (INTERVIEW_LENGTHS as readonly number[]).includes(plan.length), "invalid plan length");

export const MAX_TURNS = Math.max(...INTERVIEW_LENGTHS);

// Candidate text goes to the model only inside the user role, never into the system prompt.
export function cleanPosition(position: string): string {
  return position.replace(/[\r\n«»"]/g, " ").trim();
}
