// Target-scope items (目标全集 「名称」 entries) assigned to a version: name or code, text, the
// versions it lands in, prerequisites, status as written, what instantiates it, and the source line.
// Grouped by domain when the plan has domains (kosmo); a filter box (?sq=) narrows long lists, and
// lists longer than 60 rows are virtualized.

import { FileText, Search } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { Link } from 'react-router';
import type { EntityId, ScopeItem } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { SourceLink } from '@/components/SourceLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { Input } from '@/components/ui/input';
import { entityHref, useAtlas } from '@/data';
import { mdToPlain } from '@/lib/format';
import { useParamState } from '@/views/task/url-state';
import { Clamp, Muted } from '@/views/task/ui';
import { VirtualList } from '@/views/task/VirtualList';
import { StateChip } from '@/views/asof-ui';

type Row = { type: 'head'; key: string; label: string; n: number } | { type: 'item'; key: string; item: ScopeItem };

export function ScopeItems({ ids, version }: { ids: EntityId[]; version: EntityId }) {
  const atlas = useAtlas();
  const [q, setQ] = useParamState<string>('sq', '');
  const [all, setAll] = useParamState<'0' | '1'>('sall', '0', ['0', '1']);
  const needle = useDeferredValue(q.trim().toLowerCase());
  const items = useMemo(() => ids.map(id => atlas.getAs(id, 'scope-item')).filter((s): s is ScopeItem => !!s), [atlas, ids]);
  const shown = useMemo(
    () => (needle
      ? items.filter(s => `${s.name} ${s.title} ${s.code ?? ''} ${s.domain ?? ''} ${mdToPlain(s.text)} ${s.prerequisites.join(' ')}`.toLowerCase().includes(needle))
      : items),
    [items, needle],
  );
  const rows = useMemo<Row[]>(() => {
    const hasDomains = shown.some(s => s.domain);
    if (!hasDomains) return shown.map(s => ({ type: 'item', key: s.id, item: s }));
    const groups = new Map<string, ScopeItem[]>();
    for (const s of shown) {
      const d = s.domain ?? '其他';
      groups.set(d, [...(groups.get(d) ?? []), s]);
    }
    return [...groups.entries()].flatMap(([d, list]) => [
      { type: 'head' as const, key: `h:${d}`, label: d, n: list.length },
      ...list.map(s => ({ type: 'item' as const, key: s.id, item: s })),
    ]);
  }, [shown]);

  // Long lists start with the first rows; filtering or 显示全部 shows every match (virtualized
  // beyond 60 rows).
  const PREVIEW = 12;
  const collapsed = !needle && all !== '1' && rows.length > PREVIEW + 3;
  const visible = collapsed ? rows.slice(0, PREVIEW) : rows;

  if (items.length === 0) return <Muted>目标全集中没有分到这个版本的条目。</Muted>;
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="scope-items">
      {items.length > 6 && (
        <label className="relative block max-w-sm">
          <span className="sr-only">筛选条目</span>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder={`在 ${items.length} 个条目中筛选…`} className="pl-8 max-md:h-11" />
        </label>
      )}
      {shown.length === 0 ? (
        <Muted>没有符合「{q}」的条目。</Muted>
      ) : (
        <VirtualList
          items={visible}
          getKey={r => r.key}
          estimate={150}
          className="flex min-w-0 flex-col"
          render={r =>
            r.type === 'head' ? (
              <div className="flex items-baseline gap-2 pb-1.5 pt-3 text-[12px] first:pt-0">
                <span className="font-medium text-ink-1">{r.label}</span>
                <span className="tabular text-ink-3">{r.n}</span>
              </div>
            ) : (
              <ScopeRow item={r.item} version={version} />
            )
          }
        />
      )}
      {!needle && rows.length > PREVIEW + 3 && (
        <button
          type="button"
          onClick={() => setAll(collapsed ? '1' : '0')}
          className="inline-flex h-9 items-center justify-center self-start rounded-lg border border-line bg-surface px-3 text-[13px] text-ink-1 hover:border-line-strong max-md:h-11"
          aria-expanded={!collapsed}
        >
          {collapsed ? `显示全部 ${items.length} 个条目` : '收起'}
        </button>
      )}
    </div>
  );
}

function ScopeRow({ item: s, version }: { item: ScopeItem; version: EntityId }) {
  const atlas = useAtlas();
  const doc = s.src?.path ? atlas.docByPath.get(s.src.path) : undefined;
  const others = (s.versions ?? []).filter(v => v !== version);
  return (
    <article className="mb-2 flex min-w-0 flex-col gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-3 md:px-4" data-scope={s.id}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        {s.code && <span className="shrink-0 rounded border border-line bg-wash px-1.5 font-mono text-[11px] text-ink-2">{s.code}</span>}
        <EntityLink id={s.id} className="min-w-0 text-[13.5px] font-medium no-underline hover:underline">
          {s.code ? (s.summary ?? s.title.replace(s.code, '').trim()) || s.name : `「${s.name}」`}
        </EntityLink>
        <span className="ml-auto flex shrink-0 items-center gap-2">
          {doc && s.src?.line && (
            <Link
              to={entityHref(doc.id, { lines: { start: s.src.line, end: s.src.endLine } })}
              className="inline-flex min-h-8 items-center gap-1 text-[11px] text-ink-2 no-underline hover:text-ink-1 max-md:min-h-11"
              title={`${s.src.path} 第 ${s.src.line} 行`}
            >
              <FileText className="size-3.5" aria-hidden />
              原文
            </Link>
          )}
          <SourceLink src={s.src} label="" className="min-h-8 max-md:min-h-11" />
        </span>
      </div>
      <Clamp lines={3} contentClassName="text-[12.5px] leading-relaxed text-ink-2">
        <MarkdownView text={s.text} inline docPath={s.src?.path} />
      </Clamp>
      {(s.landing || s.status || others.length > 0) && (
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
          {s.landing && <span>落点 <span className="text-ink-2">{mdToPlain(s.landing, 60)}</span></span>}
          {s.status && <span>状态 <span className="text-ink-2">{mdToPlain(s.status, 60)}</span></span>}
          {others.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-1">
              也在
              {others.map(v => (
                <EntityChip key={v} id={v} size="sm" showTitle={false} />
              ))}
            </span>
          )}
        </div>
      )}
      {s.prerequisites.length > 0 && (
        <div className="flex min-w-0 items-start gap-2 text-[12px]">
          <span className="shrink-0 pt-px text-[11px] text-ink-3">前提</span>
          <Clamp lines={2} contentClassName="text-ink-2">
            {s.prerequisites.map((p, i) => (
              <span key={i}>
                {i > 0 && '；'}
                <MarkdownView text={p} inline docPath={s.src?.path} />
              </span>
            ))}
          </Clamp>
        </div>
      )}
      {s.instantiatedAs && s.instantiatedAs.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-1 text-[11px] text-ink-3">
          已实例化为
          {s.instantiatedAs.map(id => (
            <StateChip key={id} id={id} size="sm" statusIcon showTitle={false} />
          ))}
        </div>
      )}
    </article>
  );
}
