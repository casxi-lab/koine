// The task page (/e/<task id>): header with state, 活动位, queue, budget and figures; then 判据,
// 批次, 产出, 发现, 依赖, 状态史, 原文 and 被提及, with a sticky section nav (rail on wide screens,
// strip on narrow ones). Filter and selection state lives in the URL (?crit=, ?batch=, ?prs=, ?find=).

import { useCallback, useMemo } from 'react';
import type { Task } from '@shared/model';
import { StatusBadge } from '@/components/StatusBadge';
import { useBacklinks } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { BacklinksSection } from '@/entities/GenericEntityView';
import { useReducedMotion } from 'motion/react';
import { AsOfNote } from '@/views/asof-ui';
import { BatchTimeline } from './BatchTimeline';
import { CriteriaSection } from './CriteriaSection';
import { DepsSection } from './DepsSection';
import { FindingsSection } from './FindingsSection';
import {
  adrRows, artifactRows, BUDGET_SCOPE_LABEL, budgetUse, criterionRows, depGroups, findingRows, OPEN_FINDING, sortedBatches, timelineOf,
} from './model';
import { OutputsSection } from './OutputsSection';
import { RelatedOdList } from './RelatedSections';
import { splitArchived, taskOwnerDecisions } from '@/views/entity/related';
import { SectionRail, SectionStrip, useInitialHashScroll, useJump, useScrollSpy, type NavSection } from './SectionNav';
import { SourceSection } from './SourceSection';
import { useTaskSources } from './sources';
import { StatusHistorySection } from './StatusHistory';
import { TaskHeader, type HeaderFigures } from './TaskHeader';
import { Meter, PageSection, PipMeter } from './ui';
import { useNumberParam } from './url-state';

export function TaskPage({ task }: { task: Task }) {
  const atlas = useAtlasAt();
  const reduce = useReducedMotion();
  const rows = useMemo(() => criterionRows(atlas, task), [atlas, task]);
  const nodes = useMemo(() => timelineOf(atlas, task), [atlas, task]);
  const findings = useMemo(() => findingRows(atlas, task), [atlas, task]);
  const adrs = useMemo(() => adrRows(atlas, task), [atlas, task]);
  const artifacts = useMemo(() => artifactRows(atlas, task), [atlas, task]);
  const ods = useMemo(() => taskOwnerDecisions(atlas, task), [atlas, task]);
  const deps = useMemo(() => depGroups(atlas, task), [atlas, task]);
  const budget = budgetUse(atlas, task);
  const sources = useTaskSources(task);
  const backlinks = useBacklinks(task.id);
  const mentionCount = useMemo(() => new Set(backlinks.value.filter(b => b.from !== task.id).map(b => b.from)).size, [backlinks.value, task.id]);
  const [batch, setBatch] = useNumberParam('batch');
  const jump = useJump();
  useInitialHashScroll(true);

  const statusDoc = atlas.getAs(task.version, 'version')?.statusPage;
  const live = task.work === 'IN PROGRESS' || task.active === true;
  const unchecked = rows.filter(r => !r.checked).length;
  const batches = sortedBatches(task);
  // Live relations only: those into archived work are collapsed under 归档 in the section.
  const depCount = useMemo(() => {
    const ids = [
      ...deps.upstream, ...deps.downstream,
      ...[...deps.handoffIn, ...deps.handoffOut, ...deps.prereqIn, ...deps.prereqOut, ...deps.crossRefIn, ...deps.crossRefOut, ...deps.takesOverIn, ...deps.takesOverOut].map(r => r.other),
    ];
    return splitArchived(atlas, ids, id => id, task.version).live.length;
  }, [atlas, deps, task.version]);
  const outputs = task.prs.length + adrs.length + artifacts.length;

  const sections: NavSection[] = [
    { id: 'criteria', label: '判据', count: rows.length, flag: live && unchecked > 0 },
    { id: 'batches', label: '批次', count: batches.length },
    { id: 'outputs', label: '产出', count: outputs },
    { id: 'findings', label: '发现', count: findings.length },
    ...(ods.length > 0 ? [{ id: 'decisions', label: '待决', count: ods.length, flag: ods.some(o => o.od.state === 'open') }] : []),
    { id: 'deps', label: '依赖', count: depCount },
    { id: 'history', label: '状态史', count: task.statusHistory.length },
    { id: 'source', label: '原文' },
    ...(mentionCount > 0 ? [{ id: 'mentions', label: '被提及', count: mentionCount }] : []),
  ];
  const active = useScrollSpy(sections.map(s => s.id));

  const figures: HeaderFigures = {
    rows,
    batches: batches.length,
    lastBatchDay: batches[batches.length - 1]?.day,
    budget,
    findings: {
      total: findings.length,
      registered: findings.filter(f => f.relations.includes('registered')).length,
      owned: findings.filter(f => f.relations.includes('owned')).length,
      open: findings.filter(f => f.f.present && OPEN_FINDING.has(f.f.state)).length,
    },
    adrs: adrs.length,
    artifacts: artifacts.length,
    prs: task.prs.length,
  };

  const selectBatch = useCallback(
    (n: number | undefined, scroll = false) => {
      setBatch(n);
      if (scroll && n !== undefined) {
        requestAnimationFrame(() =>
          document.getElementById(`batch-${n}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }),
        );
      }
    },
    [setBatch, reduce],
  );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <TaskHeader task={task} sources={sources} figures={figures} onJump={jump} />
      <AsOfNote testId="task-asof-note">判据、批次、产出与发现只计当日已有的记录，依赖节点按当日状态；活动位与下一步无法回溯，不显示。</AsOfNote>
      <SectionStrip sections={sections} active={active} onJump={jump} className="lg:hidden" />
      <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_12.5rem] xl:gap-12">
        <div className="flex min-w-0 flex-col gap-12">
          <CriteriaSection task={task} rows={rows} selectedBatch={batch} onSelectBatch={n => selectBatch(n === batch ? undefined : n, n !== batch)} />
          <BatchTimeline task={task} nodes={nodes} selectedBatch={batch} onSelectBatch={n => selectBatch(n)} />
          <OutputsSection task={task} />
          <FindingsSection task={task} rows={findings} />
          {ods.length > 0 && (
            <PageSection
              id="decisions"
              title="待负责人决定"
              count={ods.length}
              description="待负责人决定登记中涉及这个任务的事项，以及由它的记录或 ADR 决定的"
            >
              <RelatedOdList rows={ods} relativeTo={task.id} empty="没有涉及这个任务的待决事项。" />
            </PageSection>
          )}
          <DepsSection task={task} />
          <StatusHistorySection history={task.statusHistory} notePath={statusDoc ? atlas.docs.get(statusDoc)?.path : undefined} />
          <SourceSection task={task} sources={sources} />
          {mentionCount > 0 && (
            <div id="mentions" className="scroll-mt-[calc(var(--nav-h)+4rem)] lg:scroll-mt-[calc(var(--nav-h)+1.25rem)]">
              <BacklinksSection id={task.id} />
            </div>
          )}
        </div>
        <aside className="max-lg:hidden" aria-label="本页导航">
          <div className="sticky top-[calc(var(--nav-h)+1.5rem)] flex flex-col gap-5">
            <SectionRail sections={sections} active={active} onJump={jump} />
            <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface px-3 py-3 text-xs">
              <StatusBadge work={task.work} result={task.result} size="sm" showResult />
              <div className="flex items-center justify-between gap-2 text-ink-3">
                <span>判据</span>
                <Meter ratio={rows.length ? (rows.length - unchecked) / rows.length : 0} tone="good" width="w-14" label={`${rows.length - unchecked}/${rows.length}`} />
              </div>
              <div className="flex items-center justify-between gap-2 text-ink-3" title={BUDGET_SCOPE_LABEL[budget.scope].long}>
                <span>{BUDGET_SCOPE_LABEL[budget.scope].short}</span>
                <span className="inline-flex items-center gap-1.5">
                  <PipMeter used={budget.used} cap={budget.cap} done={task.work === 'COMPLETE'} compact={(budget.cap ?? 0) > 5} />
                  <span className="tabular text-ink-2">
                    {budget.used}
                    {budget.cap !== undefined ? `/≤${budget.cap}` : ''}
                  </span>
                </span>
              </div>
              {task.queue !== undefined && (
                <div className="flex items-center justify-between gap-2 text-ink-3">
                  <span>队列</span>
                  <span className="tabular text-ink-2">第 {task.queue} 位</span>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
