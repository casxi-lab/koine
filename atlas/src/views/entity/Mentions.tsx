// 被提及 / 被引用: the documents, records and ADRs that mention an entity, with the lines (links into
// the in-site document view) and — once the text is loaded, when the section nears the screen —
// the sentence around each mention. For ADRs each line also names the decisions it cites, and a
// bar list counts the citing documents per decision (click a bar to filter).

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { EntityId } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas, useBacklinks, type Atlas } from '@/data';
import { cn } from '@/lib/cn';
import { RichTitle } from '@/components/RichTitle';
import { groupMentions, useMentionText, useNearViewport, type MentionGroup } from './citations';
import { Muted, PageSection } from './ui';
import { VirtualRows } from './VirtualRows';

type KindFilter = 'all' | 'adr' | 'record' | 'doc';
const KIND_GROUP: Record<string, Exclude<KindFilter, 'all'>> = { adr: 'adr', record: 'record' };
const KIND_FILTER_LABEL: Record<KindFilter, string> = { all: '全部', adr: 'ADR', record: '记录', doc: '文档' };

function groupKind(atlas: Atlas, id: EntityId): Exclude<KindFilter, 'all'> {
  return KIND_GROUP[atlas.get(id)?.kind ?? 'doc'] ?? 'doc';
}

/** Order: ADRs by number, then records newest first, then documents by path. */
function sortGroups(atlas: Atlas, groups: MentionGroup[]): MentionGroup[] {
  const rank = (id: EntityId) => ({ adr: 0, record: 1, doc: 2 })[groupKind(atlas, id)];
  const day = (id: EntityId) => {
    const e = atlas.get(id);
    return e && 'day' in e && typeof e.day === 'string' ? e.day : '';
  };
  return [...groups].sort((a, b) => rank(a.from) - rank(b.from) || day(b.from).localeCompare(day(a.from)) || a.from.localeCompare(b.from));
}

export interface MentionsProps {
  /** Entity mentioned. */
  target: EntityId;
  id?: string;
  title?: string;
  description?: React.ReactNode;
  /** Mentions to show (default: the backlinks of `target`). */
  groups?: MentionGroup[];
  /** Keep only lines whose loaded text satisfies this (e.g. cites one decision). */
  filterLine?: (g: MentionGroup['lines'][number]) => boolean;
  /** Show the per-decision bar list (ADR targets). */
  decisionBars?: boolean;
  /** Load the text right away instead of when the section nears the screen. */
  eager?: boolean;
  emptyText?: string;
  /** Called with the enriched mentions once the text is loaded (e.g. per-decision counts). */
  onEnriched?: (groups: MentionGroup[]) => void;
}

export function MentionsSection({
  target, id = 'mentions', title = '被提及', description, groups: given, filterLine, decisionBars, eager, emptyText, onEnriched,
}: MentionsProps) {
  const atlas = useAtlas();
  const bl = useBacklinks(given ? undefined : target);
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);
  const base = useMemo(() => sortGroups(atlas, given ?? groupMentions(bl.value, target)), [atlas, given, bl.value, target]);
  const [params, setParams] = useSearchParams();
  const [kind, setKind] = useState<KindFilter>('all');
  const cite = params.get('cite') ?? undefined;
  const text = useMentionText(base, target, eager || near || !!cite);
  useEffect(() => {
    if (text.status === 'ready') onEnriched?.(text.groups);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text.status, text.groups]);

  const filtered = useMemo(() => {
    let gs = text.groups;
    if (filterLine && text.status === 'ready') {
      gs = gs.map(g => ({ ...g, lines: g.lines.filter(filterLine) })).filter(g => g.lines.length > 0);
    }
    if (cite) gs = gs.map(g => ({ ...g, lines: g.lines.filter(l => l.decisions.includes(cite)) })).filter(g => g.lines.length > 0);
    return gs;
  }, [text.groups, text.status, filterLine, cite]);

  const counts = useMemo(() => {
    const c: Record<KindFilter, number> = { all: filtered.length, adr: 0, record: 0, doc: 0 };
    for (const g of filtered) c[groupKind(atlas, g.from)]++;
    return c;
  }, [filtered, atlas]);
  const shown = kind === 'all' ? filtered : filtered.filter(g => groupKind(atlas, g.from) === kind);

  const bars = useMemo(() => {
    if (!decisionBars || text.status !== 'ready') return [];
    const m = new Map<EntityId, Set<EntityId>>();
    for (const g of text.groups) for (const l of g.lines) for (const d of l.decisions) (m.get(d) ?? m.set(d, new Set()).get(d)!).add(g.from);
    return [...m.entries()].map(([d, s]) => ({ d, n: s.size })).sort((a, b) => b.n - a.n || a.d.localeCompare(b.d, 'en', { numeric: true }));
  }, [decisionBars, text.groups, text.status]);

  const setCite = (d: EntityId | undefined) => {
    const next = new URLSearchParams(params);
    if (d) next.set('cite', d);
    else next.delete('cite');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const loadingGiven = !given && bl.status === 'loading';
  const total = base.length;

  return (
    <PageSection
      id={id}
      title={title}
      count={loadingGiven ? undefined : filterLine && text.status !== 'ready' ? undefined : filtered.length}
      description={description}
      actions={
        total > 6 && (
          <SegmentedControl
            size="sm"
            aria-label="按来源类型筛选"
            value={kind}
            onChange={setKind}
            options={(['all', 'adr', 'record', 'doc'] as KindFilter[])
              .filter(k => k === 'all' || counts[k] > 0)
              .map(k => ({ value: k, label: `${KIND_FILTER_LABEL[k]} ${counts[k]}` }))}
          />
        )
      }
    >
      <div ref={ref} className="flex min-w-0 flex-col gap-4">
        {loadingGiven && <Skeleton className="h-20" />}
        {!given && bl.status === 'error' && <Muted>反向链接数据未加载。</Muted>}
        {decisionBars && (bars.length > 0 || text.status === 'loading') && (
          <DecisionBars bars={bars} loading={text.status === 'loading'} selected={cite} onSelect={setCite} />
        )}
        {cite && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
            只看引用
            <EntityChip id={cite} size="sm" />
            的行
            <button type="button" onClick={() => setCite(undefined)} className="h-8 rounded-md px-2 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
              清除
            </button>
          </div>
        )}
        {!loadingGiven && shown.length === 0 && (
          <Muted>{filterLine && text.status !== 'ready' ? '正在读取文档…' : (emptyText ?? '没有其他文档提及它。')}</Muted>
        )}
        {shown.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <VirtualRows
              items={shown}
              getKey={g => g.from}
              estimate={text.status === 'ready' ? 96 : 52}
              label={title}
              className="divide-y divide-line"
              render={g => <MentionRow group={g} target={target} loaded={text.status === 'ready'} />}
            />
          </div>
        )}
      </div>
    </PageSection>
  );
}

function MentionRow({ group: g, target, loaded }: { group: MentionGroup; target: EntityId; loaded: boolean }) {
  const atlas = useAtlas();
  const doc = atlas.docFor(g.from);
  const self = atlas.get(target);
  const showLines = g.lines.slice(0, loaded ? 3 : 8);
  return (
    <div className="flex min-w-0 flex-col gap-1.5 px-3.5 py-2.5 md:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <EntityChip id={g.from} size="sm" />
        {!loaded && doc && (
          <span className="flex flex-wrap items-center gap-0.5">
            {showLines.map(l => (
              <LineLink key={l.line} docId={doc.id} line={l.line} />
            ))}
            {g.lines.length > showLines.length && <span className="text-[11px] text-ink-3">等 {g.lines.length} 处</span>}
          </span>
        )}
        {loaded && g.lines.length > 1 && <span className="tabular text-[11px] text-ink-3">{g.lines.length} 处</span>}
      </div>
      {loaded && (
        <ul className="flex min-w-0 flex-col gap-1">
          {showLines.map(l => (
            <li key={l.line} className="flex min-w-0 items-start gap-2 text-[12.5px] leading-relaxed">
              {doc && <LineLink docId={doc.id} line={l.line} className="mt-px" />}
              <span className="min-w-0 flex-1 text-ink-2 [overflow-wrap:anywhere]">
                {l.snippet ? <Snippet {...l.snippet} /> : <span className="text-ink-3">（空行）</span>}
                {l.decisions.length > 0 && self?.kind === 'adr' && (
                  <span className="ml-1.5 inline-flex flex-wrap gap-1 align-baseline">
                    {l.decisions.map(d => (
                      <EntityChip key={d} id={d} size="sm" showTitle={false} />
                    ))}
                  </span>
                )}
              </span>
            </li>
          ))}
          {g.lines.length > showLines.length && doc && (
            <li className="pl-9 text-[11px] text-ink-3">
              另有 {g.lines.length - showLines.length} 处：
              {g.lines.slice(showLines.length, showLines.length + 10).map(l => (
                <LineLink key={l.line} docId={doc.id} line={l.line} />
              ))}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function LineLink({ docId, line, className }: { docId: EntityId; line: number; className?: string }) {
  return (
    <Link
      to={entityHref(docId, { lines: { start: line } })}
      className={cn('tabular inline-flex h-6 min-w-7 items-center justify-center rounded px-1 font-mono text-[11px] text-ink-3 no-underline hover:bg-wash hover:text-ink-1 max-md:h-8', className)}
      title={`在文档中查看第 ${line} 行`}
    >
      L{line}
    </Link>
  );
}

function Snippet({ text, start, end }: { text: string; start: number; end: number }) {
  if (end <= start) return <>{text}</>;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded-sm bg-wash-strong px-0.5 font-medium text-ink-1">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

/**
 * Citing documents per decision: a single-series bar list (one neutral hue, value at the tip,
 * the key and title as text). Hover shows the count; click filters the mention list.
 */
function DecisionBars({ bars, loading, selected, onSelect }: { bars: { d: EntityId; n: number }[]; loading: boolean; selected?: EntityId; onSelect: (d?: EntityId) => void }) {
  const atlas = useAtlas();
  const [all, setAll] = useState(false);
  if (loading) return <Skeleton className="h-24" />;
  const max = Math.max(1, ...bars.map(b => b.n));
  const shown = all ? bars : bars.slice(0, 8);
  return (
    <div className="rounded-xl border border-line bg-surface px-3.5 py-3 md:px-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-xs font-medium text-ink-2">各决策被引用的文档数</div>
        <div className="text-[11px] text-ink-3">按“ADR 编号 + 决策 n”的写法统计；点一条只看引用它的行</div>
      </div>
      <ul className="flex flex-col gap-0.5">
        {shown.map(b => {
          const dec = atlas.getAs(b.d, 'decision');
          const on = selected === b.d;
          return (
            <li key={b.d}>
              <Tooltip content={`${b.n} 份文档引用 ${dec ? `决策 ${dec.key}` : b.d}`}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onSelect(on ? undefined : b.d)}
                  className={cn(
                    'grid w-full min-w-0 grid-cols-[minmax(0,12rem)_minmax(0,1fr)] items-center gap-3 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-wash max-md:min-h-11 max-sm:grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)]',
                    on && 'bg-wash-strong ring-1 ring-ink-1/40',
                  )}
                >
                  <span className="flex min-w-0 items-baseline gap-1.5 text-xs">
                    <span className="shrink-0 font-mono text-ink-1">{dec ? dec.key : b.d}</span>
                    <span className="truncate text-ink-2">{<RichTitle text={dec?.title ?? ''} />}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="h-2 rounded-r-[4px]" style={{ width: `${(b.n / max) * 100}%`, minWidth: 4, background: 'var(--ink-2)' }} aria-hidden />
                    <span className="tabular shrink-0 text-xs text-ink-1">{b.n}</span>
                  </span>
                </button>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      {bars.length > 8 && (
        <button type="button" onClick={() => setAll(a => !a)} className="mt-1.5 h-8 text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
          {all ? '收起' : `显示全部 ${bars.length} 条`}
        </button>
      )}
    </div>
  );
}

