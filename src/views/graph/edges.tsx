// Edge renderer: ELK's orthogonal route with rounded corners (or a bezier for handoffs, which are
// not part of the layout), an arrowhead at the dependent end, a count label on aggregated edges,
// and the animated flow of the critical chain. Kind is carried by the dash pattern (depends solid,
// criterion prerequisite dashed, handoff dotted); cross-project edges take the other project's hue.

import { getBezierPath, type Edge, type EdgeProps } from '@xyflow/react';
import { memo } from 'react';
import type { Point } from './layout';
import type { GEdge } from './model';
import { useEdgeEmphasis, useGraphDisplay } from './store';

export type EdgeData = { g: GEdge; points?: Point[]; width: number; label?: string; serial?: number };
export type DepFlowEdge = Edge<EdgeData, 'dep'>;

export const DASH: Record<GEdge['kind'], string | undefined> = {
  depends: undefined,
  prereq: '6 4',
  handoff: '1.5 4.5',
};

/** Polyline with rounded corners (radius clamped to half of each adjacent segment). */
export function roundedPath(pts: Point[], radius = 8): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i - 1], c = pts[i], n = pts[i + 1];
    const l1 = Math.hypot(c.x - p.x, c.y - p.y);
    const l2 = Math.hypot(n.x - c.x, n.y - c.y);
    const r = Math.min(radius, l1 / 2, l2 / 2);
    if (r < 0.5) {
      d += ` L${c.x},${c.y}`;
      continue;
    }
    const a = { x: c.x + ((p.x - c.x) / l1) * r, y: c.y + ((p.y - c.y) / l1) * r };
    const b = { x: c.x + ((n.x - c.x) / l2) * r, y: c.y + ((n.y - c.y) / l2) * r };
    d += ` L${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last.x},${last.y}`;
}

/** Point at half the length of a polyline (for labels). */
function midpoint(pts: Point[]): Point {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  let half = total / 2;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (half <= seg && seg > 0) {
      const k = half / seg;
      return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k };
    }
    half -= seg;
  }
  return pts[pts.length - 1];
}

function arrow(tip: Point, from: Point, size: number): string {
  const dx = tip.x - from.x, dy = tip.y - from.y;
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l, uy = dy / l;
  const bx = tip.x - ux * size, by = tip.y - uy * size;
  const w = size * 0.55;
  return `M${tip.x},${tip.y} L${bx - uy * w},${by + ux * w} L${bx + uy * w},${by - ux * w} Z`;
}

export const DepEdge = memo(function DepEdge(props: EdgeProps<DepFlowEdge>) {
  const { id, data, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition } = props;
  const d = useGraphDisplay();
  const emphasis = useEdgeEmphasis(id);
  if (!data) return null;
  const g = data.g;
  let path: string;
  let tip: Point;
  let before: Point;
  let mid: Point;
  if (data.points && data.points.length >= 2) {
    const pts = data.points;
    path = roundedPath(pts, 10);
    tip = pts[pts.length - 1];
    before = pts[pts.length - 2];
    mid = midpoint(pts);
  } else {
    const [p, lx, ly] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, curvature: 0.3 });
    path = p;
    tip = { x: targetX, y: targetY };
    before = d.dir === 'RIGHT' ? { x: targetX - 10, y: targetY } : { x: targetX, y: targetY - 10 };
    mid = { x: lx, y: ly };
  }
  const chain = d.chain && g.chain;
  const on = emphasis === 'on';
  const off = emphasis === 'off';
  const color = g.cross && g.colorProject
    ? `var(--p-${g.colorProject})`
    : chain || on
      ? 'var(--ink-1)'
      : g.kind === 'handoff'
        ? 'var(--ink-3)'
        : 'var(--g-edge)';
  const width = data.width + (chain ? 1 : 0) + (on ? 0.75 : 0);
  const opacity = off ? 0.08 : g.cross && !on && !chain ? 0.8 : 1;
  const arrowSize = Math.max(7, width * 2.6);
  return (
    <g key={data.serial} className="g-edge" style={{ opacity }} data-kind={g.kind} data-chain={chain ? '1' : undefined}>
      <path d={path} fill="none" stroke="transparent" strokeWidth={Math.max(14, width + 10)} className="react-flow__edge-interaction" />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeDasharray={DASH[g.kind]}
        strokeLinecap={g.kind === 'handoff' ? 'round' : 'butt'}
        strokeLinejoin="round"
        className="transition-[stroke,stroke-width] duration-150"
      />
      {chain && <path d={path} fill="none" className="g-chain-flow" strokeWidth={Math.max(1.25, width * 0.45)} />}
      <path d={arrow(tip, before, arrowSize)} fill={color} />
      {data.label && (on || chain || data.width >= 2.4) && (
        <text
          x={mid.x}
          y={mid.y}
          dy="0.35em"
          textAnchor="middle"
          className="g-edge-label tabular"
          style={{ fontSize: d.compact ? 11 : 12 }}
        >
          {data.label}
        </text>
      )}
    </g>
  );
});

export const EDGE_TYPES = { dep: DepEdge };
