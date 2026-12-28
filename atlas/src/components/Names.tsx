// A text with accounts in it, 账号 3 · north-2, as every page writes one. Where a name does not fit in its line it goes on in
// the next from the short name on, and a short name that does not fit in a line of its own breaks after its hyphens: never
// between 账 and 号, before the dot or within a word. What is read out or copied is the plain text.

import { Fragment } from 'react';
import { piecesOf } from '@/board/names';

export const Names = ({ text }: { text: string }) => <>{piecesOf(text).map((p, i) => (typeof p === 'string' ? p : (
  <Fragment key={i}><span className="whitespace-nowrap">{p.head}</span> <span className="inline-block max-w-full">{p.short}{p.end}</span></Fragment>
)))}</>;
