// Summary of a selected card (side panel on desktop, bottom sheet on phones): version state,
// checkpoints, milestones, pairings and prerequisites in both directions with their source
// documents, and links to the version page and the dependency graph. Also frozen projects and
// R stages.

import { ArrowUpRight, ChevronRight, ExternalLink, GitBranch, Network } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PROJECT } from '@shared/config';
import type { Stage, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { PhaseBadge, PhaseIcon } from '@/components/PhaseBadge';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusBadge } from '@/components/StatusBadge';
import { buttonVariants } from '@/components/ui/button';
import { entityHref } from '@/data';
import { cn } from '@/lib/cn';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { graphHref } from '@/views/graph/scope';
import { checkpointPhase } from './asOf';
import { EdgeNumber, Marker, SourceRefLinks } from './bits';
import { cardPhase } from './cards';
import { ChangesBlock } from './changeUi';
import { useRoadmap } from './context';
import { cardName, cardRelations, GROUP_LABEL, unitEntity, unitName, type RoadCard, type RoadEdge } from './model';
import { useFocusStore } from './state';

export function summaryTitle(id: string, ctx: ReturnType<typeof useRoadmap>): string {
  if (id.startsWith('stage:')) {
    const s = ctx.atlas.getAs(id.slice(6), 'stage');
    return s ? `${s.key} ${s.title}` : id;
  }
  const c = ctx.model.cardById.get(id);
  return c ? cardName(c) : id;
}

export function SelectionSummary({ id }: { id: string }) {
  const ctx = useRoadmap();
  if (id.startsWith('stage:')) {
    const s = ctx.atlas.getAs(id.slice(6), 'stage');
    return s ? <StageSummary stage={s} /> : <Missing />;
  }
  const c = ctx.model.cardById.get(id);
  if (!c) return <Missing />;
  return c.version ? <VersionSummary card={c} /> : <ProjectSummary card={c} />;
}

function Missing() {
  return <p className="text-[13px] text-ink-2">当前选项下没有这个条目（可能被隐藏了）。</p>;
}

function Block({ title, children, count, className }: { title: ReactNode; children: ReactNode; count?: number; className?: string }) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-2', className)}>
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
        {title}
        {count !== undefined && <span className="font-normal text-ink-3 tabular">{count}</span>}
      </h3>
      {children}
    </section>
  );
}

function VersionSummary({ card }: { card: RoadCard }) {
  const ctx = useRoadmap();
  const { atlas, view, model } = ctx;
  const v = card.version!;
  const phase = cardPhase(view, card);
  const counts = view.versionCounts(v);
  const rel = cardRelations(model, card.id, ctx.params.groups);
  const active = view.activeTasks(v);
  const blocked = view.blockedTasks(v);
  const inProgress = view.inProgressTasks(v);
  const instantiated = view.versionInstantiated(v);
  const segmented = card.units.length > 1;
  const milestones = v.milestones.map(m => atlas.getAs(m, 'milestone')).filter(m => !!m);
  const checkpoints = v.checkpoints.map(c => atlas.getAs(c, 'checkpoint')).filter(c => !!c);
  const scope = v.scopeItems;

  return (
    <div className="flex min-w-0 flex-col gap-5" data-testid="roadmap-summary">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <ProjectBadge project={v.project} size="sm" withRole />
          <PhaseBadge phase={phase} size="sm" />
          {card.floating && <Marker>次序浮动</Marker>}
          {card.illustrative && <Marker title="没有跨项目约束：所在层只是示意">示意</Marker>}
          <span className="text-[11px] text-ink-3 tabular">
            第 {card.firstRank}
            {card.lastRank !== card.firstRank ? `–${card.lastRank}` : ''} 层
          </span>
        </div>
        {(v.theme || v.contents) && <MarkdownView text={v.theme ?? v.contents ?? ''} inline className="text-[13px] leading-relaxed text-ink-1" />}
        <div className="flex flex-wrap gap-2 pt-1">
          <Link to={entityHref(v.id)} className={buttonVariants({ variant: 'primary', size: 'sm' })} data-testid="summary-open-version">
            <GitBranch />
            版本页
          </Link>
          {instantiated && (
            <Link to={graphHref({ versions: [v.id] })} className={buttonVariants({ variant: 'secondary', size: 'sm' })} data-testid="summary-open-graph">
              <Network />
              依赖图
            </Link>
          )}
          {v.plan && (
            <Link to={entityHref(v.plan)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
              阶段计划
            </Link>
          )}
          {v.statusPage && (
            <Link to={entityHref(v.statusPage)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
              状态页
            </Link>
          )}
        </div>
      </div>

      {instantiated && counts && (
        <Block title="任务进度" count={counts.total}>
          <ProgressBar counts={counts} />
          <ProgressLegend />
          <TaskChips label="活动位" tasks={active} />
          <TaskChips label="进行中" tasks={inProgress} />
          <TaskChips label="阻塞" tasks={blocked} />
          {view.asOf && <p className="text-[11px] text-ink-3">截至 {view.asOf} 的状态；活动位只在最新数据中可知。</p>}
        </Block>
      )}

      <ChangesBlock cardId={card.id} project={v.project} />

      {rel.pairs.length > 0 && (
        <Block title="配对" count={rel.pairs.length}>
          <RelationList edges={rel.pairs} card={card} />
        </Block>
      )}
      <Block title="前提（它等）" count={rel.incoming.length}>
        {rel.incoming.length ? <RelationList edges={rel.incoming} card={card} side="in" grouped={segmented} /> : <Empty>没有跨项目前提。</Empty>}
      </Block>
      <Block title="后续（等它）" count={rel.outgoing.length}>
        {rel.outgoing.length ? <RelationList edges={rel.outgoing} card={card} side="out" grouped={segmented} /> : <Empty>没有等它的跨项目条目。</Empty>}
      </Block>
      {rel.hidden > 0 && (
        <p className="-mt-3 text-[11px] leading-relaxed text-ink-3" data-testid="summary-hidden-edges">
          另有 {rel.hidden} 条连线属于图例中关闭的种类（如「引用」：正文提及，含只在正文中写到的判据级前提，不参与排序）。
        </p>
      )}

      {checkpoints.length > 0 && (
        <Block title="检查点" count={checkpoints.length}>
          <ol className="flex flex-col gap-2">
            {checkpoints.map((cp, i) => {
              const c = view.checkpointCounts(cp);
              const tagged = view.checkpointTagged(cp);
              return (
                <li key={cp.id} className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-line px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <PhaseIcon phase={checkpointPhase(view, cp, phase)} size={12} />
                    <EntityChip id={cp.id} showTitle={false} size="sm" />
                    {i === checkpoints.length - 1 && <span className="text-[11px] text-ink-3">阶段门</span>}
                    <span className="ml-auto shrink-0 text-[11px] text-ink-3">{tagged ? `已打标签 ${cp.tagged?.day ?? ''}` : '未打标签'}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-2"><RichTitle text={cp.title} /></p>
                  {c && <ProgressBar counts={c} size="sm" />}
                  {cp.queueRange && <p className="text-[11px] text-ink-3">队列位次 {cp.queueRange}</p>}
                </li>
              );
            })}
          </ol>
        </Block>
      )}

      {milestones.length > 0 && (
        <Block title="里程碑" count={milestones.length}>
          <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line">
            {milestones.map(m => {
              const work = view.milestoneWork(m);
              return (
                <li key={m.id} className="flex min-w-0 flex-col gap-1.5 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <EntityLink id={m.id} className="min-w-0 truncate text-[13px] no-underline hover:underline">
                      <span className="font-mono text-[12px] text-ink-2">{m.stream}{m.number}</span> <RichTitle text={m.title} />
                    </EntityLink>
                    {work && <StatusBadge work={work} size="sm" className="ml-auto" />}
                  </div>
                  {view.milestoneCounts(m) && <ProgressBar counts={view.milestoneCounts(m)} size="sm" />}
                </li>
              );
            })}
          </ul>
        </Block>
      )}

      {(v.relationsCell || v.gate || (v.contents && v.theme)) && (
        <Block title="版本表原文">
          <dl className="flex flex-col gap-2 text-[13px]">
            {v.contents && v.theme && <Cell label="内容">{v.contents}</Cell>}
            {v.relationsCell && <Cell label="配对与外部前提">{v.relationsCell}</Cell>}
            {v.gate && <Cell label="阶段门">{v.gate}</Cell>}
          </dl>
        </Block>
      )}

      {(v.stages.length > 0 || scope.length > 0) && (
        <Block title="跨项目阶段与目标全集">
          {v.stages.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {v.stages.map(s => (
                <EntityChip key={s} id={s} size="sm" />
              ))}
            </div>
          )}
          {scope.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {scope.slice(0, 14).map(s => (
                <EntityChip key={s} id={s} size="sm" showTitle={false} />
              ))}
              {scope.length > 14 && <span className="text-[11px] text-ink-3">共 {scope.length} 项</span>}
            </div>
          )}
        </Block>
      )}

      <Block title="来源">
        <SourceRefLinks atlas={atlas} src={v.src} />
      </Block>
    </div>
  );
}

function Cell({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[11px] text-ink-3">{label}</dt>
      <dd className="min-w-0 text-ink-1">
        <MarkdownView text={children} inline className="text-[13px] leading-relaxed" />
      </dd>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-xs text-ink-3">{children}</p>;
}

function TaskChips({ label, tasks }: { label: string; tasks: Task[] }) {
  if (!tasks.length) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      <span className="mr-1 text-[11px] text-ink-3">{label}</span>
      {tasks.map(t => (
        <StateChip key={t.id} id={t.id} size="sm" statusIcon />
      ))}
    </div>
  );
}

/** Relation rows, optionally grouped by the checkpoint segment of this card they attach to. */
export function RelationList({ edges, card, side, grouped }: { edges: RoadEdge[]; card: RoadCard; side?: 'in' | 'out'; grouped?: boolean }) {
  const ctx = useRoadmap();
  if (!grouped || !side) return <ul className="flex flex-col gap-2">{edges.map(e => <RelationRow key={e.id} edge={e} card={card} />)}</ul>;
  const bySeg = new Map<string, RoadEdge[]>();
  for (const e of edges) {
    const u = side === 'in' ? e.to : e.from;
    (bySeg.get(u) ?? bySeg.set(u, []).get(u)!).push(e);
  }
  return (
    <div className="flex flex-col gap-3">
      {card.units
        .filter(u => bySeg.has(u))
        .map(u => (
          <div key={u} className="flex flex-col gap-1.5">
            <div className="text-[11px] font-medium text-ink-3">{unitName(ctx.model, u, ctx.atlas)}</div>
            <ul className="flex flex-col gap-2">
              {bySeg.get(u)!.map(e => (
                <RelationRow key={e.id} edge={e} card={card} />
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}

function RelationRow({ edge: e, card }: { edge: RoadEdge; card: RoadCard }) {
  const ctx = useRoadmap();
  const { model, atlas } = ctx;
  const setHover = useFocusStore(s => s.setHover);
  const otherUnit = e.fromCard === card.id ? e.to : e.from;
  const other = unitEntity(model, otherUnit);
  return (
    <li
      className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-line bg-surface px-3 py-2"
      onPointerEnter={() => setHover({ kind: 'edge', id: e.id })}
      onPointerLeave={() => setHover(undefined)}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <EdgeNumber edge={e} />
        <span className="text-xs font-medium text-ink-1">{e.group === 'prereq' || e.group === 'lock' ? GROUP_LABEL[e.group] : e.label}</span>
        <EntityChip id={other} size="sm" label={unitName(model, otherUnit, atlas)} />
        <RankFlag edge={e} />
      </div>
      {(e.group === 'prereq' || e.group === 'lock' || e.group === 'pair') && e.text && (
        <p className="text-xs leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{e.text}</p>
      )}
      <EdgeItems edge={e} />
      <SourceRefLinks atlas={atlas} src={e.src} />
    </li>
  );
}

export function RankFlag({ edge: e }: { edge: RoadEdge }) {
  if (e.dropped) return <span className="text-[11px] text-ink-2" title={e.dropped}>⚠ 已忽略（成环）</span>;
  if (e.group === 'pair') return <span className="text-[11px] text-ink-3">同层</span>;
  if (e.timing) return <span className="text-[11px] text-ink-3" title="只说这一版在对方的哪段时间进行，不是前提">时点，不参与排序</span>;
  if (e.constrains) return <span className="text-[11px] text-ink-3">参与排序</span>;
  return <span className="text-[11px] text-ink-3">不参与排序</span>;
}

/** The task-level relations behind an aggregated edge (expandable). */
export function EdgeItems({ edge: e }: { edge: RoadEdge }) {
  const { atlas } = useRoadmap();
  const [open, setOpen] = useState(false);
  const multi = e.count > 1 || (e.items[0] && (atlas.get(e.items[0].from)?.kind !== 'version' || atlas.get(e.items[0].to)?.kind !== 'version'));
  if (!multi) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="inline-flex w-fit items-center gap-1 rounded text-[11px] text-ink-2 hover:text-ink-1 max-md:min-h-9"
      >
        <ChevronRight className={cn('size-3.5 transition-transform', open && 'rotate-90')} />
        {e.count} 条{e.count > 1 ? `（表格 ${e.structured}，正文 ${e.count - e.structured}）` : ''}：任务级明细
      </button>
      {open && (
        <ul className="flex flex-col gap-2 border-l border-line pl-2.5">
          {e.items.map((it, i) => (
            <li key={`${it.from}>${it.to}#${i}`} className="flex min-w-0 flex-col gap-1">
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                <StateChip id={it.from} size="sm" showTitle={false} statusIcon />
                <span className="text-[11px] text-ink-3">{it.kind === 'handoff' ? '移交给' : it.kind === 'takes-over' ? '承接' : it.kind === 'cross-ref' ? '引用' : '等'}</span>
                <StateChip id={it.to} size="sm" showTitle={false} statusIcon />
                <span className="text-[10.5px] text-ink-3">{it.structured ? '表格' : '正文'}</span>
              </div>
              {it.label && <p className="line-clamp-3 text-[11px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{it.label}</p>}
              <SourceRefLinks atlas={atlas} src={it.src} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProjectSummary({ card }: { card: RoadCard }) {
  const { atlas, model, view } = useRoadmap();
  const p = card.projectEntity!;
  const state = card.kind === 'frozen' ? view.projectPhase(p) : 'future';
  const counts = card.kind === 'frozen' && state !== 'absent' ? view.projectCounts(p) : undefined;
  const first = view.projectFirstDay(p);
  const ahead = !!view.asOf && !!p.frozenAt && view.asOf < p.frozenAt.day;
  const style = PROJECT[p.project];
  const succ = p.successor ? atlas.getAs(p.successor, 'project') : undefined;
  const repoUrl = style?.repo ? `https://github.com/${style.repo.owner}/${style.repo.name}` : undefined;
  const out = model.edges.filter(e => e.fromCard === card.id && e.group === 'seq');
  return (
    <div className="flex min-w-0 flex-col gap-5" data-testid="roadmap-summary">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <ProjectBadge project={p.project} size="sm" />
          {state === 'absent' ? <Marker>尚未立项</Marker> : <PhaseBadge phase={state} size="sm" />}
          {card.illustrative && <Marker>示意</Marker>}
        </div>
        {view.asOf && card.kind === 'frozen' && (
          <p className="text-[11px] leading-relaxed text-ink-3" data-testid="summary-frozen-asof">
            截至 {view.asOf}：
            {state === 'absent'
              ? `来源中还没有这个项目${first ? `（最早出现于 ${first}）` : ''}。`
              : state === 'frozen'
                ? `已${p.state === 'archived' ? '归档' : '冻结'}。`
                : counts
                  ? `尚未${p.state === 'archived' ? '归档' : '冻结'}；任务 ${counts.complete}/${counts.total} 完成，进行中 ${counts.inProgress}，阻塞 ${counts.blocked}。`
                  : `尚未${p.state === 'archived' ? '归档' : '冻结'}。`}
          </p>
        )}
        <p className="text-[13px] leading-relaxed text-ink-1">{style?.role ?? p.role}</p>
        {p.summary && <MarkdownView text={p.summary} inline className="text-[13px] leading-relaxed text-ink-2" />}
        <div className="flex flex-wrap gap-2 pt-1">
          <Link to={entityHref(p.id)} className={buttonVariants({ variant: 'primary', size: 'sm' })}>
            项目页 <ArrowUpRight />
          </Link>
          {repoUrl && (
            <a href={repoUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
              <ExternalLink />
              仓库
            </a>
          )}
        </div>
      </div>
      {p.frozenAt && (
        <Block title={`${p.state === 'archived' ? '归档' : '冻结'}${ahead ? '（在所选日之后）' : ''}`}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px]">
            <dt className="text-ink-3">日期</dt>
            <dd className="tabular">{p.frozenAt.day}</dd>
            {p.frozenAt.ref && (
              <>
                <dt className="text-ink-3">提交</dt>
                <dd className="font-mono text-[12px]">{p.frozenAt.ref}</dd>
              </>
            )}
            {p.frozenAt.adr && (
              <>
                <dt className="text-ink-3">依据</dt>
                <dd>
                  <EntityChip id={p.frozenAt.adr} size="sm" />
                </dd>
              </>
            )}
          </dl>
        </Block>
      )}
      {card.kind === 'frozen' && <ChangesBlock cardId={card.id} project={p.project} />}
      {succ && (
        <Block title="接替">
          <div className="flex flex-wrap items-center gap-1.5">
            <EntityChip id={succ.id} size="sm" />
            {out.map(e => (
              <EntityChip key={e.id} id={unitEntity(model, e.to)} size="sm" showTitle={false} />
            ))}
          </div>
          {out[0]?.text && <p className="text-xs text-ink-2">{out[0].text}</p>}
          {out[0] && <SourceRefLinks atlas={atlas} src={out[0].src} />}
        </Block>
      )}
      <Block title="来源">
        <SourceRefLinks atlas={atlas} src={p.src} />
      </Block>
    </div>
  );
}

function StageSummary({ stage: s }: { stage: Stage }) {
  const { atlas } = useRoadmap();
  return (
    <div className="flex min-w-0 flex-col gap-5" data-testid="roadmap-summary">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge work={s.work} result={s.result} showResult size="sm" />
        </div>
        <MarkdownView text={s.goal} inline className="text-[13px] leading-relaxed text-ink-1" />
        <div className="flex flex-wrap gap-2 pt-1">
          <Link to={entityHref(s.id)} className={buttonVariants({ variant: 'primary', size: 'sm' })}>
            阶段页 <ArrowUpRight />
          </Link>
        </div>
      </div>
      <Block title="承载的版本" count={s.versions.length}>
        <div className="flex flex-wrap gap-1">
          {s.versions.map(v => (
            <EntityChip key={v} id={v} size="sm" />
          ))}
        </div>
      </Block>
      {s.acceptance && (
        <Block title="验收边界">
          <MarkdownView text={s.acceptance} inline className="text-[13px] leading-relaxed text-ink-2" />
        </Block>
      )}
      <Block title="来源">
        <SourceRefLinks atlas={atlas} src={s.src} />
      </Block>
    </div>
  );
}
