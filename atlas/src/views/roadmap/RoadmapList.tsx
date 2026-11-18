// List mode (default on phones): one section per rank, each with the cards (or checkpoint
// segments) on that rank, their lane label, and their cross-project edges as chips.

import { motion } from 'motion/react';
import { useMemo } from 'react';
import { EntityChip } from '@/components/EntityChip';
import { ProjectBadge } from '@/components/ProjectBadge';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/cn';
import { EdgeNumber, Marker } from './bits';
import { CardStripe, FrozenFace, MilestoneSegmentFace, RepoFace, SegmentFace, VersionFace, cardAbsent, cardPhase } from './cards';
import { changeBreakdown } from './changeUi';
import { hasChange } from './changes';
import { shortEdgeLabel, useRoadmap } from './context';
import { unitName, type RoadCard, type RoadEdge, type Unit } from './model';
import { useFocusStore } from './state';
import { PHASE_FRAME } from '@/components/PhaseBadge';

export function RoadmapList() {
  const ctx = useRoadmap();
  const { model, params } = ctx;
  const matches = useFocusStore(s => s.matches);
  const sections = useMemo(() => {
    const out: { rank: number; units: Unit[] }[] = [];
    for (let r = 0; r < model.rankCount; r++) out.push({ rank: r, units: [] });
    for (const u of model.units.values()) out[u.rank]?.units.push(u);
    for (const s of out) {
      s.units.sort((a, b) => {
        const ca = model.cardById.get(a.card)!;
        const cb = model.cardById.get(b.card)!;
        return ca.lane - cb.lane || ca.order - cb.order || a.index - b.index;
      });
    }
    return out;
  }, [model]);
  const edgesOf = useMemo(() => {
    const m = new Map<string, RoadEdge[]>();
    for (const e of model.edges) {
      if (!e.cross || !params.groups.has(e.group)) continue;
      for (const u of [e.from, e.to]) (m.get(u) ?? m.set(u, []).get(u)!).push(e);
    }
    return m;
  }, [model, params.groups]);

  // 只看变化 hides the cards without changes in the period (once the timeline is loaded).
  const changed = ctx.changes?.changes && params.onlyChanges ? ctx.changes.changes.cards : undefined;
  const shown = sections
    .map(s => ({
      ...s,
      units: s.units.filter(u => (!matches || matches.has(u.card)) && (!changed || hasChange(changed.get(u.card)))),
    }))
    .filter(s => s.units.length > 0);

  if (!shown.length) return <EmptyState title={changed ? '这一时段没有变化的版本' : '没有符合搜索的版本'} />;

  return (
    <div className="flex min-w-0 flex-col gap-6" data-testid="roadmap-list">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-3">
        <span>← 前提（它等）</span>
        <span>→ 后续（等它）</span>
        <span>↔ 配对（同层）</span>
        <span>编号与画布、连线表一致</span>
        <span>「示意」：没有跨项目约束，所在层只是示意</span>
      </p>
      {shown.map(s => {
        const stages = model.stages.filter(t => t.spans.some(([a, b]) => a <= s.rank && s.rank <= b));
        return (
          <section key={s.rank} className="flex min-w-0 flex-col gap-2.5" aria-labelledby={`rank-${s.rank}`} data-rank-section={s.rank}>
            <div className="sticky top-[var(--nav-h)] z-[2] -mx-1 flex min-w-0 items-center gap-2 bg-plane/90 px-1 py-1.5 backdrop-blur-md">
              <h2 id={`rank-${s.rank}`} className="shrink-0 text-[13px] font-semibold text-ink-1">
                {s.rank === 0 && s.units.every(u => model.cardById.get(u.card)?.kind === 'frozen') ? '冻结来源' : `第 ${s.rank} 层`}
              </h2>
              <span className="text-[11px] text-ink-3 tabular">{s.units.length}</span>
              <div className="ml-auto flex min-w-0 flex-wrap justify-end gap-1">
                {stages.map(t => (
                  <EntityChip key={t.stage.id} id={t.stage.id} size="sm" showTitle={false} preview={false} />
                ))}
              </div>
            </div>
            <ul className="grid min-w-0 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
              {s.units.map((u, i) => (
                <motion.li
                  key={u.id}
                  className="min-w-0"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(i * 0.02, 0.16) }}
                >
                  <ListCard unit={u} card={model.cardById.get(u.card)!} edges={edgesOf.get(u.id) ?? []} />
                </motion.li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ListCard({ unit, card, edges }: { unit: Unit; card: RoadCard; edges: RoadEdge[] }) {
  const ctx = useRoadmap();
  const { view, atlas, model, params } = ctx;
  const phase = cardPhase(view, card);
  const segmented = card.units.length > 1;
  const first = unit.index === 0;
  const cp = segmented && unit.checkpoint ? atlas.getAs(unit.checkpoint, 'checkpoint') : undefined;
  const selected = params.sel === card.id;
  const change = ctx.changes?.changes?.cards.get(card.id);
  const sorted = [...edges].sort((a, b) => dirOrder(a, unit.id) - dirOrder(b, unit.id) || (a.number ?? 0) - (b.number ?? 0));
  return (
    <div
      className={cn(
        'relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-surface',
        PHASE_FRAME[phase],
        cardAbsent(view, card) && 'opacity-60',
        selected && 'ring-2 ring-ink-1 ring-offset-2 ring-offset-plane',
      )}
      data-card={card.id}
      data-unit={unit.id}
    >
      <CardStripe project={card.project} />
      <button
        type="button"
        onClick={() => ctx.select(card.id)}
        className="flex min-h-11 min-w-0 flex-col gap-2 px-3.5 py-3 text-left outline-none transition-colors hover:bg-wash focus-visible:bg-wash"
        data-testid="roadmap-list-card"
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {card.kind === 'frozen' && card.projectEntity?.successor ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">
              <ProjectBadge project={card.projectEntity.successor} size="sm" />
              泳道顶层
            </span>
          ) : (
            <ProjectBadge project={card.project} size="sm" />
          )}
          {segmented && (
            <span className="text-[11px] text-ink-3">
              {unit.milestones ? '里程碑段' : '检查点'} {unit.index + 1}/{card.units.length}
            </span>
          )}
          {segmented && !first && (
            <Marker className="ml-auto" title={`同一版本的上一段在第 ${model.units.get(card.units[unit.index - 1])?.rank} 层`}>
              接第 {model.units.get(card.units[unit.index - 1])?.rank} 层
            </Marker>
          )}
        </div>
        {(first || !segmented) && card.kind === 'version' && <VersionFace card={card} view={view} dense change={change} />}
        {card.kind === 'frozen' && <FrozenFace card={card} view={view} change={change} />}
        {card.kind === 'repo' && <RepoFace card={card} />}
        {segmented && !first && <div className="text-[13px] font-semibold text-ink-1">{card.version?.title}</div>}
        {cp && (
          <div className={cn('rounded-lg border border-line px-2.5 py-2', first && 'mt-0.5')}>
            <SegmentFace cp={cp} view={view} versionPhase={phase} gate={unit.index === card.units.length - 1} change={change} />
          </div>
        )}
        {segmented && unit.milestones && (
          <div className={cn('rounded-lg border border-line px-2.5 py-2', first && 'mt-0.5')}>
            <MilestoneSegmentFace unit={unit} view={view} versionPhase={phase} change={change} />
          </div>
        )}
        {(first || !segmented) && hasChange(change) && (
          <p className="line-clamp-2 text-[11px] leading-relaxed text-ink-3" data-testid="list-change-note">
            {change!.isNew && '新实例化 · '}
            {changeBreakdown(change!)}
          </p>
        )}
      </button>
      {sorted.length > 0 && (
        <div className="flex min-w-0 flex-wrap gap-1.5 border-t border-line px-3 py-2.5">
          {sorted.map(e => {
            const other = e.from === unit.id ? e.to : e.from;
            const arrow = e.group === 'pair' ? '↔' : e.to === unit.id ? '←' : '→';
            const otherCard = model.units.get(other)?.card;
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => otherCard && ctx.select(otherCard)}
                className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-md border border-line bg-wash px-1.5 text-[11px] text-ink-1 transition-colors hover:border-line-strong max-md:min-h-11"
                title={e.text ?? e.label}
                data-testid="roadmap-edge-chip"
              >
                <EdgeNumber edge={e} />
                <span aria-hidden className="text-ink-3">{arrow}</span>
                <span className="min-w-0 truncate">{unitName(model, other, atlas)}</span>
                <span className="shrink-0 text-ink-3">{shortEdgeLabel(e)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function dirOrder(e: RoadEdge, unit: string) {
  if (e.group === 'pair') return 0;
  return e.to === unit ? 1 : 2;
}
