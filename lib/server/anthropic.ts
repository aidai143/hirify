import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Model fixed by the spec (2026-11-06).
export const MODEL = "claude-sonnet-5-5";

// Re-runs a declined request on Anthropic's recommended model inside the same call.
// For Sonnet 5.5 it covers only the "cyber" and "frontier_llm" refusal categories.
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

let client: Anthropic | null = null;

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function getClient(): Anthropic {
  client ??= new Anthropic();
  return client;
}

// Human-readable reason for the person in the browser; details go to the server log only.
export function describeApiError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) {
    return "Ключ API не подходит. Проверьте ANTHROPIC_API_KEY в файле .env.local.";
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return "У ключа API нет доступа к модели. Проверьте ключ в консоли Anthropic.";
  }
  if (error instanceof Anthropic.RateLimitError) {
    return "Слишком много запросов к ИИ. Подождите минуту и нажмите «Повторить».";
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return "Нет связи с сервером ИИ. Проверьте интернет и нажмите «Повторить».";
  }
  if (error instanceof Anthropic.APIError) {
    return `Сервер ИИ вернул ошибку (${error.status ?? "без кода"}). Нажмите «Повторить».`;
  }
  // Base SDK error without HTTP status: the connection dropped while the reply was streaming.
  if (error instanceof Anthropic.AnthropicError) {
    return "Связь с сервером ИИ оборвалась на середине ответа. Нажмите «Повторить».";
  }
  return "Что-то пошло не так на сервере. Нажмите «Повторить».";
}

export const NO_KEY_MESSAGE =
  "Не задан ключ API. Создайте файл .env.local со строкой ANTHROPIC_API_KEY=ваш_ключ и перезапустите npm run dev.";
