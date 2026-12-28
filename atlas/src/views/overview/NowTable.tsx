// 现在在做的 on the overview: a row for each task in hand, by project (src/board/now.ts; koine/0.4/A01/T03 D1), with the session
// that works on it, where its batch is, its pull requests, whom it waits for, what comes next, and the way to what it used. A row that waits for the
// owner is tinted and leads to its place on 待你决定. From 1200 px a table; below it a block for each task, on a phone those
// that wait for the owner first and the others behind one line. The projects with nothing in hand are one line below.

import { ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from 'react-router';
import { span } from '@/board/alerts';
import { placeText } from '@/board/board';
import type { Now, NowRow } from '@/board/now';
import { PullChecks } from '@/components/CiSquares';
import { Section } from '@/components/Layout';
import { ProjectBadge, projectLabel } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { PhaseDot, SessionNote, StepBar, TaskNumber, Waits } from '@/components/TaskLine';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, usageHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { useKept } from '@/lib/kept';
import { useIsDesktop, useMediaQuery } from '@/lib/media';
import { HIT } from '@/views/task/ui';

/** `clock`: the time the rows are of, that of the cut where the page is cut off. `note`: what there is to know before reading. */
export function NowTable({ now: { rows, idle }, clock, note, reading }: { now: Now; clock: number; note?: string; reading: boolean }) {
  const wide = useMediaQuery('(min-width: 1200px)'), phone = !useIsDesktop();
  const [all, setAll] = useKept(false, 'now');
  const yours = rows.filter(r => r.you), others = rows.filter(r => !r.you);
  // Where none waits for the owner there is nothing to put before the others.
  const folds = phone && yours.length > 0 && others.length > 0;
  const shown = !phone ? rows : folds && !all ? yours : [...yours, ...others];
  return (
    <div data-testid="now">
      <Section title="现在在做的" count={reading ? undefined : rows.length} description={note}>
        {reading ? <div aria-busy="true" className="flex flex-col gap-2">{[0, 1, 2].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div> : (
          <>
            {rows.length > 0 && (wide ? <Table rows={rows} clock={clock} /> : (
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">{shown.map(r => <Block key={r.card.task} row={r} clock={clock} />)}</ul>
            ))}
            {folds && (
              <Button variant="ghost" className="-ml-3 mt-1 max-md:h-11" aria-expanded={all} onClick={() => setAll(!all)} data-cell="others">
                {all ? '收起不用你动手的' : `另有 ${others.length} 个`}{all ? <ChevronUp /> : <ChevronDown />}
              </Button>
            )}
            {idle.length > 0 && (
              <p className="mt-2 text-[13px] text-ink-2" data-cell="idle">
                没有在做的：{idle.map(({ project, start }) => `${projectLabel(project)}${start === undefined ? '' : `（可开工 ${start}）`}`).join('、')}
              </p>
            )}
            {rows.some(r => r.card.budget || r.since) && (
              <p className="mt-1 text-[12px] text-ink-3 max-md:hidden" data-cell="how">
                PR 用了几个取自计划与最近一份合并的记录，在途的一批不算；在这一步多久从最近 500 条事件算，更早开始的不写。
              </p>
            )}
          </>
        )}
      </Section>
    </div>
  );
}

function Title({ row: { card: c } }: { row: NowRow }) {
  const atlas = useAtlas(), title = <RichTitle text={c.title} />;
  // A task newer than the bundle has no page yet.
  return <span className="text-[13px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere] max-md:text-[14px]" data-cell="title">{atlas.get(c.task) ? <Link to={entityHref(c.task)} className={cn(HIT, 'inline-block text-inherit no-underline hover:underline')}>{title}</Link> : title}</span>;
}

const Numbered = ({ row: { card: c, queue } }: { row: NowRow }) => (
  <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[11px] text-ink-3">
    <TaskNumber>{c.number}</TaskNumber>
    {queue !== undefined && <span className="tabular" data-cell="queue">队列第 {queue}</span>}
  </span>
);

/** Where its batch is: the phase, the eight steps, for how long, and what of the budget is used. */
function Place({ row: { card: c, you, step, since }, clock }: { row: NowRow; clock: number }) {
  const at = placeText(c);
  return (
    <div className="flex min-w-0 flex-col gap-1 text-[12px] leading-snug text-ink-2">
      <span className="flex min-w-0 items-baseline gap-1.5">{at ? <><PhaseDot card={c} column={you ? 'yours' : 'active'} /><span className="min-w-0" data-cell="phase">{at}</span></> : <span className="text-ink-3" data-cell="phase">看不到阶段</span>}</span>
      {(step !== undefined || since || c.budget) && (
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          {step !== undefined && <StepBar step={step} you={you} />}
          {since && <span className="tabular" data-cell="since">{step === undefined ? '已' : '这一步'} {span(clock, since)}</span>}
          {c.budget && <span className="tabular text-ink-3" data-cell="budget">{c.budget}</span>}
        </span>
      )}
    </div>
  );
}

const Pulls = ({ row: { card: c } }: { row: NowRow }) => (c.pulls && c.pulls.length > 0
  ? <div className="flex min-w-0 flex-col gap-0.5 text-[12px] text-ink-3 pointer-coarse:gap-3.5" data-cell="ci">{c.pulls.map(p => <PullChecks key={p.label} pull={p} />)}</div>
  : c.unread ? <p className="text-[12px] text-ink-3" data-cell="ci">PR：没有读数</p> : null);

const Go = ({ row: { href, card } }: { row: NowRow }) => href && (
  <Link to={href} aria-label={`去看：${card.number}`} className={cn(buttonVariants({ size: 'sm' }), 'w-fit')} data-cell="go">去看</Link>
);

const Used = ({ row: { card } }: { row: NowRow }) => (
  <Link to={usageHref({ task: card.task })} aria-label={`用量：${card.number}`} className={cn(HIT, 'whitespace-nowrap text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')} data-cell="usage">用量</Link>
);

function Table({ rows, clock }: { rows: NowRow[]; clock: number }) {
  const head = 'border-b border-line bg-wash px-2.5 py-2 text-left text-[12px] font-medium text-ink-2 first:rounded-tl-xl first:pl-4 last:rounded-tr-xl';
  const cell = 'border-b border-line px-2.5 py-2.5 align-top group-last:border-0';
  return (
    <div className="rounded-xl border border-line bg-surface">
      <table className="w-full table-fixed border-separate border-spacing-0" data-testid="now-table">
        <caption className="sr-only">在做的任务，按项目</caption>
        <thead>
          <tr>
            {[['项目与会话', 'w-[19%]'], ['任务', 'w-[21%]'], ['批与阶段', 'w-[19%]'], ['PR 与 CI', 'w-[15%]'], ['在等谁', 'w-[13%]'], ['下一步', 'w-[13%]']].map(([name, width]) => <th key={name} scope="col" className={cn(head, width)}>{name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.card.task} data-row={r.card.task} data-you={r.you ? '1' : undefined} className={cn('group', r.you && 'bg-warning/10')}>
              <td className={cn(cell, 'pl-4 group-last:rounded-bl-xl')}>
                <div className="flex min-w-0 flex-col items-start gap-1.5">
                  <ProjectBadge project={r.project} size="sm" />
                  {r.card.session && <SessionNote line={r.card.session} className="text-[11px] leading-snug text-ink-3" />}
                </div>
              </td>
              <td className={cell}><div className="flex min-w-0 flex-col items-start gap-1"><Numbered row={r} /><Title row={r} /></div></td>
              <td className={cell}><Place row={r} clock={clock} /></td>
              <td className={cell}><Pulls row={r} /></td>
              <td className={cell}>
                <div className="flex min-w-0 flex-col items-start gap-1.5 text-[12px]">{r.card.waits && <Waits waits={r.card.waits} on={r.card.on} bare />}<Go row={r} /></div>
              </td>
              <td className={cn(cell, 'text-[12px] leading-snug group-last:rounded-br-xl')}>
                <div className="flex min-w-0 flex-col items-start gap-1.5"><span className="text-ink-1 [overflow-wrap:anywhere] empty:hidden" data-cell="next">{r.next}</span><Used row={r} /></div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Block({ row: r, clock }: { row: NowRow; clock: number }) {
  return (
    <li data-row={r.card.task} data-you={r.you ? '1' : undefined} className={cn('flex min-w-0 flex-col gap-1.5 px-4 py-3', r.you && 'bg-warning/10')}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"><ProjectBadge project={r.project} size="sm" /><Numbered row={r} /></div>
      <Title row={r} />
      <Place row={r} clock={clock} />
      <Pulls row={r} />
      {(r.card.waits || r.href) && <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px]">{r.card.waits && <Waits waits={r.card.waits} on={r.card.on} />}<Go row={r} /></div>}
      <div className="flex min-w-0 items-baseline justify-between gap-3 text-[12px] text-ink-2">
        <span className="min-w-0 [overflow-wrap:anywhere]">{r.next && <>下一步：<span className="text-ink-1" data-cell="next">{r.next}</span></>}</span><Used row={r} />
      </div>
      {r.card.session && <SessionNote line={r.card.session} phone className="text-[12px] text-ink-3" />}
    </li>
  );
}
