// ADR register model: list rows, the relation network (ADR → ADR relations merged per ordered
// pair, styled by how strongly they change the target), and four deterministic layouts:
// - net: a force layout from a circle in number order (related ADRs pull together);
// - layers: rows of ten by number, oldest row on top (every relation points at an older ADR, so
//   edges run upwards or sideways);
// - time: one column per ADR date, one swimlane per primary project;
// - circle: every ADR on a circle in number order (compact nodes), chords through the middle.

import type { Adr, AdrRelation, AdrRelationType } from '@shared/model';
import type { Atlas } from '@/data';
import { RELATION, type RelationWeight } from '@/views/entity/labels';
import { byProject } from '../bits';

export interface AdrRow {
  id: string;
  a: Adr;
  out: number;
  in: number;
  hay: string;
}

export function buildAdrRows(atlas: Atlas): AdrRow[] {
  return atlas.ofKind('adr').map(a => ({
    id: a.id,
    a,
    out: a.relations.length,
    in: a.inbound.length,
    hay: `${a.id} ${a.title} ${a.statusText ?? ''} ${a.projects.join(' ')} ${a.pr ?? ''}`.toLowerCase(),
  }));
}

export type AdrSortKey = 'number' | 'day' | 'decisions' | 'relations' | 'amended';
export const ADR_SORT_KEYS: AdrSortKey[] = ['number', 'day', 'decisions', 'relations', 'amended'];

export function compareAdrs(key: AdrSortKey): (a: AdrRow, b: AdrRow) => number {
  const num = (a: AdrRow, b: AdrRow) => a.a.number - b.a.number || a.id.localeCompare(b.id);
  switch (key) {
    case 'number': return num;
    case 'day': return (a, b) => (a.a.day ?? '').localeCompare(b.a.day ?? '') || num(a, b);
    case 'decisions': return (a, b) => a.a.decisions.length - b.a.decisions.length || num(a, b);
    case 'relations': return (a, b) => a.out + a.in - (b.out + b.in) || num(a, b);
    case 'amended': return (a, b) => a.a.amendedBy.length - b.a.amendedBy.length || num(a, b);
  }
}

export const primaryProject = (a: Adr) => a.project ?? a.projects[0] ?? 'build';

// ------------------------------------------------------------------------------------------------
// Network

export const WEIGHTS: RelationWeight[] = ['changes', 'adds', 'context'];
const WEIGHT_RANK: Record<RelationWeight, number> = { changes: 0, adds: 1, context: 2 };
export const weightOf = (t: AdrRelationType): RelationWeight => RELATION[t]?.weight ?? 'context';

export interface NetEdge {
  id: string;
  from: string;
  to: string;
  rels: AdrRelation[];
  types: AdrRelationType[];
  weight: RelationWeight;
}

/** ADR → ADR relations merged per ordered pair; `hidden` weights are left out. */
export function buildNetEdges(adrs: Adr[], hidden: Set<string>): NetEdge[] {
  const ids = new Set(adrs.map(a => a.id));
  const m = new Map<string, NetEdge>();
  for (const a of adrs) {
    for (const r of a.relations) {
      if (!ids.has(r.to) || r.to === a.id || hidden.has(weightOf(r.type))) continue;
      const k = `${a.id}>${r.to}`;
      let e = m.get(k);
      if (!e) m.set(k, (e = { id: k, from: a.id, to: r.to, rels: [], types: [], weight: 'context' }));
      e.rels.push(r);
      if (!e.types.includes(r.type)) e.types.push(r.type);
    }
  }
  for (const e of m.values()) {
    e.types.sort((x, y) => (RELATION[x]?.order ?? 99) - (RELATION[y]?.order ?? 99));
    e.weight = e.types.reduce<RelationWeight>((w, t) => (WEIGHT_RANK[weightOf(t)] < WEIGHT_RANK[w] ? weightOf(t) : w), 'context');
  }
  return [...m.values()];
}

export type LayoutMode = 'net' | 'layers' | 'time' | 'circle';
export const LAYOUTS: LayoutMode[] = ['net', 'layers', 'time', 'circle'];
export const LAYOUT_LABEL: Record<LayoutMode, string> = { net: '网络', layers: '编号分层', time: '时间泳道', circle: '环形' };
export const LAYOUT_HINT: Record<LayoutMode, string> = {
  net: '按关系聚拢：相互作用多的 ADR 靠在一起',
  layers: '按编号分层：每层十份，从上到下由旧到新',
  time: '按日期分列、按主项目分行',
  circle: '按编号排成一圈，关系穿过圆心',
};

export const NODE = { w: 176, h: 54 };
export const SMALL = { w: 76, h: 32 };

export interface Placed {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Band {
  id: string;
  label: string;
  /** Project of a swimlane (hue stripe + label); absent for plain row labels. */
  project?: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AxisTick {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface NetLayout {
  pos: Map<string, Placed>;
  bands: Band[];
  ticks: AxisTick[];
  compact: boolean;
  /** Centre of the circle (circle layout), for chords. */
  center?: { x: number; y: number };
}

/** Deterministic force layout (Fruchterman–Reingold from a circle in number order), stretched to a
 *  wide aspect, then overlaps removed. */
function force(adrs: Adr[], edges: NetEdge[], aspect: number): NetLayout {
  const sorted = [...adrs].sort((a, b) => a.number - b.number);
  const n = sorted.length;
  const idx = new Map(sorted.map((a, i) => [a.id, i]));
  const R = 80 + n * 12;
  const xs = sorted.map((_, i) => R * Math.cos((2 * Math.PI * i) / Math.max(1, n)));
  const ys = sorted.map((_, i) => R * Math.sin((2 * Math.PI * i) / Math.max(1, n)));
  const E: [number, number, number][] = [];
  for (const e of edges) {
    const a = idx.get(e.from), b = idx.get(e.to);
    if (a !== undefined && b !== undefined) E.push([a, b, e.weight === 'changes' ? 1.3 : e.weight === 'adds' ? 1 : 0.7]);
  }
  // Tall canvases (phones) get compact nodes so the whole network stays legible when fitted.
  const compact = aspect < 1.1;
  const box = compact ? SMALL : NODE;
  const k = compact ? 78 : 190;
  let temp = R / 2;
  const dx = new Float64Array(n), dy = new Float64Array(n);
  for (let it = 0; it < 500; it++) {
    dx.fill(0);
    dy.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ex = xs[i] - xs[j], ey = ys[i] - ys[j];
        const d2 = Math.max(1, ex * ex + ey * ey);
        const f = (k * k) / d2;
        dx[i] += ex * f; dy[i] += ey * f;
        dx[j] -= ex * f; dy[j] -= ey * f;
      }
    }
    for (const [a, b, w] of E) {
      const ex = xs[a] - xs[b], ey = ys[a] - ys[b];
      const d = Math.max(1, Math.hypot(ex, ey));
      const f = ((d / k) * w);
      dx[a] -= ex * f; dy[a] -= ey * f;
      dx[b] += ex * f; dy[b] += ey * f;
    }
    for (let i = 0; i < n; i++) {
      dx[i] -= xs[i] * 0.04;
      dy[i] -= ys[i] * 0.04;
      const d = Math.max(1e-6, Math.hypot(dx[i], dy[i]));
      const step = Math.min(d, temp);
      xs[i] += (dx[i] / d) * step;
      ys[i] += (dy[i] / d) * step;
    }
    temp = Math.max(2, temp * 0.985);
  }
  // Stretch to the canvas aspect (wide on desktops, tall on phones).
  const bw = Math.max(...xs) - Math.min(...xs) || 1, bh = Math.max(...ys) - Math.min(...ys) || 1;
  const sx = Math.max(1, (aspect * bh) / bw), sy = Math.max(1, bw / (aspect * bh));
  for (let i = 0; i < n; i++) {
    xs[i] *= sx;
    ys[i] *= sy;
  }
  // Remove overlaps (node boxes plus a margin), pushing along the axis of least overlap.
  const W = box.w + (compact ? 14 : 24), H = box.h + (compact ? 12 : 18);
  for (let it = 0; it < 80; it++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ox = W - Math.abs(xs[i] - xs[j]), oy = H - Math.abs(ys[i] - ys[j]);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (ox / W < oy / H) {
          const s = (xs[i] < xs[j] ? -1 : 1) * (ox / 2 + 0.5);
          xs[i] += s; xs[j] -= s;
        } else {
          const s = (ys[i] < ys[j] ? -1 : 1) * (oy / 2 + 0.5);
          ys[i] += s; ys[j] -= s;
        }
      }
    }
    if (!moved) break;
  }
  const pos = new Map<string, Placed>();
  sorted.forEach((a, i) => pos.set(a.id, { x: Math.round(xs[i] - box.w / 2), y: Math.round(ys[i] - box.h / 2), w: box.w, h: box.h }));
  return { pos, bands: [], ticks: [], compact };
}

/** Rows of ten by number (0001–0010, 0011–0020, …), oldest at the top. */
function numberRows(adrs: Adr[]): NetLayout {
  const per = 10, gapX = 28, gapY = 84, labelW = 150;
  const pos = new Map<string, Placed>();
  const rows = new Map<number, number>();
  for (const a of adrs) {
    const r = Math.floor((a.number - 1) / per);
    const c = (a.number - 1) % per;
    rows.set(r, (rows.get(r) ?? 0) + 1);
    pos.set(a.id, { x: labelW + c * (NODE.w + gapX), y: r * (NODE.h + gapY), w: NODE.w, h: NODE.h });
  }
  const ticks: AxisTick[] = [...rows.keys()].sort((a, b) => a - b).map(r => ({
    id: `row:${r}`,
    label: `${String(r * per + 1).padStart(4, '0')}–${String(r * per + per).padStart(4, '0')}`,
    x: 0,
    y: r * (NODE.h + gapY) + NODE.h / 2 - 8,
  }));
  return { pos, bands: [], ticks, compact: false };
}

/** Columns by date, swimlanes by primary project (compact nodes). */
function timeLanes(adrs: Adr[]): NetLayout {
  const days = [...new Set(adrs.map(a => a.day ?? ''))].sort();
  const col = new Map(days.map((d, i) => [d, i]));
  const projects = [...new Set(adrs.map(primaryProject))].sort(byProject);
  const gapX = 22, gapY = 8, padY = 12, laneGap = 6, labelW = 128;
  const pos = new Map<string, Placed>();
  const bands: Band[] = [];
  let y = 0;
  for (const p of projects) {
    const inLane = adrs.filter(a => primaryProject(a) === p).sort((a, b) => a.number - b.number);
    const stack = new Map<string, number>();
    let rows = 1;
    for (const a of inLane) {
      const d = a.day ?? '';
      const r = stack.get(d) ?? 0;
      stack.set(d, r + 1);
      rows = Math.max(rows, r + 1);
      pos.set(a.id, { x: labelW + col.get(d)! * (SMALL.w + gapX), y: y + padY + r * (SMALL.h + gapY), w: SMALL.w, h: SMALL.h });
    }
    const h = Math.max(56, padY * 2 + rows * SMALL.h + (rows - 1) * gapY);
    bands.push({ id: `band:${p}`, label: p, project: p, x: 0, y, w: labelW + days.length * (SMALL.w + gapX) + 8, h });
    y += h + laneGap;
  }
  const ticks = days.map((d, i) => ({ id: `tick:${d}`, label: d.slice(5), x: labelW + i * (SMALL.w + gapX) + 6, y: -28 }));
  return { pos, bands, ticks, compact: true };
}

function circle(adrs: Adr[]): NetLayout {
  const sorted = [...adrs].sort((a, b) => a.number - b.number);
  const n = sorted.length;
  const r = Math.max(220, (n * (SMALL.w + 10)) / (2 * Math.PI));
  const pos = new Map<string, Placed>();
  sorted.forEach((a, i) => {
    const t = (i / Math.max(1, n)) * 2 * Math.PI - Math.PI / 2;
    const cx = r * Math.cos(t), cy = r * Math.sin(t);
    pos.set(a.id, { x: cx - SMALL.w / 2, y: cy - SMALL.h / 2, w: SMALL.w, h: SMALL.h });
  });
  return { pos, bands: [], ticks: [], compact: true, center: { x: 0, y: 0 } };
}

export function layoutNetwork(mode: LayoutMode, adrs: Adr[], edges: NetEdge[], aspect = 1.9): NetLayout {
  if (mode === 'time') return timeLanes(adrs);
  if (mode === 'circle') return circle(adrs);
  if (mode === 'layers') return numberRows(adrs);
  return force(adrs, edges, aspect);
}

/** Neighbours of an ADR in the network (either direction). */
export function neighboursOf(edges: NetEdge[], id: string): Set<string> {
  const s = new Set<string>([id]);
  for (const e of edges) {
    if (e.from === id) s.add(e.to);
    if (e.to === id) s.add(e.from);
  }
  return s;
}

export function verbsOf(types: AdrRelationType[]): string {
  return types.map(t => RELATION[t]?.label ?? t).join(' · ');
}
