// "这次合并改变了什么": the change events one merge (a PR or a casxi-build commit) wrote — tasks
// added or moved, findings and owner decisions registered or removed, ADRs, records, plan changes —
// grouped by kind under a count strip that filters the list (?ev=<kind>). Rows leave out the time,
// PR and commit, which the page already names.

import { useMemo } from 'react';
import type { ChangeEvent } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { ProjectBadge } from '@/components/ProjectBadge';
import { useAtlas, useTimeline } from '@/data';
import { parseWorkResult } from '@/data/asof';
import { cn } from '@/lib/cn';
import { eventDetail, groupOf, KIND_META, KIND_ORDER, STATUS_KINDS, type FeedEvent } from '@/views/timeline/events';
import { Transition } from '@/views/timeline/Transition';
import { useParamState } from '@/views/task/url-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Muted, PageSection } from './ui';
import { VirtualRows } from './VirtualRows';

function repoOf(e: ChangeEvent): string {
  if (e.kind === 'component-pr' && e.pr) return e.pr.split('#')[0];
  if (e.kind === 'tag' && e.entity.startsWith('tag:')) return e.entity.slice(4).split('/')[0];
  return 'casxi-build';
}

export function toFeed(e: ChangeEvent): FeedEvent {
  const from = STATUS_KINDS.has(e.kind) ? parseWorkResult(e.from) : {};
  const to = STATUS_KINDS.has(e.kind) ? parseWorkResult(e.to) : {};
  return {
    ...e, ms: Date.parse(e.t), group: groupOf(e.project), hay: '', repo: repoOf(e),
    fromWork: from.work, fromResult: from.result, toWork: to.work, toResult: to.result,
  };
}

/** Events of the bundle timeline that match `pick` (memoized per predicate key). */
export function useEvents(key: string, pick: (e: ChangeEvent) => boolean): { status: 'loading' | 'ready' | 'error'; events: FeedEvent[] } {
  const timeline = useTimeline();
  const events = useMemo(
    () => timeline.value.events.filter(pick).map(toFeed),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timeline.value.events, key],
  );
  return { status: timeline.status, events };
}

type Item = { type: 'h'; kind: FeedEvent['kind']; n: number } | { type: 'e'; e: FeedEvent };

export function ChangesSection({
  id = 'events', title = '这次合并改变了什么', description, events, status, empty = '这次合并没有改变登记的状态、任务或文档。',
}: { id?: string; title?: string; description?: React.ReactNode; events: FeedEvent[]; status: 'loading' | 'ready' | 'error'; empty?: string }) {
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) m.set(e.kind, (m.get(e.kind) ?? 0) + 1);
    return KIND_ORDER.filter(k => m.has(k)).map(k => ({ k, n: m.get(k)! }));
  }, [events]);
  const projects = useMemo(() => new Set(events.map(e => e.project ?? '')).size, [events]);
  const allowed = useMemo(() => ['all', ...counts.map(c => c.k)] as const, [counts]);
  const [kind, setKind] = useParamState<string>('ev', 'all', allowed as readonly string[]);
  const items = useMemo(() => {
    const xs = kind === 'all' ? events : events.filter(e => e.kind === kind);
    // Kind order, then entity id (numeric-aware): one merge writes all of them at one time.
    const sorted = [...xs].sort(
      (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.entity.localeCompare(b.entity, 'en', { numeric: true }),
    );
    const out: Item[] = [];
    for (const e of sorted) {
      const last = out[out.length - 1];
      if (!last || (last.type === 'e' ? last.e.kind : last.kind) !== e.kind) out.push({ type: 'h', kind: e.kind, n: sorted.filter(x => x.kind === e.kind).length });
      out.push({ type: 'e', e });
    }
    return out;
  }, [events, kind]);

  return (
    <PageSection id={id} title={title} count={status === 'ready' ? events.length : undefined} description={description}>
      {status === 'loading' && <Skeleton className="h-24" />}
      {status === 'error' && <Muted>时间线数据未加载。</Muted>}
      {status === 'ready' && events.length === 0 && <Muted>{empty}</Muted>}
      {status === 'ready' && events.length > 0 && (
        <div className="flex min-w-0 flex-col gap-2.5">
          {counts.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="按变化类型筛选">
              <KindButton on={kind === 'all'} onClick={() => setKind('all')} label="全部" n={events.length} />
              {counts.map(({ k, n }) => {
                const meta = KIND_META[k];
                const Icon = meta.icon;
                return (
                  <KindButton
                    key={k}
                    on={kind === k}
                    onClick={() => setKind(kind === k ? 'all' : k)}
                    label={
                      <>
                        <Icon className="size-3.5" aria-hidden />
                        {meta.label}
                      </>
                    }
                    n={n}
                  />
                );
              })}
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <VirtualRows
              items={items}
              getKey={it => (it.type === 'h' ? `h:${it.kind}` : it.e.id)}
              estimate={44}
              threshold={60}
              maxHeight="34rem"
              label={title}
              render={it => (it.type === 'h' ? <KindHead kind={it.kind} n={it.n} /> : <ChangeRow e={it.e} showProject={projects > 1} />)}
            />
          </div>
        </div>
      )}
    </PageSection>
  );
}

function KindHead({ kind, n }: { kind: FeedEvent['kind']; n: number }) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  return (
    <div className="flex h-8 items-center gap-1.5 border-b border-line bg-wash/70 px-3.5 text-xs font-medium text-ink-2 md:px-4">
      <Icon className="size-3.5 text-ink-3" aria-hidden />
      {meta.label}
      <span className="tabular font-normal text-ink-3">{n}</span>
    </div>
  );
}

/** One change inside a merge: who (chip), what (title), from → to. Time, PR and commit are the page's. */
export function ChangeRow({ e, showProject }: { e: FeedEvent; showProject?: boolean }) {
  const atlas = useAtlas();
  const ent = atlas.get(e.entity);
  const detail = eventDetail(e, ent?.title);
  return (
    <div className="flex min-h-11 min-w-0 flex-col gap-1 border-b border-line px-3.5 py-2 last:border-b-0 md:flex-row md:items-center md:gap-3 md:px-4" data-testid="change-row" data-kind={e.kind}>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        {showProject && e.project && <ProjectBadge project={e.project} size="sm" className="shrink-0" />}
        <EntityChip id={e.entity} size="sm" showTitle={false} statusIcon className="shrink-0" />
        <span className="min-w-0 truncate text-[13px] text-ink-1" title={detail}>
          {detail}
        </span>
      </span>
      <Transition e={e} className="shrink-0 md:justify-end" />
    </div>
  );
}
function KindButton({ on, onClick, label, n }: { on: boolean; onClick: () => void; label: React.ReactNode; n: number }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors max-md:h-11',
        on ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
      )}
    >
      {label}
      <span className={cn('tabular', on ? 'text-surface/75' : 'text-ink-3')}>{n}</span>
    </button>
  );
}
