// 判据: the criteria × batches matrix (which batch ticked which criterion, counter progress per
// batch) and the full criteria list (text, denominator, progress, the batch, record and PRs that
// ticked it). Unchecked criteria of an active task are emphasised.

import { AlertTriangle, Check, Circle, CircleDot } from 'lucide-react';
import { useMemo } from 'react';
import type { Batch, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Tooltip } from '@/components/ui/tooltip';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/cn';
import { useAtlasAt } from '@/views/atlasAt';
import { StateChip } from '@/views/asof-ui';
import { RecordChip } from './links';
import { criteriaSummary, sortedBatches, type CriterionCell, type CriterionRow } from './model';
import { Clamp, Meter, PageSection } from './ui';
import { useParamState } from './url-state';

export function batchLabel(b: Pick<Batch, 'n' | 'kind'>): string {
  if (b.kind === 'close') return `批 ${b.n} · 关闭`;
  if (b.kind === 'stop') return `批 ${b.n} · 停止`;
  if (b.kind === 'decision') return `批 ${b.n} · 决策`;
  return `批 ${b.n}`;
}

const FILTERS = ['all', 'open', 'checked'] as const;
type CritFilter = (typeof FILTERS)[number];

export function CriteriaSection({
  task, rows, selectedBatch, onSelectBatch,
}: { task: Task; rows: CriterionRow[]; selectedBatch?: number; onSelectBatch: (n: number) => void }) {
  const [filter, setFilter] = useParamState<CritFilter>('crit', 'all', FILTERS);
  const sum = criteriaSummary(rows);
  const live = task.work === 'IN PROGRESS' || task.active === true;
  const shown = useMemo(
    () => rows.filter(r => (filter === 'all' ? true : filter === 'open' ? !r.checked : r.checked)),
    [rows, filter],
  );
  const batches = sortedBatches(task);

  return (
    <PageSection
      id="criteria"
      title="判据"
      count={rows.length}
      description={
        rows.length ? (
          <span className="inline-flex flex-wrap items-center gap-x-2">
            <span>
              <span className="tabular font-semibold text-ink-1">
                {sum.checked}/{sum.total}
              </span>{' '}
              判据已勾选
            </span>
            {sum.inProgress > 0 && <span className="text-ink-3">· {sum.inProgress} 项有计数进度</span>}
          </span>
        ) : undefined
      }
      actions={
        rows.length > 0 ? (
          <SegmentedControl
            size="sm"
            aria-label="按勾选状态筛选判据"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `全部 ${rows.length}` },
              { value: 'open', label: `未勾选 ${rows.length - sum.checked}` },
              { value: 'checked', label: `已勾选 ${sum.checked}` },
            ]}
          />
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <EmptyState title="这一行没有可读的完成判据" />
      ) : (
        <div className="flex flex-col gap-4">
          {batches.length > 0 && <CriteriaMatrix rows={rows} batches={batches} selected={selectedBatch} onSelect={onSelectBatch} />}
          {task.criteriaLead && (
            <div className="rounded-lg border border-line bg-wash/60 px-3.5 py-2.5 text-[13px] text-ink-2">
              <MarkdownView text={task.criteriaLead} inline />
            </div>
          )}
          {shown.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-3">
              {filter === 'open' ? '所有判据都已勾选。' : '还没有勾选的判据。'}
            </p>
          ) : (
            <ol className="overflow-hidden rounded-xl border border-line bg-surface" data-list="criteria">
              {shown.map(r => (
                <CriterionItem key={r.c.id} row={r} emphasise={live && !r.checked} />
              ))}
            </ol>
          )}
        </div>
      )}
    </PageSection>
  );
}

// ------------------------------------------------------------------------------------------------
// Matrix

function cellTip(key: string, cell: CriterionCell): string {
  const b = cell.batch;
  const head = `${key} · ${batchLabel(b)}${b.day ? `（${b.day}）` : ''}`;
  switch (cell.state) {
    case 'checked':
      return `${head}：本批勾选`;
    case 'done':
      return `${head}：此前已勾选`;
    case 'progress':
      return `${head}：计数进度 ${cell.text ?? (cell.total ? `${cell.done}/${cell.total}` : '')}`;
    default:
      return `${head}：本批无记录`;
  }
}

function Cell({ keyName, cell, selected, onSelect }: { keyName: string; cell: CriterionCell; selected: boolean; onSelect: () => void }) {
  const ratio = cell.total ? Math.min(1, (cell.done ?? 0) / cell.total) : 0;
  return (
    <Tooltip content={cellTip(keyName, cell)} delay={150}>
      <button
        type="button"
        onClick={onSelect}
        aria-label={cellTip(keyName, cell)}
        aria-pressed={selected}
        className={cn(
          'group/cell relative flex h-9 w-14 items-center justify-center rounded-md transition-[box-shadow,background-color]',
          cell.state === 'checked' && 'bg-good',
          cell.state === 'done' && 'bg-good/12 dark:bg-good/25',
          cell.state === 'progress' && 'bg-wash-strong',
          cell.state === 'none' && 'bg-wash',
          'hover:shadow-[inset_0_0_0_1.5px_var(--ink-2)]',
          selected && 'shadow-[inset_0_0_0_1.5px_var(--ink-1)]',
        )}
      >
        {cell.state === 'checked' && <Check aria-hidden className="size-4 text-white" strokeWidth={3} />}
        {cell.state === 'done' && <Check aria-hidden className="size-3 text-ink-3" strokeWidth={2.5} />}
        {cell.state === 'progress' && (
          <span className="flex w-full flex-col items-center gap-0.5 px-1.5">
            <span className="tabular text-[10px] leading-none text-ink-1">{cell.total ? `${cell.done}/${cell.total}` : (cell.text ?? '…')}</span>
            <span className="relative h-1 w-full overflow-hidden rounded-full bg-track" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${ratio * 100}%`, background: 'var(--st-active)' }} />
            </span>
          </span>
        )}
        {cell.state === 'none' && <span aria-hidden className="size-1 rounded-full bg-line-strong" />}
      </button>
    </Tooltip>
  );
}

function CriteriaMatrix({ rows, batches, selected, onSelect }: { rows: CriterionRow[]; batches: Batch[]; selected?: number; onSelect: (n: number) => void }) {
  const keys = new Set(rows.map(r => r.c.key));
  let total = 0;
  const cumulative = batches.map(b => {
    const ticked = b.checked.filter(k => keys.has(k)).length;
    total += ticked;
    return { key: `${b.n}-${b.record}`, ticked, total };
  });
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-2.5">
        <span className="text-[13px] font-medium text-ink-1">判据 × 批次</span>
        <MatrixLegend />
      </div>
      <div className="flex min-w-0 flex-col lg:flex-row">
      <div className="scrollbar-thin min-w-0 shrink-0 overflow-x-auto px-3 py-3 md:px-4 lg:max-w-[60%]">
        <table className="w-max border-separate border-spacing-[3px] text-xs">
          <caption className="sr-only">每个判据在各批次的勾选与计数进度</caption>
          <thead>
            <tr>
              <th scope="col" className="w-12 pb-1 text-left text-[11px] font-medium text-ink-3">
                判据
              </th>
              {batches.map(b => (
                <th key={`${b.n}-${b.record}`} scope="col" className="w-14 pb-1 text-center align-bottom font-normal">
                  <button
                    type="button"
                    onClick={() => onSelect(b.n)}
                    aria-pressed={selected === b.n}
                    className={cn(
                      'inline-flex min-h-9 w-full flex-col items-center justify-end gap-0.5 rounded-md px-1 py-0.5 transition-colors hover:bg-wash',
                      selected === b.n && 'bg-wash-strong',
                    )}
                    title={`${batchLabel(b)}${b.day ? ` · ${b.day}` : ''}：在批次时间线中查看`}
                  >
                    <span className={cn('whitespace-nowrap text-[11px] text-ink-1', b.closes && 'font-semibold')}>{b.kind === 'batch' ? `批 ${b.n}` : batchLabel(b).replace(/^批 \d+ · /, '')}</span>
                    {b.day && <span className="tabular whitespace-nowrap text-[10px] text-ink-3">{b.day.slice(5)}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.c.id}>
                <th scope="row" className="pr-1 text-left font-normal">
                  <EntityLink id={r.c.id} className="font-mono text-[12px] no-underline hover:underline">
                    {r.c.key}
                  </EntityLink>
                </th>
                {r.cells.map(cell => (
                  <td key={`${cell.batch.n}-${cell.batch.record}`} className="p-0">
                    <Cell keyName={r.c.key} cell={cell} selected={selected === cell.batch.n} onSelect={() => onSelect(cell.batch.n)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="pr-1 pt-1.5 text-left text-[11px] font-normal text-ink-3">
                累计
              </th>
              {cumulative.map(c => (
                <td key={c.key} className="pt-1.5 text-center">
                  <span className="tabular text-[11px] text-ink-2" title={`本批勾选 ${c.ticked} 项，累计 ${c.total}/${rows.length}`}>
                    {c.ticked > 0 && <span className="text-ink-3">+{c.ticked} </span>}
                    <span className="font-semibold text-ink-1">{c.total}</span>/{rows.length}
                  </span>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <BatchDigest batches={batches} keys={keys} selected={selected} onSelect={onSelect} />
      </div>
    </div>
  );
}

/** One line per batch: what it ticked, which implementation PRs, how many findings. */
function BatchDigest({ batches, keys, selected, onSelect }: { batches: Batch[]; keys: Set<string>; selected?: number; onSelect: (n: number) => void }) {
  return (
    <ol className="flex min-w-0 flex-1 flex-col border-t border-line py-1.5 lg:border-l lg:border-t-0">
      {batches.map(b => {
        const ticked = b.checked.filter(k => keys.has(k));
        const impl = b.prs.filter(p => !p.startsWith('casxi-build#'));
        return (
          <li key={`${b.n}-${b.record}`}>
            <button
              type="button"
              onClick={() => onSelect(b.n)}
              aria-pressed={selected === b.n}
              className={cn(
                'flex min-h-11 w-full min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 px-4 py-1.5 text-left text-xs transition-colors hover:bg-wash',
                selected === b.n && 'bg-wash-strong',
              )}
            >
              <span className="w-[4.5rem] shrink-0 font-medium text-ink-1">{batchLabel(b)}</span>
              <span className="tabular w-10 shrink-0 text-ink-3">{b.day?.slice(5) ?? '—'}</span>
              <span className="min-w-0 text-ink-2">
                {ticked.length ? (
                  <>
                    勾选 <span className="font-mono font-medium text-ink-1">{ticked.join('、')}</span>
                  </>
                ) : (
                  <span className={cn('inline-flex items-center gap-1', (b.unchecked ?? 0) >= 2 ? 'text-ink-1' : 'text-ink-3')}>
                    {(b.unchecked ?? 0) >= 2 && <AlertTriangle aria-hidden className="size-3" style={{ color: 'var(--st-warning)' }} />}
                    未勾选{b.unchecked ? `（连续第 ${b.unchecked} 批）` : ''}
                  </span>
                )}
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-2 text-ink-3">
                {impl.length > 0 && <span className="font-mono">{impl.map(p => p.replace(/^[^#]+/, '')).join(' ')}</span>}
                {b.findings.length > 0 && <span>发现 {b.findings.length}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function MatrixLegend() {
  const item = 'inline-flex items-center gap-1.5';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-2">
      <span className={item}>
        <span aria-hidden className="flex size-3 items-center justify-center rounded-[3px] bg-good">
          <Check className="size-2.5 text-white" strokeWidth={3.5} />
        </span>
        本批勾选
      </span>
      <span className={item}>
        <span aria-hidden className="size-3 rounded-[3px] bg-good/12 dark:bg-good/25" />
        此前已勾选
      </span>
      <span className={item}>
        <span aria-hidden className="relative h-3 w-4 overflow-hidden rounded-[3px] bg-wash-strong">
          <span className="absolute inset-x-0.5 bottom-0.5 h-[2px] rounded-full" style={{ background: 'var(--st-active)' }} />
        </span>
        计数进度
      </span>
      <span className={item}>
        <span aria-hidden className="size-3 rounded-[3px] border border-line bg-wash" />
        无记录
      </span>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// List

function StateIcon({ checked, partial }: { checked: boolean; partial: boolean }) {
  if (checked) {
    return (
      <span className="flex size-5 items-center justify-center rounded-full bg-good" title="已勾选">
        <Check aria-label="已勾选" className="size-3 text-white" strokeWidth={3.5} />
      </span>
    );
  }
  if (partial) return <CircleDot aria-label="有计数进度" className="size-4" style={{ color: 'var(--st-good)' }} />;
  return <Circle aria-label="未勾选" className="size-4 text-ink-3" />;
}

function CriterionItem({ row: r, emphasise }: { row: CriterionRow; emphasise: boolean }) {
  const c = r.c;
  const checked = c.checked;
  const history = [...c.progress].sort((a, b) => (a.batch ?? 0) - (b.batch ?? 0));
  const atlas = useAtlasAt();
  const prereqs = (atlas.edgesFrom.get(c.id) ?? []).filter(e => e.kind === 'criterion-prereq');
  const deliveredBy = (atlas.edgesTo.get(c.id) ?? []).filter(e => e.kind === 'delivers').map(e => e.from);
  return (
    <li
      id={`criterion-${c.key}`}
      className={cn(
        'relative grid scroll-mt-[calc(var(--nav-h)+4.5rem)] grid-cols-1 gap-x-3 border-b border-line px-3.5 py-3.5 last:border-b-0 md:grid-cols-[3rem_minmax(0,1fr)] md:px-4',
        emphasise && 'bg-active/[0.045]',
      )}
    >
      {emphasise && <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-active" />}
      <div className="flex flex-col items-center gap-1 pt-0.5 max-md:hidden">
        <EntityLink id={c.id} className="font-mono text-[13px] font-semibold no-underline hover:underline">
          {c.key}
        </EntityLink>
        <StateIcon checked={!!checked} partial={r.ratio > 0} />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 md:hidden">
            <StateIcon checked={!!checked} partial={r.ratio > 0} />
            <EntityLink id={c.id} className="font-mono text-[13px] font-semibold no-underline">
              {c.key}
            </EntityLink>
          </span>
          {checked ? (
            <span className="font-medium text-ink-1">
              {checked.batch !== undefined ? `第 ${checked.batch} 批勾选` : '已勾选'}
              {checked.day && <span className="tabular font-normal text-ink-3"> · {checked.day}</span>}
            </span>
          ) : (
            <span className={cn('font-medium', emphasise ? 'text-ink-1' : 'text-ink-2')}>{emphasise ? '待勾选' : '未勾选'}</span>
          )}
          {checked && <RecordChip id={checked.record} />}
          {checked?.prs.map(p => (
            <EntityChip key={p} id={p} size="sm" showTitle={false} />
          ))}
          <span className="ml-auto">
            <Meter
              ratio={r.ratio}
              tone={checked ? 'good' : 'active'}
              width="w-16 md:w-24"
              label={checked ? '完成' : r.latest ? (r.latest.text ?? `${r.latest.done}/${r.latest.total}`) : '—'}
              title={r.latest ? `最近计数：${r.latest.text ?? `${r.latest.done}/${r.latest.total}`}（批 ${r.latest.batch ?? '?'}）` : undefined}
            />
          </span>
        </div>
        <Clamp lines={3} contentClassName="text-[13px] leading-relaxed text-ink-1">
          <MarkdownView text={c.text} inline />
        </Clamp>
        {(prereqs.length > 0 || deliveredBy.length > 0) && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
            {prereqs.length > 0 && <span className="text-ink-3">判据级前提</span>}
            {prereqs.map(e => (
              <StateChip key={e.to} id={e.to} size="sm" statusIcon />
            ))}
            {deliveredBy.length > 0 && <span className="text-ink-3">由 ADR 交付</span>}
            {deliveredBy.map(a => (
              <EntityChip key={a} id={a} size="sm" showTitle={false} />
            ))}
          </div>
        )}
        {(c.denominator || history.length > 0) && (
          <div className="flex min-w-0 flex-col gap-1.5 rounded-lg bg-wash/70 px-3 py-2 text-xs">
            {c.denominator && (
              <div className="flex min-w-0 items-start gap-2">
                <span className="shrink-0 pt-px text-ink-3">分母</span>
                {c.denominator.total !== undefined && <span className="tabular shrink-0 pt-px font-semibold text-ink-1">{c.denominator.total}</span>}
                {c.denominator.text && (
                  <Clamp lines={2} className="min-w-0 flex-1" contentClassName="text-ink-2">
                    <MarkdownView text={c.denominator.text} inline />
                  </Clamp>
                )}
                {c.denominator.record && <RecordChip id={c.denominator.record} className="shrink-0" />}
              </div>
            )}
            {history.length > 0 && (
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                <span className="text-ink-3">计数</span>
                {history.map((p, i) => (
                  <span key={`${p.record}-${i}`} className="inline-flex items-center gap-1">
                    {i > 0 && <span className="text-ink-3">→</span>}
                    <span className="tabular rounded border border-line bg-surface px-1.5 py-px text-ink-1" title={p.text}>
                      {p.batch !== undefined ? `批 ${p.batch} ` : ''}
                      <span className="font-semibold">
                        {p.done}/{p.total}
                      </span>
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
