// The owner-decision page (/e/OD-K05): the question and the concerns it touches, the tasks it
// blocks or shapes, the recommendation, the state (待决定 / 已决定, where it was read), what decided
// it (ADRs that conclude it, records, the 已决定 note), the lifecycle on the status page, the
// source row and mentions. Rows deleted from the open table often keep no question text; the
// question then comes from the change that added the row (the event title, as written then).

import { CalendarDays, CircleCheck, Hourglass, MessageCircleQuestionMark, ThumbsUp } from 'lucide-react';
import { useMemo } from 'react';
import type { OwnerDecision, Time } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SourceLink } from '@/components/SourceLink';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { useTimeline } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { dayOf } from '@/lib/format';
import { askedSrc, workOf } from '@/lib/entity';
import { cellSrc, statusPageAt } from '@/lib/ledger';
import { AsOfStamp } from '@/views/asof-ui';
import { registerSteps } from './FindingPage';
import { STATE_SOURCE_LABEL } from './labels';
import { Lifecycle } from './Lifecycle';
import { MentionsSection } from './Mentions';
import type { NavSection } from './nav';
import { AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell } from './Shell';
import { EntityRows, headerDoc, SourceRowSection } from './source';
import { ChipRow, Fact, FactGrid, Muted, PageSection, Panel, Stamp, type FactItem } from './ui';

const OD_STATE_LABEL: Record<string, string> = { open: '待决定', decided: '已决定', deleted: '移出待决定表' };

export function OdStateBadge({ od, size = 'md' }: { od: OwnerDecision; size?: 'sm' | 'md' }) {
  const open = od.state === 'open';
  const Icon = open ? MessageCircleQuestionMark : CircleCheck;
  return (
    <Badge size={size} variant="outline" className={cn('text-ink-1', open ? 'border-warning/60' : 'border-good/40')}>
      <Icon aria-hidden style={{ color: open ? 'var(--st-warning)' : 'var(--st-good)' }} strokeWidth={2.5} />
      {OD_STATE_LABEL[od.state]}
    </Badge>
  );
}

/** The question as written when the row was added (from the od-added event), for rows that were deleted. */
function useAddedQuestion(od: OwnerDecision): string | undefined {
  const timeline = useTimeline();
  return useMemo(() => {
    const ev = timeline.value.events.find(e => e.kind === 'od-added' && e.entity === od.id);
    if (!ev) return undefined;
    const i = ev.title.indexOf('：');
    return i >= 0 ? ev.title.slice(i + 1).trim() : undefined;
  }, [timeline.value.events, od.id]);
}

/**
 * Display title. Bundles synced before the extractor fix cut the title at the first "：" ("Linear");
 * when the question starts with the title and a "：", the question's first clause is the title. A
 * row without a title (only its number) takes the question as added.
 */
function odTitle(od: OwnerDecision, added?: string): string | undefined {
  const q = od.question?.replace(/\s+/g, ' ').trim();
  if (q && od.title.length < 16 && q.startsWith(`${od.title}：`)) {
    const cut = q.search(/[；;。]/);
    const head = cut >= 4 ? q.slice(0, cut) : q;
    return head.length <= 60 ? head : `${head.slice(0, 59)}…`;
  }
  if ((od.title === od.number || !od.title) && added) return added;
  return undefined;
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

export function OwnerDecisionPage({ od }: { od: OwnerDecision }) {
  const atlas = useAtlasAt();
  const added = useAddedQuestion(od);
  // As of a day before the decision, the concluding ADRs are not part of the picture yet.
  const concluders = useMemo(
    () => (atlas.asOf && od.state === 'open' ? [] : (atlas.edgesTo.get(od.id) ?? []).filter(e => e.kind === 'concludes').map(e => e.from)),
    [atlas, od.id, od.state],
  );
  const now = atlas.asOf ? atlas.latest.getAs(od.id, 'owner-decision') : undefined;
  const steps = useMemo(() => registerSteps(od, s => OD_STATE_LABEL[s] ?? s, OD_STATE_LABEL[od.state]), [od]);
  const today = atlas.asOf ?? dayOf(atlas.core.generatedAt);
  const addedDay = od.addedIn ? dayOf(od.addedIn.t) : undefined;
  const waited = addedDay ? daysBetween(addedDay, od.decidedDay ?? (od.removedIn ? dayOf(od.removedIn.t) : today)) : undefined;
  const title = odTitle(od, added);
  /** The status page the row was on at a time (its source may be on the `ledger` branch, or a data file). */
  const pageAt = (t: Time | undefined) => statusPageAt(od, t, atlas.docs.values());
  const addedPage = pageAt(od.addedIn?.t);

  const sections: NavSection[] = [
    { id: 'question', label: '问题与推荐' },
    ...(od.tasks.length > 0 ? [{ id: 'tasks', label: '涉及任务', count: od.tasks.length }] : []),
    { id: 'decision', label: od.state === 'decided' ? '决定' : '状态' },
    { id: 'lifecycle', label: '生命周期', count: steps.length },
    ...(od.src ? [{ id: 'source', label: '原文' }] : []),
    { id: 'mentions', label: '被提及' },
  ];

  return (
    <EntityShell
      sections={sections}
      asOfNote="状态、决定与生命周期按当日；问题与推荐取最新数据。"
      header={
        <EntityHeader
          entity={od}
          kicker={od.number}
          title={title}
          doc={headerDoc(atlas, od)}
          chain={[]}
          badges={
            <>
              <OdStateBadge od={od} />
              <AsOfStamp now={now && now.state !== od.state ? <OdStateBadge od={now} size="sm" /> : undefined} />
              <Badge variant="muted" title="状态从哪里读出">{STATE_SOURCE_LABEL[od.stateSource ?? 'none'] ?? od.stateSource}</Badge>
              {!od.present && <Badge variant="dashed">已不在状态页的表中</Badge>}
              {od.decidedDay && (
                <Badge variant="outline">
                  <CalendarDays aria-hidden />
                  {od.decidedDay} 决定
                </Badge>
              )}
            </>
          }
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            {od.addedIn && (
              <Fact label="加入">
                <Stamp t={od.addedIn.t} pr={od.addedIn.pr} />
              </Fact>
            )}
            {od.removedIn && (
              <Fact label="移出">
                <Stamp t={od.removedIn.t} pr={od.removedIn.pr} />
              </Fact>
            )}
            {waited !== undefined && (
              <Fact label={od.state === 'open' && od.present ? '已待决' : '待决'}>
                <span className="tabular">{waited} 天</span>
              </Fact>
            )}
            <Fact label="涉及任务">{od.tasks.length > 0 ? <ChipRow ids={od.tasks} max={6} /> : <span className="text-ink-3">无</span>}</Fact>
          </div>
        </EntityHeader>
      }
      aside={
        <AsideCard>
          <AsideBadges>
            <OdStateBadge od={od} size="sm" />
          </AsideBadges>
          {addedDay && <AsideRow label="加入">{addedDay}</AsideRow>}
          {od.decidedDay && <AsideRow label="决定">{od.decidedDay}</AsideRow>}
          {waited !== undefined && <AsideRow label="待决天数">{waited}</AsideRow>}
          <AsideRow label="涉及任务">{od.tasks.length}</AsideRow>
        </AsideCard>
      }
    >
      <PageSection id="question" title="问题与推荐" description="“待负责人决定”表中这一行的问题、关注点与推荐">
        <Panel className="min-w-0 divide-y divide-line">
          <div className="flex min-w-0 flex-col gap-2 px-4 py-3.5 md:px-5">
            {od.question ? (
              <MarkdownView text={od.question} docPath={askedSrc(od)?.path} sha={askedSrc(od)?.sha} className="text-[14.5px] leading-relaxed" />
            ) : added ? (
              <>
                <p className="text-[14.5px] leading-relaxed text-ink-1">{added}</p>
                <Muted className="text-xs">
                  这一行已从表中删除，状态页不再写问题；以上取自加入它的变更（
                  {od.addedIn?.pr ? <EntityChip id={od.addedIn.pr} size="sm" showTitle={false} /> : '提交'}
                  ）的说明，可能被截断。
                </Muted>
                {od.src && od.addedIn && addedPage && (
                  <SourceLink src={{ ...od.src, path: addedPage, sha: od.addedIn.commit, line: undefined, endLine: undefined }} label="在 GitHub 打开加入时的状态页" />
                )}
              </>
            ) : (
              <Muted>状态页没有保留这一问题的原文。</Muted>
            )}
            {od.fromRow && od.question && (
              <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-ink-3" data-testid="od-from-row">
                现行状态页已不写这一行的问题，以上取自它在待决表中的最后一版
                <SourceLink src={od.fromRow} label={`${od.fromRow.path.split('/').pop()} 第 ${od.fromRow.line ?? '?'} 行 @ ${od.fromRow.sha.slice(0, 7)}`} />
              </p>
            )}
            {od.concerns && od.concerns !== '—' && (
              <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:gap-3">
                <span className="shrink-0 pt-0.5 text-xs text-ink-3">关注点</span>
                <MarkdownView text={od.concerns} docPath={askedSrc(od)?.path} className="min-w-0 text-[13px] text-ink-2" />
              </div>
            )}
          </div>
          {(od.recommendation || od.state === 'open') && (
          <div id="recommendation" className="flex min-w-0 gap-3 bg-wash/50 px-4 py-3 md:px-5">
            <ThumbsUp className="mt-1 size-4 shrink-0 text-ink-3" aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 text-xs font-medium text-ink-3">推荐</div>
              {od.recommendation ? (
                <MarkdownView text={od.recommendation} docPath={askedSrc(od)?.path} sha={askedSrc(od)?.sha} className="text-[13.5px] leading-relaxed" />
              ) : (
                <span className="text-[13px] text-ink-3">状态页没有写推荐。</span>
              )}
            </div>
          </div>
          )}
        </Panel>
      </PageSection>

      {od.tasks.length > 0 && (
        <PageSection id="tasks" title="涉及任务" count={od.tasks.length} description="这条待决事项点名的任务（当前状态）">
          <EntityRows
            ids={od.tasks}
            label="涉及任务"
            badges={e => {
              const w = workOf(e);
              return w ? <StatusBadge work={w} size="sm" /> : null;
            }}
          />
        </PageSection>
      )}

      <DecisionSection od={od} concluders={concluders} waited={waited} />

      <PageSection id="lifecycle" title="生命周期" count={steps.length} description="加入待决定表、状态变化与移出各由哪次 casxi-build 合并写入">
        {steps.length > 0 ? (
          <Panel className="px-4 py-4 md:px-5">
            <Lifecycle steps={steps} docPath={pageAt} />
          </Panel>
        ) : (
          <Muted>没有读到这一行的历史。</Muted>
        )}
      </PageSection>

      <SourceRowSection entity={od} label="待负责人决定" />
      <MentionsSection target={od.id} />
    </EntityShell>
  );
}

function DecisionSection({ od, concluders, waited }: { od: OwnerDecision; concluders: string[]; waited?: number }) {
  const decided = od.state === 'decided';
  const by = (od.decidedBy ?? []).filter(id => !concluders.includes(id));
  const items: FactItem[] = [
    { key: 'day', label: '决定日', value: od.decidedDay },
    { key: 'adr', label: '结案的 ADR', wide: true, value: concluders.length > 0 && <ChipRow ids={concluders} /> },
    { key: 'by', label: '由此决定', wide: true, value: by.length > 0 && <ChipRow ids={by} /> },
    {
      key: 'text', label: '状态页的说明', wide: true,
      value: od.decidedText && <MarkdownView text={od.decidedText} docPath={cellSrc(od)?.path} sha={cellSrc(od)?.sha} className="text-[13px]" />,
    },
  ];
  return (
    <PageSection
      id="decision"
      title={decided ? '决定' : '状态'}
      description={decided ? '负责人的决定由哪些 ADR、记录或计划写下' : undefined}
    >
      {decided ? (
        <Panel className="px-4 py-1">
          <FactGrid items={items} columns={1} />
        </Panel>
      ) : (
        <Panel className="flex min-w-0 items-start gap-3 px-4 py-3.5">
          <Hourglass className="mt-0.5 size-4 shrink-0" style={{ color: 'var(--st-warning)' }} aria-hidden />
          <div className="min-w-0 text-[13px] leading-relaxed text-ink-1">
            尚未决定
            {waited !== undefined && <span className="text-ink-2">，已在待决定表中 {waited} 天</span>}
            。{concluders.length > 0 && (
              <span className="ml-1 inline-flex flex-wrap items-center gap-1 text-ink-2">
                结案的 ADR：<ChipRow ids={concluders} />
              </span>
            )}
          </div>
        </Panel>
      )}
    </PageSection>
  );
}
