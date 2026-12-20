import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { describeApiError, FALLBACK_BETA, getClient, MODEL } from "@/lib/server/anthropic";
import { demoReview } from "@/lib/server/demo";
import { isDemoMode } from "@/lib/server/mode";
import { buildReviewSystemPrompt } from "@/lib/server/prompts";
import { CharacterIdSchema, cleanPosition, MAX_TURNS, PlanStepSchema, PositionSchema } from "@/lib/server/schemas";
import { INTERVIEW_LENGTHS, LIMITS, type Review } from "@/lib/types";

const RequestSchema = z.object({
  characterId: CharacterIdSchema,
  position: PositionSchema,
  planLength: z.number().refine((n) => (INTERVIEW_LENGTHS as readonly number[]).includes(n)),
  endedEarly: z.boolean(),
  pairs: z
    .array(
      z.object({
        step: PlanStepSchema,
        question: z.string().trim().min(1).max(LIMITS.hrChars),
        answer: z.string().trim().min(1).max(LIMITS.answerChars),
      }),
    )
    .max(MAX_TURNS),
});

const ReviewSchema = z.object({
  summary: z.string(),
  answers: z.array(z.object({ good: z.string(), weak: z.string(), better: z.string(), example: z.string() })),
});

const EMPTY_SUMMARY =
  "Интервью завершилось до первого ответа, поэтому разбирать пока нечего. Попробуйте пройти его ещё раз.";

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) return jsonError(auth.message, auth.status);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonError("Некорректный запрос.", 400);
  }
  const parsed = RequestSchema.safeParse(raw);
  if (!parsed.success) return jsonError("Некорректные данные для разбора.", 400);
  const body = parsed.data;

  if (isDemoMode()) {
    return Response.json({ review: demoReview(body.pairs, body.planLength, body.endedEarly) });
  }
  // Nothing to analyse — don't spend a model call on it.
  if (body.pairs.length === 0) {
    return Response.json({ review: { summary: EMPTY_SUMMARY, answers: [], demo: false } satisfies Review });
  }

  const transcript = body.pairs
    .map((p, i) => `${i + 1}. Вопрос HR: ${p.question}\nОтвет кандидата: ${p.answer}`)
    .join("\n\n");

  try {
    const response = await getClient().beta.messages.parse(
      {
        model: MODEL,
        max_tokens: 16000,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        output_config: { effort: "medium", format: betaZodOutputFormat(ReviewSchema) },
        system: buildReviewSystemPrompt(body.characterId, body.pairs.length),
        messages: [
          {
            role: "user",
            content: `Позиция: «${cleanPosition(body.position)}». Расшифровка интервью:\n\n${transcript}`,
          },
        ],
      },
      { signal: request.signal },
    );
    console.info(
      `[review] stop=${response.stop_reason} in=${response.usage.input_tokens} out=${response.usage.output_tokens}`,
    );

    if (response.stop_reason === "refusal") {
      return jsonError("ИИ не смог подготовить разбор этого интервью. Нажмите «Повторить».", 502);
    }
    const output = response.parsed_output;
    if (!output || output.answers.length !== body.pairs.length) {
      console.error("[review] model output did not match the answers", {
        stop: response.stop_reason,
        expected: body.pairs.length,
        got: output?.answers.length ?? null,
      });
      return jsonError("Разбор получился неполным. Нажмите «Повторить».", 502);
    }
    return Response.json({ review: { ...output, demo: false } satisfies Review });
  } catch (error) {
    console.error("[review] Claude API call failed:", error);
    return jsonError(describeApiError(error), 502);
  }
}
