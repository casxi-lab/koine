// Findings charts: a project × state matrix of thin bars (one shared scale; the 未处置 column is
// the emphasised series in primary ink, the others recede to muted ink; the numbers are printed,
// so the matrix is its own table view), and the daily unsettled-vs-settled trend.

import { useState } from 'react';
import type { FindingState } from '@shared/model';
import { ProjectBadge } from '@/components/ProjectBadge';
import { cn } from '@/lib/cn';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import { FINDING_STATE_ICON } from '../bits';
import { ChartCard, DataTable, LegendKey } from '../charts/ChartCard';
import { TrendChart } from '../charts/TrendChart';
import type { stateMatrix } from './model';

type Matrix = ReturnType<typeof stateMatrix>;

const EMPH = 'var(--ink-1)';
const MUTED = 'color-mix(in oklab, var(--ink-3) 75%, transparent)';

/** Matrix columns: the three common states, and the rare ones folded into 其他 (listed in the header tooltip). */
const MATRIX_COLS: { key: string; label: string; states: FindingState[]; emph?: boolean }[] = [
  { key: 'open', label: FINDING_STATE_LABEL.open, states: ['open'], emph: true },
  { key: 'awaiting', label: FINDING_STATE_LABEL['awaiting-owner'], states: ['awaiting-owner'] },
  { key: 'resolved', label: FINDING_STATE_LABEL.resolved, states: ['resolved'] },
  { key: 'other', label: '其他', states: ['deferred', 'absorbed', 'transferred', 'unknown'] },
];

export function FindingsMatrix({
  matrix, onPick, picked,
}: {
  matrix: Matrix;
  onPick: (project: string, states: FindingState[]) => void;
  picked?: { project?: string[]; state?: string[] };
}) {
  const [hover, setHover] = useState<string | undefined>();
  const { projects, cell } = matrix;
  const value = (p: string, states: FindingState[]) => states.reduce((s, st) => s + (cell.get(`${p}|${st}`) ?? 0), 0);
  const max = Math.max(1, ...projects.flatMap(p => MATRIX_COLS.map(c => value(p, c.states))));
  const total = (p: string) => MATRIX_COLS.reduce((s, c) => s + value(p, c.states), 0);
  return (
    <ChartCard
      title="各项目的发现状态"
      description="每格一条细条，所有格共用一个比例；点一格即按该项目与状态筛选下表。"
      testId="findings-matrix"
      className="min-w-0"
    >
      {projects.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-ink-3">没有数据</p>
      ) : (
        <div className="scrollbar-thin -mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[19rem] table-fixed border-collapse text-xs" aria-label="各项目各状态的发现数">
            <colgroup>
              <col className="w-[5.5rem] max-md:w-[4.75rem]" />
              {MATRIX_COLS.map(c => (
                <col key={c.key} />
              ))}
              <col className="w-10" />
            </colgroup>
            <thead>
              <tr>
                <th className="pb-2 text-left font-medium text-ink-3">项目</th>
                {MATRIX_COLS.map(c => {
                  const Icon = c.key === 'other' ? null : FINDING_STATE_ICON[c.states[0]];
                  return (
                    <th
                      key={c.key}
                      className="pb-2 pl-2 text-left font-medium text-ink-3"
                      title={c.key === 'other' ? c.states.map(s => FINDING_STATE_LABEL[s]).join('、') : undefined}
                    >
                      <span className={cn('inline-flex items-center gap-1 whitespace-nowrap', c.emph && 'text-ink-1')}>
                        {Icon && <Icon className="size-3 max-md:hidden" />}
                        {c.label}
                      </span>
                    </th>
                  );
                })}
                <th className="whitespace-nowrap pb-2 pl-2 text-right font-medium text-ink-3">合计</th>
              </tr>
            </thead>
            <tbody>
              {projects.map(p => (
                <tr key={p} className="border-t border-line">
                  <td className="py-1.5 pr-2">
                    <ProjectBadge project={p} size="sm" />
                  </td>
                  {MATRIX_COLS.map(c => {
                    const k = `${p}|${c.key}`;
                    const n = value(p, c.states);
                    const on = !!picked?.project?.includes(p) && c.states.every(s => picked?.state?.includes(s) || !matrix.states.includes(s)) && !!picked?.state?.length;
                    const label = c.key === 'other' ? `其他（${c.states.map(s => FINDING_STATE_LABEL[s]).join('、')}）` : c.label;
                    return (
                      <td key={c.key} className="py-1 pl-1.5">
                        <button
                          type="button"
                          disabled={n === 0}
                          onClick={() => onPick(p, c.states)}
                          onPointerEnter={() => setHover(k)}
                          onPointerLeave={() => setHover(h => (h === k ? undefined : h))}
                          onFocus={() => setHover(k)}
                          onBlur={() => setHover(h => (h === k ? undefined : h))}
                          aria-label={`${p} · ${label}：${n} 项`}
                          aria-pressed={on}
                          title={`${p} · ${label}：${n} 项`}
                          className={cn(
                            'flex h-8 w-full items-center gap-1.5 rounded-md px-1.5 text-left transition-colors max-md:h-10',
                            n ? 'hover:bg-wash' : 'cursor-default',
                            (on || hover === k) && n > 0 && 'bg-wash',
                            on && 'shadow-[inset_0_0_0_1px_var(--line-strong)]',
                          )}
                        >
                          <span className="tabular w-7 shrink-0 text-right font-semibold text-ink-1 max-md:w-6">{n || <span className="font-normal text-ink-3">·</span>}</span>
                          <span className="relative h-1.5 min-w-0 flex-1">
                            {n > 0 && (
                              <span
                                className="absolute inset-y-0 left-0 rounded-r-full transition-[width] duration-300"
                                style={{ width: `${Math.max(3, (n / max) * 100)}%`, background: c.emph ? EMPH : MUTED }}
                              />
                            )}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                  <td className="tabular py-1.5 pl-2 text-right font-medium text-ink-2">{total(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ChartCard>
  );
}

export function FindingsTrend({ days, unsettled, settled }: { days: string[]; unsettled: number[]; settled: number[] }) {
  const last = days.length - 1;
  return (
    <ChartCard
      title="未了结与已了结（随时间）"
      description="按状态页提交重建：未了结 = 未处置、等负责人或已推迟；已了结 = 已处置、已吸收、已转移或已从状态页删除。"
      testId="findings-trend"
      legend={
        <>
          <LegendKey color={EMPH} label="未了结" value={last >= 0 ? unsettled[last] : 0} />
          <LegendKey color="var(--ink-3)" label="已了结" value={last >= 0 ? settled[last] : 0} />
        </>
      }
      table={
        <DataTable
          head={['日期', '未了结', '已了结', '合计']}
          rows={[...days.keys()].reverse().map(i => [days[i], unsettled[i], settled[i], unsettled[i] + settled[i]])}
        />
      }
    >
      {days.length < 2 ? (
        <p className="py-6 text-center text-[13px] text-ink-3">时间跨度不足一天</p>
      ) : (
        <TrendChart
          ariaLabel="每日未了结与已了结的发现数"
          days={days}
          series={[
            { key: 'u', label: '未了结', color: EMPH, values: unsettled, area: true },
            { key: 's', label: '已了结', color: 'var(--ink-3)', values: settled },
          ]}
        />
      )}
    </ChartCard>
  );
}
