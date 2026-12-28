// What there is to know of some sessions put together, those of a task (./TaskPanel.tsx) or a project's own (./Leads.tsx): on which kind of
// token the money went, the models and the requests, and the sessions one by one. All of it is of the whole time.

import type { ReactNode } from 'react';
import type { Detail, Tally } from '@shared/usage/tally';
import { columnText, modelsText, requestsText, sessionLines, tokenRows, tokensText, UNIT, valueText, type NameOf, type View } from '@/board/usage-page';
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
export function Tokens({ detail }: { detail: Detail }) {
  const rows = tokenRows(detail);
  return (
    <Block title="钱花在哪种 token 上" note={tokensText(detail)}>
      <span aria-hidden className="mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-[3px]">{rows.map((r, i) => r.part > 0 && <i key={r.word} style={{ width: `${r.part * 100}%`, background: SHADE[i] }} />)}</span>
      <table className="mt-1.5 w-full border-separate border-spacing-0 text-[13px]" data-testid="usage-tokens">
        <caption className="sr-only">每种 token 的数量与折算金额</caption>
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
    </Block>
  );
}

export const Models = ({ detail }: { detail: Detail }) => (
  <Block title="模型与上下文">
    <dl className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-y-1.5 text-[13px]">
      <dt className="text-ink-3">按模型</dt><dd>{modelsText(detail)}</dd>
      <dt className="text-ink-3">请求数</dt><dd>{requestsText(detail.requests)}</dd>
      <dt className="text-ink-3">最大上下文</dt><dd>主会话最大到 {valueText(detail.context, 'output')} token</dd>
    </dl>
  </Block>
);

export const Sessions = ({ tally, detail, unit, nameOf }: { tally: Tally; detail: Detail; unit: View['unit']; nameOf: NameOf }) => (
  <Block title={`开过 ${detail.sessions.length} 个会话`} note={unit === 'cost' ? undefined : `右边是${UNIT[unit].column}`}>
    <ul className="mt-1 divide-y divide-line text-[13px]">
      {sessionLines(tally, detail, unit, nameOf).map(s => (
        <li key={s.key} className="flex min-w-0 items-baseline justify-between gap-3 py-2" data-session-line={s.key}>
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5"><span className="font-medium">{s.name}{s.note && <span className="font-normal text-ink-2">（{s.note}）</span>}</span><Names text={s.account} whole /><span className="tabular text-[12px] text-ink-2">{s.when}</span></span>
          <b className="tabular shrink-0 font-semibold">{s.value}</b>
        </li>
      ))}
    </ul>
  </Block>
);
