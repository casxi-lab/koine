// Date range filter of the list pages: preset rows ("全部", last 7 / 14 / 30 days counted back from
// the bundle's last day, so a fixed snapshot stays meaningful) and a custom from–to range behind a
// hairline (dataviz: presets before the calendar). A trigger + popover on desktop; a block of
// touch-sized chips and two date inputs inside the phone filter sheet.

import { CalendarRange, Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { Day } from '@shared/model';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/cn';
import { addDays, rangeLabel } from '@/views/timeline/dates';

export interface DayRange {
  from?: Day;
  to?: Day;
}

const PRESETS: { key: string; label: string; days?: number }[] = [
  { key: 'all', label: '全部时间' },
  { key: '7', label: '最近 7 天', days: 7 },
  { key: '14', label: '最近 14 天', days: 14 },
  { key: '30', label: '最近 30 天', days: 30 },
];

function presetOf(r: DayRange, last: Day): string | undefined {
  if (!r.from && !r.to) return 'all';
  for (const p of PRESETS) if (p.days && r.to === undefined && r.from === addDays(last, -(p.days - 1))) return p.key;
  return undefined;
}

export function rangeText(r: DayRange, min: Day, last: Day): string | undefined {
  if (!r.from && !r.to) return undefined;
  const p = presetOf(r, last);
  if (p && p !== 'all') return PRESETS.find(x => x.key === p)!.label;
  return rangeLabel(r.from ?? min, r.to ?? last);
}

export function inRange(day: Day | undefined, r: DayRange): boolean {
  if (!r.from && !r.to) return true;
  if (!day) return false;
  return (!r.from || day >= r.from) && (!r.to || day <= r.to);
}

function Body({ value, onChange, min, last, touch, onDone }: { value: DayRange; onChange: (r: DayRange) => void; min: Day; last: Day; touch?: boolean; onDone?: () => void }) {
  const cur = presetOf(value, last);
  return (
    <div className="flex flex-col gap-1">
      <div role="listbox" aria-label="时间范围" className={cn(touch && 'flex flex-wrap gap-2')}>
        {PRESETS.map(p => {
          const on = cur === p.key;
          const pick = () => {
            onChange(p.days ? { from: addDays(last, -(p.days - 1)) } : {});
            onDone?.();
          };
          return touch ? (
            <button
              key={p.key}
              type="button"
              role="option"
              aria-selected={on}
              onClick={pick}
              className={cn(
                'inline-flex h-11 items-center rounded-lg border px-3 text-sm transition-colors',
                on ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line bg-surface text-ink-1 active:bg-wash',
              )}
            >
              {p.label}
            </button>
          ) : (
            <button
              key={p.key}
              type="button"
              role="option"
              aria-selected={on}
              onClick={pick}
              className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-ink-1 hover:bg-wash"
            >
              <span className="flex size-4 shrink-0 items-center justify-center">{on && <Check className="size-4" strokeWidth={2.75} />}</span>
              {p.label}
            </button>
          );
        })}
      </div>
      <div className={cn('mt-1 grid grid-cols-2 gap-2 border-t border-line pt-2.5', !touch && 'px-1')}>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-ink-3">
          自
          <Input
            type="date"
            value={value.from ?? ''}
            min={min}
            max={value.to ?? last}
            onChange={e => onChange({ ...value, from: e.target.value || undefined })}
            className="h-8 px-2 text-[13px]"
            aria-label="开始日期"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-ink-3">
          至
          <Input
            type="date"
            value={value.to ?? ''}
            min={value.from ?? min}
            max={last}
            onChange={e => onChange({ ...value, to: e.target.value || undefined })}
            className="h-8 px-2 text-[13px]"
            aria-label="结束日期"
          />
        </label>
      </div>
    </div>
  );
}

/** Desktop trigger + popover. */
export function DateRangeMenu({ value, onChange, min, last, label = '时间' }: { value: DayRange; onChange: (r: DayRange) => void; min: Day; last: Day; label?: string }) {
  const [open, setOpen] = useState(false);
  const text = rangeText(value, min, last);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-facet="range"
          aria-label={`${label}筛选`}
          className={cn(
            'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0',
            text ? 'border-ink-1/35 bg-wash-strong text-ink-1' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
          )}
        >
          <CalendarRange />
          <span className={cn(text && 'text-ink-3')}>{label}</span>
          {text && <span className="font-medium">{text}</span>}
          <ChevronDown className="text-ink-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-1.5">
        <Body value={value} onChange={onChange} min={min} last={last} onDone={() => setOpen(false)} />
        {text && (
          <div className="mt-1.5 flex justify-end border-t border-line px-1 pt-1.5">
            <Button variant="ghost" size="sm" onClick={() => (onChange({}), setOpen(false))}>
              清除
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Phone sheet block. */
export function DateRangeChips({ value, onChange, min, last, label = '时间' }: { value: DayRange; onChange: (r: DayRange) => void; min: Day; last: Day; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <div className="text-xs font-medium text-ink-3">{label}</div>
      <Body value={value} onChange={onChange} min={min} last={last} touch />
    </div>
  );
}
