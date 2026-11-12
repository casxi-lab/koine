// "截至" (as of) control. It only sets the UI store's `asOf` day; pages decide what an earlier day
// means for them (statuses re-evaluated from statusHistory, registers as they were, …).

import { CalendarClock, RotateCcw } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useUi } from '@/data';
import { cn } from '@/lib/cn';
import { dayOf } from '@/lib/format';

const shiftDay = (day: string, days: number) => {
  const t = Date.parse(`${day}T12:00:00Z`) + days * 86400000;
  return new Date(t).toISOString().slice(0, 10);
};

export function AsOfControl({ compact, className }: { compact?: boolean; className?: string }) {
  const asOf = useUi(s => s.asOf);
  const setAsOf = useUi(s => s.setAsOf);
  const inputId = useId();
  const today = dayOf(new Date());
  const label = asOf ? `截至 ${asOf}` : '截至 最新';
  return (
    <Popover>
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
      <PopoverContent className="w-80">
        <div className="flex flex-col gap-3">
          <div>
            <label htmlFor={inputId} className="text-sm font-medium text-ink-1">
              截至日期
            </label>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-2">
              按所选日期回看当时的状态。未选择时显示数据包的最新状态。
            </p>
          </div>
          <Input
            id={inputId}
            type="date"
            max={today}
            value={asOf ?? ''}
            onChange={e => setAsOf(e.target.value || undefined)}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setAsOf(shiftDay(today, -7))}>
              7 天前
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setAsOf(shiftDay(today, -30))}>
              30 天前
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAsOf(undefined)} disabled={!asOf}>
              <RotateCcw />
              最新
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
