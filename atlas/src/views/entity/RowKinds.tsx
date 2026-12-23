// Pages of the row-like small kinds: R stages (roadmap), capabilities and interfaces (product and
// architecture tables), target-scope items and kyto samples. Each: the facts of its row, the
// entities it links (versions, covering scope items, instantiating milestones, records), its
// neighbours in the same table, the source row and mentions.

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Capability, Entity, EntityId, HistoryRecord, Sample, ScopeItem, Stage, Version } from '@shared/model';
import { scanRefs } from '@shared/ids';
import { EntityChip } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusBadge, StatusIcon } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { phaseOf, workOf } from '@/lib/entity';
import { KIND_LABEL } from '@/lib/labels';
import { StatusHistorySection } from '@/views/task/StatusHistory';
import { RichTitle } from '@/components/RichTitle';
import { SAMPLE_EVENT_LABEL } from './labels';
import { MentionsSection } from './Mentions';
import { prerequisiteTargets, SCOPE_RELATION_LABEL, scopeItemRelations } from './related';
import type { NavSection } from './nav';
import { AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell } from './Shell';
import { EntityRows, headerDoc, SourceRowSection } from './source';
import { ChipRow, Fact, FactGrid, Muted, PageSection, Panel, type FactItem } from './ui';

const md = (text: string | undefined, e: Entity, className = 'text-[13.5px] leading-relaxed') =>
  text ? <MarkdownView text={text} docPath={e.src?.path} sha={e.src?.sha} className={className} /> : undefined;

/** A labelled block of Markdown text in a panel (or a muted line when empty). */
function TextBlock({ label, children, hint }: { label: ReactNode; children?: ReactNode; hint?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-4 py-3 md:px-5">
      <div className="text-xs font-medium text-ink-3" title={hint}>
        {label}
      </div>
      {children ?? <span className="text-[13px] text-ink-3">—</span>}
    </div>
  );
}

const phaseBadge = (e: Entity) => {
  const p = phaseOf(e);
  const w = workOf(e);
  if (p) return <PhaseBadge phase={p} size="sm" />;
  if (w) return <StatusBadge work={w} size="sm" />;
  return null;
};

/** Previous / next entity of the same table, as two cards. */
function Siblings({ list, id, label }: { list: Entity[]; id: EntityId; label: (e: Entity) => string }) {
  const i = list.findIndex(x => x.id === id);
  if (i < 0 || list.length < 2) return null;
  const prev = list[i - 1];
  const next = list[i + 1];
  const card = (e: Entity, dir: 'prev' | 'next') => (
    <Link
      to={entityHref(e.id)}
      className={cn(
        'flex min-h-14 min-w-0 flex-col justify-center gap-0.5 rounded-xl border border-line bg-surface px-3.5 py-2 no-underline transition-colors hover:border-line-strong hover:bg-wash',
        dir === 'next' && 'items-end text-right',
      )}
    >
      <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">
        {dir === 'prev' && <ArrowLeft className="size-3" aria-hidden />}
        {dir === 'prev' ? '上一条' : '下一条'} · {label(e)}
        {dir === 'next' && <ArrowRight className="size-3" aria-hidden />}
      </span>
      <span className="w-full truncate text-[13px] text-ink-1"><RichTitle text={e.title} /></span>
    </Link>
  );
  return (
    <nav aria-label="同表的前后条目" className="grid min-w-0 grid-cols-2 gap-2">
      {prev ? card(prev, 'prev') : <span />}
      {next ? card(next, 'next') : <span />}
    </nav>
  );
}

// ------------------------------------------------------------------------------------------------
// Stage (R00–R06)

export function StagePage({ stage: s }: { stage: Stage }) {
  const atlas = useAtlas();
  const all = useMemo(() => (atlas.ofKind('stage') as Stage[]).slice().sort((a, b) => a.key.localeCompare(b.key)), [atlas]);
  const versions = s.versions.map(v => atlas.getAs(v, 'version')).filter((v): v is Version => !!v);
  const history = s.statusHistory ?? [];
  const sections: NavSection[] = [
    { id: 'row', label: '目标与边界' },
    { id: 'versions', label: '承载版本', count: versions.length },
    ...(history.length > 0 ? [{ id: 'history', label: '状态史', count: history.length }] : []),
    ...(s.src ? [{ id: 'source', label: '原文' }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={s}
          kicker={s.key}
          chain={[]}
          doc={headerDoc(atlas, s)}
          badges={
            <>
              <StatusBadge work={s.work} result={s.result} showResult />
              {s.legacyKey && <Badge variant="muted">早期编号 {s.legacyKey}</Badge>}
            </>
          }
        >
          <StageStrip stages={all} current={s.id} />
        </EntityHeader>
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <StatusBadge work={s.work} result={s.result} size="sm" showResult />
          </AsideBadges>
          <AsideRow label="承载版本">{versions.length}</AsideRow>
          <AsideRow label="状态变化">{history.length}</AsideRow>
        </AsideCard>
      }
    >
      <PageSection id="row" title="目标与边界" description="路线图“跨项目阶段”表中这一行">
        <Panel className="divide-y divide-line">
          <TextBlock label="交付目标">{md(s.goal, s)}</TextBlock>
          <TextBlock label="仓库启动 / 依赖">{md(s.start, s)}</TextBlock>
          <TextBlock label="验收边界">{md(s.acceptance, s)}</TextBlock>
          <TextBlock label="证据">{md(s.evidence, s)}</TextBlock>
          {s.resultText && <TextBlock label="结果">{md(s.resultText, s)}</TextBlock>}
        </Panel>
      </PageSection>
      <PageSection id="versions" title="承载版本" count={versions.length} description="按 R 阶段映射承担这一阶段的项目版本">
        {versions.length === 0 ? (
          <Muted>没有版本登记承担这一阶段。</Muted>
        ) : (
          <ul className="grid min-w-0 gap-2 sm:grid-cols-2">
            {versions.map(v => (
              <li key={v.id}>
                <Panel className="flex min-w-0 flex-col gap-2 px-3.5 py-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <ProjectBadge project={v.project} size="sm" />
                    <EntityChip id={v.id} size="sm" />
                    <PhaseBadge phase={v.phase} size="sm" />
                  </div>
                  {v.theme && <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-2">{v.theme.replace(/[`*]/g, '')}</p>}
                  {v.counts && <ProgressBar counts={v.counts} size="sm" />}
                </Panel>
              </li>
            ))}
          </ul>
        )}
      </PageSection>
      {history.length > 0 && <StatusHistorySection history={history} />}
      <SourceRowSection entity={s} label="跨项目阶段" />
      <MentionsSection target={s.id} />
    </EntityShell>
  );
}

/** R00–R06 as a compact strip: state icon + key; the current stage framed. */
function StageStrip({ stages, current }: { stages: Stage[]; current: EntityId }) {
  return (
    <ol aria-label="跨项目阶段" className="flex min-w-0 flex-wrap gap-1">
      {stages.map(st => {
        const here = st.id === current;
        return (
          <li key={st.id}>
            <Link
              to={entityHref(st.id)}
              aria-current={here ? 'page' : undefined}
              title={`${st.key} ${st.title}`}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs no-underline transition-colors max-md:h-10',
                here ? 'border-ink-1 bg-surface font-medium text-ink-1' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
              )}
            >
              <StatusIcon work={st.work} size={11} />
              <span className="font-mono">{st.key}</span>
              <span className="max-sm:hidden">{st.title}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

// ------------------------------------------------------------------------------------------------
// Capability / interface

export function CapabilityPage({ cap: c }: { cap: Capability }) {
  const atlas = useAtlas();
  const isIf = c.kind === 'interface';
  const all = useMemo(
    () => (atlas.ofKind(c.kind) as Capability[]).slice().sort((a, b) => a.key.localeCompare(b.key, 'en', { numeric: true })),
    [atlas, c.kind],
  );
  const group = c.group ? all.filter(x => x.group === c.group) : [];
  const covering = useMemo(
    () => (atlas.ofKind('scope-item') as ScopeItem[]).filter(s => s.covers && scanRefs(s.covers).some(r => r.id === c.key)).map(s => s.id),
    [atlas, c.key],
  );
  const sections: NavSection[] = [
    { id: 'row', label: isIf ? '接口' : '能力' },
    ...(covering.length > 0 ? [{ id: 'scope', label: '覆盖它的条目', count: covering.length }] : []),
    ...(group.length > 1 ? [{ id: 'group', label: '同组', count: group.length }] : []),
    ...(c.src ? [{ id: 'source', label: '原文' }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={c}
          kicker={c.key}
          chain={[]}
          doc={headerDoc(atlas, c)}
          badges={
            <>
              <Badge variant="outline">{KIND_LABEL[c.kind]}</Badge>
              {c.group && <Badge variant="muted" className="max-w-full"><span className="truncate">{c.group}</span></Badge>}
            </>
          }
        />
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <Badge size="sm" variant="outline">{c.key}</Badge>
          </AsideBadges>
          <AsideRow label="覆盖条目">{covering.length}</AsideRow>
          {group.length > 0 && <AsideRow label="同组">{group.length}</AsideRow>}
        </AsideCard>
      }
    >
      <PageSection id="row" title={isIf ? '接口' : '能力'} description={isIf ? '架构“跨仓库接口”表中这一行' : '产品“能力”表中这一行'}>
        <div className="flex min-w-0 flex-col gap-3">
          <Panel className="divide-y divide-line">
            <TextBlock label={isIf ? '内容' : '能力'}>{md(c.text, c)}</TextBlock>
            <TextBlock label={isIf ? '最迟确定阶段' : '验收落点与归属'}>{md(c.acceptance, c)}</TextBlock>
          </Panel>
          <Siblings list={all} id={c.id} label={e => (e as Capability).key} />
        </div>
      </PageSection>
      {covering.length > 0 && (
        <PageSection id="scope" title="覆盖它的条目" count={covering.length} description="目标全集中“覆盖”一栏点名它的条目">
          <EntityRows ids={covering} label="覆盖它的条目" badges={e => (e.project ? <ProjectBadge project={e.project} size="sm" /> : null)} meta={e => (e as ScopeItem).landing} />
        </PageSection>
      )}
      {group.length > 1 && (
        <PageSection id="group" title="同组" count={group.length} description={c.group}>
          <div className="flex flex-wrap gap-1.5">
            {group.map(g => (
              <EntityChip key={g.id} id={g.id} size="sm" className={g.id === c.id ? 'border-ink-1' : undefined} />
            ))}
          </div>
        </PageSection>
      )}
      <SourceRowSection entity={c} />
      <MentionsSection target={c.id} />
    </EntityShell>
  );
}

// ------------------------------------------------------------------------------------------------
// Target-scope item

export function ScopeItemPage({ item: s }: { item: ScopeItem }) {
  const atlas = useAtlas();
  const versions = (s.versions ?? (s.version ? [s.version] : [])).filter(Boolean);
  const inst = s.instantiatedAs ?? [];
  const covers = useMemo(() => (s.covers ? [...new Set(scanRefs(s.covers).map(r => r.id))].filter(id => atlas.get(id)) : []), [atlas, s.covers]);
  const relations = useMemo(() => scopeItemRelations(atlas, s.id), [atlas, s.id]);
  const waits = relations.find(g => g.group === 'waits')?.rows ?? [];
  const relCount = relations.reduce((n, g) => n + g.rows.length, 0);
  const research = s.research ? atlas.docByPath.get(s.research.path) : undefined;
  const codeParts = s.codeParts ?? [];
  const sections: NavSection[] = [
    { id: 'row', label: '内容' },
    ...(codeParts.length > 0 ? [{ id: 'codes', label: '代码', count: s.codes?.length ?? 0 }] : []),
    ...(s.prerequisites.length > 0 ? [{ id: 'prereq', label: '前提', count: s.prerequisites.length }] : []),
    ...(relCount > 0 ? [{ id: 'relations', label: '关系', count: relCount }] : []),
    ...(inst.length > 0 ? [{ id: 'inst', label: '实例化为', count: inst.length }] : []),
    { id: 'versions', label: '落点', count: versions.length },
    ...(s.src ? [{ id: 'source', label: '原文' }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={s}
          kicker={s.code}
          title={s.code && s.title.startsWith(s.code) ? s.title.slice(s.code.length).trim() || s.name : `「${s.name}」`}
          chain={s.version ? [s.version] : []}
          doc={headerDoc(atlas, s)}
          badges={
            <>
              {s.status ? (
                <Badge variant={inst.length > 0 ? 'solid' : 'outline'}>{s.status.replace(/[`*]/g, '')}</Badge>
              ) : inst.length > 0 ? (
                <Badge variant="solid">已实例化</Badge>
              ) : (
                <Badge variant="dashed">未实例化</Badge>
              )}
              {s.domain && <Badge variant="muted">领域 {s.domain}</Badge>}
              {s.assurance && <Badge variant="muted">验证等级 {s.assurance}</Badge>}
              {s.landing && <Badge variant="muted">落点 {s.landing.replace(/[`*]/g, '')}</Badge>}
            </>
          }
        >
          {covers.length > 0 && (
            <Fact label="覆盖">
              <ChipRow ids={covers} showTitle={false} />
            </Fact>
          )}
          {codeParts.length === 0 && !!s.codes?.length && (
            <Fact label="代码">
              <ChipRow ids={s.codes} showTitle={false} />
            </Fact>
          )}
          {(s.items?.length || s.attachedText) && (
            <Fact label="所挂条目">
              {s.items?.length ? <ChipRow ids={s.items} showTitle={false} /> : md(s.attachedText!, s, 'text-xs')}
            </Fact>
          )}
          {research && (
            <Fact label="研究">
              <Link to={entityHref(research.id, { anchor: s.research!.anchor })} className="underline decoration-line-strong underline-offset-2">
                {research.title}
              </Link>
            </Fact>
          )}
        </EntityHeader>
      }
      aside={
        <AsideCard>
          <AsideBadges>{s.project && <ProjectBadge project={s.project} size="sm" />}</AsideBadges>
          <AsideRow label="落点版本">{versions.length}</AsideRow>
          {s.codes && <AsideRow label="代码">{s.codes.length}</AsideRow>}
          {s.items && <AsideRow label="所挂条目">{s.items.length}</AsideRow>}
          <AsideRow label="前提">{s.prerequisites.length}</AsideRow>
          {relCount > 0 && <AsideRow label="关系">{relCount}</AsideRow>}
          <AsideRow label="实例化">{inst.length}</AsideRow>
        </AsideCard>
      }
    >
      <PageSection id="row" title="内容" description="目标全集中这一条的说明">
        <Panel className="divide-y divide-line">
          <TextBlock label="内容">{md(s.text, s)}</TextBlock>
          {s.covers && <TextBlock label="覆盖的需求">{md(s.covers, s, 'text-[13px]')}</TextBlock>}
        </Panel>
      </PageSection>
      {codeParts.length > 0 && (
        <PageSection id="codes" title="代码" count={s.codes?.length ?? 0} description="这一条的代码，按部分：本版、先行部分与余部各在一个版本，浮动、待定与不排不在编号版本">
          <ul className="overflow-hidden rounded-xl border border-line bg-surface" data-testid="scope-code-parts">
            {codeParts.map((part, i) => (
              <li key={i} className="flex min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-2.5 last:border-b-0 md:flex-row md:items-start md:gap-3 md:px-4">
                <span className="flex shrink-0 items-center gap-1.5 text-[12px] md:w-36">
                  <span className="font-medium text-ink-1">{part.label}</span>
                  {part.version && <EntityChip id={part.version} size="sm" showTitle={false} />}
                  <span className="tabular text-ink-3">{part.codes.length}</span>
                </span>
                <span className="flex min-w-0 flex-wrap gap-1">
                  {part.codes.map(c => (
                    <EntityChip key={c} id={c} size="sm" label={atlas.getAs(c, 'scope-item')?.code ?? c.split(':').pop()} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </PageSection>
      )}
      {s.prerequisites.length > 0 && (
        <PageSection id="prereq" title="前提" count={s.prerequisites.length} description="开始这一条之前需要的结论或交付">
          <ol className="flex min-w-0 flex-col gap-2">
            {s.prerequisites.map((p, i) => {
              const targets = prerequisiteTargets(waits, p);
              return (
                <li key={i} className="flex min-w-0 gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
                  <span className="tabular mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-wash-strong text-[11px] font-medium text-ink-2">{i + 1}</span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    {md(p, s, 'text-[13px] leading-relaxed')}
                    {targets.length > 0 && (
                      <div className="flex min-w-0 flex-wrap items-center gap-1 text-xs text-ink-3" data-testid="prereq-targets">
                        <span>指向</span>
                        {targets.map(t => (
                          <EntityChip key={t} id={t} size="sm" showTitle={atlas.get(t)?.kind !== 'scope-item'} />
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </PageSection>
      )}
      {relCount > 0 && (
        <PageSection id="relations" title="关系" count={relCount} description="目标全集的前提与引用：这一条等待的、等待这一条的，以及说明中互相提到的；每行附写明的条款（计划意图，版本未实例化）">
          <div className="flex min-w-0 flex-col gap-4" data-testid="scope-relations">
            {relations.map(g => (
              <div key={g.group} className="min-w-0" data-group={g.group}>
                <div className="mb-1.5 flex items-baseline gap-2 text-[12px]">
                  <span className="font-medium text-ink-1">{SCOPE_RELATION_LABEL[g.group].title}</span>
                  <span className="tabular text-ink-3">{g.rows.length}</span>
                  <span className="text-ink-3 max-sm:hidden">{SCOPE_RELATION_LABEL[g.group].hint}</span>
                </div>
                <ul className="overflow-hidden rounded-xl border border-line bg-surface">
                  {g.rows.map((r, i) => (
                    <li key={`${r.other}-${i}`} className="flex min-w-0 flex-col gap-1 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <EntityChip id={r.other} size="sm" showTitle={atlas.get(r.other)?.kind !== 'scope-item'} />
                        {atlas.get(r.other)?.project && atlas.get(r.other)!.project !== s.project && <ProjectBadge project={atlas.get(r.other)!.project!} size="sm" />}
                        {phaseBadge(atlas.get(r.other) ?? s)}
                        {!r.edge.structured && <span className="text-[11px] text-ink-3">文中提及</span>}
                        {r.edge.src?.line && atlas.docByPath.get(r.edge.src.path) && (
                          <Link
                            to={entityHref(atlas.docByPath.get(r.edge.src.path)!.id, { lines: { start: r.edge.src.line, end: r.edge.src.endLine } })}
                            className="ml-auto inline-flex min-h-8 items-center rounded px-1 font-mono text-[11px] text-ink-3 no-underline hover:bg-wash hover:text-ink-1 max-md:min-h-11"
                            title={`${r.edge.src.path} 第 ${r.edge.src.line} 行`}
                          >
                            L{r.edge.src.line}
                          </Link>
                        )}
                      </div>
                      {r.clause && <div className="min-w-0 text-[12.5px] leading-relaxed text-ink-2">{md(r.clause, s, 'text-[12.5px] leading-relaxed text-ink-2')}</div>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </PageSection>
      )}
      {inst.length > 0 && (
        <PageSection id="inst" title="实例化为" count={inst.length} description="阶段计划中承接这一条的里程碑与任务（当前状态）">
          <EntityRows ids={inst} label="实例化为" badges={phaseBadge} />
        </PageSection>
      )}
      <PageSection id="versions" title="落点" count={versions.length} description={s.landing ? `目标全集写的落点：${s.landing.replace(/[`*]/g, '')}` : undefined}>
        {versions.length === 0 ? (
          <Muted>没有分配到版本。</Muted>
        ) : (
          <EntityRows ids={versions} label="落点版本" badges={phaseBadge} />
        )}
      </PageSection>
      <SourceRowSection entity={s} label="目标全集" />
      <MentionsSection target={s.id} emptyText="没有文档以链接指向这一条（按「名称」提到它的不在此列，见上面的关系）。" />
    </EntityShell>
  );
}

// ------------------------------------------------------------------------------------------------
// Sample (kyto 样件登记)

export function SamplePage({ sample: s }: { sample: Sample }) {
  const atlas = useAtlas();
  const records = s.records.map(id => atlas.getAs(id, 'record')).filter((r): r is HistoryRecord => !!r);
  const items: FactItem[] = [
    { key: 'basis', label: '依据', wide: true, value: md(s.basis, s, 'text-[13px]') },
    { key: 'quantity', label: '数量', value: s.quantity },
    { key: 'state', label: '状态', value: s.state },
  ];
  const sections: NavSection[] = [
    { id: 'row', label: '登记' },
    { id: 'records', label: '记录', count: records.length },
    ...(s.src ? [{ id: 'source', label: '原文' }] : []),
    { id: 'mentions', label: '被提及' },
  ];
  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={s}
          kicker={`样件 ${s.id.split(':').slice(2).join(':')}`}
          chain={[]}
          doc={headerDoc(atlas, s)}
          badges={
            <>
              {s.state && <Badge variant="outline">{s.state}</Badge>}
              {s.quantity && <Badge variant="muted">数量 {s.quantity}</Badge>}
            </>
          }
        />
      }
      aside={
        <AsideCard>
          <AsideBadges>{s.state && <Badge size="sm" variant="outline">{s.state}</Badge>}</AsideBadges>
          <AsideRow label="记录">{records.length}</AsideRow>
        </AsideCard>
      }
    >
      <PageSection id="row" title="登记" description="kyto 状态页“样件登记”中这一行">
        <Panel className="px-4 py-1">
          <FactGrid items={items} />
        </Panel>
      </PageSection>
      <PageSection id="records" title="记录" count={records.length} description="样件的下单、到货与开箱记录">
        {records.length === 0 ? (
          <Muted>没有记录。</Muted>
        ) : (
          <ol className="relative flex min-w-0 flex-col">
            {records.map((r, i) => (
              <li key={r.id} className="relative grid grid-cols-[0.75rem_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0">
                {i < records.length - 1 && <span aria-hidden className="absolute bottom-0 left-[5.5px] top-3.5 w-px bg-line-strong" />}
                <span aria-hidden className={cn('relative z-[1] mt-1.5 size-3 rounded-full border-2 bg-surface', i === records.length - 1 ? 'border-ink-1' : 'border-ink-3')} />
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="tabular text-xs text-ink-2">{r.day}</span>
                  {r.event && <Badge size="sm" variant="muted">{SAMPLE_EVENT_LABEL[r.event]}</Badge>}
                  <EntityChip id={r.id} size="sm" />
                </div>
              </li>
            ))}
          </ol>
        )}
      </PageSection>
      <SourceRowSection entity={s} label="样件登记" />
      <MentionsSection target={s.id} emptyText="没有其他文档链接这一样件。" />
    </EntityShell>
  );
}

