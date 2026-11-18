// 依赖: a bow-tie of the task's neighbourhood (验收依赖 on the left, tasks waiting on it on the
// right, connectors drawn between columns on wide screens), then the typed relations with their
// labels: 移交（不含列）, 承接, 判据级前提, 跨项目引用. Links into /graph for the whole picture.

import { Archive, ArrowDown, ChevronRight, GitFork } from 'lucide-react';
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { EntityId, Task, Work } from '@shared/model';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusIcon } from '@/components/StatusBadge';
import { buttonVariants } from '@/components/ui/button';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { workOf } from '@/lib/entity';
import { EDGE_LABEL } from '@/lib/labels';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { graphHref } from '@/views/graph/scope';
import { NeighborhoodEmbed } from '@/views/graph/NeighborhoodEmbed';
import { splitArchived } from '@/views/entity/related';
import { depGroups, groupByLabel, shortWorkId, type EdgeRow } from './model';
import { HIT, Meter, Muted, PageSection } from './ui';

const NODE_H = 34;
const GAP = 6;
const CAP = 10;

const FRAME: Record<Work, string> = {
  COMPLETE: 'border-good/45',
  'IN PROGRESS': 'border-good/60 bg-active/10',
  BLOCKED: 'border-critical/50',
  PLANNED: 'border-line-strong',
  CANCELLED: 'border-dashed border-line-strong',
};

export function DepsSection({ task }: { task: Task }) {
  const atlas = useAtlasAt();
  const g = useMemo(() => depGroups(atlas, task), [atlas, task]);
  // Relations whose other end is work of a frozen or archived version (void ids, e.g. the kyma 0.1
  // plan renumbered into kyto 0.1) are listed apart, collapsed under 归档 (data-plans-6).
  const parts = useMemo(() => {
    const up = splitArchived(atlas, g.upstream, id => id, task.version);
    const down = splitArchived(atlas, g.downstream, id => id, task.version);
    const typedAll: { key: string; title: string; rows: EdgeRow[] }[] = [
      { key: 'ho', title: '移交给（不含列）', rows: g.handoffOut },
      { key: 'hi', title: '承接自（对方不含列点名本任务）', rows: g.handoffIn },
      { key: 'to', title: EDGE_LABEL['takes-over'].out, rows: g.takesOverOut },
      { key: 'ti', title: EDGE_LABEL['takes-over'].in, rows: g.takesOverIn },
      { key: 'po', title: '判据级前提（本任务的判据等待）', rows: g.prereqOut },
      { key: 'pi', title: '是其判据级前提', rows: g.prereqIn },
      // 消费方 tables (Edge.supplies): what this task supplies to another project, by when; not a prerequisite.
      { key: 'so', title: '供给（消费方表，不是前提）', rows: g.crossRefOut.filter(r => r.edge.supplies) },
      { key: 'si', title: '由其供给（消费方表）', rows: g.crossRefIn.filter(r => r.edge.supplies) },
      { key: 'co', title: '跨项目引用', rows: g.crossRefOut.filter(r => !r.edge.supplies) },
      { key: 'ci', title: '被跨项目引用', rows: g.crossRefIn.filter(r => !r.edge.supplies) },
    ];
    const versions = new Set([...up.versions, ...down.versions]);
    const typed: typeof typedAll = [];
    const archivedTyped: typeof typedAll = [];
    for (const t of typedAll) {
      const sp = splitArchived(atlas, t.rows, r => r.other, task.version);
      sp.versions.forEach(v => versions.add(v));
      if (sp.live.length) typed.push({ ...t, rows: sp.live });
      if (sp.archived.length) archivedTyped.push({ ...t, rows: sp.archived });
    }
    return { up: up.live, down: down.live, typed, archived: { up: up.archived, down: down.archived, typed: archivedTyped, versions: [...versions] } };
  }, [atlas, g, task.version]);
  const { typed, archived } = parts;
  const upDone = parts.up.filter(id => workOf(atlas.get(id)) === 'COMPLETE').length;
  const cross = typed.flatMap(t => t.rows).filter(r => atlas.get(r.other)?.project !== task.project).length;
  const archivedCount = archived.up.length + archived.down.length + archived.typed.reduce((a, t) => a + t.rows.length, 0);
  const total = parts.up.length + parts.down.length + typed.reduce((a, t) => a + t.rows.length, 0);
  return (
    <PageSection
      id="deps"
      title="依赖"
      count={total}
      description={
        <span>
          验收依赖 {parts.up.length}（已完成 {upDone}）· 被依赖 {parts.down.length}
          {cross > 0 && <> · 跨项目关系 {cross}</>}
          {archivedCount > 0 && <> · 归档 {archivedCount}</>}
        </span>
      }
      actions={
        <Link to={graphHref({ versions: [task.version], level: 'task', focus: task.id, sel: task.id })} className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11')}>
          <GitFork />
          在依赖图中查看
        </Link>
      }
    >
      <div className="flex flex-col gap-5">
        <BowTie task={task} up={parts.up} down={parts.down} upDone={upDone} />
        {task.depsNote && (
          <div className="rounded-lg border border-line bg-wash/60 px-3.5 py-2.5 text-[13px] text-ink-2">
            <span className="mr-1.5 text-xs text-ink-3">依赖说明</span>
            <MarkdownView text={task.depsNote} inline />
          </div>
        )}
        {typed.length > 0 && (
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            {typed.map(t => (
              <TypedGroup key={t.key} title={t.title} rows={t.rows} project={task.project} relativeTo={task.id} />
            ))}
          </div>
        )}
        {archivedCount > 0 && (
          <ArchivedRelations count={archivedCount} versions={archived.versions}>
            {(archived.up.length > 0 || archived.down.length > 0) && (
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                {archived.up.length > 0 && <span className="text-ink-3">验收依赖</span>}
                {archived.up.map(id => <StateChip key={id} mono id={id} size="sm" statusIcon />)}
                {archived.down.length > 0 && <span className="text-ink-3">被依赖</span>}
                {archived.down.map(id => <StateChip key={id} mono id={id} size="sm" statusIcon />)}
              </div>
            )}
            {archived.typed.length > 0 && (
              <div className="grid min-w-0 gap-3 md:grid-cols-2">
                {archived.typed.map(t => (
                  <TypedGroup key={t.key} title={t.title} rows={t.rows} project={task.project} relativeTo={task.id} />
                ))}
              </div>
            )}
          </ArchivedRelations>
        )}
        {total > 0 && (
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="text-xs text-ink-3">上下游各两级（含判据级前提与跨项目任务）</div>
            <NeighborhoodEmbed id={task.id} depth={2} height={380} />
          </div>
        )}
      </div>
    </PageSection>
  );
}

/** Relations into frozen or archived versions, collapsed (their ids are void). */
export function ArchivedRelations({ count, versions, children }: { count: number; versions: EntityId[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0 rounded-xl border border-dashed border-line-strong" data-testid="archived-relations">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex min-h-11 w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-3.5 py-2 text-left text-xs text-ink-2 hover:bg-wash"
      >
        <ChevronRight className={cn('size-3.5 shrink-0 text-ink-3 transition-transform', open && 'rotate-90')} aria-hidden />
        <Archive className="size-3.5 shrink-0 text-ink-3" aria-hidden />
        <span className="font-medium text-ink-1">归档</span>
        <span className="tabular text-ink-3">{count}</span>
        <span className="text-ink-3">· 另一端属于已冻结或已归档的版本</span>
        {versions.map(v => <StateChip key={v} id={v} size="sm" showTitle={false} />)}
        <span className="text-ink-3">，编号已作废</span>
      </button>
      {open && <div className="flex min-w-0 flex-col gap-3 border-t border-dashed border-line-strong px-3.5 py-3">{children}</div>}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Bow-tie

function DepNode({ id, relativeTo, center, onHover, active }: { id: EntityId; relativeTo: EntityId; center?: boolean; onHover?: (on: boolean) => void; active?: boolean }) {
  const atlas = useAtlasAt();
  const e = atlas.get(id);
  const work = workOf(e);
  const cross = e?.project && relativeTo.split('/')[0] !== e.project;
  return (
    <EntityLink
      id={id}
      className={cn(
        'group/node flex min-w-0 items-center gap-2 rounded-lg border bg-surface px-2.5 text-xs text-ink-1 no-underline transition-[border-color,box-shadow,background-color] hover:shadow-pop',
        work ? FRAME[work] : 'border-line',
        center && 'border-[1.5px] border-ink-1 bg-surface',
        active && 'shadow-[0_0_0_2px_color-mix(in_oklab,var(--ink-1)_18%,transparent)]',
      )}
    >
      <span
        className="flex min-w-0 flex-1 items-center gap-2"
        data-dep={id}
        data-work={work}
        style={{ height: NODE_H - 2 }}
        onPointerEnter={() => onHover?.(true)}
        onPointerLeave={() => onHover?.(false)}
        onFocus={() => onHover?.(true)}
        onBlur={() => onHover?.(false)}
      >
        {work && <StatusIcon work={work} size={12} />}
        <span className="shrink-0 font-mono text-[11.5px]">{shortWorkId(id, relativeTo)}</span>
        {e && <span className={cn('min-w-0 truncate', center ? 'font-medium text-ink-1' : 'text-ink-2')}><RichTitle text={e.title} /></span>}
        {cross && e?.project && <ProjectBadge project={e.project} size="sm" className="ml-auto shrink-0" />}
      </span>
    </EntityLink>
  );
}

function colHeight(n: number) {
  return n <= 0 ? NODE_H : n * NODE_H + (n - 1) * GAP;
}

function Connectors({ from, to, height, side, hover }: { from: number; to: number; height: number; side: 'left' | 'right'; hover?: number }) {
  // `from` nodes on the left edge, `to` nodes on the right edge, all vertically centred.
  const ys = (n: number) => {
    const h = colHeight(n);
    const top = (height - h) / 2;
    return Array.from({ length: Math.max(n, 1) }, (_, i) => top + i * (NODE_H + GAP) + NODE_H / 2);
  };
  const a = ys(from);
  const b = ys(to);
  const W = 48;
  const paths: { d: string; i: number }[] = [];
  if (side === 'left') a.forEach((y, i) => paths.push({ d: `M0 ${y} C ${W / 2} ${y}, ${W / 2} ${b[0]}, ${W} ${b[0]}`, i }));
  else b.forEach((y, i) => paths.push({ d: `M0 ${a[0]} C ${W / 2} ${a[0]}, ${W / 2} ${y}, ${W} ${y}`, i }));
  return (
    <svg width={W} height={height} className="hidden shrink-0 overflow-visible md:block" aria-hidden>
      {paths.map(p => (
        <path
          key={p.i}
          d={p.d}
          fill="none"
          stroke={hover === p.i ? 'var(--ink-1)' : 'var(--axis)'}
          strokeWidth={hover === p.i ? 2 : 1.25}
          className="transition-[stroke]"
        />
      ))}
      {side === 'left' ? <circle cx={W - 1} cy={b[0]} r={2.5} fill="var(--ink-2)" /> : <circle cx={1} cy={a[0]} r={2.5} fill="var(--ink-2)" />}
    </svg>
  );
}

function Column({ title, ids, relativeTo, height, hover, setHover, all, onAll, meter, empty }: {
  title: string; ids: EntityId[]; relativeTo: EntityId; height: number; hover?: number; setHover: (i?: number) => void;
  all: boolean; onAll: () => void; meter?: ReactNode; empty: string;
}) {
  const total = ids.length;
  const shown = all ? ids : ids.slice(0, CAP);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex min-h-5 items-center justify-between gap-2 text-xs text-ink-3">
        <span>
          {title} <span className="tabular">{total}</span>
        </span>
        {meter}
      </div>
      <div className="flex flex-col md:min-h-[var(--col-h)] md:justify-center" style={{ '--col-h': `${height}px` } as CSSProperties}>
        {shown.length === 0 ? (
          <div className="flex items-center justify-center rounded-lg border border-dashed border-line-strong px-3 text-xs text-ink-3" style={{ height: NODE_H }}>
            {empty}
          </div>
        ) : (
          <ul className="flex flex-col" style={{ gap: GAP }}>
            {shown.map((id, i) => (
              <li key={id}>
                <DepNode id={id} relativeTo={relativeTo} active={hover === i} onHover={on => setHover(on ? i : undefined)} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {total > CAP && (
        <button type="button" onClick={onAll} className={cn(HIT, 'self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')}>
          {all ? '收起' : `显示全部 ${total} 项`}
        </button>
      )}
    </div>
  );
}

function BowTie({ task, up, down, upDone }: { task: Task; up: EntityId[]; down: EntityId[]; upDone: number }) {
  const [allUp, setAllUp] = useState(false);
  const [allDown, setAllDown] = useState(false);
  const [hUp, setHUp] = useState<number>();
  const [hDown, setHDown] = useState<number>();
  const nUp = allUp ? up.length : Math.min(up.length, CAP);
  const nDown = allDown ? down.length : Math.min(down.length, CAP);
  const height = Math.max(colHeight(nUp), colHeight(nDown), NODE_H);
  return (
    <div className="flex min-w-0 flex-col gap-2 md:flex-row md:items-stretch md:gap-0">
      <Column
        title="验收依赖（它等）"
        ids={up}
        relativeTo={task.id}
        height={height}
        hover={hUp}
        setHover={setHUp}
        all={allUp}
        onAll={() => setAllUp(v => !v)}
        empty="没有验收依赖"
        meter={up.length > 0 ? <Meter ratio={upDone / up.length} tone="good" width="w-12" label={`${upDone}/${up.length} 完成`} /> : undefined}
      />
      <div className="flex flex-col md:pt-[26px]">
        <Connectors from={nUp} to={1} height={height} side="left" hover={hUp} />
      </div>
      <ArrowDown aria-hidden className="mx-auto size-4 text-ink-3 md:hidden" />
      <div className="flex min-w-0 flex-col gap-1.5 md:w-[15rem] md:shrink-0">
        <div className="min-h-5 text-xs text-ink-3">本任务</div>
        <div className="flex flex-col justify-center md:min-h-[var(--col-h)]" style={{ '--col-h': `${height}px` } as CSSProperties}>
          <DepNode id={task.id} relativeTo={task.id} center />
        </div>
      </div>
      <ArrowDown aria-hidden className="mx-auto size-4 text-ink-3 md:hidden" />
      <div className="flex flex-col md:pt-[26px]">
        <Connectors from={1} to={nDown} height={height} side="right" hover={hDown} />
      </div>
      <Column
        title="被依赖（等它）"
        ids={down}
        relativeTo={task.id}
        height={height}
        hover={hDown}
        setHover={setHDown}
        all={allDown}
        onAll={() => setAllDown(v => !v)}
        empty="没有任务等它"
      />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Typed relations

function TypedGroup({ title, rows, project, relativeTo }: { title: string; rows: EdgeRow[]; project: string; relativeTo: EntityId }) {
  const groups = groupByLabel(rows);
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2 text-xs">
        <span className="font-medium text-ink-1">{title}</span>
        <span className="tabular text-ink-3">{rows.length}</span>
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {groups.map((gr, i) => (
          <li key={i} className="flex min-w-0 flex-col gap-1.5 px-3.5 py-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              {gr.rows.map(r => (
                <span key={`${r.other}-${r.via ?? ''}-${r.localKey ?? ''}`} className="inline-flex items-center gap-1">
                  {r.via && !r.localKey && <span className="font-mono text-[11px] text-ink-3">{r.via} →</span>}
                  <StateChip mono id={r.other} size="sm" statusIcon showTitle={gr.rows.length === 1} label={gr.rows.length > 1 ? shortWorkId(r.other, relativeTo) : undefined} />
                  {r.localKey && (
                    <span className="font-mono text-[11px] text-ink-3" title={`对方${r.via ? `的 ${r.via}` : ''}等本任务的 ${r.localKey}`}>
                      {r.via ? `${r.via} ` : ''}→ 本任务 {r.localKey}
                    </span>
                  )}
                </span>
              ))}
              {gr.rows.some(r => r.other.split('/')[0] !== project) && <CrossTag rows={gr.rows} project={project} />}
            </div>
            {gr.label && (
              <div className="min-w-0 text-[12px] leading-relaxed text-ink-2">
                <MarkdownView text={gr.label} inline linkRefs={false} />
                {!gr.structured && <span className="text-[11px] text-ink-3">（文中提及）</span>}
              </div>
            )}
          </li>
        ))}
      </ul>
      {rows.length === 0 && <Muted className="px-3.5 py-2.5">无</Muted>}
    </div>
  );
}

function CrossTag({ rows, project }: { rows: EdgeRow[]; project: string }) {
  const others = [...new Set(rows.map(r => r.other.split('/')[0]).filter(p => p !== project))];
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">
      跨项目
      {others.map(p => (
        <ProjectBadge key={p} project={p} size="sm" />
      ))}
    </span>
  );
}
