// Card faces shared by the canvas nodes and the list mode: version header (title, phase, theme,
// progress, active/blocked counts, tag, markers), checkpoint segment band, frozen and
// repository-only project faces. Faces take the card's change (change layer) for the 新 / 变 badge.

import { Snowflake, Tag as TagIcon } from 'lucide-react';
import { PROJECT } from '@shared/config';
import type { Checkpoint, Phase, StatusCounts } from '@shared/model';
import { PhaseBadge, PhaseIcon } from '@/components/PhaseBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { ProjectStripe } from '@/components/ProjectBadge';
import { StatusIcon } from '@/components/StatusBadge';
import { useAtlas, type Atlas } from '@/data';
import { cn } from '@/lib/cn';
import { dayOf, mdToPlain } from '@/lib/format';
import { checkpointPhase, type StateView } from './asOf';
import { Marker } from './bits';
import { ChangeBadge } from './changeUi';
import type { CardChange } from './changes';
import { milestoneKey, type RoadCard, type Unit } from './model';

export function cardPhase(view: StateView, c: RoadCard): Phase {
  if (c.version) return view.versionPhase(c.version);
  if (c.kind === 'frozen' && c.projectEntity) {
    const p = view.projectPhase(c.projectEntity);
    return p === 'absent' ? 'future' : p;
  }
  return 'future';
}

/** A frozen predecessor that no source names yet on the as-of day (尚未立项). */
export function cardAbsent(view: StateView, c: RoadCard): boolean {
  return c.kind === 'frozen' && !!c.projectEntity && view.projectPhase(c.projectEntity) === 'absent';
}

/** Header block of a version card. */
export function VersionFace({
  card, view, className, dense, change,
}: { card: RoadCard; view: StateView; className?: string; dense?: boolean; change?: CardChange }) {
  const atlas = useAtlas();
  const v = card.version!;
  const phase = view.versionPhase(v);
  const counts = view.versionCounts(v);
  const active = view.activeTasks(v).length;
  const blocked = view.blockedTasks(v).length;
  const tagEntity = v.tag ? atlas.getAs(v.tag, 'tag') : undefined;
  const tag = tagEntity && (!view.asOf || (tagEntity.t && dayOf(tagEntity.t) <= view.asOf)) ? tagEntity : undefined;
  const instantiated = view.versionInstantiated(v);
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="shrink-0 text-[11px] font-medium text-ink-3">{PROJECT[v.project]?.label ?? v.project}</span>
        <span className="min-w-0 truncate text-[15px] font-semibold leading-5 tracking-[-0.01em] text-ink-1">{v.version}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <ChangeBadge change={change} />
          <PhaseBadge phase={phase} size="sm" />
        </span>
      </div>
      <p className={cn('text-[12px] leading-[17px] text-ink-2 [overflow-wrap:anywhere]', dense ? 'line-clamp-3' : 'line-clamp-2 min-h-[34px]')}>
        {mdToPlain(v.theme ?? v.contents) || v.title}
      </p>
      <div className="flex h-[14px] min-w-0 items-center">
        {instantiated && counts ? (
          <ProgressBar counts={counts} size="sm" className="w-full" labelClassName="text-[11px]" />
        ) : instantiated ? (
          <span className="text-[11px] text-ink-3">已实例化，尚无任务</span>
        ) : (
          <span className="text-[11px] text-ink-3">未实例化{v.stages.length ? ` · ${v.stages.join('、')}` : ''}</span>
        )}
      </div>
      <div className="flex h-[18px] min-w-0 items-center gap-1.5 overflow-hidden text-[11px] text-ink-2">
        {active > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1" title="在活动位的任务（下一步）">
            <span aria-hidden className="size-1.5 rounded-full bg-ink-2" />
            活动位 <span className="font-semibold text-ink-1 tabular">{active}</span>
          </span>
        )}
        {blocked > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1" title="阻塞的任务">
            <StatusIcon work="BLOCKED" size={11} />
            阻塞 <span className="font-semibold text-ink-1 tabular">{blocked}</span>
          </span>
        )}
        {tag && (
          <span className="inline-flex min-w-0 items-center gap-1 font-mono text-[10.5px]" title={`标签 ${tag.title}`}>
            <TagIcon className="size-3 shrink-0 text-ink-3" />
            <span className="truncate">{tag.name}</span>
          </span>
        )}
        {card.floating && <Marker title="版本表：次序按前提到达浮动">次序浮动</Marker>}
        {!!card.twoWay?.length && (
          <Marker title={`与 ${card.twoWay.map(id => id.replace('@', ' ')).join('、')} 双向等待：两边各有一部分等对方${card.units.length > 1 && !card.version?.checkpoints.length ? '，因此按里程碑分段' : ''}`}>
            双向等待
          </Marker>
        )}
        {card.illustrative && (
          <Marker title="没有跨项目约束：所在层只是示意" className="ml-auto">
            示意
          </Marker>
        )}
      </div>
    </div>
  );
}

/** Task counts of a milestone segment on the view's day. */
export function milestoneUnitCounts(atlas: Atlas, view: StateView, unit: Unit): StatusCounts | undefined {
  const c: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  for (const id of unit.milestones ?? []) {
    const m = atlas.getAs(id, 'milestone');
    const x = m ? view.milestoneCounts(m) : undefined;
    if (!x) continue;
    c.total += x.total;
    c.complete += x.complete;
    c.inProgress += x.inProgress;
    c.blocked += x.blocked;
    c.planned += x.planned;
  }
  return c.total ? c : undefined;
}

/** Phase of a milestone segment (all its tasks complete → done; any started → active). */
export function milestoneUnitPhase(atlas: Atlas, view: StateView, unit: Unit, versionPhase: Phase): Phase {
  if (versionPhase === 'future') return 'future';
  const c = milestoneUnitCounts(atlas, view, unit);
  if (c && c.complete === c.total) return 'done';
  if (c && c.complete + c.inProgress + c.blocked > 0) return 'active';
  return 'planned';
}

/** A milestone segment of a version split by milestone ("H00 · HIL 首版"). */
export function MilestoneSegmentFace({ unit, view, versionPhase, change }: { unit: Unit; view: StateView; versionPhase: Phase; change?: CardChange }) {
  const atlas = useAtlas();
  const ms = (unit.milestones ?? []).map(id => atlas.getAs(id, 'milestone')).filter(m => !!m);
  const counts = milestoneUnitCounts(atlas, view, unit);
  const phase = milestoneUnitPhase(atlas, view, unit, versionPhase);
  const n = change?.units.get(unit.id) ?? 0;
  return (
    <div className="flex min-w-0 flex-col gap-1" data-milestones={unit.milestones?.join(' ')}>
      <div className="flex min-w-0 items-center gap-1.5">
        <PhaseIcon phase={phase} size={11} />
        <span className="truncate font-mono text-[11px] font-medium text-ink-1">{(unit.milestones ?? []).map(milestoneKey).join('、')}</span>
        <span className="shrink-0 text-[10.5px] text-ink-3" title="这个版本按里程碑分段：各段按跨项目前提分层（没有检查点）">里程碑</span>
        <ChangeBadge change={change} unitCount={n} className="ml-auto" />
        {counts && (
          <span className={cn('shrink-0 text-[11px] text-ink-2 tabular', !n && 'ml-auto')}>
            <span className="font-semibold text-ink-1">{counts.complete}</span>/{counts.total}
          </span>
        )}
      </div>
      {counts && <ProgressBar counts={counts} size="sm" showLabel={false} />}
      <p className="line-clamp-1 text-[11px] leading-4 text-ink-3">{ms.map(m => mdToPlain(m.title)).join('；')}</p>
    </div>
  );
}

/** Short tag of a checkpoint inside its version ("v0.1.0-dev.2"). */
export function SegmentFace({
  cp, view, versionPhase, gate, change,
}: { cp: Checkpoint; view: StateView; versionPhase: Phase; gate: boolean; change?: CardChange }) {
  const counts = view.checkpointCounts(cp);
  const phase = checkpointPhase(view, cp, versionPhase);
  const tagged = view.checkpointTagged(cp);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center gap-1.5">
        <PhaseIcon phase={phase} size={11} />
        <span className="truncate font-mono text-[11px] font-medium text-ink-1">{cp.tag}</span>
        {tagged && <TagIcon className="size-3 shrink-0 text-ink-2" aria-label="已打标签" />}
        {gate && <span className="shrink-0 text-[10.5px] text-ink-3">阶段门</span>}
        <ChangeBadge change={change} unitCount={change?.units.get(cp.id) ?? 0} className="ml-auto" />
        {counts && (
          <span className={cn('shrink-0 text-[11px] text-ink-2 tabular', !change?.units.get(cp.id) && 'ml-auto')}>
            <span className="font-semibold text-ink-1">{counts.complete}</span>/{counts.total}
          </span>
        )}
      </div>
      {counts && <ProgressBar counts={counts} size="sm" showLabel={false} />}
      <p className="line-clamp-1 text-[11px] leading-4 text-ink-3">{mdToPlain(cp.title)}</p>
    </div>
  );
}

export function FrozenFace({ card, view, change }: { card: RoadCard; view: StateView; change?: CardChange }) {
  const p = card.projectEntity!;
  const style = PROJECT[p.project];
  const state = view.projectPhase(p);
  const phase = cardPhase(view, card);
  // Under as-of, before the freeze day: the state of that day, and the freeze still ahead.
  const before = state !== 'frozen';
  const counts = before && state !== 'absent' ? view.projectCounts(p) : undefined;
  const first = state === 'absent' ? view.projectFirstDay(p) : undefined;
  const verb = p.state === 'archived' ? '归档' : '冻结';
  return (
    <div className="flex min-w-0 flex-col gap-1.5" data-phase={state}>
      <div className="flex min-w-0 items-center gap-1.5">
        <Snowflake className="size-3.5 shrink-0 text-ink-3" aria-hidden />
        <span className="min-w-0 truncate text-[14px] font-semibold text-ink-1">{style?.label ?? p.title}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <ChangeBadge change={change} />
          {state === 'absent' ? (
            <Marker title={first ? `来源中最早出现于 ${first}` : undefined}>尚未立项</Marker>
          ) : (
            <PhaseBadge phase={phase} size="sm" />
          )}
        </span>
      </div>
      <p className="line-clamp-1 text-[12px] text-ink-2">{style?.role ?? p.role}</p>
      {counts ? (
        <p className="truncate text-[11px] text-ink-3" data-testid="frozen-counts">
          当日任务 <span className="font-semibold text-ink-1 tabular">{counts.complete}</span>/<span className="tabular">{counts.total}</span> 完成
          {counts.inProgress > 0 && <> · 进行中 <span className="tabular text-ink-2">{counts.inProgress}</span></>}
        </p>
      ) : first ? (
        <p className="truncate text-[11px] text-ink-3">
          来源中最早出现于 <span className="tabular text-ink-2">{first}</span>
        </p>
      ) : (
        !before &&
        p.frozenAt && (
          <p className="truncate text-[11px] text-ink-3">
            {verb}于 <span className="tabular text-ink-2">{p.frozenAt.day}</span>
            {p.frozenAt.ref && <span className="font-mono text-ink-2"> · {p.frozenAt.ref}</span>}
            {p.frozenAt.adr && <span className="text-ink-2"> · {p.frozenAt.adr}</span>}
          </p>
        )
      )}
      {before && p.frozenAt ? (
        <p className="truncate text-[11px] text-ink-3">
          此后 <span className="tabular text-ink-2">{p.frozenAt.day}</span> {verb}
          {p.successor && <>，由 <span className="font-medium text-ink-2">{PROJECT[p.successor]?.label ?? p.successor}</span> 接替</>}
        </p>
      ) : (
        p.successor && (
          <p className="truncate text-[11px] text-ink-3">
            由 <span className="font-medium text-ink-2">{PROJECT[p.successor]?.label ?? p.successor}</span> 接替
          </p>
        )
      )}
    </div>
  );
}

export function RepoFace({ card }: { card: RoadCard }) {
  const p = card.projectEntity!;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 truncate text-[14px] font-semibold text-ink-1">{p.title}</span>
        <Marker className="ml-auto" title="没有计划，所在层只是示意">
          示意
        </Marker>
      </div>
      <p className="line-clamp-1 text-[12px] text-ink-2">{p.role}</p>
      <p className="text-[11px] text-ink-3">只建仓，没有阶段计划（ADR-0029）</p>
    </div>
  );
}

/** The hue stripe on a card's left edge (identity; always next to the text label). */
export function CardStripe({ project }: { project: string }) {
  return <ProjectStripe project={project} className="absolute inset-y-2 left-0 w-[3px] rounded-r-full rounded-l-none" />;
}
