// Criterion page: the criterion text, its task (state, sibling criteria), the batch that ticked it
// (record, day, PRs), counter progress per batch, the denominator from the start record, ADRs that
// deliver it and prerequisites, backlinks, and the plan row it is written in.

import { Check, ChevronRight, Circle, CircleDot, FileText } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { Criterion } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { KindIcon } from '@/components/KindIcon';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { StatusBadge } from '@/components/StatusBadge';
import { buttonVariants } from '@/components/ui/button';
import { entityHref, useBacklinks } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { BacklinksSection, RelationsSection } from '@/entities/GenericEntityView';
import { RichTitle } from '@/components/RichTitle';
import { AsOfNote, StateChip } from '@/views/asof-ui';
import { batchLabel, columnLabel, LedgerState, TICK_VIA_LABEL } from './CriteriaSection';
import { RecordChip } from './links';
import { criterionRows, sortedBatches } from './model';
import { SourceExcerpt } from './SourceExcerpt';
import { Meter, Muted, PageSection } from './ui';

export function CriterionPage({ criterion: c }: { criterion: Criterion }) {
  const atlas = useAtlasAt();
  const task = atlas.getAs(c.task, 'task');
  const planDoc = atlas.docFor(c.id);
  const rows = useMemo(() => (task ? criterionRows(atlas, task) : []), [atlas, task]);
  const row = rows.find(r => r.c.id === c.id);
  const batches = task ? sortedBatches(task) : [];
  const columns = row?.cells.map(x => x.col) ?? [];
  const checkedBatch = c.checked?.batch !== undefined ? batches.find(b => b.n === c.checked!.batch) : undefined;
  const progress = [...c.progress].sort((a, b) => (a.batch ?? 0) - (b.batch ?? 0));
  const live = task && (task.work === 'IN PROGRESS' || task.active);
  const backlinks = useBacklinks(c.id);
  const relCount = (atlas.edgesFrom.get(c.id)?.length ?? 0) + (atlas.edgesTo.get(c.id)?.length ?? 0);
  const blCount = backlinks.value.filter(b => b.from !== c.id).length;
  const aside = relCount > 0 || blCount > 0 || backlinks.status === 'loading';

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <header className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
          <span className="inline-flex items-center gap-1">
            <KindIcon kind="criterion" className="size-3.5" />
            判据
          </span>
          {c.project && <ProjectBadge project={c.project} size="sm" />}
          {task && (
            <>
              <ChevronRight className="size-3" aria-hidden />
              <StateChip id={task.milestone} size="sm" showTitle={false} statusIcon />
              <ChevronRight className="size-3" aria-hidden />
              <StateChip id={task.id} size="sm" statusIcon />
            </>
          )}
        </div>
        <div className="min-w-0">
          <h1 className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 md:text-2xl">
            {c.title.endsWith(` ${c.key}`) ? (
              <>
                <span className="break-all font-mono text-base font-normal text-ink-3 md:text-lg">{c.title.slice(0, -c.key.length - 1)}</span>{' '}
                <span className="font-mono">{c.key}</span>
              </>
            ) : (
              <span className="[overflow-wrap:anywhere]">{c.title}</span>
            )}
          </h1>
          <p className="mt-1.5 text-[13px] text-ink-2">
            判据 <span className="font-mono">{c.key}</span>
            {task && <> · <RichTitle text={task.title} /></>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {c.src?.line && planDoc && (
            <Link
              to={entityHref(planDoc.id, { lines: { start: c.src.line, end: c.src.endLine } })}
              className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:px-3')}
              title={`${planDoc.path} 第 ${c.src.line} 行`}
            >
              <FileText />
              计划行
            </Link>
          )}
          <SourceLink src={c.src} variant="button" label="GitHub" className="max-md:h-11 max-md:px-3" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {c.checked ? (
            <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-good/40 bg-surface px-2 text-xs font-medium text-ink-1">
              <Check className="size-3.5" style={{ color: 'var(--st-good)' }} strokeWidth={3} aria-hidden />
              {c.checked.batch !== undefined ? `第 ${c.checked.batch} 批勾选` : '已勾选'}
              {c.checked.day && <span className="tabular font-normal text-ink-3">· {c.checked.day}</span>}
            </span>
          ) : (
            <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-xs font-medium', live ? 'border-good/35 bg-active/14 text-ink-1' : 'border-line text-ink-2')}>
              {row && (row.ratio > 0 || row.textOnly) ? <CircleDot className="size-3.5" style={{ color: 'var(--st-good)' }} aria-hidden /> : <Circle className="size-3.5 text-ink-3" aria-hidden />}
              {live ? '待勾选' : '未勾选'}
            </span>
          )}
          {c.ledger && <LedgerState c={c} />}
          {task && <StatusBadge work={task.work} result={task.result} size="sm" showResult />}
          {row && row.textOnly && row.latest ? (
            <span className="tabular text-xs text-ink-2" title="这一计数与分母清单的总数对不上，只列原文" data-text-only="true">
              计数 {row.latest.text ?? `${row.latest.done}/${row.latest.total}`}
            </span>
          ) : row ? (
            <Meter
              ratio={row.ratio}
              tone={row.checked ? 'good' : 'active'}
              width="w-24"
              label={row.checked ? '完成' : row.latest ? (row.latest.text ?? `${row.latest.done}/${row.latest.total}`) : '无计数'}
            />
          ) : null}
        </div>
        {rows.length > 1 && (
          <nav aria-label="同一任务的判据" className="flex flex-wrap gap-1.5">
            {rows.map(r => (
              <Link
                key={r.c.id}
                to={entityHref(r.c.id)}
                aria-current={r.c.id === c.id ? 'page' : undefined}
                className={cn(
                  'inline-flex h-8 min-w-12 items-center justify-center gap-1.5 rounded-md border px-2 font-mono text-xs no-underline transition-colors max-md:h-11',
                  r.c.id === c.id ? 'border-ink-1 bg-surface font-semibold text-ink-1' : 'border-line bg-surface text-ink-2 hover:bg-wash',
                )}
              >
                {r.checked ? (
                  <Check className="size-3" style={{ color: 'var(--st-good)' }} strokeWidth={3} aria-label="已勾选" />
                ) : (
                  <Circle className="size-3 text-ink-3" aria-label="未勾选" />
                )}
                {r.c.key}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <AsOfNote>勾选与计数只计当日已有的记录。</AsOfNote>

      <div className={cn('grid min-w-0 gap-8', aside && 'lg:grid-cols-[minmax(0,1fr)_19rem]')}>
        <div className="flex min-w-0 flex-col gap-10">
          <PageSection id="text" title="正文">
            <div className="rounded-xl border border-line bg-surface px-4 py-3.5 text-[14px] leading-relaxed md:px-5">
              <MarkdownView text={c.text} inline docPath={c.src?.path} />
            </div>
          </PageSection>

          <PageSection id="progress" title="勾选与进度" description={columns.length ? `任务共 ${batches.length} 批${columns.length > batches.length ? `，另有 ${columns.length - batches.length} 份记录在批次之外勾选` : ''}` : '任务尚无批次'}>
            {columns.length === 0 ? (
              <Muted>任务还没有批次记录。</Muted>
            ) : (
              <ol className="overflow-hidden rounded-xl border border-line bg-surface">
                {row?.cells.map(cell => {
                  const col = cell.col;
                  const b = col.batch;
                  const p = progress.find(x => x.record === col.record) ?? (b ? progress.find(x => x.batch === b.n) : undefined);
                  return (
                    <li key={col.key} className={cn('grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4', cell.state === 'checked' && 'bg-good/6')}>
                      <span className="flex flex-col">
                        {b ? (
                          <Link to={`${entityHref(c.task)}?batch=${b.n}#batch-${b.n}`} className="text-[13px] font-medium text-ink-1 no-underline hover:underline">
                            {batchLabel(b)}
                          </Link>
                        ) : (
                          <EntityLink id={col.record} className="text-[13px] font-medium text-ink-1 no-underline hover:underline">
                            {columnLabel(col)}
                          </EntityLink>
                        )}
                        {col.day && <span className="tabular text-[11px] text-ink-3">{col.day}</span>}
                      </span>
                      <span className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                        {cell.state === 'checked' && (
                          <span className="inline-flex items-center gap-1 font-medium text-ink-1">
                            <Check className="size-3.5" style={{ color: 'var(--st-good)' }} strokeWidth={3} aria-hidden />
                            {cell.via ? `勾选（${TICK_VIA_LABEL[cell.via]}）` : '本批勾选'}
                          </span>
                        )}
                        {cell.state === 'done' && <span className="text-ink-3">此前已勾选</span>}
                        {cell.state === 'progress' && cell.textOnly && (
                          <span className="tabular text-ink-2" title="这一计数与分母清单的总数对不上，只列原文" data-text-only="true">
                            计数 {cell.text}
                          </span>
                        )}
                        {cell.state === 'progress' && !cell.textOnly && (
                          <Meter ratio={cell.total ? (cell.done ?? 0) / cell.total : 0} width="w-28" label={p?.text ?? (cell.total ? `${cell.done}/${cell.total}` : cell.text)} />
                        )}
                        {cell.state === 'none' && <span className="text-ink-3">{b ? '本批无记录' : '这份记录无记录'}</span>}
                        <RecordChip id={col.record} className="ml-auto" />
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            {c.checked && (
              <div className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
                <span>勾选依据</span>
                <EntityLink id={c.checked.record} className="text-[13px]">
                  {atlas.get(c.checked.record)?.title ?? c.checked.record}
                </EntityLink>
                {c.checked.prs.map(p => (
                  <EntityChip key={p} id={p} size="sm" />
                ))}
                {checkedBatch?.merges.map(m => (
                  <EntityChip key={m} id={m} size="sm" showTitle={false} />
                ))}
              </div>
            )}
          </PageSection>

          <PageSection id="denominator" title="分母">
            {c.denominator ? (
              <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface px-4 py-3.5 md:px-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
                  {c.denominator.total !== undefined ? (
                    <span>
                      计数分母 <span className="tabular text-lg font-semibold text-ink-1">{c.denominator.total}</span>
                    </span>
                  ) : (
                    <span>分母为清单（没有单一总数）</span>
                  )}
                  {c.denominator.record && (
                    <span className="ml-auto inline-flex items-center gap-1">
                      写于 <RecordChip id={c.denominator.record} />
                    </span>
                  )}
                </div>
                {c.denominator.text && (
                  <div className="text-[13px] leading-relaxed text-ink-1">
                    <MarkdownView text={c.denominator.text} inline docPath={c.denominator.record} />
                  </div>
                )}
              </div>
            ) : (
              <Muted>开工记录没有为这个判据写分母清单。</Muted>
            )}
          </PageSection>

          <PageSection id="source" title="原文" description="完成判据写在任务行中">
            {c.src?.line ? (
              <SourceExcerpt docId={atlas.docFor(c.id)?.id ?? c.src.path} line={c.src.line} label="计划行" />
            ) : (
              <Muted>没有源位置。</Muted>
            )}
          </PageSection>
        </div>
        {aside && (
          <aside className="flex min-w-0 flex-col gap-8">
            <RelationsSection entity={c} />
            <BacklinksSection id={c.id} />
          </aside>
        )}
      </div>
    </div>
  );
}
