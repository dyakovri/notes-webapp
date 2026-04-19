import React from "react";

function renderInline(text: string): string {
  let t = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  return t;
}

interface CheckItem { checked: boolean; text: string; lineIndex: number; }
interface BufItem { text: string; }

interface MarkdownPreviewProps {
  text: string;
  onToggleCheck?: (lineIndex: number) => void;
}

export default function MarkdownPreview({ text, onToggleCheck }: MarkdownPreviewProps) {
  const lines = text.split("\n");
  const out: React.ReactNode[] = [];
  let listBuf: (CheckItem | BufItem)[] = [];
  let listType: "ul" | "ol" | "check" | null = null;
  let paraBuf: string[] = [];

  const flushPara = () => {
    if (paraBuf.length) {
      out.push(
        <p key={out.length} dangerouslySetInnerHTML={{ __html: renderInline(paraBuf.join(" ")) }} />
      );
      paraBuf = [];
    }
  };

  const flushList = () => {
    if (!listBuf.length) return;
    if (listType === "check") {
      const items = listBuf as CheckItem[];
      out.push(
        <ul key={out.length} className="checklist">
          {items.map((it, i) => (
            <li key={i}>
              <span
                className={"check-box" + (it.checked ? " checked" : "")}
                onClick={(e) => { e.stopPropagation(); onToggleCheck?.(it.lineIndex); }}
              >
                {it.checked && (
                  <svg width="8" height="8" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="2,5.5 4,7.5 8,3" />
                  </svg>
                )}
              </span>
              <span
                className={"check-text" + (it.checked ? " done" : "")}
                dangerouslySetInnerHTML={{ __html: renderInline(it.text) }}
              />
            </li>
          ))}
        </ul>
      );
    } else if (listType === "ol") {
      out.push(
        <ol key={out.length}>
          {(listBuf as BufItem[]).map((it, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(it.text) }} />
          ))}
        </ol>
      );
    } else {
      out.push(
        <ul key={out.length}>
          {(listBuf as BufItem[]).map((it, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(it.text) }} />
          ))}
        </ul>
      );
    }
    listBuf = [];
    listType = null;
  };

  lines.forEach((raw, idx) => {
    const line = raw.replace(/\s+$/, "");

    if (line.trim() === "") {
      flushList();
      flushPara();
      return;
    }

    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flushList(); flushPara();
      const level = h[1].length;
      const Tag = `h${level}` as "h1" | "h2" | "h3";
      out.push(<Tag key={out.length} dangerouslySetInnerHTML={{ __html: renderInline(h[2]) }} />);
      return;
    }

    const cb = line.match(/^[-*]\s+\[( |x|X)\]\s+(.*)$/);
    if (cb) {
      flushPara();
      if (listType && listType !== "check") flushList();
      listType = "check";
      listBuf.push({ checked: cb[1].toLowerCase() === "x", text: cb[2], lineIndex: idx });
      return;
    }

    const bl = line.match(/^[-*]\s+(.*)$/);
    if (bl) {
      flushPara();
      if (listType && listType !== "ul") flushList();
      listType = "ul";
      listBuf.push({ text: bl[1] });
      return;
    }

    const nm = line.match(/^\d+\.\s+(.*)$/);
    if (nm) {
      flushPara();
      if (listType && listType !== "ol") flushList();
      listType = "ol";
      listBuf.push({ text: nm[1] });
      return;
    }

    const bq = line.match(/^>\s+(.*)$/);
    if (bq) {
      flushList(); flushPara();
      out.push(
        <blockquote key={out.length}
          style={{ margin: "8px 0", paddingLeft: 12, borderLeft: "2px solid var(--line-2)", fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 15, color: "var(--ink)" }}
          dangerouslySetInnerHTML={{ __html: renderInline(bq[1]) }}
        />
      );
      return;
    }

    flushList();
    paraBuf.push(line);
  });

  flushList();
  flushPara();

  return <>{out}</>;
}
