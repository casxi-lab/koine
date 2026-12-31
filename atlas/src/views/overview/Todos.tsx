// What waits for the owner (src/board/todo.ts), a row for each thing: its kind, what it is and why it waits, and since when.
// One at a time opens in its place, with the choices, the pull requests, what it rests on and what has to hold
// (src/board/todo-detail.ts). The overview has the first three, side by side on a wide screen, and the page 待你决定 all of
// them. A question that the site has is signed from its row where there is a launcher, and else on the page 命令, where the site takes
// commands; all else is answered in the app, and its button is shut.

import { ArrowUpRight, Check, ChevronDown, ChevronUp, KeyRound, MessageCircleQuestionMark, OctagonPause, ShieldCheck, X, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { numberOf } from '@/board/board';
import { linesText } from '@/board/github';
import { launcherOf } from '@/board/launcher';
import type { Need } from '@/board/prompts';
import { waitedText, type Times } from '@/board/sessions';
import type { ConditionLine } from '@/board/task';
import { NEED, onCommands, todoHref, type Todo } from '@/board/todo';
import { detailOf, type Basis, type TodoPull } from '@/board/todo-detail';
import { PullChecks } from '@/components/CiSquares';
import { EntityLink } from '@/components/EntityLink';
import { Names } from '@/components/Names';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { SourceMark } from '@/components/SourceMark';
import { Button, buttonVariants } from '@/components/ui/button';
import { entityHref, useAtlas, useWhole } from '@/data';
import type { LiveState } from '@/data/live';
import { cn } from '@/lib/cn';
import { Sign } from '@/views/commands/Sign';
import { Questions } from '@/views/sessions/Questions';
import { HIT } from '@/views/task/ui';

export const ICON: Record<Need, LucideIcon> = { approve: ShieldCheck, settle: OctagonPause, answer: MessageCircleQuestionMark };
/** Before the title of the task. */
const TITLE: Partial<Record<Need, string>> = { approve: '批准合并：', settle: '处置：' };
/** What will be signed on the site: of a thing that a session alone asks, in the app, nothing will. */
const SIGN: Record<Need, string> = { approve: '批准合并', settle: '签名处置', answer: '签名作答' };

/** Of what the page 命令 does not have, and on a site that takes no commands of everything. */
const IN_APP = '这一项现在到 App 里答';

/** On a touch screen the number's area grows upwards: the title under it is a link too. */
const NUMBER = 'pointer-coarse:after:-top-[18px] pointer-coarse:after:-bottom-1.5';

/** Whether the page holds only the little a phone began with, of the bundle or of the ledger. */
export function usePart(live: LiveState): boolean {
  return useWhole().status !== 'ready' || !!live.part;
}

export function TodoList({ todos, live, times, open, onOpen, side }: {
  todos: Todo[]; live: LiveState; times: Times; open?: string; onOpen: (key: string | null) => void; /** On the overview: side by side, and a title leads to the page. */ side?: boolean;
}) {
  const across = todos.length > 2 ? 'lg:grid-cols-3' : todos.length === 2 && 'lg:grid-cols-2';
  return (
    <ul className={cn('grid min-w-0 overflow-hidden rounded-xl border border-line bg-surface', side ? cn('lg:grid-flow-dense', across) : 'divide-y divide-line')}>
      {todos.map(t => (
        <li
          key={t.key} id={side ? undefined : t.ref} data-ask={t.ask?.kind ?? 'session'} data-need={t.need} data-id={t.ref}
          className={cn('min-w-0 scroll-mt-[calc(var(--nav-h)+0.75rem)] px-4 py-3.5', side && '-ml-px -mt-px border-l border-t border-line', side && t.key === open && 'lg:col-span-full')}
        >
          <Row todo={t} live={live} times={times} open={t.key === open} onToggle={() => onOpen(t.key === open ? null : t.key)} side={side} />
        </li>
      ))}
    </ul>
  );
}

function Row({ todo: t, live, times, open, onToggle, side }: { todo: Todo; live: LiveState; times: Times; open: boolean; onToggle: () => void; side?: boolean }) {
  const atlas = useAtlas();
  const there = onCommands(live, t);
  const Icon = ICON[t.need], title = t.asked ? <>{t.asked.text}{t.asked.more > 0 && `（另有 ${t.asked.more} 题）`}</> : <>{t.ask && TITLE[t.need]}<RichTitle text={t.title} /></>;
  return (
    <article className="flex h-full min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3">
        <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-md bg-wash px-1.5 text-[11px] font-medium text-ink-1" data-cell="need"><Icon aria-hidden className="size-3" strokeWidth={2.25} />{NEED[t.need]}</span>
        {t.project && <ProjectBadge project={t.project} size="sm" />}
        {t.id && <EntityLink id={t.id} preview={false} className={cn(HIT, NUMBER, 'inline-block min-w-0 rounded-md border border-line bg-wash px-1.5 font-mono text-[11px] leading-[18px] text-ink-1 no-underline hover:underline')}>{t.project ? numberOf(atlas, t.project, t.id) : t.id}</EntityLink>}
        {t.batch !== undefined && <span className="tabular" data-cell="batch">第 {t.batch} 批</span>}
        {t.since && <span className="tabular ml-auto text-ink-2" data-cell="waited">{waitedText(t.since, times)}</span>}
      </div>
      <h3 className={cn('text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]', !open && 'line-clamp-2')}>
        {side ? <Link to={todoHref(t.ref)} className="text-inherit no-underline hover:underline">{title}</Link> : title}
      </h3>
      <p className={cn('text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]', !open && 'line-clamp-2')} data-cell="why">{t.why}</p>
      {open && <Detail todo={t} live={live} />}
      <div className="mt-auto flex min-w-0 flex-wrap items-center gap-2 pt-1 pointer-coarse:gap-y-3">
        <Button size="sm" aria-expanded={open} aria-label={`${open ? '收起' : '展开'}：${t.id ?? t.title}`} onClick={onToggle}>{open ? '收起' : '展开'}{open ? <ChevronUp /> : <ChevronDown />}</Button>
        {t.app && (
          <a href={t.app.href} target="_blank" rel="noreferrer" title={`会话 ${t.app.name}`} className={buttonVariants({ size: 'sm' })} data-cell="app">去 {t.app.product ?? 'App'} 里答<ArrowUpRight /></a>
        )}
        {there && launcherOf(live).is === 'on' ? <Sign what={{ question: t.ref }} size="sm" data-cell="sign"><KeyRound aria-hidden />签名回答</Sign>
          : there ? <Link to="/commands" className={buttonVariants({ size: 'sm' })} data-cell="sign"><KeyRound aria-hidden />到“命令”页签</Link>
          : t.ask && <Button size="sm" disabled variant="subtle" title={IN_APP} className="border border-dashed border-line-strong text-ink-3 disabled:opacity-100" data-cell="sign"><KeyRound aria-hidden />{SIGN[t.need]}</Button>}
        {open && t.ask && !there && <span className="text-[12px] text-ink-3">{IN_APP}</span>}
      </div>
    </article>
  );
}

const Mark = ({ of }: { of: NonNullable<Basis['source']> }) => <SourceMark entity={of} className={cn(HIT, 'shrink-0 border-0 px-0 py-0 text-ink-3')} />;

function Part({ title, children, name }: { title: ReactNode; children: ReactNode; name: string }) {
  return (
    <section className="min-w-0" data-part={name}>
      <h4 className="mb-1 text-[12px] font-normal text-ink-3">{title}</h4>
      {children}
    </section>
  );
}

function Detail({ todo: t, live }: { todo: Todo; live: LiveState }) {
  const atlas = useAtlas();
  const part = usePart(live);
  const d = detailOf(atlas, live, t, part);
  const of = d.of && (atlas.getAs(d.of, 'task')?.title ?? d.of);
  // What the owner is asked stands on the right, as in the mock; of what asks nothing the conditions do.
  const asked = d.options !== undefined || t.sessions.length > 0;
  const conditions = d.conditions ? (
    <Part name="conditions" title={`前提：${of}的下一步`}><Conditions of={d.conditions} /></Part>
  ) : part && d.of && (
    <Part name="conditions" title={`前提：${of}的下一步`}><p className="text-ink-2">这里只载了一部分数据，<Link to={entityHref(d.of)} className={cn(HIT, 'text-ink-1 underline decoration-line-strong underline-offset-2')}>在任务页上看</Link></p></Part>
  );
  // Where there is nothing for the left what the session asks stands there: an empty half would look like something missing.
  const left = d.pulls.length > 0 || !!d.noPulls || (asked && !!conditions) || d.basis.length > 0;
  return (
    <div className="my-1 grid min-w-0 items-start gap-x-8 gap-y-4 border-y border-line py-3 text-[13px] leading-snug text-ink-1 lg:grid-cols-2" data-testid="todo-detail">
      {left && <div className="flex min-w-0 flex-col gap-4">
        {(d.pulls.length > 0 || d.noPulls) && (
          <Part name="pulls" title="PR">
            {d.pulls.length > 0 ? <ul className="grid gap-2.5">{d.pulls.map(p => <PullItem key={p.pull.href} of={p} />)}</ul> : <p className="text-ink-2">{d.noPulls}</p>}
          </Part>
        )}
        {asked && conditions}
        {d.basis.length > 0 && (
          <Part name="basis" title="依据">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5">
              {d.basis.map(b => (
                <div key={`${b.label} ${b.source?.ledger?.seq}`} className="contents">
                  <dt className="text-ink-3">{b.label}</dt>
                  <dd className="min-w-0 [overflow-wrap:anywhere]">{b.to ? <span className="flex flex-col gap-1">{b.to.map(id => <Named key={id} id={id} />)}</span> : b.text}</dd>
                  <span>{b.source && <Mark of={b.source} />}</span>
                </div>
              ))}
            </dl>
          </Part>
        )}
      </div>}
      <div className="flex min-w-0 flex-col gap-4">
        {d.options !== undefined && (
          <Part name="options" title={`可以怎样答（推荐的在前；${onCommands(live, t) && launcherOf(live).is === 'on' ? '点“签名回答”来选' : '这里只能看'}）`}>
            {d.options ? <ul className="grid gap-1">{d.options.map((o, i) => <li key={i} className="rounded-md bg-wash px-2 py-1 [overflow-wrap:anywhere]">{o}</li>)}</ul>
              : <p className="text-ink-2">选项没有读到，看{atlas.get(t.ref) ? <Link to={entityHref(t.ref)} className={cn(HIT, 'text-ink-1 underline decoration-line-strong underline-offset-2')}>决定页</Link> : '台账里的原文'}</p>}
          </Part>
        )}
        {t.sessions.map(s => (
          <Part key={s.key} name="session" title={<Names text={`会话 ${s.name ?? s.title} · ${s.account}`} whole />}>
            {s.waits !== t.why && <p>{s.waits}</p>}
            {s.asks ? <Questions asks={s.asks} /> : s.need === 'answer' && <p className="mt-1 text-ink-2">问的是什么没有读到，去 {s.app ?? 'App'} 里看</p>}
          </Part>
        ))}
        {!asked && conditions}
      </div>
    </div>
  );
}

/** Those that do not hold; those that do are a line until the reader opens it. */
function Conditions({ of }: { of: ConditionLine[] }) {
  const [all, setAll] = useState(false);
  const holding = of.filter(c => c.holds).length, shown = of.filter(c => all || !c.holds);
  return (
    <>
      {shown.length > 0 && (
        <ul className="grid gap-1.5">
          {shown.map(c => (
            <li key={c.key} data-condition={c.key} data-holds={c.holds ? '1' : '0'} className={cn('flex min-w-0 items-start gap-2', !c.holds && 'font-medium')}>
              {c.holds ? <Check role="img" aria-label="成立" className="mt-0.5 size-3.5 shrink-0 text-good" strokeWidth={3} /> : <X role="img" aria-label="不成立" className="mt-0.5 size-3.5 shrink-0 text-critical" strokeWidth={3} />}
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{c.text}</span>
              <Mark of={c.source} />
            </li>
          ))}
        </ul>
      )}
      {holding > 0 && (
        <button type="button" aria-expanded={all} onClick={() => setAll(v => !v)} data-cell="holding" className={cn(HIT, 'mt-1.5 inline-flex items-center gap-1 text-[12px] text-ink-2 first:mt-0 hover:text-ink-1')}>
          <Check aria-hidden className="size-3.5 shrink-0 text-good" strokeWidth={3} />{holding < of.length ? `另有 ${holding} 条成立` : `${holding} 条都成立`}{all ? <ChevronUp aria-hidden className="size-3.5" /> : <ChevronDown aria-hidden className="size-3.5" />}
        </button>
      )}
    </>
  );
}

/** A task by its title, a record by its file; one the bundle does not have yet by what the ledger calls it. */
function Named({ id }: { id: string }) {
  const e = useAtlas().get(id);
  return <EntityLink id={id} className={HIT}>{e?.kind === 'task' ? <RichTitle text={e.title} /> : id.slice(id.lastIndexOf('/') + 1)}</EntityLink>;
}

/** Its number, its commit, how large it is, its checks and its review; what GitHub has not said yet is said to be not read. */
function PullItem({ of: { pull: p, review } }: { of: TodoPull }) {
  return (
    <li className="flex min-w-0 flex-col gap-1" data-pull-item={p.label}>
      <PullChecks pull={p} />
      <p className="tabular text-[12px] text-ink-2">{p.head || p.lines ? <><span data-cell="head">{p.head ? <span className="font-mono">{p.head}</span> : 'head 没有读数'}</span> · <span data-cell="lines">{p.lines ? linesText(p.lines) : '改动行数没有读数'}</span></> : <span data-cell="lines">head 与改动行数没有读数</span>}</p>
      {review.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 text-[12px] text-ink-2" data-cell="review">
          {review.map(c => <span key={c.text} className="inline-flex items-center gap-1.5">{c.text}{c.from && (c.from === 'GitHub' ? <span className="font-mono text-[11px] text-ink-3">GitHub</span> : <Mark of={c.from} />)}</span>)}
        </p>
      )}
    </li>
  );
}
