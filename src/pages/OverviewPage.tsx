// / — 总览 (placeholder: project cards, R stages, recent changes, open owner decisions and
// findings). The overview agent replaces this page; the building blocks stay in src/components.

import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ACTIVE_PROJECTS, PROJECT } from '@shared/config';
import type { ChangeEvent, Project, Task, Version } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PageHeader, Section } from '@/components/Layout';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProgressLegend } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectBadge, ProjectStripe } from '@/components/ProjectBadge';
import { StatusIcon } from '@/components/StatusBadge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, useAtlas, useTimeline, type Atlas } from '@/data';
import { relativeDay } from '@/lib/format';

export default function OverviewPage() {
  const atlas = useAtlas();
  const projects = ACTIVE_PROJECTS.map(p => atlas.getAs(p, 'project')).filter((p): p is Project => !!p);
  const stages = atlas.ofKind('stage');
  const openOds = atlas.ofKind('owner-decision').filter(o => o.state === 'open' && o.present);
  const openFindings = atlas.ofKind('finding').filter(f => f.present && (f.state === 'open' || f.state === 'awaiting-owner'));
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="总览" description="各项目当前版本的进度、活动位与最近的变化。数据全部从 casxi-build 与组件仓库生成。" />

      <Section title="项目" actions={<ProgressLegend className="max-sm:hidden" />}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {projects.map(p => (
            <ProjectCard key={p.id} project={p} atlas={atlas} />
          ))}
        </div>
      </Section>

      {stages.length > 0 && (
        <Section title="跨项目阶段" description="R00–R06 的工作状态。">
          <div className="flex flex-wrap gap-2">
            {stages.map(s => (
              <Link
                key={s.id}
                to={entityHref(s.id)}
                className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] no-underline transition-colors hover:bg-wash md:min-h-9"
              >
                <StatusIcon work={s.work} />
                <span className="font-mono text-ink-1">{s.key}</span>
                <span className="max-w-[14rem] truncate text-ink-2">{s.title}</span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <RecentChanges />
        <div className="flex flex-col gap-8">
          <Section title="待负责人决定" count={openOds.length}>
            {openOds.length === 0 ? (
              <p className="text-[13px] text-ink-3">没有待决定的事项。</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {openOds.map(o => (
                  <li key={o.id} className="flex min-w-0 items-start gap-2 text-[13px]">
                    <EntityChip id={o.id} showTitle={false} />
                    <span className="min-w-0 text-ink-2">{o.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="未处置的发现" count={openFindings.length}>
            <div className="flex flex-wrap gap-1.5">
              {openFindings.slice(0, 16).map(f => (
                <EntityChip key={f.id} id={f.id} showTitle={false} />
              ))}
              {openFindings.length > 16 && <span className="text-xs text-ink-3">等 {openFindings.length} 项</span>}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function ProjectCard({ project: p, atlas }: { project: Project; atlas: Atlas }) {
  const version = atlas.getAs(p.currentVersion, 'version') as Version | undefined;
  const tasks = useMemo(
    () => (version ? atlas.ofKind('task').filter(t => t.version === version.id) : []) as Task[],
    [atlas, version],
  );
  const active = tasks.filter(t => t.active || t.work === 'IN PROGRESS');
  const blocked = tasks.filter(t => t.work === 'BLOCKED');
  return (
    <Card interactive className="relative flex flex-col overflow-hidden">
      <ProjectStripe project={p.project} className="absolute inset-y-0 left-0 w-[3px] rounded-none" />
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <Link to={entityHref(p.id)} className="text-[15px] font-semibold text-ink-1 no-underline hover:underline">
            {PROJECT[p.project]?.label ?? p.title}
          </Link>
          <div className="mt-0.5 truncate text-xs text-ink-3">{p.role}</div>
        </div>
        <ProgressRing counts={version?.counts} size={56} stroke={5} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
        {version ? <EntityChip id={version.id} showTitle={false} /> : <ProjectBadge project={p.project} size="sm" />}
        {version && <PhaseBadge phase={version.phase} size="sm" />}
      </div>
      <div className="mt-3 flex flex-1 flex-col gap-1.5 border-t border-line px-4 py-3 text-xs">
        <div className="flex items-center justify-between text-ink-3">
          <span>进行中</span>
          <span className="tabular">{active.length}</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {active.slice(0, 3).map(t => (
            <EntityChip key={t.id} id={t.id} size="sm" statusIcon showTitle={false} />
          ))}
          {active.length === 0 && <span className="text-ink-3">—</span>}
        </div>
        {blocked.length > 0 && (
          <div className="flex items-center justify-between text-ink-3">
            <span>阻塞</span>
            <span className="tabular text-critical-ink">{blocked.length}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

function RecentChanges() {
  const tl = useTimeline();
  const events = useMemo(() => {
    const ev = tl.value.events;
    if (ev.length === 0) return [] as ChangeEvent[];
    const last = ev[ev.length - 1].day;
    const from = new Date(Date.parse(`${last}T12:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10);
    return ev.filter(e => e.day >= from).reverse();
  }, [tl.value.events]);
  const lastDay = events[0]?.day;
  return (
    <Section
      title="最近 7 天的变化"
      count={events.length || undefined}
      actions={
        <Link to="/timeline" className="inline-flex min-h-9 items-center gap-1 text-xs text-ink-2 no-underline hover:text-ink-1">
          时间线 <ArrowRight className="size-3.5" />
        </Link>
      }
    >
      {tl.status === 'loading' ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3].map(i => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="text-[13px] text-ink-3">{tl.status === 'error' ? '时间线数据未加载。' : '这段时间没有变化。'}</p>
      ) : (
        <ol className="overflow-hidden rounded-xl border border-line bg-surface">
          {events.slice(0, 14).map(e => (
            <li key={e.id} className="flex min-w-0 items-center gap-3 border-b border-line px-3.5 py-2 text-[13px] last:border-b-0">
              <span className="tabular w-14 shrink-0 text-xs text-ink-3">{relativeDay(e.day, lastDay)}</span>
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                <EntityChip id={e.entity} size="sm" showTitle={false} statusIcon />
                <span className="min-w-0 truncate text-ink-2">{e.title}</span>
              </span>
              {e.project && <ProjectBadge project={e.project} size="sm" className="shrink-0 max-sm:hidden" />}
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
