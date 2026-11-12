// Task rows of the 下一步 slots and blocked lists: status icon, short id chip, title, the 下一步 text
// (entity references become chips), its tags, and the PR budget as a small meter with a text
// label ("PR 2/3"). Used by the overview cards and the project and version pages.

import { WORK_STYLE } from '@shared/config';
import type { Budget, EntityId, Work } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { StatusBadge, StatusIcon } from '@/components/StatusBadge';
import { useAtlas } from '@/data';
import { workOf } from '@/lib/entity';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/cn';
import type { SlotTask } from './model';

/** "krepi/0.1/F04/T08" → "F04/T08" (the card already names project and version). */
export function shortWorkId(id: EntityId): string {
  const parts = id.split('/');
  return parts.length >= 3 ? parts.slice(2).join('/') : id;
}

/** PR budget as pips (used / limit) plus a text label; nothing when the budget has no PR limit. */
export function PrMeter({ budget, used, className }: { budget?: Budget; used?: number; className?: string }) {
  const limit = budget?.prLimit;
  if (!limit) {
    if (!budget?.size) return null;
    return (
      <span className={cn('tabular shrink-0 text-[11px] text-ink-3', className)} title={budget.raw}>
        规模 {budget.size}
      </span>
    );
  }
  const pips = Math.min(limit, 8);
  const u = used ?? 0;
  const label = `PR ${used === undefined ? '—' : u}/${limit}`;
  return (
    <Tooltip content={<span>预算：{budget.raw}</span>}>
      <span
        className={cn('inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-3', className)}
        role="img"
        aria-label={`预算 ${budget.raw}`}
        tabIndex={0}
      >
        {budget.size && <span className="font-medium text-ink-2">{budget.size}</span>}
        <span aria-hidden className="flex gap-[2px]">
          {Array.from({ length: pips }, (_, i) => (
            <span
              key={i}
              className={cn('h-2 w-1.5 rounded-[2px]', i < u ? 'bg-ink-2' : 'bg-track')}
            />
          ))}
        </span>
        <span className="tabular">{label}</span>
      </span>
    </Tooltip>
  );
}

/**
 * A task chip with the work-state icon of the shown point in time. EntityChip's status icon is the
 * task's current state; when an as-of day shows another state, that state's icon stands before a
 * plain chip instead.
 */
export function AtChip({ id, work, label, className }: { id: EntityId; work?: Work; label?: string; className?: string }) {
  const atlas = useAtlas();
  const current = workOf(atlas.get(id));
  if (!work || work === current) return <EntityChip id={id} label={label} statusIcon size="sm" className={className} />;
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1', className)} title={`当日：${WORK_STYLE[work]?.label ?? work}`}>
      <StatusIcon work={work} size={11} />
      <EntityChip id={id} label={label} size="sm" />
    </span>
  );
}

export function SlotRow({ slot, className, showStatus }: { slot: SlotTask; className?: string; showStatus?: boolean }) {
  const t = slot.task;
  return (
    <div className={cn('flex min-w-0 flex-col gap-1 py-2', className)} data-slot={t.id}>
      <div className="flex min-w-0 items-center gap-2 max-md:min-h-9">
        <AtChip id={t.id} work={slot.work} label={shortWorkId(t.id)} className="shrink-0" />
        <EntityLink id={t.id} preview={false} className="min-w-0 flex-1 truncate text-[13px] no-underline hover:underline">
          {t.title.includes('$') ? <MarkdownView text={t.title} inline linkRefs={false} /> : t.title}
        </EntityLink>
        {showStatus && <StatusBadge work={slot.work} size="sm" className="max-sm:hidden" />}
        <PrMeter budget={slot.budget} used={slot.used} className="max-sm:hidden" />
        {t.queue !== undefined && (
          <span className="tabular shrink-0 text-[11px] text-ink-3" title={`推进队列第 ${t.queue} 位`}>
            #{t.queue}
          </span>
        )}
      </div>
      {slot.text && (
        <div className="line-clamp-2 pl-0.5 text-[12px] leading-relaxed text-ink-2">
          <MarkdownView text={slot.text} inline />
        </div>
      )}
      {(slot.tags.length > 0 || slot.budget) && (
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {slot.tags.slice(0, 3).map(tag => (
            <span key={tag} className="inline-flex h-5 items-center rounded border border-line bg-wash px-1.5 text-[11px] text-ink-2">
              {tag}
            </span>
          ))}
          <PrMeter budget={slot.budget} used={slot.used} className="sm:hidden" />
        </div>
      )}
    </div>
  );
}

export function SlotList({
  slots, empty, className, showStatus, limit,
}: { slots: SlotTask[]; empty?: string; className?: string; showStatus?: boolean; limit?: number }) {
  if (slots.length === 0) return empty ? <p className="py-1.5 text-[12px] text-ink-3">{empty}</p> : null;
  const shown = limit ? slots.slice(0, limit) : slots;
  return (
    <div className={cn('flex min-w-0 flex-col divide-y divide-line', className)}>
      {shown.map(s => (
        <SlotRow key={s.task.id} slot={s} showStatus={showStatus} />
      ))}
      {shown.length < slots.length && <p className="pt-1.5 text-[12px] text-ink-3">另有 {slots.length - shown.length} 项</p>}
    </div>
  );
}
