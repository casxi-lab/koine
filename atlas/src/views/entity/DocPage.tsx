// The document page (/e/<path>): header with kind, project, path, size and the PRs that created
// and last changed it; the versions it plans or reports; the entities it defines (a plan → its
// milestones, tasks, criteria; a status page → its findings and owner decisions), filterable by
// kind (?def=); the rendered document with its table of contents; the PRs that changed the file
// (a file moved to the archive directory: also those that changed it at its original path); and who
// mentions it.

import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { Doc, Entity, EntityKind, PullRequest, Version } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { Badge } from '@/components/ui/badge';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { formatBytes, formatTime, plainTitle } from '@/lib/format';
import { DOC_KIND_LABEL, FINDING_STATE_LABEL, KIND_LABEL, KIND_ORDER } from '@/lib/labels';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { DocBody, docHeadings } from './DocBody';
import { indexes } from './indexes';
import { PROPOSAL_FAMILY_LABEL } from './labels';
import { MentionsSection } from './Mentions';
import type { NavSection } from './nav';
import { EntityLine } from './rows';
import { AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell, JumpButton } from './Shell';
import { BreakPath, ChipRow, Fact, Muted, PageSection, Panel, Stamp } from './ui';
import { VirtualRows } from './VirtualRows';

export function DocPage({ doc }: { doc: Doc }) {
  const atlas = useAtlas();
  const ix = indexes(atlas);
  // Rows read at the document's current commit first (their lines point into the text below), then
  // rows that have since left the document (read at an older commit; no line link).
  const defined = useMemo(() => {
    const all = ix.definedIn.get(doc.path) ?? [];
    const current = (e: Entity) => !doc.src?.sha || e.src?.sha === doc.src.sha;
    return [...all.filter(current), ...all.filter(e => !current(e)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))];
  }, [ix, doc]);
  const prs = ix.prsByDoc.get(doc.id) ?? [];
  const versions = ix.versionsByDoc.get(doc.id) ?? [];
  const sections: NavSection[] = [
    ...(defined.length > 0 ? [{ id: 'defines', label: '定义的实体', count: defined.length }] : []),
    { id: 'source', label: '正文', children: docHeadings(doc) },
    ...(prs.length > 0 ? [{ id: 'changes', label: '修改历史', count: prs.length }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  return (
    <EntityShell
      sections={sections}
      header={<DocHeader doc={doc} versions={versions} />}
      aside={
        <AsideCard>
          <AsideBadges>
            <Badge size="sm" variant="muted">{DOC_KIND_LABEL[doc.docKind] ?? doc.docKind}</Badge>
          </AsideBadges>
          <AsideRow label="大小">{formatBytes(doc.bytes)}</AsideRow>
          <AsideRow label="标题">{doc.headings.length}</AsideRow>
          {prs.length > 0 && <AsideRow label="修改">{prs.length} 个 PR</AsideRow>}
        </AsideCard>
      }
    >
      {defined.length > 0 && <DefinesSection doc={doc} entities={defined} />}
      <DocBody entity={doc} doc={doc} title="正文" />
      {prs.length > 0 && <ChangesSection prs={prs} />}
      <MentionsSection target={doc.id} />
    </EntityShell>
  );
}

function DocHeader({ doc, versions }: { doc: Doc; versions: Version[] }) {
  const p = doc.proposal;
  return (
    <EntityHeader
      entity={doc}
      kind="doc"
      chain={[]}
      doc={false}
      actions={<JumpButton to="source" label="正文" />}
      badges={
        <>
          <Badge variant="muted">{DOC_KIND_LABEL[doc.docKind] ?? doc.docKind}</Badge>
          {p && <Badge variant="outline">{PROPOSAL_FAMILY_LABEL[p.family] ?? p.family}{p.id ? ` · ${p.id}` : ''}{p.version ? ` v${p.version}` : ''}</Badge>}
          <Badge variant="outline">{formatBytes(doc.bytes)}</Badge>
          {doc.frontMatter && <Badge variant="solid">有元数据</Badge>}
        </>
      }
      lead={
        <span className="font-mono text-xs text-ink-3">
          <BreakPath path={doc.path} />
        </span>
      }
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        {doc.created && (
          <Fact label="创建">
            <Stamp t={doc.created.t} pr={doc.created.pr} />
          </Fact>
        )}
        {doc.lastChanged && doc.lastChanged.commit !== doc.created?.commit && (
          <Fact label="最近修改">
            <Stamp t={doc.lastChanged.t} pr={doc.lastChanged.pr} />
          </Fact>
        )}
        {p && (p.task || p.tasks.length > 0) && (
          <Fact label="提案的任务">
            <ChipRow ids={[...(p.task ? [p.task] : []), ...p.tasks]} max={8} />
          </Fact>
        )}
        {p?.decidedBy && p.decidedBy.length > 0 && (
          <Fact label="被采纳于">
            <ChipRow ids={p.decidedBy} showTitle={false} />
          </Fact>
        )}
      </div>
      {versions.length > 0 && (
        <div className="flex min-w-0 flex-wrap gap-2">
          {versions.map(v => (
            <Panel key={v.id} className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
              <span className="shrink-0 whitespace-nowrap text-xs text-ink-3">{v.plan === doc.id ? '阶段计划' : '状态页'}</span>
              <EntityChip id={v.id} size="sm" className="shrink-0" />
              <PhaseBadge phase={v.phase} size="sm" />
              {v.counts && <ProgressBar counts={v.counts} size="sm" className="w-32" />}
            </Panel>
          ))}
        </div>
      )}
    </EntityHeader>
  );
}

// ------------------------------------------------------------------------------------------------
// 定义的实体

function DefinesSection({ doc, entities }: { doc: Doc; entities: Entity[] }) {
  const [params, setParams] = useSearchParams();
  const byKind = useMemo(() => {
    const m = new Map<EntityKind, Entity[]>();
    for (const e of entities) (m.get(e.kind) ?? m.set(e.kind, []).get(e.kind)!).push(e);
    return [...m.entries()].sort((a, b) => KIND_ORDER.indexOf(a[0]) - KIND_ORDER.indexOf(b[0]));
  }, [entities]);
  const want = params.get('def') as EntityKind | null;
  const kind = byKind.find(([k]) => k === want)?.[0] ?? byKind[0][0];
  const list = byKind.find(([k]) => k === kind)?.[1] ?? [];
  const setKind = (k: EntityKind) => {
    const next = new URLSearchParams(params);
    next.set('def', k);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return (
    <PageSection id="defines" title="定义的实体" count={entities.length} description="这份文档里有行号的条目：点行号在下方正文中高亮">
      <div className="mb-2 flex flex-wrap gap-1.5" role="tablist" aria-label="按类型">
        {byKind.map(([k, es]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={k === kind}
            onClick={() => setKind(k)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors max-md:h-11',
              k === kind ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
            )}
          >
            {KIND_LABEL[k]}
            <span className={cn('tabular', k === kind ? 'text-surface/75' : 'text-ink-3')}>{es.length}</span>
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-surface" role="tabpanel" aria-label={KIND_LABEL[kind]}>
        <VirtualRows
          items={list}
          getKey={e => e.id}
          estimate={44}
          maxHeight="26rem"
          threshold={30}
          label={`${KIND_LABEL[kind]}列表`}
          className="divide-y divide-line"
          render={e => {
            const gone = !!doc.src?.sha && e.src?.sha !== doc.src.sha;
            return (
              <EntityLine
                entity={e}
                lineDoc={gone ? undefined : doc.id}
                badges={<DefBadges e={e} />}
                meta={gone ? <span title={`最后读到于 ${e.src?.sha.slice(0, 7)}`}>已不在文中</span> : undefined}
                className={gone ? 'opacity-75' : undefined}
              />
            );
          }}
        />
      </div>
    </PageSection>
  );
}

function DefBadges({ e }: { e: Entity }) {
  if (e.kind === 'finding') return <Badge size="sm" variant={e.present ? 'outline' : 'dashed'}>{FINDING_STATE_LABEL[e.state]}</Badge>;
  if (e.kind === 'owner-decision') return <Badge size="sm" variant={e.state === 'open' ? 'outline' : 'muted'}>{e.state === 'open' ? '待决定' : '已决定'}</Badge>;
  if (e.kind === 'criterion') return <StateChip id={e.task} size="sm" showTitle={false} statusIcon />;
  if (e.kind === 'task') return <span className="font-mono text-[11px] text-ink-3">{e.budget.size ?? ''}</span>;
  if (e.kind === 'version') return <PhaseBadge phase={e.phase} size="sm" />;
  return null;
}

// ------------------------------------------------------------------------------------------------
// 修改历史

function ChangesSection({ prs }: { prs: PullRequest[] }) {
  const newest = [...prs].reverse();
  return (
    <PageSection id="changes" title="修改历史" count={prs.length} description="修改过这份文件的 casxi-build PR（新的在上）">
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <VirtualRows
          items={newest}
          getKey={p => p.id}
          estimate={48}
          threshold={25}
          maxHeight="24rem"
          label="修改历史"
          className="divide-y divide-line"
          render={p => (
            <div className="flex min-h-11 min-w-0 items-center gap-3 px-3.5 py-2 md:px-4">
              <span className="tabular w-[8.5rem] shrink-0 text-xs text-ink-3 max-sm:w-[5.5rem]">{p.mergedAt ? formatTime(p.mergedAt) : '—'}</span>
              <EntityChip id={p.id} size="sm" showTitle={false} />
              <span className="min-w-0 flex-1 truncate text-[13px] text-ink-1" title={plainTitle(p.title)}><RichTitle text={p.title} /></span>
            </div>
          )}
        />
      </div>
      {prs.length === 0 && <Muted>没有读到修改这份文件的 PR。</Muted>}
    </PageSection>
  );
}
