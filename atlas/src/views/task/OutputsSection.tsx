// 产出: the task's PRs (implementation repositories and casxi-build), the ADRs it introduced or that
// deliver its criteria, the artifacts its records name (pinned to a commit when written), and the
// proposals that belong to it.

import { ExternalLink } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import type { Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { Badge } from '@/components/ui/badge';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { dayOf } from '@/lib/format';
import { ADR_STATUS_LABEL, RECORD_KIND_LABEL } from '@/lib/labels';
import { RichTitle } from '@/components/RichTitle';
import { ArtifactLink, RecordChip } from './links';
import {
  ADR_VIA_LABEL, adrRows, artifactRows, BUDGET_SCOPE_LABEL, budgetUse, mentionedPrs, proposalsOf, prRows, recordAdrMentions, type BudgetUse, type PrRow,
} from './model';
import { RepoTag } from './RepoTag';
import { Muted, PageSection } from './ui';
import { useParamState } from './url-state';

const PR_FILTERS = ['all', 'impl', 'build'] as const;
type PrFilter = (typeof PR_FILTERS)[number];

export const PROPOSAL_FAMILY_LABEL: Record<string, string> = {
  'cas-record': 'CAS 记录',
  'sys-feature': '系统功能',
  comparison: '比较提案',
  selection: '选型提案',
  position: '立场提案',
  'plan-change': '计划变更',
  other: '提案',
};

export function OutputsSection({ task }: { task: Task }) {
  const atlas = useAtlasAt();
  const prs = useMemo(() => prRows(atlas, task), [atlas, task]);
  const adrs = useMemo(() => adrRows(atlas, task), [atlas, task]);
  const artifacts = useMemo(() => artifactRows(atlas, task), [atlas, task]);
  const proposals = useMemo(() => proposalsOf(atlas, task), [atlas, task]);
  const mentioned = useMemo(() => mentionedPrs(atlas, task), [atlas, task]);
  const adrMentions = useMemo(() => recordAdrMentions(atlas, task, adrs), [atlas, task, adrs]);
  const budget = budgetUse(atlas, task);
  const total = prs.length + adrs.length + artifacts.length + proposals.length;
  return (
    <PageSection id="outputs" title="产出" count={total} description="PR、ADR、产物与提案">
      <div className="flex flex-col gap-6">
        <PrTable rows={prs} mentioned={mentioned} budget={budget} />
        <Sub title="ADR" count={adrs.length} hint="本任务的记录引入的、与其记录同一 PR 加入且点名本任务的，以及交付其判据的">
          {adrs.length === 0 ? (
            <Muted>没有本任务引入或为其交付判据的 ADR。</Muted>
          ) : (
            <ul className="overflow-hidden rounded-xl border border-line bg-surface">
              {adrs.map(r => (
                <li key={r.adr.id} className="flex min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-3 last:border-b-0 md:px-4">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <EntityChip id={r.adr.id} showTitle={false} />
                    <EntityLink id={r.adr.id} className="min-w-0 text-[13px] font-medium [overflow-wrap:anywhere]">
                      <RichTitle text={r.adr.title} />
                    </EntityLink>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
                    <Badge size="sm" variant={r.adr.status === 'accepted' ? 'outline' : 'dashed'}>
                      {ADR_STATUS_LABEL[r.adr.status]}
                    </Badge>
                    {r.adr.day && <span className="tabular">{r.adr.day}</span>}
                    {r.adr.decisions.length > 0 && <span>· 决策 {r.adr.decisions.length} 条</span>}
                    {r.via.filter(v => v !== 'delivers').map(v => (
                      <span key={v} data-adr-via={v} className="inline-flex items-center gap-1">
                        · {ADR_VIA_LABEL[v]}
                        {v === 'record' && r.record && <RecordChip id={r.record} />}
                      </span>
                    ))}
                    {r.delivers.length > 0 && (
                      <span className="inline-flex flex-wrap items-center gap-1" data-adr-via="delivers">
                        · {ADR_VIA_LABEL.delivers}
                        {r.delivers.map(k => (
                          <EntityChip mono key={k} id={`${task.id}#${k}`} label={k} size="sm" />
                        ))}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {adrMentions.length > 0 && (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 pt-1 text-xs text-ink-3" data-testid="adr-mentions">
              <span title="记录点名但不归本任务的 ADR：多任务记录中其他任务的决定、规划记录与引用">记录中另提及</span>
              {adrMentions.map(a => (
                <EntityChip key={a} id={a} size="sm" showTitle={false} />
              ))}
            </div>
          )}
        </Sub>
        <Sub title="产物" count={artifacts.length} hint="记录点名的文件，固定到记录写明的提交；* 为点名它的记录在该仓库的合并；@最新 为读取时的最新提交">
          {artifacts.length === 0 ? (
            <Muted>未能从记录中提取产物。</Muted>
          ) : (
            <ArtifactList rows={artifacts} />
          )}
        </Sub>
        {proposals.length > 0 && (
          <Sub title="提案" count={proposals.length}>
            <ul className="overflow-hidden rounded-xl border border-line bg-surface">
              {proposals.map(d => (
                <li key={d.id} className="flex min-w-0 flex-col gap-1 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4">
                  <EntityLink id={d.id} className="text-[13px] font-medium [overflow-wrap:anywhere]">
                    <RichTitle text={d.title} />
                  </EntityLink>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
                    <span className="break-all font-mono">{d.path}</span>
                    {d.proposal && <Badge size="sm" variant="muted">{PROPOSAL_FAMILY_LABEL[d.proposal.family] ?? '提案'}</Badge>}
                    {d.proposal?.batch !== undefined && <span>批 {d.proposal.batch}</span>}
                    {d.proposal?.criteria.map(k => (
                      <EntityChip mono key={k} id={`${task.id}#${k}`} label={k} size="sm" />
                    ))}
                    {d.proposal?.decidedBy?.map(a => (
                      <span key={a} className="inline-flex items-center gap-1">
                        · 决定于 <EntityChip id={a} size="sm" showTitle={false} />
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </Sub>
        )}
      </div>
    </PageSection>
  );
}

function Sub({ title, count, hint, actions, children }: { title: string; count?: number; hint?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-baseline gap-2 text-[13px] font-semibold text-ink-1">
          {title}
          {count !== undefined && <span className="tabular text-xs font-normal text-ink-3">{count}</span>}
          {hint && <span className="text-xs font-normal text-ink-3 max-sm:hidden">{hint}</span>}
        </h3>
        {actions}
      </div>
      {children}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// PRs

const PR_GRID = 'md:grid md:grid-cols-[6.5rem_5.5rem_minmax(0,1fr)_8.5rem_5.5rem_2.25rem] md:items-center md:gap-3';

function PrTable({ rows, mentioned, budget }: { rows: PrRow[]; mentioned: string[]; budget: BudgetUse }) {
  const counted = new Set(budget.prs);
  const [filter, setFilter] = useParamState<PrFilter>('prs', 'all', PR_FILTERS);
  const impl = rows.filter(r => r.impl).length;
  const shown = rows.filter(r => (filter === 'all' ? true : filter === 'impl' ? r.impl : !r.impl));
  return (
    <Sub
      title="PR"
      count={rows.length}
      actions={
        rows.length > 0 ? (
          <SegmentedControl
            size="sm"
            aria-label="按仓库筛选 PR"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `全部 ${rows.length}` },
              { value: 'impl', label: `实现 ${impl}` },
              { value: 'build', label: `casxi-build ${rows.length - impl}` },
            ]}
          />
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <Muted>没有归到本任务的 PR。</Muted>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className={cn('hidden border-b border-line bg-wash px-4 py-2 text-[11px] font-medium text-ink-3', PR_GRID)}>
            <span>仓库</span>
            <span>编号</span>
            <span>标题 · 分支</span>
            <span>作用</span>
            <span>合并</span>
            <span>
              <span className="sr-only">GitHub</span>
            </span>
          </div>
          <ul>
            {shown.map(r => (
              <PrLine key={r.id} row={r} counted={counted.has(r.id)} />
            ))}
          </ul>
          {shown.length === 0 && <p className="px-4 py-4 text-[13px] text-ink-3">这一类没有 PR。</p>}
        </div>
      )}
      {rows.length > 0 && (
        <p className="text-[11px] text-ink-3" data-testid="budget-scope">
          预算：{BUDGET_SCOPE_LABEL[budget.scope].long}；计入 {budget.counted} 个
          {budget.stated && <>，记录写明用 <span className="tabular text-ink-2">{budget.stated.used}</span> 个</>}
          。
        </p>
      )}
      {mentioned.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 pt-1 text-xs text-ink-3" data-testid="pr-mentions">
          <span title="记录只是顺带点名的 PR：基线、变基、引用与其他批次或任务的 PR">记录中另提及</span>
          {mentioned.map(p => (
            <EntityChip key={p} id={p} size="sm" showTitle={false} />
          ))}
        </div>
      )}
    </Sub>
  );
}

function PrLine({ row: r, counted }: { row: PrRow; counted: boolean }) {
  const pr = r.pr;
  const role = !pr
    ? '不在合并记录中'
    : r.addedRecords.length
    ? r.addedRecords.map(x => `添加${RECORD_KIND_LABEL[x.recordKind]}记录`).join('、')
    : r.batches.length
      ? `批 ${r.batches.join('、')}`
      : r.impl
        ? '实现'
        : '记录与状态';
  return (
    <li className={cn('flex min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4', PR_GRID)}>
      <span className="flex items-center gap-2 md:contents">
        <span>
          <RepoTag repo={r.repo} />
        </span>
        <span>
          <EntityChip mono id={r.id} label={`#${r.number}`} size="sm" />
        </span>
        <span className="tabular ml-auto text-xs text-ink-3 md:hidden">{pr?.mergedAt ? dayOf(pr.mergedAt) : '未合并'}</span>
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="min-w-0 text-[13px] text-ink-1 [overflow-wrap:anywhere]">{pr?.title ?? r.id}</span>
        {pr?.branch && <span className="min-w-0 truncate font-mono text-[11px] text-ink-3" title={pr.branch}>{pr.branch}</span>}
      </span>
      <span className="text-xs text-ink-2 max-md:text-ink-3">
        {role}
        {counted && <span className="ml-1 whitespace-nowrap rounded border border-line px-1 text-[10px] text-ink-3" title="计入 PR 预算">计入预算</span>}
      </span>
      <span className="tabular hidden text-xs text-ink-2 md:block" title={pr?.mergeCommit}>
        {pr?.mergedAt ? dayOf(pr.mergedAt) : '—'}
      </span>
      {pr?.url ? (
        <a
          href={pr.url}
          target="_blank"
          rel="noreferrer"
          className="hidden size-9 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-wash hover:text-ink-1 md:inline-flex"
          aria-label={`在 GitHub 打开 ${r.id}`}
        >
          <ExternalLink className="size-4" />
        </a>
      ) : (
        <span className="hidden md:block" />
      )}
    </li>
  );
}

// ------------------------------------------------------------------------------------------------
// Artifacts

function ArtifactList({ rows }: { rows: ReturnType<typeof artifactRows> }) {
  const groups = useMemo(() => {
    const m = new Map<string, typeof rows>();
    for (const r of rows) m.set(r.repo, [...(m.get(r.repo) ?? []), r]);
    return [...m.entries()];
  }, [rows]);
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {groups.map(([repo, rs]) => (
        <div key={repo} className="border-b border-line last:border-b-0">
          <div className="flex items-center gap-2 bg-wash/70 px-3.5 py-1.5 md:px-4">
            <RepoTag repo={repo} />
            <span className="tabular text-xs text-ink-3">{rs.length}</span>
          </div>
          <ul>
            {rs.map(r => (
              <li key={r.path} className="flex min-w-0 flex-col gap-1 border-t border-line px-3.5 py-2 first:border-t-0 md:flex-row md:items-center md:gap-3 md:px-4">
                <ArtifactLink repo={r.repo} path={r.path} sha={r.sha} pin={r.pin} entity={r.entity} showRepo={false} className="min-w-0 flex-1" />
                <span className="flex min-w-0 flex-wrap items-center gap-1">
                  {r.roles.map(role => (
                    <Badge key={role} size="sm" variant="muted">
                      {role}
                    </Badge>
                  ))}
                  {r.records.map(rec => (
                    <RecordChip key={rec} id={rec} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
