// In the header of a task's page (koine/0.4/A01/T03 D5): which session works on it, and its whole road from the start over
// its batches to its close, with where it is (src/board/route.ts). Both follow the ledger by themselves, so that an event
// draws them again and not the page. The road is there on a past day too, as it was then; who worked on it nobody knows.

import { Check, Circle, CircleDashed, CircleDot, CircleHelp, OctagonPause, type LucideIcon } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { Link } from 'react-router';
import type { Task } from '@shared/model';
import { inAppOf, launcherOf } from '@/board/launcher';
import { routeOf, type Stop, type StopState } from '@/board/route';
import { sessionOn, sessionsOf } from '@/board/sessions';
import { SessionNote } from '@/components/TaskLine';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, useAsOf, useAtlas, useLive } from '@/data';
import { cn } from '@/lib/cn';
import { useAtlasAt } from '@/views/atlasAt';
import { useNow } from '@/views/overview/states';
import { HIT } from './ui';

/** In the words of the progress board. Of one that has not begun it is no news that nobody works on it, and of one that is over there is nothing to say. */
export function TaskSession({ task }: { task: Task }) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow(), past = useAsOf().active;
  if (past || live.phase === 'connecting' || task.work === 'COMPLETE' || task.work === 'CANCELLED') return null;
  const line = sessionOn(sessionsOf(atlas, live), task.id, now);
  const launcher = launcherOf(live);
  // One that the launcher has stopped is not in the Mac's report, nor one in the App while that cannot be read, and is there all the same: 下一步 says how it stands.
  if (line.kind !== 'own' && ((launcher.is === 'on' && launcher.sessions.some(s => s.task === task.id && !s.archived)) || inAppOf(launcher, task.id))) return null;
  const begun = task.work === 'IN PROGRESS' || (task.work === 'BLOCKED' && !!task.started) || task.ledger?.start === 'pending';
  return line.kind === 'own' || begun ? <SessionNote line={line} className="text-[13px] leading-relaxed text-ink-3" /> : null;
}

const LOOK: Record<StopState, { icon: LucideIcon; bar: string; look: string; word: string }> = {
  done: { icon: Check, bar: 'bg-good', look: 'text-ink-1', word: '做过了' },
  now: { icon: CircleDot, bar: 'bg-active', look: 'font-semibold text-ink-1', word: '现在在这里' },
  held: { icon: OctagonPause, bar: 'bg-critical', look: 'font-semibold text-ink-1', word: '停在这里' },
  ahead: { icon: Circle, bar: 'bg-track', look: 'text-ink-3', word: '还没到' },
  unread: { icon: CircleHelp, bar: 'bg-line-strong', look: 'text-ink-3', word: '没有读到' },
  none: { icon: CircleDashed, bar: 'bg-line-strong', look: 'text-ink-3', word: '没有这一批的记录' },
};

export function TaskRoute({ task }: { task: Task }) {
  const atlas = useAtlas(), at = useAtlasAt();
  const live = useDeferredValue(useLive());
  const past = useAsOf().active, reading = !past && live.phase === 'connecting';
  const route = useMemo(() => routeOf(past ? at : atlas, past ? null : live, task.id), [atlas, at, live, past, task.id]);
  if (!route) return null;
  if (reading) return <Skeleton className="h-16 rounded-xl" aria-busy="true" />;
  return (
    <section aria-label="从开工到关闭" data-testid="task-route" className="min-w-0">
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-x-1.5 gap-y-3">{route.stops.map(s => <Item key={s.key} stop={s} />)}</ol>
      {route.note && <p className="mt-2 text-[12px] text-ink-3" data-cell="route-note">{route.note}</p>}
    </section>
  );
}

function Item({ stop: s }: { stop: Stop }) {
  const { icon: Icon, bar, look, word } = LOOK[s.state];
  const here = s.state === 'now' || s.state === 'held';
  return (
    <li data-stop={s.key} data-state={s.state} aria-current={here ? 'step' : undefined} className={cn('flex min-w-0 flex-col gap-1 text-[12px] leading-tight', look)}>
      <span aria-hidden className={cn('h-1 rounded-full', bar)} />
      <span className="flex min-w-0 items-center gap-1">
        <Icon aria-hidden className="size-3 shrink-0" strokeWidth={2.5} />
        {s.record ? <Link to={entityHref(s.record)} className={cn(HIT, 'whitespace-nowrap text-inherit underline decoration-line-strong underline-offset-2')}>{s.name}</Link> : <span className="whitespace-nowrap">{s.name}</span>}
      </span>
      <span className="text-[11px] font-normal text-ink-3 [overflow-wrap:anywhere]">
        {s.day ? <><span className="sr-only">{word}，</span><span className="tabular">{s.day.slice(5)}</span>{s.note && ` · ${s.note}`}</> : <>{here && s.note && <span className="sr-only">{word}，</span>}{s.note ?? word}</>}
      </span>
    </li>
  );
}
