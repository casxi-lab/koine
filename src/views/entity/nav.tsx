// Section navigation of the entity pages: a sticky rail on wide screens (sections, and under
// "原文" the document's headings) and a sticky strip under the top bar on narrow ones, both
// following the scroll position. Jumps keep the URL hash in sync without history entries.

import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { cn } from '@/lib/cn';

export interface NavSection {
  id: string;
  label: string;
  count?: number;
  /** Nested entries (document headings under 原文). */
  children?: { id: string; label: string; depth: number }[];
}

const readingLine = () => (window.innerWidth >= 1024 ? 96 : 140);

/** Id of the last element (of `ids`, in document order) whose top has passed the reading line. */
export function useScrollSpy(ids: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join('|');
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = readingLine();
      let cur: string | undefined = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - line <= 0) cur = id;
      }
      setActive(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    // Content growing below (progressively mounted document chunks, loaded sections) resizes the
    // body many times in a row: measure once it settles, not on every frame (each measure reads
    // every target's position and so lays out chunks the browser would otherwise skip).
    let settle = 0;
    const onResize = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(onScroll, 200);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    return () => {
      window.clearTimeout(settle);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}

/** Scroll to an element by id and record it in the hash (no history entry). */
export function useJump() {
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = useReducedMotion();
  return useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      const hash = `#${encodeURIComponent(id)}`;
      if (location.hash !== hash) {
        navigate({ pathname: location.pathname, search: location.search, hash }, { replace: true, preventScrollReset: true });
      }
    },
    [navigate, location.pathname, location.search, location.hash, reduce],
  );
}

/** Once `ready`, scroll to the element named by the URL hash (retrying while content mounts). */
export function useHashScroll(ready: boolean, skip = false) {
  const location = useLocation();
  const done = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!ready || skip || !location.hash || done.current === location.hash) return;
    let id: string;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      id = location.hash.slice(1);
    }
    let tries = 0;
    let raf = 0;
    const attempt = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ block: 'start' });
        done.current = location.hash;
        return;
      }
      if (++tries < 40) raf = requestAnimationFrame(attempt);
    };
    raf = requestAnimationFrame(attempt);
    return () => cancelAnimationFrame(raf);
  }, [ready, skip, location.hash]);
}

function Count({ n }: { n?: number }) {
  if (n === undefined) return null;
  return <span className="tabular text-[11px] text-ink-3">{n}</span>;
}

/** Vertical rail (≥ lg). `active` may name a section or one of its children. */
export function SectionRail({ sections, active, onJump, className }: { sections: NavSection[]; active?: string; onJump: (id: string) => void; className?: string }) {
  const owner = sections.find(s => s.id === active || s.children?.some(c => c.id === active))?.id;
  return (
    <nav aria-label="本页章节" className={cn('flex min-h-0 flex-col', className)}>
      <div className="mb-2 px-3 text-[11px] font-medium text-ink-3">本页</div>
      <ul className="scrollbar-thin relative flex min-h-0 flex-col overflow-y-auto border-l border-line">
        {sections.map(s => {
          const on = s.id === owner;
          return (
            <li key={s.id} className="relative">
              {on && (
                <motion.span
                  layoutId="entity-rail-mark"
                  aria-hidden
                  className="absolute -left-px top-1 h-6 w-[2px] rounded-full bg-ink-1"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <a
                href={`#${s.id}`}
                onClick={e => {
                  e.preventDefault();
                  onJump(s.id);
                }}
                aria-current={on ? 'location' : undefined}
                className={cn(
                  'flex h-8 items-center justify-between gap-2 pl-3 pr-2 text-[13px] no-underline transition-colors',
                  on ? 'font-medium text-ink-1' : 'text-ink-2 hover:text-ink-1',
                )}
              >
                <span className="min-w-0 truncate">{s.label}</span>
                <Count n={s.count} />
              </a>
              {s.children && s.children.length > 0 && (
                <ul className="mb-1 flex flex-col">
                  {s.children.map(c => {
                    const here = c.id === active;
                    return (
                      <li key={c.id}>
                        <a
                          href={`#${encodeURIComponent(c.id)}`}
                          onClick={e => {
                            e.preventDefault();
                            onJump(c.id);
                          }}
                          aria-current={here ? 'location' : undefined}
                          className={cn(
                            'block truncate py-[3px] pr-2 text-[12px] leading-snug no-underline transition-colors',
                            c.depth <= 2 ? 'pl-5' : 'pl-8',
                            here ? 'font-medium text-ink-1' : 'text-ink-3 hover:text-ink-1',
                          )}
                          title={c.label}
                        >
                          {c.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Horizontal strip (< lg), sticky under the top bar; the active chip scrolls into view. */
export function SectionStrip({ sections, active, onJump, className }: { sections: NavSection[]; active?: string; onJump: (id: string) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const owner = sections.find(s => s.id === active || s.children?.some(c => c.id === active))?.id;
  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>(`[data-section="${owner}"]`);
    if (!box || !el) return;
    const left = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: 'auto' });
  }, [owner]);
  return (
    <nav
      aria-label="本页章节"
      className={cn(
        'sticky top-[calc(var(--nav-h)+env(safe-area-inset-top))] z-10 -mx-4 border-b border-line bg-plane/90 backdrop-blur-md supports-[backdrop-filter]:bg-plane/75 md:-mx-8',
        className,
      )}
    >
      <div ref={ref} className="flex gap-1 overflow-x-auto px-3 py-1.5 md:px-7 [scrollbar-width:none]">
        {sections.map(s => {
          const on = s.id === owner;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              data-section={s.id}
              onClick={e => {
                e.preventDefault();
                onJump(s.id);
              }}
              aria-current={on ? 'location' : undefined}
              className={cn(
                'relative isolate flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] no-underline transition-colors',
                on ? 'font-medium text-ink-1' : 'text-ink-2',
              )}
            >
              {on && (
                <motion.span
                  layoutId="entity-strip-mark"
                  aria-hidden
                  className="absolute inset-x-1 inset-y-1.5 -z-10 rounded-md bg-wash-strong"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              {s.label}
              <Count n={s.count} />
            </a>
          );
        })}
      </div>
    </nav>
  );
}
