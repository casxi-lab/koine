// /usage (用量统计, koine/0.4/A03/T03): how much the session of each task and of each project used, from the report of the Mac's
// tally (src/data/usage.ts), which is asked for only here. The figures are shared/usage/tally.ts, of a stretch of time that is
// shared/usage/range.ts, every word and the filters in the address src/board/usage-page.ts, usage-steps.ts and usage-leads.ts, the charts
// src/board/usage-chart.ts; what a task is called and how it stands come from the bundle and the live ledger, as on the board.

import { ArrowRight, ChartColumn, ChevronDown } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { EntityId } from '@shared/model';
import { HOUR } from '@shared/usage/forecast';
import { isTask, pick, pickBefore, tallyOf, type Tally } from '@shared/usage/tally';
import { asideOf, factsOf, footOf, forView, inState, isGap, missingOf, namesOf, notesOf, readText, rowsOf, stretchOf } from '@/board/usage-page';
import { PageHeader } from '@/components/Layout';
import { Names } from '@/components/Names';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { loginHref, useAtlas, useLive } from '@/data';
import type { UsageState } from '@/data/usage';
import { cn } from '@/lib/cn';
import { AsOfNote } from '@/views/asof-ui';
import { useNow } from '@/views/overview/states';
import { Filters } from './Filters';
import { Leads } from './Leads';
import { useView } from './open';
import { Warning } from './parts';
import { readUsage, useUsage } from './store';
import { TaskPanel } from './TaskPanel';
import { Tasks } from './Tasks';
import { Totals } from './Totals';

export default function UsageView() {
  const usage = useUsage(), { report } = usage, tally = useMemo(() => (report ? tallyOf(report) : undefined), [report]);
  useEffect(() => {
    const prev = document.title;
    document.title = '用量统计 · atlas';
    return () => {
      document.title = prev;
    };
  }, []);
  return (
    <div className="min-w-0">
      <PageHeader
        title="用量统计" description={`每个任务会话用了多少，项目会话每天用了多少。${tally ? readText(tally) : ''}`}
        actions={<Link to="/sessions" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'no-underline max-md:-ml-2.5 max-md:h-11')}>还剩多少额度<ArrowRight aria-hidden /></Link>}
      >
        <AsOfNote>这一页只有现在的情况，不随所选的日子变；要看某一天用了多少，用下面的“时间”。</AsOfNote>
      </PageHeader>
      {tally ? <Body tally={tally} usage={usage} /> : <Missing usage={usage} />}
    </div>
  );
}

function Missing({ usage }: { usage: UsageState }) {
  const missing = missingOf(usage);
  if (!missing) return <div aria-busy="true" className="grid gap-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>;
  const way: ReactNode = missing.way === 'login' ? <a href={loginHref()} className={cn(buttonVariants(), 'no-underline max-md:h-11')}>重新登录</a>
    : missing.way && <Button className="max-md:h-11" onClick={() => (missing.way === 'reload' ? window.location.reload() : void readUsage())}>{missing.way === 'reload' ? '刷新' : '再试一次'}</Button>;
  return <div data-testid="usage-missing"><EmptyState icon={ChartColumn} title={missing.title} action={way || undefined}>{missing.text}</EmptyState></div>;
}

function Body({ tally: report, usage }: { tally: Tally; usage: UsageState }) {
  const atlas = useAtlas(), live = useDeferredValue(useLive()), now = useNow();
  const known = useCallback((id: EntityId) => report.sessions.some(s => s.task === id) || atlas.getAs(id, 'task') !== undefined, [report, atlas]);
  const { view, was, change, panel } = useView(report, known), { range, product, projects, accounts, source, compare, unit } = view;
  // Whose weeks are counted goes by the product and the accounts.
  const tally = useMemo(() => forView(report, { product, accounts }), [report, product, accounts.join()]);
  const nameOf = useMemo(() => namesOf(live), [live]), factOf = useMemo(() => factsOf(atlas, live, now), [atlas, live, now]);
  // A stretch is moved by the hour, not by every reading of the time.
  const hour = Math.floor(now / HOUR), stretch = useMemo(() => stretchOf(tally, range, hour * HOUR), [tally, range, hour]);
  // The lists are new ones after every step of the history, a task that is opened among them: what they have in them counts.
  const filter = useMemo(() => ({ product, projects, accounts, source, unit }), [product, projects.join(), accounts.join(), source, unit]);
  const { entries, earlier } = useMemo(() => {
    const { chosen: { before }, span } = stretch;
    return { entries: pick(tally, { ...filter, ...span }), earlier: compare && before ? pickBefore(tally, filter, before) : undefined };
  }, [tally, filter, compare, stretch]);
  const aside = useMemo(() => asideOf(tally, view, stretch.span), [tally, view, stretch]);
  const all = useMemo(() => rowsOf(tally, entries, view, factOf), [tally, entries, view, factOf]), rows = inState(all, view.state);
  const notes = notesOf(usage, tally, now), leads = new Set(entries.flatMap(e => (isTask(e) ? [] : [e.session.project]))).size;
  // Of a stretch of which there are no figures there is no count, for that would be 0.
  const countOf = (n: number) => (n === 0 && isGap(stretch.chosen) ? undefined : n);
  const jumps = [{ to: 'usage-tasks', word: '每个任务', count: countOf(all.length), note: '按批、阶段、token 看' }, { to: 'usage-leads', word: '项目会话', count: countOf(leads), note: '按小时、按天看' }];
  return (
    <div className="grid min-w-0 gap-5">
      {notes.length > 0 && <div className="grid gap-1.5" data-testid="usage-notes">{notes.map(n => <Warning key={n}><Names text={n} /></Warning>)}</div>}
      <nav aria-label="跳到" className="flex flex-wrap gap-3">
        {jumps.map(j => (
          <a
            key={j.to} href={`#${j.to}`} className="flex min-h-12 items-center gap-2.5 whitespace-nowrap rounded-xl border border-line-strong bg-surface px-4 text-[14px] font-semibold text-ink-1 no-underline hover:bg-wash max-md:min-w-fit max-md:flex-1 md:min-w-80"
            onClick={ev => { ev.preventDefault(); document.getElementById(j.to)?.scrollIntoView(); }}
          >
            {j.word}{j.count !== undefined && <span className="tabular text-lg">{j.count}</span>}<span className="text-[12px] font-normal text-ink-2 max-md:hidden">{j.note}</span><ChevronDown aria-hidden className="ml-auto size-4 shrink-0 text-ink-3" />
          </a>
        ))}
      </nav>
      <Filters tally={tally} view={view} stretch={stretch} was={was} nameOf={nameOf} now={now} change={change} panel={panel} />
      <Totals tally={tally} entries={entries} earlier={earlier} aside={aside} view={view} stretch={stretch} factOf={factOf} nameOf={nameOf} now={now} change={change} />
      <Tasks tally={tally} all={all} rows={rows} aside={aside} view={view} factOf={factOf} nameOf={nameOf} now={now} change={change} />
      <Leads tally={tally} entries={entries} earlier={earlier} view={view} stretch={stretch} nameOf={nameOf} now={now} change={change} />
      <Card className="p-4" data-testid="usage-foot">
        <h2 className="text-sm font-semibold text-ink-1">这些数怎么来的</h2>
        <p className="mt-0.5 text-[12px] text-ink-2">说的是整份数，不随上面的筛选变。</p>
        <dl className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-ink-2">
          {footOf(tally, nameOf).map(l => <div key={l.word}><dt className="mr-2.5 inline font-semibold text-ink-1">{l.word}</dt><dd className="inline"><Names text={l.text} /></dd></div>)}
        </dl>
      </Card>
      <TaskPanel tally={tally} view={view} rows={rows} factOf={factOf} nameOf={nameOf} />
    </div>
  );
}
