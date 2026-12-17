// The PR page (/e/casxi-build#295, /e/krepi#2): repository, number, title, branch, merge time and
// commit; for casxi-build PRs the files it changed (grouped by area, each file opening its in-site
// document, also when the file has since moved to the archive directory; 新增 when the file entered
// the bundle with this PR) and what the merge changed on the status pages (task and register
// events); the tasks and records it belongs to; for component PRs the task batches that list it;
// and who mentions it. "在 GitHub 打开" goes to the PR itself.

import { ExternalLink, GitBranch, GitMerge } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { EntityId, PullRequest, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { MERGED_AT_NOTE } from '@/lib/labels';
import { pathUrl } from '@/lib/github';
import { workOf } from '@/lib/entity';
import { RecordChip } from '@/views/task/links';
import { useParamState } from '@/views/task/url-state';
import { StateChip } from '@/views/asof-ui';
import { ChangesSection, useEvents } from './changes';
import { changedFiles, type ChangedFile } from './indexes';
import { MentionsSection } from './Mentions';
import type { NavSection } from './nav';
import { actionBtn, AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell } from './Shell';
import { EntityRows } from './source';
import { BreakPath, CommitLink, Fact, Muted, PageSection, RepoTag } from './ui';
import { VirtualRows } from './VirtualRows';

const TITLE_FROM: Record<string, string> = {
  body: '标题取自合并说明的第一行',
  subject: '标题取自压缩合并的提交标题',
  'branch-commit': '合并说明为空：标题取自分支上最早的提交',
  branch: '标题取自分支名',
};

export function PrHeaderFacts({ pr }: { pr: PullRequest }) {
  const atlas = useAtlas();
  const commitId = pr.mergeCommit ? `${pr.repo}@${pr.mergeCommit.slice(0, 7)}` : undefined;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
      {pr.mergedAt && (
        <Fact label={<Tooltip content={MERGED_AT_NOTE}><span>合并提交时刻</span></Tooltip>}>
          <span className="tabular">{formatTime(pr.mergedAt)}</span>
        </Fact>
      )}
      {pr.mergeCommit && (
        <Fact label="合并提交">
          {commitId && atlas.get(commitId) ? (
            <span className="inline-flex items-center gap-1">
              <EntityChip id={commitId} size="sm" showTitle={false} />
              <CommitLink repo={pr.repo} sha={pr.mergeCommit} />
            </span>
          ) : (
            <CommitLink repo={pr.repo} sha={pr.mergeCommit} />
          )}
        </Fact>
      )}
      {pr.branch && (
        <Fact label="分支">
          <span className="inline-flex min-w-0 items-center gap-1 font-mono text-[12px] [overflow-wrap:anywhere]">
            <GitBranch className="size-3.5 shrink-0 text-ink-3" aria-hidden />
            {pr.branch}
          </span>
        </Fact>
      )}
    </div>
  );
}

export function PrPage({ pr }: { pr: PullRequest }) {
  const atlas = useAtlas();
  const build = pr.repo === 'casxi-build';
  const files = pr.files ?? [];
  const { events, status } = useEvents(pr.id, e => e.pr === pr.id && !(e.kind === 'component-pr' && e.entity === pr.id));
  const batches = useMemo(() => batchesWith(atlas.ofKind('task') as Task[], pr.id), [atlas, pr.id]);
  const sections: NavSection[] = [
    ...(build ? [{ id: 'files', label: '文件', count: files.length }] : []),
    ...(build || events.length > 0 ? [{ id: 'events', label: '改变', count: status === 'ready' ? events.length : undefined }] : []),
    ...(pr.tasks.length > 0 ? [{ id: 'tasks', label: '任务', count: pr.tasks.length }] : []),
    ...(batches.length > 0 ? [{ id: 'batches', label: '批次', count: batches.length }] : []),
    ...(pr.records.length > 0 ? [{ id: 'records', label: build ? '加入的记录' : '提到它的记录', count: pr.records.length }] : []),
    { id: 'mentions', label: '被提及' },
  ];

  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={pr}
          kicker={`${pr.repo} #${pr.number}`}
          chain={[]}
          doc={false}
          actions={
            <a href={pr.url} target="_blank" rel="noreferrer" className={actionBtn}>
              <ExternalLink />
              在 GitHub 打开
            </a>
          }
          badges={
            <>
              <RepoTag repo={pr.repo} className="h-6 text-xs" />
              {pr.mergedAt ? (
                <Badge variant="outline" className="text-ink-1">
                  <GitMerge aria-hidden className="text-ink-3" />
                  已合并
                </Badge>
              ) : (
                <Badge variant="dashed">未读到合并时间</Badge>
              )}
              {pr.titleFrom && pr.titleFrom !== 'body' && (
                <Tooltip content={TITLE_FROM[pr.titleFrom]}>
                  <Badge variant="dashed">标题来源：{pr.titleFrom === 'subject' ? '提交标题' : pr.titleFrom === 'branch' ? '分支名' : '分支提交'}</Badge>
                </Tooltip>
              )}
            </>
          }
        >
          <PrHeaderFacts pr={pr} />
        </EntityHeader>
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <RepoTag repo={pr.repo} />
          </AsideBadges>
          {pr.mergedAt && <AsideRow label="合并">{formatTime(pr.mergedAt).slice(0, 10)}</AsideRow>}
          {build && <AsideRow label="文件">{files.length}</AsideRow>}
          {status === 'ready' && events.length > 0 && <AsideRow label="改变">{events.length}</AsideRow>}
          <AsideRow label="任务">{pr.tasks.length}</AsideRow>
        </AsideCard>
      }
    >
      {build && <FilesSection pr={pr} />}
      {(build || events.length > 0) && (
        <ChangesSection
          events={events}
          status={status}
          description={build ? '合并后状态页、计划、ADR 与记录目录的变化（按首父提交重建）' : '这次合并在 casxi-build 时间线上的事件'}
        />
      )}
      {pr.tasks.length > 0 && (
        <PageSection id="tasks" title="任务" count={pr.tasks.length} description="由分支名、标题或记录认定的任务（当前状态）">
          <EntityRows
            ids={pr.tasks}
            label="任务"
            badges={e => {
              const w = workOf(e);
              return w ? <StatusBadge work={w} size="sm" /> : null;
            }}
          />
        </PageSection>
      )}
      {batches.length > 0 && (
        <PageSection id="batches" title="批次" count={batches.length} description="把这个 PR 列为本批实现 PR 的任务批次">
          <ul className="overflow-hidden rounded-xl border border-line bg-surface">
            {batches.map(b => (
              <li key={`${b.task}-${b.n}`} className="flex min-h-11 min-w-0 flex-wrap items-center gap-2 border-b border-line px-3.5 py-2 last:border-b-0 md:px-4">
                <StateChip id={b.task} size="sm" statusIcon />
                <Badge size="sm" variant="muted">{b.kind === 'close' ? '关闭批' : `批 ${b.n}`}</Badge>
                {b.checked.length > 0 && <span className="text-xs text-ink-2">勾选 {b.checked.join('、')}</span>}
                <span className="ml-auto flex items-center gap-2">
                  {b.day && <span className="tabular text-xs text-ink-3">{b.day}</span>}
                  <RecordChip id={b.record} />
                </span>
              </li>
            ))}
          </ul>
        </PageSection>
      )}
      {pr.records.length > 0 && (
        <PageSection
          id="records"
          title={build ? '加入的记录' : '提到它的记录'}
          count={pr.records.length}
          description={build ? '这个 PR 加入 progress/history 的记录' : '写到这个 PR 的历史记录'}
        >
          <EntityRows ids={pr.records} label="记录" meta={e => ('day' in e && typeof e.day === 'string' ? e.day : undefined)} />
        </PageSection>
      )}
      <MentionsSection target={pr.id} />
    </EntityShell>
  );
}

interface BatchRef { task: EntityId; n: number; kind: string; day?: string; record: EntityId; checked: string[] }

function batchesWith(tasks: Task[], pr: EntityId): BatchRef[] {
  const out: BatchRef[] = [];
  for (const t of tasks) for (const b of t.batches) if (b.prs.includes(pr)) out.push({ task: t.id, n: b.n, kind: b.kind, day: b.day, record: b.record, checked: b.checked });
  return out.sort((a, b) => (a.day ?? '').localeCompare(b.day ?? ''));
}

// ------------------------------------------------------------------------------------------------
// Files

/** Area of a casxi-build path: the directory that says what the file is. */
function areaOf(path: string): string {
  const parts = path.split('/');
  if (parts.length === 1) return '（根目录）';
  if (parts[0] === 'progress' && parts[1] === 'history' && parts.length > 3) return `progress/history/${parts[2]}`;
  if (parts[0] === 'docs' && parts.length > 2) return `docs/${parts[1]}`;
  return parts.slice(0, -1).join('/');
}

function FilesSection({ pr }: { pr: PullRequest }) {
  const atlas = useAtlas();
  const files = pr.files ?? [];
  const rows = useMemo(() => changedFiles(atlas, pr), [atlas, pr]);
  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of files) m.set(areaOf(f), (m.get(areaOf(f)) ?? 0) + 1);
    return [...m.entries()].map(([a, n]) => ({ a, n })).sort((x, y) => y.n - x.n || x.a.localeCompare(y.a));
  }, [files]);
  const [area, setArea] = useParamState<string>('dir', 'all', ['all', ...areas.map(x => x.a)]);
  const shown = area === 'all' ? rows : rows.filter(f => areaOf(f.path) === area);
  const max = Math.max(1, ...areas.map(x => x.n));

  return (
    <PageSection id="files" title="文件" count={files.length} description="这个 PR 改动的 casxi-build 文件；有页面的文件在站内打开">
      {files.length === 0 ? (
        <Muted>没有读到改动的文件。</Muted>
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          {areas.length > 1 && (
            <div className="rounded-xl border border-line bg-surface px-3.5 py-3 md:px-4">
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-ink-2">按目录</span>
                <span className="text-[11px] text-ink-3">点一行只看该目录的文件</span>
              </div>
              <ul className="flex flex-col gap-0.5">
                {areas.map(x => {
                  const on = area === x.a;
                  return (
                    <li key={x.a}>
                      <Tooltip content={`${x.n} 个文件在 ${x.a}`}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => setArea(on ? 'all' : x.a)}
                          className={cn(
                            'grid w-full min-w-0 grid-cols-[minmax(0,15rem)_minmax(0,1fr)] items-center gap-3 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-wash max-md:min-h-11 max-sm:grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)]',
                            on && 'bg-wash-strong ring-1 ring-ink-1/40',
                          )}
                        >
                          <span className="truncate font-mono text-[12px] text-ink-1">{x.a}</span>
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="h-2 rounded-r-[4px]" style={{ width: `${(x.n / max) * 100}%`, minWidth: 4, background: 'var(--ink-2)' }} aria-hidden />
                            <span className="tabular shrink-0 text-xs text-ink-1">{x.n}</span>
                          </span>
                        </button>
                      </Tooltip>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <VirtualRows
              items={shown}
              getKey={f => f.path}
              estimate={44}
              threshold={40}
              maxHeight="30rem"
              label="改动的文件"
              className="divide-y divide-line"
              render={f => <FileRow file={f} pr={pr} />}
            />
          </div>
        </div>
      )}
    </PageSection>
  );
}

function FileRow({ file, pr }: { file: ChangedFile; pr: PullRequest }) {
  const atlas = useAtlas();
  const { path, entity: e, doc, added } = file;
  const gh = pathUrl('casxi-build', pr.mergeCommit, path, atlas.repos);
  return (
    <div className="flex min-h-11 min-w-0 items-center gap-2.5 px-3.5 py-2 md:min-h-10 md:px-4">
      <span className={cn('w-9 shrink-0 text-[11px]', added ? 'font-medium text-ink-1' : 'text-ink-3')}>{added ? '新增' : doc ? '修改' : ''}</span>
      <span className="min-w-0 flex-1 font-mono text-[12px] [overflow-wrap:anywhere]">
        {doc ? (
          <>
            <Link to={entityHref((e ?? doc).id)} className="text-ink-1 underline decoration-line-strong underline-offset-2 hover:decoration-ink-1">
              <BreakPath path={path} />
            </Link>
            {(e ?? doc).title && !path.endsWith(`${(e ?? doc).title}.md`) && (
              <span className="ml-2 font-sans text-[12.5px] text-ink-3">{(e ?? doc).title}</span>
            )}
          </>
        ) : (
          <span className="text-ink-2">
            <BreakPath path={path} />
          </span>
        )}
      </span>
      {e && e.kind !== 'doc' && <EntityChip id={e.id} size="sm" showTitle={false} className="max-sm:hidden" />}
      <a href={gh} target="_blank" rel="noreferrer" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1 max-md:size-10" aria-label={`在 GitHub 打开 ${path}（合并时）`} title="GitHub（合并提交）">
        <ExternalLink className="size-3.5" />
      </a>
    </div>
  );
}
