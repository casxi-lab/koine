// Application shell: desktop sidebar + top bar, phone top bar + bottom navigation with a "更多"
// sheet, the data gate around the routed page, the command palette and keyboard shortcuts. While a
// past day is selected, the as-of strip sits in the sticky top bar (inline, never over the page).
//
// The palette module is lazy (cmdk and MiniSearch stay out of the entry chunk) but warmed up: once
// the atlas is ready, on idle, the shell loads the module and, except on touch devices
// (searchStaysWarm), starts building the search index of ids and titles (warmSearch; the text shards
// are fetched when the palette opens), so the first ⌘K opens at once. What is typed after ⌘K before the palette's input
// has focus lands in a hidden input (./typeahead) and becomes its query, caret at the end.
//
// A phone opened at the overview or the board begins with little (SMALL in src/data/bundle.ts): the shell loads the whole
// when another page, the palette or a past day is opened, or the window gets the desktop's width.

import { Ellipsis, Search } from 'lucide-react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Suspense, lazy, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router';
import { ACTIVE_PROJECTS } from '@shared/config';
import { Button } from '@/components/ui/button';
import { Kbd, MOD_KEY } from '@/components/ui/kbd';
import { Sheet } from '@/components/ui/sheet';
import { TooltipProvider } from '@/components/ui/tooltip';
import { isSmallPage, loadWhole, useAtlasState, useUi, useWhole } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime, shortSha } from '@/lib/format';
import { useIsDesktop } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import { AsOfBanner, AsOfControl } from './AsOfControl';
import { DataGate, PageSkeleton } from './DataGate';
import { LiveStrip } from './LiveStrip';
import { RefreshButton } from './RefreshButton';
import { UpdateBanner } from './UpdateBanner';
import { NAV, NAV_GROUP_LABEL, navItemFor, type NavItem } from './nav';
import { ThemeSegmented } from './ThemeToggle';
import { cancelTypeahead, openPalette } from './typeahead';

type PaletteModule = typeof import('@/components/CommandPalette');
let paletteModule: PaletteModule | undefined;
let palettePromise: Promise<PaletteModule> | undefined;
/** Load the palette module once (lazy chunk); later renders use it without suspending. */
function loadPalette(): Promise<PaletteModule> {
  palettePromise ??= import('@/components/CommandPalette').then(m => (paletteModule = m));
  return palettePromise;
}
const LazyPalette = lazy(loadPalette);
/** Lazy, for it brings the overview's and the board's own code; the bars do without it where that cannot be loaded. */
const Waiting = lazy(() => import('./Waiting').catch(() => ({ default: () => null })));

/** Route handle: `{ layout: 'full' }` drops the page width limit (graphs, roadmap). */
export interface RouteHandle {
  layout?: 'full';
}

export function AppShell() {
  const location = useLocation();
  const matches = useMatches();
  const full = matches.some(m => (m.handle as RouteHandle | undefined)?.layout === 'full');
  const [moreOpen, setMoreOpen] = useState(false);
  const reduce = useReducedMotion();
  usePaletteShortcuts();
  useAsOfRootFlag();
  const whole = useWholeWhereNeeded(location.pathname);

  // Close the "更多" sheet on navigation.
  useEffect(() => setMoreOpen(false), [location.pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={300} skipDelayDuration={200}>
        <div className="min-h-dvh">
          <Sidebar />
          <div className="flex min-h-dvh min-w-0 flex-col md:pl-60">
            <TopBar />
            {/* Safe-area padding sits on a wrapper: the .safe-* utilities set padding and would
                override the page padding if both were on one element. */}
            <div className="safe-x flex min-w-0 flex-1 flex-col">
              <main
                id="main"
                className={cn(
                  'min-w-0 flex-1 px-4 pt-5 md:px-8 md:pt-6',
                  'pb-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+1.5rem)] md:pb-12',
                  !full && 'mx-auto w-full max-w-[1320px]',
                )}
              >
                <UpdateBanner />
                <DataGate whole={whole}>
                  <Suspense fallback={<PageSkeleton />}>
                    <motion.div
                      key={location.pathname}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
                      className="min-w-0"
                    >
                      <Outlet />
                    </motion.div>
                  </Suspense>
                </DataGate>
              </main>
            </div>
          </div>
          <BottomNav onMore={() => setMoreOpen(true)} moreOpen={moreOpen} />
          <Sheet open={moreOpen} onOpenChange={setMoreOpen} title="更多" mode="drawer">
            <MoreSheetBody />
          </Sheet>
          <PaletteHost />
          {/* An address stands where it stood before, but for a step within a page that is to leave it where it is. */}
          <ScrollRestoration getKey={l => ((l.state as { stay?: boolean } | null)?.stay ? l.key : l.pathname + l.search)} />
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}

// ------------------------------------------------------------------------------------------------

function Brand({ compact }: { compact?: boolean }) {
  // The shell is drawn before the bundle is read; reading it configures the founded projects (buildAtlas,
  // shared/config.ts configureProjects). Subscribing to it draws the stripes again once it is in.
  useAtlasState();
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-md text-ink-1 no-underline" aria-label="atlas 总览">
      <span
        aria-hidden
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-lg bg-ink-1 text-[17px] font-semibold leading-none text-surface',
          compact ? 'absolute left-2 top-1/2 -translate-y-1/2 max-[360px]:hidden' : 'relative',
        )}
      >
        ξ
        {/* One stripe per founded project, in lane order, in its colour. */}
        <span className="absolute inset-x-1.5 bottom-[3px] flex h-[2px] gap-[2px]">
          {ACTIVE_PROJECTS.map(p => <span key={p} className="flex-1 rounded-full" style={{ background: projectColor(p) }} />)}
        </span>
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="text-[15px] font-semibold tracking-[-0.01em]">atlas</span>
          <span className="text-[11px] text-ink-3">项目全景</span>
        </span>
      )}
      {compact && <span className="text-[15px] font-semibold tracking-[-0.01em]">atlas</span>}
    </Link>
  );
}

function navActive(item: NavItem, pathname: string) {
  return navItemFor(pathname)?.to === item.to;
}

function Sidebar() {
  const { pathname } = useLocation();
  const desktop = useIsDesktop();
  const groups = (['views', 'lists', 'meta'] as const).map(g => ({ g, items: NAV.filter(n => n.group === g) }));
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface md:flex" aria-label="主导航">
      <div className="flex h-[var(--bar-h)] shrink-0 items-center px-4">
        <Brand />
      </div>
      <nav className="scrollbar-thin flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-3">
        {groups.map(({ g, items }) => (
          <div key={g} className="flex flex-col gap-0.5">
            <div className="px-2 pb-1 text-[11px] font-medium text-ink-3">{NAV_GROUP_LABEL[g]}</div>
            {items.map(item => {
              const active = navActive(item, pathname);
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] no-underline transition-colors',
                    active ? 'bg-wash-strong font-medium text-ink-1' : 'text-ink-2 hover:bg-wash hover:text-ink-1',
                  )}
                >
                  <Icon className={cn('size-4 shrink-0', active ? 'text-ink-1' : 'text-ink-3')} />
                  {item.label}
                  {desktop && item.to === '/decisions' && <Suspense fallback={null}><Waiting side /></Suspense>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
      <DataInfo className="border-t border-line px-4 py-3" />
    </aside>
  );
}

/** Generation time and casxi-build head of the loaded bundle. */
function DataInfo({ className }: { className?: string }) {
  const s = useAtlasState();
  if (s.status !== 'ready') return <div className={cn('text-[11px] text-ink-3', className)}>{s.status === 'error' ? '未加载数据' : '正在加载数据…'}</div>;
  const core = s.value.core;
  const build = s.value.repos.get('casxi-build');
  return (
    <div className={cn('flex flex-col gap-0.5 text-[11px] leading-snug text-ink-3', className)}>
      <span>
        生成于 <span className="tabular text-ink-2">{formatTime(core.generatedAt)}</span>
      </span>
      {build && (
        <span>
          casxi-build <span className="font-mono text-ink-2">{shortSha(build.head)}</span>
        </span>
      )}
    </div>
  );
}

function TopBar() {
  const { pathname } = useLocation();
  const here = navItemFor(pathname);
  return (
    <header className="safe-top safe-x sticky top-0 z-20 border-b border-line bg-plane/85 backdrop-blur-md supports-[backdrop-filter]:bg-plane/70">
      <div className="flex h-[var(--bar-h)] items-center gap-1 px-2 md:gap-2 md:px-8 lg:gap-3">
        {/* Phone: brand + icon buttons (≥44 px). The live strip is under the brand's word, and the mark beside
            both; below 360 px the mark gives its place to the strip. */}
        <div className="relative flex min-w-0 flex-1 flex-col justify-center pl-[2.625rem] max-[360px]:pl-2 md:hidden">
          <div className="flex min-w-0 items-center gap-2 leading-5">
            <Brand compact />
            {here && pathname !== '/' && <span className="truncate text-sm text-ink-3">· {here.label}</span>}
          </div>
          <LiveStrip />
        </div>
        <div className="flex items-center md:hidden">
          <Button variant="ghost" size="touch" aria-label="搜索" onClick={openPalette} data-testid="search-button-mobile">
            <Search />
          </Button>
          <RefreshButton compact />
          <AsOfControl compact />
        </div>
        {/* Desktop: search field, live strip, as-of + theme. The first two share the width the buttons leave.
            Below lg the refresh and as-of buttons give up their words for it and the search field its key
            hints; the search field shrinks first, down to its icon. */}
        <button
          type="button"
          onClick={openPalette}
          className="hidden h-9 min-w-10 max-w-md flex-[3_9_14rem] items-center gap-2 rounded-lg border border-line bg-surface px-3 text-left text-[13px] text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 md:flex lg:flex-[3_1_14rem]"
          data-testid="search-button"
        >
          <Search className="size-4 shrink-0" />
          <span className="flex-1 truncate">搜索任务、ADR、发现、文档…</span>
          <span className="hidden shrink-0 gap-0.5 lg:flex">
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        <LiveStrip className="hidden min-w-14 flex-[1_1_18rem] md:block" />
        <div className="ml-auto hidden shrink-0 items-center gap-2 md:flex">
          <RefreshButton />
          <AsOfControl />
          <ThemeSegmented />
        </div>
      </div>
      <AsOfBanner />
    </header>
  );
}

/** The page belongs to the "更多" sheet: a nav item that is not in the bottom bar. */
export function inMoreSheet(pathname: string): boolean {
  const item = navItemFor(pathname);
  return !!item && !item.primary;
}

function BottomNav({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
  const { pathname } = useLocation();
  const phone = !useIsDesktop();
  const items = NAV.filter(n => n.primary).sort((a, b) => a.primary! - b.primary!);
  // 更多 is the current cell on the pages its sheet lists (entity pages /e/… belong to no cell).
  const moreHere = inMoreSheet(pathname);
  const moreActive = moreOpen || moreHere;
  const cell = 'relative flex min-h-[var(--bottom-nav-h)] flex-1 flex-col items-center justify-center gap-1 text-[11px] no-underline transition-colors';
  return (
    <nav
      className="safe-bottom safe-x fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md md:hidden"
      aria-label="主导航"
    >
      <div className="flex">
        {items.map(item => {
          const active = navActive(item, pathname);
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} aria-current={active ? 'page' : undefined} className={cn(cell, active ? 'font-medium text-ink-1' : 'text-ink-3')}>
              <NavGlyph active={active}>
                <Icon className="size-5" strokeWidth={active ? 2.25 : 1.9} />
              </NavGlyph>
              <span>{item.short ?? item.label}{phone && item.to === '/decisions' && <Suspense fallback={null}><Waiting /></Suspense>}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          className={cn(cell, moreActive ? 'font-medium text-ink-1' : 'text-ink-3')}
          aria-haspopup="dialog"
          aria-current={moreHere ? 'page' : undefined}
          data-testid="bottom-nav-more"
        >
          <NavGlyph active={moreActive}>
            <Ellipsis className="size-5" />
          </NavGlyph>
          更多
        </button>
      </div>
    </nav>
  );
}

function NavGlyph({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', active && 'bg-wash-strong')}>{children}</span>
  );
}

function MoreSheetBody() {
  const { pathname } = useLocation();
  const items = NAV.filter(n => !n.primary);
  return (
    <div className="flex flex-col gap-5">
      <nav className="grid grid-cols-2 gap-2" aria-label="更多页面">
        {items.map(item => {
          const active = navActive(item, pathname);
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-12 items-center gap-3 rounded-xl border px-3 text-sm no-underline transition-colors',
                active ? 'border-ink-1/40 bg-wash-strong font-medium text-ink-1' : 'border-line bg-surface text-ink-1 hover:bg-wash',
              )}
            >
              <Icon className="size-5 shrink-0 text-ink-2" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
      <div className="flex flex-col gap-2">
        <div className="text-xs font-medium text-ink-3">主题</div>
        <ThemeSegmented size="md" withText />
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs font-medium text-ink-3">截至</div>
        <AsOfControl />
      </div>
      <DataInfo className="border-t border-line pt-3" />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------

/** Whether what is open needs the whole bundle and ledger, which are then loaded; also for the palette and the width of a desktop, which show nothing else for it. */
function useWholeWhereNeeded(pathname: string): boolean {
  const past = useUi(s => s.asOf !== undefined);
  const search = useUi(s => s.paletteOpen);
  const desktop = useIsDesktop();
  const page = past || !isSmallPage(pathname);
  const needed = page || search || desktop;
  // Also each time the palette is opened: what could not be had is tried again.
  useEffect(() => {
    if (needed) loadWhole();
  }, [needed, search]);
  return page;
}

/**
 * <html data-asof> while a past day is selected: index.css then adds the as-of strip to --nav-h, so
 * sticky page parts, anchors, full-height pages and side panels (portals included) clear it.
 */
function useAsOfRootFlag() {
  const active = useUi(s => s.asOf !== undefined);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-asof', active);
    return () => root.removeAttribute('data-asof');
  }, [active]);
}

/**
 * ⌘K / Ctrl-K toggles the palette anywhere; "/" opens it outside text fields. Opening starts the
 * typeahead in the same event, so the keys that follow are kept.
 */
function usePaletteShortcuts() {
  const setPaletteOpen = useUi(s => s.setPaletteOpen);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (useUi.getState().paletteOpen) setPaletteOpen(false);
        else openPalette();
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const t = e.target as HTMLElement | null;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        e.preventDefault();
        openPalette();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPaletteOpen]);
}

/** When the browser is idle (or after `timeout` ms where requestIdleCallback is missing). */
function onIdle(fn: () => void, timeout = 2000): () => void {
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(fn, { timeout });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(fn, 200);
  return () => window.clearTimeout(id);
}

/**
 * The palette: warmed up on idle once the atlas is ready (module, and the search index where it
 * may stay warm), mounted on first open. What is typed between opening and the palette's input taking focus waits in the
 * typeahead (./typeahead), which the palette takes over.
 */
function PaletteHost() {
  const open = useUi(s => s.paletteOpen);
  const ready = useAtlasState().status === 'ready';
  // The index is that of the whole bundle.
  const atlas = useWhole().value;
  const [mounted, setMounted] = useState(false);
  // Re-renders once the module is there (it is read from `paletteModule`).
  const [, setLoaded] = useState(() => !!paletteModule);

  // Warm-up: load the chunk and start the index on idle after the first paint with data.
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const cancel = onIdle(() => {
      void loadPalette().then(m => {
        if (!live) return;
        setLoaded(true);
        if (atlas && m.searchStaysWarm()) void m.warmSearch(atlas).catch(() => {});
      });
    });
    return () => {
      live = false;
      cancel();
    };
  }, [ready, atlas]);

  useEffect(() => {
    if (!open) {
      // Closed before the palette took the typed text over (⌘K again, Esc while it loads).
      cancelTypeahead();
      return;
    }
    setMounted(true);
    if (!paletteModule) void loadPalette().then(() => setLoaded(true));
  }, [open]);

  if (!mounted || !ready) return null;
  const Palette = paletteModule?.default;
  if (Palette) return <Palette />;
  return (
    <Suspense fallback={null}>
      <LazyPalette />
    </Suspense>
  );
}
