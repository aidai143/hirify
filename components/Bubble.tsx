export function Bubble({ role, text }: { role: "hr" | "user"; text: string }) {
  const isHr = role === "hr";
  return (
    <li className={`appear flex ${isHr ? "justify-start" : "justify-end"}`}>
      <p
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 leading-relaxed ${
          isHr ? "rounded-bl-md bg-bubble-hr text-ink" : "rounded-br-md bg-accent text-accent-ink"
        }`}
      >
        <span className="sr-only">{isHr ? "HR: " : "Вы: "}</span>
        {text}
      </p>
    </li>
  );
}
