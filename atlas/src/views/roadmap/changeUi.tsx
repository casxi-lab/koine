// The roadmap's change layer in the UI: the 新 / 变 n badge of cards and checkpoint segments, the
// toolbar control (period, 只看变化, link to /timeline) and the 本时段变化 block of the summary panel.
// Data: changes.ts (attribution) and period.ts (period over the timeline's URL parameters).

import { ArrowUpRight, ChevronDown, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { EntityChip } from '@/components/EntityChip';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { fmtInt, md } from '@/views/timeline/dates';
import { KIND_META } from '@/views/timeline/events';
import { periodText } from '@/views/timeline/params';
import { PeriodControls } from '@/views/timeline/PeriodBar';
import { Transition } from '@/views/timeline/Transition';
import { CHANGE_LABEL, hasChange, type CardChange, type ChangeKind } from './changes';
import { useRoadmap } from './context';

/** Kinds in the order the notes list them. */
const KIND_ORDER: ChangeKind[] = ['instantiated', 'transition', 'adr', 'finding', 'task-added', 'task-removed', 'plan', 'tagged'];

/** "任务状态变化 31 · 新 ADR 5 · …" */
export function changeBreakdown(c: CardChange): string {
  return KIND_ORDER.filter(k => c.byKind[k] > 0)
    .map(k => (k === 'instantiated' ? CHANGE_LABEL[k] : `${CHANGE_LABEL[k]} ${fmtInt(c.byKind[k])}`))
    .join(' · ');
}

/** Words for the card's accessible name and the badge's tooltip. */
export function changeWords(c: CardChange | undefined, period: string): string | undefined {
  if (!hasChange(c)) return undefined;
  return `${period}：${c!.isNew ? '新实例化；' : ''}${changeBreakdown(c!)}`;
}

/** 新 (instantiated in the period) or 变 n (task transitions, new ADRs, new findings). For a
 *  checkpoint segment pass its own count in `unitCount`. */
export function ChangeBadge({ change, unitCount, className }: { change?: CardChange; unitCount?: number; className?: string }) {
  const ctx = useRoadmap();
  const layer = ctx.changes;
  if (!layer?.changes || !change) return null;
  const period = periodText(layer.params.period);
  if (unitCount !== undefined) {
    if (!unitCount) return null;
    return (
      <span className={cn(PILL, 'border border-ink-1/45 bg-surface text-ink-1', className)} title={`${period}：本检查点 ${unitCount} 项变化（任务状态、ADR、发现）`} data-testid="change-badge" data-change="unit">
        变 <span className="tabular">{fmtInt(unitCount)}</span>
      </span>
    );
  }
  if (!hasChange(change)) return null;
  const title = changeWords(change, period);
  if (change.isNew)
    return (
      <span className={cn(PILL, 'bg-ink-1 text-surface', className)} title={title} data-testid="change-badge" data-change="new">
        新{change.count > 0 && <span className="font-normal tabular opacity-80">·{fmtInt(change.count)}</span>}
      </span>
    );
  return (
    <span className={cn(PILL, 'border border-ink-1/45 bg-surface text-ink-1', className)} title={title} data-testid="change-badge" data-change="changed">
      变{change.count > 0 && <span className="tabular">{fmtInt(change.count)}</span>}
    </span>
  );
}

const PILL = 'inline-flex h-[18px] shrink-0 items-center gap-0.5 rounded-full px-1.5 text-[10.5px] font-semibold leading-none';

/** Toolbar control: the period of the change layer, 只看变化, the totals and the timeline link. */
export function ChangeControl() {
  const ctx = useRoadmap();
  const { params, update } = ctx;
  const layer = ctx.changes;
  const desktop = useIsDesktop();
  if (!layer) return null;
  const changed = layer.changes ? [...layer.changes.cards.values()].filter(hasChange).length : undefined;
  const period = periodText(layer.params.period);
  const size = desktop ? 'md' : 'lg';
  return (
    // Phones: next to the search field (CSS order), so the toolbar keeps two rows.
    <div className="flex min-w-0 items-center gap-2 max-md:order-[-1]" data-testid="roadmap-changes">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={params.changes ? 'secondary' : 'ghost'}
            size={size}
            // Phones: a compact trigger (the period is in the popover), so the toolbar keeps two rows.
            className={cn('min-w-0', !desktop && 'px-3', !params.changes && 'text-ink-3', params.onlyChanges && 'ring-1 ring-ink-1/40')}
            title="变化层：所选时段内各版本与检查点的变化（任务状态、ADR、发现）"
            aria-label={desktop ? undefined : params.changes ? `变化：${period}${changed !== undefined ? `，${changed} 张卡片有变化` : ''}` : '变化（已隐藏）'}
            data-testid="roadmap-changes-trigger"
            data-period={period}
          >
            <Sparkles />
            {desktop && <span className="truncate">{params.changes ? `变化 · ${period}` : '变化（已隐藏）'}</span>}
            {params.changes && changed !== undefined && <span className={cn('text-xs tabular', desktop ? 'text-ink-3' : 'text-ink-1')}>{changed}</span>}
            {desktop && <ChevronDown className="text-ink-3" />}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          collisionPadding={desktop ? 12 : { top: 64, bottom: 84, left: 12, right: 12 }}
          className="flex w-[22rem] max-w-[calc(100vw-24px)] flex-col gap-3 overflow-y-auto max-h-[var(--radix-popover-content-available-height)]"
          data-testid="roadmap-changes-popover"
        >
          <Switch
            on={params.changes}
            onToggle={() => update({ chg: params.changes ? '0' : null, only: null })}
            label="显示变化标记"
            hint="版本与检查点上的「新」「变 n」：n 为时段内的任务状态变化、新 ADR 与新登记的发现"
            testId="changes-switch"
          />
          {params.changes && (
            <>
              <PeriodControls params={layer.params} bounds={layer.bounds} anchors={layer.anchors} prs={layer.prs} isDesktop={desktop} />
              <Switch
                on={params.onlyChanges}
                onToggle={() => update({ only: params.onlyChanges ? null : '1' })}
                label={`只看变化${changed !== undefined ? `（${changed}）` : ''}`}
                hint="淡化（列表中隐藏）时段内没有变化的版本"
                testId="only-changes-switch"
              />
              <p className="text-[12px] leading-relaxed text-ink-2" data-testid="changes-total">
                {layer.failed
                  ? '时间线数据无法载入，变化层为空。'
                  : !layer.ready
                  ? '正在载入时间线…'
                  : `${changed} 张卡片有变化，共 ${fmtInt(layer.changes?.total ?? 0)} 项（任务状态、ADR、发现）。`}
              </p>
              <Link
                to={layer.href()}
                className="inline-flex items-center gap-1 self-start text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1"
                data-testid="changes-timeline-link"
              >
                在时间线中查看这一时段
                <ArrowUpRight className="size-3.5" />
              </Link>
            </>
          )}
        </PopoverContent>
      </Popover>
      {desktop && params.changes && (
        <Button
          variant={params.onlyChanges ? 'subtle' : 'ghost'}
          size="md"
          aria-pressed={params.onlyChanges}
          onClick={() => update({ only: params.onlyChanges ? null : '1' })}
          className={cn(params.onlyChanges && 'ring-1 ring-ink-1/40')}
          data-testid="only-changes-button"
        >
          只看变化
        </Button>
      )}
    </div>
  );
}

function Switch({ on, onToggle, label, hint, testId }: { on: boolean; onToggle: () => void; label: string; hint: string; testId: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="flex min-h-11 items-start gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-wash" data-testid={testId}>
      <span aria-hidden className={cn('mt-0.5 flex h-5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors', on ? 'bg-ink-1' : 'bg-wash-strong')}>
        <span className={cn('size-4 rounded-full bg-surface shadow-sm transition-transform', on && 'translate-x-3')} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[13px] font-medium text-ink-1">{label}</span>
        <span className="text-[11px] leading-snug text-ink-3">{hint}</span>
      </span>
    </button>
  );
}

const NOTE_LIMIT = 12;

/** Summary-panel block: what changed on this card in the period, newest first, with a link to the
 *  timeline for the same period and project. */
export function ChangesBlock({ cardId, project }: { cardId: string; project: string }) {
  const ctx = useRoadmap();
  const layer = ctx.changes;
  if (!layer || !ctx.params.changes) return null;
  const period = periodText(layer.params.period);
  const c = layer.changes?.cards.get(cardId);
  const shown = c?.events.slice(0, NOTE_LIMIT) ?? [];
  return (
    <section className="flex min-w-0 flex-col gap-2" data-testid="summary-changes">
      <h3 className="flex min-w-0 items-baseline gap-1.5 text-[13px] font-semibold text-ink-1">
        本时段变化
        <span className="min-w-0 truncate text-[11px] font-normal text-ink-3">{period}</span>
      </h3>
      {!layer.ready ? (
        <p className="text-[12px] text-ink-3">{layer.failed ? '时间线数据无法载入。' : '正在载入时间线…'}</p>
      ) : !hasChange(c) ? (
        <p className="text-[12px] text-ink-3">这一时段没有变化。</p>
      ) : (
        <>
          <p className="text-[12px] leading-relaxed text-ink-2" data-testid="summary-changes-breakdown">
            {c!.isNew && <span className="font-medium text-ink-1">新实例化 · </span>}
            {changeBreakdown(c!)}
          </p>
          <ul className="flex min-w-0 flex-col divide-y divide-line rounded-lg border border-line">
            {shown.map(({ e, kind }) => (
              <li key={e.id} className="flex min-w-0 flex-col gap-1 px-2.5 py-2 text-[12px]" data-testid="summary-change">
                <div className="flex min-w-0 items-center gap-1.5 text-ink-3">
                  <span className="tabular">{md(e.day)}</span>
                  <span>·</span>
                  <span>{KIND_META[e.kind]?.label ?? CHANGE_LABEL[kind]}</span>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <EntityChip id={e.entity} size="sm" className="max-w-full" />
                  {(kind === 'transition' || kind === 'task-added' || kind === 'task-removed') && <Transition e={e} />}
                </div>
              </li>
            ))}
          </ul>
          {c!.events.length > shown.length && <p className="text-[11px] text-ink-3">另有 {fmtInt(c!.events.length - shown.length)} 项，见时间线。</p>}
        </>
      )}
      <Link
        to={layer.href([project])}
        className="inline-flex items-center gap-1 self-start text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1"
        data-testid="summary-changes-link"
      >
        在时间线中查看（{period}，{project}）
        <ArrowUpRight className="size-3.5" />
      </Link>
    </section>
  );
}
