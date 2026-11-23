import { Fragment, type ReactNode } from 'react';

/**
 * Minimal inline formatting for narration strings: paragraphs (blank line), **bold**, *emphasis*
 * and `code`. Deliberately tiny — long-form content belongs in MDX.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="mb-2.5 last:mb-0">
          {inline(para)}
        </p>
      ))}
    </div>
  );
}

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(<Fragment key={k++}>{s.slice(last, m.index)}</Fragment>);
    const tok = m[0];
    if (tok.startsWith('**'))
      out.push(
        <strong key={k++} className="font-semibold text-text">
          {tok.slice(2, -2)}
        </strong>,
      );
    else if (tok.startsWith('`'))
      out.push(
        <code key={k++} className="rounded bg-surface-3 px-1 py-px font-mono text-[0.85em]">
          {tok.slice(1, -1)}
        </code>,
      );
    else out.push(<em key={k++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(<Fragment key={k++}>{s.slice(last)}</Fragment>);
  return out;
}
