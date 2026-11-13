import type { AnswerPair, ChatMessage, PlanStep } from "./types";

// Answer number i replies to HR turn i, which asked plan[i]. The synthetic farewell is never a pair.
export function toAnswerPairs(interview: { messages: ChatMessage[]; plan: PlanStep[] }): AnswerPair[] {
  const pairs: AnswerPair[] = [];
  const { messages, plan } = interview;
  for (let i = 1; i < messages.length; i++) {
    const asked = messages[i - 1];
    const answer = messages[i];
    if (answer.role !== "user" || asked.role !== "hr") continue;
    const step = plan[pairs.length];
    if (!step) break;
    pairs.push({ step, question: asked.text, answer: answer.text });
  }
  return pairs;
}
