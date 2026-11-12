// Compare A → B: the state of every task at the end of day A and at the end of day B (from
// statusHistory, via statusAt), the tasks whose state differs, and version counts at both days.

import { ArrowLeftRight, ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Day, StatusChange, Task, Timeline, Version } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { ProgressBar } from '@/components/ProgressBar';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { useAtlas } from '@/data';
import { atOrBefore, countsAt, statusAt, type StatusAt } from '@/data/asof';
import { cn } from '@/lib/cn';
import { StateChip } from '@/views/asof-ui';
import { addDays, mdw } from './dates';
import { ChipButton } from './PeriodBar';
import { WorkBadge } from './Transition';

type Change = 'added' | 'removed' | 'started' | 'closed' | 'blocked' | 'resumed' | 'cancelled' | 'result' | 'other' | 'same';

const CHANGE_LABEL: Record<Change, string> = {
  added: '新增',
  removed: '删除',
  started: '开工',
  closed: '关闭',
  blocked: '转为阻塞',
  resumed: '解除阻塞',
  cancelled: '取消',
  result: '验证结果变化',
  other: '其他变化',
  same: '未变',
};
const CHANGE_ORDER: Change[] = ['closed', 'started', 'blocked', 'resumed', 'cancelled', 'result', 'added', 'removed', 'other'];

function classify(a: StatusAt, b: StatusAt): Change {
  if (!a.exists && b.exists) return 'added';
  if (a.exists && !b.exists) return 'removed';
  if (!a.exists && !b.exists) return 'same';
  if (a.work === b.work) return a.result === b.result ? 'same' : 'result';
  if (b.work === 'COMPLETE') return 'closed';
  if (b.work === 'CANCELLED') return 'cancelled';
  if (b.work === 'BLOCKED') return 'blocked';
  if (a.work === 'BLOCKED' && b.work === 'IN PROGRESS') return 'resumed';
  if (a.work === 'PLANNED' && b.work === 'IN PROGRESS') return 'started';
  return 'other';
}

interface Row {
  task: Task;
  a: StatusAt;
  b: StatusAt;
  change: Change;
  between: StatusChange[];
}

export interface CompareViewProps {
  tasks: Task[];
  versions: Version[];
  burnup: Timeline['burnup'];
  a: Day;
  b: Day;
  min: Day;
  max: Day;
  periodFrom: Day;
  periodTo: Day;
  onChange: (a: Day, b: Day) => void;
  desktop: boolean;
}

export function CompareView({ tasks, versions, burnup, a, b, min, max, periodFrom, periodTo, onChange, desktop }: CompareViewProps) {
  const atlas = useAtlas();
  const [only, setOnly] = useState<Change | 'all-changed' | 'all'>('all-changed');
  const [lo, hi] = a <= b ? [a, b] : [b, a];

  const rows = useMemo<Row[]>(() => {
    return tasks.map(task => {
      const sa = statusAt(task, lo)!;
      const sb = statusAt(task, hi)!;
      const between = task.statusHistory.filter(c => !atOrBefore(c.t, lo) && atOrBefore(c.t, hi));
      return { task, a: sa, b: sb, change: classify(sa, sb), between };
    });
  }, [tasks, lo, hi]);

  const counts = useMemo(() => {
    const c = new Map<Change, number>();
    for (const r of rows) c.set(r.change, (c.get(r.change) ?? 0) + 1);
    return c;
  }, [rows]);
  const changed = rows.filter(r => r.change !== 'same');
  const visible = rows.filter(r =>
    only === 'all' ? r.a.exists || r.b.exists : only === 'all-changed' ? r.change !== 'same' : r.change === only,
  );

  // Group by version (plan order).
  const byVersion = useMemo(() => {
    const m = new Map<string, Row[]>();
    for (const r of visible) {
      const k = r.task.version;
      const arr = m.get(k);
      if (arr) arr.push(r);
      else m.set(k, [r]);
    }
    const order = new Map(versions.map((v, i) => [v.id, i]));
    return [...m.entries()].sort((x, y) => (order.get(x[0]) ?? 99) - (order.get(y[0]) ?? 99));
  }, [visible, versions]);

  const vRows = versions
    .filter(v => burnup[v.id]?.length)
    .map(v => ({ v, ca: countsAt(v.id, lo, burnup), cb: countsAt(v.id, hi, burnup) }))
    .filter(x => x.ca || x.cb);

  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="compare">
      {/* controls */}
      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface p-3 md:flex-row md:items-end md:p-4">
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2 md:gap-3">
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-xs font-medium text-ink-2">A（当天结束时）</span>
            <Input type="date" min={min} max={max} value={a} onChange={e => e.target.value && onChange(e.target.value, b)} data-testid="compare-a" />
          </label>
          <Button variant="ghost" size="icon" className="max-md:size-11" aria-label="交换 A 与 B" onClick={() => onChange(b, a)}>
            <ArrowLeftRight />
          </Button>
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-xs font-medium text-ink-2">B（当天结束时）</span>
            <Input type="date" min={min} max={max} value={b} onChange={e => e.target.value && onChange(a, e.target.value)} data-testid="compare-b" />
          </label>
        </div>
        <Button variant="secondary" className="max-md:h-11" onClick={() => onChange(addDays(periodFrom, -1), periodTo)}>
          使用所选时段
        </Button>
      </div>

      <p className="text-[13px] leading-relaxed text-ink-2">
        <span className="font-medium text-ink-1">{mdw(lo)}</span> 结束时 → <span className="font-medium text-ink-1">{mdw(hi)}</span> 结束时：
        <span className="tabular font-semibold text-ink-1"> {changed.length} </span>个任务的状态不同（共 {rows.filter(r => r.a.exists || r.b.exists).length} 个任务）。
        状态取自各任务在状态页上的历史（每个 casxi-build 提交一次）。
      </p>

      {/* version counts at A and B */}
      {vRows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="grid grid-cols-[minmax(0,1fr)] divide-y divide-line">
            {vRows.map(({ v, ca, cb }) => {
              const d = cb ? cb.complete - (ca?.complete ?? 0) : undefined;
              const delta =
                d === undefined ? null : (
                  <span className="tabular shrink-0 text-xs text-ink-2">
                    完成 <span className={cn('font-semibold', d > 0 ? 'text-good-ink' : 'text-ink-1')}>{signed(d)}</span>
                  </span>
                );
              return (
                <div key={v.id} className="grid min-w-0 items-center gap-x-4 gap-y-1.5 px-4 py-2.5 md:grid-cols-[11rem_minmax(0,1fr)_auto_minmax(0,1fr)_4.5rem]">
                  <span className="flex min-w-0 items-center gap-2">
                    <EntityChip id={v.id} showTitle={false} />
                    <ProjectBadge project={v.project} size="sm" />
                    <span className="ml-auto md:hidden">{delta}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-4 shrink-0 text-xs font-semibold text-ink-3">A</span>
                    {ca ? <ProgressBar counts={ca} size="sm" className="flex-1" /> : <span className="text-xs text-ink-3">尚未实例化</span>}
                  </span>
                  <ArrowRight className="hidden size-3.5 text-ink-3 md:block" aria-hidden />
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-4 shrink-0 text-xs font-semibold text-ink-3">B</span>
                    {cb ? <ProgressBar counts={cb} size="sm" className="flex-1" /> : <span className="text-xs text-ink-3">尚未实例化</span>}
                  </span>
                  <span className="hidden justify-end md:flex">{delta}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* change filter */}
      <div className="flex min-w-0 flex-wrap items-center gap-1.5" role="group" aria-label="变化类型">
        <ChipButton pressed={only === 'all-changed'} onClick={() => setOnly('all-changed')}>
          有变化 <span className="tabular text-ink-3">{changed.length}</span>
        </ChipButton>
        {CHANGE_ORDER.filter(c => counts.get(c)).map(c => (
          <ChipButton key={c} pressed={only === c} onClick={() => setOnly(only === c ? 'all-changed' : c)} testId={`compare-${c}`}>
            {CHANGE_LABEL[c]} <span className="tabular text-ink-3">{counts.get(c)}</span>
          </ChipButton>
        ))}
        <ChipButton pressed={only === 'all'} onClick={() => setOnly('all')}>
          全部任务
        </ChipButton>
      </div>

      {visible.length === 0 ? (
        <EmptyState title={lo === hi ? 'A 与 B 是同一天' : '两个日期之间没有任务状态变化'}>选择相隔更远的两天，或点“使用所选时段”。</EmptyState>
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          {byVersion.map(([vid, list]) => (
            <section key={vid} className={cn('min-w-0', desktop && 'overflow-hidden rounded-xl border border-line bg-surface')}>
              <div className={cn('flex items-center gap-2 text-[13px] font-semibold text-ink-1', desktop ? 'h-10 border-b border-line bg-wash px-4' : 'h-10 px-1')}>
                <EntityChip id={vid} size="sm" showTitle={false} />
                <span className="tabular ml-auto text-xs font-normal text-ink-3">{list.length}</span>
              </div>
              <div className={cn(desktop ? 'divide-y divide-line' : 'flex flex-col gap-2')}>
                {list.map(r => (
                  <CompareRow key={r.task.id} row={r} desktop={desktop} atlasHasPr={id => !!atlas.get(id)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

function StateCell({ s }: { s: StatusAt }) {
  if (!s.exists) return <WorkBadge missing={s.removed ? '已删除' : '尚无'} />;
  return <WorkBadge work={s.work} result={s.result} />;
}

function CompareRow({ row: r, desktop, atlasHasPr }: { row: Row; desktop: boolean; atlasHasPr: (id: string) => boolean }) {
  const prs = [...new Set(r.between.map(c => c.pr).filter((p): p is string => !!p && atlasHasPr(p)))];
  const label = r.change === 'same' ? '未变' : CHANGE_LABEL[r.change];
  if (desktop) {
    return (
      <div className="grid min-h-11 min-w-0 grid-cols-[minmax(0,1fr)_7.5rem_0.75rem_7.5rem_6.5rem_8.5rem] items-center gap-x-3 px-4 py-1.5" data-testid="compare-row">
        <span className="flex min-w-0">
          <StateChip id={r.task.id} size="sm" statusIcon />
        </span>
        <span className="flex min-w-0">
          <StateCell s={r.a} />
        </span>
        <ArrowRight className="size-3 text-ink-3" aria-label="变为" />
        <span className="flex min-w-0">
          <StateCell s={r.b} />
        </span>
        <span className={cn('text-xs', r.change === 'same' ? 'text-ink-3' : 'text-ink-1')}>
          {label}
          {r.between.length > 1 && <span className="text-ink-3"> · {r.between.length} 次</span>}
        </span>
        <span className="flex min-w-0 items-center justify-end gap-1">
          {prs.length > 0 && <EntityChip id={prs[prs.length - 1]} size="sm" showTitle={false} />}
          {prs.length > 1 && (
            <span className="tabular text-[11px] text-ink-3" title={prs.join('、')}>
              +{prs.length - 1}
            </span>
          )}
        </span>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-surface px-3 py-2.5" data-testid="compare-row">
      <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
        <span className="font-medium text-ink-1">{label}</span>
        {r.between.length > 1 && <span className="text-ink-3">{r.between.length} 次变化</span>}
      </div>
      <span className="flex min-w-0">
        <StateChip id={r.task.id} statusIcon />
      </span>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-ink-3">A</span>
        <StateCell s={r.a} />
        <ArrowRight className="size-3 text-ink-3" aria-label="变为" />
        <span className="text-[11px] font-semibold text-ink-3">B</span>
        <StateCell s={r.b} />
      </div>
      {prs.length > 0 && (
        <div className="flex min-w-0 flex-wrap gap-1">
          {prs.slice(-3).map(p => (
            <EntityChip key={p} id={p} size="sm" showTitle={false} />
          ))}
        </div>
      )}
    </div>
  );
}
