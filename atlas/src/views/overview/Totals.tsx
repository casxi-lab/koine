// 合计: the figures of the overview, each a link to what it counts (koine/0.4/A01/T03 D1). The figures are src/board/totals.ts's;
// a cell that cannot be worked out is not drawn, and never 0. On a phone they are four by two, a word and a number each, with
// under it only what the number is made of; from 768 px each has its icon and a line on how it is counted.

import {
  CircleCheckBig, CirclePlay, CircleDot, Inbox, Layers, Lightbulb, ListChecks, OctagonPause, type LucideIcon,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { waitedText, type Times } from '@/board/sessions';
import type { Counted, Totals as Figures } from '@/board/totals';
import type { StatusCounts } from '@shared/model';
import { projectLabel } from '@/components/ProjectBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';
import { CountUp } from './motion';

export interface Cell {
  key: string;
  label: string;
  /** undefined: it is being read. */
  value?: number;
  /** A second number beside it, or what it is out of. */
  plus?: number;
  of?: number;
  icon: LucideIcon;
  look?: string;
  to?: string;
  counts?: StatusCounts;
  /** What the number is made of, at every size. */
  made?: ReactNode;
  /** How it is counted, where there is room. */
  note?: ReactNode;
}

const tasks = (versions: string[], works: string[]) => `/tasks?v=${versions.map(encodeURIComponent).join(',')}&w=${works.map(encodeURIComponent).join(',')}`;
const OPEN = '/findings?s=open,awaiting-owner';
/** The open findings of the bundle, and in words how many were registered of late. */
export interface Found { open: number; added: string }
/** Cancelled tasks are in no count, and so not in the lists either. */
const COUNTED = ['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE'];

/** 当前版本完成 and 总计完成. `named`: of how many projects and versions, where every one is known. */
function doneCells(current: Counted, all: Counted | undefined, named: boolean): Cell[] {
  const projects = (versions: string[]) => new Set(versions.map(v => v.split('@')[0])).size;
  return [
    {
      key: 'done', label: '当前版本完成', value: current.counts.complete, of: current.counts.total, icon: ListChecks, counts: current.counts, to: tasks(current.versions, COUNTED),
      note: `${current.versions.length} 个当前版本的任务合计（不含已取消）`,
    },
    ...(all ? [{
      key: 'total', label: '总计完成', value: all.counts.complete, of: all.counts.total, icon: Layers, counts: all.counts, to: all.versions.length > 0 ? tasks(all.versions, COUNTED) : undefined,
      note: named && `${projects(all.versions)} 个项目 ${all.versions.length} 个版本的任务合计（不含已取消）`,
    }] : []),
  ];
}

/** Of now. `reading`: the ledger is on its way. `findings`: what the whole bundle has of them; without it the page has not got that. `partly`: not every session is read. */
export function cellsNow(t: Figures, o: { reading: boolean; findings?: Found; times: Times; partly?: boolean }): Cell[] {
  const said = (n: number | undefined) => (o.reading ? undefined : n);
  const drawn = (n: unknown) => o.reading || n !== undefined;
  const { todos, unchecked } = t, open = t.findings ?? o.findings?.open;
  // Without a ledger to read most of what waits for the owner is not known: that is not 0.
  const yours = (todos || t.yours > 0) && <span className="whitespace-nowrap">等你 {t.yours}</span>;
  return [
    ...doneCells(t.current, t.all, o.findings !== undefined),
    ...(drawn(t.start) ? [{ key: 'hands', label: '在做与可开工', value: said(t.going + t.yours), plus: t.start, icon: CirclePlay, to: '/board', note: '可以开工的由项目会话去做' }] : []),
    { key: 'progress', label: '在做', value: said(t.going + t.yours), icon: CircleDot, to: '/board', made: <>在走 {t.going} {yours}</> },
    {
      key: 'blocked', label: '阻塞', value: said(t.blocked), icon: OctagonPause, look: t.blocked > 0 ? 'text-critical' : undefined, to: '/board',
      note: t.held.map(([p, n]) => `${projectLabel(p)} ${n}`).join(' · ') || '没有等前提、实机或授权的',
    },
    ...(drawn(todos) ? [{
      key: 'todos', label: '待你决定', value: said(todos?.count), icon: Inbox, look: todos?.count ? 'text-warning' : undefined, to: '/decisions',
      made: todos?.since && <><span className="max-md:hidden">最早的一件</span>{waitedText(todos.since, o.times)}</>, note: o.partly && '会话没有读全，可能还有',
    }] : []),
    ...(drawn(unchecked) ? [{
      key: 'unchecked', label: '等核对的完成', value: said(unchecked?.count), icon: CircleCheckBig,
      made: unchecked?.cut && '只数了待勾选的', note: unchecked?.cut ? '最近的事件还没有读到' : '报了勾选或关闭、还没有生效的任务',
    }] : []),
    ...(drawn(open) ? [{
      key: 'findings', label: '未处置的发现', value: said(open), icon: Lightbulb, to: OPEN,
      note: [o.findings?.added, t.findings !== undefined && '点开的清单取自数据包，会差几条'].filter(Boolean).join('；'),
    }] : []),
  ];
}

/** Of a past day: what the bundle says of it. */
export function cellsAt(t: { current: Counted; all: Counted; going: number; blocked: number; findings: Found }): Cell[] {
  return [
    ...doneCells(t.current, t.all, true),
    { key: 'progress', label: '在做', value: t.going, icon: CircleDot, to: tasks(t.current.versions, ['IN PROGRESS']), note: '当前版本中那天开了工、没有关闭的' },
    { key: 'blocked', label: '阻塞', value: t.blocked, icon: OctagonPause, look: t.blocked > 0 ? 'text-critical' : undefined, to: tasks(t.current.versions, ['BLOCKED']), note: '当前版本中那天记着阻塞的' },
    { key: 'findings', label: '未处置的发现', value: t.findings.open, icon: Lightbulb, to: OPEN, note: t.findings.added },
  ];
}

function Tile({ of: c }: { of: Cell }) {
  return (
    <>
      <span className="flex min-w-0 items-center gap-1.5 text-[11px] leading-4 text-ink-2 md:text-[12px]">
        <c.icon aria-hidden className={cn('size-3.5 shrink-0 max-md:hidden', c.look ?? 'text-ink-3')} />
        {c.label}
      </span>
      {c.value === undefined ? <span aria-busy="true"><Skeleton className="h-[22px] w-10 md:h-7" /><span className="sr-only">正在读</span></span> : (
        <span data-cell="value" className="flex items-baseline gap-0.5 text-[20px] font-semibold leading-[22px] tracking-[-0.02em] text-ink-1 md:text-[26px] md:leading-7">
          <CountUp value={c.value} />
          {c.plus !== undefined && <><span className="mx-0.5 text-[14px] font-normal text-ink-3">+</span><CountUp value={c.plus} /></>}
          {c.of !== undefined && <span className="text-[11px] font-normal tracking-normal text-ink-3 md:text-[14px]">/{c.of}</span>}
        </span>
      )}
      {c.counts && <ProgressBar counts={c.counts} size="sm" showLabel={false} className="mt-1" />}
      {c.value !== undefined && c.made && <span className="tabular text-[11px] leading-snug text-ink-2 md:text-[12px]" data-cell="made">{c.made}</span>}
      {c.value !== undefined && c.note && <span className="text-[11.5px] leading-snug text-ink-3 max-md:hidden" data-cell="note">{c.note}</span>}
    </>
  );
}

export function Totals({ cells }: { cells: Cell[] }) {
  const box = 'flex h-full min-w-0 flex-col gap-1 px-2 py-2 md:px-3.5 md:py-3';
  return (
    // One row where the labels fit in it, the first two with their bars the wider; else four in a row.
    <ul
      aria-label="要点" data-testid="kpis" style={{ '--one-row': `repeat(2, minmax(0, 1.5fr)) repeat(${Math.max(1, cells.length - 2)}, minmax(0, 1fr))` } as CSSProperties}
      className="grid min-w-0 grid-cols-4 overflow-hidden rounded-xl border border-line bg-surface min-[85rem]:[grid-template-columns:var(--one-row)]"
    >
      {cells.map(c => (
        <li key={c.key} className="-ml-px -mt-px min-w-0 border-l border-t border-line">
          {c.to ? <Link to={c.to} data-kpi={c.key} className={cn(box, 'no-underline transition-colors hover:bg-wash focus-visible:-outline-offset-2')}><Tile of={c} /></Link>
            : <div data-kpi={c.key} className={box}><Tile of={c} /></div>}
        </li>
      ))}
    </ul>
  );
}
