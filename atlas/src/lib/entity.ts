// Display helpers for entities (short labels, preview text, status of any kind).

import type { Entity, EntityId, OwnerDecision, Phase, StatusCounts, Work } from '@shared/model';
import { kindOfId } from '@shared/ids';
import { mdToPlain } from './format';
import { cellSrc } from './ledger';

/** Compact identifier for chips: the id, or a readable stand-in when the id is a path or prefixed. */
export function displayId(id: EntityId, e?: Entity): string {
  const kind = e?.kind ?? kindOfId(id);
  if (e?.kind === 'decision') return `${e.adr} 决策 ${e.key}`;
  if (kind === 'decision') {
    const m = /^(ADR-\d{4})#(.+)$/.exec(id);
    if (m) return `${m[1]} 决策 ${m[2]}`;
  }
  if (e?.kind === 'scope-item') return `「${e.name}」`;
  if (id.startsWith('scope:')) return `「${id.split(':').slice(2).join(':')}」`;
  if (id.startsWith('sample:')) return `样件 ${id.split(':').slice(2).join(':')}`;
  if (id.startsWith('tag:')) return id.slice(4).replace('/', ' ');
  if (kind === 'record' || kind === 'doc' || (kind === 'adr' && id.endsWith('.md'))) {
    const base = id.split('/').pop() ?? id;
    return base.replace(/\.md$/, '');
  }
  return id;
}

/** CJK ideographs, kana, full-width forms and CJK punctuation (text set in the UI font). */
const CJK = /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;

/** True when a display id reads as an identifier (no CJK text): it is set in the mono face. */
export function looksLikeId(text: string): boolean {
  return !CJK.test(text);
}

/** True when the chip should not repeat the title (the id already says it, or it is a path). */
export function idIsTitle(id: EntityId, e?: Entity): boolean {
  if (!e) return false;
  if (e.title === id || e.title === displayId(id, e)) return true;
  return false;
}

/** One-paragraph preview text (plain) for hover cards and lists. */
export function previewText(e: Entity, max = 220): string {
  const md =
    e.summary ??
    (e.kind === 'task' ? e.deliverable
      : e.kind === 'milestone' ? e.outcome
        : e.kind === 'criterion' ? e.text
          : e.kind === 'decision' ? e.text
            : e.kind === 'finding' ? e.text
              : e.kind === 'owner-decision' ? e.question
                : e.kind === 'version' ? e.theme ?? e.contents
                  : e.kind === 'stage' ? e.goal
                    : e.kind === 'scope-item' ? e.text
                      : e.kind === 'capability' || e.kind === 'interface' ? e.text
                        : e.kind === 'adr' && 'statusText' in e ? e.statusText
                          : undefined);
  return mdToPlain(md, max);
}

/** Where the question, the concerns and the recommendation of an owner decision were read, whose page their relative links start from. */
export function askedSrc(od: Pick<OwnerDecision, 'kind' | 'project' | 'src' | 'ledger' | 'fromRow'>): ReturnType<typeof cellSrc> {
  return od.fromRow ?? cellSrc(od);
}

/** Work state when the entity has one (tasks, milestones, stages). */
export function workOf(e: Entity | undefined): Work | undefined {
  if (!e) return undefined;
  if (e.kind === 'task' || e.kind === 'milestone' || e.kind === 'stage') return e.work;
  return undefined;
}

export function phaseOf(e: Entity | undefined): Phase | undefined {
  return e?.kind === 'version' ? e.phase : undefined;
}

export function countsOf(e: Entity | undefined): StatusCounts | undefined {
  if (!e) return undefined;
  if (e.kind === 'version' || e.kind === 'milestone' || e.kind === 'checkpoint') return e.counts;
  return undefined;
}
