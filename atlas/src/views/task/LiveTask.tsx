// 进度 and 下一步 of a task's page, from the ledger as it is now (src/board/task.ts; koine/0.4/A01/T01 D1, D2): how far the
// batch is and whom it waits for, and what can be done next, with what holds and what does not, and the full text for the
// session. They subscribe to the live channel by themselves, so that an event draws them again and not the page. Where a launcher
// carries out what the owner signs, that is signed here (./NextActs.tsx); without one the button is shut, and where the site takes
// commands the words lead to 命令.

import {
  ArrowDown, ArrowRight, Check, Circle, CircleDashed, CircleDot, CircleHelp, Clock3, Lock, Minus, X, type LucideIcon,
} from 'lucide-react';
import { useDeferredValue, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { EntityId } from '@shared/model';
import { noteOf } from '@/board/alerts';
import type { PullLine } from '@/board/github';
import { launcherOf } from '@/board/launcher';
import { takesCommands } from '@/board/steps';
import { CRITERION_STATE, taskBoard, type BatchCriterion, type CriterionState, type NextCard, type NodeState, type PhaseNode, type Progress } from '@/board/task';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SourceMark } from '@/components/SourceMark';
import { Waits } from '@/components/TaskLine';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, useAtlas, useLive } from '@/data';
import type { LiveState } from '@/data/live';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { NextActs } from './NextActs';
import { Clamp, HIT } from './ui';

const BLOCKS = 'grid min-w-0 items-start gap-3 scroll-mt-[calc(var(--nav-h)+4rem)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:scroll-mt-[calc(var(--nav-h)+1.25rem)]';

/** `over`: the bundle has the task as closed or cancelled, so that what stands here while the ledger is read is one line. */
export function LiveTask({ id, over, onJump }: { id: EntityId; over: boolean; onJump: (id: string) => void }) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  if (live.phase === 'connecting') {
    return (
      <div id="progress" className={BLOCKS} aria-busy="true" data-testid="task-live-loading">
        {over ? <Skeleton className="h-[3.25rem] rounded-xl lg:col-span-2" /> : [0, 1].map(i => <Skeleton key={i} className="h-[26rem] rounded-xl" />)}
      </div>
    );
  }
  const board = taskBoard(atlas, live, id);
  if (!board) return null;
  const { progress, next } = board;
  const note = noteOf(live, Date.now());
  return (
    <div id="progress" className={BLOCKS}>
      {/* On a phone the two blocks are one under the other: the next step in one line comes first. */}
      {progress && (
        <a
          href="#advance"
          onClick={e => {
            e.preventDefault();
            onJump('advance');
          }}
          className="flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-[13px] text-ink-1 no-underline lg:hidden"
          data-testid="task-next-line"
        >
          <span className="min-w-0 flex-1"><span className="text-ink-3">下一步：</span><span className="font-medium">{next.text}</span></span>
          <ArrowDown className="size-4 shrink-0 text-ink-3" aria-hidden />
        </a>
      )}
      {progress && <ProgressBlock project={id.split('/')[0]} progress={progress} note={note} />}
      <NextBlock id={id} live={live} next={next} note={progress ? undefined : note} className={progress ? undefined : 'lg:col-span-2'} />
    </div>
  );
}

/** The heading of a block: its name, how current it is, and where it is from. */
function Head({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <h2 className="text-[13px] font-medium text-ink-2">{title}</h2>
      {note && <span className="text-[12px] text-ink-2" data-testid="task-live-note">{note}</span>}
      <span className="ml-auto">{children}</span>
    </div>
  );
}

const Mark = ({ of }: { of: Progress['source'] }) => <SourceMark entity={of} className={cn(HIT, 'shrink-0 border-0 px-0 py-0 text-ink-3')} />;

// --- 进度 ----------------------------------------------------------------------------------------

/** How each state of a node looks, and its word where there is no time to show. */
const NODE: Record<NodeState, { icon: LucideIcon; bar: string; look: string; word: string }> = {
  now: { icon: CircleDot, bar: 'bg-active', look: 'font-semibold text-ink-1', word: '现在' },
  done: { icon: Check, bar: 'bg-good', look: 'text-ink-1', word: '做过了' },
  ahead: { icon: Circle, bar: 'bg-track', look: 'text-ink-3', word: '还没到' },
  skipped: { icon: Minus, bar: 'bg-line-strong', look: 'text-ink-3', word: '没有经过' },
  unknown: { icon: CircleHelp, bar: 'bg-line-strong', look: 'text-ink-3', word: '没有读到' },
  absent: { icon: CircleDashed, bar: 'bg-transparent', look: 'text-ink-3', word: '没有这步' },
};

function PhaseItem({ node: n }: { node: PhaseNode }) {
  const { icon: Icon, bar, look, word } = NODE[n.state];
  const [day, time] = n.at ? formatTime(n.at).slice(5).split(' ') : [];
  // Ahead again after an earlier round: when it was there, so that it does not read as never reached.
  const before = n.state === 'ahead' && n.at ? (n.round ? `第 ${n.round} 轮时` : '上次') : undefined;
  return (
    <li data-phase={n.phase} data-state={n.state} aria-current={n.state === 'now' ? 'step' : undefined} className={cn('flex min-w-0 flex-col gap-1 text-[11px] leading-tight', look)}>
      <span aria-hidden className={cn('h-1 rounded-full', bar, n.state === 'absent' && 'border-t border-dashed border-line-strong')} />
      <span className="flex min-w-0 items-center gap-1">
        <Icon aria-hidden className="size-3 shrink-0" strokeWidth={2.5} />
        <span className="whitespace-nowrap">{n.name}</span>
      </span>
      {n.at ? (
        <span className="tabular text-[10px] font-normal text-ink-3">
          <span className="sr-only">{word}，</span>
          {before && <span className="block">{before}</span>}
          <span className="whitespace-nowrap">{day}</span> <span className="whitespace-nowrap">{time}</span>
        </span>
      ) : <span className="text-[10px] font-normal text-ink-3">{word}</span>}
    </li>
  );
}

const CRITERION_LOOK: Record<CriterionState, { icon: LucideIcon; look: string }> = {
  checked: { icon: Check, look: 'text-good-ink' },
  pending: { icon: Clock3, look: 'text-ink-1' },
  rejected: { icon: X, look: 'text-critical-ink' },
  open: { icon: Circle, look: 'text-ink-3' },
};
const CARRIED = { joined: '上一批没勾，并进来的', moved: '停止之后顺延的' } as const;

function CriterionLine({ c }: { c: BatchCriterion }) {
  const { icon: Icon, look } = CRITERION_LOOK[c.state];
  return (
    <li className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_auto] gap-x-2 py-2 text-[13px] leading-snug" data-criterion={c.key} data-state={c.state}>
      <EntityLink id={c.id} className={cn(HIT, 'font-mono font-semibold no-underline hover:underline')}>{c.key}</EntityLink>
      <div className="min-w-0">
        <div className="line-clamp-2 text-ink-1 [overflow-wrap:anywhere]"><MarkdownView text={c.first} inline linkRefs={false} /></div>
        {c.carried && <p className="mt-0.5 text-[12px] text-ink-2">{CARRIED[c.carried]}</p>}
        {c.state === 'rejected' && <p className="mt-0.5 text-[12px] text-ink-2 [overflow-wrap:anywhere]">驳回的原因{c.reason ? `：${c.reason}` : '没有读到'}</p>}
      </div>
      <span className={cn('inline-flex h-5 items-center gap-1 whitespace-nowrap text-[12px] font-medium', look)}>
        <Icon aria-hidden className="size-3.5" strokeWidth={2.5} />
        {CRITERION_STATE[c.state]}
      </span>
    </li>
  );
}

function PullItem({ pull: p }: { pull: PullLine }) {
  return (
    <li data-ci={p.ci.state} className="min-w-0">
      <a href={p.href} target="_blank" rel="noreferrer" className={cn(HIT, 'text-ink-1 underline decoration-line-strong underline-offset-2')}>{p.label}</a>
      {p.draft && '（草稿）'} <span className={p.ci.state === 'failed' ? 'font-medium text-critical-ink' : 'text-ink-2'}>{p.ci.text}</span>
    </li>
  );
}

const LOOSE = 4;

/** Where no pull request of the task was found: those of its project that belong to no task, one of which may be its; the first few, and all of them on /prs. */
function LoosePulls({ project, pulls }: { project: string; pulls: PullLine[] }) {
  return (
    <div className="mt-1.5 text-[12px] leading-snug text-ink-2" data-cell="loose-pulls">
      <p>{project} 还有 <Link to={`/prs?p=${project}`} className={cn(HIT, 'text-ink-1 underline decoration-line-strong underline-offset-2')}>{pulls.length} 个开着的 PR</Link> 没有对上任务{pulls.length > LOOSE ? `，先列 ${LOOSE} 个：` : '：'}</p>
      <ul className="mt-1 flex flex-col gap-1.5 pointer-coarse:gap-3">{pulls.slice(0, LOOSE).map(l => <PullItem key={l.label} pull={l} />)}</ul>
    </div>
  );
}

const Part = ({ title, source, children }: { title: string; source?: ReactNode; children: ReactNode }) => (
  <div className="min-w-0 border-t border-line pt-2.5">
    <div className="flex items-center justify-between gap-2 text-[12px] text-ink-3"><h3>{title}</h3>{source}</div>
    {children}
  </div>
);

function ProgressBlock({ project, progress: p, note }: { project: string; progress: Progress; note?: string }) {
  return (
    <Card className="flex flex-col gap-3 px-4 py-3" data-testid="task-progress">
      <Head title="进度" note={note}><Mark of={p.source} /></Head>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <p className="min-w-0 text-[15px] font-semibold leading-snug text-ink-1">
          <span className="tabular" data-cell="batch">{p.title}</span>
          {p.state && <span className="font-normal text-ink-2" data-cell="state"> · {p.state}</span>}
        </p>
        {p.whom && <Waits waits={p.whom.waits} on={p.whom.on} className="text-[12px]" />}
      </div>
      {p.nodes.length > 0 && (
        <div className="@container min-w-0">
          <ol className="grid grid-cols-4 gap-x-1.5 gap-y-3 @min-[27rem]:grid-cols-8" aria-label="这一批的阶段">
            {p.nodes.map(n => <PhaseItem key={n.phase} node={n} />)}
          </ol>
        </div>
      )}
      {(p.review || p.absent || p.notices.length > 0 || p.noticesCut) && (
        <div className="flex min-w-0 flex-col gap-1 text-[12px] leading-snug text-ink-2">
          {p.review && <p data-cell="review">审查：{p.review}</p>}
          {p.absent && <p className="text-ink-3">{p.absent}</p>}
          {p.notices.map(n => <p key={`${n.about} ${n.source.ledger?.seq}`} data-cell="notice" className="flex flex-wrap items-center gap-x-2">共享页面 {n.about} 已告知 {n.acked}/{n.of} <Mark of={n.source} /></p>)}
          {p.noticesCut && <p className="text-ink-3" data-cell="notices-cut">更早的共享页面告知没有读到</p>}
        </div>
      )}
      <Part title={p.criteria.title} source={<span className="flex shrink-0 items-center gap-2"><Mark of={p.criteria.source} />{p.criteria.states && p.criteria.states.ledger?.seq !== p.criteria.source.ledger?.seq && <Mark of={p.criteria.states} />}</span>}>
        {p.criteria.note && <p className="mt-1 text-[13px] text-ink-2">{p.criteria.note}</p>}
        {p.criteria.list.length > 0 && <ul className="divide-y divide-line">{p.criteria.list.map(c => <CriterionLine key={c.key} c={c} />)}</ul>}
      </Part>
      {p.pulls && (
        <Part title="PR 与 CI" source={<span className="font-mono text-[11px]">GitHub</span>}>
          {p.pulls.list.length > 0
            ? <ul className="mt-1 flex flex-col gap-1.5 text-[13px] pointer-coarse:gap-3" data-cell="pulls">{p.pulls.list.map(l => <PullItem key={l.label} pull={l} />)}</ul>
            : <p className="mt-1 text-[13px] text-ink-2" data-cell="pulls">{p.pulls.none}</p>}
          {p.pulls.loose && <LoosePulls project={project} pulls={p.pulls.loose} />}
        </Part>
      )}
    </Card>
  );
}

// --- 下一步 --------------------------------------------------------------------------------------

function NextBlock({ id, live, next: n, note, className }: { id: EntityId; live: LiveState; next: NextCard; note?: string; className?: string }) {
  const can = n.action !== null, takes = takesCommands(live), launcher = launcherOf(live);
  const failing = n.conditions.findIndex(c => !c.holds);
  return (
    <Card id="advance" className={cn('flex scroll-mt-[calc(var(--nav-h)+4rem)] flex-col gap-3 px-4 py-3', can && 'border-line-strong', className)} data-testid="task-advance" data-step={n.kind} data-can={can ? '1' : '0'}>
      <Head title="下一步" note={note}><Mark of={n.source} /></Head>
      <p className="text-[15px] font-semibold leading-snug text-ink-1 [overflow-wrap:anywhere]" data-cell="text">{n.text}</p>
      {n.version && (
        <Link to={entityHref(n.version)} className="inline-flex min-h-11 items-center gap-1 self-start text-[13px] text-ink-1 md:min-h-8">
          去看这一版 <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
      {n.crew && !n.paused && (
        <div className="text-[13px] leading-snug text-ink-1" data-cell="crew">
          <p>代理：{n.crew.text}</p>
          <p className="mt-0.5 text-[12px] text-ink-3">人数：{n.crew.basis.agents}；档位：{n.crew.basis.tiers}</p>
        </div>
      )}
      {n.conditions.length > 0 && (
        <ul className="flex flex-col gap-1.5 border-t border-line pt-2.5 text-[13px] leading-snug pointer-coarse:gap-3" aria-label="前提">
          {n.conditions.map((c, i) => (
            <li key={c.key} data-condition={c.key} data-holds={c.holds ? '1' : '0'} className={cn('flex min-w-0 items-start gap-2', i === failing ? 'font-semibold text-ink-1' : 'text-ink-2')}>
              {c.holds ? <Check role="img" aria-label="成立" className="mt-0.5 size-3.5 shrink-0 text-good" strokeWidth={3} /> : <X role="img" aria-label="不成立" className="mt-0.5 size-3.5 shrink-0 text-critical" strokeWidth={3} />}
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{c.text}</span>
              <Mark of={c.source} />
            </li>
          ))}
        </ul>
      )}
      {!n.over && (
        <>
          {!n.paused && <div className="min-w-0 border-t border-line pt-2.5" data-cell="brief">
            <h3 className="text-[12px] text-ink-3">发给会话的全文</h3>
            {n.brief
              ? <Clamp lines={6} className="mt-1" contentClassName="whitespace-pre-wrap text-[12px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{n.brief}</Clamp>
              : <p className="mt-1 text-[13px] text-ink-2">可以推进的时候，这里给出发给会话的全文。</p>}
          </div>}
          {launcher.is === 'on' ? <NextActs id={id} live={live} launcher={launcher} next={n} /> : <div className="flex min-w-0 items-center gap-3">
            {/* Shut either way: what can be done has the action's name and a lock, what cannot is grey. */}
            <Button
              disabled size="lg" variant={can ? 'primary' : 'subtle'} aria-describedby="advance-why"
              className={can ? 'disabled:opacity-90' : 'border border-dashed border-line-strong text-ink-3 disabled:opacity-100'}
            >
              {can && <Lock aria-hidden />}
              {n.button}
            </Button>
            <span id="advance-why" className="min-w-0 text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]">{!can ? n.why : !takes ? '签名还没有上线，现在点不了' : launcher.is === 'unread' ? '还没有读到 Mac 上的情况，读到之前签不了'
              : <>这里还点不了，到<Link to="/commands" className={cn(HIT, 'text-ink-1 underline decoration-line-strong underline-offset-2')}>“命令”页</Link>签{launcher.is === 'removed' && '；调度程序拿掉了，签了由你转交'}</>}</span>
          </div>}
        </>
      )}
    </Card>
  );
}
