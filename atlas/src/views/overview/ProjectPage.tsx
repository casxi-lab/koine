// Project page: header (role, state, repository, freeze point, predecessor / successor, summary),
// figures, the version track (horizontal on wide screens, vertical on phones), the current
// version's milestones with progress and its active and blocked tasks, recent changes, ADRs that
// concern the project, findings and owner decisions, merged PRs, and the source row. Frozen,
// archived and repository-only projects show what they have (freeze point, successor, ADRs, PRs).

import {
  Archive, ArrowRight, CalendarClock, ChevronRight, ExternalLink, FileText, Flag, GitFork, Lightbulb, ListChecks,
  Map as MapIcon, MessageCircleQuestionMark, Scale, Target,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { PROJECT } from '@shared/config';
import type { Adr, Diagnostic, FindingState, OwnerDecision, Project } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { KindIcon } from '@/components/KindIcon';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectBadge, ProjectStripe } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { entityHref, useAtlas, useTimeline } from '@/data';
import { stateAt, useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { ADR_STATUS_LABEL, FINDING_STATE_LABEL } from '@/lib/labels';
import { mdToPlain } from '@/lib/format';
import { PhaseBadge } from '@/components/PhaseBadge';
import { AlertTriangle } from 'lucide-react';
import { graphHref } from '@/views/graph/scope';
import { SourceExcerpt } from '@/views/task/SourceExcerpt';
import { Muted, PageSection } from '@/views/task/ui';
import { useParamState } from '@/views/task/url-state';
import { RichTitle } from '@/components/RichTitle';
import { timelineHref } from '@/views/timeline/params';
import { AsOfNote } from '@/views/asof-ui';
import { TimelineLink } from './events';
import { usePagePeriod } from './period';
import { PeriodEvents } from './PeriodEvents';
import { KpiRow, type Kpi } from './Kpis';
import { MilestoneGrid, useMilestoneStates } from './MilestoneCard';
import {
  feedOf, mergedPrs, predecessorAt, predecessorsOf, projectOrder, referenceDay, versionState, versionTasks,
} from './model';
import { FrozenAt, PROJECT_STATE_LABEL, ProjectStateBadge } from './Predecessors';
import { RailLayout } from './RailLayout';
import { PrPanel } from './Registers';
import { SlotList } from './SlotList';
import { trackNodes, VersionTrack } from './VersionTrack';

const actionBtn = cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:px-3');

const FINDING_ORDER: FindingState[] = ['open', 'awaiting-owner', 'deferred', 'transferred', 'absorbed', 'resolved', 'unknown'];

export function ProjectPage({ project: p }: { project: Project }) {
  const atlas = useAtlas();
  const tl = useTimeline();
  const { asOf } = useAsOf();
  const timeline = tl.value;
  const style = PROJECT[p.id];

  const versions = useMemo(
    () => p.versions.map(id => atlas.getAs(id, 'version')).filter(v => !!v).map(v => versionState(v!, asOf, timeline.burnup, atlas)),
    [atlas, p.versions, asOf, timeline.burnup],
  );
  const predecessors = useMemo(() => predecessorsOf(atlas, p.project), [atlas, p.id]);
  const nodes = useMemo(
    () => trackNodes(predecessors, versions, p.currentVersion, id => atlas.edgesTo.get(id) ?? []),
    [predecessors, versions, p.currentVersion, atlas],
  );
  const current = versions.find(v => v.version.id === p.currentVersion);
  const cv = current?.version;
  const tasks = useMemo(() => versionTasks(atlas, cv, asOf), [atlas, cv, asOf]);
  const milestones = useMilestoneStates(cv?.milestones ?? NO_IDS, asOf);
  const [msFilter, setMsFilter] = useParamState<'open' | 'all'>('ms', 'open', ['open', 'all']);
  const shownMs = msFilter === 'all' ? milestones : milestones.filter(m => m.work !== 'COMPLETE' && m.work !== 'CANCELLED');

  const successor = p.successor ? atlas.getAs(p.successor, 'project') : undefined;
  const adrs = useMemo(
    () => (atlas.ofKind('adr') as Adr[]).filter(a => a.projects?.includes(p.project) && (!asOf || !a.day || a.day <= asOf)).sort((a, b) => b.number - a.number),
    [atlas, p.id, asOf],
  );
  const findings = useMemo(() => atlas.ofKind('finding').filter(f => f.project === p.id), [atlas, p.id]);
  const findingCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of findings) {
      const st = asOf ? stateAt(f, asOf) : f.present ? f.state : undefined;
      if (st) m.set(st, (m.get(st) ?? 0) + 1);
    }
    return m;
  }, [findings, asOf]);
  const openFindings = (findingCounts.get('open') ?? 0) + (findingCounts.get('awaiting-owner') ?? 0);
  const ods = useMemo(() => atlas.ofKind('owner-decision').filter(o => o.project === p.id), [atlas, p.id]);
  const odState = (o: OwnerDecision) => (asOf ? stateAt(o, asOf) : o.present || o.state === 'decided' ? o.state : undefined);
  const openOds = ods.filter(o => odState(o) === 'open');
  const decidedOds = ods.filter(o => odState(o) === 'decided');
  const prs = useMemo(() => mergedPrs(atlas, asOf, 10, p.project), [atlas, asOf, p.id]);

  const ref = referenceDay(timeline, asOf);
  const events = useMemo(() => {
    const feed = feedOf(timeline, atlas);
    const out = [];
    for (let i = feed.length - 1; i >= 0; i--) {
      const e = feed[i];
      if (e.day > ref) continue;
      if (e.project === p.id) out.push(e);
    }
    return out;
  }, [timeline, atlas, p.id, ref]);
  // The 变化 period (default 最近 7 天; the timeline's controls and URL parameters).
  const period = usePagePeriod(tl.status === 'ready' ? timeline : undefined);
  const inPeriodEvents = useMemo(() => events.filter(period.test), [events, period.test]);
  const week = inPeriodEvents.length;

  const planDoc = atlas.docs.get(`plans/${p.id}.md`);
  const scopeDoc = atlas.docs.get(`plans/${p.id}-target-scope.md`);
  const srcDoc = p.src?.path ? atlas.docByPath.get(p.src.path) : undefined;
  const repoUrl = p.repo ? `https://github.com/${p.repo.owner}/${p.repo.name}` : undefined;
  const instantiated = versions.filter(v => v.version.instantiated).length;
  const done = versions.filter(v => v.phase === 'done').length;

  // State badge. Live projects show their current version's phase, as the overview card does;
  // progress/README.md's state is noted when it disagrees with the status page (readme-state-stale).
  // A frozen or archived project shows its phase then on days before its freeze.
  const live = (p.state === 'active' || p.state === 'planned') && current;
  const readmeSays: 'active' | 'planned' | undefined = live ? (p.state as 'active' | 'planned') : undefined;
  const started = current && (current.phase === 'active' || current.phase === 'done');
  // The join derives Project.state from the status pages and keeps the README's own word in
  // Project.readmeState; the readme-state-stale error (the stage checks' checkOverview) gives the README line to link to.
  const readmeDiag = useMemo(() => readmeDrift(atlas.core.diagnostics, p.id), [atlas, p.id]);
  const readmeStale = !asOf && (!!p.readmeState || !!readmeDiag || (!!readmeSays && (readmeSays === 'planned') === !!started));
  const readmeLabel = p.readmeState ? (PROJECT_STATE_LABEL[p.readmeState as keyof typeof PROJECT_STATE_LABEL] ?? p.readmeState)
    : readmeDiag ? readmeDiag.label : readmeSays ? PROJECT_STATE_LABEL[readmeSays] : undefined;
  const readmeDoc = readmeDiag?.src ? atlas.docByPath.get(readmeDiag.src.path) : undefined;
  const before = useMemo(() => predecessorAt(atlas, p, asOf, timeline.burnup), [atlas, p, asOf, timeline.burnup]);

  const kpis: Kpi[] = [
    ...(current ? [{
      key: 'current', label: `当前版本 ${current.version.version}`, icon: ListChecks, value: current.counts?.complete ?? 0,
      suffix: `/${current.counts?.total ?? 0}`, to: entityHref(current.version.id),
      figure: current.counts ? <ProgressBar counts={current.counts} size="sm" showLabel={false} className="mt-1" /> : undefined,
    }] : []),
    ...(versions.length ? [{
      key: 'versions', label: '版本', icon: Flag, value: versions.length, note: `${done} 个已完成 · ${instantiated} 个已实例化`,
    }] : []),
    { key: 'adrs', label: '相关 ADR', icon: Scale, value: adrs.length, to: '/adrs', note: adrs[0] ? `最新 ${adrs[0].id}` : '没有' },
    { key: 'findings', label: '未处置的发现', icon: Lightbulb, value: openFindings, to: `/findings?p=${p.id}&s=open,awaiting-owner`, note: `共登记 ${findings.length}` },
    { key: 'ods', label: '待负责人决定', icon: MessageCircleQuestionMark, value: openOds.length, to: '/decisions', note: `已决定 ${decidedOds.length}` },
    { key: 'week', label: `${period.short}变化`, icon: CalendarClock, value: week, to: period.href({ projects: [p.id] }), note: events[0] ? `最近 ${events[0].day}` : '没有记录' },
  ];

  const sections = [
    ...(nodes.length ? [{ id: 'versions', label: '版本', count: versions.length }] : []),
    ...(cv ? [{ id: 'current', label: '当前版本', count: milestones.length }] : []),
    ...(cv?.instantiated ? [{ id: 'slots', label: '活动位', count: tasks.slots.length + tasks.blocked.length }] : []),
    { id: 'events', label: '变化', count: week },
    { id: 'adrs', label: 'ADR', count: adrs.length },
    ...(findings.length || ods.length ? [{ id: 'registers', label: '发现与待决', count: openFindings + openOds.length }] : []),
    { id: 'prs', label: 'PR', count: prs.length },
    ...(p.src?.line ? [{ id: 'source', label: '原文' }] : []),
  ];

  const header = (
    <header className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1">
          <KindIcon kind="project" className="size-3.5" />
          项目
        </span>
        <ChevronRight className="size-3" aria-hidden />
        <Link to="/" className="text-ink-2 underline decoration-line-strong underline-offset-2">总览</Link>
      </div>
      <div className="relative flex min-w-0 items-start gap-4 pl-4">
        <ProjectStripe project={p.id} className="absolute inset-y-1 left-0 w-1" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 [overflow-wrap:anywhere] md:text-2xl">
            {p.displayName}
          </h1>
          <p className="mt-1 text-[14px] text-ink-2">{p.role}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {live ? (
              <PhaseBadge phase={current.phase} />
            ) : !before.frozen ? (
              before.exists && before.phase ? <PhaseBadge phase={before.phase} /> : (
                <span className="inline-flex h-6 items-center rounded-md border border-dashed border-line-strong px-2 text-xs text-ink-2">{before.exists ? '当日尚未冻结' : '当日尚未立项'}</span>
              )
            ) : (
              <ProjectStateBadge state={p.state} size="md" />
            )}
            {style && <ProjectBadge project={p.id} />}
            {p.repo && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-6 items-center gap-1 rounded-md border border-line bg-surface px-2 font-mono text-xs text-ink-1 no-underline hover:border-line-strong"
              >
                {p.repo.owner}/{p.repo.name}
                <ExternalLink className="size-3 text-ink-3" aria-hidden />
              </a>
            )}
            {p.repo?.visibility && <Badge size="md" variant="muted">{p.repo.visibility === 'public' ? '公开' : '私有'}</Badge>}
            {p.repo?.archived && (
              <Badge size="md" variant="dashed">
                <Archive />
                已归档
              </Badge>
            )}
          </div>
        </div>
        {current?.counts && current.counts.total > 0 && <ProgressRing counts={current.counts} size={72} stroke={6} className="shrink-0" />}
      </div>
      {readmeStale && readmeLabel && (
        <p className="flex min-w-0 max-w-3xl flex-wrap items-center gap-x-1.5 gap-y-1 text-[12.5px] text-ink-2" data-testid="readme-state-stale">
          <AlertTriangle className="size-3.5 shrink-0" style={{ color: 'var(--st-warning)' }} aria-hidden />
          <span>
            进度入口（progress/README.md）记为「{readmeLabel}」，与阶段状态页不一致；这里按 {current?.version.title ?? '当前版本'} 的状态显示
          </span>
          {readmeDoc && readmeDiag?.src?.line ? (
            <Link to={entityHref(readmeDoc.id, { lines: { start: readmeDiag.src.line } })} className="text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
              登记原文
            </Link>
          ) : srcDoc && p.src?.line ? (
            <Link to={entityHref(srcDoc.id, { lines: { start: p.src.line, end: p.src.endLine } })} className="text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
              登记原文
            </Link>
          ) : null}
          <Link to="/quality" className="text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">数据质量</Link>
        </p>
      )}
      {p.summary && (
        <div className="max-w-3xl text-[13.5px] leading-relaxed text-ink-2">
          <MarkdownView text={p.summary} inline docPath={p.src?.path} />
        </div>
      )}
      {(p.frozenAt || successor || predecessors.length > 0) && (
        <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] md:flex-row md:flex-wrap md:items-center md:gap-x-6">
          {p.frozenAt && (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="text-ink-3">{before.frozen ? (p.state === 'archived' ? '归档于' : '冻结于') : `当日尚未${p.state === 'archived' ? '归档' : '冻结'}，后于`}</span>
              <FrozenAt project={p} />
            </div>
          )}
          {successor && (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="text-ink-3">由</span>
              <ArrowRight className="size-3.5 text-ink-3" aria-hidden />
              <EntityLink id={successor.id} className="no-underline"><ProjectBadge project={successor.id} /></EntityLink>
              <span className="text-ink-3">接替</span>
              {successor.currentVersion && <EntityChip id={successor.currentVersion} size="sm" showTitle={false} />}
            </div>
          )}
          {predecessors.length > 0 && (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="text-ink-3">接替</span>
              {predecessors.map(pp => (
                <span key={pp.id} className="inline-flex items-center gap-1">
                  <EntityLink id={pp.id} className="no-underline"><ProjectBadge project={pp.id} /></EntityLink>
                  {pp.frozenAt && <span className="tabular text-[11px] text-ink-3">{pp.state === 'archived' ? '归档' : '冻结'}于 {pp.frozenAt.day}</span>}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 md:flex md:flex-wrap md:items-center">
        {planDoc && (
          <Link to={entityHref(planDoc.id)} className={actionBtn}>
            <FileText />
            项目计划
          </Link>
        )}
        {scopeDoc && (
          <Link to={entityHref(scopeDoc.id)} className={actionBtn}>
            <Target />
            目标全集
          </Link>
        )}
        {versions.length > 0 && (
          <Link to={`/roadmap?sel=${encodeURIComponent(p.currentVersion ?? p.id)}`} className={actionBtn}>
            <MapIcon />
            路线图
          </Link>
        )}
        {cv?.instantiated && (
          <Link to={graphHref({ versions: [cv.id] })} className={actionBtn}>
            <GitFork />
            依赖图
          </Link>
        )}
        <Link to={timelineHref({ preset: '30d', projects: [p.id] })} className={actionBtn}>
          <CalendarClock />
          时间线
        </Link>
        {p.src && srcDoc && (
          <Link to={entityHref(srcDoc.id, p.src.line ? { lines: { start: p.src.line, end: p.src.endLine } } : undefined)} className={cn(actionBtn, p.src.line && 'max-md:hidden')}>
            <FileText />
            登记原文
          </Link>
        )}
        <SourceLink src={p.src} variant="button" label="GitHub" className={cn('max-md:h-11 max-md:px-3', p.src?.line && 'max-md:hidden')} />
      </div>
      <KpiRow items={kpis} />
      <AsOfNote>版本进度、活动与登记按当日；版本列表与关系取最新数据。</AsOfNote>
    </header>
  );

  return (
    <RailLayout sections={sections} header={header} mentionsOf={p.id}>
      {nodes.length > 0 && (
        <PageSection
          id="versions"
          title="版本"
          count={versions.length}
          description="按依赖先后排列（不是排期）；虚线表示次序不固定"
          actions={<ProgressLegend className="max-md:hidden" />}
        >
          <VersionTrack nodes={nodes} />
        </PageSection>
      )}

      {cv && (
        <PageSection
          id="current"
          title={`当前版本 ${cv.version} 的里程碑`}
          count={milestones.length}
          description={cv.theme ? mdToPlain(cv.theme) : undefined}
          actions={
            <span className="flex flex-wrap items-center gap-2">
              <span role="radiogroup" aria-label="显示的里程碑" className="inline-flex rounded-lg border border-line bg-wash p-0.5">
                {(['open', 'all'] as const).map(k => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={msFilter === k}
                    onClick={() => setMsFilter(k)}
                    className={cn(
                      'h-7 rounded-md px-2.5 text-xs font-medium max-md:h-11 max-md:px-3',
                      msFilter === k ? 'bg-surface text-ink-1 shadow-[0_0_0_1px_var(--line)]' : 'text-ink-2 hover:text-ink-1',
                    )}
                  >
                    {k === 'open' ? `未完成 ${milestones.filter(m => m.work !== 'COMPLETE' && m.work !== 'CANCELLED').length}` : `全部 ${milestones.length}`}
                  </button>
                ))}
              </span>
              <TimelineLink to={entityHref(cv.id)}>版本页</TimelineLink>
            </span>
          }
        >
          {milestones.length === 0 ? (
            <Muted>{cv.instantiated ? '这个版本没有里程碑。' : '这个版本还没有阶段计划。'}</Muted>
          ) : shownMs.length === 0 ? (
            <Muted>全部里程碑已完成。</Muted>
          ) : (
            <MilestoneGrid states={shownMs} />
          )}
        </PageSection>
      )}

      {cv?.instantiated && (
        <PageSection id="slots" title={asOf ? '当日进行中与阻塞' : '活动位与阻塞'} description={asOf ? '按状态史' : '阶段状态页「下一步」中占活动位的任务，以及记 BLOCKED 的任务'}>
          <div className="grid min-w-0 items-start gap-3 md:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-line bg-surface px-4 py-2">
              <div className="flex items-center gap-1.5 pt-1 text-[12px] font-medium text-ink-2">活动位 <span className="tabular text-ink-3">{tasks.slots.length}</span></div>
              <SlotList slots={tasks.slots} empty="没有占活动位的任务。" />
            </div>
            <div className="min-w-0 rounded-xl border border-line bg-surface px-4 py-2">
              <div className="flex items-center gap-1.5 pt-1 text-[12px] font-medium text-ink-2">阻塞 <span className="tabular text-ink-3">{tasks.blocked.length}</span></div>
              <SlotList slots={tasks.blocked} showStatus empty="没有阻塞的任务。" />
            </div>
          </div>
        </PageSection>
      )}

      <PageSection
        id="events"
        title="变化"
        count={week}
        description={`${period.label} ${week} 项，共 ${events.length} 项`}
        actions={<TimelineLink to={period.href({ projects: [p.id] })}>在时间线中查看</TimelineLink>}
      >
        <PeriodEvents period={period} events={inPeriodEvents} loading={tl.status === 'loading'} empty={events.length === 0 ? '没有记录到这个项目的变化。' : `${period.label}没有这个项目的变化。`} more={period.href({ projects: [p.id] })} />
      </PageSection>

      <PageSection id="adrs" title="相关 ADR" count={adrs.length} description="ADR 的项目字段、标题或正文涉及这个项目的（新的在上）" actions={<TimelineLink to="/adrs">全部 ADR</TimelineLink>}>
        <AdrRows adrs={adrs} project={p.project} />
      </PageSection>

      {(findings.length > 0 || ods.length > 0) && (
        <PageSection id="registers" title="发现与待负责人决定">
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-[13px]">
                <span className="font-medium text-ink-1">发现 <span className="tabular font-normal text-ink-3">{findings.length}</span></span>
                <TimelineLink to={`/findings?p=${p.id}`}>发现登记</TimelineLink>
              </div>
              <ul className="flex flex-col py-1">
                {FINDING_ORDER.filter(s => findingCounts.get(s)).map(s => (
                  <li key={s}>
                    <Link to={`/findings?p=${p.id}&s=${s}`} className="flex min-h-10 items-center justify-between gap-3 px-4 text-[13px] no-underline hover:bg-wash max-md:min-h-11">
                      <span className="text-ink-2">{FINDING_STATE_LABEL[s]}</span>
                      <span className="tabular font-semibold text-ink-1">{findingCounts.get(s)}</span>
                    </Link>
                  </li>
                ))}
                {findings.length > 0 && findingCounts.size === 0 && <li className="px-4 py-2 text-[12px] text-ink-3">当日状态页上没有发现。</li>}
                {findings.length === 0 && <li className="px-4 py-2 text-[12px] text-ink-3">没有登记发现。</li>}
              </ul>
            </div>
            <div className="min-w-0 rounded-xl border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-[13px]">
                <span className="font-medium text-ink-1">待负责人决定 <span className="tabular font-normal text-ink-3">{openOds.length} 待决 · {decidedOds.length} 已决定</span></span>
                <TimelineLink to="/decisions">全部</TimelineLink>
              </div>
              {openOds.length === 0 ? (
                <p className="px-4 py-3 text-[12px] text-ink-3">没有待决定的事项。</p>
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {openOds.sort((a, b) => projectOrder(a.project) - projectOrder(b.project) || a.number.localeCompare(b.number, 'en', { numeric: true })).map(o => (
                    <li key={o.id} className="flex min-w-0 items-center gap-2 px-4 py-2 max-md:py-2.5">
                      <EntityChip id={o.id} size="sm" showTitle={false} className="shrink-0" />
                      <EntityLink id={o.id} className="min-w-0 truncate text-[13px] no-underline hover:underline"><RichTitle text={o.title} /></EntityLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </PageSection>
      )}

      <section id="prs" className="min-w-0 scroll-mt-[calc(var(--nav-h)+4rem)] lg:scroll-mt-[calc(var(--nav-h)+1.25rem)]">
        <PrPanel prs={prs} title="最近合并的 PR" description="组件仓库与 casxi-build 中归到这个项目的" />
      </section>

      {p.src?.line && (
        <PageSection id="source" title="原文" description={`项目登记所在：${p.src.path}`}>
          <SourceExcerpt docId={srcDoc?.id ?? p.src.path} line={p.src.line} endLine={p.src.endLine} label="登记行" defaultMode="row" />
        </PageSection>
      )}
    </RailLayout>
  );
}

const NO_IDS: string[] = [];

function AdrRows({ adrs, project: p }: { adrs: Adr[]; project: string }) {
  const [all, setAll] = useParamState<'0' | '1'>('adrs', '0', ['0', '1']);
  if (adrs.length === 0) return <Muted>没有涉及这个项目的 ADR。</Muted>;
  const shown = all === '1' ? adrs : adrs.slice(0, 8);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <ul className="overflow-hidden rounded-xl border border-line bg-surface" data-testid="project-adrs">
        {shown.map(a => (
          <li key={a.id} className="flex min-w-0 flex-col gap-1 border-b border-line px-3.5 py-2.5 last:border-b-0 md:flex-row md:items-center md:gap-3 md:px-4">
            <span className="flex min-w-0 items-center gap-2 md:contents">
              <EntityChip id={a.id} size="sm" showTitle={false} className="shrink-0" />
              <EntityLink id={a.id} className="min-w-0 flex-1 truncate text-[13px] no-underline hover:underline"><RichTitle text={a.title} /></EntityLink>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-[11px] text-ink-3">
              <Badge size="sm" variant={a.status === 'accepted' ? 'outline' : 'dashed'}>{ADR_STATUS_LABEL[a.status]}</Badge>
              {a.projects.filter(x => x !== p).slice(0, 4).map(x => <ProjectBadge key={x} project={x} size="sm" />)}
              {a.day && <span className="tabular">{a.day}</span>}
            </span>
          </li>
        ))}
      </ul>
      {adrs.length > 8 && (
        <button type="button" onClick={() => setAll(all === '1' ? '0' : '1')} className="relative self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 after:absolute after:-inset-x-1.5 after:-inset-y-3 after:content-[''] hover:text-ink-1">
          {all === '1' ? '收起' : `显示全部 ${adrs.length} 份`}
        </button>
      )}
    </div>
  );
}


const README_WORD: Record<string, string> = { PLANNED: '计划中', 'IN PROGRESS': '进行中', ACTIVE: '活跃', COMPLETE: '已完成', FROZEN: '已冻结' };

/** progress/README.md's state of a project when the extractor reports, as the error readme-state-stale of
 *  extractor/sources/stage-pages.ts checkOverview, that it disagrees with the status page
 *  ("progress/README.md shows kosmo as PLANNED, but …"). */
export function readmeDrift(diagnostics: Diagnostic[], project: string): { label: string; src?: Diagnostic['src'] } | undefined {
  for (const d of diagnostics) {
    if (d.code !== 'readme-state-stale') continue;
    const m = /shows (\S+) as ([A-Z][A-Z ]*?)(?:,|$)/.exec(d.message);
    if (m && m[1] === project) return { label: README_WORD[m[2].trim()] ?? m[2].trim(), src: d.src };
  }
  return undefined;
}
