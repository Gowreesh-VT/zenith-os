import type { ElementType } from "react";

/** Renders text word by word so each word can rise in. Wrap phrases in *asterisks* for the italic serif accent. */
export function SplitText({ text, as: Tag = "h2", className = "" }: { text: string; as?: ElementType; className?: string }) {
  let i = 0;
  const words = (s: string) =>
    s.split(/\s+/).filter(Boolean).map((w, k, arr) => (
      <span key={i} className="w-wrap">
        <span className="w">
          <span style={{ ["--d" as string]: i++ }}>{w}</span>
        </span>
        {k < arr.length - 1 ? " " : ""}
      </span>
    ));
  const parts = text.split(/(\*[^*]+\*)/).filter(Boolean);
  return (
    <Tag className={`split ${className}`.trim()}>
      {parts.map((part, k) => {
        const em = part.startsWith("*") && part.endsWith("*");
        const content = words(em ? part.slice(1, -1) : part);
        const trailing = !em && /\s$/.test(part) ? " " : "";
        const leading = !em && /^\s/.test(part) && k > 0 ? " " : "";
        return em ? <em key={k}>{content}</em> : <span key={k}>{leading}{content}{trailing}</span>;
      })}
    </Tag>
  );
}
