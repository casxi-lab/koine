// Milestone page: state and task counts (ring), 成果 / 退出条件 / 关闭条件 / 关闭的需求, the task
// table, milestone-level dependencies (which milestones its tasks wait on and which wait on it,
// with edge counts), cross-project relations, records, status history and the plan section.

import { ChevronRight, FileText, GitFork } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Milestone, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { KindIcon } from '@/components/KindIcon';
import { KeyValue, type KeyValueItem } from '@/components/Layout';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { entityHref } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { countsOf } from '@/lib/entity';
import { EDGE_LABEL, RECORD_KIND_LABEL } from '@/lib/labels';
import { BacklinksSection } from '@/entities/GenericEntityView';
import { AsOfNote, AsOfStamp, StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { graphHref } from '@/views/graph/scope';
import { NeighborhoodEmbed } from '@/views/graph/NeighborhoodEmbed';
import { EntityTimeline } from '@/views/timeline/EntityTimeline';
import { ArchivedRelations } from './DepsSection';
import { splitArchived } from '@/views/entity/related';
import { crossProjectEdges, milestoneLinks, ownedFindingIndex, shortWorkId, taskSummary, type MilestoneLink } from './model';
import { SectionRail, SectionStrip, useInitialHashScroll, useJump, useScrollSpy, type NavSection } from './SectionNav';
import { SourceExcerpt } from './SourceExcerpt';
import { TaskTable } from './TaskTable';
import { RelatedAdrList, RelatedOdList } from './RelatedSections';
import { relatedAdrs, relatedOwnerDecisions } from '@/views/entity/related';
import { Clamp, HIT, Muted, PageSection } from './ui';

const actionBtn = cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:px-3');

export function MilestonePage({ milestone: m }: { milestone: Milestone }) {
  const atlas = useAtlasAt();
  const now = atlas.asOf ? atlas.latest.getAs(m.id, 'milestone') : undefined;
  const jump = useJump();
  useInitialHashScroll(true);
  const tasks = useMemo(() => m.tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t), [atlas, m.tasks]);
  const sums = useMemo(() => {
    const owned = ownedFindingIndex(atlas);
    return tasks.map(t => taskSummary(atlas, t, owned));
  }, [atlas, tasks]);
  const links = useMemo(() => milestoneLinks(atlas, m.tasks), [atlas, m.tasks]);
  // Relations into frozen or archived versions (void ids) are collapsed under 归档 (data-plans-6).
  const crossAll = useMemo(() => splitArchived(atlas, crossProjectEdges(atlas, m.tasks, m.project), c => c.other, m.version), [atlas, m.tasks, m.project, m.version]);
  const cross = crossAll.live;
  const adrs = useMemo(() => relatedAdrs(atlas, m.tasks, { records: m.records, asOf: atlas.asOf }), [atlas, m.tasks, m.records]);
  const ods = useMemo(
    () => relatedOwnerDecisions(atlas, m.tasks, { adrs: adrs.map(a => a.adr.id), records: m.records }),
    [atlas, m.tasks, m.records, adrs],
  );
  const counts = countsOf(m);
  const crit = sums.reduce((a, s) => ({ checked: a.checked + s.criteria.checked, total: a.total + s.criteria.total }), { checked: 0, total: 0 });
  const prs = new Set(tasks.flatMap(t => t.prs.filter(p => !p.startsWith('casxi-build#')))).size;
  const findings = new Set(tasks.flatMap(t => t.findings)).size;
  const active = tasks.filter(t => t.active);
  const taskRecords = useMemo(() => {
    const own = new Set(m.records ?? []);
    const ids = [...new Set(tasks.flatMap(t => t.records))].filter(id => !own.has(id));
    const day = (id: string) => atlas.getAs(id, 'record')?.addedAt ?? atlas.getAs(id, 'record')?.day ?? '';
    return ids.sort((a, b) => (day(a) < day(b) ? 1 : day(a) > day(b) ? -1 : 0));
  }, [atlas, tasks, m.records]);

  const sections: NavSection[] = [
    { id: 'summary', label: '概要' },
    { id: 'tasks', label: '任务', count: tasks.length },
    { id: 'deps', label: '依赖', count: links.upstream.length + links.downstream.length },
    ...(cross.length || crossAll.archived.length ? [{ id: 'cross', label: '跨项目', count: cross.length }] : []),
    ...(adrs.length ? [{ id: 'adrs', label: 'ADR', count: adrs.length }] : []),
    ...(ods.length ? [{ id: 'decisions', label: '待决', count: ods.length, flag: ods.some(o => o.od.state === 'open') }] : []),
    { id: 'records', label: '记录', count: (m.records?.length ?? 0) + taskRecords.length },
    { id: 'history', label: '变化' },
    { id: 'source', label: '原文' },
    { id: 'mentions', label: '被提及' },
  ];
  const activeSection = useScrollSpy(sections.map(s => s.id));

  const summary: KeyValueItem[] = [
    { key: 'outcome', label: '成果', value: <MarkdownView text={m.outcome} inline /> },
    ...(m.exitCondition ? [{ key: 'exit', label: '退出条件', value: <MarkdownView text={m.exitCondition} inline docPath={m.src?.path} /> }] : []),
    { key: 'close', label: '关闭条件', value: <MarkdownView text={m.closeCondition} inline /> },
    ...(m.closesRequirements
      ? [{ key: 'req', label: '关闭的需求', value: <Clamp lines={4}><MarkdownView text={m.closesRequirements} inline docPath={m.src?.path} /></Clamp> }]
      : []),
    ...(m.intro ? [{ key: 'intro', label: '引言', value: <Clamp lines={3}><MarkdownView text={m.intro} inline docPath={m.src?.path} /></Clamp> }] : []),
    ...(m.note ? [{ key: 'note', label: '状态说明', value: <MarkdownView text={m.note} inline /> }] : []),
  ];

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
          <span className="inline-flex items-center gap-1">
            <KindIcon kind="milestone" className="size-3.5" />
            里程碑
          </span>
          <ProjectBadge project={m.project} size="sm" />
          <ChevronRight className="size-3" aria-hidden />
          <EntityChip id={m.version} size="sm" showTitle={false} />
        </div>
        <div className="flex min-w-0 items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 [overflow-wrap:anywhere] md:text-2xl"><RichTitle text={m.title} /></h1>
            <div className="mt-1 font-mono text-xs text-ink-3">{m.id}</div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge work={m.work} result={m.result} showResult />
              <AsOfStamp now={now && (now.work !== m.work || now.result !== m.result) ? <StatusBadge work={now.work} result={now.result} size="sm" /> : undefined} />
              {active.map(t => (
                <span key={t.id} className="inline-flex items-center gap-1 text-xs text-ink-2">
                  活动位 <StateChip id={t.id} size="sm" statusIcon showTitle={false} />
                </span>
              ))}
            </div>
          </div>
          <ProgressRing counts={counts} size={72} stroke={6} className="shrink-0" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {m.src && (
            <Link to={entityHref(atlas.docFor(m.id)?.id ?? m.src.path, { lines: { start: m.src.line ?? 1, end: m.src.endLine } })} className={actionBtn}>
              <FileText />
              计划节
            </Link>
          )}
          <Link to={graphHref({ versions: [m.version], level: 'task', focus: m.id, up: 1, down: 1 })} className={actionBtn}>
            <GitFork />
            依赖图
          </Link>
          <SourceLink src={m.src} variant="button" label="GitHub" className="max-md:h-11 max-md:px-3" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Figure label="任务" value={`${counts?.complete ?? 0}/${tasks.length}`} sub={counts ? <ProgressBar counts={counts} size="sm" showLabel={false} /> : undefined} />
          <Figure label="判据" value={`${crit.checked}/${crit.total}`} sub={<span className="text-[11px] text-ink-3">全部任务合计</span>} />
          <Figure label="实现 PR" value={prs} sub={<span className="text-[11px] text-ink-3">不同的组件 PR</span>} />
          <Figure label="发现" value={findings} sub={<span className="text-[11px] text-ink-3">任务登记的</span>} />
        </div>
      </header>
      <AsOfNote>状态、进度与任务表按当日的状态史；当日尚未列入的任务不在表中；活动位无法回溯，不显示。</AsOfNote>
      <SectionStrip sections={sections} active={activeSection} onJump={jump} className="lg:hidden" />
      <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_12.5rem] xl:gap-12">
        <div className="flex min-w-0 flex-col gap-12">
          <PageSection id="summary" title="概要">
            <div className="rounded-xl border border-line bg-surface px-4 py-1 md:px-5">
              <KeyValue items={summary} className="[&>div:last-child>*]:border-b-0" />
            </div>
          </PageSection>
          <PageSection id="tasks" title="任务" count={tasks.length} actions={<ProgressLegend className="max-md:hidden" />}>
            <TaskTable tasks={m.tasks} relativeTo={m.id} />
          </PageSection>
          <PageSection
            id="deps"
            title="里程碑依赖"
            description={`由任务的验收依赖汇总；里程碑内部依赖 ${links.internal} 条`}
            actions={
              <Link to={graphHref({ versions: [m.version], level: 'task', focus: m.id, up: 1, down: 1 })} className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11')}>
                <GitFork />
                在依赖图中查看
              </Link>
            }
          >
            <div className="flex min-w-0 flex-col gap-3">
              <div className="grid min-w-0 gap-3 md:grid-cols-2">
                <LinkList title="依赖的里程碑（它等）" links={links.upstream} relativeTo={m.id} />
                <LinkList title="依赖它的里程碑（等它）" links={links.downstream} relativeTo={m.id} />
              </div>
              <NeighborhoodEmbed id={m.id} height={400} label="显示任务依赖图" />
            </div>
          </PageSection>
          {(cross.length > 0 || crossAll.archived.length > 0) && (
            <PageSection id="cross" title="跨项目关系" count={cross.length} description="任务与判据的移交、承接、判据级前提与引用中指向其他项目的">
              {crossAll.archived.length > 0 && (
                <div className="mb-3">
                  <ArchivedRelations count={crossAll.archived.length} versions={crossAll.versions}>
                    <ul className="flex flex-col gap-1.5">
                      {crossAll.archived.map((c, i) => (
                        <li key={i} className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                          <StateChip id={c.local} size="sm" statusIcon showTitle={false} />
                          <span className="text-ink-3">{c.edge.from.split('#')[0] === c.local ? EDGE_LABEL[c.edge.kind]?.out : EDGE_LABEL[c.edge.kind]?.in}</span>
                          <StateChip id={c.other} size="sm" statusIcon showTitle={false} />
                        </li>
                      ))}
                    </ul>
                  </ArchivedRelations>
                </div>
              )}
              {cross.length > 0 && (
              <ul className="overflow-hidden rounded-xl border border-line bg-surface">
                {cross.map((c, i) => (
                  <li key={i} className="flex min-w-0 flex-col gap-1 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                      <StateChip id={c.local} size="sm" statusIcon showTitle={false} />
                      <span className="text-ink-3">{c.edge.from.split('#')[0] === c.local ? EDGE_LABEL[c.edge.kind]?.out : EDGE_LABEL[c.edge.kind]?.in}</span>
                      <StateChip id={c.other} size="sm" statusIcon showTitle={false} />
                      {atlas.get(c.other)?.project && <ProjectBadge project={atlas.get(c.other)!.project} size="sm" />}
                      {!c.edge.structured && <span className="text-[11px] text-ink-3">（文中提及）</span>}
                    </div>
                    {c.edge.label && (
                      <Clamp lines={2} contentClassName="text-[12px] text-ink-2">
                        <MarkdownView text={c.edge.label} inline linkRefs={false} />
                      </Clamp>
                    )}
                  </li>
                ))}
              </ul>
              )}
            </PageSection>
          )}
          {adrs.length > 0 && (
            <PageSection id="adrs" title="相关 ADR" count={adrs.length} description="里程碑的任务与记录引入或决定的 ADR，以及交付其任务判据的 ADR（新的在上）">
              <RelatedAdrList rows={adrs} relativeTo={m.id} empty="没有相关的 ADR。" />
            </PageSection>
          )}
          {ods.length > 0 && (
            <PageSection id="decisions" title="待负责人决定" count={ods.length} description="涉及这个里程碑的任务的待决事项，以及由它的记录或相关 ADR 决定的">
              <RelatedOdList rows={ods} relativeTo={m.id} empty="没有相关的待决事项。" />
            </PageSection>
          )}
          <PageSection id="records" title="记录" count={(m.records?.length ?? 0) + taskRecords.length} description="点名这个里程碑的记录，以及它的任务的开工、批次与关闭记录（新的在上）">
            <div className="flex flex-col gap-3">
              {m.records && m.records.length > 0 && <RecordRows ids={m.records} />}
              {taskRecords.length > 0 ? (
                <RecordRows ids={taskRecords} withTask limit={10} />
              ) : (
                !m.records?.length && <Muted>这个里程碑与它的任务都还没有历史记录。</Muted>
              )}
            </div>
          </PageSection>
          <PageSection
            id="history"
            title="变化"
            description="里程碑的状态变化与它的任务的状态变化，新的在上；每项可看当时的状态页"
          >
            <EntityTimeline id={m.id} limit={10} />
          </PageSection>
          <PageSection id="source" title="原文" description="阶段计划中的这一节">
            {m.src?.line ? (
              <SourceExcerpt docId={atlas.docFor(m.id)?.id ?? m.src.path} line={m.src.line} label="计划节" defaultMode="section" />
            ) : (
              <Muted>没有源位置。</Muted>
            )}
          </PageSection>
          <div id="mentions" className="scroll-mt-[calc(var(--nav-h)+4rem)] lg:scroll-mt-[calc(var(--nav-h)+1.25rem)]">
            <BacklinksSection id={m.id} />
          </div>
        </div>
        <aside className="max-lg:hidden" aria-label="本页导航">
          <div className="sticky top-[calc(var(--nav-h)+1.5rem)]">
            <SectionRail sections={sections} active={activeSection} onJump={jump} />
          </div>
        </aside>
      </div>
    </div>
  );
}

function RecordRows({ ids, withTask, limit }: { ids: string[]; withTask?: boolean; limit?: number }) {
  const atlas = useAtlasAt();
  const [all, setAll] = useState(false);
  const shown = limit && !all ? ids.slice(0, limit) : ids;
  return (
    <div className="flex flex-col gap-1.5">
      <ul className="overflow-hidden rounded-xl border border-line bg-surface">
        {shown.map(id => {
          const r = atlas.getAs(id, 'record');
          return (
            <li key={id} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4">
              {r && <Badge size="sm" variant="muted">{RECORD_KIND_LABEL[r.recordKind]}{r.batch !== undefined && r.recordKind === 'batch' ? ` ${r.batch}` : ''}</Badge>}
              {withTask && r?.task && <StateChip mono id={r.task} size="sm" statusIcon showTitle={false} label={shortWorkId(r.task, r.task.split('/').slice(0, 3).join('/'))} />}
              <EntityLink id={id} className="min-w-0 flex-1 text-[13px] [overflow-wrap:anywhere]">
                {r?.title ?? id}
              </EntityLink>
              {r?.day && <span className="tabular text-xs text-ink-3">{r.day}</span>}
            </li>
          );
        })}
      </ul>
      {limit && ids.length > limit && (
        <button type="button" onClick={() => setAll(v => !v)} className={cn(HIT, 'self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')}>
          {all ? '收起' : `显示全部 ${ids.length} 份`}
        </button>
      )}
    </div>
  );
}

function Figure({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex min-h-[4.25rem] min-w-0 flex-col gap-1.5 rounded-xl border border-line bg-surface px-3 py-2.5">
      <span className="text-[11px] text-ink-3">{label}</span>
      <span className="tabular text-lg font-semibold leading-none text-ink-1">{value}</span>
      {sub}
    </div>
  );
}

function LinkList({ title, links, relativeTo }: { title: string; links: MilestoneLink[]; relativeTo: string }) {
  const atlas = useAtlasAt();
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-3.5 py-2 text-xs">
        <span className="font-medium text-ink-1">{title}</span>
        <span className="tabular text-ink-3">{links.length}</span>
      </div>
      {links.length === 0 ? (
        <Muted className="px-3.5 py-3">无</Muted>
      ) : (
        <ul className="flex flex-col">
          {links.map(l => {
            const ms = atlas.get(l.milestone);
            const c = countsOf(ms);
            return (
              <li key={l.milestone} className="flex min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-2.5 last:border-b-0">
                <div className="flex min-w-0 items-center gap-2">
                  <StateChip mono id={l.milestone} size="sm" statusIcon showTitle={false} label={shortWorkId(l.milestone, relativeTo)} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2">{<RichTitle text={ms?.title ?? ''} />}</span>
                  {ms?.project && ms.project !== relativeTo.split('/')[0] && <ProjectBadge project={ms.project} size="sm" />}
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
                  <span className="tabular">
                    <span className="font-semibold text-ink-1">{l.edges}</span> 条验收依赖 · 本侧 {l.local.length} 个任务 · 对侧 {l.remote.length} 个
                  </span>
                  {c && <ProgressBar counts={c} size="sm" className="w-28" labelClassName="text-[11px]" />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
