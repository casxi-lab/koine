// /decisions (待你决定): everything that waits for the owner to act, the longest first (src/board/todo.ts), one thing open at a
// time and the first to begin with. A link to one is `/decisions#<number of the task or the decision>` (todoHref of
// views/overview/Todos.tsx): the page opens it and goes to it. Below them, each a line until it is opened, what the
// project's sessions do without him, with the full text for the session, and the questions that can wait; then the way to
// 决定清单 (./DecisionsView.tsx, /decisions/list), whose filters were in this page's address before: an address that has
// them goes there. The page is of now: on a past day it says so and leads to the list as it was that day.

import { ChevronDown, ChevronRight, ChevronUp, Copy, ListOrdered, Play } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { noteOf } from '@/board/alerts';
import type { Ask } from '@/board/board';
import { launcherOf } from '@/board/launcher';
import { sessionsOf, timesOf } from '@/board/sessions';
import { takesCommands } from '@/board/steps';
import { taskBoard } from '@/board/task';
import { leadText, NEED, NEEDS, noneText, owing, partOf, todosOf, type Todos } from '@/board/todo';
import { EntityLink } from '@/components/EntityLink';
import { PageHeader, Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { SourceMark } from '@/components/SourceMark';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, useAtlas, useLive, WithoutPart } from '@/data';
import { useAsOf } from '@/data/asof';
import type { LiveState } from '@/data/live';
import { cn } from '@/lib/cn';
import { useKept } from '@/lib/kept';
import { Sign } from '@/views/commands/Sign';
import { relativeTime } from '@/views/overview/model';
import { useNow } from '@/views/overview/states';
import { ICON, TodoList, usePart } from '@/views/overview/Todos';
import { HIT } from '@/views/task/ui';

/** Of the questions that can wait, of which there is no bound, so many are drawn until the reader asks for the rest. */
const LATER = 20;
/** The parameters of the list (./DecisionsView.tsx), which had this address until koine/0.4/A01/T03. */
const LIST_PARAMS = ['q', 'st', 'p', 'by', 'group'];

export default function TodoView() {
  const { search, hash } = useLocation();
  const { asOf } = useAsOf();
  const params = new URLSearchParams(search);
  if (LIST_PARAMS.some(k => params.has(k))) return <Navigate to={`/decisions/list${search}${hash}`} replace />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="待你决定" className="pb-1"
        description={asOf ? undefined : <>要你批准、处置或回答的都在这里，等得最久的在前。<WithoutPart value={false}><Where /></WithoutPart></>}
      />
      {/* The little that the overview has of the ledger is enough: the same as the number in the bottom bar. */}
      {asOf ? <p className="text-[13px] text-ink-2" data-testid="todo-past">这里只有现在的情况，看不到 {asOf} 那天在等你的。那天的决定在决定清单里。</p> : <WithoutPart value={false}><Now /></WithoutPart>}
      <ToList search={search} asOf={asOf} />
    </div>
  );
}

/** Where he answers: on the page 命令 the questions it has, where the site takes commands, and all else in the app. */
function Where() {
  const live = useDeferredValue(useLive());
  if (live.phase === 'connecting') return null;
  if (!takesCommands(live)) return '现在到 App 里答。';
  if (launcherOf(live).is === 'on') return '能在网站上签的题与开工，这里就能签；其余的现在到 App 里答。';
  return <>能在网站上签的题在<Link to="/commands" className={cn(HIT, 'text-ink-1 underline decoration-line-strong underline-offset-2')}>“命令”页</Link>，其余的现在到 App 里答。</>;
}

const Loading = () => <div aria-busy="true" className="grid gap-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>;

/** The hash of the address as it was meant; one that is not well formed as it stands. */
function named(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}

function Now() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
  const target = named(useLocation().hash);
  /** The address the page has gone to, and what the reader opened or shut under it: a link to another thing opens that one. */
  const [choice, setChoice] = useKept<{ target: string; key?: string | null } | undefined>(undefined);
  const connecting = live.phase === 'connecting';
  const { mine, lead, starts, later }: Todos = connecting ? { mine: [], lead: [], starts: [], later: [] } : todosOf(atlas, live);
  const there = mine.some(t => t.ref === target);
  // Once: who comes back to the page finds it where he left it, and one that ends and begins again does not move it.
  const gone = choice?.target === target;
  useEffect(() => {
    if (!there || gone) return;
    document.getElementById(target)?.scrollIntoView({ block: 'start' });
    setChoice({ target });
  }, [target, there, gone, setChoice]);
  if (connecting) return <div data-testid="asks"><Section title="现在等你的"><Loading /></Section></div>;

  const chosen = gone && (choice.key === null || mine.some(t => t.key === choice.key)) ? choice.key : undefined;
  const open = chosen === undefined ? (mine.find(t => t.ref === target) ?? mine[0])?.key : chosen ?? undefined;
  const view = sessionsOf(atlas, live);
  const unread = partOf(view);
  const counts = NEEDS.map(n => [n, mine.filter(t => t.need === n).length] as const);
  return (
    <>
      <div data-testid="asks">
        <Section title="现在等你的" count={owing(atlas, live)} description={noteOf(live, now)}>
          <p className="mb-3 flex flex-wrap gap-1.5 text-[12px] text-ink-2" data-testid="needs">
            {/* Without the ledger, that there is none of a kind is not known. */}
            {counts.filter(([, count]) => live.projection || count > 0).map(([n, count]) => {
              const Icon = ICON[n];
              return <span key={n} data-need-count={n} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5"><Icon aria-hidden className="size-3.5" />{NEED[n]} <b className="tabular font-semibold text-ink-1">{count}</b></span>;
            })}
            {lead.length > 0 && <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-line-strong px-2 py-0.5"><Play aria-hidden className="size-3.5" />{leadText(lead)} · 由项目会话做</span>}
          </p>
          {target && !there && <p className="mb-3 text-[13px] text-ink-2" data-cell="gone">链接里的 {atlas.get(target) ? <EntityLink id={target}>{target}</EntityLink> : target} 现在没有在等你。</p>}
          {mine.length > 0 ? (
            <TodoList todos={mine} live={live} times={timesOf(view, now)} open={open} onOpen={key => setChoice({ target, key })} />
          ) : <p className="text-[13px] text-ink-2" data-cell="none">{live.projection ? noneText(view) : '数据包里没有挡着在做的任务的决定。'}</p>}
          {unread && <p className="mt-2 text-[12px] text-ink-3" data-cell="unread"><Names text={unread} /></p>}
        </Section>
      </div>
      {starts.length > 0 && (
        <Section title="可以开工" count={starts.length} description="没有人停下来等，所以不算进上面与侧栏的数。">
          <Card data-fold="starts"><ul className="divide-y divide-line">{starts.map(a => <Line key={a.id} ask={a} foot={<Sign what={{ step: a.id }} size="sm">开工</Sign>} />)}</ul></Card>
        </Section>
      )}
      {lead.length > 0 && (
        <Fold name="lead" title={`不用你动手的：${leadText(lead)}`} note="由项目会话做，过门要你授权时会来问你">
          <ul className="divide-y divide-line">{lead.map(a => <Lead key={`${a.kind} ${a.id}`} ask={a} live={live} />)}</ul>
        </Fold>
      )}
      {later.length > 0 && <Fold name="later" title={`不急的题 ${later.length}`} note="没有在做的任务在等它们"><Later asks={later} now={now} /></Fold>}
    </>
  );
}

/** One line that opens. */
function Fold({ name, title, note, children }: { name: string; title: string; note: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Card data-fold={name}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex min-h-12 w-full min-w-0 items-center gap-3 px-4 py-2 text-left">
        <span className="min-w-0 flex-1"><span className="text-[13px] font-medium text-ink-1">{title}</span> <span className="text-[12px] text-ink-3">{note}</span></span>
        <Chevron aria-hidden className="size-4 shrink-0 text-ink-3" />
      </button>
      {open && <div className="border-t border-line">{children}</div>}
    </Card>
  );
}

function Line({ ask: a, foot, children }: { ask: Ask; foot?: ReactNode; children?: ReactNode }) {
  return (
    <li data-line={a.id} className="min-w-0 px-4 py-2.5 text-[13px] leading-snug">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
        <ProjectBadge project={a.project} size="sm" />
        <span className="min-w-0 truncate font-mono">{a.id}</span>
        {children}
        <SourceMark entity={a.source} className={cn(HIT, 'ml-auto border-0 px-0 py-0 text-ink-3')} />
      </div>
      <p className="mt-1 [overflow-wrap:anywhere]"><EntityLink id={a.id} className={cn(HIT, 'no-underline hover:underline')}><RichTitle text={a.title} /></EntityLink></p>
      {foot && <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">{foot}</div>}
    </li>
  );
}

/** What the session that leads the project can do, and the text it works by, made when the reader asks for it. */
function Lead({ ask: a, live }: { ask: Ask; live: LiveState }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Line ask={a}>
        <span className="text-ink-2">{a.word}</span>
        {a.kind !== 'gate' && <Button size="sm" variant="ghost" className="h-6 px-1.5 text-[12px]" aria-expanded={open} onClick={() => setOpen(v => !v)}>给会话的说明{open ? <ChevronUp /> : <ChevronDown />}</Button>}
      </Line>
      {open && <li className="px-4 py-3" data-brief={a.id}><Brief id={a.id} live={live} /></li>}
    </>
  );
}

function Brief({ id, live }: { id: string; live: LiveState }) {
  const atlas = useAtlas();
  const part = usePart(live);
  const [said, setSaid] = useState('');
  const text = useMemo(() => (part ? undefined : taskBoard(atlas, live, id)?.next.brief), [part, atlas, live, id]);
  const page = <Link to={entityHref(id)} className={cn(HIT, 'text-ink-1 underline decoration-line-strong underline-offset-2')}>任务页</Link>;
  if (!text) return <p className="text-[13px] text-ink-2">{part ? <>这里只载了一部分数据，全文在{page}上</> : <>现在没有全文，为什么看{page}</>}</p>;
  const copy = () => navigator.clipboard.writeText(text).then(() => setSaid('已复制'), () => setSaid('没能复制，请选中全文自己复制'));
  return (
    <>
      <div className="mb-2 flex items-center gap-3 text-[12px] text-ink-2"><Button size="sm" onClick={copy}><Copy aria-hidden />复制全文</Button><span role="status">{said}</span></div>
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-wash px-3 py-2 font-sans text-[12px] leading-relaxed text-ink-1 [overflow-wrap:anywhere]">{text}</pre>
    </>
  );
}

function Later({ asks, now }: { asks: Ask[]; now: number }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="divide-y divide-line">{(all ? asks : asks.slice(0, LATER)).map(a => <Line key={a.id} ask={a}>{a.at && <span className="tabular">{relativeTime(a.at, undefined, now)}</span>}</Line>)}</ul>
      {!all && asks.length > LATER && <Button variant="ghost" className="m-1 max-md:h-11" onClick={() => setAll(true)}>另有 {asks.length - LATER} 个</Button>}
    </>
  );
}

/** The way to the list, with how many decisions there are; on a past day the list of that day. */
function ToList({ search, asOf }: { search: string; asOf?: string }) {
  const count = useAtlas().ofKind('owner-decision').length;
  return (
    <Card interactive className="relative">
      <Link to={`/decisions/list${search}`} className="flex min-w-0 items-center gap-3 px-4 py-3 text-ink-1 no-underline after:absolute after:inset-0" data-testid="to-list">
        <ListOrdered aria-hidden className="size-5 shrink-0 text-ink-3" />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold">决定清单{asOf ? `，截至 ${asOf}` : <> <span className="tabular text-xs font-normal text-ink-3">{count}</span></>}</span>
          <span className="block text-[12px] text-ink-2">答过的与还没答的都在里面，可以搜索，按状态、项目与决定依据筛</span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-3" />
      </Link>
    </Card>
  );
}
