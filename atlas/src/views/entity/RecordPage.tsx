// The history-record page (/e/progress/history/…): kind, day and task in the header; a metadata
// panel with every field the extractor read (ticked criteria, counter progress, PRs, merges,
// artifacts, ADRs, findings registered and resolved, baseline, denominators, …), each marked with
// how it was read (front matter, or derived from the text with a confidence); the record among
// the task's other records (previous / next); the rendered document with its table of contents;
// and who mentions it.

import { ArrowLeft, ArrowRight, Check, CircleSlash, FileCode2, ScanText } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { HistoryRecord, RecordField, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { RECORD_KIND_LABEL } from '@/lib/labels';
import { ArtifactLink } from '@/views/task/links';
import { artifactPin, parseFraction, recordShortLabel } from '@/views/task/model';
import { Meter } from '@/views/task/ui';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { DocBody, docHeadings } from './DocBody';
import { CONFIDENCE_LABEL, RECORD_FIELD_LABEL, SAMPLE_EVENT_LABEL } from './labels';
import { MentionsSection } from './Mentions';
import type { NavSection } from './nav';
import { AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell, JumpButton } from './Shell';
import { ChipRow, Fact, FactGrid, PageSection, Panel, Stamp, type FactItem } from './ui';

type Conf = HistoryRecord['confidence'];

/** "元数据" when the file has front matter, else "推导 · 置信度 高/中/低". */
export function ConfidenceBadge({ r, size = 'md' }: { r: HistoryRecord; size?: 'sm' | 'md' }) {
  const ff = r.fromFrontMatter;
  return (
    <Tooltip content={ff ? '字段读自文件的元数据（front matter）' : '没有元数据：字段由正文推导，置信度为整份记录的最低一级'}>
      <Badge size={size} variant={ff ? 'solid' : 'dashed'}>
        {ff ? <FileCode2 aria-hidden /> : <ScanText aria-hidden />}
        {ff ? '元数据' : `由正文推导 · 置信度${CONFIDENCE_LABEL[r.confidence]}`}
      </Badge>
    </Tooltip>
  );
}

/** Small marker beside a field label: how the value was read. High-confidence derivations stay quiet. */
function ConfMark({ c }: { c?: Conf }) {
  if (!c || c === 'high') return null;
  return (
    <span
      className={cn(
        'ml-1 inline-flex h-4 items-center rounded px-1 align-[1px] text-[10px] font-medium leading-none',
        c === 'front-matter' ? 'bg-wash-strong text-ink-2' : 'border border-dashed border-line-strong text-ink-3',
      )}
      title={c === 'front-matter' ? '读自元数据' : `由正文推导，置信度${CONFIDENCE_LABEL[c]}`}
    >
      {c === 'front-matter' ? '元' : CONFIDENCE_LABEL[c]}
    </span>
  );
}

export function RecordPage({ record: r }: { record: HistoryRecord }) {
  const atlas = useAtlas();
  const doc = atlas.docFor(r.id);
  const task = atlas.getAs(r.task, 'task');
  const sections: NavSection[] = [
    { id: 'meta', label: '元数据' },
    ...(task ? [{ id: 'task', label: '任务' }] : []),
    ...(doc ? [{ id: 'source', label: '正文', children: docHeadings(doc) }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  const short = recordShortLabel(r);
  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={r}
          projects={r.projects?.length ? r.projects : undefined}
          kicker={
            <span className="inline-flex flex-wrap items-center gap-x-2 font-sans">
              <span>{short ?? `${RECORD_KIND_LABEL[r.recordKind] ?? r.recordKind}记录`}</span>
              {r.day && <span className="text-ink-3">{r.day}{r.dayEnd && r.dayEnd !== r.day ? `–${r.dayEnd}` : ''}</span>}
            </span>
          }
          chain={r.task ? [r.task] : []}
          doc={false}
          actions={doc ? <JumpButton to="source" label="正文" /> : undefined}
          badges={
            <>
              <Badge variant="outline">{RECORD_KIND_LABEL[r.recordKind] ?? r.recordKind}</Badge>
              {r.batch !== undefined && <Badge variant="muted">批 {r.batch}</Badge>}
              {r.closes && (
                <Badge variant="outline" className="border-good/40 text-ink-1">
                  <Check aria-hidden style={{ color: 'var(--st-good)' }} strokeWidth={3} />
                  关闭任务
                </Badge>
              )}
              {r.checked.length > 0 && <Badge variant="muted">勾选 {r.checked.join('、')}</Badge>}
              {r.criteriaState === 'unchecked' && <Badge variant="dashed">本批未勾选{r.unchecked !== undefined ? `（第 ${r.unchecked} 次）` : ''}</Badge>}
              <ConfidenceBadge r={r} />
            </>
          }
        >
          {(r.amendedBy.length > 0 || r.tasks.length > 1) && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            {r.amendedBy.length > 0 && (
              <Fact label="修改">
                <ChipRow ids={r.amendedBy} showTitle={false} />
              </Fact>
            )}
            {r.tasks.length > 1 && (
              <Fact label="涉及任务">
                <ChipRow ids={r.tasks} showTitle={false} max={10} />
              </Fact>
            )}
          </div>
          )}
        </EntityHeader>
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <Badge size="sm" variant="outline">{RECORD_KIND_LABEL[r.recordKind] ?? r.recordKind}</Badge>
            {r.batch !== undefined && <Badge size="sm" variant="muted">批 {r.batch}</Badge>}
          </AsideBadges>
          {r.day && <AsideRow label="日期">{r.day}</AsideRow>}
          <AsideRow label="读取">{r.fromFrontMatter ? '元数据' : `推导 · ${CONFIDENCE_LABEL[r.confidence]}`}</AsideRow>
          {r.prs.length > 0 && <AsideRow label="本记录的 PR">{r.prs.length}</AsideRow>}
          {r.findings.length > 0 && <AsideRow label="登记发现">{r.findings.length}</AsideRow>}
        </AsideCard>
      }
    >
      <MetaSection r={r} task={task} />
      {task && <TaskContext r={r} task={task} />}
      {doc && <DocBody entity={r} doc={doc} title="正文" />}
      <MentionsSection target={r.id} />
    </EntityShell>
  );
}

function MetaSection({ r, task }: { r: HistoryRecord; task?: Task }) {
  const atlas = useAtlas();
  const fc = (f: RecordField): Conf | undefined => (r.fromFrontMatter ? 'front-matter' : r.fieldConfidence?.[f]);
  const label = (f: RecordField, text?: string) => (
    <>
      {text ?? RECORD_FIELD_LABEL[f]}
      <ConfMark c={fc(f)} />
    </>
  );
  const critId = (k: string) => (r.task ? `${r.task}#${k}` : k);
  const progress = Object.entries(r.progress);
  const denominators = Object.entries(r.denominators ?? {});

  const items: FactItem[] = [
    {
      key: 'kind', label: label('kind'),
      value: (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {RECORD_KIND_LABEL[r.recordKind] ?? r.recordKind}
          {r.nature && <span className="text-ink-3">· {r.nature}</span>}
        </span>
      ),
    },
    {
      key: 'date', label: label('date'),
      value: r.day && (
        <span className="tabular">
          {r.day}
          {r.dayEnd && r.dayEnd !== r.day ? ` – ${r.dayEnd}` : ''}
          {r.fileDay && r.fileDay !== r.day && <span className="ml-1.5 text-ink-3">（文件名 {r.fileDay}）</span>}
        </span>
      ),
    },
    {
      key: 'task', label: label('task'),
      value: r.task && <StateChip id={r.task} size="sm" statusIcon />,
    },
    { key: 'tasks', label: label('tasks'), wide: true, value: r.tasks.filter(t => t !== r.task).length > 0 && <ChipRow ids={r.tasks.filter(t => t !== r.task)} /> },
    { key: 'batch', label: label('batch'), value: r.batch !== undefined && `第 ${r.batch} 批` },
    {
      key: 'criteria', label: label('criteria'), wide: true,
      value: (r.checked.length > 0 || r.criteriaState) && (
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          {r.checked.map(k => (
            <EntityChip
              key={k}
              id={critId(k)}
              size="sm"
              showTitle={!!task && r.checked.length <= 3}
              label={
                <span className="inline-flex items-center gap-1">
                  <Check className="size-3" style={{ color: 'var(--st-good)' }} strokeWidth={3} aria-hidden />
                  {k}
                </span>
              }
            />
          ))}
          {r.checked.length === 0 && r.criteriaState === 'unchecked' && (
            <span className="inline-flex items-center gap-1 text-ink-2">
              <CircleSlash className="size-3.5 text-ink-3" aria-hidden />
              本批未勾选{r.unchecked !== undefined ? `（第 ${r.unchecked} 次）` : ''}
            </span>
          )}
          {r.criteriaState === 'unchecked-uncounted' && <span className="text-ink-3">未勾选（不计次）</span>}
          {r.criteriaLine && (
            <Link to={entityHref(r.id, { lines: { start: r.criteriaLine } })} className="font-mono text-[11px] text-ink-3 no-underline hover:text-ink-1">
              L{r.criteriaLine}
            </Link>
          )}
        </span>
      ),
    },
    {
      key: 'progress', label: label('progress'), wide: true,
      value: progress.length > 0 && (
        <ul className="flex min-w-0 flex-col gap-1.5">
          {progress.map(([k, v]) => {
            const f = parseFraction(v);
            return (
              <li key={k} className="flex min-w-0 flex-wrap items-center gap-2">
                <EntityChip mono id={critId(k)} size="sm" showTitle={false} label={k} />
                {f && f.total > 0 && !f.several ? (
                  <Meter ratio={f.done / f.total} tone={f.done >= f.total ? 'good' : 'active'} label={v} width="w-28" />
                ) : (
                  <span className="tabular text-ink-2">{v}</span>
                )}
              </li>
            );
          })}
        </ul>
      ),
    },
    { key: 'closes', label: label('closes'), value: r.closes && <span className="text-ink-1">关闭任务</span> },
    { key: 'prs', label: label('prs'), wide: true, value: r.prs.length > 0 && <ChipRow ids={r.prs} /> },
    {
      key: 'mentionedPrs', label: <span title="记录只是顺带点名的 PR：基线、变基、引用与其他批次的 PR">另提及的 PR</span>, wide: true,
      value: (r.mentionedPrs?.length ?? 0) > 0 && <ChipRow ids={r.mentionedPrs!} showTitle={false} />,
    },
    { key: 'merges', label: label('merges'), wide: true, value: r.merges.length > 0 && <ChipRow ids={r.merges} showTitle={false} /> },
    {
      key: 'artifacts', label: label('artifacts'), wide: true,
      value: r.artifacts.length > 0 && (
        <ul className="flex min-w-0 flex-col gap-1">
          {r.artifacts.map((a, i) => (
            <li key={i} className="min-w-0">
              <ArtifactLink
                repo={a.repo}
                path={a.path}
                sha={a.sha}
                pin={a.sha ? undefined : artifactPin(atlas, [r.id], a.repo)}
                entity={a.repo === 'casxi-build' ? atlas.entityByPath.get(a.path)?.id : undefined}
              />
              {a.role && <span className="ml-1.5 text-[11px] text-ink-3">{a.role}</span>}
            </li>
          ))}
        </ul>
      ),
    },
    { key: 'adrs', label: label('adrs'), wide: true, value: r.adrs.length > 0 && <ChipRow ids={r.adrs} /> },
    {
      key: 'citedAdrs', label: <span title="记录引用但不由它引入或决定的 ADR（依据、性质与正文中的引用）">引用的 ADR</span>, wide: true,
      value: (r.citedAdrs?.length ?? 0) > 0 && <ChipRow ids={r.citedAdrs!} showTitle={false} />,
    },
    { key: 'findings', label: label('findings'), wide: true, value: r.findings.length > 0 && <ChipRow ids={r.findings} /> },
    { key: 'resolves', label: label('resolves'), wide: true, value: r.resolves.length > 0 && <ChipRow ids={r.resolves} /> },
    { key: 'baseline', label: label('baseline'), wide: true, value: r.baseline.length > 0 && <ChipRow ids={r.baseline} showTitle={false} /> },
    {
      key: 'denominators', label: label('denominators'), wide: true,
      value: denominators.length > 0 && (
        <ul className="flex min-w-0 flex-col gap-1.5">
          {denominators.map(([k, d]) => (
            <li key={k} className="flex min-w-0 items-start gap-2">
              <EntityChip mono id={critId(k)} size="sm" showTitle={false} label={k} />
              <span className="min-w-0 flex-1 text-ink-2">
                {d.total !== undefined && <span className="tabular mr-1.5 font-medium text-ink-1">{d.total} 项</span>}
                {d.text && <MarkdownView text={d.text} inline docPath={r.path} />}
              </span>
            </li>
          ))}
        </ul>
      ),
    },
    { key: 'projects', label: label('projects'), value: (r.projects?.length ?? 0) > 0 && <span className="flex flex-wrap gap-1">{r.projects!.map(p => <ProjectBadge key={p} project={p} size="sm" />)}</span> },
    { key: 'tag', label: label('tag'), value: r.tag && <span className="font-mono text-[12px]">{r.tag}</span> },
    { key: 'commit', label: label('commit'), value: r.commit && <EntityChip id={r.commit} size="sm" showTitle={false} /> },
    { key: 'sample', label: label('sample'), value: r.sample },
    { key: 'event', label: label('event'), value: r.event && SAMPLE_EVENT_LABEL[r.event] },
    {
      key: 'added', label: '加入',
      value: (r.addedBy || r.addedAt) && <Stamp t={r.addedAt} pr={r.addedBy} commit={r.addedCommit} />,
    },
    { key: 'amended', label: '之后修改', wide: true, value: r.amendedBy.length > 0 && <ChipRow ids={r.amendedBy} /> },
  ];

  return (
    <PageSection
      id="meta"
      title="元数据"
      description={
        r.fromFrontMatter ? (
          '字段读自文件的元数据（front matter）'
        ) : (
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            没有元数据，字段由正文推导；标
            <ConfMark c="medium" />
            <ConfMark c="low" />
            的字段置信度较低，以正文为准
          </span>
        )
      }
    >
      <Panel className="px-4 py-1">
        <FactGrid items={items} />
      </Panel>
    </PageSection>
  );
}

function TaskContext({ r, task }: { r: HistoryRecord; task: Task }) {
  const atlas = useAtlas();
  const recs = useMemo(() => {
    const ids = task.records.includes(r.id) ? task.records : [...task.records, r.id];
    return ids.map(id => atlas.getAs(id, 'record')).filter((x): x is HistoryRecord => !!x);
  }, [atlas, task.records, r.id]);
  const i = recs.findIndex(x => x.id === r.id);
  const prev = i > 0 ? recs[i - 1] : undefined;
  const next = i >= 0 && i < recs.length - 1 ? recs[i + 1] : undefined;
  const checked = task.criteria.filter(c => atlas.getAs(c, 'criterion')?.checked).length;
  return (
    <PageSection id="task" title="任务" description="这份记录所属任务的当前状态，以及它在任务各记录中的位置">
      <div className="flex min-w-0 flex-col gap-3">
        <Panel className="flex min-w-0 flex-col gap-2.5 px-4 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <EntityChip id={task.id} />
            <StatusBadge work={task.work} result={task.result} size="sm" showResult />
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-3">
            <span className="inline-flex items-center gap-2">
              判据
              <Meter ratio={task.criteria.length ? checked / task.criteria.length : 0} tone="good" label={`${checked}/${task.criteria.length}`} width="w-20" />
            </span>
            {task.started && <span>开工 <span className="tabular text-ink-2">{task.started}</span></span>}
            {task.closed && <span>关闭 <span className="tabular text-ink-2">{task.closed}</span></span>}
            <span>记录 <span className="tabular text-ink-2">{recs.length}</span></span>
          </div>
        </Panel>
        {recs.length > 1 && (
          <ol aria-label="任务的记录" className="overflow-hidden rounded-xl border border-line bg-surface">
            {recs.map(x => {
              const here = x.id === r.id;
              return (
                <li key={x.id} className="border-b border-line last:border-b-0">
                  <Link
                    to={entityHref(x.id)}
                    aria-current={here ? 'page' : undefined}
                    className={cn('grid min-h-11 min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 px-3.5 py-2 no-underline transition-colors hover:bg-wash md:min-h-10 md:grid-cols-[5.75rem_9rem_minmax(0,1fr)] md:px-4', here && 'bg-wash-strong')}
                  >
                    <span className="tabular text-xs text-ink-3">{x.day ?? '—'}</span>
                    <span className={cn('text-[12.5px] max-md:hidden', here ? 'font-semibold text-ink-1' : 'text-ink-2')}>
                      {recordShortLabel(x) ?? RECORD_KIND_LABEL[x.recordKind]}
                    </span>
                    <span className={cn('min-w-0 truncate text-[13px]', here ? 'font-semibold text-ink-1' : 'text-ink-1')}><RichTitle text={x.title} /></span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        {(prev || next) && (
          <nav aria-label="前后的记录" className="grid min-w-0 grid-cols-2 gap-2">
            {prev ? <RecordStep r={prev} dir="prev" /> : <span />}
            {next ? <RecordStep r={next} dir="next" /> : <span />}
          </nav>
        )}
      </div>
    </PageSection>
  );
}

function RecordStep({ r, dir }: { r: HistoryRecord; dir: 'prev' | 'next' }): ReactNode {
  return (
    <Link
      to={entityHref(r.id)}
      className={cn(
        'flex min-h-14 min-w-0 flex-col justify-center gap-0.5 rounded-xl border border-line bg-surface px-3.5 py-2 no-underline transition-colors hover:border-line-strong hover:bg-wash',
        dir === 'next' && 'items-end text-right',
      )}
    >
      <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">
        {dir === 'prev' && <ArrowLeft className="size-3" aria-hidden />}
        {dir === 'prev' ? '上一份' : '下一份'} · {r.day ?? ''}
        {dir === 'next' && <ArrowRight className="size-3" aria-hidden />}
      </span>
      <span className="w-full truncate text-[13px] text-ink-1">{recordShortLabel(r) ?? r.title}</span>
    </Link>
  );
}
