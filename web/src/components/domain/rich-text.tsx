import { Fragment, type ReactNode } from "react";

/** Renderiza texto simples com parágrafos, listas com "- ", títulos com "## " e **negrito**. Sem HTML. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className={className ?? "prose-hasty"}>
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter((l) => l.trim() !== "");
        const out: ReactNode[] = [];
        let list: string[] = [];
        const flush = (key: string) => {
          if (list.length) {
            out.push(
              <ul key={key}>
                {list.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </ul>,
            );
            list = [];
          }
        };
        lines.forEach((line, j) => {
          const t = line.trim();
          if (/^[-*•]\s+/.test(t)) list.push(t.replace(/^[-*•]\s+/, ""));
          else {
            flush(`l${j}`);
            if (/^#{1,3}\s+/.test(t)) out.push(<h3 key={j}>{inline(t.replace(/^#{1,3}\s+/, ""))}</h3>);
            else out.push(<p key={j}>{inline(t)}</p>);
          }
        });
        flush("end");
        return <Fragment key={i}>{out}</Fragment>;
      })}
    </div>
  );
}

function inline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
