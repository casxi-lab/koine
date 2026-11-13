// Relations of a version: sequence (前序 / 后继), pairing, version prerequisites, locks, and the
// version-level summaries of task/criterion-level edges to other projects (aggregate edges,
// "判据级前提 ×15（表格 4）"). Each row: the direction as words, the other end as a chip with its
// project, the cell text as written, whether it came from a table or from prose, and the source line
// (in-site document view and GitHub).

import { ArrowRight, ChevronRight, FileText, GitFork } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { Edge, EdgeKind, EntityId } from '@shared/model';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { entityHref, useAtlas, type Atlas } from '@/data';
import { cn } from '@/lib/cn';
import { EDGE_LABEL } from '@/lib/labels';
import { graphHref } from '@/views/graph/scope';
import { Clamp, Muted } from '@/views/task/ui';
import { StateChip } from '@/views/asof-ui';

const ORDER: EdgeKind[] = ['sequence', 'pairs', 'version-prereq', 'locks', 'criterion-prereq', 'handoff', 'takes-over', 'cross-ref', 'depends'];

const KIND_TITLE: Partial<Record<RelationGroupKey, string>> = {
  timing: '时点（并行进行，不是前提）',
  sequence: '前后版本',
  pairs: '配对',
  'version-prereq': '版本前提',
  locks: '锁定',
  'criterion-prereq': '判据级前提',
  handoff: '移交',
  'takes-over': '承接',
  'cross-ref': '引用',
  depends: '验收依赖',
};

export interface RelationRow {
  edge: Edge;
  dir: 'out' | 'in';
  other: EntityId;
}

/** Relation groups: the edge kinds, with the timing clauses of the 配对与外部前提 cell (Edge.timing)
 *  apart from the prerequisites, since they say when a version runs, not what it waits for. */
export type RelationGroupKey = EdgeKind | 'timing';

const groupOf = (e: Edge): RelationGroupKey => (e.kind === 'version-prereq' && e.timing ? 'timing' : e.kind);

export function versionRelations(edgesOut: Edge[], edgesIn: Edge[]): { kind: RelationGroupKey; rows: RelationRow[] }[] {
  const rows: RelationRow[] = [
    ...edgesOut.map(e => ({ edge: e, dir: 'out' as const, other: e.to })),
    ...edgesIn.map(e => ({ edge: e, dir: 'in' as const, other: e.from })),
  ].filter(r => r.edge.kind !== 'adr' && r.edge.kind !== 'mentions');
  const order: RelationGroupKey[] = [...ORDER.slice(0, 3), 'timing', ...ORDER.slice(3)];
  const kinds = [...new Set(rows.map(r => groupOf(r.edge)))].sort((a, b) => {
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return kinds.map(kind => ({
    kind,
    rows: rows
      .filter(r => groupOf(r.edge) === kind)
      .sort((a, b) => (a.dir === b.dir ? a.other.localeCompare(b.other, 'en', { numeric: true }) : a.dir === 'in' ? -1 : 1)),
  }));
}

/** Words for a timing clause from the version's side. */
const TIMING_WORDS: Record<NonNullable<Edge['timing']>, { out: string; in: string }> = {
  during: { out: '在它期间进行', in: '在本版期间进行' },
  late: { out: '在它后段进行', in: '在本版后段进行' },
  around: { out: '在它门前后进行', in: '在本版门前后进行' },
};

export function RelationList({ self, groups }: { self: EntityId; groups: ReturnType<typeof versionRelations> }) {
  if (groups.length === 0) return <Muted>计划中没有写到这个版本的关系。</Muted>;
  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="relations">
      {groups.map(g => (
        <div key={g.kind} className="min-w-0">
          <div className="mb-1.5 flex items-baseline gap-2 text-[12px]">
            <span className="font-medium text-ink-1">{KIND_TITLE[g.kind] ?? (g.kind !== 'timing' ? EDGE_LABEL[g.kind]?.out : undefined) ?? g.kind}</span>
            <span className="tabular text-ink-3">{g.rows.length}</span>
          </div>
          <ul className="overflow-hidden rounded-xl border border-line bg-surface">
            {g.rows.map((r, i) => (
              <RelationItem key={`${r.dir}:${r.other}:${i}`} self={self} row={r} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Direction words from the version's side (the group title names the kind). */
const WORDS: Partial<Record<EdgeKind, { out: string; in: string }>> = {
  sequence: { out: '后继', in: '前序' },
  pairs: { out: '配对', in: '配对' },
  'version-prereq': { out: '本版等它', in: '它等本版' },
  locks: { out: '本版锁定', in: '锁定本版' },
  'criterion-prereq': { out: '本版判据等它', in: '它的判据等本版' },
  handoff: { out: '移交给', in: '移交来自' },
  'takes-over': { out: '本版承接', in: '承接本版' },
  'cross-ref': { out: '本版引用', in: '引用本版' },
  depends: { out: '本版依赖', in: '依赖本版' },
};

// ------------------------------------------------------------------------------------------------
// Underlying edges of an aggregate edge (task/criterion level, between the same two versions)

/** The version of an edge end. A target-scope item may land in several versions: the waiting side
 *  counts at its last version, the prerequisite side at its first (as the extractor summarises them). */
function versionOf(atlas: Atlas, id: EntityId, side: 'from' | 'to' = 'from'): EntityId | undefined {
  const e = atlas.get(id.split('#')[0]);
  if (!e) return undefined;
  if (e.kind === 'version') return e.id;
  if (e.kind === 'task' || e.kind === 'milestone' || e.kind === 'checkpoint') return e.version;
  if (e.kind === 'criterion') return atlas.getAs(e.task, 'task')?.version;
  if (e.kind === 'scope-item') {
    const vs = e.versions?.length ? e.versions : e.version ? [e.version] : [];
    return side === 'from' ? vs[vs.length - 1] : vs[0];
  }
  return undefined;
}

const detailCache = new WeakMap<Atlas, Map<string, Edge[]>>();

function detailIndex(atlas: Atlas): Map<string, Edge[]> {
  let m = detailCache.get(atlas);
  if (m) return m;
  m = new Map();
  for (const e of atlas.core.edges) {
    if (e.aggregate || e.kind === 'adr' || e.kind === 'mentions' || e.kind === 'sequence') continue;
    // A summary counts edges with a task, criterion or item end; version-to-version edges are rows of their own.
    if (atlas.get(e.from)?.kind === 'version' && atlas.get(e.to)?.kind === 'version') continue;
    const a = versionOf(atlas, e.from, 'from');
    const b = versionOf(atlas, e.to, 'to');
    if (!a || !b || a === b) continue;
    const k = `${e.kind}|${a}|${b}|${e.targetScope ? 'scope' : ''}`;
    const list = m.get(k);
    if (list) list.push(e);
    else m.set(k, [e]);
  }
  detailCache.set(atlas, m);
  return m;
}

function SourceLinks({ edge: e }: { edge: Edge }) {
  const atlas = useAtlas();
  const doc = e.src?.path ? atlas.docByPath.get(e.src.path) : undefined;
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {e.src && doc && (
        <Link
          to={entityHref(doc.id, e.src.line ? { lines: { start: e.src.line, end: e.src.endLine } } : { anchor: e.src.anchor })}
          className="inline-flex min-h-8 items-center gap-1 rounded px-1 text-[11px] text-ink-2 no-underline hover:bg-wash hover:text-ink-1 max-md:min-h-11"
          title={`在站内打开 ${e.src.path}${e.src.line ? ` 第 ${e.src.line} 行` : ''}`}
        >
          <FileText className="size-3.5" aria-hidden />
          <span className="font-mono">{e.src.path.split('/').pop()}{e.src.line ? `:${e.src.line}` : ''}</span>
        </Link>
      )}
      <SourceLink src={e.src} label="" className="min-h-8 px-1 max-md:min-h-11" />
    </span>
  );
}

function RelationItem({ self, row: r }: { self: EntityId; row: RelationRow }) {
  const atlas = useAtlas();
  const [open, setOpen] = useState(false);
  const e = r.edge;
  const other = atlas.get(r.other);
  const words = (e.timing ? TIMING_WORDS[e.timing][r.dir] : undefined) ?? WORDS[e.kind]?.[r.dir] ?? EDGE_LABEL[e.kind]?.[r.dir] ?? e.kind;
  const selfV = atlas.getAs(self, 'version');
  const otherV = atlas.getAs(r.other, 'version');
  const graphable = !!e.aggregate && !!selfV?.instantiated && !!otherV?.instantiated;
  const showLabel = !!e.label && !e.aggregate;
  const details = useMemo(
    () => (e.aggregate ? detailIndex(atlas).get(`${e.kind}|${e.from}|${e.to}|${e.targetScope ? 'scope' : ''}`) ?? [] : []),
    [atlas, e],
  );
  return (
    <li className="min-w-0 border-b border-line last:border-b-0" data-relation={`${e.kind}:${r.dir}:${r.other}`}>
      <div className="grid min-w-0 gap-x-3 gap-y-1 px-3.5 py-2 md:grid-cols-[6.5rem_minmax(0,1fr)_auto] md:items-center md:px-4">
        <span className="text-[12px] text-ink-3">{words}</span>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <StateChip id={r.other} size="sm" statusIcon />
          {other?.project && other.kind !== 'project' && other.project !== selfV?.project && <ProjectBadge project={other.project} size="sm" />}
          {e.aggregate && (
            <button
              type="button"
              onClick={() => setOpen(o => !o)}
              aria-expanded={open}
              disabled={details.length === 0}
              className="tabular relative inline-flex h-6 items-center gap-1 rounded-md border border-line bg-wash px-1.5 text-[11px] text-ink-1 hover:border-line-strong disabled:cursor-default after:absolute after:-inset-y-2.5 pointer-coarse:after:-inset-y-[11px] after:inset-x-0 after:content-['']"
              title={details.length ? '展开任务与判据级的边' : undefined}
            >
              <ChevronRight className={cn('size-3 text-ink-3 transition-transform', open && 'rotate-90')} aria-hidden />
              {e.aggregate.count} 条
              <span className="text-ink-3">
                {e.aggregate.structured === e.aggregate.count ? '均来自表格' : e.aggregate.structured > 0 ? `表格 ${e.aggregate.structured}` : '均为文中提及'}
              </span>
            </button>
          )}
          {!e.aggregate && !e.structured && <span className="text-[11px] text-ink-3">文中提及</span>}
          {e.targetScope && (
            <span className="rounded border border-dashed border-line-strong px-1 text-[10.5px] text-ink-3" title="目标全集中的计划意图：版本尚未实例化，条目落在哪个版本以目标全集为准" data-testid="relation-target-scope">
              目标全集 · 示意
            </span>
          )}
          {showLabel && (
            <span className="min-w-0 basis-full text-[12.5px] leading-relaxed text-ink-2 md:basis-auto md:flex-1">
              <Clamp lines={2}>
                <MarkdownView text={e.label!} inline docPath={e.src?.path} />
              </Clamp>
            </span>
          )}
        </div>
        <span className="flex shrink-0 items-center gap-1 max-md:-ml-1">
          {graphable && (
            <Link
              to={graphHref({ versions: [self, r.other], level: 'task', cross: true })}
              className="inline-flex min-h-8 items-center gap-1 rounded px-1 text-[11px] text-ink-2 no-underline hover:bg-wash hover:text-ink-1 max-md:min-h-11"
              title="在依赖图中查看两个版本"
            >
              <GitFork className="size-3.5" aria-hidden />
              依赖图
            </Link>
          )}
          <SourceLinks edge={e} />
        </span>
      </div>
      {open && details.length > 0 && (
        <ul className="border-t border-dashed border-line bg-wash/50 px-3.5 py-1 md:pl-[8.5rem] md:pr-4" data-testid="relation-details">
          {details.map((d, i) => (
            <li key={i} className="flex min-w-0 flex-col gap-0.5 border-b border-line py-1.5 last:border-b-0 md:flex-row md:items-center md:gap-2">
              <span className="flex min-w-0 flex-wrap items-center gap-1">
                <StateChip id={d.from} size="sm" statusIcon showTitle={false} />
                <ArrowRight className="size-3 text-ink-3" aria-label={EDGE_LABEL[d.kind]?.out} />
                <StateChip id={d.to} size="sm" statusIcon showTitle={false} />
                {!d.structured && <span className="text-[11px] text-ink-3">文中提及</span>}
              </span>
              {d.label && (
                <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2" title={d.label}>{d.label.replace(/[`*]/g, '')}</span>
              )}
              <SourceLinks edge={d} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
