// 批次: a vertical timeline from the start record through each batch to the close (plus plan
// changes, pauses and decisions), each node listing what that record did: criteria ticked,
// counter progress, PRs and merge commits, findings registered or resolved, ADRs, artifacts.
// Active tasks end with a dashed 下一步 node.

import {
  AlertTriangle, ArrowRight, Flag, Gavel, GitBranchPlus, OctagonPause, Play, ScrollText, type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import type { Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SourceLink } from '@/components/SourceLink';
import { EmptyState } from '@/components/ui/empty-state';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { RECORD_KIND_LABEL } from '@/lib/labels';
import { batchLabel } from './CriteriaSection';
import { ArtifactLink } from './links';
import { artifactPin, byCriterionKey, counterOf, nodePrs, type TimelineNode } from './model';
import { HIT, Meter, PageSection } from './ui';

const ICON: Record<TimelineNode['kind'], LucideIcon> = {
  start: Play,
  batch: ScrollText,
  close: Flag,
  stop: OctagonPause,
  decision: Gavel,
  record: GitBranchPlus,
  next: ArrowRight,
};

const slug = (n: TimelineNode) => (n.recordId ?? n.key).split('/').pop()?.replace(/\.md$/, '') ?? n.key;

/** Anchor ids of the nodes: `batch-<n>` for the first record of batch n, else the record's slug. */
export function nodeAnchors(nodes: TimelineNode[]): string[] {
  const seen = new Set<number>();
  return nodes.map(n => {
    if (n.batch && !seen.has(n.batch.n)) {
      seen.add(n.batch.n);
      return `batch-${n.batch.n}`;
    }
    return `record-${slug(n)}`;
  });
}

function nodeTitle(n: TimelineNode): string {
  if (n.batch) return batchLabel(n.batch);
  if (n.kind === 'start') return '开工';
  if (n.kind === 'close') return '关闭';
  if (n.kind === 'stop') return '停止';
  return n.record ? RECORD_KIND_LABEL[n.record.recordKind] : '记录';
}

export function BatchTimeline({
  task, nodes, selectedBatch, onSelectBatch,
}: { task: Task; nodes: TimelineNode[]; selectedBatch?: number; onSelectBatch: (n: number | undefined) => void }) {
  const batches = nodes.filter(n => n.batch).length;
  const showNext = !!task.activeLabel && task.work !== 'COMPLETE' && task.work !== 'CANCELLED';
  const anchors = nodeAnchors(nodes);
  return (
    <PageSection
      id="batches"
      title="批次"
      count={batches}
      description={nodes.length ? `开工、各批次与关闭的历史记录，共 ${nodes.length} 份` : undefined}
    >
      {nodes.length === 0 && showNext ? (
        // An active task without records yet: its 下一步 item is the one thing to show.
        <>
          <p className="mb-3 text-[13px] text-ink-3">尚无历史记录：开工记录合入后，这里列出开工、各批次与关闭。</p>
          <ol className="relative flex flex-col">
            <NextNode task={task} index={0} />
          </ol>
        </>
      ) : nodes.length === 0 ? (
        <EmptyState title="尚无历史记录">
          {task.work === 'PLANNED' ? '任务未开工。开工记录合入后，这里列出开工、各批次与关闭。' : '提取器没有找到属于这个任务的记录。'}
        </EmptyState>
      ) : (
        <ol className="relative flex flex-col">
          {nodes.map((n, i) => (
            <TimelineItem
              key={n.key}
              anchor={anchors[i]}
              taskId={task.id}
              node={n}
              index={i}
              last={i === nodes.length - 1 && !showNext}
              selected={!!n.batch && n.batch.n === selectedBatch}
              onSelect={n.batch ? () => onSelectBatch(n.batch!.n === selectedBatch ? undefined : n.batch!.n) : undefined}
            />
          ))}
          {showNext && <NextNode task={task} index={nodes.length} />}
        </ol>
      )}
    </PageSection>
  );
}

function Marker({ node: n }: { node: TimelineNode }) {
  const Icon = ICON[n.kind];
  const closes = n.kind === 'close' || n.batch?.closes;
  if (n.batch && n.kind === 'batch') {
    return (
      <span className="tabular relative z-[1] flex size-7 items-center justify-center rounded-full border border-line-strong bg-surface text-[12px] font-semibold text-ink-1">
        {n.batch.n}
      </span>
    );
  }
  return (
    <span
      className={cn(
        'relative z-[1] flex size-7 items-center justify-center rounded-full border bg-surface',
        closes ? 'border-good/60' : n.kind === 'stop' ? 'border-critical/50' : 'border-line-strong',
      )}
    >
      <Icon aria-hidden className="size-3.5" style={{ color: closes ? 'var(--st-good)' : n.kind === 'stop' ? 'var(--st-critical)' : 'var(--ink-2)' }} strokeWidth={2.25} />
    </span>
  );
}

function Row({ label, children, muted, title, testId }: { label: string; children: ReactNode; muted?: boolean; title?: string; testId?: string }) {
  return (
    <div className={cn('grid min-w-0 grid-cols-1 gap-1 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-3', muted && 'opacity-75')} data-testid={testId}>
      <dt className={cn('pt-0.5 text-xs', muted ? 'text-ink-3/90' : 'text-ink-3')} title={title}>
        {label}
      </dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-1">{children}</dd>
    </div>
  );
}

function TimelineItem({
  anchor, taskId, node: n, index, last, selected, onSelect,
}: { anchor: string; taskId: string; node: TimelineNode; index: number; last: boolean; selected: boolean; onSelect?: () => void }) {
  const atlas = useAtlasAt();
  const rec = n.record;
  const b = n.batch;
  const checked = [...(b?.checked ?? rec?.checked ?? [])].sort(byCriterionKey);
  const progress = Object.entries(b?.progress ?? rec?.progress ?? {}).sort(([a], [c]) => byCriterionKey(a, c));
  const { own: prs, mentioned } = nodePrs(rec, b);
  const merges = b?.merges ?? rec?.merges ?? [];
  const findings = b?.findings ?? rec?.findings ?? [];
  const resolves = rec?.resolves ?? [];
  const adrs = rec?.adrs ?? [];
  const artifacts = rec?.artifacts ?? [];
  const baseline = rec?.baseline ?? [];
  const unchecked = b?.unchecked ?? rec?.unchecked;
  const denominators = rec?.denominators ? Object.entries(rec.denominators).sort(([a], [c]) => byCriterionKey(a, c)) : [];
  const [allArtifacts, setAllArtifacts] = useState(false);
  const shownArtifacts = allArtifacts ? artifacts : artifacts.slice(0, 4);
  const prsShown = prs.filter(p => atlas.get(p));
  const prsMissing = prs.length - prsShown.length;
  const mentionedShown = mentioned.filter(p => atlas.get(p));

  return (
    <motion.li
      id={anchor}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.04 }}
      className="relative grid scroll-mt-[calc(var(--nav-h)+4.5rem)] grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 pb-4 lg:scroll-mt-[calc(var(--nav-h)+1.5rem)]"
    >
      {!last && <span aria-hidden className="absolute bottom-0 left-[13.5px] top-7 w-px bg-line-strong" />}
      <Marker node={n} />
      <article
        className={cn(
          'min-w-0 rounded-xl border bg-surface transition-[border-color,box-shadow]',
          selected ? 'border-ink-1/50 shadow-[0_0_0_3px_color-mix(in_oklab,var(--ink-1)_14%,transparent)]' : 'border-line',
        )}
      >
        <header className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3.5 py-2.5 md:px-4">
          {onSelect ? (
            <button type="button" onClick={onSelect} aria-pressed={selected} className={cn(HIT, 'text-[14px] font-semibold text-ink-1 hover:underline')} title="在判据矩阵中选中这一批">
              {nodeTitle(n)}
            </button>
          ) : (
            <span className="text-[14px] font-semibold text-ink-1">{nodeTitle(n)}</span>
          )}
          {n.day && <span className="tabular text-xs text-ink-3">{n.day}</span>}
          {(b?.closes || rec?.closes) && n.kind !== 'close' && <span className="rounded border border-good/40 px-1 text-[11px] text-ink-1">关闭任务</span>}
          {unchecked !== undefined && unchecked > 0 && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium',
                unchecked >= 2 ? 'border-warning/60 bg-warning/12 text-ink-1' : 'border-line text-ink-2',
              )}
              title="批记录写明本批没有勾选判据"
            >
              <AlertTriangle aria-hidden className="size-3" style={{ color: unchecked >= 2 ? 'var(--st-warning)' : 'var(--ink-3)' }} />
              本批未勾选（连续第 {unchecked} 批）
            </span>
          )}
          <span className="ml-auto flex items-center gap-2">
            {rec?.src && <SourceLink src={{ ...rec.src, line: undefined, endLine: undefined }} label="GitHub" className="max-md:min-h-11" />}
          </span>
        </header>
        <div className="flex min-w-0 flex-col gap-2.5 px-3.5 py-3 md:px-4">
          {n.recordId && (
            <div className="min-w-0 text-[13px]">
              <EntityLink id={n.recordId} className="[overflow-wrap:anywhere]">
                {rec?.title ?? n.recordId.split('/').pop()}
              </EntityLink>
              {rec?.nature && <span className="text-ink-3"> · {rec.nature}</span>}
              {rec && rec.tasks.length > 1 && <span className="text-xs text-ink-3"> · 涉及 {rec.tasks.length} 个任务</span>}
            </div>
          )}
          <dl className="flex min-w-0 flex-col gap-2">
            {checked.length > 0 && (
              <Row label="勾选">
                {checked.map(k => (
                  <EntityChip
                    key={k}
                    id={`${taskId}#${k}`}
                    label={k}
                    size="sm"
                  />
                ))}
              </Row>
            )}
            {progress.length > 0 && (
              <Row label="计数">
                {progress.map(([k, v]) => {
                  const f = counterOf(atlas.getAs(`${taskId}#${k}`, 'criterion'), n.recordId, b?.n, v);
                  return (
                    <span key={k} className="inline-flex items-center gap-1.5 rounded-md border border-line px-1.5 py-0.5 text-[11px]" data-counter={k} data-text-only={f?.textOnly || undefined}>
                      <span className="font-mono text-ink-2">{k}</span>
                      {f && !f.textOnly && f.total ? (
                        <Meter ratio={(f.done ?? 0) / f.total} width="w-10" label={f.text ?? v} />
                      ) : (
                        <span className="tabular text-ink-2" title="计数与分母清单的总数对不上，只列原文">{f?.text ?? v}</span>
                      )}
                    </span>
                  );
                })}
              </Row>
            )}
            {denominators.length > 0 && (
              <Row label="分母">
                {denominators.map(([k, d]) => (
                  <span key={k} className="inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 text-[11px]" title={d.text}>
                    <span className="font-mono text-ink-2">{k}</span>
                    <span className="tabular font-semibold text-ink-1">{d.total ?? '清单'}</span>
                  </span>
                ))}
              </Row>
            )}
            {(prsShown.length > 0 || prsMissing > 0) && (
              <Row label="PR">
                {prsShown.map(p => (
                  <EntityChip key={p} id={p} size="sm" />
                ))}
                {prsMissing > 0 && <span className="text-[11px] text-ink-3">另有 {prsMissing} 个编号未在数据中</span>}
              </Row>
            )}
            {mentionedShown.length > 0 && (
              <Row label="提及" muted title="记录只是顺带点名的 PR：基线、变基、引用与其他批次的 PR" testId="node-mentioned-prs">
                {mentionedShown.map(p => (
                  <EntityChip key={p} id={p} size="sm" showTitle={false} className="text-ink-3" />
                ))}
              </Row>
            )}
            {merges.length > 0 && (
              <Row label="合并提交">
                {merges.map(m => (
                  <EntityChip key={m} id={m} size="sm" showTitle={false} />
                ))}
              </Row>
            )}
            {baseline.length > 0 && (
              <Row label="基线">
                {baseline.map(m => (
                  <EntityChip key={m} id={m} size="sm" showTitle={false} />
                ))}
              </Row>
            )}
            {findings.length > 0 && (
              <Row label="登记发现">
                {findings.map(f => (
                  <EntityChip key={f} id={f} size="sm" showTitle={false} />
                ))}
              </Row>
            )}
            {resolves.length > 0 && (
              <Row label="处置">
                {resolves.map(f => (
                  <EntityChip key={f} id={f} size="sm" showTitle={false} />
                ))}
              </Row>
            )}
            {adrs.length > 0 && (
              <Row label="ADR">
                {adrs.map(a => (
                  <EntityChip key={a} id={a} size="sm" />
                ))}
              </Row>
            )}
            {artifacts.length > 0 && (
              <Row label="产物">
                <ul className="flex min-w-0 flex-col gap-1">
                  {shownArtifacts.map(a => (
                    <li key={`${a.repo}:${a.path}`} className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                      <ArtifactLink
                        repo={a.repo}
                        path={a.path}
                        sha={a.sha}
                        pin={a.sha ? undefined : artifactPin(atlas, [a.record ?? rec?.id], a.repo)}
                        entity={a.repo === 'casxi-build' ? atlas.entityByPath.get(a.path)?.id : undefined}
                        showRepo={a.repo !== taskId.split('/')[0]}
                      />
                      {a.role && <span className="text-[11px] text-ink-3">{a.role}</span>}
                    </li>
                  ))}
                  {artifacts.length > 4 && (
                    <li>
                      <button type="button" onClick={() => setAllArtifacts(v => !v)} className={cn(HIT, 'text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')}>
                        {allArtifacts ? '收起' : `另有 ${artifacts.length - 4} 个`}
                      </button>
                    </li>
                  )}
                </ul>
              </Row>
            )}
          </dl>
          {!rec && n.recordId && <p className="text-xs text-ink-3">记录文件未在数据中：{n.recordId}</p>}
        </div>
      </article>
    </motion.li>
  );
}

function NextNode({ task, index }: { task: Task; index: number }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.04 }}
      className="relative grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3"
    >
      <span className="relative z-[1] flex size-7 items-center justify-center rounded-full border border-dashed border-line-strong bg-plane">
        <ArrowRight aria-hidden className="size-3.5 text-ink-3" />
      </span>
      <div className="min-w-0 rounded-xl border border-dashed border-line-strong px-3.5 py-2.5 md:px-4">
        <div className="mb-1 text-[13px] font-semibold text-ink-1">下一步</div>
        <MarkdownView text={task.activeLabel ?? ''} inline className="text-[13px] leading-relaxed text-ink-2" />
      </div>
    </motion.li>
  );
}
