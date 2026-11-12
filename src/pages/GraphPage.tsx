// /graph — 依赖图 (placeholder: milestones of one version with their tasks and acceptance
// dependencies as lists). The graph agent replaces it with the interactive ELK layered DAG.

import { useMemo } from 'react';
import { PROJECT } from '@shared/config';
import type { Milestone, Task, Version } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PageHeader } from '@/components/Layout';
import { ProgressBar } from '@/components/ProgressBar';
import { StatusBadge } from '@/components/StatusBadge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useAtlas, useFilter } from '@/data';
import { mdToPlain } from '@/lib/format';

export default function GraphPage() {
  const atlas = useAtlas();
  const versions = useMemo(
    () =>
      atlas
        .ofKind('version')
        .filter(v => v.instantiated && v.milestones.length > 0)
        .sort((a, b) => (PROJECT[a.project]?.lane ?? 9) - (PROJECT[b.project]?.lane ?? 9) || a.order - b.order),
    [atlas],
  );
  const [picked, setPicked] = useFilter<string>('graph', 'version', '');
  const version: Version | undefined = versions.find(v => v.id === picked) ?? versions[0];

  if (!version) return <EmptyState title="没有已实例化的版本" />;
  const milestones = version.milestones.map(id => atlas.getAs(id, 'milestone')).filter((m): m is Milestone => !!m);
  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
      <PageHeader title="依赖图" description="版本内的里程碑、任务与验收依赖。" />
      <div className="scrollbar-thin min-w-0 overflow-x-auto pb-1">
        <SegmentedControl
          aria-label="版本"
          size="sm"
          value={version.id}
          onChange={setPicked}
          options={versions.map(v => ({ value: v.id, label: `${PROJECT[v.project]?.label ?? v.project} ${v.version}` }))}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {milestones.map(m => (
          <MilestoneCard key={m.id} milestone={m} />
        ))}
      </div>
    </div>
  );
}

function MilestoneCard({ milestone: m }: { milestone: Milestone }) {
  const atlas = useAtlas();
  const tasks = m.tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t);
  return (
    <Card className="flex flex-col">
      <div className="flex flex-col gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <EntityChip id={m.id} showTitle={false} />
          <StatusBadge work={m.work} size="sm" />
        </div>
        <div className="text-[13px] font-medium leading-snug text-ink-1">{m.title}</div>
        <ProgressBar counts={m.counts} size="sm" />
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {tasks.map(t => (
          <li key={t.id} className="flex flex-col gap-1.5 px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <EntityChip id={t.id} statusIcon />
            </div>
            {t.deps.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 text-[11px] text-ink-3">
                <span>依赖</span>
                {t.deps.map(d => (
                  <EntityChip key={d} id={d} size="sm" statusIcon showTitle={false} />
                ))}
              </div>
            )}
            {t.deps.length === 0 && t.depsRaw && <div className="text-[11px] text-ink-3">{mdToPlain(t.depsRaw, 80)}</div>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
