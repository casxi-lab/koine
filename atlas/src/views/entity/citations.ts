// Mentions of an entity in documents, enriched from the document text: the line around each
// mention (plain text snippet) and, for ADRs, which decisions a mention cites ("ADR-0036 决策 15",
// "ADR-0037 D1-a"). Text shards load on demand (`enabled`), so pages pay for them only when the
// mentions are on screen.

import { useEffect, useMemo, useState } from 'react';
import type { Backlinks, EntityId } from '@shared/model';
import { shardResource, useAtlas, type Atlas } from '@/data';
import { mdToPlain } from '@/lib/format';

export interface MentionLine {
  line: number;
  /** Plain text around the mention, with the mention's offsets. */
  snippet?: { text: string; start: number; end: number };
  /** Decision ids this line cites (ADR targets only). */
  decisions: EntityId[];
}

export interface MentionGroup {
  from: EntityId;
  lines: MentionLine[];
}

/** Group backlinks by citing entity (own document excluded), lines ascending. */
export function groupMentions(backlinks: Backlinks[string], self: EntityId): MentionGroup[] {
  const m = new Map<EntityId, Set<number>>();
  for (const b of backlinks) {
    if (b.from === self) continue;
    const s = m.get(b.from) ?? new Set<number>();
    if (b.line !== undefined) s.add(b.line);
    m.set(b.from, s);
  }
  return [...m.entries()].map(([from, ls]) => ({ from, lines: [...ls].sort((a, b) => a - b).map(line => ({ line, decisions: [] })) }));
}

const KEY = String.raw`(?:[A-Z]\d+(?:-[a-z])?|\d+|[①-⑳])`;
const LIST = String.raw`${KEY}(?:\s*(?:[–—-]|、|，|,|与|和|及|或|至)\s*${KEY})*`;

/** Decision keys cited right after `ADR-NNNN` in a line ("决策 3、5–7", "的决策 D1-a", "D2-b"). */
export function citedKeys(raw: string, adr: string): string[] {
  const out: string[] = [];
  // "[ADR-0036](0036-….md) 决策 12", "[ADR-0018][a18] 决策 5", "`ADR-0036` 决策 3": read the link text.
  const line = raw.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1').replace(/`/g, '');
  const num = adr.replace(/^ADR-/, '');
  const re = new RegExp(String.raw`ADR-${num}(?![0-9])\s*(?:[（(][^）)]{0,40}[）)])?\s*(?:的\s*)?(?:(?:决策|决定)\s*(${LIST})|(${String.raw`D\d+(?:-[a-z])?`}(?:\s*[、，与和]\s*D\d+(?:-[a-z])?)*))`, 'g');
  for (const m of line.matchAll(re)) {
    const list = m[1] ?? m[2] ?? '';
    // Expand ranges "5–7" (numeric only), split the rest.
    const parts = list.split(/\s*(?:、|，|,|与|和|及|或)\s*/);
    for (const p of parts) {
      const r = /^(\d+)\s*(?:[–—-]|至)\s*(\d+)$/.exec(p);
      if (r) {
        const a = Number(r[1]);
        const b = Number(r[2]);
        if (b >= a && b - a < 40) for (let i = a; i <= b; i++) out.push(String(i));
      } else if (p) {
        out.push(p.replace(/\s+/g, ''));
      }
    }
  }
  return [...new Set(out)];
}

/** Plain snippet of `line` around the first occurrence of `needle` (or the line start). */
export function snippetOf(line: string, needles: string[], width = 150): MentionLine['snippet'] {
  const plain = mdToPlain(line.replace(/^\s*(?:[-*+]|\d+\.|\|)\s*/, ''));
  if (!plain) return undefined;
  let at = -1;
  let len = 0;
  for (const n of needles) {
    const i = plain.indexOf(n);
    if (i >= 0 && (at < 0 || i < at)) {
      at = i;
      len = n.length;
    }
  }
  if (at < 0) return { text: plain.length > width ? `${plain.slice(0, width - 1)}…` : plain, start: 0, end: 0 };
  const half = Math.floor((width - len) / 2);
  let from = Math.max(0, at - half);
  const to = Math.min(plain.length, from + width);
  from = Math.max(0, to - width);
  const pre = from > 0 ? '…' : '';
  const post = to < plain.length ? '…' : '';
  const text = pre + plain.slice(from, to) + post;
  return { text, start: at - from + pre.length, end: at - from + pre.length + len };
}

/** Strings that name `id` in text (the id, and short forms of decisions). */
export function needlesFor(atlas: Atlas, id: EntityId): string[] {
  const e = atlas.get(id);
  const out = [id];
  if (e?.kind === 'decision') out.push(`决策 ${e.key}`, e.key);
  if (e?.kind === 'pr') out.push(`#${(e as { number: number }).number}`);
  return out;
}

/**
 * Load the lines of the documents behind `groups` (when `enabled`) and enrich them. Returns the
 * groups unchanged until the text is there.
 */
export function useMentionText(groups: MentionGroup[], target: EntityId, enabled: boolean): { groups: MentionGroup[]; status: 'idle' | 'loading' | 'ready' | 'error' } {
  const atlas = useAtlas();
  const [texts, setTexts] = useState<Map<EntityId, string[]> | undefined>(undefined);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const key = groups.map(g => g.from).join('|');

  useEffect(() => {
    if (!enabled || groups.length === 0) return;
    let cancelled = false;
    setStatus('loading');
    const docs = groups.map(g => atlas.docFor(g.from)).filter((d): d is NonNullable<typeof d> => !!d);
    const shards = [...new Set(docs.map(d => d.contentShard))];
    Promise.all(shards.map(s => shardResource(s).load()))
      .then(loaded => {
        if (cancelled) return;
        const byShard = new Map(shards.map((s, i) => [s, loaded[i]]));
        const m = new Map<EntityId, string[]>();
        for (const g of groups) {
          const d = atlas.docFor(g.from);
          const t = d ? byShard.get(d.contentShard)?.[d.id] : undefined;
          if (t !== undefined) m.set(g.from, t.split(/\r?\n/));
        }
        setTexts(m);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key, atlas]);

  const enriched = useMemo(() => {
    if (!texts) return groups;
    const e = atlas.get(target);
    const adr = e?.kind === 'adr' ? target : e?.kind === 'decision' ? (e as { adr: string }).adr : undefined;
    const needles = needlesFor(atlas, target);
    return groups.map(g => {
      const lines = texts.get(g.from);
      if (!lines) return g;
      return {
        ...g,
        lines: g.lines.map(l => {
          const raw = lines[l.line - 1] ?? '';
          const keys = adr ? citedKeys(raw, adr) : [];
          const decisions = adr ? keys.map(k => `${adr}#${k}`).filter(id => atlas.byId.has(id)) : [];
          return { ...l, snippet: snippetOf(raw, adr && adr !== target ? [target, adr] : needles), decisions };
        }),
      };
    });
  }, [texts, groups, atlas, target]);

  return { groups: enriched, status: texts ? 'ready' : status };
}

/** Start `true` once the element is within `margin` of the viewport (then stay true). */
export function useNearViewport(ref: React.RefObject<Element | null>, margin = '600px'): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(entries => {
      if (entries.some(en => en.isIntersecting)) setNear(true);
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}
