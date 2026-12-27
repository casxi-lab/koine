// The tasks in progress of a project's card, from the ledger as it is now (src/board/board.ts): what each is and the phase
// it is in, then in small print its number, batch, pull requests with their checks, and whom it waits for. Below them the
// open pull requests that belong to none of them. A project that is not switched has no rows: `children` stand there.

import { Fragment, useState, type ReactNode } from 'react';
import { EntityLink } from '@/components/EntityLink';
import { RichTitle } from '@/components/RichTitle';
import { Button } from '@/components/ui/button';
import { waitsFor, whomNow, type ProjectBoard, type Row } from '@/board/board';
import type { PullLine } from '@/board/github';
import { cn } from '@/lib/cn';
import type { SlotTask } from './model';
import { SlotList } from './SlotList';

const ROWS = 6;
const PULLS = 4;

/** An open pull request and the state of its checks; its hit area is 44 px high on a touch screen. */
export function Pull({ pull: p }: { pull: PullLine }) {
  return (
    <span data-ci={p.ci.state}>
      <a href={p.href} target="_blank" rel="noreferrer" className="relative z-10 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3.5 pointer-coarse:after:content-['']">
        {p.label}
      </a>
      {p.draft && '（草稿）'} <span className={p.ci.state === 'failed' ? 'font-medium text-critical-ink' : undefined}>{p.ci.text}</span>
    </span>
  );
}

function TaskRow({ row: r }: { row: Row }) {
  const { you, waits, on } = whomNow(r);
  return (
    <li className="relative py-2" data-row={r.task} data-you={you ? '1' : undefined}>
      <div className="flex min-w-0 items-baseline gap-2">
        <EntityLink id={r.task} preview={false} className="min-w-0 flex-1 truncate text-[13px] no-underline after:absolute after:inset-0 hover:underline">
          <RichTitle text={r.title} />
        </EntityLink>
        <span className="shrink-0 text-[12px] font-medium text-ink-1" data-cell="phase">{r.phase}</span>
      </div>
      <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
        <span className="font-mono" data-cell="number">{r.number}</span>
        {r.batch !== undefined && <span className="tabular" data-cell="batch">批 {r.batch}{r.batches !== undefined && `/${r.batches}`}</span>}
        <span data-cell="ci">{r.pulls.length > 0 ? r.pulls.map((p, i) => <Fragment key={p.label}>{i > 0 && '，'}<Pull pull={p} /></Fragment>) : r.noPulls}</span>
        <span
          data-cell="waits"
          title={waitsFor(on ?? waits)}
          className={cn('max-w-full truncate', you ? 'rounded bg-ink-1 px-1.5 py-0.5 font-medium text-surface' : 'text-ink-2')}
        >
          {waitsFor(waits)}
        </span>
      </div>
    </li>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="py-1.5 text-[12px] text-ink-3">{children}</p>;

/** The tasks in progress of a project that is not switched, as the bundle has them. */
export const Unswitched = ({ slots, limit }: { slots: SlotTask[]; limit?: number }) => (
  <>
    <Note>还没有接入台账，看不到阶段。</Note>
    <SlotList slots={slots} limit={limit} empty="没有进行中的任务。" />
  </>
);

export function LiveRows({ board: { rows, rest }, children }: { board: ProjectBoard; children?: ReactNode }) {
  const [all, setAll] = useState(false);
  const more = Math.max(0, (rows?.length ?? 0) - ROWS) + Math.max(0, rest.length - PULLS);
  return (
    <>
      {!rows ? children : rows.length === 0 ? <Note>没有进行中的任务。</Note> : (
        <ul className="divide-y divide-line">{(all ? rows : rows.slice(0, ROWS)).map(r => <TaskRow key={r.task} row={r} />)}</ul>
      )}
      {rest.length > 0 && (
        <p className="flex flex-wrap gap-x-2 gap-y-1 border-t border-line pt-2 text-[11px] leading-relaxed text-ink-3" data-testid="rest-pulls">
          其他开着的 PR：
          {(all ? rest : rest.slice(0, PULLS)).map(p => <Pull key={p.label} pull={p} />)}
        </p>
      )}
      {more > 0 && (
        <Button variant="ghost" size="sm" className="-ml-2.5 mt-1 max-md:h-11" aria-expanded={all} onClick={() => setAll(v => !v)}>
          {all ? '收起' : `另有 ${more} 项`}
        </Button>
      )}
    </>
  );
}
