// Card faces shared by the canvas nodes and the list mode: version header (title, phase, theme,
// progress, active/blocked counts, tag, markers), checkpoint segment band, frozen and
// repository-only project faces.

import { Snowflake, Tag as TagIcon } from 'lucide-react';
import { PROJECT } from '@shared/config';
import type { Checkpoint, Phase } from '@shared/model';
import { PhaseBadge, PhaseIcon } from '@/components/PhaseBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { ProjectStripe } from '@/components/ProjectBadge';
import { StatusIcon } from '@/components/StatusBadge';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { dayOf, mdToPlain } from '@/lib/format';
import { checkpointPhase, type StateView } from './asOf';
import { Marker } from './bits';
import type { RoadCard } from './model';

export function cardPhase(view: StateView, c: RoadCard): Phase {
  if (c.version) return view.versionPhase(c.version);
  if (c.kind === 'frozen') {
    const day = c.projectEntity?.frozenAt?.day;
    return view.asOf && day && view.asOf < day ? 'active' : 'frozen';
  }
  return 'future';
}

/** Header block of a version card. */
export function VersionFace({ card, view, className, dense }: { card: RoadCard; view: StateView; className?: string; dense?: boolean }) {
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
        <PhaseBadge phase={phase} size="sm" className="ml-auto" />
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
        {card.illustrative && (
          <Marker title="没有跨项目约束：所在层只是示意" className="ml-auto">
            示意
          </Marker>
        )}
      </div>
    </div>
  );
}

/** Short tag of a checkpoint inside its version ("v0.1.0-dev.2"). */
export function SegmentFace({ cp, view, versionPhase, gate }: { cp: Checkpoint; view: StateView; versionPhase: Phase; gate: boolean }) {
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
        {counts && (
          <span className="ml-auto shrink-0 text-[11px] text-ink-2 tabular">
            <span className="font-semibold text-ink-1">{counts.complete}</span>/{counts.total}
          </span>
        )}
      </div>
      {counts && <ProgressBar counts={counts} size="sm" showLabel={false} />}
      <p className="line-clamp-1 text-[11px] leading-4 text-ink-3">{mdToPlain(cp.title)}</p>
    </div>
  );
}

export function FrozenFace({ card, view }: { card: RoadCard; view: StateView }) {
  const p = card.projectEntity!;
  const style = PROJECT[p.project];
  const phase = cardPhase(view, card);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <Snowflake className="size-3.5 shrink-0 text-ink-3" aria-hidden />
        <span className="min-w-0 truncate text-[14px] font-semibold text-ink-1">{style?.label ?? p.title}</span>
        <PhaseBadge phase={phase} size="sm" className="ml-auto" />
      </div>
      <p className="line-clamp-1 text-[12px] text-ink-2">{style?.role ?? p.role}</p>
      {p.frozenAt && (
        <p className="truncate text-[11px] text-ink-3">
          {p.state === 'archived' ? '归档于' : '冻结于'} <span className="tabular text-ink-2">{p.frozenAt.day}</span>
          {p.frozenAt.ref && <span className="font-mono text-ink-2"> · {p.frozenAt.ref}</span>}
          {p.frozenAt.adr && <span className="text-ink-2"> · {p.frozenAt.adr}</span>}
        </p>
      )}
      {p.successor && (
        <p className="truncate text-[11px] text-ink-3">
          由 <span className="font-medium text-ink-2">{PROJECT[p.successor]?.label ?? p.successor}</span> 接替
        </p>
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
