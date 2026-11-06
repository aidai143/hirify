import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { getPersona } from "@/lib/personas";
import {
  describeApiError,
  FALLBACK_BETA,
  getClient,
  hasApiKey,
  MODEL,
  NO_KEY_MESSAGE,
} from "@/lib/server/anthropic";
import { buildSystemPrompt, type TurnKind } from "@/lib/server/prompts";
import { QUESTION_BANK } from "@/lib/questions";
import { INTERVIEW_LENGTHS, LIMITS, type InterviewStreamEvent } from "@/lib/types";

const MAX_TURNS = Math.max(...INTERVIEW_LENGTHS);

const PlanStepSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("main"), question: z.number().int().min(0).max(QUESTION_BANK.length - 1) }),
  z.object({ kind: z.literal("followup") }),
]);

const RequestSchema = z.object({
  personaId: z.enum(["aigerim", "timur", "olga"]),
  characterId: z.enum(["friendly", "strict", "hurried"]),
  position: z.string().trim().min(1).max(LIMITS.positionChars),
  plan: z
    .array(PlanStepSchema)
    .refine((plan) => (INTERVIEW_LENGTHS as readonly number[]).includes(plan.length), "invalid plan length"),
  // HR greeting + one HR reply per answer: at most 2 messages per turn plus the farewell.
  messages: z
    .array(
      z
        .object({ role: z.enum(["hr", "user"]), text: z.string().trim().min(1).max(LIMITS.hrChars) })
        .refine((m) => m.role === "hr" || m.text.length <= LIMITS.answerChars, "answer too long"),
    )
    .max(MAX_TURNS * 2 + 1),
  mode: z.enum(["next", "farewell"]),
});

type InterviewRequest = z.infer<typeof RequestSchema>;

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

// Server decides what HR does next from the number of answers — the model never counts questions.
function resolveTurn(body: InterviewRequest): TurnKind | string {
  const { messages, plan, mode } = body;
  const alternates = messages.every((m, i) => m.role === (i % 2 === 0 ? "hr" : "user"));
  if (!alternates) return "Сообщения должны чередоваться: HR, кандидат, HR…";

  if (mode === "farewell") return { kind: "farewell" };

  const answers = messages.filter((m) => m.role === "user").length;
  if (messages.length > 0 && messages[messages.length - 1].role !== "user") {
    return "HR уже ответил, ждём ответ кандидата.";
  }
  if (answers === 0) return { kind: "greeting", step: plan[0] };
  if (answers < plan.length) return { kind: "ask", step: plan[answers] };
  if (answers === plan.length) return { kind: "final" };
  return "Интервью уже закончено.";
}

function toApiMessages(body: InterviewRequest): Anthropic.Beta.BetaMessageParam[] {
  // Candidate-provided text stays in the user role, never in the system prompt.
  const position = body.position.replace(/[\r\n«»"]/g, " ").trim();
  const result: Anthropic.Beta.BetaMessageParam[] = [
    { role: "user", content: `Здравствуйте! Я на собеседование на позицию «${position}».` },
    ...body.messages.map((m) => ({
      role: m.role === "hr" ? ("assistant" as const) : ("user" as const),
      content: m.text,
    })),
  ];
  if (body.mode === "farewell") {
    result.push({ role: "user", content: "(Кандидат нажал «Завершить интервью» и уходит со звонка.)" });
  }
  return result;
}

export async function POST(request: Request) {
  if (!hasApiKey()) return jsonError(NO_KEY_MESSAGE, 500);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonError("Некорректный запрос.", 400);
  }
  const parsed = RequestSchema.safeParse(raw);
  if (!parsed.success) return jsonError("Некорректные данные интервью.", 400);

  const body = parsed.data;
  const turn = resolveTurn(body);
  if (typeof turn === "string") return jsonError(turn, 409);

  const isFinal = turn.kind === "final" || turn.kind === "farewell";
  const system = buildSystemPrompt(getPersona(body.personaId), body.characterId, turn);
  const messages = toApiMessages(body);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: InterviewStreamEvent) =>
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      try {
        const apiStream = getClient().beta.messages.stream(
          {
            model: MODEL,
            max_tokens: 1024,
            // Chat replies are short: no extended thinking, low effort → HR starts answering faster.
            thinking: { type: "between_tools" },
            output_config: { effort: "low" },
            betas: [FALLBACK_BETA],
            fallbacks: "default",
            system,
            messages,
          },
          { signal: request.signal },
        );

        for await (const event of apiStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ t: "delta", text: event.delta.text });
          }
        }

        const final = await apiStream.finalMessage();
        console.info(
          `[interview] turn=${turn.kind} stop=${final.stop_reason} in=${final.usage.input_tokens} out=${final.usage.output_tokens}`,
        );
        if (final.stop_reason === "refusal") {
          send({ t: "error", message: "HR не смог ответить на это сообщение. Попробуйте сформулировать иначе." });
        } else {
          send({ t: "done", final: isFinal });
        }
      } catch (error) {
        if (request.signal.aborted) return;
        console.error("[interview] Claude API call failed:", error);
        send({ t: "error", message: describeApiError(error) });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed because the browser went away.
        }
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
