// Roadmap geometry: rows (ranks), lanes (projects), card boxes with checkpoint segment bands, and
// edge routes. Edges are routed orthogonally through the gutters between lanes and the gaps
// between rows, so they never cross a card; parallel runs in one channel get their own track.
// Everything is computed from the model, deterministically (no measuring of the DOM).

import type { EdgeGroup, RoadCard, RoadEdge, RoadmapModel } from './model';

export const G = {
  CARD_W: 216,
  GUTTER: 66,
  TOP: 64,           // room for the sticky lane headers
  ROW_GAP: 34,
  H_CARD: 140,
  H_FROZEN: 104,
  H_REPO: 92,
  H_HEAD: 120,       // header block of a segmented card
  H_SEG: 62,         // one checkpoint segment
  STACK_GAP: 14,
  TRACK: 7,
  ROW_TRACK: 6,
  PAD_RIGHT: 28,
  PAD_BOTTOM: 48,
  RANK_W: 28,        // rank numbers at the far left
  STAGE_COL: 26,
  PAIR_Y: 28,        // pairing port below the card top (both ends of a pair are top-aligned)
} as const;

export interface Pt { x: number; y: number }

export interface SegmentBox {
  unit: string;
  top: number;
  bottom: number;
  /** The next segment of the card sits more than one rank lower (it waits on something drawn
   *  elsewhere): the band ends at `bottom`, and the card continues as a new block after a gap
   *  [gap.top, gap.bottom] that shows what holds the next segment. */
  gap?: { top: number; bottom: number };
}

export interface CardBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Segment bands (absolute y); one band spanning the card for unsegmented cards. */
  segments: SegmentBox[];
  /** Framed blocks of the card (absolute y), top to bottom: one per run of segments without a gap.
   *  A card without gaps has one block spanning the box. */
  blocks: { top: number; bottom: number }[];
}

export interface RowBox { rank: number; top: number; height: number }
export interface LaneBox { lane: number; index: number; x: number; w: number }

export interface EdgeRoute {
  id: string;
  group: EdgeGroup;
  d: string;
  /** Arrow head at the end (none for pairs). */
  head?: { x: number; y: number; angle: number };
  /** Number badge position. */
  label: Pt;
  points: Pt[];
}

export interface StageBox {
  key: string;
  stageId: string;
  col: number;
  x: number;
  top: number;
  bottom: number;
  spans: { top: number; bottom: number; card: string }[];
}

export interface RoadmapLayout {
  width: number;
  height: number;
  railW: number;
  cards: Map<string, CardBox>;
  rows: RowBox[];
  lanes: LaneBox[];
  routes: Map<string, EdgeRoute>;
  stages: StageBox[];
  /** y of the middle of each row gap (index k: between rank k and k+1). */
  gapY: number[];
}

export function layoutRoadmap(model: RoadmapModel, opts: { stages: boolean; groups: Set<EdgeGroup> }): RoadmapLayout {
  const { cards, units, cardById } = model;

  // ---- stage rail columns ----------------------------------------------------------------------
  const stageCols: number[] = [];
  const colEnds: number[] = [];
  const stagesShown = opts.stages ? model.stages : [];
  for (const s of stagesShown) {
    let col = colEnds.findIndex(end => end < s.min);
    if (col < 0) {
      col = colEnds.length;
      colEnds.push(s.max);
    } else colEnds[col] = s.max;
    stageCols.push(col);
  }
  const railW = G.RANK_W + (stagesShown.length ? colEnds.length * G.STAGE_COL + 14 : 6);

  // ---- lanes -----------------------------------------------------------------------------------
  const laneIndex = new Map(model.lanes.map((l, i) => [l.lane, i]));
  const lanes: LaneBox[] = model.lanes.map((l, i) => ({ lane: l.lane, index: i, x: railW + i * (G.CARD_W + G.GUTTER), w: G.CARD_W }));
  const laneX = (i: number) => lanes[i]?.x ?? railW + i * (G.CARD_W + G.GUTTER);
  const li = (c: RoadCard) => laneIndex.get(c.lane) ?? 0;

  // ---- cell stacking and pair alignment --------------------------------------------------------
  const heightOf = (c: RoadCard) => (c.kind === 'frozen' ? G.H_FROZEN : c.kind === 'repo' ? G.H_REPO : G.H_CARD);
  const single = cards.filter(c => c.units.length === 1);
  const cells = new Map<string, RoadCard[]>();
  for (const c of single) {
    const k = `${li(c)}:${c.firstRank}`;
    (cells.get(k) ?? cells.set(k, []).get(k)!).push(c);
  }
  for (const list of cells.values()) list.sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));

  // Pair groups (cards joined by pairing edges are top-aligned).
  const groupOf = new Map<string, string>();
  const gfind = (x: string): string => {
    const p = groupOf.get(x);
    if (!p || p === x) return x;
    const r = gfind(p);
    groupOf.set(x, r);
    return r;
  };
  for (const e of model.edges) {
    if (e.group !== 'pair') continue;
    const a = gfind(e.fromCard);
    const b = gfind(e.toCard);
    if (a !== b) groupOf.set(b, a);
  }
  const offset = new Map<string, number>();
  const groupOffset = new Map<string, number>();
  for (let pass = 0; pass < 4; pass++) {
    for (const list of cells.values()) {
      let cursor = 0;
      for (const c of list) {
        const y = Math.max(cursor, groupOffset.get(gfind(c.id)) ?? 0);
        offset.set(c.id, y);
        cursor = y + heightOf(c) + G.STACK_GAP;
      }
    }
    for (const c of single) {
      const g = gfind(c.id);
      groupOffset.set(g, Math.max(groupOffset.get(g) ?? 0, offset.get(c.id) ?? 0));
    }
  }

  // ---- row heights -----------------------------------------------------------------------------
  const need = new Array<number>(Math.max(model.rankCount, 1)).fill(G.H_SEG);
  for (const c of single) need[c.firstRank] = Math.max(need[c.firstRank], (offset.get(c.id) ?? 0) + heightOf(c));
  for (const c of cards) {
    if (c.units.length < 2) continue;
    c.units.forEach((u, i) => {
      const r = units.get(u)!.rank;
      need[r] = Math.max(need[r], (i === 0 ? G.H_HEAD : 0) + G.H_SEG);
    });
  }
  const rows: RowBox[] = [];
  let y = G.TOP;
  for (let r = 0; r < need.length; r++) {
    rows.push({ rank: r, top: y, height: need[r] });
    y += need[r] + G.ROW_GAP;
  }
  const rowTop = (r: number) => rows[r]?.top ?? G.TOP;
  const rowBottom = (r: number) => (rows[r] ? rows[r].top + rows[r].height : G.TOP);
  const gapY = rows.map(r => r.top + r.height + G.ROW_GAP / 2);
  const height = y - G.ROW_GAP + G.PAD_BOTTOM;
  const width = laneX(lanes.length - 1) + G.CARD_W + G.PAD_RIGHT;

  // ---- card boxes ------------------------------------------------------------------------------
  const boxes = new Map<string, CardBox>();
  for (const c of cards) {
    const x = laneX(li(c));
    if (c.units.length === 1) {
      const top = rowTop(c.firstRank) + (offset.get(c.id) ?? 0);
      const h = heightOf(c);
      boxes.set(c.id, { id: c.id, x, y: top, w: G.CARD_W, h, segments: [{ unit: c.units[0], top, bottom: top + h }], blocks: [{ top, bottom: top + h }] });
      continue;
    }
    // Segments: each band starts on its own rank. A band followed by a segment on the next rank
    // reaches down to it; the last band, and a band whose next segment skips ranks, end below their
    // content (a card is never stretched over rows it does not occupy). A skipped stretch becomes a
    // gap between two framed blocks of the card.
    const top = rowTop(c.firstRank);
    const segments: SegmentBox[] = c.units.map((u, i) => {
      const r = units.get(u)!.rank;
      const sTop = i === 0 ? top + G.H_HEAD : rowTop(r) - G.ROW_GAP / 2;
      const contentBottom = (i === 0 ? sTop : rowTop(r)) + G.H_SEG;
      const next = c.units[i + 1];
      if (!next) return { unit: u, top: sTop, bottom: contentBottom };
      const nr = units.get(next)!.rank;
      const nextTop = rowTop(nr) - G.ROW_GAP / 2;
      if (nr > r + 1) return { unit: u, top: sTop, bottom: contentBottom, gap: { top: contentBottom, bottom: rowTop(nr) - G.ROW_GAP / 2 + 6 } };
      return { unit: u, top: sTop, bottom: nextTop };
    });
    const blocks: CardBox['blocks'] = [];
    let blockTop = top;
    for (const s of segments) {
      if (s.gap) {
        blocks.push({ top: blockTop, bottom: s.bottom });
        blockTop = s.gap.bottom;
      }
    }
    // A later block starts at its first segment's band (the band's own top padding moves into the gap).
    const last = segments[segments.length - 1];
    blocks.push({ top: blockTop, bottom: last.bottom });
    for (let i = 1; i < segments.length; i++) if (segments[i - 1].gap) segments[i].top = segments[i - 1].gap!.bottom;
    boxes.set(c.id, { id: c.id, x, y: top, w: G.CARD_W, h: last.bottom - top, segments, blocks });
  }
  const segOf = (unit: string) => {
    const b = boxes.get(units.get(unit)!.card)!;
    return b.segments.find(s => s.unit === unit) ?? b.segments[0];
  };

  // ---- ports -----------------------------------------------------------------------------------
  type Side = 'L' | 'R' | 'T' | 'B';
  interface End { edge: RoadEdge; end: 'tail' | 'head'; other: string }
  const visible = model.edges.filter(e => opts.groups.has(e.group));
  const sides = new Map<string, { tail: Side; head: Side }>();
  const portLists = new Map<string, End[]>();
  const addPort = (unit: string, side: Side, end: End) => {
    const k = `${unit}|${side}`;
    (portLists.get(k) ?? portLists.set(k, []).get(k)!).push(end);
  };
  for (const e of visible) {
    const a = li(cardById.get(e.fromCard)!);
    const b = li(cardById.get(e.toCard)!);
    let s: { tail: Side; head: Side };
    if (e.group === 'seq' && a === b) {
      const up = boxes.get(e.toCard)!.y < boxes.get(e.fromCard)!.y;
      s = up ? { tail: 'R', head: 'R' } : { tail: 'B', head: 'T' };
    } else if (a === b) s = { tail: 'R', head: 'R' };
    else s = b > a ? { tail: 'R', head: 'L' } : { tail: 'L', head: 'R' };
    sides.set(e.id, s);
    if (e.group === 'pair' || s.tail === 'B') continue; // fixed ports
    addPort(e.from, s.tail, { edge: e, end: 'tail', other: e.to });
    addPort(e.to, s.head, { edge: e, end: 'head', other: e.from });
  }
  const portY = new Map<string, number>(); // `${edgeId}|tail` → y
  const centerY = (unit: string) => {
    const s = segOf(unit);
    return (s.top + s.bottom) / 2;
  };
  for (const [k, list] of portLists) {
    const unit = k.slice(0, k.lastIndexOf('|'));
    const box = boxes.get(units.get(unit)!.card)!;
    const seg = segOf(unit);
    const isFirst = seg === box.segments[0];
    // Unsegmented cards: ports below the header line; segments: inside the band.
    const lo = box.segments.length === 1 ? box.y + 48 : seg.top + (isFirst ? 10 : 14);
    const hi = box.segments.length === 1 ? box.y + box.h - 14 : seg.bottom - (seg.unit === box.segments[box.segments.length - 1].unit ? 14 : 8);
    list.sort((p, q) => centerY(p.other) - centerY(q.other) || (p.edge.number ?? 0) - (q.edge.number ?? 0));
    const n = list.length;
    const span = Math.max(hi - lo, 0);
    const step = n > 1 ? Math.min(span / (n - 1), 16) : 0;
    const start = (lo + hi) / 2 - (step * (n - 1)) / 2;
    list.forEach((p, i) => portY.set(`${p.edge.id}|${p.end}`, start + i * step));
  }

  // ---- abstract routes -------------------------------------------------------------------------
  // A route is a polyline whose vertical runs in gutters and horizontal runs in row gaps are
  // placed on tracks afterwards.
  interface Run { channel: string; lo: number; hi: number; edge: string; track?: number }
  interface Abstract {
    edge: RoadEdge;
    pts: (Pt & { gx?: string; ry?: string })[];
  }
  const runs: Run[] = [];
  const abstracts: Abstract[] = [];
  const gutterX = (g: number) => (g < 0 ? railW - G.GUTTER / 2 + 10 : laneX(g) + G.CARD_W + G.GUTTER / 2);
  const intermediateBlocked = (a: number, b: number, k: number) => {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    return cards.some(c => {
      const i = li(c);
      return i > lo && i < hi && c.firstRank <= k && c.lastRank >= k + 1;
    });
  };

  for (const e of visible) {
    const fc = cardById.get(e.fromCard)!;
    const tc = cardById.get(e.toCard)!;
    const fb = boxes.get(fc.id)!;
    const tb = boxes.get(tc.id)!;
    const s = sides.get(e.id)!;
    const a = li(fc);
    const b = li(tc);
    if (s.tail === 'B') {
      const x = fb.x + fb.w / 2;
      abstracts.push({ edge: e, pts: [{ x, y: fb.y + fb.h }, { x, y: tb.y }] });
      continue;
    }
    const yp = e.group === 'pair' ? fb.y + G.PAIR_Y : portY.get(`${e.id}|tail`) ?? centerY(e.from);
    const yd = e.group === 'pair' ? tb.y + G.PAIR_Y : portY.get(`${e.id}|head`) ?? centerY(e.to);
    if (a === b) {
      const g = `g:${a}`;
      const xr = fb.x + fb.w;
      abstracts.push({ edge: e, pts: [{ x: xr, y: yp }, { x: 0, y: yp, gx: g }, { x: 0, y: yd, gx: g }, { x: xr, y: yd }] });
      runs.push({ channel: g, lo: Math.min(yp, yd), hi: Math.max(yp, yd), edge: e.id });
      continue;
    }
    const dir = b > a ? 1 : -1;
    const xp = dir > 0 ? fb.x + fb.w : fb.x;
    const xd = dir > 0 ? tb.x : tb.x + tb.w;
    const g1 = dir > 0 ? a : a - 1;
    const g2 = dir > 0 ? b - 1 : b;
    if (g1 === g2) {
      const g = `g:${g1}`;
      if (Math.abs(yp - yd) < 0.5) {
        abstracts.push({ edge: e, pts: [{ x: xp, y: yp }, { x: xd, y: yd }] });
      } else {
        abstracts.push({ edge: e, pts: [{ x: xp, y: yp }, { x: 0, y: yp, gx: g }, { x: 0, y: yd, gx: g }, { x: xd, y: yd }] });
        runs.push({ channel: g, lo: Math.min(yp, yd), hi: Math.max(yp, yd), edge: e.id });
      }
      continue;
    }
    // Non-adjacent lanes: cross the lanes in between through a row gap that no card spans.
    const rp = units.get(e.from)!.rank;
    const rd = units.get(e.to)!.rank;
    const candidates: number[] = [];
    if (rd > rp) for (let k = rd - 1; k >= rp; k--) candidates.push(k);
    else if (rd < rp) for (let k = rd; k <= rp - 1; k++) candidates.push(k);
    else candidates.push(rd - 1 >= 0 ? rd - 1 : rd, rd);
    const k = candidates.find(c => c >= 0 && c < rows.length - 1 && !intermediateBlocked(a, b, c)) ?? candidates[0] ?? 0;
    const ry = `r:${k}`;
    const yk = gapY[Math.max(0, Math.min(k, gapY.length - 1))];
    const ga = `g:${g1}`;
    const gb = `g:${g2}`;
    abstracts.push({
      edge: e,
      pts: [
        { x: xp, y: yp },
        { x: 0, y: yp, gx: ga },
        { x: 0, y: yk, gx: ga, ry },
        { x: 0, y: yk, gx: gb, ry },
        { x: 0, y: yd, gx: gb },
        { x: xd, y: yd },
      ],
    });
    runs.push({ channel: ga, lo: Math.min(yp, yk), hi: Math.max(yp, yk), edge: e.id });
    runs.push({ channel: ry, lo: Math.min(gutterX(g1), gutterX(g2)), hi: Math.max(gutterX(g1), gutterX(g2)), edge: e.id });
    runs.push({ channel: gb, lo: Math.min(yk, yd), hi: Math.max(yk, yd), edge: e.id });
  }

  // ---- tracks ----------------------------------------------------------------------------------
  const byChannel = new Map<string, Run[]>();
  for (const r of runs) (byChannel.get(r.channel) ?? byChannel.set(r.channel, []).get(r.channel)!).push(r);
  const trackOf = new Map<string, number>(); // `${channel}|${edge}` → offset (px)
  for (const [channel, list] of byChannel) {
    const isGutter = channel.startsWith('g:');
    const spacing = isGutter ? G.TRACK : G.ROW_TRACK;
    const maxTracks = isGutter ? Math.floor((G.GUTTER - 22) / G.TRACK) : Math.floor((G.ROW_GAP - 10) / G.ROW_TRACK);
    list.sort((p, q) => p.lo - q.lo || q.hi - q.lo - (p.hi - p.lo) || (p.edge < q.edge ? -1 : 1));
    const ends: number[] = [];
    for (const r of list) {
      let t = ends.findIndex(end => end < r.lo - 6);
      if (t < 0) {
        t = ends.length;
        ends.push(r.hi);
      } else ends[t] = r.hi;
      r.track = t;
    }
    const used = Math.min(ends.length, maxTracks);
    for (const r of list) {
      const t = r.track! % Math.max(used, 1);
      // Spread the used tracks evenly around the channel centre.
      const off = (t - (used - 1) / 2) * spacing;
      trackOf.set(`${channel}|${r.edge}`, off);
    }
  }

  // ---- concrete paths --------------------------------------------------------------------------
  const routes = new Map<string, EdgeRoute>();
  const labels: Pt[] = [];
  const ordered = [...abstracts].sort((p, q) => (p.edge.number ?? 1e9) - (q.edge.number ?? 1e9));
  for (const ab of ordered) {
    const e = ab.edge;
    const pts: Pt[] = ab.pts.map(p => {
      let x = p.x;
      let yy = p.y;
      if (p.gx) x = gutterX(Number(p.gx.slice(2))) + (trackOf.get(`${p.gx}|${e.id}`) ?? 0);
      if (p.ry) yy = p.y + (trackOf.get(`${p.ry}|${e.id}`) ?? 0);
      return { x, y: yy };
    });
    const clean = dedupe(pts);
    const curved = e.group === 'crit' || e.group === 'scope' || e.group === 'handoff' || e.group === 'ref';
    const arrow = e.group !== 'pair';
    const radius = curved ? 30 : 7;
    const endInset = arrow ? 5 : 0;
    const d = roundedPath(clean, radius, endInset);
    let head: EdgeRoute['head'];
    if (arrow && clean.length >= 2) {
      const p = clean[clean.length - 1];
      const q = clean[clean.length - 2];
      head = { x: p.x, y: p.y, angle: Math.atan2(p.y - q.y, p.x - q.x) };
    }
    routes.set(e.id, { id: e.id, group: e.group, d, head, label: placeLabel(clean, labels, e.group === 'seq'), points: clean });
  }

  // ---- stage rail ------------------------------------------------------------------------------
  const stages: StageBox[] = stagesShown.map((s, i) => ({
    key: s.stage.key,
    stageId: s.stage.id,
    col: stageCols[i],
    x: G.RANK_W + stageCols[i] * G.STAGE_COL + G.STAGE_COL / 2,
    top: rowTop(s.min),
    bottom: rowBottom(s.max),
    spans: s.cards.map((c, j) => ({ card: c, top: rowTop(s.spans[j][0]), bottom: rowBottom(s.spans[j][1]) })),
  }));

  return { width, height, railW, cards: boxes, rows, lanes, routes, stages, gapY };
}

function dedupe(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (q && Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5) continue;
    out.push(p);
  }
  // Drop collinear middle points.
  const res: Pt[] = [];
  for (let i = 0; i < out.length; i++) {
    const a = res[res.length - 1];
    const b = out[i];
    const c = out[i + 1];
    if (a && c && ((Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5) || (Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5))) continue;
    res.push(b);
  }
  return res;
}

/** Orthogonal polyline → path with rounded corners; the last `inset` px are left for the arrow. */
function roundedPath(pts: Pt[], radius: number, inset: number): string {
  if (pts.length < 2) return '';
  const p = pts.map(q => ({ ...q }));
  if (inset > 0) {
    const a = p[p.length - 2];
    const b = p[p.length - 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > inset) {
      b.x -= ((b.x - a.x) / len) * inset;
      b.y -= ((b.y - a.y) / len) * inset;
    }
  }
  let d = `M${r(p[0].x)},${r(p[0].y)}`;
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1];
    const b = p[i];
    const c = p[i + 1];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y);
    const l2 = Math.hypot(c.x - b.x, c.y - b.y);
    const rr = Math.min(radius, l1 / 2, l2 / 2);
    const p1 = { x: b.x - ((b.x - a.x) / (l1 || 1)) * rr, y: b.y - ((b.y - a.y) / (l1 || 1)) * rr };
    const p2 = { x: b.x + ((c.x - b.x) / (l2 || 1)) * rr, y: b.y + ((c.y - b.y) / (l2 || 1)) * rr };
    d += ` L${r(p1.x)},${r(p1.y)} Q${r(b.x)},${r(b.y)} ${r(p2.x)},${r(p2.y)}`;
  }
  const z = p[p.length - 1];
  d += ` L${r(z.x)},${r(z.y)}`;
  return d;
}

const r = (n: number) => Math.round(n * 10) / 10;

/** Badge position: middle of the longest vertical run (horizontal for straight lines), nudged
 *  along the run when it would sit on an earlier badge. */
function placeLabel(pts: Pt[], placed: Pt[], seq: boolean): Pt {
  let best = { a: pts[0], b: pts[pts.length - 1], len: -1 };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const vertical = Math.abs(a.x - b.x) < 0.5;
    const len = Math.hypot(b.x - a.x, b.y - a.y) * (vertical || pts.length === 2 ? 1 : 0.6);
    if (len > best.len) best = { a, b, len };
  }
  const { a, b } = best;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (seq) return mid;
  const tries = [0, 24, -24, 48, -48, 72, -72];
  for (const t of tries) {
    if (Math.abs(t) > len / 2 - 10 && t !== 0) continue;
    const p = { x: mid.x + ux * t, y: mid.y + uy * t };
    if (placed.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 22)) {
      placed.push(p);
      return p;
    }
  }
  placed.push(mid);
  return mid;
}

/**
 * Free height (flow px) around an edge's label point when it sits on a vertical run of the route
 * (a version sequence between two cards of a lane): the run's length less a margin at each end, so
 * a tap target there never reaches the cards. Undefined when the label is on no vertical run.
 */
export function labelRoom(route: Pick<EdgeRoute, 'points' | 'label'>, margin = 3): number | undefined {
  const { points: p, label: l } = route;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1];
    const b = p[i];
    if (Math.abs(a.x - b.x) >= 0.5 || Math.abs(l.x - a.x) >= 0.5) continue;
    if (l.y < Math.min(a.y, b.y) - 0.5 || l.y > Math.max(a.y, b.y) + 0.5) continue;
    // Symmetric around the label: twice the distance to the nearer end.
    return Math.max(0, 2 * Math.min(Math.abs(l.y - a.y), Math.abs(b.y - l.y)) - 2 * margin);
  }
  return undefined;
}
