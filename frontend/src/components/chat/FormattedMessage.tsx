'use client';

import React from 'react';

interface FormattedMessageProps {
  content: string;
}

// Helper to format inline markdown elements (bold, italic, code)
function formatInlineText(text: string): React.ReactNode[] {
  if (!text) return [];

  const parts: React.ReactNode[] = [];
  let remaining = text;
  let keyIdx = 0;

  while (remaining.length > 0) {
    // Check for inline code
    const codeMatch = remaining.match(/^`([^`]+)`/);
    if (codeMatch) {
      parts.push(
        <code key={`code-${keyIdx++}`} className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
          {codeMatch[1]}
        </code>
      );
      remaining = remaining.slice(codeMatch[0].length);
      continue;
    }

    // Check for bold **text**
    const boldMatch = remaining.match(/^\*\*([^*]+)\*\*/);
    if (boldMatch) {
      parts.push(
        <strong key={`bold-${keyIdx++}`} className="font-semibold text-slate-900 dark:text-slate-100">
          {boldMatch[1]}
        </strong>
      );
      remaining = remaining.slice(boldMatch[0].length);
      continue;
    }

    // Check for italic *text*
    const italicMatch = remaining.match(/^\*([^*]+)\*/);
    if (italicMatch) {
      parts.push(
        <em key={`italic-${keyIdx++}`} className="italic">
          {italicMatch[1]}
        </em>
      );
      remaining = remaining.slice(italicMatch[0].length);
      continue;
    }

    // Plain text up to next special character
    const nextSpecial = remaining.search(/[`*]/);
    if (nextSpecial === -1) {
      parts.push(remaining);
      break;
    } else if (nextSpecial === 0) {
      // Single orphan * or ` character
      parts.push(remaining[0]);
      remaining = remaining.slice(1);
    } else {
      parts.push(remaining.slice(0, nextSpecial));
      remaining = remaining.slice(nextSpecial);
    }
  }

  return parts;
}

// Helper to render a Markdown table
function renderTable(tableLines: string[], tableKey: number) {
  if (tableLines.length < 2) return null;

  const parseRow = (line: string) => {
    return line
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((c) => c.trim());
  };

  const headerCells = parseRow(tableLines[0]);
  // Line 1 is usually the separator line (|---|---|)
  const isSeparator = /^\|?\s*:?-+:?\s*(\|?\s*:?-+:?\s*)*\|?$/.test(tableLines[1].trim());
  const dataRows = (isSeparator ? tableLines.slice(2) : tableLines.slice(1)).map(parseRow);

  return (
    <div key={`table-${tableKey}`} className="my-3 overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-sm">
      <table className="w-full text-xs text-left border-collapse min-w-[320px]">
        <thead className="bg-slate-100/90 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 font-semibold">
          <tr>
            {headerCells.map((cell, idx) => (
              <th key={idx} className="px-3.5 py-2.5 whitespace-nowrap">
                {formatInlineText(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
          {dataRows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className={rIdx % 2 === 0 ? 'bg-transparent' : 'bg-slate-50/50 dark:bg-slate-800/30'}
            >
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-3.5 py-2 whitespace-normal leading-relaxed">
                  {formatInlineText(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FormattedMessage({ content }: FormattedMessageProps) {
  if (!content) return null;

  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let currentTableLines: string[] = [];
  let blockKey = 0;

  const flushTable = () => {
    if (currentTableLines.length > 0) {
      blocks.push(renderTable(currentTableLines, blockKey++));
      currentTableLines = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Table line detection
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      currentTableLines.push(trimmed);
      continue;
    } else {
      flushTable();
    }

    if (!trimmed) {
      blocks.push(<div key={`sp-${blockKey++}`} className="h-2" />);
      continue;
    }

    // Headers (#, ##, ###)
    if (trimmed.startsWith('#')) {
      const level = trimmed.match(/^#+/)?.[0].length || 1;
      const headerText = trimmed.replace(/^#+\s*/, '');
      const sizeClass = level === 1 ? 'text-base font-bold' : level === 2 ? 'text-sm font-bold' : 'text-xs font-semibold';
      blocks.push(
        <h4 key={`h-${blockKey++}`} className={`${sizeClass} mt-2 mb-1 text-slate-900 dark:text-white`}>
          {formatInlineText(headerText)}
        </h4>
      );
      continue;
    }

    // Bullet lists (- or * or •)
    if (/^[-*•]\s+/.test(trimmed)) {
      const listText = trimmed.replace(/^[-*•]\s+/, '');
      blocks.push(
        <div key={`li-${blockKey++}`} className="flex items-start gap-2 my-1 pl-1">
          <span className="text-emerald-500 font-bold text-xs mt-0.5">•</span>
          <span className="flex-1">{formatInlineText(listText)}</span>
        </div>
      );
      continue;
    }

    // Numbered lists (1., 2.)
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      blocks.push(
        <div key={`nli-${blockKey++}`} className="flex items-start gap-2 my-1 pl-1">
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-xs mt-0.5">{numMatch[1]}.</span>
          <span className="flex-1">{formatInlineText(numMatch[2])}</span>
        </div>
      );
      continue;
    }

    // Regular paragraph line
    blocks.push(
      <p key={`p-${blockKey++}`} className="my-1 leading-relaxed">
        {formatInlineText(line)}
      </p>
    );
  }

  flushTable();

  return <div className="space-y-0.5 text-xs sm:text-sm">{blocks}</div>;
}
