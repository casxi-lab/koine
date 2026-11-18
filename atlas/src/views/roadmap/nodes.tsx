// React Flow node and edge components of the roadmap canvas. Geometry comes from the layout;
// emphasis (hover / selection / search) from the focus store, so a hover re-renders only what
// changes.

import { BaseEdge, EdgeLabelRenderer, Handle, Position, type Edge as FlowEdge, type EdgeProps, type Node, type NodeProps } from '@xyflow/react';
import { Check, Circle, CircleDashed, CircleDot, Snowflake, type LucideIcon } from 'lucide-react';
import { memo } from 'react';
import type { Checkpoint, Phase, StatusCounts } from '@shared/model';
import { PHASE_FRAME } from '@/components/PhaseBadge';
import { countsLabel } from '@/components/ProgressBar';
import { StatusIcon } from '@/components/StatusBadge';
import { cn } from '@/lib/cn';
import { PHASE_LABEL } from '@/lib/labels';
import { EdgeNumber } from './bits';
import { checkpointPhase } from './asOf';
import { cardAbsent, CardStripe, cardPhase, FrozenFace, MilestoneSegmentFace, milestoneUnitCounts, milestoneUnitPhase, RepoFace, SegmentFace, VersionFace } from './cards';
import { changeWords } from './changeUi';
import { hasChange } from './changes';
import { arrowPath, edgeStroke, shortEdgeLabel, useRoadmap } from './context';
import { G, labelRoom } from './geometry';
import { cardName, milestoneKey, unitName, waitText, type RoadCard, type Unit } from './model';
import { periodText } from '@/views/timeline/params';
import { cardDimmed, edgeEmphasis, useFocusStore } from './state';

export type CardNode = Node<{ card: string }, 'card'>;
export type StageNode = Node<{ stage: string }, 'stage'>;
export type RoadFlowEdge = FlowEdge<{ edge: string }, 'road'>;

const HIDDEN_HANDLE = '!pointer-events-none !size-px !min-h-0 !min-w-0 !border-0 !bg-transparent !opacity-0';

function CardNodeView({ data }: NodeProps<CardNode>) {
  const ctx = useRoadmap();
  const { model, layout, view, params } = ctx;
  const id = data.card;
  const card = model.cardById.get(id);
  const box = layout.cards.get(id);
  const dim = useFocusStore(s => cardDimmed(s, id));
  const lit = useFocusStore(s => !!s.focus?.cards.has(id));
  const setHover = useFocusStore(s => s.setHover);
  const releaseHover = useFocusStore(s => s.releaseHover);
  // React Flow may render a node of the previous model once after the options change.
  if (!card || !box) return null;
  const selected = params.sel === id;
  const phase = cardPhase(view, card);
  const absent = cardAbsent(view, card);
  const counts = card.version ? view.versionCounts(card.version) : undefined;
  const layer = ctx.changes?.changes ? ctx.changes : undefined;
  const change = layer?.changes!.cards.get(id);
  // 只看变化: unchanged cards fade like unfocused ones (focus and search still apply on top).
  const quiet = !!layer && params.onlyChanges && !hasChange(change);
  const label = [
    cardName(card),
    absent ? '尚未立项' : PHASE_LABEL[phase],
    counts ? countsLabel(counts) : undefined,
    card.illustrative ? '示意' : undefined,
    layer ? changeWords(change, periodText(layer.params.period)) : undefined,
  ]
    .filter(Boolean)
    .join('，');
  const segmented = box.segments.length > 1;
  const frame = cn(
    'rounded-xl border bg-surface transition-shadow duration-150',
    PHASE_FRAME[phase],
    phase === 'active' && 'border-good/60',
    lit && !selected && 'shadow-pop',
    selected && 'shadow-pop ring-2 ring-ink-1 ring-offset-2 ring-offset-plane',
  );
  const split = box.blocks.length > 1;

  // Dimming is instant, never a transition: an opacity transition gives the cards compositing
  // layers while it runs, and WebKit then gives each long cross-project edge painted above them a
  // layer of its own at its full extent × zoom × pixel ratio² (see e2e/canvas-layers.spec.ts).
  return (
    <div
      className={cn(
        'group/card relative h-full w-full',
        !split && frame,
        dim || quiet ? 'opacity-[0.28]' : absent ? 'opacity-60' : 'opacity-100',
      )}
      data-card={id}
      data-rank={card.firstRank}
      data-dim={dim ? '1' : undefined}
      data-quiet={quiet ? '1' : undefined}
      data-changed={hasChange(change) ? '1' : undefined}
      data-blocks={split ? box.blocks.length : undefined}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} className={HIDDEN_HANDLE} />
      <Handle type="source" position={Position.Right} isConnectable={false} className={HIDDEN_HANDLE} />
      {split ? (
        // A card whose segments skip ranks: one framed block per run of segments, joined by a
        // dashed spine that says what the next block waits on.
        box.blocks.map((b, i) => (
          <div key={i} aria-hidden className={cn('pointer-events-none absolute inset-x-0', frame)} style={{ top: b.top - box.y, height: b.bottom - b.top }} data-block={i}>
            <CardStripe project={card.project} />
          </div>
        ))
      ) : (
        <CardStripe project={card.project} />
      )}
      {box.segments.map(s => (s.gap ? <GapSpine key={`gap:${s.unit}`} cardId={id} unit={s.unit} top={s.gap.top - box.y} height={s.gap.bottom - s.gap.top} /> : null))}
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        className="nodrag absolute inset-0 z-10 cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ink-1 focus-visible:ring-offset-2 focus-visible:ring-offset-plane"
        onClick={() => ctx.select(selected ? undefined : id)}
        onPointerEnter={e => e.pointerType === 'mouse' && setHover({ kind: 'card', id })}
        onPointerLeave={() => setHover(undefined)}
        onFocus={e => {
          setHover({ kind: 'card', id });
          // Pan only for keyboard focus: a pointer press must not move the card under the pointer.
          if (e.currentTarget.matches(':focus-visible')) ctx.reveal?.(id);
        }}
        // Only this card's hover: pressing an edge badge blurs the card after the badge took the
        // hover, and clearing it then hid the badge's label under the pointer (the click was lost).
        onBlur={() => releaseHover({ kind: 'card', id })}
        data-testid="roadmap-card"
      />
      <div className="pointer-events-none relative h-full">
        <div className={cn('rm-near px-3 pb-2 pl-3.5 pt-2.5', segmented && 'pb-0')}>
          {card.kind === 'version' && <VersionFace card={card} view={view} change={change} />}
          {card.kind === 'frozen' && <FrozenFace card={card} view={view} change={change} />}
          {card.kind === 'repo' && <RepoFace card={card} />}
        </div>
        <FarHead card={card} phase={phase} counts={counts} absent={absent} height={segmented ? box.segments[0].top - box.y : box.h} />
        {segmented &&
          box.segments.map((s, i) => {
            const unit = model.units.get(s.unit)!;
            const cp = unit.checkpoint ? ctx.atlas.getAs(unit.checkpoint, 'checkpoint') : undefined;
            if (!cp && !unit.milestones) return null;
            const blockStart = i > 0 && !!box.segments[i - 1].gap;
            return (
              <div
                key={s.unit}
                className={cn('absolute inset-x-0 px-3 pl-3.5', !blockStart && 'border-t border-line')}
                style={{ top: s.top - box.y, height: s.bottom - s.top, paddingTop: i === 0 ? 7 : blockStart ? 9 : G.ROW_GAP / 2 + 3 }}
                data-unit={s.unit}
                data-rank={unit.rank}
              >
                <div className="rm-near">
                  {cp ? (
                    <SegmentFace cp={cp} view={view} versionPhase={phase} gate={i === box.segments.length - 1} change={change} />
                  ) : (
                    <MilestoneSegmentFace unit={unit} view={view} versionPhase={phase} change={change} />
                  )}
                </div>
                <FarSegment unit={unit} cp={cp} phase={phase} />
              </div>
            );
          })}
      </div>
    </div>
  );
}

/** Between two blocks of a card: a dashed spine and what the next block waits on. */
function GapSpine({ cardId, unit, top, height }: { cardId: string; unit: string; top: number; height: number }) {
  const { model, atlas } = useRoadmap();
  const card = model.cardById.get(cardId)!;
  const next = model.units.get(card.units[card.units.indexOf(unit) + 1]);
  const held = (next?.heldBy ?? []).filter(e => e.cross);
  const what = next?.milestones ? next.milestones.map(milestoneKey).join('、') : next ? unitName(model, next.id, atlas).split(' · ').pop() : '';
  const text = held.length ? `${what} ${held.map(e => waitText(model, atlas, e)).join('；')}` : `${what} 排在之后（版本内的先后）`;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 flex flex-col items-center" style={{ top, height }} data-testid="roadmap-gap" data-next={next?.id}>
      <span className="w-0 flex-1 border-l-2 border-dashed border-line-strong" />
      <span className="rm-near my-1 max-w-[200px] rounded-md border border-dashed border-line-strong bg-surface/95 px-2 py-1 text-center text-[10.5px] leading-snug text-ink-2 shadow-sm">
        {text}
      </span>
      <span className="w-0 flex-1 border-l-2 border-dashed border-line-strong" />
    </div>
  );
}

/** Compact face for far zoom levels (semantic zoom, .rm-zfar): version and phase in large type. */
function FarHead({ card, phase, counts, absent, height }: { card: RoadCard; phase: Phase; counts?: StatusCounts; absent: boolean; height: number }) {
  const name = card.version ? card.version.version : cardName(card);
  return (
    <div className="rm-far absolute inset-x-0 top-0 hidden flex-col justify-center gap-1.5 px-3 pl-4" style={{ height }} aria-hidden>
      <div className="flex min-w-0 items-center gap-2">
        <FarIcon phase={card.kind === 'frozen' ? 'frozen' : phase} />
        <span className="rm-far-title min-w-0 truncate font-semibold leading-none tracking-[-0.02em] text-ink-1">{name}</span>
      </div>
      {absent ? (
        <span className="rm-far-sub text-ink-3">尚未立项</span>
      ) : counts && card.kind === 'version' ? (
        <span className="rm-far-sub tabular text-ink-2">
          {counts.complete}/{counts.total}
        </span>
      ) : (
        <span className="rm-far-sub text-ink-3">{PHASE_LABEL[phase]}</span>
      )}
    </div>
  );
}

const FAR_ICON: Record<Phase, LucideIcon> = { done: Check, active: CircleDot, planned: Circle, future: CircleDashed, frozen: Snowflake };
const FAR_COLOR: Record<Phase, string> = {
  done: 'var(--st-good)', active: 'var(--st-good)', planned: 'var(--ink-3)', future: 'var(--ink-3)', frozen: 'var(--ink-3)',
};

/** Phase icon sized by CSS (it grows with the compact text). */
function FarIcon({ phase }: { phase: Phase }) {
  const Icon = FAR_ICON[phase];
  return <Icon aria-hidden className="rm-far-icon shrink-0" style={{ color: FAR_COLOR[phase] }} strokeWidth={phase === 'done' ? 3 : 2.25} />;
}

function FarSegment({ unit, cp, phase }: { unit: Unit; cp?: Checkpoint; phase: Phase }) {
  const { view, atlas } = useRoadmap();
  // "dev.2" for a dev checkpoint, "0.1.0" for the release (the lane and the card say which version).
  const name = cp ? cp.tag.replace(/^v\d+\.\d+\.\d+-/, '').replace(/^v/, '') : (unit.milestones ?? []).map(milestoneKey).join('、');
  const counts = cp ? view.checkpointCounts(cp) : milestoneUnitCounts(atlas, view, unit);
  const p = cp ? checkpointPhase(view, cp, phase) : milestoneUnitPhase(atlas, view, unit, phase);
  return (
    <div className="rm-far absolute inset-x-0 top-0 hidden items-center gap-2 px-3 pl-4" style={{ height: '100%' }} aria-hidden>
      <FarIcon phase={p} />
      <span className="rm-far-seg min-w-0 truncate font-mono font-semibold leading-none text-ink-1" title={counts ? `${counts.complete}/${counts.total}` : undefined}>
        {name}
      </span>
    </div>
  );
}

function StageNodeView({ data }: NodeProps<StageNode>) {
  const ctx = useRoadmap();
  const box = ctx.layout.stages.find(s => s.stageId === data.stage);
  const stage = ctx.atlas.getAs(data.stage, 'stage');
  const setHover = useFocusStore(s => s.setHover);
  const dim = useFocusStore(s => !!s.focus && !!box && !box.spans.some(sp => s.focus!.cards.has(sp.card)));
  if (!stage || !box) return null;
  const h = box.bottom - box.top;
  const chipH = 50;
  return (
    // Instant dimming, as for cards (no opacity transition under the edges).
    <div className={cn('relative h-full w-full', dim && 'opacity-30')} style={{ pointerEvents: 'none' }}>
      <span aria-hidden className="absolute left-1/2 w-px -translate-x-1/2 bg-line-strong" style={{ top: chipH + 4, height: Math.max(h - chipH - 4, 0) }} />
      {box.spans.map(sp => {
        const top = Math.max(sp.top - box.top, chipH + 4);
        return (
          <span
            key={sp.card}
            aria-hidden
            className="absolute left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink-3/70"
            style={{ top, height: Math.max(sp.bottom - box.top - top, 6) }}
          />
        );
      })}
      <button
        type="button"
        className="nodrag absolute left-1/2 top-0 flex w-[22px] -translate-x-1/2 flex-col items-center gap-1 rounded-md border border-line bg-surface py-1.5 font-mono text-[10px] font-semibold leading-none text-ink-1 shadow-sm outline-none hover:border-line-strong focus-visible:ring-2 focus-visible:ring-ink-1"
        style={{ pointerEvents: 'auto', height: chipH }}
        title={`${stage.key} ${stage.title}`}
        aria-label={`跨项目阶段 ${stage.key} ${stage.title}`}
        onClick={() => ctx.select(`stage:${stage.id}`)}
        onPointerEnter={() => setHover({ kind: 'card', id: `stage:${stage.id}` })}
        onPointerLeave={() => setHover(undefined)}
        data-testid="roadmap-stage"
      >
        <StatusIcon work={stage.work} size={10} />
        <span className="[writing-mode:vertical-rl]">{stage.key}</span>
      </button>
    </div>
  );
}

export const nodeTypes = { card: memo(CardNodeView), stage: memo(StageNodeView) };

// ------------------------------------------------------------------------------------------------

function RoadEdgeView({ id }: EdgeProps<RoadFlowEdge>) {
  const ctx = useRoadmap();
  const e = ctx.model.edgeById.get(id);
  const route = ctx.layout.routes.get(id);
  const emph = useFocusStore(s => (e ? edgeEmphasis(s, id, e.fromCard, e.toCard) : 'none'));
  const hovered = useFocusStore(s => s.hover?.kind === 'edge' && s.hover.id === id);
  const setHover = useFocusStore(s => s.setHover);
  if (!e || !route || !route.d) return null;
  const st = edgeStroke(e);
  const pinned = ctx.params.edge === id;
  const hl = emph === 'hl' || pinned;
  const opacity = emph === 'dim' && !pinned ? 0.1 : hl ? 1 : st.opacity;
  const color = hl ? 'var(--ink-1)' : st.color;
  const width = hl ? st.width + 0.6 : st.width;
  const showBadge = e.cross && e.number !== undefined;
  const flows = hl && e.group !== 'pair' && e.group !== 'seq';
  // The tap dot (touch screens) may fill the free run around the label, never reaching a card.
  const tapRoom = showBadge ? undefined : labelRoom(route);
  return (
    <>
      <BaseEdge
        id={id}
        path={route.d}
        interactionWidth={16}
        style={{ stroke: color, strokeOpacity: opacity, strokeWidth: width, strokeDasharray: st.dash, strokeLinecap: 'round', transition: 'stroke-opacity 150ms, stroke-width 150ms' }}
      />
      {flows && <path d={route.d} className="rm-march" fill="none" stroke="var(--plane)" strokeWidth={Math.max(width - 0.5, 1)} strokeDasharray="2 12" strokeLinecap="round" />}
      {route.head && <path d={arrowPath(route.head, e.group === 'seq' ? 6 : 7.5)} fill={color} fillOpacity={opacity} style={{ transition: 'fill-opacity 150ms' }} />}
      {/* Generous transparent hit area (BaseEdge's interaction path does not carry our handlers).
          Its pointer-events come from roadmap.css: 'stroke' for a mouse, none on touch screens, so
          a pan or pinch that starts on an edge moves the canvas (React Flow marks edges nopan). */}
      <path
        d={route.d}
        fill="none"
        stroke="transparent"
        strokeWidth={14}
        className="cursor-pointer"
        onPointerEnter={() => setHover({ kind: 'edge', id })}
        onPointerLeave={() => setHover(undefined)}
        onClick={() => ctx.showEdges(true, id)}
        data-edge={id}
      />
      {!showBadge && (
        // Touch screens: the hit paths take no touches (pans and pinches go through to the canvas),
        // so an edge without a number badge (a version sequence inside a lane) gets a tappable dot
        // at its label point. Not `nopan`, like the badges: a pan may start on it. Hidden for mouse
        // pointers (roadmap.css), which click the path itself.
        <EdgeLabelRenderer>
          <button
            type="button"
            className={cn('rm-edge-tap nodrag', emph === 'dim' && !pinned && 'opacity-30')}
            style={{
              transform: `translate(-50%, -50%) translate(${route.label.x}px, ${route.label.y}px)`,
              zIndex: hl ? 2 : 1,
              maxHeight: tapRoom,
            }}
            onClick={() => ctx.showEdges(true, id)}
            aria-label={`连线：${unitName(ctx.model, e.from, ctx.atlas)} → ${unitName(ctx.model, e.to, ctx.atlas)}`}
            tabIndex={-1}
            data-testid="roadmap-edge-tap"
            data-edge-tap={id}
          >
            <span aria-hidden className="rm-edge-tap-dot" style={{ borderColor: color }} />
          </button>
        </EdgeLabelRenderer>
      )}
      {showBadge && (
        <EdgeLabelRenderer>
          <button
            type="button"
            className={cn(
              'nodrag absolute flex items-center gap-1 rounded-full outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ink-1',
              emph === 'dim' && !pinned && 'opacity-15',
            )}
            style={{ transform: `translate(-50%, -50%) translate(${route.label.x}px, ${route.label.y}px)`, pointerEvents: 'all', zIndex: hl ? 2 : 1 }}
            onPointerEnter={() => setHover({ kind: 'edge', id })}
            onPointerLeave={() => setHover(undefined)}
            onClick={() => ctx.showEdges(true, id)}
            aria-label={`连线 ${e.number}：${e.label}`}
            tabIndex={-1}
            data-testid="roadmap-edge-badge"
          >
            <EdgeNumber edge={e} className={cn(hl && 'border-ink-1')} />
            {(hl || hovered || e.group === 'pair') && (
              <span className="whitespace-nowrap rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10.5px] font-medium leading-none text-ink-1 shadow-sm">
                {shortEdgeLabel(e)}
              </span>
            )}
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const edgeTypes = { road: memo(RoadEdgeView) };

/** Lane colour for the minimap (neutral: the minimap is a position aid, lanes give identity). */
export const minimapColor = (n: Node) => (n.type === 'stage' ? 'transparent' : 'var(--line-strong)');
