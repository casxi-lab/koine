// 判据: the criteria × batches matrix (which batch ticked which criterion, counter progress per
// batch) and the full criteria list (text, denominator, progress, the batch, record and PRs that
// ticked it). Unchecked criteria of an active task are emphasised.

import { AlertTriangle, Check, Circle, CircleDot } from 'lucide-react';
import { useMemo } from 'react';
import type { Batch, Criterion, EntityId, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Tooltip } from '@/components/ui/tooltip';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/cn';
import { criterionLedgerLabel, seqHref } from '@/lib/ledger';
import { RECORD_KIND_LABEL } from '@/lib/labels';
import { useAtlasAt } from '@/views/atlasAt';
import { StateChip } from '@/views/asof-ui';
import { RecordChip } from './links';
import { criteriaSummary, cumulativeTicks, type CriterionCell, type CriterionRow, type MatrixColumn, type TickVia } from './model';
import { Clamp, Meter, PageSection } from './ui';
import { useParamState } from './url-state';

export function batchLabel(b: Pick<Batch, 'n' | 'kind'>): string {
  if (b.kind === 'close') return `批 ${b.n} · 关闭`;
  if (b.kind === 'stop') return `批 ${b.n} · 停止`;
  if (b.kind === 'decision') return `批 ${b.n} · 决策`;
  return `批 ${b.n}`;
}

/** How a tick outside a batch criteria line was read (tooltips and the digest). */
export const TICK_VIA_LABEL: Record<TickVia, string> = {
  'criteria-others': '别的任务的记录勾选（criteria_others）',
  'record-line': '记录自己的判据行',
  'section-line': '记录分节的判据行',
  'start-results': '开工记录已取得的结果',
  'line-note': '另一份记录判据行的说明',
  'close-summary': '关闭记录的小结',
};

/** Full label of a matrix column ("批 2 · 关闭", "开工记录", "决策记录"). */
export function columnLabel(col: MatrixColumn): string {
  if (col.batch) return batchLabel(col.batch);
  return `${col.recordKind ? RECORD_KIND_LABEL[col.recordKind] : ''}记录`;
}

/** Short header of a matrix column ("批 2", "关闭", "开工"). */
function columnHead(col: MatrixColumn): string {
  if (col.batch) return col.batch.kind === 'batch' ? `批 ${col.batch.n}` : batchLabel(col.batch).replace(/^批 \d+ · /, '');
  return col.recordKind ? RECORD_KIND_LABEL[col.recordKind] : '记录';
}

/** Anchor of a record node in the 批次 timeline (BatchTimeline nodeAnchors). */
const recordAnchor = (id: EntityId) => `record-${id.split('/').pop()?.replace(/\.md$/, '') ?? id}`;

const FILTERS = ['all', 'open', 'pending', 'checked'] as const;
type CritFilter = (typeof FILTERS)[number];

/** Ticked by a record that has not been judged yet, as the ledger has it now. */
const waiting = (r: CriterionRow): boolean => r.live === true && r.c.ledger?.state === 'pending';

export function CriteriaSection({
  task, rows, selectedBatch, onSelectBatch,
}: { task: Task; rows: CriterionRow[]; selectedBatch?: number; onSelectBatch: (n: number) => void }) {
  const [filter, setFilter] = useParamState<CritFilter>('crit', 'all', FILTERS);
  const sum = criteriaSummary(rows);
  const live = task.work === 'IN PROGRESS' || task.active === true;
  const shown = useMemo(
    () => rows.filter(r => (filter === 'all' ? true : filter === 'open' ? !r.checked : filter === 'pending' ? waiting(r) : r.checked)),
    [rows, filter],
  );
  const pending = rows.filter(waiting).length;
  const columns = useMemo(() => rows[0]?.cells.map(x => x.col) ?? [], [rows]);

  return (
    <PageSection
      id="criteria"
      title="判据"
      count={rows.length}
      description={
        rows.length ? (
          <span className="inline-flex flex-wrap items-center gap-x-2">
            <span>
              <span className="tabular font-semibold text-ink-1" data-testid="criteria-count">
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
              ...(pending > 0 ? [{ value: 'pending' as const, label: `待证 ${pending}` }] : []),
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
          {columns.length > 0 && <CriteriaMatrix rows={rows} columns={columns} selected={selectedBatch} onSelect={onSelectBatch} />}
          {task.criteriaLead && (
            <div className="rounded-lg border border-line bg-wash/60 px-3.5 py-2.5 text-[13px] text-ink-2">
              <MarkdownView text={task.criteriaLead} inline />
            </div>
          )}
          {shown.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-3">
              {filter === 'open' ? '所有判据都已勾选。' : filter === 'pending' ? '没有待证的判据。' : '还没有勾选的判据。'}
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
  const col = cell.col;
  const head = `${key} · ${columnLabel(col)}${col.day ? `（${col.day}）` : ''}`;
  switch (cell.state) {
    case 'checked':
      return cell.via ? `${head}：勾选，见${TICK_VIA_LABEL[cell.via]}` : `${head}：本批勾选`;
    case 'done':
      return `${head}：此前已勾选`;
    case 'progress':
      return `${head}：计数进度 ${cell.text ?? (cell.total ? `${cell.done}/${cell.total}` : '')}${cell.textOnly ? '（与分母对不上，只列原文）' : ''}`;
    default:
      return `${head}：${col.batch ? '本批' : '这份记录'}无记录`;
  }
}

/** Selecting a column: a batch selects it (?batch=); another record scrolls to its timeline node. */
function useColumnSelect(onSelect: (n: number) => void) {
  return (col: MatrixColumn) => {
    if (col.batch) return onSelect(col.batch.n);
    document.getElementById(recordAnchor(col.record))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
}

const isSelected = (col: MatrixColumn, selected?: number) => !!col.batch && selected === col.batch.n;

function Cell({ keyName, cell, selected, onSelect }: { keyName: string; cell: CriterionCell; selected: boolean; onSelect: () => void }) {
  const ratio = cell.total ? Math.min(1, (cell.done ?? 0) / cell.total) : 0;
  return (
    <Tooltip content={cellTip(keyName, cell)} delay={150}>
      <button
        type="button"
        onClick={onSelect}
        aria-label={cellTip(keyName, cell)}
        aria-pressed={cell.col.batch ? selected : undefined}
        data-state={cell.state}
        data-via={cell.via}
        className={cn(
          'group/cell relative flex h-9 w-14 items-center justify-center rounded-md transition-[box-shadow,background-color] pointer-coarse:h-11',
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
        {cell.state === 'progress' && cell.textOnly && (
          <span className="tabular w-full truncate px-1 text-center text-[10px] leading-none text-ink-2" data-text-only="true">
            {cell.text ?? '…'}
          </span>
        )}
        {cell.state === 'progress' && !cell.textOnly && (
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

function CriteriaMatrix({ rows, columns, selected, onSelect }: { rows: CriterionRow[]; columns: MatrixColumn[]; selected?: number; onSelect: (n: number) => void }) {
  const keys = new Set(rows.map(r => r.c.key));
  const cumulative = cumulativeTicks(rows, columns);
  const select = useColumnSelect(onSelect);
  const offBatch = columns.some(c => !c.batch || Object.keys(c.stated).length > 0);
  return (
    <div className="rounded-xl border border-line bg-surface" data-testid="criteria-matrix">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-2.5">
        <span className="text-[13px] font-medium text-ink-1">判据 × 批次</span>
        <MatrixLegend />
      </div>
      <div className="flex min-w-0 flex-col lg:flex-row">
      <div className="scrollbar-thin min-w-0 shrink-0 overflow-x-auto px-3 py-3 md:px-4 lg:max-w-[60%]">
        <table className="w-max border-separate border-spacing-[3px] text-xs">
          <caption className="sr-only">每个判据在各批次与记录中的勾选与计数进度</caption>
          <thead>
            <tr>
              <th scope="col" className="w-12 pb-1 text-left text-[11px] font-medium text-ink-3">
                判据
              </th>
              {columns.map(col => (
                <th key={col.key} scope="col" className="w-14 pb-1 text-center align-bottom font-normal" data-column={col.batch ? `batch-${col.batch.n}` : col.recordKind ?? 'record'}>
                  <button
                    type="button"
                    onClick={() => select(col)}
                    aria-pressed={col.batch ? isSelected(col, selected) : undefined}
                    className={cn(
                      'inline-flex min-h-9 w-full flex-col items-center justify-end gap-0.5 rounded-md px-1 py-0.5 transition-colors hover:bg-wash pointer-coarse:min-h-11',
                      isSelected(col, selected) && 'bg-wash-strong',
                      !col.batch && 'border border-dashed border-line-strong',
                    )}
                    title={`${columnLabel(col)}${col.day ? ` · ${col.day}` : ''}：在批次时间线中查看`}
                  >
                    <span className={cn('whitespace-nowrap text-[11px] text-ink-1', col.batch?.closes && 'font-semibold')}>{columnHead(col)}</span>
                    {col.day && <span className="tabular whitespace-nowrap text-[10px] text-ink-3">{col.day.slice(5)}</span>}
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
                  <td key={cell.col.key} className="p-0">
                    <Cell keyName={r.c.key} cell={cell} selected={isSelected(cell.col, selected)} onSelect={() => select(cell.col)} />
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
                <td key={c.key} className="pt-1.5 text-center" data-testid="matrix-cumulative">
                  <span className="tabular text-[11px] text-ink-2" title={`这一列勾选 ${c.ticked} 项，累计 ${c.total}/${rows.length}`}>
                    {c.ticked > 0 && <span className="text-ink-3">+{c.ticked} </span>}
                    <span className="font-semibold text-ink-1">{c.total}</span>/{rows.length}
                  </span>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
        {offBatch && <p className="mt-1.5 max-w-md text-[11px] leading-snug text-ink-3">虚线列是批次之外勾选判据的记录（开工记录已取得的结果、决策记录的分节判据行等）{rows[0]?.live && '，也有刚合并、这里的数据还没有的'}。</p>}
      </div>
      <BatchDigest columns={columns} keys={keys} selected={selected} onSelect={select} />
      </div>
    </div>
  );
}

/** One line per column: what it ticked, which implementation PRs, how many findings. */
function BatchDigest({ columns, keys, selected, onSelect }: { columns: MatrixColumn[]; keys: Set<string>; selected?: number; onSelect: (col: MatrixColumn) => void }) {
  return (
    <ol className="flex min-w-0 flex-1 flex-col border-t border-line py-1.5 lg:border-l lg:border-t-0">
      {columns.map(col => {
        const b = col.batch;
        const ticked = col.checked.filter(k => keys.has(k));
        const stated = [...new Set(ticked.map(k => col.stated[k]).filter((v): v is TickVia => !!v))];
        const impl = (b?.prs ?? []).filter(p => !p.startsWith('casxi-build#'));
        return (
          <li key={col.key}>
            <button
              type="button"
              onClick={() => onSelect(col)}
              aria-pressed={b ? isSelected(col, selected) : undefined}
              className={cn(
                'flex min-h-11 w-full min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 px-4 py-1.5 text-left text-xs transition-colors hover:bg-wash',
                isSelected(col, selected) && 'bg-wash-strong',
              )}
            >
              <span className="w-[6rem] shrink-0 font-medium text-ink-1">{columnLabel(col)}</span>
              <span className="tabular w-10 shrink-0 text-ink-3">{col.day?.slice(5) ?? '—'}</span>
              <span className="min-w-0 text-ink-2">
                {ticked.length ? (
                  <>
                    勾选 <span className="font-mono font-medium text-ink-1">{ticked.join('、')}</span>
                    {stated.length > 0 && <span className="text-ink-3">（{stated.map(v => TICK_VIA_LABEL[v]).join('、')}）</span>}
                  </>
                ) : (
                  <span className={cn('inline-flex items-center gap-1', (b?.unchecked ?? 0) >= 2 ? 'text-ink-1' : 'text-ink-3')}>
                    {(b?.unchecked ?? 0) >= 2 && <AlertTriangle aria-hidden className="size-3" style={{ color: 'var(--st-warning)' }} />}
                    未勾选{b?.unchecked ? `（连续第 ${b.unchecked} 批）` : ''}
                  </span>
                )}
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-2 text-ink-3">
                {impl.length > 0 && <span className="font-mono">{impl.map(p => p.replace(/^[^#]+/, '')).join(' ')}</span>}
                {(b?.findings.length ?? 0) > 0 && <span>发现 {b!.findings.length}</span>}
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
        本列勾选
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

/**
 * A switched project's criterion whose last claim in the ledger is pending (待证) or rejected (驳回), with the claim's
 * source mark (`台账#<seq>`) and, when rejected, the reason (koine/0.3/A05/T02 D3; ADR-0076 decision 15).
 */
export function LedgerState({ c }: { c: Pick<Criterion, 'ledger'> }) {
  const atlas = useAtlasAt();
  const label = criterionLedgerLabel(c);
  if (!label || !c.ledger) return null;
  const href = seqHref(atlas.core.ledger, c.ledger.seq, atlas.repos);
  const tone = c.ledger.state === 'rejected' ? 'var(--st-critical)' : 'var(--st-warning)';
  return (
    <span className="inline-flex items-center gap-1" data-testid="criterion-ledger" data-state={c.ledger.state}
      title={[c.ledger.record && `记录 ${c.ledger.record}`, c.ledger.reason && `驳回的原因：${c.ledger.reason}`].filter(Boolean).join('；') || undefined}>
      <span className="rounded px-1 py-px text-[11px] font-medium" style={{ color: tone, border: `1px solid ${tone}` }}>{label}</span>
      {href ? <a href={href} target="_blank" rel="noreferrer" className="font-mono text-[11px] text-ink-3 hover:text-ink-1">台账#{c.ledger.seq}</a> : <span className="font-mono text-[11px] text-ink-3">台账#{c.ledger.seq}</span>}
    </span>
  );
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
        <StateIcon checked={!!checked} partial={r.ratio > 0 || r.textOnly} />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 md:hidden">
            <StateIcon checked={!!checked} partial={r.ratio > 0 || r.textOnly} />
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
          {c.ledger && <LedgerState c={c} />}
          {r.live && c.ledger?.state === 'rejected' && <span className="min-w-0 text-ink-2 [overflow-wrap:anywhere]" data-testid="criterion-reason">驳回的原因{c.ledger.reason ? `：${c.ledger.reason}` : '没有读到'}</span>}
          {checked?.record && <RecordChip id={checked.record} />}
          {checked?.prs.map(p => (
            <EntityChip key={p} id={p} size="sm" showTitle={false} />
          ))}
          <span className="ml-auto">
            {r.textOnly && r.latest ? (
              <span className="tabular text-xs text-ink-2" title="这一计数与分母清单的总数对不上，只列原文" data-text-only="true">
                计数 {r.latest.text ?? `${r.latest.done}/${r.latest.total}`}
              </span>
            ) : (
              <Meter
                ratio={r.ratio}
                tone={checked ? 'good' : 'active'}
                width="w-16 md:w-24"
                label={checked ? '完成' : r.latest ? (r.latest.text ?? `${r.latest.done}/${r.latest.total}`) : '—'}
                title={r.latest ? `最近计数：${r.latest.text ?? `${r.latest.done}/${r.latest.total}`}（批 ${r.latest.batch ?? '?'}）` : undefined}
              />
            )}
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
                    <span
                      className={cn('tabular rounded border bg-surface px-1.5 py-px text-ink-1', p.confidence === 'low' ? 'border-dashed border-line-strong' : 'border-line')}
                      title={p.confidence === 'low' ? `${p.text ?? ''}（与分母对不上，只列原文）` : p.text}
                    >
                      {p.batch !== undefined ? `批 ${p.batch} ` : ''}
                      <span className={cn(p.confidence !== 'low' && 'font-semibold')}>
                        {p.confidence === 'low' ? (p.text ?? `${p.done}/${p.total}`) : `${p.done}/${p.total}`}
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
