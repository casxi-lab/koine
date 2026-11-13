// Small shared pieces of the roadmap views: source links, edge samples and badges, markers.

import { FileText, Lock, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { SourceRef } from '@shared/model';
import { SourceLink } from '@/components/SourceLink';
import { entityHref, type Atlas } from '@/data';
import { cn } from '@/lib/cn';
import { mdToPlain } from '@/lib/format';
import { edgeStroke } from './context';
import type { EdgeGroup, RoadCard, RoadEdge } from './model';

/** In-site document id of a source path (an ADR or record file maps to its entity). */
export function docIdOf(atlas: Atlas, path: string): string | undefined {
  return atlas.entityByPath.get(path)?.id ?? atlas.docByPath.get(path)?.id;
}

/** "原文" (in-site document at the lines) + "GitHub" (pinned commit). */
export function SourceRefLinks({ atlas, src, className }: { atlas: Atlas; src?: SourceRef; className?: string }) {
  if (!src) return null;
  const doc = docIdOf(atlas, src.path);
  const where = `${src.path}${src.line ? `:${src.line}` : ''}`;
  return (
    <span className={cn('inline-flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {doc && (
        <Link
          to={entityHref(doc, src.line ? { lines: { start: src.line, end: src.endLine } } : { anchor: src.anchor })}
          className="inline-flex min-w-0 items-center gap-1 text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 hover:decoration-ink-1"
          title={where}
        >
          <FileText className="size-3.5 shrink-0" />
          <span className="truncate">原文 {where}</span>
        </Link>
      )}
      <SourceLink src={src} label="GitHub" />
    </span>
  );
}

/** A short horizontal sample of an edge style (legend). */
export function EdgeSample({ group, structured = 1, className }: { group: EdgeGroup; structured?: number; className?: string }) {
  const curved = group === 'crit' || group === 'scope' || group === 'handoff' || group === 'ref';
  const s = edgeStroke({ group, count: curved ? 4 : 1, structured, floating: false, constrains: group !== 'scope' });
  const arrow = group !== 'pair';
  return (
    <svg width="34" height="12" viewBox="0 0 34 12" aria-hidden className={cn('shrink-0 overflow-visible', className)}>
      <path
        d={curved ? 'M1,10 C14,10 14,2 27,2' : 'M1,6 L27,6'}
        fill="none"
        stroke={s.color}
        strokeOpacity={Math.max(s.opacity, 0.7)}
        strokeWidth={s.width}
        strokeDasharray={s.dash}
        strokeLinecap="round"
      />
      {arrow && <path d={curved ? 'M33,2 L27,-1 L27,5 Z' : 'M33,6 L27,3 L27,9 Z'} fill={s.color} />}
    </svg>
  );
}

/** Number badge of a cross-project edge (same look as on the canvas). */
export function EdgeNumber({ edge, className }: { edge: RoadEdge; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center gap-0.5 rounded-full border px-1 text-[10px] font-semibold leading-none tabular',
        edge.group === 'lock' ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line-strong bg-surface text-ink-1',
        edge.group === 'pair' && 'border-dashed',
        edge.group === 'crit' && 'rounded-[5px]',
        edge.group === 'scope' && 'rounded-[5px] border-dashed',
        edge.dropped && 'border-warning',
        className,
      )}
    >
      {edge.group === 'lock' && <Lock className="size-2.5" strokeWidth={2.5} />}
      {edge.dropped && <TriangleAlert className="size-2.5 text-warning" strokeWidth={2.5} />}
      {edge.number ?? '·'}
    </span>
  );
}

export function Marker({ children, title, className }: { children: ReactNode; title?: string; className?: string }) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex h-[18px] shrink-0 items-center whitespace-nowrap rounded border border-dashed border-line-strong px-1 text-[10.5px] leading-none text-ink-2',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Plain-text search corpus of a card. */
export function cardSearchText(atlas: Atlas, c: RoadCard): string {
  const parts: string[] = [c.id, c.project];
  if (c.version) {
    const v = c.version;
    parts.push(v.title, v.version, mdToPlain(v.theme), mdToPlain(v.contents), mdToPlain(v.gate), mdToPlain(v.relationsCell), ...v.stages);
    for (const cp of v.checkpoints) {
      const e = atlas.getAs(cp, 'checkpoint');
      if (e) parts.push(e.tag, e.title);
    }
    for (const m of v.milestones) {
      const e = atlas.getAs(m, 'milestone');
      if (e) parts.push(e.id, e.title);
    }
    for (const s of v.scopeItems) {
      const e = atlas.getAs(s, 'scope-item');
      if (e) parts.push(e.name);
    }
  } else if (c.projectEntity) {
    const p = c.projectEntity;
    parts.push(p.title, p.displayName, p.role, mdToPlain(p.summary), p.frozenAt?.ref ?? '', p.frozenAt?.adr ?? '');
  }
  return parts.join(' ');
}
