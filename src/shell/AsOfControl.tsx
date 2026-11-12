// "截至" (as of) time travel. The control sets the global as-of day; it is mirrored in the URL as
// `?asof=YYYY-MM-DD` (shareable, survives reloads and in-site navigation) and in useUi().asOf.
// Pages read it with useAsOf() / statusAt / countsAt / phaseAt from src/data/asof.ts.
//
// The shell mounts several AsOfControl instances (phone and desktop top bars, the "更多" sheet);
// exactly one of them owns the URL sync and the floating "正在查看 … 的状态" banner.

import { CalendarClock, ChevronLeft, ChevronRight, History, RotateCcw } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router';
import type { Checkpoint, Day, Doc, Tag, Version } from '@shared/model';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAtlasState, useUi } from '@/data';
import { ASOF_PARAM, dayOfTime, isDay } from '@/data/asof';
import { cn } from '@/lib/cn';
import { dayOf } from '@/lib/format';

const shiftDay = (day: string, days: number) => {
  const t = Date.parse(`${day}T12:00:00Z`) + days * 86400000;
  return new Date(t).toISOString().slice(0, 10);
};

// ------------------------------------------------------------------------------------------------
// Ownership: the first mounted instance syncs the URL and renders the banner; when it unmounts the
// next instance takes over.

const owners: object[] = [];
const ownerListeners = new Set<() => void>();
const notifyOwners = () => ownerListeners.forEach(l => l());

function useIsOwner(): boolean {
  const token = useRef<object>({});
  useEffect(() => {
    const t = token.current;
    owners.push(t);
    notifyOwners();
    return () => {
      const i = owners.indexOf(t);
      if (i >= 0) owners.splice(i, 1);
      notifyOwners();
    };
  }, []);
  return useSyncExternalStore(
    cb => {
      ownerListeners.add(cb);
      return () => ownerListeners.delete(cb);
    },
    () => owners[0] === token.current,
    () => false,
  );
}

/**
 * Two-way sync between `?asof=` and the store. The side that changed wins; when a navigation drops
 * the parameter (links do not carry it), the store re-stamps the URL so the view stays shareable.
 */
function useAsOfUrlSync(enabled: boolean) {
  const [params, setParams] = useSearchParams();
  const asOf = useUi(s => s.asOf);
  const setAsOf = useUi(s => s.setAsOf);
  const prev = useRef<{ store?: Day; url?: Day; init: boolean }>({ init: false });
  const raw = params.get(ASOF_PARAM);
  const url = isDay(raw) ? raw : undefined;

  useEffect(() => {
    if (!enabled) return;
    const write = (day: Day | undefined) =>
      setParams(
        prevParams => {
          const next = new URLSearchParams(prevParams);
          if (day) next.set(ASOF_PARAM, day);
          else next.delete(ASOF_PARAM);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    const p = prev.current;
    const storeChanged = !p.init || asOf !== p.store;
    const urlChanged = !p.init || url !== p.url;
    p.init = true;
    p.store = asOf;
    p.url = url;
    if (url === asOf) {
      if (raw !== null && !url) write(undefined); // an invalid ?asof= value: drop it
      return;
    }
    if (urlChanged && url !== undefined) setAsOf(url);
    else if (storeChanged || (urlChanged && url === undefined)) write(asOf);
  }, [enabled, url, raw, asOf, setAsOf, setParams]);
}

// ------------------------------------------------------------------------------------------------

interface Moment {
  key: string;
  day: Day;
  label: string;
}

/** Earliest day of the data and notable days (tags, tagged checkpoints, version instantiations). */
function useMoments(): { min?: Day; moments: Moment[] } {
  const s = useAtlasState();
  return useMemo(() => {
    if (s.status !== 'ready') return { moments: [] };
    const atlas = s.value;
    let min: Day | undefined;
    for (const d of atlas.docs.values()) {
      const c = (d as Doc).created?.t;
      if (c) {
        const day = dayOfTime(c);
        if (!min || day < min) min = day;
      }
    }
    const out: Moment[] = [];
    for (const t of atlas.ofKind('tag') as Tag[]) if (t.t) out.push({ key: t.id, day: dayOfTime(t.t), label: `标签 ${t.title}` });
    for (const c of atlas.ofKind('checkpoint') as Checkpoint[]) {
      if (c.tagged?.day && !c.tagged.entity) out.push({ key: c.id, day: c.tagged.day, label: `检查点 ${c.id}` });
    }
    for (const v of atlas.ofKind('version') as Version[]) {
      const plan = v.plan ? atlas.docs.get(v.plan) : undefined;
      if (v.instantiated && plan?.created?.t) out.push({ key: v.id, day: dayOfTime(plan.created.t), label: `${v.id} 实例化` });
    }
    out.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.label.localeCompare(b.label)));
    return { min, moments: out };
  }, [s]);
}

export function AsOfControl({ compact, className }: { compact?: boolean; className?: string }) {
  const owner = useIsOwner();
  useAsOfUrlSync(owner);
  const asOf = useUi(s => s.asOf);
  const setAsOf = useUi(s => s.setAsOf);
  const inputId = useId();
  const today = dayOf(new Date());
  const { min, moments } = useMoments();
  const [open, setOpen] = useState(false);
  const label = asOf ? `截至 ${asOf}` : '截至 最新';
  const pick = (d?: Day) => setAsOf(d && d >= today ? undefined : d && min && d < min ? min : d);
  const base = asOf ?? today;

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant={asOf ? 'subtle' : 'ghost'}
            size={compact ? 'touch' : 'sm'}
            className={cn(asOf && 'ring-1 ring-ink-1/40', className)}
            aria-label={label}
            title={label}
            data-testid="as-of"
          >
            <CalendarClock />
            {!compact && <span className="tabular">{label}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" data-testid="as-of-panel">
          <div className="flex flex-col gap-3 p-3">
            <div>
              <label htmlFor={inputId} className="text-sm font-medium text-ink-1">
                时间回看
              </label>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-2">选一天，按那天结束时的状态显示任务、版本和登记表。未选择时显示数据包的最新状态。</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="icon" className="max-md:size-11" aria-label="前一天" onClick={() => pick(shiftDay(base, -1))} disabled={!!min && base <= min}>
                <ChevronLeft />
              </Button>
              <Input
                id={inputId}
                type="date"
                min={min}
                max={today}
                value={asOf ?? ''}
                onChange={e => pick(e.target.value || undefined)}
                className="flex-1"
                data-testid="as-of-input"
              />
              <Button variant="secondary" size="icon" className="max-md:size-11" aria-label="后一天" onClick={() => pick(shiftDay(base, 1))} disabled={!asOf}>
                <ChevronRight />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['昨天', -1],
                  ['7 天前', -7],
                  ['30 天前', -30],
                ] as const
              ).map(([l, n]) => (
                <Button key={l} size="sm" variant="secondary" className="max-md:h-10" onClick={() => pick(shiftDay(today, n))}>
                  {l}
                </Button>
              ))}
            </div>
          </div>
          {moments.length > 0 && (
            <div className="border-t border-line">
              <div className="flex items-center gap-1.5 px-3 pb-1 pt-2.5 text-[11px] font-medium text-ink-3">
                <History className="size-3.5" />
                回到某个时刻
              </div>
              <div className="scrollbar-thin flex max-h-48 flex-col overflow-y-auto px-1.5 pb-1.5">
                {moments.map(m => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      pick(m.day);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex min-h-8 items-center gap-2 rounded-md px-1.5 text-left text-[13px] text-ink-1 hover:bg-wash max-md:min-h-11',
                      asOf === m.day && 'font-medium',
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{m.label}</span>
                    <span className="tabular shrink-0 text-xs text-ink-3">{m.day}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end border-t border-line p-2">
            <Button size="sm" variant="ghost" onClick={() => pick(undefined)} disabled={!asOf} className="max-md:h-10">
              <RotateCcw />
              回到最新
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {owner && <FloatingAsOfBanner />}
    </>
  );
}

/** The floating pill while a past day is selected (portal; bottom centre, above the phone nav). */
function FloatingAsOfBanner() {
  const asOf = useUi(s => s.asOf);
  const reduce = useReducedMotion();
  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {asOf && (
        <motion.div
          key="asof-banner"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
          className={cn(
            'pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3',
            'bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+0.75rem)] md:bottom-5 md:pl-60',
          )}
        >
          <AsOfBanner className="pointer-events-auto" />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/**
 * "正在查看 <date> 的状态" with day steps and a reset. Rendered floating by the shell; pages may
 * also place it inline (it renders nothing while no as-of day is set).
 */
export function AsOfBanner({ className }: { className?: string }) {
  const asOf = useUi(s => s.asOf);
  const setAsOf = useUi(s => s.setAsOf);
  if (!asOf) return null;
  const today = dayOf(new Date());
  const next = shiftDay(asOf, 1);
  return (
    <div
      role="status"
      className={cn('flex max-w-full items-center gap-1 rounded-full bg-ink-1 py-1 pl-3.5 pr-1 text-[13px] text-surface shadow-pop max-md:gap-2', className)}
      data-testid="as-of-banner"
    >
      <CalendarClock className="size-4 shrink-0 opacity-80" aria-hidden />
      <span className="min-w-0 truncate px-1">
        正在查看 <span className="tabular font-semibold">{asOf}</span> 的状态
      </span>
      <button
        type="button"
        aria-label="前一天"
        onClick={() => setAsOf(shiftDay(asOf, -1))}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-surface/80 hover:bg-surface/15 hover:text-surface max-md:hidden"
      >
        <ChevronLeft className="size-4" />
      </button>
      <button
        type="button"
        aria-label="后一天"
        onClick={() => setAsOf(next >= today ? undefined : next)}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-surface/80 hover:bg-surface/15 hover:text-surface max-md:hidden"
      >
        <ChevronRight className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => setAsOf(undefined)}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-surface px-3 text-[13px] font-medium text-ink-1 hover:bg-surface/90 max-md:h-11 max-md:px-3.5"
        data-testid="as-of-reset"
      >
        <RotateCcw className="size-3.5" />
        回到最新
      </button>
    </div>
  );
}
