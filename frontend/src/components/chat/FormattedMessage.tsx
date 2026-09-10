'use client';

import React from 'react';

interface FormattedMessageProps {
  content: string;
  isUser?: boolean;
}

// Helper to format inline markdown elements (bold, italic, code)
function formatInlineText(text: string, isUser?: boolean): React.ReactNode[] {
  if (!text) return [];

  const parts: React.ReactNode[] = [];
  let remaining = text;
  let keyIdx = 0;

  while (remaining.length > 0) {
    // Check for inline code
    const codeMatch = remaining.match(/^`([^`]+)`/);
    if (codeMatch) {
      parts.push(
        <code
          key={`code-${keyIdx++}`}
          className={
            isUser
              ? 'px-1.5 py-0.5 rounded bg-white/20 font-mono text-[11px] text-white font-semibold border border-white/30'
              : 'px-1.5 py-0.5 rounded bg-[#F4F1EA] font-mono text-[11px] text-[#C89B3C] font-semibold border border-[#E5E1D8]'
          }
        >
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
        <strong key={`bold-${keyIdx++}`} className={isUser ? 'font-bold text-white' : 'font-bold text-[#14213D]'}>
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
        <em key={`italic-${keyIdx++}`} className={isUser ? 'italic text-white/90' : 'italic text-[#2C3E50]'}>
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
function renderTable(tableLines: string[], tableKey: number, isUser?: boolean) {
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
    <div key={`table-${tableKey}`} className="my-3 overflow-x-auto rounded-xl border border-[#E5E1D8] bg-white shadow-sm text-[#1C1C1E]">
      <table className="w-full text-xs text-left border-collapse min-w-[320px]">
        <thead className="bg-[#FAF8F5] text-[#14213D] border-b border-[#E5E1D8] font-bold">
          <tr>
            {headerCells.map((cell, idx) => (
              <th key={idx} className="px-3.5 py-2.5 whitespace-nowrap">
                {formatInlineText(cell, false)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0EDE6] text-[#1C1C1E]">
          {dataRows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className={rIdx % 2 === 0 ? 'bg-transparent' : 'bg-[#FAF8F5]/60'}
            >
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-3.5 py-2 whitespace-normal leading-relaxed">
                  {formatInlineText(cell, false)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FormattedMessage({ content, isUser }: FormattedMessageProps) {
  if (!content) return null;

  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let currentTableLines: string[] = [];
  let blockKey = 0;

  const flushTable = () => {
    if (currentTableLines.length > 0) {
      blocks.push(renderTable(currentTableLines, blockKey++, isUser));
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
      const sizeClass = level === 1 ? 'text-base font-bold' : level === 2 ? 'text-sm font-bold' : 'text-xs font-bold';
      blocks.push(
        <h4 key={`h-${blockKey++}`} className={`${sizeClass} mt-2 mb-1 ${isUser ? 'text-white' : 'text-[#14213D]'}`}>
          {formatInlineText(headerText, isUser)}
        </h4>
      );
      continue;
    }

    // Bullet lists (- or * or •)
    if (/^[-*•]\s+/.test(trimmed)) {
      const listText = trimmed.replace(/^[-*•]\s+/, '');
      blocks.push(
        <div key={`li-${blockKey++}`} className="flex items-start gap-2 my-1 pl-1">
          <span className={`${isUser ? 'text-white' : 'text-[#C89B3C]'} font-bold text-xs mt-0.5 shrink-0`}>•</span>
          <span className={`flex-1 min-w-0 break-words ${isUser ? 'text-white' : 'text-[#1C1C1E]'}`}>{formatInlineText(listText, isUser)}</span>
        </div>
      );
      continue;
    }

    // Numbered lists (1., 2.)
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      blocks.push(
        <div key={`nli-${blockKey++}`} className="flex items-start gap-2 my-1 pl-1">
          <span className={`${isUser ? 'text-white' : 'text-[#C89B3C]'} font-bold text-xs mt-0.5 shrink-0`}>{numMatch[1]}.</span>
          <span className={`flex-1 min-w-0 break-words ${isUser ? 'text-white' : 'text-[#1C1C1E]'}`}>{formatInlineText(numMatch[2], isUser)}</span>
        </div>
      );
      continue;
    }

    // Regular paragraph line
    blocks.push(
      <p key={`p-${blockKey++}`} className={`my-1 leading-relaxed ${isUser ? 'text-white font-medium' : 'text-[#1C1C1E]'}`}>
        {formatInlineText(line, isUser)}
      </p>
    );
  }

  flushTable();

  return <div className="space-y-0.5 text-xs sm:text-sm">{blocks}</div>;
}
