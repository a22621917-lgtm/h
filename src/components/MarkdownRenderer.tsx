import { Check, Copy } from 'lucide-react';
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';

interface MarkdownRendererProps {
  markdown: string;
  searchQuery?: string;
}

const HEADING_ID_MAP: Record<string, string> = {
  '主な機能': 'overview',
  'アクセスフローと認証ゲート': 'auth-flow',
  '対応サイト・機能一覧（全16外部サイト＋共有機能）': 'sites',
  'システム構成・アーキテクチャ': 'architecture',
  'ディレクトリ構成（中身）': 'directory',
  '環境変数・スクリプトプロパティ': 'env',
  '主要 API エンドポイント概要': 'api',
  'デプロイ手順': 'deploy',
  'ローカル開発・ビルドコマンド': 'commands',
  'トラブルシューティング（Cloudflare 保護サイト対策など）': 'troubleshooting',
  '利用規約（利用条約）': 'terms',
};

function slugifyHeading(text: string): string {
  if (HEADING_ID_MAP[text]) return HEADING_ID_MAP[text];
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

function renderInline(text: string, searchQuery?: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  const highlightText = (chunk: string, keyPrefix: string): ReactNode => {
    if (!searchQuery || !searchQuery.trim()) return chunk;
    const escaped = searchQuery.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const splitRegex = new RegExp(`(${escaped})`, 'gi');
    const segments = chunk.split(splitRegex);
    return segments.map((seg, idx) =>
      seg.toLowerCase() === searchQuery.trim().toLowerCase() ? (
        <mark
          key={`${keyPrefix}-hl-${idx}`}
          className="bg-amber-200/80 text-slate-900 rounded-xs px-0.5"
        >
          {seg}
        </mark>
      ) : (
        <Fragment key={`${keyPrefix}-tx-${idx}`}>{seg}</Fragment>
      ),
    );
  };

  return parts.map((part, index) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      return (
        <strong key={`b-${index}`} className="font-semibold text-slate-900">
          {highlightText(inner, `b-${index}`)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const inner = part.slice(1, -1);
      return (
        <code
          key={`c-${index}`}
          className="font-mono text-[0.84em] bg-slate-100 text-slate-800 border border-slate-200/80 rounded px-1.5 py-0.5 break-words"
        >
          {highlightText(inner, `c-${index}`)}
        </code>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const isExternal = href.startsWith('http://') || href.startsWith('https://');
      const normalizedHref = href.startsWith('#')
        ? `#${HEADING_ID_MAP[label] || href.slice(1)}`
        : href;

      return (
        <a
          key={`a-${index}`}
          href={normalizedHref}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="text-rose-700 hover:text-rose-900 underline underline-offset-2 decoration-rose-300 hover:decoration-rose-600 transition-colors"
        >
          {highlightText(label, `a-${index}`)}
        </a>
      );
    }

    return (
      <Fragment key={`t-${index}`}>
        {highlightText(part, `t-${index}`)}
      </Fragment>
    );
  });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="my-5 rounded-lg border border-slate-200 bg-slate-950 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/90 text-xs text-slate-400">
        <span className="font-mono">{language || 'text'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>コピー済み</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>コピー</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface ListEntry {
  indent: number;
  ordered: boolean;
  marker?: string;
  content: string;
}

export function MarkdownRenderer({ markdown, searchQuery }: MarkdownRendererProps) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (line.trimStart().startsWith('```')) {
      const lang = line.trimStart().slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <CodeBlock key={`code-${i}`} language={lang} code={codeLines.join('\n')} />,
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={`hr-${i}`} className="my-8 border-slate-200" />);
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const title = headingMatch[2].trim();
      const id = slugifyHeading(title);

      if (level === 1) {
        blocks.push(
          <h1
            key={`h1-${i}`}
            id={id}
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 pb-4 border-b border-slate-200 text-balance"
          >
            {renderInline(title, searchQuery)}
          </h1>,
        );
      } else if (level === 2) {
        blocks.push(
          <h2
            key={`h2-${i}`}
            id={id}
            className="mt-10 mb-4 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 scroll-mt-24 text-balance"
          >
            {renderInline(title, searchQuery)}
          </h2>,
        );
      } else if (level === 3) {
        blocks.push(
          <h3
            key={`h3-${i}`}
            id={id}
            className="mt-7 mb-3 text-base sm:text-lg font-semibold text-slate-900 scroll-mt-24"
          >
            {renderInline(title, searchQuery)}
          </h3>,
        );
      } else {
        blocks.push(
          <h4
            key={`h4-${i}`}
            id={id}
            className="mt-5 mb-2 text-sm font-semibold text-slate-800 scroll-mt-24"
          >
            {renderInline(title, searchQuery)}
          </h4>,
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <div
          key={`quote-${i}`}
          className="my-5 rounded-lg border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700 leading-relaxed space-y-1.5"
        >
          {quoteLines.map((qLine, qIdx) => {
            const trimmed = qLine.trim();
            if (!trimmed) return null;
            if (trimmed.startsWith('- ')) {
              return (
                <div key={`ql-${qIdx}`} className="flex gap-2">
                  <span className="text-slate-400 select-none">•</span>
                  <span>{renderInline(trimmed.slice(2), searchQuery)}</span>
                </div>
              );
            }
            return <p key={`ql-${qIdx}`}>{renderInline(trimmed, searchQuery)}</p>;
          })}
        </div>,
      );
      continue;
    }

    // Markdown table
    if (
      line.trim().startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|/.test(lines[i + 1].trim())
    ) {
      const parseRow = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(line);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-5 overflow-x-auto rounded-lg border border-slate-200 bg-white"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                {headers.map((h, hIdx) => (
                  <th
                    key={`th-${hIdx}`}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap"
                  >
                    {renderInline(h, searchQuery)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {rows.map((row, rIdx) => (
                <tr key={`tr-${rIdx}`} className="hover:bg-slate-50/70 transition-colors">
                  {headers.map((_, cIdx) => (
                    <td
                      key={`td-${rIdx}-${cIdx}`}
                      className="px-4 py-2.5 text-slate-700 align-top leading-relaxed"
                    >
                      {renderInline(row[cIdx] ?? '', searchQuery)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Lists (unordered & ordered)
    const isListLine = (raw: string) =>
      /^\s*(-|\*|\d+\.)\s+/.test(raw);

    if (isListLine(line)) {
      const items: ListEntry[] = [];
      while (i < lines.length && isListLine(lines[i])) {
        const match = lines[i].match(/^(\s*)(-|\*|\d+\.)\s+(.*)$/);
        if (match) {
          items.push({
            indent: match[1].length,
            ordered: /^\d+\./.test(match[2]),
            marker: match[2],
            content: match[3],
          });
        }
        i += 1;
      }

      blocks.push(
        <ul key={`list-${i}`} className="my-4 space-y-2 text-[15px] text-slate-700 leading-relaxed">
          {items.map((item, idx) => (
            <li
              key={`li-${idx}`}
              style={{ paddingLeft: `${Math.min(item.indent, 6) * 10}px` }}
              className="flex items-start gap-2.5"
            >
              <span className="shrink-0 mt-0.5 text-xs font-mono tabular-nums text-slate-400 select-none w-5 text-right">
                {item.ordered ? item.marker : '•'}
              </span>
              <span className="min-w-0 flex-1">{renderInline(item.content, searchQuery)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trimStart().startsWith('#') &&
      !lines[i].trimStart().startsWith('```') &&
      !lines[i].trimStart().startsWith('>') &&
      !/^---+$/.test(lines[i].trim()) &&
      !isListLine(lines[i]) &&
      !lines[i].trim().startsWith('|')
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p key={`p-${i}`} className="my-3.5 text-[15px] text-slate-700 leading-7">
        {renderInline(paraLines.join(' '), searchQuery)}
      </p>,
    );
  }

  return <div className="max-w-[78ch]">{blocks}</div>;
}
