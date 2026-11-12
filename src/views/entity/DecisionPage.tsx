// The decision page (/e/ADR-0036#15): the decision text with its steps, where it sits in its ADR
// (status, date, group, the decisions around it with previous / next), the ADR relations that
// touch it, the documents that cite exactly this decision ("ADR-0036 决策 15"), and the lines of
// the ADR it was read from.

import { ArrowLeft, ArrowRight, CalendarDays, CornerDownRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { Adr, AdrRelation, Decision, EntityId } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProjectBadge } from '@/components/ProjectBadge';
import { buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { entityHref, useAtlas, useBacklinks } from '@/data';
import { cn } from '@/lib/cn';
import { RichTitle } from '@/components/RichTitle';
import { adrNumber, AdrStatusBadge } from './adr/AdrPage';
import { DecisionTag } from './adr/Decisions';
import { decisionsOf, relationsOfDecision } from './adr/model';
import { groupMentions } from './citations';
import { RELATION } from './labels';
import { MentionsSection } from './Mentions';
import type { NavSection } from './nav';
import { AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell } from './Shell';
import { headerDoc, SourceRowSection } from './source';
import { Clamp, Muted, PageSection, Panel, SubHead } from './ui';

export function DecisionPage({ decision: d }: { decision: Decision }) {
  const atlas = useAtlas();
  const adr = atlas.getAs(d.adr, 'adr') as Adr | undefined;
  const all = useMemo(() => (adr && Array.isArray(adr.decisions) ? decisionsOf(atlas, adr) : []), [atlas, adr]);
  const index = all.findIndex(x => x.id === d.id);
  const prev = index > 0 ? all[index - 1] : undefined;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : undefined;
  const rel = useMemo(() => (adr && Array.isArray(adr.inbound) ? relationsOfDecision(atlas, adr, d) : { inbound: [], outgoing: [] }), [atlas, adr, d]);
  const relCount = rel.inbound.length + rel.outgoing.length;
  const backlinks = useBacklinks(d.adr);
  const groups = useMemo(() => groupMentions(backlinks.value, d.adr), [backlinks.value, d.adr]);
  const filterLine = useMemo(() => (l: { decisions: EntityId[] }) => l.decisions.includes(d.id), [d.id]);
  const anchor = d.anchor ?? `d${d.key}`;

  const sections: NavSection[] = [
    { id: 'text', label: '决策' },
    { id: 'context', label: '所在 ADR' },
    ...(relCount > 0 ? [{ id: 'relations', label: '关系', count: relCount }] : []),
    { id: 'mentions', label: '被引用' },
    ...(d.src ? [{ id: 'source', label: '原文' }] : []),
  ];

  return (
    <EntityShell
      sections={sections}
      header={
        <EntityHeader
          entity={d}
          projects={adr?.projects}
          kicker={`${d.adr} · 决策 ${d.key}`}
          doc={headerDoc(atlas, d)}
          chain={[d.adr]}
          actions={
            <Link to={entityHref(d.adr, { anchor })} className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:px-3')}>
              <CornerDownRight />
              在 ADR 中查看
            </Link>
          }
          badges={
            <>
              <DecisionTag tag={d.tag} note={d.note} size="md" />
              {d.group && (
                <Badge variant="muted" className="max-w-full">
                  <span className="truncate">组：{d.group.replace(/[`*]/g, '')}</span>
                </Badge>
              )}
              {d.parent && <Badge variant="outline">属于决策 {d.parent}</Badge>}
              {d.aliases && d.aliases.length > 1 && <Badge variant="outline">含 {d.aliases.join('、')}</Badge>}
              {adr && <AdrStatusBadge adr={adr} />}
            </>
          }
        />
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <span className="font-mono text-[12px] font-medium text-ink-1">{d.adr}</span>
            <span className="text-ink-3">决策 {d.key}</span>
          </AsideBadges>
          {index >= 0 && <AsideRow label="位置">第 {index + 1} / {all.length} 条</AsideRow>}
          {adr?.day && <AsideRow label="ADR 日期">{adr.day}</AsideRow>}
          {relCount > 0 && <AsideRow label="关系">{relCount}</AsideRow>}
        </AsideCard>
      }
    >
      <PageSection id="text" title="决策" description={d.note && d.note !== d.tag ? d.note : undefined}>
        <Panel className="flex min-w-0 flex-col gap-3 px-4 py-4 md:px-6">
          {d.text ? (
            <MarkdownView text={d.text} docPath={adr?.path} sha={adr?.src?.sha} className="text-[14px] leading-relaxed" />
          ) : (
            <Muted>没有解析出这条决策的正文；见原文。</Muted>
          )}
          {d.truncated && <Muted className="text-xs">正文超过 6000 字，已截断；全文见原文。</Muted>}
          {d.steps && d.steps.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3 text-xs text-ink-3">
              步骤
              {d.steps.map(s => (
                <Link
                  key={s.n}
                  to={entityHref(d.adr, { lines: { start: s.line } })}
                  className="tabular inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-line px-1.5 text-[12px] text-ink-2 no-underline hover:border-line-strong hover:text-ink-1 max-md:h-10 max-md:min-w-10"
                  title={`第 ${s.n} 步（原文第 ${s.line} 行）`}
                >
                  {s.n}
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </PageSection>

      <ContextSection d={d} adr={adr} all={all} prev={prev} next={next} />

      {relCount > 0 && adr && (
        <PageSection id="relations" title="关系" count={relCount} description="其他 ADR 与这条决策的关系（按关系的部分或承载它的决策）">
          <div className="flex min-w-0 flex-col gap-2">
            {rel.inbound.map((r, i) => (
              <RelationLine key={`i${i}`} r={r} dir="in" />
            ))}
            {rel.outgoing.map((r, i) => (
              <RelationLine key={`o${i}`} r={r} dir="out" />
            ))}
          </div>
        </PageSection>
      )}

      <MentionsSection
        target={d.id}
        title="被引用"
        description={`写作“${d.adr} 决策 ${d.key}”或同义写法的引用（读取正文后筛出）`}
        groups={groups}
        filterLine={filterLine}
        emptyText="没有文档按编号引用这条决策。"
      />
      <SourceRowSection entity={d} description="ADR 中这条决策的行（高亮）" />
    </EntityShell>
  );
}

function ContextSection({ d, adr, all, prev, next }: { d: Decision; adr?: Adr; all: Decision[]; prev?: Decision; next?: Decision }) {
  const siblings = useMemo(() => {
    if (d.group) return all.filter(x => x.group === d.group);
    const start = Math.max(0, all.findIndex(x => x.id === d.id) - 3);
    return all.slice(start, start + 7);
  }, [all, d]);
  if (!adr) return null;
  return (
    <PageSection id="context" title="所在 ADR" description={d.group ? '同组的决策（当前这条加粗）' : '前后的决策'}>
      <div className="flex min-w-0 flex-col gap-3">
        <Panel className="flex min-w-0 flex-col gap-2 px-4 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <EntityLink id={adr.id} className="min-w-0 text-[14px] font-medium no-underline hover:underline">
              <span className="font-mono">{adrNumber(adr)}</span>
              <span className="ml-2"><RichTitle text={adr.title} /></span>
            </EntityLink>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <AdrStatusBadge adr={adr} size="sm" />
            {adr.day && (
              <Badge size="sm" variant="outline">
                <CalendarDays aria-hidden />
                {adr.day}
              </Badge>
            )}
            {adr.projects.map(p => (
              <ProjectBadge key={p} project={p} size="sm" />
            ))}
            <span className="text-xs text-ink-3">{all.length} 条决策</span>
          </div>
          {adr.statusText && (
            <Clamp lines={2} contentClassName="text-[12.5px] leading-relaxed text-ink-2">
              <MarkdownView text={adr.statusText} inline docPath={adr.path} />
            </Clamp>
          )}
        </Panel>
        {siblings.length > 1 && (
          <div className="min-w-0">
            {d.group && <SubHead count={siblings.length}><MarkdownView text={d.group} inline linkRefs={false} /></SubHead>}
            <ol className="overflow-hidden rounded-xl border border-line bg-surface">
              {siblings.map(x => {
                const here = x.id === d.id;
                return (
                  <li key={x.id} className="border-b border-line last:border-b-0">
                    <Link
                      to={entityHref(x.id)}
                      aria-current={here ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 min-w-0 items-center gap-3 px-3.5 py-2 no-underline transition-colors hover:bg-wash md:min-h-10 md:px-4',
                        here && 'bg-wash-strong',
                      )}
                    >
                      <span className={cn('inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border px-1.5 font-mono text-[11px]', here ? 'border-ink-1 font-semibold text-ink-1' : 'border-line text-ink-2')}>
                        {x.key}
                      </span>
                      <span className={cn('min-w-0 flex-1 truncate text-[13px]', here ? 'font-semibold text-ink-1' : 'text-ink-1')}><RichTitle text={x.title} /></span>
                      {x.tag && <span className="max-sm:hidden"><DecisionTag tag={x.tag} /></span>}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        <nav aria-label="前后的决策" className="grid min-w-0 grid-cols-2 gap-2">
          {prev ? <StepLink d={prev} dir="prev" /> : <span />}
          {next ? <StepLink d={next} dir="next" /> : <span />}
        </nav>
      </div>
    </PageSection>
  );
}

function StepLink({ d, dir }: { d: Decision; dir: 'prev' | 'next' }) {
  return (
    <Link
      to={entityHref(d.id)}
      className={cn(
        'flex min-h-14 min-w-0 flex-col justify-center gap-0.5 rounded-xl border border-line bg-surface px-3.5 py-2 no-underline transition-colors hover:border-line-strong hover:bg-wash',
        dir === 'next' && 'items-end text-right',
      )}
    >
      <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">
        {dir === 'prev' && <ArrowLeft className="size-3" aria-hidden />}
        {dir === 'prev' ? '上一条' : '下一条'} · 决策 {d.key}
        {dir === 'next' && <ArrowRight className="size-3" aria-hidden />}
      </span>
      <span className="w-full truncate text-[13px] text-ink-1"><RichTitle text={d.title} /></span>
    </Link>
  );
}

function RelationLine({ r, dir }: { r: AdrRelation; dir: 'in' | 'out' }) {
  const other = dir === 'in' ? r.from : r.to;
  return (
    <Panel className="flex min-w-0 flex-col gap-1.5 px-4 py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13px]">
        {dir === 'in' ? (
          <>
            <EntityChip id={other} size="sm" />
            <span className="text-ink-2">{RELATION[r.type]?.label ?? r.type}这条决策</span>
          </>
        ) : (
          <>
            <span className="text-ink-2">这条决策{RELATION[r.type]?.label ?? r.type}</span>
            <EntityChip id={other} size="sm" />
          </>
        )}
        {r.part && <Badge size="sm" variant="outline">{r.part}</Badge>}
      </div>
      {r.text && (
        <Clamp lines={3} contentClassName="text-[12.5px] leading-relaxed text-ink-2">
          <MarkdownView text={r.text} inline />
        </Clamp>
      )}
    </Panel>
  );
}
