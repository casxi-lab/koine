// Command palette (⌘K / Ctrl-K, "/"): full-text search over every entity and document, grouped by
// kind; with an empty query it lists recently opened entities and the site's pages. Frozen and
// archived documents are left out unless the toggle beside the input (off by default) includes them;
// legacy documents are marked. Loaded lazily
// by the shell on first open, so cmdk and MiniSearch stay out of the entry chunk; the index of ids
// and titles is built then, in a Web Worker (src/data/search.ts), and queries are answered there, so
// typing never waits for the index or a search on the main thread. The text shards are fetched only
// when the palette opens and merged as they arrive: until all have, a line under the input says how
// many have, and how many could not be read (their entities are found by id and title only), and
// every query runs again as each shard arrives. On touch devices the index exists only while the
// palette is open (searchStaysWarm).
//
// Keyboard: with each query the highlight goes to the first item (cmdk would keep an item of an
// earlier query that is still listed), and Enter typed before the results of the
// current query arrive opens their top hit once they do; on the toggle, Enter presses it. Text typed
// after ⌘K before this input had focus waits in the shell's typeahead (src/shell/typeahead.ts); the
// input takes it over when it takes focus, caret at the end, never selected, so the next key appends.

import { Command } from 'cmdk';
import { CornerDownLeft, History, LoaderCircle, Search } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import type { EntityKind, Lifecycle } from '@shared/model';
import { DATA_BASE, entityHref, update, useAtlas, useUi, useWhole, type Atlas } from '@/data';
import { openSearch, type SearchHit, type SearchIndex, type TextState } from '@/data/search';
import { cn } from '@/lib/cn';
import { displayId } from '@/lib/entity';
import { KIND_LABEL, KIND_ORDER } from '@/lib/labels';
import { useMediaQuery } from '@/lib/media';
import { NAV } from '@/shell/nav';
import { peekTypeahead, releaseTypeahead, takeTypeahead } from '@/shell/typeahead';
import { KindIcon } from './KindIcon';
import { ProjectBadge } from './ProjectBadge';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { Kbd } from './ui/kbd';

// One index per atlas (reopening the palette does not rebuild it, except on touch devices). `text`: the palette has been open,
// so the text shards are wanted too.
let cached: { atlas: Atlas; index: Promise<SearchIndex>; abort: AbortController; text: boolean } | undefined;

const TOUCH = '(pointer: coarse)';

/**
 * Whether the index may stay in memory while the palette is closed. In WebKit it takes some 375 MB
 * (its many small Maps, one per term, cost several times what they do in V8), which on a phone,
 * added to a canvas page, exceeds what iOS allows a tab. So on touch devices it is built only while
 * the palette is open and released when it closes.
 */
export function searchStaysWarm(): boolean {
  return !window.matchMedia?.(TOUCH).matches;
}

/**
 * Start building the search index of ids and titles for `atlas` (idempotent; it fetches no text).
 * The shell calls it on idle after the first paint where the index may stay warm, so the first ⌘K
 * finds it ready; the palette has it fetch the text shards when it opens (`text`). The index of the data the page had before is
 * released, and the new one fetches the text too when that one was to.
 */
export function warmSearch(atlas: Atlas, text = false): Promise<SearchIndex> {
  if (!cached || cached.atlas !== atlas) {
    text ||= !!cached?.text;
    releaseSearch();
    const abort = new AbortController();
    // The manifest of the text shards. Absolute, so the worker resolves it the same way under any base path.
    const url = new URL(`${DATA_BASE}search.json`, window.location.href).href;
    cached = { atlas, index: openSearch(atlas, url, abort.signal, update.files()), abort, text: false };
  }
  if (text && !cached.text) {
    cached.text = true;
    void cached.index.then(i => i.loadText(), () => {});
  }
  return cached.index;
}

/** Drop the index and its worker, cancelling a build still running; the next open builds again. */
function releaseSearch(): void {
  cached?.abort.abort();
  void cached?.index.then(i => i.dispose(), () => {});
  cached = undefined;
}

function useSearchIndex(open: boolean): SearchIndex | undefined {
  const atlas = useWhole().value;
  const [index, setIndex] = useState<SearchIndex>();
  const warm = !useMediaQuery(TOUCH);
  useEffect(() => {
    if (!warm && !open) {
      // Also when the device turned to touch while the palette was closed.
      if (cached) releaseSearch();
      setIndex(undefined);
      return;
    }
    // Opened on a phone that began with little: the shell loads the whole bundle, and until then the index is said to be made.
    if (!atlas) return;
    let live = true;
    // A build released on close rejects (aborted); there is nothing to show then. An open palette
    // fetches the text shards (once per index).
    void warmSearch(atlas, open).then(i => live && setIndex(i), () => {});
    return () => {
      live = false;
      if (!warm) {
        setIndex(undefined);
        releaseSearch();
      }
    };
  }, [atlas, open, warm]);
  return index;
}

const noSubscribe = () => () => {};

/** The text shards' state of `index` (re-renders on every change). */
function useTextState(index: SearchIndex | undefined): TextState | undefined {
  return useSyncExternalStore(index?.subscribe ?? noSubscribe, () => index?.text());
}

// One empty list, so the highlight (which compares lists by identity) does not reset every render.
const NO_HITS: SearchHit[] = [];

interface Answer { index?: SearchIndex; query: string; frozen: boolean; hits: SearchHit[] }
const NONE: Answer = { query: '', frozen: false, hits: NO_HITS };
/**
 * What stays of the last answer when the palette has `index`: of another one the hits, until this one has answered too, and nothing
 * while there is none. Never that other one, which holds the data it was made of.
 */
export function answerOf(last: Answer, index: SearchIndex | undefined): Answer {
  if (!last.index || last.index === index) return last;
  return index ? { ...NONE, index, hits: last.hits } : NONE;
}

/**
 * Hits of the latest query (with frozen and archived documents when `frozen`), asked again whenever
 * `text` changes (a text shard arrived); results of superseded queries are dropped, and the previous
 * hits stay on screen until the new ones arrive (`settled` is false meanwhile, but not while only
 * the text changed), also those of the index of the data before. None are shown without an index
 * (released when the palette closed on a touch device).
 */
function useHits(index: SearchIndex | undefined, query: string, frozen: boolean, text: TextState | undefined): { hits: SearchHit[]; settled: boolean } {
  const [last, setResult] = useState(NONE);
  const result = answerOf(last, index);
  if (result !== last) setResult(result);
  const q = query.trim();
  useEffect(() => {
    if (!index || !q) return;
    let live = true;
    void index.search(q, 80, { frozen }).then(hits => live && setResult({ index, query: q, frozen, hits }));
    return () => {
      live = false;
    };
  }, [index, q, frozen, text]);
  const current = !!index && result.index === index;
  return { hits: q && current ? result.hits : NO_HITS, settled: !q || (current && result.query === q && result.frozen === frozen) };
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
  const index = useSearchIndex(open);
  const lost = useWhole().status === 'error';
  // The first render shows what the typeahead holds; the input takes it over on focus.
  const [query, setQuery] = useState(() => (open ? peekTypeahead() ?? '' : ''));
  const inputRef = useRef<HTMLInputElement>(null);
  // Frozen and archived documents are searched only when asked for (documents.md#生命周期).
  const [frozen, setFrozen] = useState(false);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const text = useTextState(index);
  const { hits, settled } = useHits(index, query, frozen, text);
  const groups = useMemo(() => groupHits(hits), [hits]);
  const q = query.trim();

  // The highlighted item (cmdk value): the first, until the reader goes to another. That one stays where the list changes without
  // them, by a text shard or new data, while it is in it; when they ask for something else, it is the first again.
  const recentShown = useMemo(() => recent.filter(id => atlas.get(id)), [recent, atlas]);
  const firstValue = q ? (hits[0]?.id ?? '') : recentShown.length ? `recent:${recentShown[0]}` : `page:${NAV[0]?.to ?? '/'}`;
  const list: unknown = q ? hits : recentShown, asked = `${open} ${frozen} ${q}`;
  const [highlight, setHighlight] = useState({ list, asked, value: firstValue, first: firstValue });
  if (settled && (highlight.list !== list || highlight.asked !== asked)) {
    const { value } = highlight, chosen = highlight.asked === asked && value !== highlight.first;
    const there = q ? groups.some(g => g.hits.some(h => h.id === value)) : value.startsWith('page:') || recentShown.some(id => value === `recent:${id}`);
    setHighlight({ list, asked, value: chosen && there ? value : firstValue, first: firstValue });
  }

  const go = (to: string, id?: string) => {
    setOpen(false);
    if (id) pushRecent(id);
    navigate(to);
  };

  // Enter pressed while the hits on screen still belong to an earlier query (or typed into the
  // typeahead): open the top hit of the current query when it arrives.
  const pendingEnter = useRef<string | undefined>(undefined);
  const [enterTick, setEnterTick] = useState(0);
  useEffect(() => {
    const want = pendingEnter.current;
    if (want === undefined) return;
    if (want !== q) {
      pendingEnter.current = undefined;
      return;
    }
    if (!index || !settled) return;
    pendingEnter.current = undefined;
    const top = hits[0];
    if (top) go(entityHref(top.id), top.id);
  }, [q, index, settled, hits, enterTick]); // `go` only closes the palette and navigates

  // The caret goes to the end once a taken-over text is in the input.
  const caretToEnd = useRef(false);
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!caretToEnd.current || !el) return;
    caretToEnd.current = false;
    if (document.activeElement === el) el.setSelectionRange(el.value.length, el.value.length);
  }, [query]);

  /** Focus the input, taking over the typeahead's text; the caret at the end (Radix would select it). */
  const onOpenAutoFocus = (e: Event) => {
    e.preventDefault();
    const el = inputRef.current;
    if (!el) return;
    const typed = takeTypeahead();
    el.focus({ preventScroll: true });
    if (typed) {
      if (typed.text !== el.value) {
        setQuery(typed.text);
        caretToEnd.current = true;
      }
      if (typed.enter && typed.text.trim()) {
        pendingEnter.current = typed.text.trim();
        setEnterTick(t => t + 1);
      }
    }
    el.setSelectionRange(el.value.length, el.value.length);
  };
  /**
   * After a typeahead, focus goes back to what had it before (Radix would focus the hidden
   * typeahead). An unmount while the palette is still open (StrictMode's simulated remount) leaves
   * the focus in the input.
   */
  const onCloseAutoFocus = (e: Event) => {
    if (useUi.getState().paletteOpen) {
      e.preventDefault();
      return;
    }
    const back = releaseTypeahead();
    if (back === undefined) return;
    e.preventDefault();
    back?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
    // Under new data the hits on screen are still those of this query: the highlighted one is meant, and opens at once.
    const answered = hits.length > 0 && highlight.asked === asked;
    if (q && (!index || !settled) && !answered) {
      e.preventDefault();
      pendingEnter.current = q;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        hideClose
        className="top-[max(8px,env(safe-area-inset-top))] max-w-xl overflow-hidden p-0 md:top-[12vh]"
        data-testid="palette"
        onOpenAutoFocus={onOpenAutoFocus}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle className="sr-only">搜索</DialogTitle>
        <DialogDescription className="sr-only">搜索所有实体与文档，回车打开</DialogDescription>
        <Command
          shouldFilter={false}
          loop
          label="搜索"
          value={highlight.value}
          onValueChange={value => setHighlight(h => ({ ...h, value }))}
          onKeyDown={onKeyDown}
          className="flex max-h-[min(78dvh,560px)] flex-col"
        >
          <div className="flex items-center gap-2 border-b border-line px-3.5">
            <Search className="size-4 shrink-0 text-ink-3" />
            <Command.Input
              ref={inputRef}
              value={query}
              onValueChange={setQuery}
              placeholder="搜索任务、ADR、发现、文档、PR…"
              className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink-1 outline-none placeholder:text-ink-3 max-md:text-base"
              data-testid="palette-input"
            />
            {!index && !lost && <LoaderCircle className="size-4 shrink-0 animate-spin text-ink-3" aria-label="正在建立索引" />}
            <button
              type="button"
              aria-pressed={frozen}
              title="搜索结果包含冻结与归档的文档"
              // Keep the focus in the input.
              onMouseDown={e => e.preventDefault()}
              onClick={() => setFrozen(f => !f)}
              // Enter and Space press the button. The list's Enter (cmdk's, which opens the highlighted
              // item and prevents the click, and onKeyDown above) is the input's, not the button's.
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
              }}
              className={cn(
                'inline-flex h-7 shrink-0 items-center rounded-md border px-2 text-[12px] transition-colors max-md:h-9',
                frozen ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line text-ink-3 hover:border-line-strong',
              )}
              data-testid="palette-frozen"
            >
              含归档
            </button>
            <Kbd className="max-md:hidden">Esc</Kbd>
          </div>
          <TextStatus text={text} />
          <Command.List className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
            {q && index && settled && (
              <Command.Empty className="px-3 py-8 text-center text-sm text-ink-3">没有找到“{q}”</Command.Empty>
            )}
            {q && !index && (
              <div className="px-3 py-8 text-center text-sm text-ink-3">{lost ? '没有取到全部数据，现在搜不了。关上再打开会再取一次。' : '正在建立索引…'}</div>
            )}

            {!q && recentShown.length > 0 && (
              <Command.Group heading="最近打开" className="palette-group">
                {recentShown.map(id => {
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
                    <HitBody id={h.id} kind={h.kind} title={h.title} project={h.project} lifecycle={h.lifecycle} />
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
            {text && <span className="ml-auto tabular">{text.size} 项已索引</span>}
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The text shards while they arrive (how many have, of how many) and, once all have, the ones that
 * could not be read; nothing when every shard is in.
 */
function TextStatus({ text }: { text: TextState | undefined }) {
  if (!text?.started) return null;
  let line: string;
  if (text.textMissing) line = '正文索引没有取到：只按编号与标题搜索';
  else if (!text.done) {
    line = text.total ? `正在载入正文索引：${text.loaded}/${text.total} 片` : '正在载入正文索引…';
    if (text.failed) line += `，${text.failed} 片没有取到`;
  } else if (text.failed) line = `${text.failed} 片正文索引没有取到：其中的条目只按编号与标题搜索`;
  else return null;
  return (
    <div className="border-b border-line px-3.5 py-1.5 text-[11px] text-ink-3" role="status" data-testid="palette-text">
      {line}
    </div>
  );
}

function HitBody({ id, kind, title, project, lifecycle }: { id: string; kind: EntityKind; title: string; project?: string; lifecycle?: Lifecycle }) {
  const atlas = useAtlas();
  const shown = displayId(id, atlas.get(id));
  const sameAsTitle = shown === title;
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <span className={cn('shrink-0 font-mono text-[12px]', sameAsTitle ? 'text-ink-1' : 'text-ink-2')}>{shown}</span>
      {!sameAsTitle && <span className="min-w-0 flex-1 truncate">{title}</span>}
      {sameAsTitle && <span className="flex-1" />}
      {lifecycle === 'legacy' && (
        <span className="shrink-0 rounded border border-line px-1 text-[11px] text-ink-3" title="为冻结项目写成、等承接的文档" data-testid="palette-legacy">
          legacy
        </span>
      )}
      {project && <ProjectBadge project={project} size="sm" className="shrink-0 max-sm:hidden" />}
      <span className="sr-only">{KIND_LABEL[kind]}</span>
    </span>
  );
}
