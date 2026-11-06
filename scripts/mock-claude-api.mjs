// Fake Claude Messages API (SSE) for free local testing — no real key, no spend.
// Run: node scripts/mock-claude-api.mjs, then start the app with
//   ANTHROPIC_API_KEY=mock-key ANTHROPIC_BASE_URL=http://localhost:4010 npm run dev
// Answer text triggers: "FAIL" → API 500, "REFUSE" → stop_reason refusal, "CUT" → connection drops mid-reply,
// "MISMATCH" → review returns one item too many.
// Every request body is logged to scripts/mock-requests.jsonl (git-ignored).
import http from "node:http";
import fs from "node:fs";
const LOG = new URL("./mock-requests.jsonl", import.meta.url).pathname;
fs.writeFileSync(LOG, "");
const sse = (res, type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", async () => {
    const json = JSON.parse(body || "{}");
    fs.appendFileSync(LOG, JSON.stringify({ url: req.url, beta: req.headers["anthropic-beta"], body: json }) + "\n");
    const lastUser = [...(json.messages || [])].reverse().find((m) => m.role === "user");
    const lastText = typeof lastUser?.content === "string" ? lastUser.content : "";
    if (lastText.includes("FAIL")) { res.writeHead(500, { "content-type": "application/json" }); return res.end(JSON.stringify({ type: "error", error: { type: "api_error", message: "boom" } })); }
    if (!json.stream) {
      // Review request: structured JSON answer, one item per "Ответ кандидата:" in the transcript.
      const count = (lastText.match(/Ответ кандидата:/g) || []).length + (lastText.includes("MISMATCH") ? 1 : 0);
      const review = {
        summary: "Мок-разбор: общий вывод.",
        answers: Array.from({ length: count }, (_, i) => ({ good: `Хорошо ${i + 1}`, weak: `Слабо ${i + 1}`, better: `Лучше ${i + 1}`, example: `Пример ${i + 1}` })),
      };
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({
        id: "msg_mock", type: "message", role: "assistant", model: json.model,
        content: [{ type: "text", text: JSON.stringify(review) }],
        stop_reason: lastText.includes("REFUSE") ? "refusal" : "end_turn", stop_sequence: null,
        usage: { input_tokens: 500, output_tokens: 300 },
      }));
    }
    const step = (json.system || "").split("Текущий шаг:")[1] || "";
    const q = step.match(/«([^»]+)»/);
    const reply = step.includes("попрощайся") ? "Спасибо за время, до свидания!" : step.includes("уточняющий") ? "А можно конкретный пример?" : `Хорошо. ${q ? q[1] : "?"}`;
    res.writeHead(200, { "content-type": "text/event-stream" });
    sse(res, "message_start", { message: { id: "msg_mock", type: "message", role: "assistant", model: json.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1 } } });
    sse(res, "content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    for (const word of reply.split(/(?<= )/)) {
      sse(res, "content_block_delta", { index: 0, delta: { type: "text_delta", text: word } });
      await new Promise((r) => setTimeout(r, 60));
      if (lastText.includes("CUT")) { res.destroy(); return; }
    }
    sse(res, "content_block_stop", { index: 0 });
    const stop = lastText.includes("REFUSE") ? "refusal" : "end_turn";
    sse(res, "message_delta", { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 20 } });
    sse(res, "message_stop", {});
    res.end();
  });
}).listen(4010, () => console.log("mock on 4010"));
