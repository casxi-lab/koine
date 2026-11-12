// RichTitle: an entity title as written, with its inline math and code rendered (task, finding and
// scope titles quote formulas such as $\mathbb{Q}[x]$). Plain titles render as text, without the
// Markdown pipeline. For places that cannot hold markup (chips, `title` attributes, tooltips) use
// plainTitle() from src/lib/format.ts instead.

import { memo, type ReactNode } from 'react';
import { texToPlain } from '@/lib/format';
import { MarkdownView } from './markdown/MarkdownView';

/**
 * Splits a title cut in the middle of a formula (an odd number of unescaped "$", e.g. a finding
 * title shortened with "…") into the balanced part and the cut formula as plain text.
 */
export function splitCutMath(text: string): { rich: string; tail: string } {
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === '$') at.push(i);
  }
  if (at.length % 2 === 0) return { rich: text, tail: '' };
  const last = at[at.length - 1]!;
  return { rich: text.slice(0, last), tail: texToPlain(text.slice(last + 1)) };
}

/** Markdown links become their text: a title usually sits inside a link already. */
const unlink = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');

export const RichTitle = memo(function RichTitle({ text, className }: { text: string; className?: string }) {
  const { rich, tail } = splitCutMath(text);
  let body: ReactNode = rich + tail;
  if (/[$`]/.test(rich)) {
    const md = <MarkdownView text={unlink(rich)} inline linkRefs={false} className="md-title" />;
    body = tail ? <>{md}{tail}</> : md;
  }
  return className ? <span className={className}>{body}</span> : <>{body}</>;
});
