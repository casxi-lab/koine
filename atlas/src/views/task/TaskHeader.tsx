// Task page header: containment chips, title, work/result, 活动位 and queue, dates, the session that works on it, its road
// from start to close, the 下一步 item, links to the plan/status/queue rows and GitHub, and a strip of figures that jump to
// the sections.

import { ArrowUpRight, CalendarRange, ChevronRight, FileText, GitFork, History, ListOrdered } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { KindIcon } from '@/components/KindIcon';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { SourceMark } from '@/components/SourceMark';
import { StatusBadge, StatusIcon } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, usageHref } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { relativeDay } from '@/lib/format';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { graphHref } from '@/views/graph/scope';
import { budgetLabel, dataDay, durationDays, type BudgetUse, type CriterionRow } from './model';
import type { TaskSources } from './sources';
import { TaskRoute, TaskSession } from './LiveRoute';
import { Clamp, HIT, PipMeter } from './ui';

export interface HeaderFigures {
  rows: CriterionRow[];
  batches: number;
  lastBatchDay?: string;
  budget: BudgetUse;
  findings: { total: number; registered: number; owned: number; open: number };
  adrs: number;
  artifacts: number;
  prs: number;
}

const actionBtn = cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:min-w-0 max-md:gap-1 max-md:px-1.5 max-md:text-xs');

/** `next`: what stands in the place of the status page's 下一步 item, for a task the ledger has. */
export function TaskHeader({ task, sources, figures, onJump, next }: { task: Task; sources: TaskSources; figures: HeaderFigures; onJump: (id: string) => void; next?: ReactNode }) {
  const atlas = useAtlasAt();
  const asOf = atlas.asOf;
  const today = dataDay(atlas);
  const dur = durationDays(task.started, task.closed ?? (task.work === 'IN PROGRESS' || task.work === 'BLOCKED' ? today : undefined));
  // As of a past day the page shows that day's state; the badge names the current one.
  const now = asOf ? atlas.latest.getAs(task.id, 'task') : undefined;
  const nowDiffers = !!now && (now.work !== task.work || now.result !== task.result);

  return (
    <header className="flex min-w-0 flex-col gap-4">
      {/* Containment */}
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1">
          <KindIcon kind="task" className="size-3.5" />
          任务
        </span>
        <ProjectBadge project={task.project} size="sm" />
        {[task.version, task.milestone].map(id => (
          <span key={id} className="inline-flex min-w-0 items-center gap-1.5">
            <ChevronRight className="size-3 text-ink-3" aria-hidden />
            <StateChip id={id} size="sm" showTitle={id === task.milestone} statusIcon />
          </span>
        ))}
        {task.checkpoint && (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className="mx-0.5 text-line-strong" aria-hidden>
              ·
            </span>
            <span>检查点</span>
            <EntityChip id={task.checkpoint} size="sm" showTitle={false} />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 [overflow-wrap:anywhere] md:text-2xl"><RichTitle text={task.title} /></h1>
          <div className="mt-1 break-all font-mono text-xs text-ink-3">{task.id}</div>
          {task.deliverable && (
            <Clamp lines={2} className="mt-2 max-w-3xl" contentClassName="text-[13px] leading-relaxed text-ink-2">
              <span className="mr-1.5 text-xs text-ink-3">交付物</span>
              <MarkdownView text={task.deliverable} inline />
            </Clamp>
          )}
        </div>
        <div className="grid shrink-0 grid-cols-4 gap-2 md:flex md:flex-wrap md:items-center">
          {sources.plan && (
            <Link to={entityHref(sources.plan.doc.id, { lines: { start: sources.plan.line } })} className={actionBtn} title={`${sources.plan.doc.path} 第 ${sources.plan.line} 行`}>
              <FileText />
              计划行
            </Link>
          )}
          {sources.status && (
            <Link to={entityHref(sources.status.doc.id, { lines: { start: sources.status.line } })} className={actionBtn} title={`${sources.status.doc.path} 第 ${sources.status.line} 行`}>
              <History />
              状态行
            </Link>
          )}
          <Link to={graphHref({ versions: [task.version], level: 'task', focus: task.id, sel: task.id })} className={actionBtn}>
            <GitFork />
            依赖图
          </Link>
          <SourceMark entity={task} />
          <SourceLink src={task.src} variant="button" label="GitHub" className="max-md:h-11 max-md:min-w-0 max-md:gap-1 max-md:px-1.5 max-md:text-xs" />
        </div>
      </div>

      {/* State line */}
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <StatusBadge work={task.work} result={task.result} showResult />
        {task.active && <ActiveMarker ordinal={task.next?.ordinal} />}
        {!task.active && task.activeComputed && (
          <Tooltip content="下一步没有点名，按 TS-17 由队列次序、状态与依赖算出">
            <Badge variant="dashed" className="cursor-default">
              按队列应占活动位
            </Badge>
          </Tooltip>
        )}
        {task.queue !== undefined && (
          <QueueBadge queue={task.queue} href={sources.queue ? entityHref(sources.queue.doc.id, { lines: { start: sources.queue.line } }) : undefined} />
        )}
        {task.cancelled && (
          <Badge variant="dashed">
            已取消{task.cancelled.day ? ` · ${task.cancelled.day}` : ''}
          </Badge>
        )}
        {(task.started || task.closed) && (
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-2">
            <CalendarRange className="size-3.5 text-ink-3" aria-hidden />
            {task.started && (
              <span>
                开工 <span className="tabular text-ink-1">{task.started}</span>
              </span>
            )}
            {task.closed && (
              <span>
                · 关闭 <span className="tabular text-ink-1">{task.closed}</span>
              </span>
            )}
            {dur !== undefined && (
              <span className="text-ink-3">
                · {task.closed ? '历时' : '已进行'} <span className="tabular">{dur}</span> 天
              </span>
            )}
          </span>
        )}
        {!task.started && task.work === 'PLANNED' && <span className="text-xs text-ink-3">尚未开工</span>}
        {task.ledger?.start === 'pending' && (
          <Tooltip content="开工记录的 PR 已开出，合入 main 才生效（台账的待证开工）">
            <Badge variant="dashed" className="cursor-default" data-testid="start-pending">
              开工待证
            </Badge>
          </Tooltip>
        )}
        <Link to={usageHref({ task: task.id })} aria-label="这个任务的用量" className={cn(HIT, 'text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')} data-testid="task-usage">用量</Link>
        {asOf && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-line-strong px-1.5 py-0.5 text-xs text-ink-2" data-testid="task-asof">
            截至 <span className="tabular">{asOf}</span>
            {now && nowDiffers ? (
              <>
                · 现在 <StatusBadge work={now.work} result={now.result} size="sm" showResult />
              </>
            ) : (
              <span className="text-ink-3">· 与现在相同</span>
            )}
          </span>
        )}
      </div>

      <TaskSession task={task} />
      <TaskRoute task={task} />

      {next ?? (task.activeLabel && (
        <NextItem task={task} href={sources.next ? entityHref(sources.next.doc.id, { lines: { start: sources.next.line } }) : undefined} />
      ))}

      <Figures task={task} f={figures} onJump={onJump} today={today} />
    </header>
  );
}

function ActiveMarker({ ordinal }: { ordinal?: number }) {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-good/35 bg-active/14 px-2 text-xs font-medium text-ink-1">
      <StatusIcon work="IN PROGRESS" size={12} />
      活动位
      {ordinal !== undefined && <span className="font-normal text-ink-2">· 下一步第 {ordinal} 项</span>}
    </span>
  );
}

function QueueBadge({ queue, href }: { queue: number; href?: string }) {
  const inner = (
    <>
      <ListOrdered className="size-3.5 text-ink-3" aria-hidden />
      队列第 <span className="tabular font-semibold">{queue}</span> 位
    </>
  );
  const cls = 'inline-flex h-6 items-center gap-1 rounded-md border border-line bg-surface px-2 text-xs text-ink-1 no-underline';
  return href ? (
    <Link to={href} className={cn(cls, 'transition-colors hover:border-line-strong hover:bg-wash')} title="推进队列中的这一行">
      {inner}
    </Link>
  ) : (
    <span className={cls}>{inner}</span>
  );
}

function NextItem({ task, href }: { task: Task; href?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'relative min-w-0 overflow-hidden rounded-xl border px-4 py-3',
        task.active ? 'border-good/30 bg-active/8' : task.work === 'BLOCKED' ? 'border-critical/30 bg-critical/5' : 'border-line bg-surface',
      )}
    >
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-medium text-ink-1">下一步{task.next?.ordinal !== undefined ? ` 第 ${task.next.ordinal} 项` : ''}</span>
        {task.next?.tags.map(t => (
          <span key={t} className="rounded-full bg-surface/80 px-2 py-px text-[11px] text-ink-2">
            <MarkdownView text={t} inline linkRefs={false} />
          </span>
        ))}
        {href && (
          <Link to={href} className="ml-auto inline-flex min-h-8 items-center gap-0.5 text-xs text-ink-2 no-underline hover:text-ink-1 max-md:min-h-11">
            状态页 <ArrowUpRight className="size-3.5" />
          </Link>
        )}
      </div>
      <MarkdownView text={task.activeLabel ?? ''} inline className="text-[13px] leading-relaxed text-ink-1" />
    </motion.div>
  );
}

// ------------------------------------------------------------------------------------------------
// Figures strip

function Tile({ label, value, sub, visual, onClick, target, title, testId }: {
  label: string; value: ReactNode; sub?: ReactNode; visual?: ReactNode; onClick: () => void; target: string; title?: string; testId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-target={target}
      data-testid={testId}
      title={title}
      className="group flex min-h-[4.75rem] min-w-0 flex-col items-start gap-1 overflow-hidden rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-pop focus-visible:border-ink-1"
    >
      <span className="text-[11px] text-ink-3">{label}</span>
      <span className="flex min-w-0 items-baseline gap-1 text-lg font-semibold leading-none text-ink-1">{value}</span>
      {visual}
      {sub && <span className="max-w-full truncate text-[11px] text-ink-3">{sub}</span>}
    </button>
  );
}

function CriteriaStrip({ rows }: { rows: CriterionRow[] }) {
  if (rows.length === 0) return null;
  return (
    <span className="flex w-full max-w-[9rem] gap-[2px]" aria-hidden>
      {rows.map(r => (
        <span key={r.c.id} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-track">
          {r.ratio > 0 && (
            <span
              className="absolute inset-y-0 left-0"
              style={{ width: `${r.ratio * 100}%`, background: r.checked ? 'var(--st-good)' : 'var(--st-active)' }}
            />
          )}
        </span>
      ))}
    </span>
  );
}

function Figures({ task, f, onJump, today }: { task: Task; f: HeaderFigures; onJump: (id: string) => void; today: string }) {
  const checked = f.rows.filter(r => r.checked).length;
  const b = f.budget;
  const done = task.work === 'COMPLETE' || task.work === 'CANCELLED';
  return (
    <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
      <Tile
        target="criteria"
        label="判据"
        onClick={() => onJump('criteria')}
        value={
          <>
            <span>{checked}</span>
            <span className="text-sm font-normal text-ink-3">/{f.rows.length}</span>
          </>
        }
        visual={<CriteriaStrip rows={f.rows} />}
        sub={f.rows.length === 0 ? '无判据' : checked === f.rows.length ? '全部已勾选' : `${f.rows.length - checked} 项未勾选`}
      />
      <Tile
        target="batches"
        label="批次"
        onClick={() => onJump('batches')}
        value={f.batches}
        sub={f.lastBatchDay ? `最近 ${relativeDay(f.lastBatchDay, today)}` : task.records.length ? `记录 ${task.records.length} 份` : '尚无记录'}
      />
      <Tile
        target="outputs"
        testId="budget-tile"
        label={budgetLabel(b).short}
        title={[budgetLabel(b).long, b.stated ? `记录写明：${b.stated.text}` : `已合并的批次 PR ${b.counted} 个`].join('\n')}
        onClick={() => onJump('outputs')}
        value={
          <>
            <span>{b.used}</span>
            {b.cap !== undefined && <span className="text-sm font-normal text-ink-3">/≤{b.cap}</span>}
          </>
        }
        visual={<PipMeter used={b.used} cap={b.cap} done={done} compact={(b.cap ?? 0) > 5} className="max-w-full overflow-hidden" />}
        sub={
          [
            b.over ? '超出上限' : b.full ? (done ? '已用满' : '已用尽') : b.size && `规模 ${b.size}`,
            b.stated ? (b.stated.used !== b.counted ? `按记录（合并 ${b.counted}）` : '按记录') : undefined,
            b.unmerged > 0 ? `另有 ${b.unmerged} 个未合并` : undefined,
            b.usedAsWritten !== undefined && b.usedAsWritten !== b.used ? `下一步记 ${b.usedAsWritten}` : undefined,
          ].filter(Boolean).join(' · ') || undefined
        }
      />
      <Tile
        target="findings"
        label="发现"
        onClick={() => onJump('findings')}
        value={f.findings.total}
        sub={f.findings.total ? `登记 ${f.findings.registered} · 归属 ${f.findings.owned}` : '无'}
      />
      <Tile target="outputs" label="ADR" onClick={() => onJump('outputs')} value={f.adrs} sub={f.adrs ? '本任务产出或交付' : '无'} />
      <Tile target="outputs" label="产物" onClick={() => onJump('outputs')} value={f.artifacts} sub={`PR 共 ${f.prs}`} />
    </div>
  );
}
