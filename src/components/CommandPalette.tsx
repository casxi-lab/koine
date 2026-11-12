// Command palette (⌘K / Ctrl-K, "/"): full-text search over every entity and document, grouped by
// kind; with an empty query it lists recently opened entities and the site's pages. Loaded lazily
// by the shell on first open, so cmdk and MiniSearch stay out of the entry chunk; the index is
// built then, in a Web Worker (src/data/search.ts), and queries are answered there, so typing never
// waits for the index or a search on the main thread.

import { Command } from 'cmdk';
import { CornerDownLeft, History, LoaderCircle, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import type { EntityKind } from '@shared/model';
import { DATA_BASE, entityHref, useAtlas, useUi, type Atlas } from '@/data';
import { openSearch, type SearchHit, type SearchIndex } from '@/data/search';
import { cn } from '@/lib/cn';
import { displayId } from '@/lib/entity';
import { KIND_LABEL, KIND_ORDER } from '@/lib/labels';
import { NAV } from '@/shell/nav';
import { KindIcon } from './KindIcon';
import { ProjectBadge } from './ProjectBadge';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { Kbd } from './ui/kbd';

// One index per loaded atlas (reopening the palette does not rebuild it).
let cached: { atlas: Atlas; index: Promise<SearchIndex> } | undefined;

function useSearchIndex(): SearchIndex | undefined {
  const atlas = useAtlas();
  const [index, setIndex] = useState<SearchIndex>();
  useEffect(() => {
    if (!cached || cached.atlas !== atlas) {
      void cached?.index.then(i => i.dispose());
      // Absolute, so the worker resolves it the same way under any base path.
      cached = { atlas, index: openSearch(atlas, new URL(`${DATA_BASE}search.json`, window.location.href).href) };
    }
    let live = true;
    void cached.index.then(i => live && setIndex(i));
    return () => {
      live = false;
    };
  }, [atlas]);
  return index;
}

/**
 * Hits of the latest query; results of superseded queries are dropped, and the previous hits stay
 * on screen until the new ones arrive (`settled` is false meanwhile).
 */
function useHits(index: SearchIndex | undefined, query: string): { hits: SearchHit[]; settled: boolean } {
  const [result, setResult] = useState<{ query: string; hits: SearchHit[] }>({ query: '', hits: [] });
  const q = query.trim();
  useEffect(() => {
    if (!index || !q) return;
    let live = true;
    void index.search(q, 80).then(hits => live && setResult({ query: q, hits }));
    return () => {
      live = false;
    };
  }, [index, q]);
  return { hits: q ? result.hits : [], settled: !q || result.query === q };
}

const PER_GROUP = 8;

function groupHits(hits: SearchHit[]): { kind: EntityKind; hits: SearchHit[]; more: number }[] {
  const by = new Map<EntityKind, SearchHit[]>();
  for (const h of hits) {
    const a = by.get(h.kind);
    if (a) a.push(h);
    else by.set(h.kind, [h]);
  }
  // The best hit's kind first, then the fixed kind order.
  const first = hits[0]?.kind;
  const kinds = [...by.keys()].sort((a, b) =>
    a === first ? -1 : b === first ? 1 : KIND_ORDER.indexOf(a) - KIND_ORDER.indexOf(b),
  );
  return kinds.map(kind => {
    const all = by.get(kind)!;
    return { kind, hits: all.slice(0, PER_GROUP), more: Math.max(0, all.length - PER_GROUP) };
  });
}

const itemClass =
  'flex min-h-11 cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-ink-1 ' +
  'data-[selected=true]:bg-wash-strong md:min-h-9';

export default function CommandPalette() {
  const atlas = useAtlas();
  const open = useUi(s => s.paletteOpen);
  const setOpen = useUi(s => s.setPaletteOpen);
  const recent = useUi(s => s.recent);
  const pushRecent = useUi(s => s.pushRecent);
  const navigate = useNavigate();
  const index = useSearchIndex();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const { hits, settled } = useHits(index, query);
  const groups = useMemo(() => groupHits(hits), [hits]);

  const go = (to: string, id?: string) => {
    setOpen(false);
    if (id) pushRecent(id);
    navigate(to);
  };

  const q = query.trim();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        hideClose
        className="top-[max(8px,env(safe-area-inset-top))] max-w-xl overflow-hidden p-0 md:top-[12vh]"
        data-testid="palette"
      >
        <DialogTitle className="sr-only">搜索</DialogTitle>
        <DialogDescription className="sr-only">搜索所有实体与文档，回车打开</DialogDescription>
        <Command shouldFilter={false} loop label="搜索" className="flex max-h-[min(78dvh,560px)] flex-col">
          <div className="flex items-center gap-2 border-b border-line px-3.5">
            <Search className="size-4 shrink-0 text-ink-3" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="搜索任务、ADR、发现、文档、PR…"
              className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink-1 outline-none placeholder:text-ink-3 max-md:text-base"
              data-testid="palette-input"
            />
            {!index && <LoaderCircle className="size-4 shrink-0 animate-spin text-ink-3" aria-label="正在建立索引" />}
            <Kbd className="max-md:hidden">Esc</Kbd>
          </div>
          <Command.List className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
            {q && index && settled && (
              <Command.Empty className="px-3 py-8 text-center text-sm text-ink-3">没有找到“{q}”</Command.Empty>
            )}
            {q && !index && <div className="px-3 py-8 text-center text-sm text-ink-3">正在建立索引…</div>}

            {!q && recent.length > 0 && (
              <Command.Group heading="最近打开" className="palette-group">
                {recent.map(id => {
                  const e = atlas.get(id);
                  if (!e) return null;
                  return (
                    <Command.Item key={id} value={`recent:${id}`} onSelect={() => go(entityHref(id), id)} className={itemClass}>
                      <History className="size-4 shrink-0 text-ink-3" />
                      <HitBody id={id} kind={e.kind} title={e.title} project={e.project} />
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}
            {!q && (
              <Command.Group heading="页面" className="palette-group">
                {NAV.map(n => {
                  const Icon = n.icon;
                  return (
                    <Command.Item key={n.to} value={`page:${n.to}`} onSelect={() => go(n.to)} className={itemClass}>
                      <Icon className="size-4 shrink-0 text-ink-3" />
                      <span>{n.label}</span>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}

            {groups.map(g => (
              <Command.Group
                key={g.kind}
                heading={
                  <span className="flex items-center gap-1.5">
                    {KIND_LABEL[g.kind]}
                    {g.more > 0 && <span className="font-normal text-ink-3">另有 {g.more} 项</span>}
                  </span>
                }
                className="palette-group"
              >
                {g.hits.map(h => (
                  <Command.Item key={h.id} value={h.id} onSelect={() => go(entityHref(h.id), h.id)} className={itemClass} data-testid="palette-item">
                    <KindIcon kind={h.kind} className="size-4 shrink-0 text-ink-3" />
                    <HitBody id={h.id} kind={h.kind} title={h.title} project={h.project} />
                  </Command.Item>
                ))}
              </Command.Group>
            ))}
          </Command.List>
          <div className="hidden items-center gap-3 border-t border-line px-3.5 py-2 text-[11px] text-ink-3 md:flex">
            <span className="inline-flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> 选择
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>
                <CornerDownLeft className="size-3" />
              </Kbd>
              打开
            </span>
            {index && <span className="ml-auto tabular">{index.size} 项已索引</span>}
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function HitBody({ id, kind, title, project }: { id: string; kind: EntityKind; title: string; project?: string }) {
  const atlas = useAtlas();
  const shown = displayId(id, atlas.get(id));
  const sameAsTitle = shown === title;
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <span className={cn('shrink-0 font-mono text-[12px]', sameAsTitle ? 'text-ink-1' : 'text-ink-2')}>{shown}</span>
      {!sameAsTitle && <span className="min-w-0 flex-1 truncate">{title}</span>}
      {sameAsTitle && <span className="flex-1" />}
      {project && <ProjectBadge project={project} size="sm" className="shrink-0 max-sm:hidden" />}
      <span className="sr-only">{KIND_LABEL[kind]}</span>
    </span>
  );
}
