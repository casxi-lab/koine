// Relation neighbourhood of one ADR as a bow-tie: ADRs that point at it on the left, the ADR in
// the middle, the ADRs it points at on the right (one column, top / middle / bottom, on phones).
// Edges are neutral ink; the line style carries how strongly the relation changes its target
// (solid heavy = 改变, solid thin = 补充, dashed = 背景), arrows point at the ADR acted on, and
// each edge is direct-labelled with its verbs next to the neighbour (on phones: one column with a
// spine and elbows, the verbs inside the nodes). Hover or focus a node to
// isolate its edges and read the clauses; click opens that ADR. The relation list below the graph
// is its table view.

import { Replace } from 'lucide-react';
import { motion } from 'motion/react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Adr, AdrRelation, EntityId } from '@shared/model';
import { EntityPreview } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { useCanHover } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import { projectLabel } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { RELATION, WEIGHT_LABEL, type RelationWeight } from '../labels';
import { neighbourhood, relationsAmong, strongest, verbs, type Neighbour } from './model';

const NODE_H = 56;
const ROW_GAP = 14;
const PAD = 14;

interface Box { x: number; y: number; w: number; h: number }
interface PlacedNode { id: EntityId; box: Box; side: 'left' | 'right' | 'center'; n?: Neighbour; caption?: string }
interface PlacedHead { text: string; x: number; y: number }
interface PlacedEdge { key: string; d: string; weight: RelationWeight; neighbour: EntityId; arrowStart: boolean; arrowEnd: boolean; label: string; lx: number; ly: number; anchor: 'start' | 'middle' | 'end'; second?: boolean }

const STROKE: Record<RelationWeight, { w: number; dash?: string; color: string }> = {
  changes: { w: 2, color: 'var(--ink-2)' },
  adds: { w: 1.25, color: 'var(--ink-3)' },
  context: { w: 1.25, dash: '4 3', color: 'var(--ink-3)' },
};

function shortLabel(vs: string[]): string {
  return vs.length <= 2 ? vs.join(' · ') : `${vs.slice(0, 2).join(' · ')} +${vs.length - 2}`;
}

function layout(width: number, center: Adr, ns: Neighbour[], among: AdrRelation[]): { nodes: PlacedNode[]; edges: PlacedEdge[]; height: number; vertical: boolean; heads?: PlacedHead[] } {
  const right = ns.filter(n => n.out.length > 0);
  const left = ns.filter(n => n.out.length === 0);
  const vertical = width < 640;
  const nodes: PlacedNode[] = [];
  const edges: PlacedEdge[] = [];

  if (!vertical) {
    const colW = Math.min(244, Math.max(150, (width - 2 * PAD - 2 * 110) / 3));
    const gap = (width - 2 * PAD - 3 * colW) / 2;
    const colH = (k: number) => (k === 0 ? 0 : k * NODE_H + (k - 1) * ROW_GAP);
    const inner = Math.max(colH(left.length), colH(right.length), NODE_H);
    const height = inner + 2 * PAD + 8;
    const cx = PAD + colW + gap;
    const cBox = { x: cx, y: PAD + 4 + inner / 2 - NODE_H / 2, w: colW, h: NODE_H };
    nodes.push({ id: center.id, box: cBox, side: 'center' });
    const place = (list: Neighbour[], x: number, side: 'left' | 'right') => {
      const top = PAD + 4 + (inner - colH(list.length)) / 2;
      list.forEach((n, i) => nodes.push({ id: n.id, box: { x, y: top + i * (NODE_H + ROW_GAP), w: colW, h: NODE_H }, side, n }));
    };
    place(left, PAD, 'left');
    place(right, cx + colW + gap, 'right');
    const attach = (i: number, k: number) => cBox.y + 10 + ((NODE_H - 20) * (i + 0.5)) / Math.max(k, 1);
    nodes.forEach(p => {
      if (!p.n) return;
      const yN = p.box.y + NODE_H / 2;
      const list = p.side === 'left' ? left : right;
      const i = list.findIndex(n => n.id === p.id);
      const yC = attach(i, list.length);
      const rels = [...p.n.out, ...p.n.in];
      const weight = strongest(rels);
      if (p.side === 'right') {
        const x1 = cBox.x + cBox.w;
        const x2 = p.box.x;
        const dx = (x2 - x1) / 2;
        const label = shortLabel([...verbs(p.n.out, 'out'), ...(p.n.in.length ? verbs(p.n.in, 'in') : [])]);
        edges.push({
          key: `e-${p.id}`, d: `M${x1},${yC} C${x1 + dx},${yC} ${x2 - dx},${yN} ${x2 - 2},${yN}`, weight, neighbour: p.id,
          arrowEnd: true, arrowStart: p.n.in.length > 0, label, lx: x2 - 10, ly: yN - 11, anchor: 'end',
        });
      } else {
        const x1 = p.box.x + p.box.w;
        const x2 = cBox.x;
        const dx = (x2 - x1) / 2;
        edges.push({
          key: `e-${p.id}`, d: `M${x1},${yN} C${x1 + dx},${yN} ${x2 - dx},${yC} ${x2 - 2},${yC}`, weight, neighbour: p.id,
          arrowEnd: true, arrowStart: false, label: shortLabel(verbs(p.n.in, 'out')), lx: x1 + 8, ly: yN - 11, anchor: 'start',
        });
      }
    });
    // Second-degree relations among the neighbours: arcs outside the columns or behind the middle.
    const at = new Map(nodes.map(p => [p.id, p]));
    for (const r of among) {
      const a = at.get(r.from);
      const b = at.get(r.to);
      if (!a || !b || a.side === 'center' || b.side === 'center') continue;
      const ya = a.box.y + NODE_H / 2;
      const yb = b.box.y + NODE_H / 2;
      let d: string;
      if (a.side === b.side) {
        const x = a.side === 'left' ? a.box.x : a.box.x + a.box.w;
        const bulge = (a.side === 'left' ? -1 : 1) * Math.min(42, 14 + Math.abs(yb - ya) / 5);
        d = `M${x},${ya} C${x + bulge},${ya} ${x + bulge},${yb} ${x + (bulge > 0 ? 2 : -2)},${yb}`;
      } else {
        const [l, rr] = a.side === 'left' ? [a, b] : [b, a];
        const x1 = l.box.x + l.box.w;
        const x2 = rr.box.x;
        const y1 = l.box.y + NODE_H / 2;
        const y2 = rr.box.y + NODE_H / 2;
        const below = Math.max(y1, y2, cBox.y + NODE_H) + 26;
        d = `M${x1},${y1} C${x1 + 60},${below} ${x2 - 60},${below} ${x2},${y2}`;
      }
      edges.push({ key: `s-${r.from}-${r.to}-${r.type}`, d, weight: RELATION[r.type]?.weight ?? 'context', neighbour: '', arrowEnd: true, arrowStart: false, label: '', lx: 0, ly: 0, anchor: 'middle', second: true });
    }
    return { nodes, edges, height, vertical };
  }

  // Phones: one column. ADRs pointing at this one on top, joined by a spine that ends in an arrow
  // on the ADR; the ADR; then the ADRs it points at, each reached by an elbow from the spine with
  // the arrow on the neighbour. Verbs ride inside the nodes (no room for edge labels).
  const SPINE = PAD + 14;
  const NX = PAD + 34;
  const nw = width - NX - PAD;
  const HEAD = 22;
  let y = PAD;
  const heads: PlacedHead[] = [];
  const column = (list: Neighbour[], side: 'left' | 'right') => {
    const out: PlacedNode[] = [];
    list.forEach(n => {
      const verbsOf = side === 'left' ? verbs(n.in, 'out') : [...verbs(n.out, 'out'), ...(n.in.length ? verbs(n.in, 'in') : [])];
      out.push({ id: n.id, box: { x: NX, y, w: nw, h: NODE_H }, side, n, caption: shortLabel(verbsOf) });
      y += NODE_H + ROW_GAP;
    });
    return out;
  };
  let inbound: PlacedNode[] = [];
  if (left.length) {
    heads.push({ text: '指向本 ADR', x: NX, y });
    y += HEAD;
    inbound = column(left, 'left');
    y += 8;
  }
  const cBox = { x: PAD, y, w: width - 2 * PAD, h: NODE_H };
  y += NODE_H + ROW_GAP + 8;
  let outbound: PlacedNode[] = [];
  if (right.length) {
    heads.push({ text: '本 ADR 指向', x: NX, y });
    y += HEAD;
    outbound = column(right, 'right');
  }
  nodes.push(...inbound, { id: center.id, box: cBox, side: 'center' }, ...outbound);
  const height = y - ROW_GAP + PAD;
  const mid = (p: PlacedNode) => p.box.y + NODE_H / 2;
  const R = 8;
  for (const p of inbound) {
    // Elbow from the node's left edge down the spine to the ADR's top edge.
    const ym = mid(p);
    edges.push({
      key: `e-${p.id}`, d: `M${p.box.x},${ym} L${SPINE + R},${ym} Q${SPINE},${ym} ${SPINE},${ym + R} L${SPINE},${cBox.y - 2}`,
      weight: strongest([...p.n!.out, ...p.n!.in]), neighbour: p.id, arrowEnd: true, arrowStart: false, label: '', lx: 0, ly: 0, anchor: 'start',
    });
  }
  for (const p of outbound) {
    const ym = mid(p);
    edges.push({
      key: `e-${p.id}`, d: `M${SPINE},${cBox.y + NODE_H} L${SPINE},${ym - R} Q${SPINE},${ym} ${SPINE + R},${ym} L${p.box.x - 2},${ym}`,
      weight: strongest([...p.n!.out, ...p.n!.in]), neighbour: p.id, arrowEnd: true, arrowStart: p.n!.in.length > 0, label: '', lx: 0, ly: 0, anchor: 'start',
    });
  }
  return { nodes, edges, height, vertical, heads };
}

export function RelationGraph({ adr, second }: { adr: Adr; second: boolean }) {
  const atlas = useAtlas();
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<EntityId | undefined>(undefined);
  const ns = useMemo(() => neighbourhood(atlas, adr), [atlas, adr]);
  const among = useMemo(() => (second ? relationsAmong(atlas, ns.map(n => n.id)) : []), [atlas, ns, second]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const g = useMemo(() => (width > 0 ? layout(width, adr, ns, among) : undefined), [width, adr, ns, among]);
  const isOn = (e: PlacedEdge) => !hover || hover === adr.id || e.neighbour === hover;

  return (
    <div ref={ref} className="relative w-full min-w-0" data-testid="adr-graph">
      {g && (
        <div className="relative" style={{ height: g.height }}>
          <svg width={width} height={g.height} className="absolute inset-0 overflow-visible" aria-hidden>
            <defs>
              {(['changes', 'adds', 'context'] as RelationWeight[]).map(w => (
                <marker key={w} id={`arrow-${w}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0.5 L7.5,4 L0,7.5 Z" fill={STROKE[w].color} />
                </marker>
              ))}
            </defs>
            {g.edges.map(e => {
              const s = STROKE[e.weight];
              const on = isOn(e);
              return (
                <g key={e.key}>
                  <motion.path
                    d={e.d}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={e.second ? 1 : s.w}
                    strokeDasharray={e.second ? '2 3' : s.dash}
                    strokeLinecap="round"
                    markerEnd={e.arrowEnd ? `url(#arrow-${e.weight})` : undefined}
                    markerStart={e.arrowStart ? `url(#arrow-${e.weight})` : undefined}
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: e.second ? (hover ? 0.15 : 0.55) : on ? 1 : 0.18 }}
                    transition={{ pathLength: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }, opacity: { duration: 0.15 } }}
                  />
                </g>
              );
            })}
          </svg>
          {/* Edge labels: HTML so they wrap the page font and stay crisp; a surface pill keeps lines legible behind. */}
          {g.edges
            .filter(e => e.label)
            .map(e => (
              <span
                key={`l-${e.key}`}
                className={cn(
                  'pointer-events-none absolute whitespace-nowrap rounded bg-surface px-1 text-[11px] leading-4 text-ink-2 transition-opacity',
                  !isOn(e) && 'opacity-25',
                )}
                style={{
                  left: e.lx,
                  top: e.ly - 8,
                  transform: e.anchor === 'end' ? 'translateX(-100%)' : e.anchor === 'middle' ? 'translateX(-50%)' : undefined,
                }}
              >
                {e.label}
              </span>
            ))}
          {g.heads?.map(h => (
            <span key={h.text} className="absolute text-[11px] font-medium leading-4 text-ink-3" style={{ left: h.x, top: h.y }}>
              {h.text}
            </span>
          ))}
          {g.nodes.map((p, i) => (
            <GraphNode
              key={p.id}
              placed={p}
              center={p.side === 'center'}
              dim={!!hover && hover !== adr.id && p.side !== 'center' && hover !== p.id}
              onHover={setHover}
              index={i}
            />
          ))}
        </div>
      )}
      {g && ns.length === 0 && (
        <p className="absolute inset-x-0 bottom-1 text-center text-xs text-ink-3">这份 ADR 与其他 ADR 没有登记的关系。</p>
      )}
    </div>
  );
}

function GraphNode({ placed: p, center, dim, onHover, index }: { placed: PlacedNode; center: boolean; dim: boolean; onHover: (id?: EntityId) => void; index: number }) {
  const atlas = useAtlas();
  const canHover = useCanHover();
  const a = atlas.getAs(p.id, 'adr');
  const e = atlas.get(p.id);
  const superseded = a?.status === 'superseded' || a?.status === 'partially-superseded';
  const label = a ? `ADR-${String(a.number).padStart(4, '0')}` : p.id;
  const rels = p.n ? [...p.n.out.map(r => ({ r, dir: 'out' as const })), ...p.n.in.map(r => ({ r, dir: 'in' as const }))] : [];
  const node = (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: dim ? 0.4 : 1, scale: 1 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.02, 0.3) }}
      className="absolute"
      style={{ left: p.box.x, top: p.box.y, width: p.box.w, height: p.box.h }}
    >
      <Link
        to={entityHref(p.id)}
        onMouseEnter={() => onHover(p.id)}
        onMouseLeave={() => onHover(undefined)}
        onFocus={() => onHover(p.id)}
        onBlur={() => onHover(undefined)}
        aria-current={center ? 'page' : undefined}
        aria-label={`${label} ${e?.title ?? ''}${superseded ? '（已被部分或全部取代）' : ''}${p.n ? `，${[...verbs(p.n.out, 'out'), ...verbs(p.n.in, 'in')].join('、')}` : ''}`}
        className={cn(
          'flex h-full w-full min-w-0 overflow-hidden rounded-lg bg-surface text-left no-underline shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[border-color,box-shadow]',
          center ? 'border-2 border-ink-1' : 'border border-line-strong hover:border-ink-2 hover:shadow-pop',
          superseded && !center && 'border-dashed',
        )}
        data-entity={p.id}
      >
        <span aria-hidden className="w-[3px] shrink-0" style={{ background: projectColor(e?.project) }} />
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2.5">
          <span className="flex min-w-0 items-center gap-1.5 text-[11px] leading-4">
            <span className="shrink-0 font-mono font-medium text-ink-1">{label}</span>
            {p.caption && <span className="shrink-0 font-medium text-ink-2">{p.caption}</span>}
            {e?.project && <span className="truncate text-ink-3">{projectLabel(e.project)}</span>}
            {superseded && <Replace aria-hidden className="ml-auto size-3 shrink-0 text-ink-3" />}
          </span>
          <span className={cn('line-clamp-1 text-[12px] leading-[18px] text-ink-2', center && 'font-medium text-ink-1')}>{<RichTitle text={e?.title ?? ''} />}</span>
        </span>
      </Link>
    </motion.div>
  );
  if (!canHover || !e || center) return node;
  return (
    <HoverCard openDelay={300} closeDelay={100}>
      <HoverCardTrigger asChild>{node}</HoverCardTrigger>
      <HoverCardContent side="bottom" align="center" className="w-96">
        <div className="flex flex-col gap-3">
          <EntityPreview entity={e} hideOpen />
          {rels.length > 0 && (
            <ul className="flex flex-col gap-2 border-t border-line pt-2.5">
              {rels.map(({ r, dir }, i) => (
                <li key={i} className="flex flex-col gap-0.5 text-xs">
                  <span className="font-medium text-ink-1">
                    {dir === 'out' ? `本 ADR ${RELATION[r.type]?.label ?? r.type}它` : `它${RELATION[r.type]?.label ?? r.type}本 ADR`}
                    {r.part && <span className="font-normal text-ink-3"> · {r.part}</span>}
                  </span>
                  {r.text && (
                    <span className="line-clamp-3 text-ink-2">
                      <MarkdownView text={r.text} inline linkRefs={false} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

/** Legend of the line styles (always shown with the graph). */
export function RelationLegend({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-2', className)}>
      {(['changes', 'adds', 'context'] as RelationWeight[]).map(w => (
        <span key={w} className="inline-flex items-center gap-1.5" title={WEIGHT_LABEL[w].hint}>
          <svg width="26" height="8" aria-hidden>
            <line x1="1" y1="4" x2="20" y2="4" stroke={STROKE[w].color} strokeWidth={STROKE[w].w} strokeDasharray={STROKE[w].dash} strokeLinecap="round" />
            <path d="M19,0.8 L25,4 L19,7.2 Z" fill={STROKE[w].color} />
          </svg>
          {WEIGHT_LABEL[w].label}
          <span className="text-ink-3">（{WEIGHT_LABEL[w].hint}）</span>
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-3 w-5 rounded-[3px] border border-dashed border-ink-3" />
        已被（部分）取代
      </span>
    </div>
  );
}
