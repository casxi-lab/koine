// Pages of the git kinds: tags and commits. A tag: repository, name, the commit it points at,
// annotated or not, whether the commit is on main, the checkpoints and versions it releases, the
// records that name it and the other tags of the repository. A commit: repository, SHA, time, its
// PR; for casxi-build commits what the merge changed on the status pages; tags at the commit, the
// records that name it (baselines, merges, checkpoint commits) and the task batches that merged it.

import { Copy, ExternalLink, GitCommitHorizontal, Tag as TagIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Checkpoint, Commit, EntityId, HistoryRecord, Tag, Task, Version } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PhaseBadge } from '@/components/PhaseBadge';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { useAtlas } from '@/data';
import { formatTime } from '@/lib/format';
import { RecordChip } from '@/views/task/links';
import { StateChip } from '@/views/asof-ui';
import { ChangesSection, useEvents } from './changes';
import { indexes } from './indexes';
import { MentionsSection } from './Mentions';
import type { NavSection } from './nav';
import { actionBtn, AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell } from './Shell';
import { EntityRows } from './source';
import { CommitLink, Fact, FactGrid, Muted, PageSection, Panel, RepoTag, type FactItem } from './ui';

function FullSha({ sha }: { sha: string }) {
  const [done, setDone] = useState(false);
  return (
    <span className="inline-flex min-w-0 items-center gap-1">
      <span className="min-w-0 break-all font-mono text-[12px] text-ink-1">{sha}</span>
      <Tooltip content={done ? '已复制' : '复制 SHA'}>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(sha).then(() => setDone(true), () => undefined);
            setTimeout(() => setDone(false), 1400);
          }}
          aria-label="复制完整 SHA"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1 max-md:size-10"
        >
          <Copy className="size-3.5" aria-hidden />
        </button>
      </Tooltip>
    </span>
  );
}

const recordsNaming = (records: HistoryRecord[], pred: (r: HistoryRecord) => boolean) =>
  records.filter(pred).sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '')).map(r => r.id);

// ------------------------------------------------------------------------------------------------
// Tag

export function TagPage({ tag: t }: { tag: Tag }) {
  const atlas = useAtlas();
  const commitId = `${t.repo}@${t.sha.slice(0, 7)}`;
  const checkpoints = useMemo(() => (atlas.ofKind('checkpoint') as Checkpoint[]).filter(c => c.tagged?.entity === t.id), [atlas, t.id]);
  const versions = useMemo(() => (atlas.ofKind('version') as Version[]).filter(v => v.tag === t.id), [atlas, t.id]);
  const records = useMemo(
    () => recordsNaming(atlas.ofKind('record') as HistoryRecord[], r => r.tag === `${t.repo}@${t.name}` || r.commit === commitId),
    [atlas, t, commitId],
  );
  const others = useMemo(() => (atlas.ofKind('tag') as Tag[]).filter(x => x.repo === t.repo && x.id !== t.id).map(x => x.id), [atlas, t]);
  const { events, status } = useEvents(t.id, e => e.entity === t.id || (e.kind === 'checkpoint-tagged' && checkpoints.some(c => c.id === e.entity)));
  const items: FactItem[] = [
    { key: 'repo', label: '仓库', value: <RepoTag repo={t.repo} /> },
    { key: 'name', label: '标签名', value: <span className="font-mono">{t.name}</span> },
    { key: 'commit', label: '指向提交', wide: true, value: <span className="inline-flex flex-wrap items-center gap-1.5">{atlas.get(commitId) && <EntityChip id={commitId} size="sm" />}<FullSha sha={t.sha} /></span> },
    { key: 't', label: '时间', value: t.t && <span className="tabular">{formatTime(t.t)}</span> },
    { key: 'kind', label: '类型', value: t.annotated ? '附注标签' : '轻量标签' },
    { key: 'object', label: '标签对象', value: t.object && <span className="font-mono text-[12px]">{t.object}</span> },
    { key: 'main', label: '在 main 上', value: t.onMain === undefined ? undefined : t.onMain ? '是：提交可从读取的 main 到达' : '否：提交不在读取的 main 上' },
  ];
  const sections: NavSection[] = [
    { id: 'facts', label: '标签' },
    ...(checkpoints.length + versions.length > 0 ? [{ id: 'releases', label: '发布', count: checkpoints.length + versions.length }] : []),
    ...(records.length > 0 ? [{ id: 'records', label: '记录', count: records.length }] : []),
    ...(events.length > 0 ? [{ id: 'events', label: '事件', count: events.length }] : []),
    ...(others.length > 0 ? [{ id: 'others', label: '同仓库标签', count: others.length }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={t}
          kicker={`${t.repo} · ${t.name}`}
          chain={[]}
          doc={false}
          actions={
            <a href={t.url} target="_blank" rel="noreferrer" className={actionBtn}>
              <ExternalLink />
              在 GitHub 打开
            </a>
          }
          badges={
            <>
              <RepoTag repo={t.repo} className="h-6 text-xs" />
              <Badge variant="outline">
                <TagIcon aria-hidden />
                {t.annotated ? '附注标签' : '轻量标签'}
              </Badge>
              {t.onMain === false && <Badge variant="dashed">不在 main 上</Badge>}
            </>
          }
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            {t.t && (
              <Fact label="打标">
                <span className="tabular">{formatTime(t.t)}</span>
              </Fact>
            )}
            <Fact label="提交">
              <CommitLink repo={t.repo} sha={t.sha} />
            </Fact>
          </div>
        </EntityHeader>
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <RepoTag repo={t.repo} />
          </AsideBadges>
          {t.t && <AsideRow label="打标">{formatTime(t.t).slice(0, 10)}</AsideRow>}
          <AsideRow label="检查点">{checkpoints.length}</AsideRow>
        </AsideCard>
      }
    >
      <PageSection id="facts" title="标签" description="从组件仓库读到的标签">
        <Panel className="px-4 py-1">
          <FactGrid items={items} />
        </Panel>
      </PageSection>
      {checkpoints.length + versions.length > 0 && (
        <PageSection id="releases" title="发布" count={checkpoints.length + versions.length} description="状态页写明由这个标签发布的检查点与版本">
          <EntityRows
            ids={[...versions.map(v => v.id), ...checkpoints.map(c => c.id)]}
            label="发布"
            badges={e => (e.kind === 'version' ? <PhaseBadge phase={(e as Version).phase} size="sm" /> : null)}
          />
        </PageSection>
      )}
      {records.length > 0 && (
        <PageSection id="records" title="记录" count={records.length} description="写到这个标签或它的提交的历史记录">
          <EntityRows ids={records} label="记录" meta={e => (e as HistoryRecord).day} />
        </PageSection>
      )}
      {status === 'ready' && events.length > 0 && <ChangesSection title="事件" events={events} status={status} description="时间线上与这个标签有关的事件" />}
      {others.length > 0 && (
        <PageSection id="others" title="同仓库标签" count={others.length}>
          <div className="flex flex-wrap gap-1.5">
            {others.map(id => (
              <EntityChip key={id} id={id} size="sm" />
            ))}
          </div>
        </PageSection>
      )}
      <MentionsSection target={t.id} emptyText="没有文档按编号链接这个标签。" />
    </EntityShell>
  );
}

// ------------------------------------------------------------------------------------------------
// Commit

export function CommitPage({ commit: c }: { commit: Commit }) {
  const atlas = useAtlas();
  const build = c.repo === 'casxi-build';
  const ix = indexes(atlas);
  const records = useMemo(() => (ix.recordsByCommit.get(c.id) ?? []).map(r => r.id), [ix, c.id]);
  const tags = useMemo(() => (atlas.ofKind('tag') as Tag[]).filter(t => t.repo === c.repo && t.sha === c.sha).map(t => t.id), [atlas, c]);
  const batches = useMemo(() => {
    const out: { task: EntityId; n: number; kind: string; record: EntityId; day?: string }[] = [];
    for (const t of atlas.ofKind('task') as Task[]) for (const b of t.batches) if (b.merges.includes(c.id)) out.push({ task: t.id, n: b.n, kind: b.kind, record: b.record, day: b.day });
    return out;
  }, [atlas, c.id]);
  const { events, status } = useEvents(c.id, e => e.commit === c.sha && e.kind !== 'component-pr' && e.kind !== 'tag');
  const sections: NavSection[] = [
    { id: 'facts', label: '提交' },
    ...(build ? [{ id: 'events', label: '改变', count: status === 'ready' ? events.length : undefined }] : []),
    ...(batches.length > 0 ? [{ id: 'batches', label: '批次', count: batches.length }] : []),
    ...(records.length > 0 ? [{ id: 'records', label: '记录', count: records.length }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  const items: FactItem[] = [
    { key: 'repo', label: '仓库', value: <RepoTag repo={c.repo} /> },
    { key: 't', label: '时间', value: c.t && <span className="tabular">{formatTime(c.t)}</span> },
    { key: 'sha', label: 'SHA', wide: true, value: <FullSha sha={c.sha} /> },
    { key: 'pr', label: 'PR', value: c.pr && <EntityChip id={c.pr} size="sm" /> },
    { key: 'tags', label: '标签', value: tags.length > 0 && <span className="flex flex-wrap gap-1">{tags.map(t => <EntityChip key={t} id={t} size="sm" showTitle={false} />)}</span> },
  ];
  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={c}
          kicker={
            <span className="inline-flex items-center gap-1.5">
              <GitCommitHorizontal className="size-4 text-ink-3" aria-hidden />
              {c.repo} @ {c.sha.slice(0, 7)}
            </span>
          }
          chain={[]}
          doc={false}
          actions={
            <a href={c.url} target="_blank" rel="noreferrer" className={actionBtn}>
              <ExternalLink />
              在 GitHub 打开
            </a>
          }
          badges={
            <>
              <RepoTag repo={c.repo} className="h-6 text-xs" />
              {tags.map(t => (
                <EntityChip key={t} id={t} showTitle={false} />
              ))}
            </>
          }
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            {c.t && (
              <Fact label="时间">
                <span className="tabular">{formatTime(c.t)}</span>
              </Fact>
            )}
            {c.pr && (
              <Fact label="PR">
                <EntityChip id={c.pr} size="sm" />
              </Fact>
            )}
          </div>
        </EntityHeader>
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <RepoTag repo={c.repo} />
          </AsideBadges>
          {c.t && <AsideRow label="时间">{formatTime(c.t).slice(0, 10)}</AsideRow>}
          <AsideRow label="记录">{records.length}</AsideRow>
        </AsideCard>
      }
    >
      <PageSection id="facts" title="提交" description={build ? 'casxi-build 首父提交' : '组件仓库中被记录或检查点点名的提交'}>
        <Panel className="px-4 py-1">
          <FactGrid items={items} />
        </Panel>
      </PageSection>
      {build && (
        <ChangesSection
          events={events}
          status={status}
          title="这次提交改变了什么"
          description="提交后状态页、计划、ADR 与记录目录的变化"
          empty="这次提交没有改变登记的状态、任务或文档。"
        />
      )}
      {batches.length > 0 && (
        <PageSection id="batches" title="批次" count={batches.length} description="把这次合并列入本批的任务批次">
          <ul className="overflow-hidden rounded-xl border border-line bg-surface">
            {batches.map(b => (
              <li key={`${b.task}-${b.n}`} className="flex min-h-11 min-w-0 flex-wrap items-center gap-2 border-b border-line px-3.5 py-2 last:border-b-0 md:px-4">
                <StateChip id={b.task} size="sm" statusIcon />
                <Badge size="sm" variant="muted">{b.kind === 'close' ? '关闭批' : `批 ${b.n}`}</Badge>
                <span className="ml-auto flex items-center gap-2">
                  {b.day && <span className="tabular text-xs text-ink-3">{b.day}</span>}
                  <RecordChip id={b.record} />
                </span>
              </li>
            ))}
          </ul>
        </PageSection>
      )}
      {records.length > 0 && (
        <PageSection id="records" title="记录" count={records.length} description="把这次提交写作合并、基线或检查点提交的历史记录">
          <EntityRows ids={records} label="记录" meta={e => (e as HistoryRecord).day} />
        </PageSection>
      )}
      {records.length === 0 && batches.length === 0 && !build && <Muted>没有记录或批次点名这次提交。</Muted>}
      <MentionsSection target={c.id} emptyText="没有文档按编号链接这次提交。" />
    </EntityShell>
  );
}
