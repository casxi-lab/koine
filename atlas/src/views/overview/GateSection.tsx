// 阶段门 of a version page: the items of the plan's gate as links (src/board/gate.ts; koine/0.4/A01/T00 D3): what each item
// names, how many of those tasks are closed, and the records that closed them. Whether an item is met is not said here:
// the checkpoint record says it when the gate is passed. The plan's text is fetched when the reader comes near.

import { useMemo, useRef, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { useInView } from 'motion/react';
import { Link } from 'react-router';
import type { Day, Doc, HistoryRecord, Version } from '@shared/model';
import { EntityLink } from '@/components/EntityLink';
import { TaskMark } from '@/components/TaskMark';
import { Skeleton } from '@/components/ui/skeleton';
import { closingRecord, gateHeading, gateItems, gateRecord, type GateItem } from '@/board/gate';
import { entityHref, useAtlas, useDocText } from '@/data';
import { atOrBefore, useAsOf } from '@/data/asof';
import { Muted, PageSection } from '@/views/task/ui';
import { TimelineLink } from './events';
import { useMilestoneStates } from './MilestoneCard';
import { workAt } from './model';
import { dotsAt, useStates } from './states';

const link = 'text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1';

/** The record, unless it came after the chosen day. */
function by(r: HistoryRecord | undefined, asOf: Day | undefined): HistoryRecord | undefined {
  const there = !asOf || (r?.addedAt ? atOrBefore(r.addedAt, asOf) : !!r?.day && r.day <= asOf);
  return there ? r : undefined;
}

export function GateSection({ version: v, plan, done }: { version: Version; plan: Doc; done: boolean }) {
  const atlas = useAtlas();
  const { asOf } = useAsOf();
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { once: true, margin: '600px 0px' });
  const heading = gateHeading(plan.headings);
  const text = useDocText(near && heading ? plan.id : undefined);
  const items = useMemo(() => (text.value === undefined ? undefined : gateItems(text.value, plan.headings)), [text.value, plan.headings]);
  const record = useMemo(() => gateRecord(atlas, v.project, v.version), [atlas, v]);
  const passed = by(record, asOf);
  return (
    <PageSection
      id="gate"
      title="阶段门"
      description="只列链接；是否满足，过门时写进检查点记录"
      actions={heading ? <TimelineLink to={entityHref(plan.id, { anchor: heading.anchor })}>计划原文</TimelineLink> : undefined}
    >
      <div ref={box} data-testid="gate" className="flex min-w-0 flex-col gap-3">
        {passed ? (
          <p className="text-[13px] text-ink-2">
            已过门，见 <EntityLink id={passed.id} /> {passed.day && <span className="tabular text-ink-3">{passed.day}</span>}
          </p>
        ) : done && <Muted>这一版的任务都已关闭，没有检查点记录。</Muted>}
        {!heading ? <Muted>计划里没有阶段门一节。</Muted>
          : near && !items && text.status !== 'loading' ? <Muted>计划的正文读不到，见计划原文。</Muted>
            : !items ? <div aria-busy={near}><Skeleton className="h-64 rounded-xl" /></div>
              : items.length === 0 ? <Muted>阶段门一节没有编号的项，见计划原文。</Muted>
                : <Items items={items} plan={plan} />}
      </div>
    </PageSection>
  );
}

function Items({ items, plan }: { items: GateItem[]; plan: Doc }) {
  const { atlas, asOf, live } = useStates();
  const dots = useMemo(() => new Map(dotsAt({ atlas, asOf, live }, [...new Set(items.flatMap(i => i.tasks))]).map(d => [d.id, d])), [items, atlas, asOf, live]);
  const named = useMemo(() => [...new Set(items.flatMap(i => i.milestones))], [items]);
  const milestones = new Map(useMilestoneStates(named).map(s => [s.milestone.id, s]));
  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
      {items.map(item => {
        const lines = entityHref(plan.id, { lines: { start: item.start, end: item.end } });
        const closed = item.tasks.filter(id => dots.get(id)?.state === 'done').length;
        const cancelled = item.tasks.filter(id => { const t = atlas.getAs(id, 'task'); return t && workAt(t, asOf) === 'CANCELLED'; });
        const said = [
          item.tasks.length > 0 && `点名 ${item.tasks.length} 个任务，已关闭 ${closed} 个`,
          cancelled.length > 0 && `已取消 ${cancelled.length} 个`,
          item.milestones.length > 0 && (item.tasks.length > 0 ? `${item.milestones.length} 个里程碑` : `点名 ${item.milestones.length} 个里程碑`),
        ].filter(Boolean).join('，');
        const head = (right: ReactNode) => (
          <span className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-0.5 md:flex-row md:items-baseline md:justify-between">
            <span className="flex min-w-0 gap-2 text-[13px] leading-snug text-ink-1">
              <span className="tabular min-w-4 shrink-0 text-right text-ink-3">{item.number}</span>
              <span className="min-w-0 [overflow-wrap:anywhere]">{item.title}</span>
            </span>
            <span className="tabular shrink-0 text-[12px] text-ink-3 max-md:pl-6">{right}</span>
          </span>
        );
        if (!said) {
          return (
            <li key={item.start} className="flex min-w-0 px-3.5 py-2.5 md:px-4 md:pr-10" data-gate-item={item.number}>
              {head(<>没有点名任务，见<Link to={lines} className={`${link} max-md:inline-block max-md:py-2`}>计划原文</Link></>)}
            </li>
          );
        }
        return (
          <li key={item.start} data-gate-item={item.number}>
            <details className="group min-w-0">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3.5 py-2 hover:bg-wash md:min-h-10 md:px-4 [&::-webkit-details-marker]:hidden">
                {head(said)}
                <ChevronRight className="size-4 shrink-0 text-ink-3 transition-transform group-open:rotate-90" aria-hidden />
              </summary>
              <ul className="flex min-w-0 flex-col px-3.5 pb-2 pt-1 md:px-4 md:pl-10">
                {item.tasks.map(id => {
                  const dot = dots.get(id);
                  const record = by(closingRecord(atlas, id), asOf);
                  return (
                    <Named key={id} id={id} mark={dot && <TaskMark state={dot.state} fill={dot.fill} />} state={dot?.text ?? (cancelled.includes(id) ? '已取消' : '')}>
                      {dot?.state === 'done' && record && <Link to={entityHref(record.id)} className={`${link} relative z-10 shrink-0 max-md:py-3`}>关闭记录</Link>}
                    </Named>
                  );
                })}
                {item.milestones.map(id => {
                  const counts = milestones.get(id)?.counts;
                  return <Named key={id} id={id} state={counts ? `里程碑，${counts.total} 个任务，已完成 ${counts.complete} 个` : '里程碑'} />;
                })}
                <li className="pt-1 text-[12px]"><Link to={lines} className={`${link} max-md:inline-block max-md:py-3`}>计划原文</Link></li>
              </ul>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

/** A task or milestone an item names: its mark, its name, its number small, its state in words. */
function Named({ id, mark, state, children }: { id: string; mark?: ReactNode; state: string; children?: ReactNode }) {
  const known = useAtlas().get(id);
  return (
    <li className="relative flex min-w-0 items-center gap-2 text-[12px] text-ink-3 max-md:min-h-11 md:py-1" data-named={id}>
      <span className="flex size-3.5 shrink-0">{mark}</span>
      <span className="flex min-w-0 flex-1 flex-col md:flex-row md:items-baseline md:gap-2">
        {known && <EntityLink id={id} preview={false} className="truncate text-[13px] no-underline after:absolute after:inset-0 hover:underline" />}
        <span className="shrink-0"><span className="font-mono text-[11px]">{id}</span>{state && ` · ${state}`}</span>
      </span>
      {children}
    </li>
  );
}
