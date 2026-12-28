// The open pull requests at the top of /prs, from GitHub and the ledger as they are now (src/board/pulls.ts;
// koine/0.4/A01/T01 D5, koine/0.4/A01/T03 D6): each with its checks, its review, whether it can be merged, what its merge
// makes effective and whom it waits for, under its project and the number of its task; from 1200 px a table, below it a block
// each. A row opens on its checks one by one. It subscribes to the live channel by itself, so that an event draws it again
// and not the long table below. Those that strangers opened stand apart, without a word of theirs.

import { Check, ChevronDown, CircleDashed, Clock3, Minus, X, type LucideIcon } from 'lucide-react';
import { Fragment, useDeferredValue, useId, useMemo, useState, type ReactNode } from 'react';
import { cutOff } from '@/board/alerts';
import { numberOf } from '@/board/board';
import type { Ci, RunState } from '@/board/github';
import { openPulls, type Cell, type ForkRow, type PullRow } from '@/board/pulls';
import { PullChecks } from '@/components/CiSquares';
import { EntityLink } from '@/components/EntityLink';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { SourceMark } from '@/components/SourceMark';
import { TaskNumber, Waits } from '@/components/TaskLine';
import { Button } from '@/components/ui/button';
import { useAtlas, useLive } from '@/data';
import { cn } from '@/lib/cn';
import { useMediaQuery } from '@/lib/media';
import { HIT } from '@/views/task/ui';

const ROWS = 12;

/** `repos`, `projects`: the page's filters; the others are about merged pull requests alone. */
export function OpenPulls({ repos, projects }: { repos: string[]; projects: string[] }) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const all = useMemo(() => openPulls(atlas, live), [atlas, live]);
  const [whole, setWhole] = useState(false);
  const wide = useMediaQuery('(min-width: 1200px)');
  const chosen = repos.length + projects.length > 0;
  const passes = (x: PullRow | ForkRow) => (repos.length === 0 || repos.includes(x.repo)) && (projects.length === 0 || projects.includes(x.project));
  const rows = all.rows.filter(passes), forks = all.forks.filter(passes);
  const none = live.phase === 'connecting' ? '正在读 PR 与 CI…'
    : all.missing ?? (rows.length > 0 ? undefined : all.rows.length > 0 ? '所选的仓库与项目现在没有开着的 PR' : '现在没有开着的 PR');
  const note = cutOff(live, Date.now());
  return (
    <>
      <section data-testid="open-pulls" aria-labelledby="open-pulls-title" className="min-w-0">
        <div className="mb-2 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <h2 id="open-pulls-title" className="text-[15px] font-semibold text-ink-1">开着的 PR</h2>
          {!none && <span className="tabular text-xs text-ink-3" data-cell="count">{rows.length}</span>}
          {note && <span className="text-[12px] text-ink-2" data-cell="note">{note}</span>}
          {chosen && !all.missing && <span className="text-[12px] text-ink-3">照下面所选的仓库与项目，其他筛选只管已合并的</span>}
        </div>
        {none ? <p className="text-[13px] text-ink-2" data-cell="none">{none}</p> : wide ? <Table rows={whole ? rows : rows.slice(0, ROWS)} /> : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {(whole ? rows : rows.slice(0, ROWS)).map(w => <Pull key={w.label} row={w} />)}
          </ul>
        )}
        {rows.length > ROWS && (
          <Button variant="ghost" size="sm" className="mt-1 max-md:h-11" aria-expanded={whole} onClick={() => setWhole(v => !v)}>
            {whole ? '收起' : `另有 ${rows.length - ROWS} 个`}
          </Button>
        )}
        {rows.some(w => w.budget) && <p className="mt-1.5 text-[12px] text-ink-3">PR 用了几个取自计划与最近一份合并的记录，在途的一批不算。</p>}
        {rows.length > 0 && all.unseen && <p className="mt-1.5 text-[12px] text-ink-3">{all.unseen}</p>}
      </section>
      {/* Those left out may be of any repository: the section says so whatever is chosen. */}
      {(forks.length > 0 || all.moreForks > 0) && (
        <section data-testid="fork-pulls" aria-labelledby="fork-pulls-title" className="min-w-0">
          <h3 id="fork-pulls-title" className="text-[13px] font-medium text-ink-2">外部人开的 <span className="tabular text-xs font-normal text-ink-3">{chosen ? forks.length : forks.length + all.moreForks}</span></h3>
          <p className="mt-0.5 text-[12px] text-ink-3">只列编号与检查，标题与分支名不显示。</p>
          <ul className="mt-2 flex min-w-0 flex-wrap gap-x-5 gap-y-1.5 text-[13px] pointer-coarse:gap-y-3">
            {forks.map(f => (
              <li key={f.label} data-pull={f.label} data-ci={f.ci.state} className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                <PullLink of={f} />
                {f.draft && <Draft />}
                <span className={LOOK[f.ci.state]}>{f.ci.text}</span>
                <Mark of="GitHub" />
              </li>
            ))}
            {all.moreForks > 0 && <li className="text-ink-3">另有 {all.moreForks} 个没有列出{chosen && '，不知道是哪个仓库的'}</li>}
          </ul>
        </section>
      )}
    </>
  );
}

const PullLink = ({ of }: { of: { label: string; href: string } }) => (
  <a href={of.href} target="_blank" rel="noreferrer" className={cn(HIT, 'z-10 shrink-0 font-mono text-[12px] text-ink-1 underline decoration-line-strong underline-offset-2')}>{of.label}</a>
);
const Draft = () => <span className="shrink-0 text-[12px] text-ink-3">草稿</span>;

/** Where a cell is from; nothing for one that says that it is not known. */
const Mark = ({ of }: { of: Cell['from'] }) => (of === 'GitHub' ? <span className="shrink-0 font-mono text-[11px] text-ink-3">GitHub</span>
  : of ? <SourceMark entity={of} className={cn(HIT, 'z-10 shrink-0 border-0 px-0 py-0 text-ink-3')} /> : null);

const LOOK: Record<Ci['state'], string> = { passed: 'text-ink-1', failed: 'font-medium text-critical-ink', running: 'text-ink-1', unknown: 'text-ink-2' };
const RUN: Record<RunState, { icon: LucideIcon; look: string; word: string }> = {
  failed: { icon: X, look: 'text-critical-ink', word: '没过' },
  running: { icon: Clock3, look: 'text-ink-2', word: '在跑' },
  passed: { icon: Check, look: 'text-good-ink', word: '通过' },
  cancelled: { icon: Minus, look: 'text-ink-2', word: '取消了' },
  skipped: { icon: CircleDashed, look: 'text-ink-3', word: '跳过' },
};

/** One of a block's facts: its name, then what is known of it. */
const Fact = ({ name, label, children }: { name: string; label: string; children: ReactNode }) => (
  <div className="flex min-w-0 items-baseline gap-x-2" data-cell={name}>
    <dt className="w-16 shrink-0 text-ink-3 md:w-auto">{label}</dt>
    <dd className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1 text-ink-1">{children}</dd>
  </div>
);
const Said = ({ of: c }: { of: Cell }) => <span className="[overflow-wrap:anywhere]">{c.text} <Mark of={c.from} /></span>;

/** Whose it is: koine's carry the records of every project, so that its own number does not say it. */
function Whose({ row: w, className }: { row: PullRow; className?: string }) {
  const atlas = useAtlas();
  return <span className={cn('flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1', className)} data-cell="whose"><ProjectBadge project={w.project} size="sm" />{w.task && <TaskNumber>{numberOf(atlas, w.project, w.task)}</TaskNumber>}</span>;
}

/** Its task, or without one its branch. */
const Title = ({ row: w }: { row: PullRow }) => (w.task
  ? <EntityLink id={w.task} preview={false} className={cn(HIT, 'z-10 inline-block no-underline hover:underline')}><RichTitle text={w.title} /></EntityLink>
  : <span className="font-mono text-[12px] font-normal text-ink-2 [overflow-wrap:anywhere]">{w.title}</span>);

/** `批 2 · PR 2/≤3`. */
const Spent = ({ row: { batch, budget }, className }: { row: PullRow; className?: string }) => (batch !== undefined || budget) && (
  <span className={cn('tabular text-[12px] text-ink-3', className)}>
    {batch !== undefined && <span data-cell="batch">批 {batch}</span>}{batch !== undefined && budget && ' · '}{budget && <span data-cell="budget">{budget}</span>}
  </span>
);

/** Whom it waits for; `bare`: under that heading. */
const Whom = ({ row: { whom }, bare }: { row: PullRow; bare?: boolean }) => (whom ? (
  <span className="inline-flex min-w-0 max-w-full flex-wrap items-baseline gap-x-1.5 text-[12px]" data-who={whom.who}><Waits waits={whom.text} bare={bare} /><Mark of={whom.from} /></span>
) : <span className="text-[12px] text-ink-3">{!bare && '在等谁：'}不知道</span>);

const Merge = ({ row: { merge } }: { row: PullRow }) => <Said of={{ ...merge, text: merge.can ? `${merge.text}，有没有冲突以 GitHub 为准` : merge.text }} />;
const Effects = ({ of }: { of: NonNullable<PullRow['effects']> }) => (
  <>{of.note && <span className="text-ink-2">{of.note}</span>}{of.list.map(c => <Said key={c.text} of={c} />)}</>
);

/** The button that opens the checks one by one, and nothing where there are none. `whole`: its area is the head of the block, under the links. */
function Each({ row: w, id, open, onToggle, whole }: { row: PullRow; id: string; open: boolean; onToggle: () => void; whole?: boolean }) {
  const count = w.runs.length + w.more;
  return count > 0 && (
    <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={onToggle}
      className={cn('inline-flex items-center gap-0.5 text-[12px] text-ink-3 hover:text-ink-1', whole ? "after:absolute after:inset-0 after:content-['']" : HIT)}>
      <span className="sr-only">{w.label} 的检查：</span>逐项 {count}<ChevronDown aria-hidden className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
    </button>
  );
}

function Runs({ row: w, id }: { row: PullRow; id: string }) {
  return (
    <ul id={id} aria-label={`${w.label} 的逐项检查`} className="grid min-w-0 gap-x-6 gap-y-1.5 text-[12px] leading-snug sm:grid-cols-2 xl:grid-cols-3">
      {w.runs.map(([name, state]) => {
        const { icon: RunIcon, look: runLook, word } = RUN[state];
        return (
          <li key={name} data-run={name} data-state={state} className="flex min-w-0 items-start gap-1.5">
            <RunIcon aria-hidden className={cn('mt-px size-3.5 shrink-0', runLook)} strokeWidth={2.5} />
            <span className="min-w-0 flex-1 text-ink-1 [overflow-wrap:anywhere]">{name}</span>
            <span className={cn('shrink-0', runLook)}>{word}</span>
          </li>
        );
      })}
      {w.more > 0 && <li className="text-ink-3">另有 {w.more} 项没有列出，到 GitHub 看</li>}
    </ul>
  );
}

const attrs = (w: PullRow) => ({ 'data-pull-row': w.label, 'data-ci': w.ci.state, 'data-you': w.whom?.who === 'you' ? '1' : undefined });

function Table({ rows }: { rows: PullRow[] }) {
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const base = useId();
  const toggle = (label: string) => setOpened(was => new Set(was.has(label) ? [...was].filter(x => x !== label) : [...was, label]));
  const cell = 'border-t border-line px-2.5 py-2.5 align-top text-[12px] leading-snug';
  return (
    <div className="rounded-xl border border-line bg-surface">
      <table className="w-full table-fixed border-separate border-spacing-0" data-testid="open-pulls-table">
        <caption className="sr-only">开着的 PR</caption>
        <thead>
          <tr>
            {[['PR 与 CI', 'w-[20%]'], ['任务', 'w-[24%]'], ['在等谁', 'w-[13%]'], ['审查', 'w-[14%]'], ['能否合并', 'w-[13%]'], ['合并后生效', 'w-[16%]']].map(([name, width]) => (
              <th key={name} scope="col" className={cn('bg-wash px-2.5 py-2 text-left text-[12px] font-medium text-ink-2 first:rounded-tl-xl first:pl-4 last:rounded-tr-xl', width)}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((w, i) => {
            const id = `${base}-${i}`, open = opened.has(w.label) && w.runs.length + w.more > 0;
            return (
              <Fragment key={w.label}>
                <tr {...attrs(w)} className={cn(w.whom?.who === 'you' && 'bg-warning/10')}>
                  <td className={cn(cell, 'pl-4')} data-cell="ci">
                    <div className="flex min-w-0 flex-col items-start gap-1.5 text-ink-3"><PullChecks pull={w} /><Each row={w} id={id} open={open} onToggle={() => toggle(w.label)} /></div>
                  </td>
                  <td className={cell}>
                    <div className="flex min-w-0 flex-col items-start gap-1"><Whose row={w} /><span className="text-[13px] font-medium text-ink-1" data-cell="title"><Title row={w} /></span><Spent row={w} /></div>
                  </td>
                  <td className={cell} data-cell="whom"><Whom row={w} bare /></td>
                  <td className={cn(cell, 'text-ink-1')} data-cell="review"><div className="flex flex-col gap-1">{w.review.map(c => <Said key={c.text} of={c} />)}</div></td>
                  <td className={cn(cell, 'text-ink-1')} data-cell="merge"><Merge row={w} /></td>
                  <td className={cn(cell, 'text-ink-1')} data-cell="effects">{w.effects && <div className="flex flex-col gap-1"><Effects of={w.effects} /></div>}</td>
                </tr>
                {open && <tr data-pull-runs={w.label} className={cn(w.whom?.who === 'you' && 'bg-warning/10')}><td colSpan={6} className="px-4 pb-3 pt-0.5"><Runs row={w} id={id} /></td></tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Pull({ row: w }: { row: PullRow }) {
  const [opened, setOpen] = useState(false);
  const id = useId(), open = opened && w.runs.length + w.more > 0;
  return (
    <li {...attrs(w)} className={cn('min-w-0 px-4 py-3 first:rounded-t-xl last:rounded-b-xl', w.whom?.who === 'you' && 'bg-warning/10')}>
      <div className="relative min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px] text-ink-3" data-cell="ci">
          <PullChecks pull={w} />
          {/* The whole head of the block opens the list; its links lie above. */}
          <Each row={w} id={id} open={open} onToggle={() => setOpen(v => !v)} whole />
        </div>
        <Whose row={w} className="mt-1.5" />
        <p className="mt-1 min-w-0 text-[13px] font-medium leading-snug" data-cell="title"><Title row={w} /></p>
        <p className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1" data-cell="whom"><Whom row={w} /><Spent row={w} /></p>
        <dl className="mt-2 grid min-w-0 gap-x-6 gap-y-1 text-[12px] leading-snug pointer-coarse:gap-y-3 md:grid-cols-2">
          <Fact name="review" label="审查">{w.review.map(c => <Said key={c.text} of={c} />)}</Fact>
          <Fact name="merge" label="能否合并"><Merge row={w} /></Fact>
          {w.effects && <Fact name="effects" label="合并后生效"><Effects of={w.effects} /></Fact>}
        </dl>
      </div>
      {open && <div data-pull-runs={w.label} className="mt-2.5 border-t border-line pt-2.5"><Runs row={w} id={id} /></div>}
    </li>
  );
}
