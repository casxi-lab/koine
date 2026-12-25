// The open pull requests at the top of /prs, from GitHub and the ledger as they are now (src/board/pulls.ts;
// koine/0.4/A01/T01 D5): each with its checks, its review, whether it can be merged, what its merge makes effective and
// whether it waits for the owner. A row opens on its checks one by one. It subscribes to the live channel by itself, so that
// an event draws it again and not the long table below. Those that strangers opened stand apart, without a word of theirs.

import { Check, ChevronDown, CircleDashed, CircleHelp, Clock3, Minus, X, type LucideIcon } from 'lucide-react';
import { useDeferredValue, useId, useMemo, useState, type ReactNode } from 'react';
import { cutOff } from '@/board/alerts';
import type { Ci, RunState } from '@/board/github';
import { openPulls, type Cell, type ForkRow, type PullRow } from '@/board/pulls';
import { EntityLink } from '@/components/EntityLink';
import { RichTitle } from '@/components/RichTitle';
import { SourceMark } from '@/components/SourceMark';
import { Button } from '@/components/ui/button';
import { useAtlas, useLive } from '@/data';
import { cn } from '@/lib/cn';
import { HIT } from '@/views/task/ui';

const ROWS = 12;

/** `repos`, `projects`: the page's filters; the others are about merged pull requests alone. */
export function OpenPulls({ repos, projects }: { repos: string[]; projects: string[] }) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const all = useMemo(() => openPulls(atlas, live), [atlas, live]);
  const [whole, setWhole] = useState(false);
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
        {none ? <p className="text-[13px] text-ink-2" data-cell="none">{none}</p> : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {(whole ? rows : rows.slice(0, ROWS)).map(w => <Pull key={w.label} row={w} />)}
          </ul>
        )}
        {rows.length > ROWS && (
          <Button variant="ghost" size="sm" className="mt-1 max-md:h-11" aria-expanded={whole} onClick={() => setWhole(v => !v)}>
            {whole ? '收起' : `另有 ${rows.length - ROWS} 个`}
          </Button>
        )}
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
const CI_ICON: Record<Ci['state'], { icon: LucideIcon; look: string }> = {
  passed: { icon: Check, look: 'text-good-ink' }, failed: { icon: X, look: 'text-critical-ink' }, running: { icon: Clock3, look: 'text-ink-2' }, unknown: { icon: CircleHelp, look: 'text-ink-3' },
};
const RUN: Record<RunState, { icon: LucideIcon; look: string; word: string }> = {
  failed: { icon: X, look: 'text-critical-ink', word: '没过' },
  running: { icon: Clock3, look: 'text-ink-2', word: '在跑' },
  passed: { icon: Check, look: 'text-good-ink', word: '通过' },
  cancelled: { icon: Minus, look: 'text-ink-2', word: '取消了' },
  skipped: { icon: CircleDashed, look: 'text-ink-3', word: '跳过' },
};

/** One of a row's facts: its name, then what is known of it. */
const Fact = ({ name, label, children }: { name: string; label: string; children: ReactNode }) => (
  <div className="flex min-w-0 items-baseline gap-x-2" data-cell={name}>
    <dt className="w-16 shrink-0 text-ink-3 md:w-auto">{label}</dt>
    <dd className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1 text-ink-1">{children}</dd>
  </div>
);
const Said = ({ of: c }: { of: Cell }) => <span className="[overflow-wrap:anywhere]">{c.text} <Mark of={c.from} /></span>;

function Pull({ row: w }: { row: PullRow }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const count = w.runs.length + w.more;
  const { icon: Icon, look } = CI_ICON[w.ci.state];
  const ci = (
    <>
      <Icon aria-hidden className={cn('size-3.5 shrink-0 self-center', look)} strokeWidth={2.5} />
      <span className={LOOK[w.ci.state]}>{w.ci.text}</span>
    </>
  );
  return (
    <li data-pull={w.label} data-ci={w.ci.state} data-you={w.you ? '1' : undefined} className="min-w-0 px-4 py-3">
      <div className="relative min-w-0">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1.5">
          <PullLink of={w} />
          {w.draft && <Draft />}
          {/* On a phone the title has a line of its own, below the number and whom it waits for. */}
          <span className="min-w-0 text-[13px] font-medium leading-snug max-md:order-last max-md:basis-full md:flex-1" data-cell="title">
            {w.task ? <EntityLink id={w.task} preview={false} className={cn(HIT, 'z-10 inline-block no-underline hover:underline')}><RichTitle text={w.title} /></EntityLink>
              : <span className="font-mono text-[12px] font-normal text-ink-2 [overflow-wrap:anywhere]">{w.title}</span>}
          </span>
          {w.you && (
            <span className="flex items-baseline gap-x-1.5" data-cell="you">
              <span className="rounded bg-ink-1 px-1.5 py-0.5 text-[12px] font-medium text-surface">{w.you.text}</span>
              <Mark of={w.you.from} />
            </span>
          )}
        </div>
        <dl className="mt-2 grid min-w-0 gap-x-6 gap-y-1 text-[12px] leading-snug pointer-coarse:gap-y-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.6fr)]">
          <Fact name="ci" label="检查">
            {count === 0 ? ci : (
              // The whole head of the row opens the list; its links lie above.
              <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(v => !v)}
                className="inline-flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-left after:absolute after:inset-0 after:content-['']">
                <span className="sr-only">{w.label} 的检查：</span>
                {ci}
                <span className="inline-flex items-center gap-0.5 text-ink-3">逐项 {count}<ChevronDown aria-hidden className={cn('size-3.5 transition-transform', open && 'rotate-180')} /></span>
              </button>
            )}
            <Mark of="GitHub" />
          </Fact>
          <Fact name="review" label="审查">{w.review.map(c => <Said key={c.text} of={c} />)}</Fact>
          <Fact name="merge" label="能否合并">
            <Said of={{ ...w.merge, text: w.merge.can ? `${w.merge.text}，有没有冲突以 GitHub 为准` : w.merge.text }} />
          </Fact>
          {w.effects && (
            <Fact name="effects" label="合并后生效">
              {w.effects.note && <span className="text-ink-2">{w.effects.note}</span>}
              {w.effects.list.map(c => <Said key={c.text} of={c} />)}
            </Fact>
          )}
        </dl>
      </div>
      {open && count > 0 && (
        <ul id={id} aria-label={`${w.label} 的逐项检查`} className="mt-2.5 grid min-w-0 gap-x-6 gap-y-1.5 border-t border-line pt-2.5 text-[12px] leading-snug sm:grid-cols-2 xl:grid-cols-3">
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
      )}
    </li>
  );
}
