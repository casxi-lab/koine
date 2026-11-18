// Section navigation of long entity pages: a sticky vertical rail on wide screens and a sticky,
// horizontally scrolling strip under the top bar on narrow ones, both following the scroll
// position (scroll spy). Jumping keeps the URL hash in sync (replace, no history entries).

import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { cn } from '@/lib/cn';

export interface NavSection {
  id: string;
  label: string;
  count?: number;
  /** Draw attention (e.g. unchecked criteria of an active task). */
  flag?: boolean;
}

/** Id of the section whose top has passed the reading line (just below the sticky bars). */
export function useScrollSpy(ids: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join('|');
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = window.innerWidth >= 1024 ? 96 : 136;
      let cur: string | undefined = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - line <= 0) cur = id;
      }
      const doc = document.documentElement;
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // Content that loads or filters later moves the sections without a scroll event.
    const ro = new ResizeObserver(onScroll);
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}

/** Scroll to a section and record it in the hash (no history entry). */
export function useJump() {
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = useReducedMotion();
  return useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (location.hash !== `#${id}`) {
        navigate({ pathname: location.pathname, search: location.search, hash: `#${id}` }, { replace: true, preventScrollReset: true });
      }
    },
    [navigate, location.pathname, location.search, location.hash, reduce],
  );
}

/** On first render, scroll to the section named in the URL hash (once its content exists). */
export function useInitialHashScroll(ready: boolean) {
  const location = useLocation();
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current || !location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ block: 'start' });
        done.current = true;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [ready, location.hash]);
}

function Count({ n, flag }: { n?: number; flag?: boolean }) {
  if (n === undefined) return null;
  return <span className={cn('tabular text-[11px]', flag ? 'font-semibold text-ink-1' : 'text-ink-3')}>{n}</span>;
}

/** Vertical rail (≥ lg). */
export function SectionRail({ sections, active, onJump, className }: { sections: NavSection[]; active?: string; onJump: (id: string) => void; className?: string }) {
  return (
    <nav aria-label="本页章节" className={cn('flex flex-col', className)}>
      <div className="mb-2 px-3 text-[11px] font-medium text-ink-3">本页</div>
      <ul className="relative flex flex-col border-l border-line">
        {sections.map(s => {
          const on = s.id === active;
          return (
            <li key={s.id} className="relative">
              {on && (
                <motion.span
                  layoutId="section-rail-mark"
                  aria-hidden
                  className="absolute inset-y-1 -left-px w-[2px] rounded-full bg-ink-1"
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
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  {s.label}
                  {s.flag && <span aria-label="需关注" className="size-1.5 shrink-0 rounded-full bg-active" />}
                </span>
                <Count n={s.count} flag={s.flag} />
              </a>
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
  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>(`[data-section="${active}"]`);
    if (!box || !el) return;
    const left = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: 'auto' });
  }, [active]);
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
          const on = s.id === active;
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
                  layoutId="section-strip-mark"
                  aria-hidden
                  className="absolute inset-x-1 inset-y-1.5 -z-10 rounded-md bg-wash-strong"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              {s.label}
              {s.flag && <span aria-label="需关注" className="size-1.5 rounded-full bg-active" />}
              <Count n={s.count} flag={s.flag} />
            </a>
          );
        })}
      </div>
    </nav>
  );
}
