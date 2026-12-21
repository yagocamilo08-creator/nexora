import { Fragment, type ReactNode } from "react";

// Renderizador mínimo de Markdown, sem HTML cru (o conteúdo vem da IA, então nada é injetado no DOM).
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 3) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function blocks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const paragraphs = text.split(/\n{2,}/);
  paragraphs.forEach((p, i) => {
    const lines = p.split("\n").filter((l) => l.trim());
    if (!lines.length) return;
    if (lines.every((l) => /^\s*[-*]\s+/.test(l)))
      out.push(<ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*]\s+/, ""))}</li>)}</ul>);
    else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l)))
      out.push(<ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>)}</ol>);
    else if (/^#{1,4}\s/.test(lines[0])) {
      out.push(<h3 key={`h${i}`}>{inline(lines[0].replace(/^#+\s/, ""))}</h3>);
      if (lines.length > 1) out.push(<p key={i}>{inline(lines.slice(1).join(" "))}</p>);
    } else out.push(<p key={i}>{inline(lines.join(" "))}</p>);
  });
  return out;
}

export function Markdown({ text }: { text: string }) {
  // Separa blocos de código cercados por ```
  const parts = text.split(/```[\w-]*\n?([\s\S]*?)```/g);
  return (
    <div className="prose-pill">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre key={i}><code>{part.replace(/\n$/, "")}</code></pre>
        ) : (
          <Fragment key={i}>{blocks(part)}</Fragment>
        ),
      )}
    </div>
  );
}
