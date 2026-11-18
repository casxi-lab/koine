// Timeline view state in the URL (shareable): period (?from=&to=, ?since=, ?pra=&prb=), project
// groups (?proj=), feed filters (?kinds=, ?q=, ?g=, ?m=), tab (?tab=), compare days (?ca=&cb=)
// the burn-up view (?bv=) and the entity whose history is open (?focus=). Everything else in the URL (e.g. ?asof=, ?theme=) is preserved.

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { Checkpoint, Day, PullRequest, Tag } from '@shared/model';
import type { Atlas } from '@/data';
import { dayOfTime, isDay } from '@/data/asof';
import { addDays, clampDay, maxDay, md, minDay, rangeLabel, today, weekStart } from './dates';
import { GROUPS, KIND_ORDER, groupOf, isMetric, type FeedEvent, type FeedKind, type MetricKey, type ProjectGroup } from './events';

export type PresetKey = 'today' | '7d' | '30d' | 'week' | 'all';
export const PRESETS: { key: PresetKey; label: string; short: string }[] = [
  { key: 'today', label: '今天', short: '今天' },
  { key: '7d', label: '最近 7 天', short: '7 天' },
  { key: '30d', label: '最近 30 天', short: '30 天' },
  { key: 'week', label: '本周', short: '本周' },
  { key: 'all', label: '全部', short: '全部' },
];
export const DEFAULT_PRESET: PresetKey = '7d';

/** The data's day domain: first event day … the reference day (as-of day, else today / last event). */
export interface Bounds {
  min: Day;
  max: Day;
}

export function presetRange(key: PresetKey, b: Bounds): [Day, Day] {
  switch (key) {
    case 'today': return [b.max, b.max];
    case '7d': return [maxDay(addDays(b.max, -6), b.min), b.max];
    case '30d': return [maxDay(addDays(b.max, -29), b.min), b.max];
    case 'week': return [maxDay(weekStart(b.max), b.min), b.max];
    case 'all': return [b.min, b.max];
  }
}

/** A "since" anchor: tag, tagged checkpoint, version instantiation, or the previous visit. */
export interface Anchor {
  id: string;
  day: Day;
  label: string;
  group: 'tag' | 'checkpoint' | 'version' | 'visit';
}

export interface Period {
  from: Day;
  to: Day;
  /** casxi-build PR range (merge times, inclusive). */
  prs?: { a: number; b: number; fromMs: number; toMs: number; first: PullRequest; last: PullRequest };
  since?: Anchor;
  preset?: PresetKey;
  /** True when the URL names no period (the default preset applies). */
  isDefault: boolean;
}

export function inPeriod(e: FeedEvent, p: Period): boolean {
  if (p.prs) return e.ms >= p.prs.fromMs && e.ms <= p.prs.toMs;
  return e.day >= p.from && e.day <= p.to;
}

export type GroupBy = 'day' | 'project' | 'kind';
export type Tab = 'feed' | 'burnup' | 'compare';

/** The day domain of a feed: its first event day … today (or its last day), cut at the as-of day. */
export function feedBounds(feed: { day: Day }[], asOf?: Day, now: Day = today()): Bounds {
  const firstDay = feed[0]?.day ?? now;
  const lastDay = feed[feed.length - 1]?.day ?? now;
  const max = maxDay(now, lastDay);
  return { min: firstDay, max: asOf ? maxDay(minDay(asOf, max), firstDay) : max };
}

/** "Since" anchors within the bounds: tags, tagged checkpoints, version instantiations and, when
 *  known, the previous visit. */
export function buildAnchors(atlas: Atlas, feed: { kind: string; entity: string; day: Day }[], bounds: Bounds, prevVisit?: Day): Anchor[] {
  const out: Anchor[] = [];
  if (prevVisit && prevVisit >= bounds.min && prevVisit <= bounds.max) out.push({ id: 'visit', day: prevVisit, label: `上次访问（${md(prevVisit)}）`, group: 'visit' });
  for (const t of atlas.ofKind('tag') as Tag[]) {
    if (!t.t) continue;
    const d = dayOfTime(t.t);
    if (d <= bounds.max) out.push({ id: t.id, day: d, label: t.title, group: 'tag' });
  }
  for (const c of atlas.ofKind('checkpoint') as Checkpoint[]) {
    if (c.tagged?.day && c.tagged.day <= bounds.max) out.push({ id: c.id, day: c.tagged.day, label: `检查点 ${c.id}`, group: 'checkpoint' });
  }
  for (const e of feed) {
    if (e.kind === 'version-instantiated' && e.day <= bounds.max) out.push({ id: instantiationAnchor(e.entity), day: e.day, label: `${e.entity} 实例化`, group: 'version' });
  }
  return out;
}

/** The period in words: "最近 7 天", "自 kalyx v0.1.0 以来", "casxi-build #300–#340", or its days. */
export function periodText(p: Period): string {
  if (p.prs) return `casxi-build #${p.prs.a}–#${p.prs.b}`;
  if (p.since) return `自${p.since.label}以来`;
  if (p.preset) return PRESETS.find(x => x.key === p.preset)!.label;
  return rangeLabel(p.from, p.to);
}

/** The timelineHref parameters that select the same period. */
export function periodLink(p: Period): Pick<TimelineLink, 'preset' | 'since' | 'from' | 'to' | 'prs'> {
  if (p.prs) return { prs: { a: p.prs.a, b: p.prs.b } };
  if (p.since) return { since: p.since.id };
  if (p.preset) return { preset: p.preset };
  return { from: p.from, to: p.to };
}

/** casxi-build PRs with a merge time, by number. */
export function buildPrs(atlas: Atlas): PullRequest[] {
  return (atlas.ofKind('pr') as PullRequest[])
    .filter(p => p.repo === 'casxi-build' && p.mergedAt)
    .sort((a, b) => a.number - b.number);
}

function resolvePrRange(prs: PullRequest[], a: number, b: number): Period['prs'] {
  if (!prs.length) return undefined;
  if (b < a) [a, b] = [b, a];
  const first = prs.find(p => p.number >= a) ?? prs[prs.length - 1];
  const last = [...prs].reverse().find(p => p.number <= b) ?? prs[0];
  const [lo, hi] = Date.parse(first.mergedAt!) <= Date.parse(last.mergedAt!) ? [first, last] : [last, first];
  return { a: lo.number, b: hi.number, fromMs: Date.parse(lo.mergedAt!), toMs: Date.parse(hi.mergedAt!), first: lo, last: hi };
}

const list = (v: string | null) => (v ? v.split(',').map(s => s.trim()).filter(Boolean) : []);

/** Anchor id of a version's instantiation (for `since`). */
export const instantiationAnchor = (version: string) => `inst:${version}`;

export interface TimelineLink {
  /** Period preset (default 最近 7 天). With `since`, the fallback when the anchor is unknown. */
  preset?: PresetKey;
  /** Anchor id: a tag or checkpoint id, or instantiationAnchor(version). */
  since?: string;
  from?: Day;
  to?: Day;
  /** casxi-build PR range (?pra=&prb=). */
  prs?: { a: number; b: number };
  /** Projects to show; any project outside the four active ones selects 其他. */
  projects?: string[];
  tab?: Tab;
  metric?: MetricKey;
  /** Entity whose history opens in the side panel. */
  focus?: string;
  burnupTable?: boolean;
}

/** In-site link to the timeline, written with the parameters useTimelineParams reads. */
export function timelineHref(o: TimelineLink = {}): string {
  const p = new URLSearchParams();
  if (o.since) p.set('since', o.since);
  if (o.from) p.set('from', o.from);
  if (o.to) p.set('to', o.to);
  if (o.prs) {
    p.set('pra', String(o.prs.a));
    p.set('prb', String(o.prs.b));
  }
  // Written even when it is the default, so a link says the period it means.
  if (o.preset) p.set('p', o.preset);
  const groups = [...new Set((o.projects ?? []).map(groupOf))];
  if (groups.length) p.set('proj', GROUPS.filter(g => groups.includes(g)).join(','));
  if (o.tab && o.tab !== 'feed') p.set('tab', o.tab);
  if (o.metric) p.set('m', o.metric);
  if (o.burnupTable) p.set('bv', 'table');
  if (o.focus) p.set('focus', o.focus);
  const q = p.toString();
  return q ? `/timeline?${q}` : '/timeline';
}

export interface TimelineParams {
  period: Period;
  groups: Set<ProjectGroup>;
  /** Selected project groups; empty means all. */
  groupsRaw: ProjectGroup[];
  kinds?: Set<FeedKind>;
  q: string;
  groupBy: GroupBy;
  metric?: MetricKey;
  tab: Tab;
  compareA?: Day;
  compareB?: Day;
  burnupView: 'chart' | 'table';
  /** Entity whose history is open in the side sheet. */
  focus?: string;
  update: (patch: Record<string, string | undefined>) => void;
  setPeriod: (p: { from: Day; to: Day } | { preset: PresetKey } | { since: string } | { pra: number; prb: number }) => void;
}

export function useTimelineParams(bounds: Bounds, anchors: Anchor[], prs: PullRequest[]): TimelineParams {
  const [sp, setSp] = useSearchParams();

  const update = useCallback(
    (patch: Record<string, string | undefined>) => {
      setSp(
        prev => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined || v === '') next.delete(k);
            else next.set(k, v);
          }
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSp],
  );

  const setPeriod = useCallback<TimelineParams['setPeriod']>(
    p => {
      const clear = { from: undefined, to: undefined, since: undefined, pra: undefined, prb: undefined, p: undefined };
      if ('preset' in p) update({ ...clear, p: p.preset === DEFAULT_PRESET ? undefined : p.preset });
      else if ('since' in p) update({ ...clear, since: p.since });
      else if ('pra' in p) update({ ...clear, pra: String(p.pra), prb: String(p.prb) });
      else {
        const [a, b] = p.from <= p.to ? [p.from, p.to] : [p.to, p.from];
        update({ ...clear, from: a, to: b });
      }
    },
    [update],
  );

  const raw = sp.toString();
  return useMemo(() => {
    const get = (k: string) => sp.get(k);
    // Period: PR range > since anchor > explicit days > preset.
    let period: Period | undefined;
    const pra = Number(get('pra')), prb = Number(get('prb'));
    if (Number.isInteger(pra) && Number.isInteger(prb) && pra > 0 && prb > 0) {
      const r = resolvePrRange(prs, pra, prb);
      if (r) {
        period = { from: dayOfTime(r.first.mergedAt!), to: dayOfTime(r.last.mergedAt!), prs: r, isDefault: false };
      }
    }
    const since = get('since');
    if (!period && since) {
      const a = anchors.find(x => x.id === since);
      if (a) period = { from: clampDay(a.day, bounds.min, bounds.max), to: bounds.max, since: a, isDefault: false };
    }
    const from = get('from'), to = get('to');
    if (!period && (isDay(from) || isDay(to))) {
      let f = isDay(from) ? from : bounds.min;
      let t = isDay(to) ? to : bounds.max;
      if (f > t) [f, t] = [t, f];
      period = { from: clampDay(f, bounds.min, bounds.max), to: clampDay(t, bounds.min, bounds.max), isDefault: false };
    }
    if (!period) {
      const pk = get('p');
      const key = (['today', '7d', '30d', 'week', 'all'] as PresetKey[]).find(k => k === pk) ?? DEFAULT_PRESET;
      const [f, t] = presetRange(key, bounds);
      period = { from: f, to: t, preset: key, isDefault: !pk };
    }
    // A day range equal to a preset reads as that preset.
    if (!period.preset && !period.prs && !period.since) {
      for (const pr of ['today', '7d', 'week', '30d', 'all'] as PresetKey[]) {
        const [f, t] = presetRange(pr, bounds);
        if (f === period.from && t === period.to) {
          period.preset = pr;
          break;
        }
      }
    }

    const groupsRaw = list(get('proj')).filter((g): g is ProjectGroup => (GROUPS as string[]).includes(g));
    const kindsRaw = list(get('kinds')).filter((k): k is FeedKind => (KIND_ORDER as string[]).includes(k));
    const g = get('g');
    const tab = get('tab');
    const ca = get('ca'), cb = get('cb');
    return {
      period,
      groupsRaw,
      groups: new Set(groupsRaw.length ? groupsRaw : GROUPS),
      kinds: kindsRaw.length ? new Set(kindsRaw) : undefined,
      q: get('q') ?? '',
      groupBy: g === 'project' || g === 'kind' ? g : 'day',
      metric: isMetric(get('m')) ? (get('m') as MetricKey) : undefined,
      tab: tab === 'burnup' || tab === 'compare' ? tab : 'feed',
      compareA: isDay(ca) ? minDay(ca, bounds.max) : undefined,
      compareB: isDay(cb) ? minDay(cb, bounds.max) : undefined,
      burnupView: get('bv') === 'table' ? 'table' : 'chart',
      focus: get('focus') || undefined,
      update,
      setPeriod,
    };
    // `raw` stands for `sp` (its identity changes on every navigation).
  }, [raw, bounds.min, bounds.max, anchors, prs, update, setPeriod]);
}
