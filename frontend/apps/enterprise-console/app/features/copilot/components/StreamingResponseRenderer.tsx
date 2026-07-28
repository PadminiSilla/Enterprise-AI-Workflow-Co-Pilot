"use client";

import { Fragment, useState } from "react";
import { Check, Copy } from "lucide-react";

// ---------------------------------------------------------------------------
// Language-aware syntax highlighter (no external dependency)
// Incrementally expanded from Phase 2A tokenizer.
// Covers: typescript/javascript, python, bash/shell, json, yaml, sql, go, generic.
// ---------------------------------------------------------------------------

type TokenType = "keyword" | "string" | "number" | "comment" | "type" | "builtin" | "plain";

interface Token {
  type: TokenType;
  value: string;
}

const JS_TS_KEYWORDS =
  /\b(const|let|var|return|function|type|interface|class|extends|implements|new|this|super|if|else|for|while|do|switch|case|break|continue|try|catch|finally|throw|await|async|export|import|from|default|void|null|undefined|true|false|typeof|instanceof|in|of|static|abstract|public|private|protected|readonly|enum|namespace|declare|as|is)\b/g;
const PYTHON_KEYWORDS =
  /\b(def|class|return|import|from|as|if|elif|else|for|while|try|except|finally|with|in|not|and|or|is|None|True|False|pass|break|continue|raise|yield|lambda|global|nonlocal|del|assert|async|await)\b/g;
const GO_KEYWORDS =
  /\b(func|var|const|type|struct|interface|map|chan|go|defer|select|case|break|continue|fallthrough|return|goto|package|import|range|if|else|for|switch|default|nil|true|false)\b/g;
const SQL_KEYWORDS =
  /\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AS|GROUP BY|ORDER BY|HAVING|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|INDEX|DROP|ALTER|ADD|COLUMN|PRIMARY|KEY|FOREIGN|REFERENCES|NOT|NULL|DISTINCT|LIMIT|OFFSET|AND|OR|IN|LIKE|BETWEEN|EXISTS|UNION|ALL|COUNT|SUM|AVG|MIN|MAX)\b/gi;
const BASH_KEYWORDS =
  /\b(if|then|else|elif|fi|for|while|do|done|case|esac|function|return|export|local|readonly|echo|cd|ls|rm|mv|cp|mkdir|grep|sed|awk|cat|source|set|unset|shift|break|continue|exit|true|false)\b/g;

const STRING_PATTERN = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/g;
const NUMBER_PATTERN = /\b(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g;
const COMMENT_SINGLE = /(\/\/[^\n]*|#[^\n]*)/g;
const COMMENT_BLOCK = /(\/\*[\s\S]*?\*\/)/g;
const TYPE_PATTERN = /\b([A-Z][A-Za-z0-9_]*)\b/g;

function tokenizeLanguage(lang: string, code: string): Token[] {
  const tokens: Token[] = [];
  const lower = lang.toLowerCase();

  // Build a list of ranges to mark as specific token types
  const ranges: Array<{ start: number; end: number; type: TokenType }> = [];

  function addRanges(pattern: RegExp, type: TokenType, src: string) {
    const re = new RegExp(pattern.source, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(src)) !== null) {
      ranges.push({ start: m.index, end: m.index + m[0].length, type });
    }
  }

  // Comments first (highest priority)
  addRanges(COMMENT_BLOCK, "comment", code);
  addRanges(COMMENT_SINGLE, "comment", code);
  addRanges(STRING_PATTERN, "string", code);
  addRanges(NUMBER_PATTERN, "number", code);

  if (lower === "python") {
    addRanges(PYTHON_KEYWORDS, "keyword", code);
  } else if (lower === "go") {
    addRanges(GO_KEYWORDS, "keyword", code);
  } else if (lower === "sql") {
    addRanges(SQL_KEYWORDS, "keyword", code);
  } else if (lower === "bash" || lower === "sh" || lower === "shell") {
    addRanges(BASH_KEYWORDS, "keyword", code);
  } else {
    // ts / js / tsx / jsx / generic
    addRanges(JS_TS_KEYWORDS, "keyword", code);
    addRanges(TYPE_PATTERN, "type", code);
  }

  // Sort by start, then by type priority (comment > string > keyword > type > number)
  const priority: Record<TokenType, number> = {
    comment: 0,
    string: 1,
    keyword: 2,
    builtin: 3,
    type: 4,
    number: 5,
    plain: 6
  };
  ranges.sort((a, b) => a.start - b.start || priority[a.type] - priority[b.type]);

  // Walk through code building tokens, skipping overlapping ranges
  let cursor = 0;
  const used: Array<{ start: number; end: number }> = [];

  function overlaps(range: { start: number; end: number }) {
    return used.some((u) => range.start < u.end && range.end > u.start);
  }

  for (const range of ranges) {
    if (range.start < cursor || overlaps(range)) continue;
    if (range.start > cursor) {
      tokens.push({ type: "plain", value: code.slice(cursor, range.start) });
    }
    tokens.push({ type: range.type, value: code.slice(range.start, range.end) });
    used.push({ start: range.start, end: range.end });
    cursor = range.end;
  }

  if (cursor < code.length) {
    tokens.push({ type: "plain", value: code.slice(cursor) });
  }

  return tokens;
}

const TOKEN_CLASSES: Record<TokenType, string> = {
  keyword: "text-fuchsia-300",
  string: "text-emerald-300",
  number: "text-amber-300",
  comment: "text-slate-500 italic",
  type: "text-sky-300",
  builtin: "text-orange-300",
  plain: ""
};

function renderTokens(tokens: Token[]) {
  return tokens.map((token, i) =>
    token.type === "plain" ? (
      <Fragment key={i}>{token.value}</Fragment>
    ) : (
      <span key={i} className={TOKEN_CLASSES[token.type]}>
        {token.value}
      </span>
    )
  );
}

// ---------------------------------------------------------------------------
// Inline markdown: **bold**, *italic*, `code`, [link](href), ~~strikethrough~~
// ---------------------------------------------------------------------------

function renderInline(text: string) {
  const parts = text.split(
    /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|\[[^\]]+\]\([^)]+\))/g
  );
  return parts.map((part, index) => {
    if (!part) return null;
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={index} className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-cyan-200">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={index} className="italic text-slate-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("~~") && part.endsWith("~~")) {
      return (
        <s key={index} className="text-slate-400 line-through">
          {part.slice(2, -2)}
        </s>
      );
    }
    if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
      const [, label = "", href = ""] = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? [];
      return (
        <a
          key={index}
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="text-cyan-300 underline underline-offset-4 transition hover:text-cyan-100"
        >
          {label}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

// ---------------------------------------------------------------------------
// Table detection
// ---------------------------------------------------------------------------

function isTable(lines: string[]) {
  return lines.length >= 2 && lines[0].includes("|") && /^\s*\|?[\s:-|]+\|?\s*$/.test(lines[1]);
}

// ---------------------------------------------------------------------------
// Code block component
// ---------------------------------------------------------------------------

function MarkdownCodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const tokens = tokenizeLanguage(language, code);

  async function copyCode() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  const displayLang = language.trim() || "text";

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-black/50">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
        <span className="font-mono text-slate-400">{displayLang}</span>
        <button
          type="button"
          onClick={() => void copyCode()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2 py-1 text-slate-300 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
          aria-label={`Copy ${displayLang} code`}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-300" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>{copied ? "Copied!" : "Copy code"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-xs leading-6" aria-label={`${displayLang} code block`}>
        <code className="text-cyan-100">{renderTokens(tokens)}</code>
      </pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Markdown block renderer
// ---------------------------------------------------------------------------

function MarkdownBlock({ text }: { text: string }) {
  const lines = text.split("\n");
  const elements: React.JSX.Element[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) continue;

    // Headings
    if (trimmed.startsWith("# ")) {
      elements.push(
        <h1 key={`h1-${i}`} className="text-xl font-bold text-white">
          {trimmed.slice(2)}
        </h1>
      );
      continue;
    }
    if (trimmed.startsWith("## ")) {
      elements.push(
        <h2 key={`h2-${i}`} className="text-lg font-semibold text-white">
          {trimmed.slice(3)}
        </h2>
      );
      continue;
    }
    if (trimmed.startsWith("### ")) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-base font-semibold text-slate-100">
          {trimmed.slice(4)}
        </h3>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className="border-l-2 border-cyan-400/40 pl-3 text-slate-400 italic"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className="border-white/10" />);
      continue;
    }

    // Bullet list (- or *)
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const items: string[] = [];
      let cursor = i;
      while (
        cursor < lines.length &&
        (lines[cursor].trim().startsWith("- ") || lines[cursor].trim().startsWith("* "))
      ) {
        items.push(lines[cursor].trim().slice(2));
        cursor += 1;
      }
      elements.push(
        <ul key={`ul-${i}`} className="list-disc space-y-1 pl-5 text-slate-300">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      i = cursor - 1;
      continue;
    }

    // Ordered list
    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      let cursor = i;
      while (cursor < lines.length && /^\d+\.\s/.test(lines[cursor].trim())) {
        items.push(lines[cursor].trim().replace(/^\d+\.\s/, ""));
        cursor += 1;
      }
      elements.push(
        <ol key={`ol-${i}`} className="list-decimal space-y-1 pl-5 text-slate-300">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      i = cursor - 1;
      continue;
    }

    // Table
    const tableLines = lines.slice(i);
    if (isTable(tableLines)) {
      const header = lines[i].split("|").map((c) => c.trim()).filter(Boolean);
      const rows: string[][] = [];
      let cursor = i + 2; // skip separator row
      while (cursor < lines.length && lines[cursor].includes("|")) {
        rows.push(lines[cursor].split("|").map((c) => c.trim()).filter(Boolean));
        cursor += 1;
      }
      elements.push(
        <div key={`table-${i}`} className="overflow-x-auto rounded-xl border border-white/10">
          <table className="min-w-full border-collapse text-left text-sm" role="table">
            <thead className="bg-white/5 text-slate-200">
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci} className="border-b border-white/10 px-3 py-2 font-medium" scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  className={`border-t border-white/10 transition-colors hover:bg-white/[0.03] ${
                    ri % 2 === 1 ? "bg-white/[0.02]" : ""
                  }`}
                >
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-slate-300">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      i = cursor - 1;
      continue;
    }

    // Paragraph
    elements.push(
      <p key={`p-${i}`} className="text-slate-300">
        {renderInline(trimmed)}
      </p>
    );
  }

  return <div className="space-y-3">{elements}</div>;
}

// ---------------------------------------------------------------------------
// Streaming cursor
// ---------------------------------------------------------------------------

function StreamingCursor() {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1 align-middle">
      <span
        className="inline-block h-[1em] w-[2px] bg-cyan-300 align-middle"
        style={{
          animation: "copilot-cursor-blink 1s step-end infinite"
        }}
      />
    </span>
  );
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * StreamingResponseRenderer
 *
 * Renders markdown content from an AI response with:
 * - Language-aware syntax highlighting (no external deps)
 * - Full inline formatting (bold, italic, code, links, strikethrough)
 * - Block-level elements (headings, blockquotes, lists, tables, HR)
 * - Copy-code button per code block
 * - Streaming cursor during active generation
 */
export function StreamingResponseRenderer({
  content,
  streaming = false
}: {
  content: string;
  streaming?: boolean;
}) {
  const blocks = content.split(/```/g);

  return (
    <div className="space-y-3 text-sm leading-6">
      {blocks.map((block, index) => {
        if (index % 2 === 1) {
          // Odd index = inside a code fence
          const newlineIdx = block.indexOf("\n");
          const language = newlineIdx >= 0 ? block.slice(0, newlineIdx).trim() : "";
          const code = newlineIdx >= 0 ? block.slice(newlineIdx + 1).trim() : block.trim();
          return <MarkdownCodeBlock key={index} language={language} code={code} />;
        }
        return <MarkdownBlock key={index} text={block} />;
      })}
      {streaming ? <StreamingCursor /> : null}
    </div>
  );
}
