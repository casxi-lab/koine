// What there is to know of some sessions put together, those of a task (./TaskPanel.tsx) or a project's own (./Leads.tsx): what was done beside
// them, on which kind of token the money went, the models and the requests, and the sessions one by one, the reviews behind one line. All of it is of
// the whole time.

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Detail, ProductDetail, Tally } from '@shared/usage/tally';
import { besideLines, columnText, contextText, modelsText, PRODUCT, requestsText, sessionLines, tokenRows, tokensText, UNIT, type BesideLine, type NameOf, type SessionLine, type View } from '@/board/usage-page';
import { Names } from '@/components/Names';
import { cn } from '@/lib/cn';
import { CELL, HEAD } from './parts';

export const Block = ({ title, note, children }: { title?: ReactNode; note?: ReactNode; children: ReactNode }) => (
  <section className="mt-5 border-t border-line pt-4">
    {title && <h3 className="flex flex-wrap items-center gap-x-3 text-sm font-semibold">{title}</h3>}{note && <p className="mt-0.5 text-[12px] text-ink-2">{note}</p>}{children}
  </section>
);

/** Four steps of the ink, the kind that costs the most by the token first. */
const SHADE = ['var(--ink-1)', 'color-mix(in oklab, var(--ink-1) 72%, var(--surface))', 'color-mix(in oklab, var(--ink-1) 46%, var(--surface))', 'color-mix(in oklab, var(--ink-1) 30%, var(--surface))'];
export const Tokens = ({ detail: { by } }: { detail: Detail }) => (
  <Block title="钱花在哪种 token 上">{by.map(p => <Kinds key={p.product} of={p} named={by.length > 1 || p.product !== 'claude'} />)}</Block>
);
/** Of each product by itself, for they do not tell of the same kinds. */
function Kinds({ of, named }: { of: ProductDetail; named: boolean }) {
  const rows = tokenRows(of), name = PRODUCT[of.product];
  return (
    <div className="[&+&]:mt-5" data-product={of.product}>
      {named && <h4 className="mt-2 text-[13px] font-semibold">{name}</h4>}
      <p className="mt-0.5 text-[12px] text-ink-2">{tokensText(of)}</p>
      <span aria-hidden className="mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-[3px]">{rows.map((r, i) => r.part > 0 && <i key={r.word} style={{ width: `${r.part * 100}%`, background: SHADE[i] }} />)}</span>
      <table className="mt-1.5 w-full border-separate border-spacing-0 text-[13px]" data-testid="usage-tokens">
        <caption className="sr-only">{named && `${name}：`}每种 token 的数量与折算金额</caption>
        <thead><tr>{['种类', '数量', columnText('amount', 'cost'), '占'].map((h, i) => <th key={h} scope="col" className={cn(HEAD, 'px-0', i > 0 && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.word}>
              <th scope="row" className={cn(CELL, 'px-0 text-left font-normal')}><span className="inline-flex items-center gap-1.5"><i aria-hidden className="size-2.5 rounded-[3px]" style={{ background: SHADE[i] }} />{r.word}</span></th>
              {[r.tokens, r.cost, r.share].map((v, k) => <td key={k} className={cn(CELL, 'tabular px-0 text-right')}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Models = ({ detail }: { detail: Detail }) => (
  <Block title="模型与上下文">
    <dl className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-y-1.5 text-[13px]">
      <dt className="text-ink-3">按模型</dt><dd>{modelsText(detail)}</dd>
      <dt className="text-ink-3">请求数</dt><dd>{requestsText(detail)}</dd>
      <dt className="text-ink-3">最大上下文</dt><dd>{contextText(detail)}</dd>
    </dl>
  </Block>
);

interface Shown { tally: Tally; detail: Detail; unit: View['unit']; nameOf: NameOf; /** What all of it is of: 这个任务. */ of: string }
/** What was done beside them, under the sums that it is in: a line for the reviews of each product, and one for all else. */
export function Beside({ tally, detail, unit, nameOf, of }: Shown) {
  const lines = besideLines(tally, detail, unit, nameOf, of);
  return lines.length > 0 && (
    <ul className="mt-2.5 grid gap-1 text-[13px]" data-testid="usage-beside">
      {lines.map(l => (
        <li key={l.key} data-beside={l.key} className="flex min-w-0 flex-wrap items-baseline gap-x-2.5"><span className="font-medium">{l.word}</span><span className="tabular text-ink-2">{l.count} 个会话</span><b className="tabular font-semibold">{l.value}</b>{l.share && <span className="tabular text-ink-2">{l.share}</span>}</li>
      ))}
    </ul>
  );
}

const LINE = 'flex min-w-0 items-baseline justify-between gap-3 py-2';
const Session = ({ line: s, id }: { line: SessionLine; id: string }) => (
  <li className={LINE} data-session-line={id}>
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5"><span className="font-medium">{s.name}{s.note && <span className="font-normal text-ink-2">（{s.note}）</span>}</span><Names text={s.account} whole /><span className="tabular text-[12px] text-ink-2">{s.when}</span></span>
    <b className="tabular shrink-0 text-right font-semibold">{s.value}</b>
  </li>
);
/** One line of all of them, and a press opens the sessions one by one. */
function Together({ line: { key, word, count, note, value, sessions } }: { line: BesideLine }) {
  const [open, setOpen] = useState(false), Chevron = open ? ChevronUp : ChevronDown;
  return (
    <li data-together={key}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn(LINE, 'w-full rounded-md text-left hover:bg-wash max-md:min-h-11 max-md:items-center')}>
        <span className="inline-flex min-w-0 items-center gap-1.5"><span><span className="font-medium">{word}</span> <span className="tabular">{count} 个</span>{note && <span className="text-ink-2">（{note}）</span>}</span><Chevron aria-hidden className="size-3.5 shrink-0 text-ink-3" /></span><b className="tabular shrink-0 text-right font-semibold">{value}</b>
      </button>
      {open && <ul className="mb-2 ml-3 divide-y divide-line border-l border-line pl-3">{sessions.map(s => <Session key={s.key} line={s} id={`${key} ${s.key}`} />)}</ul>}
    </li>
  );
}
export const Sessions = ({ tally, detail, unit, nameOf, of }: Shown) => (
  <Block title={`开过 ${detail.sessions.length} 个会话`} note={unit === 'cost' ? undefined : `右边是${UNIT[unit].column}`}>
    <ul className="mt-1 divide-y divide-line text-[13px]">
      {sessionLines(tally, detail, unit, nameOf).map(s => <Session key={s.key} line={s} id={s.key} />)}
      {besideLines(tally, detail, unit, nameOf, of).map(l => <Together key={l.key} line={l} />)}
    </ul>
  </Block>
);
