// 发现: findings this task registered (start record, batches, status note) and findings that name
// it as owner (建议归属 / 归属任务), with state, when they were added or deleted and by which PR.

import { useMemo } from 'react';
import type { Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { EmptyState } from '@/components/ui/empty-state';
import { dayOf } from '@/lib/format';
import { cn } from '@/lib/cn';
import { cellSrc } from '@/lib/ledger';
import { StateChip } from '@/views/asof-ui';
import { RecordChip } from './links';
import { OPEN_FINDING, shortWorkId, type FindingRelation, type FindingRow } from './model';
import { Clamp, FindingStateBadge, PageSection } from './ui';
import { useParamState } from './url-state';
import { VirtualList } from './VirtualList';

const FILTERS = ['all', 'registered', 'owned', 'open'] as const;
type FindFilter = (typeof FILTERS)[number];

const REL_TITLE: Partial<Record<FindingRelation, string>> = {
  rejected: '建议归属点名本任务，但写明本任务没有承接（开工时拒绝、不纳入、不承接或已改为其他任务）',
};

const REL_LABEL: Record<FindingRelation, string> = {
  registered: '本任务登记',
  owned: '归属本任务',
  rejected: '已拒绝',
  rewritten: '本任务改写',
  deleted: '本任务删去',
  suggested: '建议归本任务',
  resolved: '本任务处置',
};

export function FindingsSection({ task, rows }: { task: Task; rows: FindingRow[] }) {
  const [filter, setFilter] = useParamState<FindFilter>('find', 'all', FILTERS);
  const counts = useMemo(
    () => ({
      registered: rows.filter(r => r.relations.includes('registered')).length,
      owned: rows.filter(r => r.relations.includes('owned')).length,
      rejected: rows.filter(r => r.relations.includes('rejected')).length,
      open: rows.filter(r => r.f.present && OPEN_FINDING.has(r.f.state)).length,
    }),
    [rows],
  );
  const shown = rows.filter(r =>
    filter === 'all' ? true : filter === 'open' ? r.f.present && OPEN_FINDING.has(r.f.state) : r.relations.includes(filter),
  );
  return (
    <PageSection
      id="findings"
      title="发现"
      count={rows.length}
      description={rows.length ? `登记 ${counts.registered} · 归属 ${counts.owned}${counts.rejected ? ` · 已拒绝 ${counts.rejected}` : ''} · 仍未处置 ${counts.open}` : undefined}
      actions={
        rows.length > 0 ? (
          <SegmentedControl
            size="sm"
            aria-label="筛选发现"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `全部 ${rows.length}` },
              { value: 'registered', label: `登记 ${counts.registered}` },
              { value: 'owned', label: `归属 ${counts.owned}` },
              { value: 'open', label: `未处置 ${counts.open}` },
            ]}
          />
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <EmptyState title="没有与这个任务相关的发现" />
      ) : shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-3">这一类没有发现。</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <VirtualList
            items={shown}
            getKey={r => r.f.id}
            estimate={110}
            className="[&>li:last-child>div]:border-b-0"
            render={r => <FindingLine row={r} taskId={task.id} />}
          />
        </div>
      )}
    </PageSection>
  );
}

function FindingLine({ row: r, taskId }: { row: FindingRow; taskId: string }) {
  const f = r.f;
  const otherOwners = f.ownerTasks.filter(t => t !== taskId);
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-3 md:px-4', !f.present && 'bg-wash/50')}>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <EntityChip id={f.id} showTitle={false} />
        <FindingStateBadge finding={f} />
        {r.relations.map(rel => (
          <span
            key={rel}
            title={REL_TITLE[rel]}
            data-relation={rel}
            className={cn('rounded border px-1.5 py-px text-[11px]', rel === 'rejected' ? 'border-dashed border-line-strong text-ink-3' : 'border-line text-ink-2')}
          >
            {REL_LABEL[rel]}
            {rel === 'registered' && r.batch !== undefined && <span className="text-ink-3"> · {r.batch === 0 ? '开工' : `批 ${r.batch}`}</span>}
          </span>
        ))}
        {f.day && <span className="tabular ml-auto text-xs text-ink-3">{f.day}</span>}
      </div>
      <Clamp lines={2} contentClassName="text-[13px] leading-relaxed text-ink-1">
        <MarkdownView text={f.text} inline docPath={cellSrc(f)?.path} />
      </Clamp>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
        {f.addedIn && (
          <span className="inline-flex items-center gap-1">
            登记于 <span className="tabular text-ink-2">{dayOf(f.addedIn.t)}</span>
            {f.addedIn.pr && <EntityChip id={f.addedIn.pr} size="sm" showTitle={false} />}
          </span>
        )}
        {f.removedIn && (
          <span className="inline-flex items-center gap-1">
            删除于 <span className="tabular text-ink-2">{dayOf(f.removedIn.t)}</span>
            {f.removedIn.pr && <EntityChip id={f.removedIn.pr} size="sm" showTitle={false} />}
          </span>
        )}
        {r.record && (
          <span className="inline-flex items-center gap-1">
            <RecordChip id={r.record} />
          </span>
        )}
        {f.sourceTask && f.sourceTask !== taskId && (
          <span className="inline-flex items-center gap-1">
            来源 <StateChip mono id={f.sourceTask} size="sm" showTitle={false} statusIcon label={shortWorkId(f.sourceTask, taskId)} />
          </span>
        )}
        {otherOwners.length > 0 && (
          <span className="inline-flex flex-wrap items-center gap-1">
            {r.relations.includes('owned') ? '同归' : '归属'}
            {otherOwners.slice(0, 4).map(t => (
              <StateChip mono key={t} id={t} size="sm" showTitle={false} statusIcon label={shortWorkId(t, taskId)} />
            ))}
            {otherOwners.length > 4 && <span>等 {otherOwners.length} 个</span>}
          </span>
        )}
        {otherOwners.length === 0 && !r.relations.includes('owned') && f.owner && (
          <span className="inline-flex min-w-0 max-w-full items-center gap-1">
            建议归属
            <span className="min-w-0 truncate text-ink-2">
              <MarkdownView text={f.owner} inline docPath={cellSrc(f)?.path} linkRefs={false} />
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
