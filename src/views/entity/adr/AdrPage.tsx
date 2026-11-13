// The ADR page (/e/ADR-NNNN): header (number, title, date, status, projects, the PR that added it
// and the PRs that amended it), then 决策, 关系 (graph + typed lists), 交付与依据, 后续变更, 文件历史,
// 被引用 (who cites it and which decision) and the full document with its table of contents.

import {
  ArrowRight, Archive, CalendarDays, Check, CircleDashed, CornerUpRight, FileCode2, Quote, Replace, type LucideIcon,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { Adr, EntityId } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { Badge } from '@/components/ui/badge';
import { entityHref, useAtlas, useTimeline } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { ADR_STATUS_LABEL } from '@/lib/labels';
import { commitUrl, pathUrl } from '@/lib/github';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { DocBody, docHeadings } from '../DocBody';
import { Lifecycle, type LifeStep } from '../Lifecycle';
import { MentionsSection } from '../Mentions';
import type { MentionGroup } from '../citations';
import type { NavSection } from '../nav';
import { concludedOwnerDecisions, type ConcludedOd } from '../related';
import { AsideBadges, AsideCard, AsideRow, EntityShell, EntityHeader, JumpButton } from '../Shell';
import { ChipRow, Clamp, Fact, FactGrid, Muted, PageSection, Panel, RepoTag, SubHead, type FactItem } from '../ui';
import { DecisionsSection, type CiteCounts } from './Decisions';
import { RelationsSection } from './Relations';

const STATUS_ICON: Record<Adr['status'], LucideIcon> = {
  accepted: Check,
  proposed: CircleDashed,
  superseded: Archive,
  'partially-superseded': Replace,
  redirect: CornerUpRight,
};

export function AdrStatusBadge({ adr, size = 'md' }: { adr: Adr; size?: 'sm' | 'md' }) {
  const Icon = STATUS_ICON[adr.status] ?? Check;
  return (
    <Badge
      size={size}
      variant={adr.status === 'accepted' ? 'outline' : 'dashed'}
      className={cn('text-ink-1', adr.status === 'accepted' && 'border-good/40')}
      title={`${ADR_STATUS_LABEL[adr.status]}${adr.statusHead ? `（状态写作“${adr.statusHead}”）` : ''}`}
    >
      <Icon aria-hidden style={{ color: adr.status === 'accepted' ? 'var(--st-good)' : 'var(--ink-3)' }} strokeWidth={2.5} />
      {adrStatusText(adr)}
    </Badge>
  );
}

/** The status as casxi-build writes it ("已采纳", "采纳设计"); English or long heads fall back to the label. */
export function adrStatusText(adr: Adr): string {
  const head = adr.statusHead?.trim();
  if (head && /[\u4e00-\u9fff]/.test(head) && head.length <= 6 && adr.status !== 'redirect') return head;
  return adr.status === 'accepted' ? '已采纳' : ADR_STATUS_LABEL[adr.status];
}

export const adrNumber = (a: Adr) => `ADR-${String(a.number).padStart(4, '0')}`;

export function AdrPage({ adr }: { adr: Adr }) {
  const atlas = useAtlas();
  const doc = atlas.docFor(adr.id);
  const [citeCounts, setCiteCounts] = useState<CiteCounts | undefined>(undefined);
  const onEnriched = useCallback((groups: MentionGroup[]) => {
    const m = new Map<EntityId, Set<EntityId>>();
    for (const g of groups) for (const l of g.lines) for (const d of l.decisions) (m.get(d) ?? m.set(d, new Set()).get(d)!).add(g.from);
    setCiteCounts(new Map([...m.entries()].map(([k, v]) => [k, v.size])));
  }, []);

  const concluded = useMemo(() => concludedOwnerDecisions(atlas, adr), [atlas, adr]);
  if (adr.status === 'redirect') return <RedirectAdr adr={adr} />;

  const links = adr.delivers.length + concluded.length + adr.basis.length + (adr.basisDocs?.length ?? 0) + (adr.ownerDecisions?.length ?? 0)
    + (adr.baselines?.length ?? 0) + (adr.processRecords?.length ?? 0) + (adr.authorities?.length ?? 0) + (adr.basisAdrs?.length ?? 0);
  const later = adr.laterChangeEntries?.length ?? 0;
  const sections: NavSection[] = [
    { id: 'decisions', label: '决策', count: adr.decisions.length },
    { id: 'relations', label: '关系', count: adr.relations.length + adr.inbound.length },
    ...(links > 0 ? [{ id: 'links', label: '交付与依据', count: links }] : []),
    ...(later > 0 || adr.laterChanges ? [{ id: 'later', label: '后续变更', count: later || undefined }] : []),
    { id: 'history', label: '文件历史', count: 1 + adr.amendedBy.length },
    { id: 'mentions', label: '被引用' },
    ...(doc ? [{ id: 'source', label: '原文', children: docHeadings(doc) }] : []),
  ];

  return (
    <EntityShell
      sections={sections}
      header={<AdrHeader adr={adr} />}
      aside={
        <AsideCard>
          <AsideBadges>
            <AdrStatusBadge adr={adr} size="sm" />
          </AsideBadges>
          {adr.day && <AsideRow label="日期">{adr.day}</AsideRow>}
          <AsideRow label="决策">{adr.decisions.length}</AsideRow>
          <AsideRow label="关系">
            出 {adr.relations.length} · 入 {adr.inbound.length}
          </AsideRow>
          {adr.pr && (
            <AsideRow label="添加">
              <EntityChip id={adr.pr} size="sm" showTitle={false} />
            </AsideRow>
          )}
        </AsideCard>
      }
    >
      <DecisionsSection adr={adr} citeCounts={citeCounts} />
      <RelationsSection adr={adr} />
      {links > 0 && <LinksSection adr={adr} concluded={concluded} />}
      {(later > 0 || adr.laterChanges) && <LaterSection adr={adr} />}
      <HistorySection adr={adr} />
      <MentionsSection
        target={adr.id}
        title="被引用"
        description="提及本 ADR 的文档、记录与 ADR；读取正文后标出每处引用的决策"
        decisionBars
        onEnriched={onEnriched}
      />
      {doc && <DocBody entity={adr} doc={doc} />}
    </EntityShell>
  );
}

function AdrHeader({ adr }: { adr: Adr }) {
  const days = adr.decidedDays && adr.decidedDays.from !== adr.day ? adr.decidedDays : undefined;
  return (
    <EntityHeader
      entity={adr}
      projects={adr.projects}
      kicker={adrNumber(adr)}
      chain={[]}
      doc={false}
      actions={<JumpButton to="source" label="原文" />}
      badges={
        <>
          <AdrStatusBadge adr={adr} />
          {adr.day && (
            <Badge variant="outline" title={adr.dateText ? `日期：${adr.dateText.replace(/\s+/g, ' ')}` : undefined}>
              <CalendarDays aria-hidden />
              {adr.day}
            </Badge>
          )}
          {days && (
            <Badge variant="muted">
              决定于 {days.from}
              {days.to !== days.from ? `–${days.to}` : ''}
            </Badge>
          )}
          <Badge variant="muted">{adr.decisions.length} 条决策</Badge>
          <Badge variant={adr.fromFrontMatter ? 'solid' : 'dashed'} title={adr.fromFrontMatter ? '关系与字段读自文件的元数据' : '关系与字段由正文解析'}>
            <FileCode2 aria-hidden />
            {adr.fromFrontMatter ? '元数据' : '由正文解析'}
          </Badge>
        </>
      }
      lead={
        adr.statusText && (
          <Clamp lines={3} contentClassName="text-[13px] leading-relaxed text-ink-2">
            <span className="mr-1.5 text-xs text-ink-3">状态</span>
            <MarkdownView text={adr.statusText} inline docPath={adr.path} />
          </Clamp>
        )
      }
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        {adr.pr && (
          <Fact label="添加">
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <EntityChip id={adr.pr} size="sm" />
              {adr.created && <span className="tabular text-ink-3">{formatTime(adr.created.t)}</span>}
            </span>
          </Fact>
        )}
        {adr.amendedBy.length > 0 && (
          <Fact label="修改">
            <ChipRow ids={adr.amendedBy} showTitle={false} />
          </Fact>
        )}
      </div>
    </EntityHeader>
  );
}

// ------------------------------------------------------------------------------------------------
// 交付与依据

function LinksSection({ adr, concluded }: { adr: Adr; concluded: ConcludedOd[] }) {
  const atlas = useAtlas();
  const byTask = useMemo(() => {
    const m = new Map<EntityId, EntityId[]>();
    for (const c of adr.delivers) {
      const t = atlas.getAs(c, 'criterion')?.task ?? c.split('#')[0];
      (m.get(t) ?? m.set(t, []).get(t)!).push(c);
    }
    return [...m.entries()];
  }, [atlas, adr.delivers]);
  const records = adr.basis.filter(id => atlas.get(id)?.kind === 'record');
  const proposals = adr.basis.filter(id => atlas.get(id)?.kind !== 'record');
  const docs = (adr.basisDocs ?? []).filter(p => !adr.basis.some(b => atlas.docFor(b)?.path === p));

  const items: FactItem[] = [
    {
      key: 'delivers', label: '交付判据', wide: true,
      value: byTask.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {byTask.map(([t, cs]) => (
            <li key={t} className="flex min-w-0 flex-wrap items-center gap-1.5">
              <StateChip id={t} size="sm" statusIcon />
              <ArrowRight className="size-3 text-ink-3" aria-hidden />
              {cs.map(c => {
                const crit = atlas.getAs(c, 'criterion');
                return (
                  <EntityChip key={c} id={c} size="sm" showTitle={false} label={<CritLabel k={crit?.key ?? c.split('#')[1]} checked={!!crit?.checked} />} />
                );
              })}
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: 'concludes', label: '结案的待决事项', wide: true,
      hint: '本 ADR 写明结案的，以及待负责人决定登记记为由本 ADR 决定的',
      value: concluded.length > 0 && (
        <ul className="flex flex-col gap-1" data-testid="adr-concluded-ods">
          {concluded.map(({ od, via }) => (
            <li key={od.id} className="flex min-w-0 flex-wrap items-center gap-1.5" data-od={od.id} data-via={via.join(' ')}>
              <EntityChip id={od.id} size="sm" showTitle={false} />
              <span className="min-w-0 text-[13px] text-ink-2">{od.title !== od.id ? <RichTitle text={od.title} /> : ''}</span>
              <Badge size="sm" variant={od.state === 'open' ? 'outline' : 'muted'}>{od.state === 'open' ? '待决定' : '已决定'}</Badge>
              {!via.includes('concludes') && (
                <span className="text-[11px] text-ink-3" title="ADR 正文没有写明结案；待负责人决定的登记记为由本 ADR 决定">
                  据待决登记
                </span>
              )}
            </li>
          ))}
        </ul>
      ),
    },
    { key: 'records', label: '依据的记录', wide: true, value: records.length > 0 && <ChipRow ids={records} /> },
    { key: 'proposals', label: '依据的提案', wide: true, value: proposals.length > 0 && <ChipRow ids={proposals} /> },
    { key: 'basisAdrs', label: '依据的 ADR', value: (adr.basisAdrs?.length ?? 0) > 0 && <ChipRow ids={adr.basisAdrs!} /> },
    {
      key: 'docs', label: '依据的文档', wide: true,
      value: docs.length > 0 && (
        <span className="flex flex-wrap gap-1.5">
          {docs.map(p => {
            const d = atlas.docByPath.get(p) ?? atlas.entityByPath.get(p);
            return d ? (
              <EntityChip key={p} id={d.id} size="sm" />
            ) : (
              <a key={p} href={pathUrl('casxi-build', adr.src?.sha, p, atlas.repos, p.endsWith('/'))} target="_blank" rel="noreferrer" className="font-mono text-xs text-ink-2 underline decoration-line-strong underline-offset-2">
                {p}
              </a>
            );
          })}
        </span>
      ),
    },
    { key: 'process', label: '过程记录', wide: true, value: (adr.processRecords?.length ?? 0) > 0 && <ChipRow ids={adr.processRecords!} /> },
    {
      key: 'authorities', label: '以之为准', wide: true, hint: '“状态”一条写明以这些计划或状态页为准',
      value: (adr.authorities?.length ?? 0) > 0 && (
        <span className="flex flex-wrap gap-1.5">
          {adr.authorities!.map((a, i) => {
            const d = atlas.docByPath.get(a.path);
            return d ? (
              <EntityLink key={i} id={d.id} href={a.anchor ? { anchor: a.anchor } : undefined} className="text-[13px]">
                <RichTitle text={d.title} />
                {a.anchor ? ` § ${a.anchor}` : ''}
              </EntityLink>
            ) : (
              <span key={i} className="font-mono text-xs">{a.path}</span>
            );
          })}
        </span>
      ),
    },
    {
      key: 'baselines', label: '基线', wide: true,
      value: (adr.baselines?.length ?? 0) > 0 && (
        <span className="flex flex-wrap gap-x-3 gap-y-1.5">
          {adr.baselines!.map((b, i) => {
            const commit = atlas.get(`${b.repo}@${b.sha.slice(0, 7)}`);
            return (
              <span key={i} className="inline-flex items-center gap-1.5">
                <RepoTag repo={b.repo} />
                {commit ? (
                  <EntityChip id={commit.id} size="sm" showTitle={false} />
                ) : (
                  <a href={commitUrl(b.repo, b.sha, atlas.repos)} target="_blank" rel="noreferrer" className="font-mono text-xs text-ink-1 underline decoration-line-strong underline-offset-2">
                    {b.ref ? `${b.ref}@` : ''}
                    {b.sha}
                  </a>
                )}
                {!b.primary && <span className="text-[11px] text-ink-3">（附带）</span>}
              </span>
            );
          })}
        </span>
      ),
    },
  ];

  return (
    <PageSection id="links" title="交付与依据" description="本 ADR 交付的判据、结案的待决事项，以及“依据”一条引用的记录、提案与负责人的决定">
      <div className="flex min-w-0 flex-col gap-4">
        <Panel className="px-4 py-1">
          <FactGrid items={items} />
        </Panel>
        {(adr.ownerDecisions?.length ?? 0) > 0 && (
          <div className="min-w-0">
            <SubHead count={adr.ownerDecisions!.length}>负责人的决定（“依据”中的“决定 n”）</SubHead>
            <ol className="flex flex-col gap-2">
              {adr.ownerDecisions!.map(o => (
                <li key={o.n} className="flex min-w-0 gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-wash-strong font-mono text-[12px] font-semibold text-ink-1">{o.n}</span>
                  <div className="min-w-0 flex-1">
                    <Clamp lines={3} contentClassName="text-[13px] leading-relaxed text-ink-1">
                      <Quote className="mr-1 inline size-3.5 -translate-y-px text-ink-3" aria-hidden />
                      <MarkdownView text={o.text} inline docPath={adr.path} />
                    </Clamp>
                    <Link to={entityHref(adr.id, { lines: { start: o.line } })} className="mt-1 inline-block font-mono text-[11px] text-ink-3 no-underline hover:text-ink-1">
                      原文 L{o.line}
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </PageSection>
  );
}

function CritLabel({ k, checked }: { k: string; checked: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      {k}
      {checked && <Check className="size-3" style={{ color: 'var(--st-good)' }} strokeWidth={3} aria-label="已勾选" />}
    </span>
  );
}

// ------------------------------------------------------------------------------------------------
// 后续变更

function LaterSection({ adr }: { adr: Adr }) {
  const entries = adr.laterChangeEntries ?? [];
  return (
    <PageSection id="later" title="后续变更" count={entries.length || undefined} description="其他 ADR 或负责人之后对本 ADR 的修订与读法（本文正文不改）">
      {entries.length === 0 && adr.laterChanges ? (
        <Panel className="px-4 py-3">
          <MarkdownView text={adr.laterChanges} docPath={adr.path} className="text-[13px]" />
        </Panel>
      ) : (
        <ol className="relative flex min-w-0 flex-col">
          {entries.map((e, i) => (
            <li key={i} className="relative grid grid-cols-[0.75rem_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0">
              {i < entries.length - 1 && <span aria-hidden className="absolute bottom-0 left-[5.5px] top-3.5 w-px bg-line" />}
              <span aria-hidden className="relative z-[1] mt-1.5 size-3 rounded-full border-2 border-ink-3 bg-surface" />
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {e.day && <span className="tabular font-medium text-ink-1">{e.day}</span>}
                  <ChipRow ids={e.adrs.filter(a => a !== adr.id)} />
                  <Link to={entityHref(adr.id, { lines: { start: e.line } })} className="ml-auto font-mono text-[11px] text-ink-3 no-underline hover:text-ink-1">
                    L{e.line}
                  </Link>
                </div>
                <Clamp lines={4} contentClassName="text-[13px] leading-relaxed text-ink-2">
                  <MarkdownView text={e.text} inline docPath={adr.path} />
                </Clamp>
              </div>
            </li>
          ))}
        </ol>
      )}
    </PageSection>
  );
}

// ------------------------------------------------------------------------------------------------
// 文件历史

function HistorySection({ adr }: { adr: Adr }) {
  const timeline = useTimeline();
  const atlas = useAtlas();
  const steps = useMemo<LifeStep[]>(() => {
    const evs = timeline.value.events.filter(e => e.entity === adr.id && (e.kind === 'adr-added' || e.kind === 'adr-amended'));
    const out: LifeStep[] = [];
    if (evs.length > 0) {
      for (const e of evs) {
        const pr = e.pr ? atlas.getAs(e.pr, 'pr') : undefined;
        out.push({
          key: e.id,
          tone: e.kind === 'adr-added' ? 'start' : 'change',
          title: e.kind === 'adr-added' ? '加入' : '修改',
          t: e.t, pr: e.pr, commit: e.commit,
          note: pr?.title,
        });
      }
    } else {
      if (adr.created) out.push({ key: 'c', tone: 'start', title: '加入', t: adr.created.t, pr: adr.created.pr, commit: adr.created.commit });
      for (const p of adr.amendedBy) out.push({ key: p, tone: 'change', title: '修改', pr: p, t: atlas.getAs(p, 'pr')?.mergedAt, note: atlas.getAs(p, 'pr')?.title });
    }
    return out;
  }, [timeline.value.events, adr, atlas]);
  return (
    <PageSection id="history" title="文件历史" count={steps.length} description="加入与之后修改这份 ADR 文件的合并（casxi-build 首父提交）">
      {steps.length === 0 ? (
        <Muted>没有读到这份文件的历史。</Muted>
      ) : (
        <Panel className="px-4 py-4">
          <Lifecycle steps={steps} label="ADR 文件历史" docPath={adr.path ?? adr.src?.path} docLabel="当时的文件" />
        </Panel>
      )}
    </PageSection>
  );
}

// ------------------------------------------------------------------------------------------------
// Redirect stub (ADR-0008 alias)

function RedirectAdr({ adr }: { adr: Adr }) {
  const atlas = useAtlas();
  const doc = atlas.docFor(adr.id);
  const target = adr.redirectTo;
  return (
    <EntityShell
      sections={doc ? [{ id: 'source', label: '原文', children: docHeadings(doc) }] : []}
      header={
        <EntityHeader
          entity={adr}
          projects={adr.projects}
          chain={[]}
          doc={false}
          badges={<AdrStatusBadge adr={adr} />}
          lead={
            target && (
              <span className="inline-flex flex-wrap items-center gap-2">
                <CornerUpRight className="size-4 text-ink-3" aria-hidden />
                这是历史入口，内容已移到
                <EntityChip id={target} />
              </span>
            )
          }
        />
      }
    >
      {doc && <DocBody entity={adr} doc={doc} />}
    </EntityShell>
  );
}
