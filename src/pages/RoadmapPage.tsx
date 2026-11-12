// /roadmap — 版本路线图 (placeholder: one lane per project with its versions in order). The
// roadmap agent replaces it with the ranked, dependency-ordered layout and cross-project edges.

import { Info } from 'lucide-react';
import { PROJECT, PROJECTS } from '@shared/config';
import type { Project, Version } from '@shared/model';
import { PageHeader } from '@/components/Layout';
import { PHASE_FRAME, PhaseBadge } from '@/components/PhaseBadge';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { ProjectStripe } from '@/components/ProjectBadge';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { mdToPlain } from '@/lib/format';
import { Link } from 'react-router';

export default function RoadmapPage() {
  const atlas = useAtlas();
  const projects = atlas
    .ofKind('project')
    .filter(p => p.versions.length > 0)
    .sort((a, b) => (PROJECT[a.project]?.lane ?? 9) - (PROJECT[b.project]?.lane ?? 9) || order(a) - order(b));
  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
      <PageHeader
        title="版本路线图"
        description="每个项目一条泳道，版本按计划中的次序排列。"
        actions={<ProgressLegend />}
      />
      <div className="flex items-start gap-2 rounded-lg border border-line bg-wash px-3 py-2 text-xs leading-relaxed text-ink-2">
        <Info className="mt-0.5 size-3.5 shrink-0 text-ink-3" />
        纵向只表示依赖先后，不是排期。
      </div>
      <div className="flex flex-col gap-3">
        {projects.map(p => (
          <Lane key={p.id} project={p} versions={p.versions.map(v => atlas.getAs(v, 'version')).filter((v): v is Version => !!v)} />
        ))}
      </div>
    </div>
  );
}

const order = (p: Project) => PROJECTS.findIndex(s => s.id === p.project);

function Lane({ project: p, versions }: { project: Project; versions: Version[] }) {
  return (
    <section className="relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border border-line bg-surface p-3 md:flex-row md:items-stretch">
      <ProjectStripe project={p.project} className="absolute inset-y-0 left-0 w-[3px] rounded-none" />
      <div className="flex min-w-0 shrink-0 flex-col justify-center pl-2 md:w-40">
        <Link to={entityHref(p.id)} className="text-sm font-semibold text-ink-1 no-underline hover:underline">
          {PROJECT[p.project]?.label ?? p.title}
        </Link>
        <span className="text-xs text-ink-3">{p.role}</span>
      </div>
      <ol className="scrollbar-thin flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
        {versions.map(v => (
          <li key={v.id} className="w-56 shrink-0">
            <Link
              to={entityHref(v.id)}
              className={cn(
                'flex h-full min-h-24 flex-col gap-2 rounded-lg border bg-surface p-2.5 no-underline transition-shadow hover:shadow-pop',
                PHASE_FRAME[v.phase],
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[13px] font-semibold text-ink-1">{v.version}</span>
                <PhaseBadge phase={v.phase} size="sm" />
              </div>
              <p className="line-clamp-2 text-xs leading-relaxed text-ink-2">{mdToPlain(v.theme ?? v.contents, 120) || v.title}</p>
              <div className="mt-auto">{v.counts ? <ProgressBar counts={v.counts} size="sm" /> : <span className="text-[11px] text-ink-3">未实例化</span>}</div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
