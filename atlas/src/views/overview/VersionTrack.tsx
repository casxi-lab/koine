// A project's versions in order, as a track: horizontal on wide screens (scrolls inside its own box
// when it is wider than the page, the current version scrolled into view), vertical on phones.
// Frozen predecessors come first (hatched). Each node: phase marker on the rail, version, phase
// (icon + label), theme, task progress (bar + "n/m") or the number of target-scope items, the R
// stages it carries and the tag. Rail segments are dashed where the order is not fixed (次序浮动).

import { ChevronLeft, ChevronRight, Snowflake } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { PROJECT } from '@shared/config';
import type { Edge, Project } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PhaseBadge, PhaseIcon, PHASE_FRAME } from '@/components/PhaseBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { mdToPlain } from '@/lib/format';
import type { VersionState } from './model';

export interface TrackNode {
  key: string;
  /** A frozen predecessor project, or a version. */
  frozen?: Project;
  version?: VersionState;
  /** Sequence edge into this node (from the previous one). */
  edgeIn?: Edge;
  current?: boolean;
}

/** Track nodes: frozen predecessors, then the versions with the sequence edges between them. */
export function trackNodes(predecessors: Project[], versions: VersionState[], currentId: string | undefined, edgeTo: (id: string) => Edge[]): TrackNode[] {
  const out: TrackNode[] = predecessors.map(p => ({ key: p.id, frozen: p }));
  for (const v of versions) {
    const prev = out[out.length - 1];
    const prevId = prev?.frozen?.id ?? prev?.version?.version.id;
    const edgeIn = prevId ? edgeTo(v.version.id).find(e => e.kind === 'sequence' && e.from === prevId) : undefined;
    out.push({ key: v.version.id, version: v, edgeIn, current: v.version.id === currentId });
  }
  return out;
}

/** Whether the edge into node `i` of the track is one whose order is not fixed: a version at either end is. */
export const edgeFloats = (nodes: readonly TrackNode[], i: number): boolean =>
  !!nodes[i]?.edgeIn && !!(nodes[i - 1]?.version?.version.floating || nodes[i].version?.version.floating);

export function VersionTrack({ nodes, className }: { nodes: TrackNode[]; className?: string }) {
  const box = useRef<HTMLOListElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  // By the versions, not by their counts: the ledger changes those, and the reader's place is not to move then.
  const keys = nodes.map(n => n.key).join(' ');
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const cur = el.querySelector<HTMLElement>('[data-current="true"]');
    if (cur && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, cur.offsetLeft - el.clientWidth / 2 + cur.clientWidth / 2);
    const update = () => {
      const horizontal = getComputedStyle(el).overflowX !== 'visible';
      setEdges({
        left: horizontal && el.scrollLeft > 4,
        right: horizontal && el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      });
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, [keys]);
  const scrollBy = (dir: 1 | -1) => {
    const el = box.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  return (
    <div className={cn('relative min-w-0', className)}>
      {(['left', 'right'] as const).map(side =>
        edges[side] ? (
          <div
            key={side}
            className={cn(
              'pointer-events-none absolute inset-y-0 z-20 hidden w-16 items-center md:flex',
              side === 'left' ? 'left-0 justify-start bg-linear-to-r from-plane to-transparent' : 'right-0 justify-end bg-linear-to-l from-plane to-transparent',
            )}
          >
            <button
              type="button"
              onClick={() => scrollBy(side === 'left' ? -1 : 1)}
              aria-label={side === 'left' ? '向左滚动版本' : '向右滚动版本'}
              className="pointer-events-auto flex size-9 items-center justify-center rounded-full border border-line bg-surface text-ink-2 shadow-pop transition-colors hover:text-ink-1"
            >
              {side === 'left' ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
            </button>
          </div>
        ) : null,
      )}
    <ol
      ref={box}
      className="scrollbar-thin relative flex min-w-0 flex-col md:snap-x md:snap-proximity md:scroll-px-1 md:flex-row md:overflow-x-auto md:px-1 md:pb-3 md:pt-1"
      aria-label="版本"
      data-testid="version-track"
    >
      {nodes.map((n, i) => {
        const last = i === nodes.length - 1;
        const dashedOut = !last && (edgeFloats(nodes, i + 1) || !nodes[i + 1].edgeIn);
        return (
          <li
            key={n.key}
            className="flex min-w-0 gap-3 max-md:pb-3 max-md:last:pb-0 md:w-[13.75rem] md:shrink-0 md:snap-start md:flex-col md:gap-2.5 md:pr-3 md:last:pr-0"
            data-current={n.current ? 'true' : undefined}
            data-track-node={n.key}
          >
            <div className="relative shrink-0 max-md:w-6 md:h-6" aria-hidden>
              <span
                className={cn(
                  'absolute left-0 top-0 flex size-6 items-center justify-center rounded-full border bg-surface',
                  n.current ? 'border-ink-1' : 'border-line-strong',
                )}
              >
                {n.frozen ? <Snowflake className="size-3 text-ink-3" /> : n.version && <PhaseIcon phase={n.version.phase} size={12} />}
              </span>
              {!last && (
                <span
                  className={cn(
                    'absolute border-line-strong',
                    dashedOut ? 'border-dashed' : 'border-solid',
                    'max-md:-bottom-3 max-md:left-3 max-md:top-6 max-md:border-l md:-right-3 md:left-6 md:top-3 md:border-t',
                  )}
                />
              )}
              {edgeFloats(nodes, i) && (
                <span className="absolute whitespace-nowrap text-[10px] text-ink-3 max-md:-top-3 max-md:left-8 md:-left-[3.25rem] md:-top-3.5">次序浮动</span>
              )}
            </div>
            <div className="min-w-0 flex-1 md:flex-none">{n.frozen ? <FrozenNode project={n.frozen} /> : n.version && <VersionNode state={n.version} current={n.current} />}</div>
          </li>
        );
      })}
    </ol>
    </div>
  );
}

function VersionNode({ state: s, current }: { state: VersionState; current?: boolean }) {
  const atlas = useAtlas();
  const v = s.version;
  const ms = v.milestones.length;
  return (
    <div
      className={cn(
        'group relative flex h-full min-w-0 flex-col gap-1.5 rounded-xl border bg-surface p-3 transition-[border-color,box-shadow] hover:shadow-pop',
        PHASE_FRAME[s.phase],
        current && 'ring-2 ring-ink-1/70 ring-offset-2 ring-offset-plane',
      )}
      data-version={v.id}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <Link
          to={entityHref(v.id)}
          className="min-w-0 truncate text-[15px] font-semibold leading-tight text-ink-1 no-underline after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-ring"
        >
          {v.version}
          <span className="sr-only"> {v.title}</span>
        </Link>
        <PhaseBadge phase={s.phase} size="sm" />
      </div>
      <p className="line-clamp-2 text-[12px] leading-snug text-ink-2 md:min-h-[2.6em]" title={mdToPlain(v.contents, 400) || undefined}>
        {mdToPlain(v.theme ?? v.summary, 80)}
      </p>
      {s.counts && s.counts.total > 0 ? (
        <ProgressBar counts={s.counts} size="sm" labelClassName="text-[11px]" />
      ) : (
        <span className="text-[11px] text-ink-3">{v.instantiated ? '没有任务' : `未实例化 · 目标全集 ${v.scopeItems.length} 项`}</span>
      )}
      <div className="relative z-10 mt-auto flex min-w-0 flex-wrap items-center gap-1 pt-0.5 text-[11px] text-ink-3">
        {current && <span className="rounded border border-ink-1/40 px-1 font-medium text-ink-1">当前</span>}
        {v.floating && <span className="rounded border border-dashed border-line-strong px-1">次序浮动</span>}
        {v.instantiated && ms > 0 && <span className="tabular">{ms} 里程碑</span>}
        {v.checkpoints.length > 0 && <span className="tabular">· {v.checkpoints.length} 检查点</span>}
        {v.stages.map(st => (
          <EntityChip key={st} id={st} size="sm" showTitle={false} />
        ))}
        {v.tag && atlas.get(v.tag) && <EntityChip id={v.tag} size="sm" showTitle={false} />}
      </div>
    </div>
  );
}

function FrozenNode({ project: p }: { project: Project }) {
  return (
    <div className="hatch relative flex h-full min-w-0 flex-col gap-1.5 rounded-xl border border-line bg-surface p-3" data-version={p.id}>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <Link
          to={entityHref(p.id)}
          className="min-w-0 truncate text-[14px] font-semibold text-ink-1 no-underline after:absolute after:inset-0 after:rounded-xl after:content-['']"
        >
          {PROJECT[p.id]?.label ?? p.title}
        </Link>
        <PhaseBadge phase="frozen" size="sm" />
      </div>
      <p className="line-clamp-2 text-[12px] leading-snug text-ink-2">{p.role}</p>
      {p.frozenAt && (
        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-1 text-[11px] text-ink-3">
          <span className="tabular">{p.frozenAt.day}</span>
          {p.frozenAt.adr && <EntityChip id={p.frozenAt.adr} size="sm" showTitle={false} />}
        </div>
      )}
    </div>
  );
}
