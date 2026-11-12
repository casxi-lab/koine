// Small as-of pieces shared by the views: a note that says what a page re-evaluates at the global
// "截至" day (and what it cannot), and an entity chip that shows the state of that day.

import { History } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Day, Entity, StatusChange, Time } from '@shared/model';
import { EntityChip, type EntityChipProps } from '@/components/EntityChip';
import { atOrBefore, dayOfTime } from '@/data';
import { cn } from '@/lib/cn';
import { workOf } from '@/lib/entity';
import { KIND_LABEL } from '@/lib/labels';
import { LatestAtlas, useAtlasAt } from './atlasAt';

/**
 * "截至 <day>：…" — shown only while a past day is selected. `children` says what the page shows at
 * that day; the default is the common case (states re-evaluated, structure latest).
 */
export function AsOfNote({ children, className, testId }: { children?: ReactNode; className?: string; testId?: string }) {
  const { asOf } = useAtlasAt();
  if (!asOf) return null;
  return (
    <p
      className={cn('flex min-w-0 items-start gap-1.5 text-xs leading-relaxed text-ink-2', className)}
      data-testid={testId ?? 'asof-note'}
    >
      <History className="mt-[2px] size-3.5 shrink-0 text-ink-3" aria-hidden />
      <span className="min-w-0">
        截至 <span className="tabular font-medium text-ink-1">{asOf}</span>：{children ?? '状态与进度按当日的状态史；结构与依赖取最新数据。'}
      </span>
    </p>
  );
}

/**
 * "截至 <day> · 现在 <state>" next to a page's state badge while a past day is selected; `now` is
 * the current state when it differs from the shown one (undefined: the same).
 */
export function AsOfStamp({ now, className }: { now?: ReactNode; className?: string }) {
  const { asOf } = useAtlasAt();
  if (!asOf) return null;
  return (
    <span
      className={cn('inline-flex h-6 items-center gap-1.5 rounded-md border border-dashed border-line-strong px-1.5 text-xs text-ink-2', className)}
      data-testid="asof-stamp"
    >
      截至 <span className="tabular">{asOf}</span>
      {now ? <>· 现在 {now}</> : <span className="text-ink-3">· 与现在相同</span>}
    </span>
  );
}

/**
 * EntityChip with the state icon of the as-of day (tasks, milestones, stages). Without an as-of
 * day it is the plain chip with `statusIcon` (default on). An entity that did not exist yet on that
 * day keeps its kind icon.
 */
export function StateChip({ statusIcon = true, ...props }: EntityChipProps) {
  const at = useAtlasAt();
  if (!statusIcon) return <EntityChip {...props} />;
  if (!at.asOf || props.work !== undefined) return <EntityChip statusIcon {...props} />;
  const e = at.get(props.id);
  const work = workOf(e);
  if (!work) return <EntityChip {...props} />;
  const result = e && (e.kind === 'task' || e.kind === 'milestone' || e.kind === 'stage') ? e.result : undefined;
  return <EntityChip {...props} work={work} result={result} />;
}

/** When an entity came into being: listed on its page, added as a file, merged, committed, tagged. */
function bornAt(e: Entity): Time | undefined {
  const x = e as {
    statusHistory?: StatusChange[]; addedIn?: { t: Time }; created?: { t: Time }; addedAt?: Time; mergedAt?: Time; t?: Time;
  };
  return x.addedIn?.t ?? x.statusHistory?.find(c => !c.removed)?.t ?? x.created?.t ?? x.addedAt ?? x.mergedAt
    ?? (e.kind === 'commit' || e.kind === 'tag' ? x.t : undefined);
}

const BORN_VERB: Partial<Record<Entity['kind'], string>> = {
  finding: '登记', 'owner-decision': '登记', task: '列入状态页', milestone: '列入状态页', criterion: '列入计划',
  checkpoint: '列入计划', adr: '加入 casxi-build', record: '加入 casxi-build', doc: '加入 casxi-build', pr: '合并',
  commit: '提交', tag: '打上',
};

/**
 * An entity page under the global as-of day: `children` gets the entity as it was on that day.
 * When it did not exist yet (not listed, not added, not merged), the page shows its latest data
 * under a note saying so.
 */
export function AsOfPage<E extends Entity>({ entity, children }: { entity: E; children: (e: E) => ReactNode }) {
  const at = useAtlasAt();
  if (!at.asOf) return <>{children(entity)}</>;
  const e = at.get(entity.id) as E | undefined;
  const born = bornAt(entity);
  if (e && (!born || atOrBefore(born, at.asOf))) return <>{children(e)}</>;
  const day: Day | undefined = born ? dayOfTime(born) : undefined;
  const verb = BORN_VERB[entity.kind] ?? '出现';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p
        className="flex min-w-0 items-start gap-1.5 rounded-lg border border-dashed border-line-strong bg-wash px-3 py-2 text-[13px] leading-relaxed text-ink-2"
        data-testid="asof-absent"
      >
        <History className="mt-[3px] size-3.5 shrink-0 text-ink-3" aria-hidden />
        <span className="min-w-0">
          截至 <span className="tabular font-medium text-ink-1">{at.asOf}</span>，这个{KIND_LABEL[entity.kind]}尚未{verb}
          {day && <>（{day} {verb}）</>}；以下是最新数据。
        </span>
      </p>
      <LatestAtlas>{children(entity)}</LatestAtlas>
    </div>
  );
}
