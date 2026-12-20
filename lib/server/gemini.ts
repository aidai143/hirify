import "server-only";

// Gemini API over plain fetch (no SDK). Key lives only on the server: GEMINI_API_KEY.
// Free keys: https://aistudio.google.com/apikey
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

// Model can be changed without touching the code: GEMINI_MODEL in .env.local / Netlify.
export const MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

export function hasApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export type GeminiContent = { role: "user" | "model"; text: string };

export class GeminiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Chunk = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; message?: string };
};

function requestBody(system: string, contents: GeminiContent[], maxOutputTokens: number, extra?: object) {
  return JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: contents.map((c) => ({ role: c.role, parts: [{ text: c.text }] })),
    generationConfig: { maxOutputTokens, ...extra },
  });
}

async function call(path: string, body: string, signal?: AbortSignal): Promise<Response> {
  const response = await fetch(`${BASE_URL}/models/${MODEL}:${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY!.trim() },
    body,
    signal,
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as Chunk | null;
    throw new GeminiError(response.status, data?.error?.message ?? `HTTP ${response.status}`);
  }
  return response;
}

export type StreamPiece = { text?: string; finishReason?: string; blockReason?: string };

// Streams the reply piece by piece (server-sent events).
export async function* streamReply(opts: {
  system: string;
  contents: GeminiContent[];
  maxOutputTokens: number;
  signal?: AbortSignal;
}): AsyncGenerator<StreamPiece> {
  const response = await call(
    "streamGenerateContent?alt=sse",
    requestBody(opts.system, opts.contents, opts.maxOutputTokens),
    opts.signal,
  );
  if (!response.body) throw new GeminiError(502, "empty body");

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const events = buffer.split(/\r?\n\r?\n/);
    buffer = events.pop() ?? "";
    for (const event of events) {
      const data = event
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("");
      if (!data) continue;
      let chunk: Chunk;
      try {
        chunk = JSON.parse(data) as Chunk;
      } catch {
        continue;
      }
      if (chunk.error) throw new GeminiError(chunk.error.code ?? 502, chunk.error.message ?? "stream error");
      const candidate = chunk.candidates?.[0];
      const text = (candidate?.content?.parts ?? [])
        .filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("");
      yield {
        text: text || undefined,
        finishReason: candidate?.finishReason,
        blockReason: chunk.promptFeedback?.blockReason,
      };
    }
  }
}

// One answer in JSON form. The caller validates the shape (zod) — the model can still be wrong.
export async function generateJson(opts: {
  system: string;
  user: string;
  schema: object;
  maxOutputTokens: number;
  signal?: AbortSignal;
}): Promise<{ data: unknown; finishReason?: string; blocked: boolean }> {
  const response = await call(
    "generateContent",
    requestBody(opts.system, [{ role: "user", text: opts.user }], opts.maxOutputTokens, {
      responseMimeType: "application/json",
      responseSchema: opts.schema,
    }),
    opts.signal,
  );
  const chunk = (await response.json()) as Chunk;
  const candidate = chunk.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
  let data: unknown = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  return { data, finishReason: candidate?.finishReason, blocked: Boolean(chunk.promptFeedback?.blockReason) };
}

// Human-readable reason for the person in the browser; details go to the server log only.
export function describeApiError(error: unknown): string {
  if (error instanceof GeminiError) {
    if (error.status === 429) return "Бесплатный лимит ИИ на минуту или день исчерпан. Подождите немного и нажмите «Повторить».";
    if (error.status === 400 && /api key/i.test(error.message)) return "Ключ GEMINI_API_KEY не подходит. Проверьте его в настройках сервера.";
    if (error.status === 401 || error.status === 403) return "У ключа ИИ нет доступа. Проверьте GEMINI_API_KEY и модель.";
    if (error.status === 404) return "Модель ИИ не найдена. Проверьте GEMINI_MODEL.";
    if (error.status >= 500) return "Сервер ИИ перегружен. Нажмите «Повторить» через пару секунд.";
    return `Сервер ИИ вернул ошибку (${error.status}). Нажмите «Повторить».`;
  }
  if (error instanceof TypeError) return "Нет связи с сервером ИИ. Проверьте интернет и нажмите «Повторить».";
  return "Что-то пошло не так на сервере. Нажмите «Повторить».";
}
