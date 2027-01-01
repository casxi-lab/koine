// /sessions (会话与用量, koine/0.4/A03/T00, as koine/0.4/A01/T03 has it): what the owner is asked in the app, how far the weekly
// quotas last (./Quota.tsx), the sessions that the launcher opened (./Controlled.tsx), all of them (./SessionTable.tsx) and the slots of the heavy jobs (./Slots.tsx). All of it is of
// now and comes with the live channel (src/board/sessions.ts); a source that was not read says 没有读数.

import { ArrowUpRight, Inbox, MonitorOff, TriangleAlert } from 'lucide-react';
import { useDeferredValue, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { withoutOwn } from '@/board/acts';
import { rowSaid } from '@/board/handoff';
import { launcherOf } from '@/board/launcher';
import { notesOf, sessionsOf, timesOf, waitedText, type SessionRow, type SessionsView as View, type Times } from '@/board/sessions';
import { NEED, todoHref, todosOf, type Todo } from '@/board/todo';
import { usageOf } from '@/board/usage';
import { PageHeader, Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { ProjectStripe, projectLabel } from '@/components/ProjectBadge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useAtlas, useLive } from '@/data';
import type { LiveState } from '@/data/live';
import { useKept } from '@/lib/kept';
import { AsOfNote } from '@/views/asof-ui';
import { useHashScroll } from '@/views/entity/nav';
import { useNow } from '@/views/overview/states';
import { Controlled } from './Controlled';
import { Quota, type Opened } from './Quota';
import { SessionTable } from './SessionTable';
import { Slots } from './Slots';

export default function SessionsView() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
  useEffect(() => {
    const prev = document.title;
    document.title = '会话与用量 · atlas';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="min-w-0">
      <PageHeader title="会话与用量" description={`各账号还剩多少、什么时候重置；哪些会话在等你；重任务槽有没有空。${launcherOf(live).is === 'on' ? '调度程序开的，在这里停止与重启；其余的只能看' : '只能看'}，点一下到 App 里的那个会话，Antigravity 的只到它的首页。`}>
        <AsOfNote>这一页只有现在的情况，不随所选的日子变。</AsOfNote>
      </PageHeader>
      {live.phase === 'connecting' ? <Loading /> : <Body view={sessionsOf(atlas, live)} todos={todosOf(atlas, live).mine} live={live} clock={now} />}
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy="true" className="grid gap-3">
      {[0, 1, 2].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
    </div>
  );
}

const NONE: ReadonlySet<string> = new Set();

/** The place on the page that the address names, for one who comes by a link; who comes back to the page finds it as he left it. */
function useSought(): string | undefined {
  const { key, hash } = useLocation(), [been, setBeen] = useKept(false, 'sought'), [back] = useState(been ? key : undefined);
  useEffect(() => setBeen(true), [setBeen]);
  return hash && back !== key ? hash.slice(1) : undefined;
}

function Body({ view, todos, live, clock }: { view: View; todos: Todo[]; live: LiveState; clock: number }) {
  const [open, setOpen] = useKept(NONE);
  const opened: Opened = { has: name => open.has(name), toggle: name => setOpen(new Set(open.has(name) ? [...open].filter(x => x !== name) : [...open, name])) };
  const sought = useSought();
  useHashScroll(true, sought === undefined);
  // What is said of a session's quota and the quota itself are one working out.
  const launcher = launcherOf(live), groups = usageOf(view, clock);
  const controlled = <Controlled launcher={launcher} view={view} groups={groups} now={clock} />;
  if (view.missing) return <div className="grid min-w-0 gap-6">{controlled}<EmptyState icon={MonitorOff} title="没有读数">{view.missing}</EmptyState></div>;
  // What is no longer followed is shown as of its last reading, its durations too; the quotas have the time of their own readings.
  const times = timesOf(view, clock);
  const notes = notesOf(view);
  // Of the accounts that were read, nothing is known of the others.
  const others = withoutOwn(launcher, view.others), count = view.yours.length + others.length, above = others.length < view.others.length;
  const blind = view.unread.length > 0 || view.apart !== undefined, blank = view.unread.length === view.accounts.length && count === 0 && !above;
  return (
    <div className="grid min-w-0 gap-6">
      {(notes.length > 0 || todos.some(t => t.sessions.length > 0)) && (
        <div className="grid gap-3">
          {notes.length > 0 && <div className="grid gap-1.5" data-testid="sessions-notes">{notes.map(n => <Warning key={n}><Names text={n} /></Warning>)}</div>}
          <Waiting todos={todos} times={times} part={blind} />
        </div>
      )}
      <Quota view={view} groups={groups} now={clock} opened={opened} />
      {controlled}
      <Section title="会话" id="sessions" count={blank || (blind && count === 0) ? undefined : count} description={above ? '调度程序开的列在上面，其中在等你的这里也有。' : undefined}>
        {count > 0 ? <SessionTable yours={view.yours} others={others} live={live} now={times.mac} opened={opened} said={r => rowSaid(r, launcher, groups, clock)} sought={sought} />
          : <p className="text-[13px] text-ink-2">{blank ? '没有读数' : blind ? '读到的账号里没有会话。' : above ? '没有别的会话。' : '现在没有会话。'}</p>}
      </Section>
      <Slots heavy={view.heavy} now={times.mac} />
    </div>
  );
}

/**
 * What the sessions ask of the owner in the app: the things of 待你决定 that have a session, in its order, for each session a way to its
 * place there. Nothing when there is none. `part`: not all sessions were read.
 */
function Waiting({ todos, times, part }: { todos: Todo[]; times: Times; part: boolean }) {
  const asking = todos.filter(t => t.sessions.length > 0);
  if (asking.length === 0) return null;
  const sessions = new Set(asking.flatMap(t => t.sessions.map(s => s.key))).size;
  // The longest is the first; of one that does not say since when, nobody knows which that is.
  const longest = asking.every(t => t.since) ? waitedText(asking[0].since!, times) : undefined;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[color-mix(in_oklab,var(--st-warning)_60%,transparent)] bg-[color-mix(in_oklab,var(--st-warning)_9%,var(--surface))] px-3.5 py-2.5 text-[13px] pointer-coarse:gap-y-3" data-testid="sessions-waiting">
      <p className="flex items-center gap-2 font-semibold text-ink-1 max-md:basis-full"><Inbox aria-hidden className="size-4 shrink-0 text-warning" />
        <span>{part && '读到的账号里，'}{sessions} 个会话在 App 里等你{longest && `，最久的${longest === '刚刚' ? '刚开始等' : longest}`}</span></p>
      {asking.flatMap(t => t.sessions.map(s => (
        <Link
          key={`${t.key} ${s.key}`} to={todoHref(t.ref)} title={t.why} data-todo={t.ref}
          className="relative inline-flex h-7 min-w-0 max-w-full items-center gap-1.5 rounded-md border border-line bg-surface pl-1.5 pr-2 text-[12px] text-ink-1 no-underline hover:border-line-strong pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-[9px] pointer-coarse:after:content-['']"
        >
          <ProjectStripe project={t.project} className="h-3.5 self-center" /><span className="min-w-0 truncate">{t.project ? projectLabel(t.project) : t.title} · {askedText(t, s)}</span><ArrowUpRight aria-hidden className="size-3 shrink-0 text-ink-3" />
        </Link>
      )))}
    </div>
  );
}
/** 问 2 题, or what else he has to do there; and the product, where it is not Claude Code. */
const askedText = (t: Todo, s: SessionRow): string => `${s.asks?.length ? `问 ${s.asks.length} 题` : NEED[s.need ?? t.need]}${s.app ? ` · ${s.app}` : ''}`;

function Warning({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-w-0 items-start gap-2 text-[13px] text-ink-1">
      <TriangleAlert aria-hidden className="mt-[3px] size-3.5 shrink-0" style={{ color: 'var(--st-warning)' }} />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
