// The sessions of 会话与用量 as a table, those that wait for the owner first: the project, the task, the account, the
// session, what it does and for how long, whom it waits for, how far its task is by the ledger, and the ways to the app and to what it used. Where
// the table has no room, below 1400 px, each is a block of its own. The sessions that lead a project stand below, once the reader asks for
// them, and on a phone so do those that do not wait for the owner; one that is to be handed over stands with those that do, and says so (koine/0.4/A03/T01).

import { ArrowUpRight, ChevronDown, ChevronUp, User } from 'lucide-react';
import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { numberOf } from '@/board/board';
import type { RowSaid } from '@/board/handoff';
import { ANTIGRAVITY, statusText, stepOf, type SessionRow, type Step } from '@/board/sessions';
import { PullChecks } from '@/components/CiSquares';
import { EntityLink } from '@/components/EntityLink';
import { Names } from '@/components/Names';
import { ProjectStripe, projectLabel } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usageHref, useAtlas } from '@/data';
import type { LiveState } from '@/data/live';
import { cn } from '@/lib/cn';
import { useIsDesktop, useMediaQuery } from '@/lib/media';
import { Care } from '@/views/commands/parts';
import { HIT } from '@/views/task/ui';
import type { Opened } from './Quota';

const DOT: Record<SessionRow['status'], string> = {
  忙: 'var(--st-active)', 等输入: 'var(--st-warning)', 停着: 'var(--st-warning)', 出错停下: 'var(--st-critical)', 空闲: 'var(--track)', 没有读数: 'transparent',
};
/** As in the board's 等你. */
const YOURS = 'bg-[color-mix(in_oklab,var(--st-warning)_9%,var(--surface))]';

/** `now`: when what the Mac said is of; `said`: what there is to say of how far each can go on; `sought`: where the link leads that the reader came by. */
export function SessionTable({ yours, others, live, now, opened, said, sought }: { yours: SessionRow[]; others: SessionRow[]; live: LiveState; now: number; opened: Opened; said: (r: SessionRow) => RowSaid; sought?: string }) {
  const atlas = useAtlas();
  const table = useMediaQuery('(min-width: 1400px)'), phone = !useIsDesktop();
  const ending = others.filter(r => r.leads && said(r).hint), leads = others.filter(r => r.leads && !ending.includes(r)), rest = others.filter(r => !r.leads);
  const shut = phone && yours.length > 0 && rest.length > 0 && !opened.has('rest'), led = opened.has('leads');
  const rows = [...yours, ...ending, ...(shut ? [] : rest), ...(led ? leads : [])].map(row => ({ row, step: stepOf(atlas, live, row), ...said(row) }));
  // There was something to say of it where he came from, and here there no longer is.
  const isBehind = sought !== undefined && leads.some(r => said(r).id === sought), shown = useRef<string>(undefined);
  useEffect(() => {
    if (!isBehind || shown.current === sought) return;
    shown.current = sought; // once: he can shut it again
    if (!led) opened.toggle('leads');
  });
  const counts = [...new Set(leads.map(r => r.status))].map(s => `${leads.filter(r => r.status === s).length} 个${s}`);
  return (
    <>
      {rows.length > 0 && (table ? <Table rows={rows} now={now} /> : <Card className="overflow-hidden"><ul className="divide-y divide-line">{rows.map(r => <Block key={r.row.key} {...r} now={now} />)}</ul></Card>)}
      <div className="mt-2 flex flex-wrap gap-2 pointer-coarse:gap-y-3.5">
        {phone && yours.length > 0 && rest.length > 0 && <More name="rest" open={!shut} opened={opened}>{shut ? `另有 ${rest.length} 个不在等你` : '只看等你的'}</More>}
        {leads.length > 0 && <More name="leads" open={led} opened={opened}>{led ? '收起项目会话' : `${ending.length > 0 ? '另有' : ''}项目会话 ${leads.length} 个：${counts.join('，')}`}</More>}
      </div>
    </>
  );
}

function More({ name, open, opened, children }: { name: string; open: boolean; opened: Opened; children: ReactNode }) {
  const Chevron = open ? ChevronUp : ChevronDown;
  return <Button size="sm" className="max-md:h-11" aria-expanded={open} data-more={name} onClick={() => opened.toggle(name)}>{children}<Chevron /></Button>;
}

interface Shown extends RowSaid { row: SessionRow; step?: Step; now: number }
/** Where a link to it leads, below the bar at the top. */
const PLACE = 'scroll-mt-[calc(var(--nav-h)+0.75rem)]';

function Table({ rows, now }: { rows: Omit<Shown, 'now'>[]; now: number }) {
  const head = 'border-b border-line px-2.5 py-2 text-left text-[12px] font-medium text-ink-3 first:pl-4 last:pr-4';
  return (
    <Card className="overflow-hidden">
      <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]" data-testid="sessions-table">
        <caption className="sr-only">会话，等你的在前</caption>
        {/* A project, a status, a pull request with its squares and the button to the app each fit in their column on one line, at 1400 px too. */}
        <colgroup>{['7.3%', '17.5%', '13%', '9.1%', '10.8%', '8.8%', '24.6%', '8.9%'].map((width, i) => <col key={i} style={{ width }} />)}</colgroup>
        <thead><tr>{['项目', '任务', '账号', '会话', '状态', '在等谁', '做到哪一步', '打开'].map(h => <th key={h} scope="col" className={head}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ row: r, step, id, context, hint }) => {
            const line = 'border-b border-line group-last:border-b-0', yours = r.who === 'you' && YOURS, cell = cn(!hint && line, 'px-2.5 py-2 align-top leading-snug [overflow-wrap:anywhere] first:pl-4 last:pr-4', yours);
            return (
              <Fragment key={r.key}>
              <tr id={id} data-session={r.key} data-who={r.who} className={cn('group', PLACE)}>
                <th scope="row" className={cn(cell, 'text-left font-semibold')} data-cell="project"><Project row={r} /></th>
                <td className={cell} data-cell="task"><Task row={r} /></td>
                <td className={cn(cell, 'text-[12px] text-ink-2')} data-cell="account"><Names text={r.account} /></td>
                <td className={cn(cell, 'text-[12px] text-ink-2')}><span data-cell="session">{r.name ?? r.title}</span>{r.app && <span className="mt-0.5 block w-fit rounded-md border border-line px-1.5 text-[11px] leading-[18px]" data-cell="product">{r.app}</span>}{context && <span className="mt-0.5 block text-[11px] text-ink-3" data-cell="context">{context}</span>}</td>
                <td className={cn(cell, 'text-[12px]')} data-cell="status"><Status row={r} now={now} /></td>
                <td className={cn(cell, 'text-[12px]')} data-cell="waits"><Waits row={r} /></td>
                <td className={cn(cell, 'text-[12px] text-ink-2')} data-cell="step"><Place step={step} /></td>
                <td className={cell}><div className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><span data-cell="app"><App row={r} short /></span><Used row={r} /></div></td>
              </tr>
              {hint && <tr className="group"><td colSpan={8} className={cn(line, 'px-4 pb-2.5', yours)}><Care cell="handoff">{hint}</Care></td></tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function Block({ row: r, step, now, id, context, hint }: Shown) {
  return (
    <li id={id} data-session={r.key} data-who={r.who} className={cn(PLACE, 'grid min-w-0 gap-1.5 px-4 py-3 text-[12px] leading-snug text-ink-2', r.who === 'you' && YOURS)}>
      <div className="flex min-w-0 items-center justify-between gap-2 text-[13px]"><span className="min-w-0 font-semibold text-ink-1" data-cell="project"><Project row={r} /></span><span className="shrink-0" data-cell="status"><Status row={r} now={now} /></span></div>
      <div className="min-w-0 text-[13px] text-ink-1" data-cell="task"><Task row={r} /></div>
      {r.waits && <div data-cell="waits"><Waits row={r} /></div>}
      {step && <div data-cell="step"><Place step={step} /></div>}
      {hint && <Care cell="handoff">{hint}</Care>}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pointer-coarse:gap-y-3">
        <span className="min-w-0 [overflow-wrap:anywhere]"><span data-cell="session">{r.name ?? r.title}</span> · <span data-cell="account"><Names text={r.account} whole /></span>{context && <span className="text-ink-3" data-cell="context"> · {context}</span>}</span>
        <span className="flex items-center gap-3"><Used row={r} /><span data-cell="app"><App row={r} /></span></span>
      </div>
    </li>
  );
}

const Project = ({ row: { project } }: { row: SessionRow }) => (project ? (
  <span className="inline-flex items-center gap-1.5"><ProjectStripe project={project} className="h-3.5 self-center" />{projectLabel(project)}</span>
) : <span className="font-normal text-ink-3">没有项目</span>);

/** The number and the title, which lead to the task's page; of a session of no task that it has none. */
function Task({ row: r }: { row: SessionRow }) {
  const atlas = useAtlas();
  if (!r.task) return <span className="text-ink-3">{r.leads ? '项目会话，不做任务' : '不属于任务'}</span>;
  return (
    <EntityLink id={r.task} className={cn(HIT, 'inline-block no-underline hover:underline')}>
      <span className="mr-1.5 inline-block rounded-md border border-line bg-wash px-1.5 font-mono text-[11px] leading-[18px]">{r.project ? numberOf(atlas, r.project, r.task) : r.task}</span><RichTitle text={r.title} />
    </EntityLink>
  );
}

const Status = ({ row: r, now }: { row: SessionRow; now: number }) => (
  <span className="inline-flex items-baseline gap-1.5">
    <span aria-hidden className={cn('size-2 shrink-0 rounded-full', r.status === '没有读数' && 'border border-line-strong')} style={{ background: DOT[r.status] }} /><span className="tabular whitespace-nowrap">{statusText(r, now)}</span>
  </span>
);

const Waits = ({ row: r }: { row: SessionRow }) => (r.who === 'you' ? (
  <span className="font-medium text-ink-1"><User aria-hidden className="mr-1 inline size-3 -translate-y-px text-warning" strokeWidth={2.5} />{r.waits}</span>
) : r.waits ? <span className="text-ink-2">{r.waits}</span> : <span className="text-ink-3">—</span>);

/** 第 2/3 批 · 第 1 轮审查, and under it the pull requests with their checks. */
const Place = ({ step }: { step?: Step }) => (step ? (
  <span className="grid gap-0.5 pointer-coarse:gap-3.5"><span>{step.text}</span>{step.pulls.map(p => <PullChecks key={p.label} pull={p} />)}{step.unread && <span>PR：没有读数</span>}</span>
) : <span className="text-ink-3">—</span>);

/** The way to what its task used, or its project's own sessions; none where it has neither. */
function Used({ row: r }: { row: SessionRow }) {
  const atlas = useAtlas(), to = r.task ? usageHref({ task: r.task }) : r.leads && r.project ? usageHref({ project: r.project }) : undefined;
  if (!to) return null;
  const whose = r.task ? (r.project ? `${projectLabel(r.project)} ${numberOf(atlas, r.project, r.task)}` : r.task) : `${projectLabel(r.project)} 的项目会话`;
  return <Link to={to} aria-label={`用量：${whose}`} className={cn(HIT, 'whitespace-nowrap text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')} data-cell="usage">用量</Link>;
}

/** Into the app; of a session of Antigravity to its front page, and of one without a link the word where it is. `short`: in one line of a narrow column. */
const App = ({ row: r, short }: { row: SessionRow; short?: boolean }) => (r.href ? (
  <a href={r.href} target="_blank" rel="noreferrer" aria-label={`在 App 打开：${r.name ?? r.title}`} className={cn(buttonVariants({ size: 'sm' }), 'whitespace-nowrap max-md:h-11')}>打开<ArrowUpRight aria-hidden /></a>
) : r.app ? (
  <a href={ANTIGRAVITY} target="_blank" rel="noreferrer" aria-label={`${short ? `去首页：${r.app}，` : `${r.app} 首页：`}${r.name ?? r.title}`} title={`没有到这个会话的链接，在 ${r.app} 的首页里找它`} className="whitespace-nowrap text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 max-md:inline-flex max-md:h-11 max-md:items-center">{short ? '去首页' : `${r.app} 首页`}</a>
) : <span className="text-[12px] text-ink-3" title={short ? '在 App 里找这个名字' : undefined}>没有链接{!short && '，在 App 里找这个名字'}</span>);
