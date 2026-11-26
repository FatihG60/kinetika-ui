import React from 'react';

const KEYWORDS = new Set([
  'import',
  'from',
  'export',
  'default',
  'type',
  'interface',
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'switch',
  'case',
  'break',
  'continue',
  'new',
  'true',
  'false',
  'null',
  'undefined',
  'as',
  'extends',
  'implements',
  'async',
  'await',
  'try',
  'catch',
  'throw',
  'typeof',
  'keyof',
  'in',
  'of',
]);

const TOKEN_RE =
  /(\/\/.*$|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Z][A-Za-z0-9_]*\b|\b[a-z_$][A-Za-z0-9_$]*\b)/g;

export function highlightTsxLine(line: string): React.ReactNode {
  if (!line) return ' ';

  const trimmed = line.trimStart();
  if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/')) {
    return <span className="italic text-[#636875]">{line}</span>;
  }

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;

  let match: RegExpExecArray | null = TOKEN_RE.exec(line);
  let keyIdx = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    let cls = '';

    if (token.startsWith('//')) {
      cls = 'italic text-[#636875]';
    } else if (token.startsWith("'") || token.startsWith('"') || token.startsWith('`')) {
      cls = 'text-[#86EFAC]';
    } else if (/^\d/.test(token)) {
      cls = 'text-[#FCD34D]';
    } else if (/^[A-Z]/.test(token)) {
      cls = 'text-[#C4B5FD]';
    } else if (KEYWORDS.has(token)) {
      cls = 'text-[#60A5FA]';
    }

    if (cls) {
      parts.push(
        <span key={`tok-${keyIdx++}`} className={cls}>
          {token}
        </span>,
      );
    } else {
      parts.push(token);
    }

    lastIndex = TOKEN_RE.lastIndex;
    match = TOKEN_RE.exec(line);
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}
