// Version page: header (phase, theme, contents, tag, R stages, progress ring), figures; of an instantiated
// version first the tasks in progress, the milestones (filter by stream, kept in the URL) and the items
// of the stage gate; then the version table row and gate, the burn-up, checkpoints with progress, the
// graph, target-scope items and (krepi) codes, relations (sequence, pairing, prerequisites, locks and the
// aggregate cross-project edges), findings, recent changes and the source row. Links to the stage plan, the
// status page, the target scope, the graph and the timeline. What shows a task's state follows the
// ledger while the page is open, each part by itself (states.ts).

import { CalendarClock, ChevronRight, FileText, Flag, GitFork, Layers, Lightbulb, ListChecks, Milestone as MilestoneIcon, ScrollText, Target, Workflow } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { Checkpoint, EntityId, Finding, Timeline, Version } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { KindIcon } from '@/components/KindIcon';
import { KeyValue, type KeyValueItem } from '@/components/Layout';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { TaskLegend } from '@/components/TaskMark';
import { buttonVariants } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, useAtlas, useTimeline } from '@/data';
import { atOrBefore, useAsOf } from '@/data/asof';
import { mdToPlain } from '@/lib/format';
import { cellSrc } from '@/lib/ledger';
import { LaidAtlas, useAtlasAt } from '@/views/atlasAt';
import { relatedAdrs, versionOwnerDecisions } from '@/views/entity/related';
import { RelatedAdrList, RelatedOdList } from '@/views/task/RelatedSections';
import { cn } from '@/lib/cn';
import { graphHref } from '@/views/graph/scope';
import { SourceExcerpt } from '@/views/task/SourceExcerpt';
import { Clamp, FindingStateBadge, Muted, PageSection } from '@/views/task/ui';
import { useParamState } from '@/views/task/url-state';
import { AsOfNote, StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { instantiationAnchor, timelineHref } from '@/views/timeline/params';
import { NeighborhoodEmbed } from '@/views/graph/NeighborhoodEmbed';
import { BurnupSpark, BurnupTable } from './BurnupSpark';
import { ViewToggle, type ChartView } from './chart';
import { TimelineLink } from './events';
import { GateSection } from './GateSection';
import { KpiRow, type Kpi } from './Kpis';
import { GoingSection, LiveRing, versionNow } from './LiveSections';
import { MilestoneGrid, useMilestoneStates } from './MilestoneCard';
import { burnupNow, checkpointStates, feedOf, indexes, openFindings, referenceDay, today, versionState, versionTasks, type CheckpointState, type VersionState } from './model';
import { usePagePeriod } from './period';
import { PeriodEvents } from './PeriodEvents';
import { RailLayout } from './RailLayout';
import { RelationList, versionRelations } from './Relations';
import { ScopeItems } from './ScopeItems';
import { useStates, withCounts } from './states';

const actionBtn = cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:px-3');

const STREAM_LABEL: Record<string, string> = { F: 'F 功能', V: 'V 验证', P: 'P 平台', E: 'E 电气', M: 'M 结构', H: 'H HIL', X: 'X' };

export function VersionPage({ version: v }: { version: Version }) {
  const atlas = useAtlas();
  const tl = useTimeline();
  const { asOf } = useAsOf();
  const timeline = tl.value;
  const state = useMemo(() => versionState(v, asOf, timeline.burnup, atlas), [v, asOf, timeline.burnup, atlas]);
  const relations = useMemo(() => versionRelations(atlas.edgesFrom.get(v.id) ?? [], atlas.edgesTo.get(v.id) ?? []), [atlas, v.id]);
  // Findings registered by the point (the latest register when no as-of day is selected).
  const findings = useMemo(
    () => atlas.ofKind('finding').filter(f => f.version === v.id && (!asOf || (f.addedIn ? atOrBefore(f.addedIn.t, asOf) : !f.day || f.day <= asOf))),
    [atlas, v.id, asOf],
  );
  const open = useMemo(() => {
    const ids = new Set(openFindings(atlas, asOf).map(f => f.id));
    return findings.filter(f => ids.has(f.id)).sort((a, b) => (b.day ?? '').localeCompare(a.day ?? '') || b.number.localeCompare(a.number, 'en', { numeric: true }));
  }, [atlas, asOf, findings]);
  const burn = timeline.burnup[v.id];
  const series = useMemo(() => (burn && asOf ? burn.filter(p => p.day <= asOf) : burn), [burn, asOf]);

  const ref = referenceDay(timeline, asOf);
  const events = useMemo(() => {
    const prefix = `${v.project}/${v.version}/`;
    const cpSet = new Set(v.checkpoints);
    const feed = feedOf(timeline, atlas);
    const out = [];
    for (let i = feed.length - 1; i >= 0; i--) {
      const e = feed[i];
      if (e.day > ref) continue;
      const pr = e.kind === 'build-pr' && e.pr ? atlas.getAs(e.pr, 'pr') : undefined;
      if (e.entity === v.id || e.entity.startsWith(prefix) || cpSet.has(e.entity) || (v.tag && e.entity === v.tag) || pr?.tasks.some(t => t.startsWith(prefix))) out.push(e);
    }
    return out;
  }, [timeline, atlas, v, ref]);
  // The 变化 period (default 最近 7 天; the timeline's controls and URL parameters).
  const period = usePagePeriod(tl.status === 'ready' ? timeline : undefined);
  const inPeriodEvents = useMemo(() => events.filter(period.test), [events, period.test]);
  const week = inPeriodEvents.length;

  const plan = v.plan ? atlas.docs.get(v.plan) : undefined;
  const status = v.statusPage ? atlas.docs.get(v.statusPage) : undefined;
  // ADRs and owner decisions of the version's tasks, its plan and its status page (as-of states).
  const atlasNow = useAtlasAt();
  const taskIds = useMemo(() => (indexes(atlas).tasksByVersion.get(v.id) ?? []).map(t => t.id), [atlas, v.id]);
  const adrRows = useMemo(
    () => relatedAdrs(atlasNow, taskIds, { docPaths: [plan?.path, status?.path].filter((x): x is string => !!x), asOf }),
    [atlasNow, taskIds, plan?.path, status?.path, asOf],
  );
  const odRows = useMemo(
    () => versionOwnerDecisions(atlasNow, v, taskIds, adrRows.map(a => a.adr.id)),
    [atlasNow, v, taskIds, adrRows],
  );
  const openOds = odRows.filter(o => o.od.state === 'open').length;
  // krepi has one target-scope page per version since ADR-0052; the others one page per project.
  const scopeDoc = atlas.docs.get(`plans/${v.project}-target-v${v.version}.md`) ?? atlas.docs.get(`plans/${v.project}-target-scope.md`);
  const codesDoc = atlas.docs.get(`plans/${v.project}-target-codes.md`);
  const scopeCodes = v.scopeCodes ?? [];
  const versionDoc = atlas.docFor(v.id);
  const gateAnchor = plan?.headings.find(h => h.text === '阶段门')?.anchor;
  const project = atlas.getAs(v.project, 'project');
  const isCurrent = project?.currentVersion === v.id;

  const summary: KeyValueItem[] = [
    ...(v.theme ? [{ key: 'theme', label: '主题', value: <MarkdownView text={v.theme} inline docPath={v.src?.path} /> }] : []),
    ...(v.contents ? [{ key: 'contents', label: '内容', value: <MarkdownView text={v.contents} inline docPath={v.src?.path} /> }] : []),
    ...(v.gate ? [{ key: 'gate', label: '阶段门', value: <MarkdownView text={v.gate} inline docPath={v.src?.path} /> }] : []),
    ...(v.relationsCell ? [{ key: 'rel', label: '配对与外部前提', value: <MarkdownView text={v.relationsCell} inline docPath={v.src?.path} /> }] : []),
    ...(v.stages.length ? [{
      key: 'stages', label: '承载的阶段',
      value: <span className="flex flex-wrap gap-1">{v.stages.map(s => <StateChip key={s} id={s} size="sm" statusIcon />)}</span>,
    }] : []),
    ...(v.planCell ? [{ key: 'plan', label: '计划与状态', value: <MarkdownView text={v.planCell} inline docPath={v.src?.path} /> }] : []),
  ];

  const prevEdge = (atlas.edgesTo.get(v.id) ?? []).find(e => e.kind === 'sequence');
  const prev = prevEdge ? atlas.getAs(prevEdge.from, 'version') : undefined;
  const relCount = relations.reduce((n, g) => n + g.rows.length, 0);
  const kpis: Kpi[] = v.instantiated
    ? [
      v.scopeItems.length
        ? { key: 'scope', label: '目标全集条目', icon: Target, value: v.scopeItems.length, note: '分到本版的' }
        : { key: 'week', label: `${period.short}变化`, icon: CalendarClock, value: week, to: period.href({ projects: [v.project] }), note: `共 ${events.length} 项` },
      { key: 'findings', label: '未处置的发现', icon: Lightbulb, value: open.length, to: `/findings?p=${v.project}&s=open,awaiting-owner`, note: `本版登记 ${findings.length}` },
    ]
    : [
      {
        key: 'scope', label: '目标全集条目', icon: Target, value: v.scopeItems.length, to: scopeDoc ? entityHref(scopeDoc.id) : undefined,
        note: scopeCodes.length ? `分到本版的，另有 ${scopeCodes.length} 个代码` : '分到本版的，尚未实例化',
      },
      { key: 'stages', label: '承载的阶段', icon: Layers, value: v.stages.length, note: v.stages.join('、') || '不承载 R 阶段' },
      { key: 'relations', label: '版本关系', icon: GitFork, value: relCount, note: '前后、配对、前提与汇总' },
      {
        key: 'prev', label: prev ? `前序 ${prev.title}` : '前序版本', icon: ListChecks,
        value: prev?.counts ? prev.counts.complete : prev?.scopeItems.length ?? 0,
        suffix: prev?.counts ? `/${prev.counts.total}` : prev ? ' 条' : undefined, to: prev ? entityHref(prev.id) : undefined,
        figure: prev?.counts ? <ProgressBar counts={prev.counts} size="sm" showLabel={false} className="mt-1" /> : undefined,
        note: prev ? (prev.counts ? '前序版本已完成的任务' : '前序版本也未实例化（目标全集条目）') : '没有前序版本',
      },
    ];

  const sections = [
    ...(v.instantiated ? [{ id: 'slots', label: '进行中' }] : []),
    ...(v.milestones.length ? [{ id: 'milestones', label: '里程碑', count: v.milestones.length }] : []),
    ...(v.instantiated && plan ? [{ id: 'gate', label: '阶段门' }] : []),
    { id: 'summary', label: '概要' },
    ...(series?.length ? [{ id: 'burnup', label: '燃起' }] : []),
    ...(v.checkpoints.length ? [{ id: 'checkpoints', label: '检查点', count: v.checkpoints.length }] : []),
    ...(v.instantiated && v.milestones.length ? [{ id: 'graph', label: '依赖图' }] : []),
    ...(v.scopeItems.length ? [{ id: 'scope', label: '目标全集', count: v.scopeItems.length }] : []),
    ...(scopeCodes.length ? [{ id: 'codes', label: '代码', count: scopeCodes.length }] : []),
    { id: 'relations', label: '关系', count: relations.reduce((n, g) => n + g.rows.length, 0) },
    ...(adrRows.length ? [{ id: 'adrs', label: 'ADR', count: adrRows.length }] : []),
    ...(odRows.length ? [{ id: 'decisions', label: '待决', count: openOds }] : []),
    ...(findings.length ? [{ id: 'findings', label: '发现', count: open.length }] : []),
    { id: 'events', label: '变化', count: week },
    ...(v.src?.line ? [{ id: 'source', label: '原文' }] : []),
  ];

  const header = (
    <header className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1">
          <KindIcon kind="version" className="size-3.5" />
          版本
        </span>
        <ProjectBadge project={v.project} size="sm" />
        <ChevronRight className="size-3" aria-hidden />
        <EntityLink id={v.project} className="text-ink-2">{project?.displayName ?? v.project}</EntityLink>
      </div>
      <div className="flex min-w-0 items-start gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 [overflow-wrap:anywhere] md:text-2xl">{v.title}</h1>
          {v.theme && <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-2" data-testid="version-theme">{mdToPlain(v.theme)}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <PhaseBadge phase={state.phase} />
            {isCurrent && <span className="inline-flex h-6 items-center rounded-md border border-ink-1/40 px-2 text-xs font-medium text-ink-1">当前版本</span>}
            {v.floating && <span className="inline-flex h-6 items-center rounded-md border border-dashed border-line-strong px-2 text-xs text-ink-2">次序浮动</span>}
            {!v.instantiated && <span className="inline-flex h-6 items-center rounded-md border border-dashed border-line-strong px-2 text-xs text-ink-2">未实例化</span>}
            {v.tag && atlas.get(v.tag) && <EntityChip id={v.tag} />}
            {v.stages.map(s => <StateChip key={s} id={s} statusIcon />)}
          </div>
        </div>
        <LiveRing state={state} cancelled={cancelledIn(state)} />
      </div>
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center">
        {plan && (
          <Link to={entityHref(plan.id)} className={actionBtn}>
            <FileText />
            阶段计划
          </Link>
        )}
        {status && (
          <Link to={entityHref(status.id)} className={actionBtn}>
            <ScrollText />
            阶段状态
          </Link>
        )}
        {!v.instantiated && scopeDoc && (
          <Link to={entityHref(scopeDoc.id)} className={actionBtn}>
            <Target />
            目标全集
          </Link>
        )}
        {v.instantiated && (
          <Link to={graphHref({ versions: [v.id] })} className={actionBtn}>
            <GitFork />
            依赖图
          </Link>
        )}
        <Link to={timelineHref({ since: v.instantiated ? instantiationAnchor(v.id) : undefined, preset: 'all', projects: [v.project], tab: v.instantiated ? 'burnup' : undefined })} className={actionBtn}>
          <CalendarClock />
          时间线
        </Link>
        {v.src && versionDoc && (
          <Link to={entityHref(versionDoc.id, v.src.line ? { lines: { start: v.src.line, end: v.src.endLine } } : undefined)} className={cn(actionBtn, v.src.line && 'max-md:hidden')}>
            <FileText />
            版本表
          </Link>
        )}
        <SourceLink src={v.src} variant="button" label="GitHub" className={cn('max-md:h-11 max-md:px-3', v.src?.line && 'max-md:hidden')} />
      </div>
      {v.instantiated ? <LiveKpis state={state} more={kpis} /> : <KpiRow items={kpis} className="sm:grid-cols-2 xl:grid-cols-4" />}
      <AsOfNote>进度、里程碑、检查点与发现按当日；活动位改为当日进行中的任务；版本结构与关系取最新数据。</AsOfNote>
    </header>
  );

  return (
    <RailLayout sections={sections} header={header} mentionsOf={v.id}>
      {v.instantiated && <GoingSection version={v} />}
      {v.milestones.length > 0 && <Milestones version={v} />}
      {v.instantiated && plan && <GateSection version={v} plan={plan} />}

      <PageSection id="summary" title="概要" description={v.src ? `项目计划版本表中的 ${v.version} 行` : undefined}>
        {summary.length ? (
          <div className="rounded-xl border border-line bg-surface px-4 py-1 md:px-5">
            <KeyValue items={summary} className="[&>div:last-child>*]:border-b-0" />
            {gateAnchor && (
              <div className="border-t border-line py-2 text-xs">
                <Link to={entityHref(plan!.id, { anchor: gateAnchor })} className="text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
                  阶段计划中的阶段门全文
                </Link>
              </div>
            )}
          </div>
        ) : (
          <Muted>版本表中没有更多内容。</Muted>
        )}
      </PageSection>

      {series?.length ? <Burnup version={v} points={series} /> : tl.status === 'loading' && v.instantiated ? <Skeleton className="h-48 rounded-xl" /> : null}

      {v.checkpoints.length > 0 && <Checkpoints version={v} />}

      {v.instantiated && v.milestones.length > 0 && (
        <PageSection
          id="graph"
          title="依赖图"
          description={`里程碑之间由任务验收依赖汇总的依赖，粗细表示条数；${asOf ? `节点状态截至 ${asOf}；` : ''}单击节点打开里程碑`}
          actions={<TimelineLink to={graphHref({ versions: [v.id] })}>完整依赖图</TimelineLink>}
        >
          <LiveGraph id={v.id} />
        </PageSection>
      )}

      {v.scopeItems.length > 0 && (
        <PageSection
          id="scope"
          title="目标全集条目"
          count={v.scopeItems.length}
          description={v.instantiated ? '目标全集中分到这个版本的条目（实例化后由里程碑与任务承接）' : '这个版本还没有阶段计划；目标全集中分到它的条目如下'}
          actions={scopeDoc ? <TimelineLink to={entityHref(scopeDoc.id)}>目标全集原文</TimelineLink> : undefined}
        >
          <ScopeItems ids={v.scopeItems} version={v.id} />
        </PageSection>
      )}

      {scopeCodes.length > 0 && (
        <PageSection
          id="codes"
          title="目标全集代码"
          count={scopeCodes.length}
          description="条目下的代码中落在这个版本的（分几部分交付的代码，各部分的落点见代码的页面），按域分组"
          actions={codesDoc ? <TimelineLink to={entityHref(codesDoc.id)}>代码目录原文</TimelineLink> : undefined}
        >
          <ScopeItems ids={scopeCodes} version={v.id} param="c" noun="代码" />
        </PageSection>
      )}

      <PageSection id="relations" title="关系" description="前后版本、配对、版本前提、锁定，以及与其他项目之间任务与判据级关系的汇总">
        <RelationList self={v.id} groups={relations} />
      </PageSection>

      {adrRows.length > 0 && (
        <PageSection id="adrs" title="相关 ADR" count={adrRows.length} description="本版任务的记录引入或决定的、交付本版判据的，以及写明以本版计划或状态页为准的 ADR（新的在上）" actions={<TimelineLink to="/adrs">全部 ADR</TimelineLink>}>
          <RelatedAdrList rows={adrRows} relativeTo={`${v.project}/${v.version}/`} empty="没有相关的 ADR。" />
        </PageSection>
      )}

      {odRows.length > 0 && (
        <PageSection
          id="decisions"
          title="待负责人决定"
          count={openOds}
          description={`本版状态页登记的、涉及本版任务的，以及由本版记录或相关 ADR 决定的；待决定 ${openOds} 项，已决定 ${odRows.length - openOds} 项`}
          actions={<TimelineLink to="/decisions">全部事项</TimelineLink>}
        >
          <RelatedOdList rows={odRows} relativeTo={`${v.project}/${v.version}/`} empty="没有相关的待决事项。" showVia={false} />
        </PageSection>
      )}

      {findings.length > 0 && (
        <PageSection
          id="findings"
          title="未处置的发现"
          count={open.length}
          description={`本版共登记 ${findings.length} 项，新的在上`}
          actions={<TimelineLink to={`/findings?p=${v.project}&s=open,awaiting-owner`}>发现登记</TimelineLink>}
        >
          <FindingRows items={open.slice(0, 8)} more={open.length - 8} project={v.project} />
        </PageSection>
      )}

      <PageSection
        id="events"
        title="变化"
        count={week}
        description={`版本、它的里程碑、任务与检查点的变化，以及关联的 casxi-build PR；${period.label} ${week} 项，共 ${events.length} 项`}
        actions={<TimelineLink to={period.href({ projects: [v.project] })}>在时间线中查看</TimelineLink>}
      >
        <PeriodEvents period={period} events={inPeriodEvents} loading={tl.status === 'loading'} empty={events.length === 0 ? '没有记录到这个版本的变化。' : `${period.label}没有这个版本的变化。`} more={period.href({ projects: [v.project] })} />
      </PageSection>

      {v.src?.line && (
        <PageSection id="source" title="原文" description="项目计划中的版本表">
          <SourceExcerpt docId={versionDoc?.id ?? v.src.path} line={v.src.line} endLine={v.src.endLine} label="版本行" defaultMode="row" />
        </PageSection>
      )}
    </RailLayout>
  );
}

/** A frozen version's cancelled rows are part of its outcome (cas 0.5: 81 complete, 60 cancelled of 141); a live version's left its scope and are only noted. */
const cancelledIn = (s: VersionState): number => (s.phase === 'frozen' ? s.cancelled : 0);

/** The figures of an instantiated version: what is done of it, then `more`. */
function LiveKpis({ state, more }: { state: VersionState; more: Kpi[] }) {
  const v = state.version;
  const states = useStates();
  const { at, asOf } = states;
  const { counts, cancelled } = withCounts(state, at);
  const milestones = useMilestoneStates(v.milestones);
  const cps = checkpointStates(at, v, asOf);
  const tasks = versionTasks(at, v, asOf);
  const now = versionNow(states, v);
  const rows = typeof now === 'object' ? now.rows : null;
  const blocked = rows ? tasks.blocked.filter(b => !rows.some(r => r.task === b.task.id)) : tasks.blocked;
  const msCancelled = milestones.filter(m => m.work === 'CANCELLED').length;
  const all = cancelledIn(state);
  const items: Kpi[] = [
    {
      key: 'tasks', label: '任务已完成', icon: ListChecks, value: counts?.complete ?? 0, suffix: `/${(counts?.total ?? 0) + all}`,
      // The list shows exactly the counted rows: cancelled ones only where they count (frozen).
      to: `/tasks?v=${encodeURIComponent(v.id)}${all || !cancelled ? '' : `&w=${['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE'].map(encodeURIComponent).join(',')}`}`,
      figure: counts ? <ProgressBar counts={counts} cancelled={all} size="sm" showLabel={false} className="mt-1" /> : undefined,
      note: cancelled > 0 ? (all ? `其中 ${cancelled} 项已取消` : `另有 ${cancelled} 项已取消，不计入`) : undefined,
    },
    {
      key: 'ms', label: '里程碑已完成', icon: Flag, value: milestones.filter(m => m.work === 'COMPLETE').length, suffix: `/${milestones.length}`,
      note: msCancelled ? `其中 ${msCancelled} 个已取消` : milestones.length ? `${new Set(milestones.map(m => m.milestone.stream)).size} 条主线` : '尚无里程碑',
    },
    { key: 'cp', label: '检查点已打标签', icon: MilestoneIcon, value: cps.filter(c => c.tagged).length, suffix: `/${cps.length}`, note: cps.length ? (cps.find(c => !c.tagged)?.checkpoint.tag ?? '全部已打') : '不设版本检查点' },
    {
      key: 'slots', icon: Workflow, note: blocked.length ? `另有阻塞 ${blocked.length}` : '没有阻塞',
      ...(rows ? { label: '进行中', value: rows.length } : { label: asOf ? '当日进行中' : '活动位', value: tasks.slots.length, to: `/tasks?v=${encodeURIComponent(v.id)}&active=1` }),
    },
    ...more,
  ];
  return <KpiRow items={items} />;
}

function Milestones({ version: v }: { version: Version }) {
  const milestones = useMilestoneStates(v.milestones);
  const streams = [...new Set(milestones.map(m => m.milestone.stream))];
  const [stream, setStream] = useParamState<string>('stream', 'all');
  return (
    <PageSection
      id="milestones"
      title="里程碑"
      count={milestones.length}
      description={<TaskLegend />}
      actions={
        streams.length > 1 ? (
          <SegmentedControl
            size="sm"
            aria-label="主线"
            value={stream}
            onChange={setStream}
            className="max-w-full overflow-x-auto"
            options={[{ value: 'all', label: '全部' }, ...streams.map(s => ({ value: s, label: s, title: STREAM_LABEL[s] ?? s }))]}
          />
        ) : undefined
      }
    >
      <MilestoneGrid states={stream === 'all' ? milestones : milestones.filter(m => m.milestone.stream === stream)} />
    </PageSection>
  );
}

function Burnup({ version: v, points }: { version: Version; points: Timeline['burnup'][string] }) {
  const { at, asOf } = useStates();
  const [view, setView] = useParamState<ChartView>('bv', 'chart', ['chart', 'table']);
  const now = asOf ? undefined : at.getAs(v.id, 'version')?.counts;
  const shown = useMemo(() => burnupNow(points, v.counts, now, today()), [points, v.counts, now]);
  return (
    <PageSection
      id="burnup"
      title="燃起"
      description="每天结束时的任务数（来自阶段状态页的历史）"
      actions={<ViewToggle value={view} onChange={setView} />}
    >
      <div className="rounded-xl border border-line bg-surface p-3.5 md:p-4">
        {view === 'chart' ? <BurnupSpark points={shown} /> : <BurnupTable points={shown} />}
      </div>
    </PageSection>
  );
}

function Checkpoints({ version: v }: { version: Version }) {
  const { at, asOf } = useStates();
  const states = checkpointStates(at, v, asOf);
  return (
    <PageSection id="checkpoints" title="检查点" count={states.length} description="按队列范围划分的版本检查点；打标签后记收据" actions={<ProgressLegend className="max-md:hidden" />}>
      <CheckpointList states={states} />
    </PageSection>
  );
}

function LiveGraph({ id }: { id: EntityId }) {
  return <LaidAtlas atlas={useStates().at}><NeighborhoodEmbed id={id} height={420} label="显示里程碑依赖图" /></LaidAtlas>;
}

function CheckpointList({ states }: { states: CheckpointState[] }) {
  const firstOpen = states.find(c => !c.tagged)?.checkpoint.id;
  return (
    <ol className="flex min-w-0 flex-col gap-2" data-testid="checkpoints">
      {states.map(s => (
        <CheckpointRow key={s.checkpoint.id} state={s} next={s.checkpoint.id === firstOpen} />
      ))}
    </ol>
  );
}

function CheckpointRow({ state: s, next }: { state: CheckpointState; next: boolean }) {
  const c: Checkpoint = s.checkpoint;
  return (
    <li
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-xl border bg-surface px-3.5 py-3 md:px-4',
        s.tagged ? 'border-good/40' : next ? 'border-ink-1/30' : 'border-line',
      )}
      data-checkpoint={c.id}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <EntityChip mono id={c.id} label={c.tag} showTitle={false} />
        {s.tagged ? (
          <span className="inline-flex h-5 items-center gap-1 rounded-md border border-good/40 px-1.5 text-[11px] font-medium text-ink-1">
            已打标签{c.tagged?.day && <span className="tabular font-normal text-ink-3">{c.tagged.day}</span>}
          </span>
        ) : next ? (
          <span className="inline-flex h-5 items-center rounded-md border border-ink-1/30 px-1.5 text-[11px] font-medium text-ink-1">下一个</span>
        ) : null}
        {c.tagged?.entity && <EntityChip id={c.tagged.entity} size="sm" showTitle={false} />}
        {c.queueRange && <span className="tabular text-[11px] text-ink-3">队列 {c.queueRange}</span>}
        {s.counts && s.counts.total > 0 && (
          <span className="ml-auto w-full max-w-[14rem] max-md:max-w-none">
            <ProgressBar counts={s.counts} size="sm" labelClassName="text-[11px]" />
          </span>
        )}
      </div>
      <EntityLink id={c.id} className="text-[13px] leading-snug no-underline hover:underline"><RichTitle text={c.title} /></EntityLink>
      {c.content && (
        <div className="text-[12px] leading-relaxed text-ink-3">
          门：<MarkdownView text={c.content} inline docPath={c.src?.path} />
        </div>
      )}
      {(c.receiptRecords?.length || c.retracted?.length) ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1 text-[11px] text-ink-3">
          {c.receiptRecords?.length ? <span>收据</span> : null}
          {c.receiptRecords?.map(r => <EntityChip key={r} id={r} size="sm" />)}
          {c.retracted?.map((r, i) => (
            <span key={i} className="rounded border border-dashed border-line-strong px-1">撤回 {r.sha ?? ''}</span>
          ))}
        </div>
      ) : null}
    </li>
  );
}

function FindingRows({ items, more, project }: { items: Finding[]; more: number; project: string }) {
  if (items.length === 0) return <Muted>本版没有未处置的发现。</Muted>;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <ul className="overflow-hidden rounded-xl border border-line bg-surface">
        {items.map(f => (
          <li key={f.id} className="flex min-w-0 flex-col gap-1 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <EntityChip id={f.id} size="sm" showTitle={false} />
              <FindingStateBadge finding={f} />
              {f.sourceTask && <StateChip id={f.sourceTask} size="sm" statusIcon showTitle={false} />}
              {f.day && <span className="tabular ml-auto text-[11px] text-ink-3">{f.day}</span>}
            </div>
            <Clamp lines={2} contentClassName="text-[12.5px] leading-relaxed text-ink-2">
              <MarkdownView text={f.text} inline docPath={cellSrc(f)?.path} />
            </Clamp>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <Link to={`/findings?p=${project}&s=open,awaiting-owner`} className="self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
          另有 {more} 项
        </Link>
      )}
    </div>
  );
}
