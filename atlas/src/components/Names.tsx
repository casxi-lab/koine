// A text with accounts in it, Claude Code 3 · north-2, as every page writes one. Where a name does not fit in its line it goes
// on in the next from the short name on, and a short name that does not fit in a line of its own breaks after its hyphens:
// never within Claude Code 3, before the dot or within a word. What is read out or copied is the plain text.

import { Fragment } from 'react';
import { piecesOf } from '@/board/names';
import { cn } from '@/lib/cn';

/**
 * `whole`: in a list of accounts a name goes to the next line with its number, and breaks after that only where a line of its
 * own is not wide enough. `lines`: from 1400 px on, where such a list stands in a narrow column, each has a line of its own.
 */
export const Names = ({ text, whole, lines }: { text: string; whole?: boolean; lines?: boolean }) => <>{piecesOf(text).map((p, i) => {
  if (typeof p === 'string') return p;
  const name = p.short ? <><span className="whitespace-nowrap">{p.head}</span> <span className="inline-block max-w-full">{p.short}{p.end}</span></> : <span className="whitespace-nowrap">{p.head}{p.end}</span>;
  return whole || lines ? <span key={i} data-name className={cn('inline-block max-w-full', lines && 'min-[1400px]:block')}>{name}</span> : <Fragment key={i}>{name}</Fragment>;
})}</>;
