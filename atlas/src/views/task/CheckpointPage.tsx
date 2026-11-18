// Checkpoint page: tag and whether it exists (commit, day, tag object, retracted tags), content and
// receipt, the queue positions it covers (strip over the version's whole queue), and its tasks
// with state and criteria progress.

import { ChevronRight, ExternalLink, FileText, Tag as TagIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { Checkpoint, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { KindIcon } from '@/components/KindIcon';
import { KeyValue, type KeyValueItem } from '@/components/Layout';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { StatusIcon } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { plainTitle, shortSha } from '@/lib/format';
import { commitUrl } from '@/lib/github';
import { BacklinksSection } from '@/entities/GenericEntityView';
import { RichTitle } from '@/components/RichTitle';
import { AsOfNote } from '@/views/asof-ui';
import { SourceExcerpt } from './SourceExcerpt';
import { TaskTable } from './TaskTable';
import { Muted, PageSection } from './ui';

const actionBtn = cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:px-3');

const CELL_COLOR: Record<Task['work'], string> = {
  COMPLETE: 'var(--st-good)',
  'IN PROGRESS': 'var(--st-active)',
  BLOCKED: 'var(--st-critical)',
  PLANNED: 'var(--track)',
  CANCELLED: 'var(--track)',
};

export function CheckpointPage({ checkpoint: c }: { checkpoint: Checkpoint }) {
  const atlas = useAtlasAt();
  const tasks = useMemo(() => c.tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t), [atlas, c.tasks]);
  const versionTasks = useMemo(
    () => atlas.ofKind('task').filter(t => t.version === c.version && t.queue !== undefined).sort((a, b) => (a.queue ?? 0) - (b.queue ?? 0)),
    [atlas, c.version],
  );
  const mine = new Set(c.tasks);
  const queues = tasks.map(t => t.queue).filter((q): q is number => q !== undefined);
  const tagged = c.tagged;
  const repo = c.project;
  const repoInfo = atlas.repos.get(repo);

  const info: KeyValueItem[] = [
    { key: 'tag', label: '标签', value: <span className="font-mono">{c.tag}</span> },
    ...(c.content ? [{ key: 'content', label: '内容', value: <MarkdownView text={c.content} inline /> }] : []),
    {
      key: 'queue',
      label: '队列位次',
      value: (
        <span className="flex flex-col gap-0.5">
          <span>{c.queueRange ?? '—'}</span>
          {queues.length > 0 && (
            <span className="text-xs text-ink-3">
              共 {tasks.length} 个任务，位次 #{Math.min(...queues)}–#{Math.max(...queues)}
            </span>
          )}
        </span>
      ),
    },
    ...(c.receipt
      ? [{ key: 'receipt', label: '收据', value: <MarkdownView text={c.receipt} inline docPath={atlas.docs.get(atlas.getAs(c.version, 'version')?.statusPage ?? '')?.path} /> }]
      : []),
    ...(c.receiptRecords?.length
      ? [{ key: 'rr', label: '收据记录', value: <span className="flex flex-wrap gap-1">{c.receiptRecords.map(r => <EntityChip key={r} id={r} size="sm" />)}</span> }]
      : []),
  ];

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <header className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
          <span className="inline-flex items-center gap-1">
            <KindIcon kind="checkpoint" className="size-3.5" />
            检查点
          </span>
          <ProjectBadge project={c.project} size="sm" />
          <ChevronRight className="size-3" aria-hidden />
          <EntityChip id={c.version} size="sm" showTitle={false} />
        </div>
        <div className="flex min-w-0 items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="flex flex-col gap-1.5 text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 md:text-2xl">
              <span className="flex items-center gap-2">
                <TagIcon className="size-5 text-ink-3" aria-hidden />
                <span className="font-mono">{c.tag}</span>
              </span>
              {c.title !== c.tag && (
                <span className="max-w-3xl text-[13px] font-normal leading-relaxed tracking-normal text-ink-2 [overflow-wrap:anywhere]"><RichTitle text={c.title} /></span>
              )}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {tagged ? (
                <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-good/40 bg-surface px-2 text-xs font-medium text-ink-1">
                  <StatusIcon work="COMPLETE" size={12} />
                  已打标签{tagged.day ? ` · ${tagged.day}` : ''}
                </span>
              ) : (
                <Badge variant="dashed">尚未打标签</Badge>
              )}
              {tagged?.entity && <EntityChip id={tagged.entity} size="sm" />}
              {tagged?.sha && /^[0-9a-f]{40}$/.test(tagged.sha) && (
                <a href={commitUrl(repo, tagged.sha, atlas.repos)} target="_blank" rel="noreferrer" className="inline-flex min-h-6 items-center gap-1 font-mono text-xs text-ink-2 no-underline hover:text-ink-1">
                  {repoInfo ? repo : ''}@{shortSha(tagged.sha)} <ExternalLink className="size-3" aria-hidden />
                </a>
              )}
              {tagged?.tagObject && <span className="font-mono text-xs text-ink-3">标签对象 {shortSha(tagged.tagObject)}</span>}
            </div>
          </div>
          <ProgressRing counts={c.counts} size={72} stroke={6} className="shrink-0" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {c.src?.line && (
            <Link to={entityHref(atlas.docFor(c.id)?.id ?? c.src.path, { lines: { start: c.src.line } })} className={actionBtn}>
              <FileText />
              计划行
            </Link>
          )}
          <SourceLink src={c.src} variant="button" label="GitHub" className="max-md:h-11 max-md:px-3" />
        </div>
      </header>
      <AsOfNote>标签、进度与任务按当日；当日尚未列入的任务不在表中，队列位置取最新数据。</AsOfNote>

      <PageSection id="info" title="内容与收据">
        <div className="rounded-xl border border-line bg-surface px-4 py-1 md:px-5">
          <KeyValue items={info} className="[&>div:last-child>*]:border-b-0" />
        </div>
        {c.retracted && c.retracted.length > 0 && (
          <div className="mt-3 flex flex-col gap-1.5 rounded-xl border border-dashed border-line-strong px-4 py-3 text-[13px]">
            <span className="text-xs font-medium text-ink-2">撤回的同名标签</span>
            {c.retracted.map((r, i) => (
              <div key={i} className="flex min-w-0 flex-wrap items-center gap-2 text-ink-2">
                {r.sha && <span className="font-mono text-xs">{shortSha(r.sha)}</span>}
                <MarkdownView text={r.text} inline />
              </div>
            ))}
          </div>
        )}
      </PageSection>

      {versionTasks.length > 0 && (
        <PageSection
          id="queue"
          title="队列中的位置"
          description={`${atlas.get(c.version)?.title ?? c.version} 推进队列的 ${versionTasks.length} 个位次；实心为本检查点的任务，按状态着色`}
          actions={<ProgressLegend className="max-md:hidden" />}
        >
          <div className="rounded-xl border border-line bg-surface px-4 py-3.5">
            <div className="flex flex-wrap gap-[3px]" role="img" aria-label={`本检查点占队列位次 ${c.queueRange ?? ''}`}>
              {versionTasks.map(t => {
                const inCp = mine.has(t.id);
                return (
                  <Tooltip key={t.id} content={`#${t.queue} ${t.id}${inCp ? '' : '（其他检查点）'} · ${plainTitle(t.title)}`} delay={100}>
                    <Link
                      to={entityHref(t.id)}
                      tabIndex={-1}
                      aria-hidden
                      className={cn('block h-4 min-w-2.5 max-w-8 flex-1 basis-2.5 rounded-[3px] transition-transform hover:scale-y-125', !inCp && 'border border-line-strong bg-transparent')}
                      style={inCp ? { background: CELL_COLOR[t.work] } : undefined}
                    />
                  </Tooltip>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-ink-3">
              <span className="tabular">#{versionTasks[0].queue}</span>
              <span className="tabular">#{versionTasks[versionTasks.length - 1].queue}</span>
            </div>
            {c.counts && <ProgressBar counts={c.counts} className="mt-2.5 max-w-sm" />}
          </div>
        </PageSection>
      )}

      <PageSection id="tasks" title="任务" count={tasks.length}>
        <TaskTable tasks={c.tasks} relativeTo={c.version.replace('@', '/')} groupable />
      </PageSection>

      <PageSection id="source" title="原文" description="阶段计划的版本检查点表">
        {c.src?.line ? (
          <SourceExcerpt docId={atlas.docFor(c.id)?.id ?? c.src.path} line={c.src.line} label="计划行" defaultMode="section" />
        ) : (
          <Muted>没有源位置。</Muted>
        )}
      </PageSection>
      <BacklinksSection id={c.id} />
    </div>
  );
}
