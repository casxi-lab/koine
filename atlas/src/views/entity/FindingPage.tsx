// The finding page (/e/KD-72): number, project and version, state (icon + label, where the state
// was read), the lifecycle (registered by PR → state changes → removed by PR, or still on the
// page), the finding text, 建议归属 as written with the owner tasks and their state, where it came
// from (task, record, PR, batch, 来源 cell), the row in the status page, and who mentions it.

import { ArrowRightLeft, CalendarDays, Equal } from 'lucide-react';
import { useMemo } from 'react';
import type { Finding } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { useAtlasAt } from '@/views/atlasAt';
import { workOf } from '@/lib/entity';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import { cellSrc, statusPageAt } from '@/lib/ledger';
import { FindingStateBadge } from '@/views/task/ui';
import { AsOfStamp, StateChip } from '@/views/asof-ui';
import { SOURCE_FROM_LABEL, STATE_SOURCE_LABEL } from './labels';
import { Lifecycle, type LifeStep } from './Lifecycle';
import { MentionsSection } from './Mentions';
import type { NavSection } from './nav';
import { AsideBadges, AsideCard, AsideRow, EntityHeader, EntityShell } from './Shell';
import { EntityRows, headerDoc, SourceRowSection } from './source';
import { ChipRow, Fact, FactGrid, Muted, PageSection, Panel, Stamp, type FactItem } from './ui';

const stateLabel = (s: string) => (s === 'deleted' ? '从状态页删除' : (FINDING_STATE_LABEL as Record<string, string>)[s] ?? s);

/** Lifecycle steps of a register row (finding or owner decision). */
export function registerSteps(
  r: Pick<Finding, 'addedIn' | 'removedIn' | 'stateHistory' | 'present'>,
  label: (state: string) => string,
  current: string,
  removedNote?: React.ReactNode,
): LifeStep[] {
  const steps: LifeStep[] = [];
  const hist = r.stateHistory ?? [];
  const first = hist[0];
  if (r.addedIn) {
    steps.push({
      key: 'added', tone: 'start', t: r.addedIn.t, pr: r.addedIn.pr, commit: r.addedIn.commit,
      title: first && first.commit === r.addedIn.commit && first.state !== 'open' ? `登记（${label(first.state)}）` : '登记',
    });
  }
  for (const [i, h] of hist.entries()) {
    if (i === 0 && r.addedIn && h.commit === r.addedIn.commit) continue;
    if (h.state === 'deleted' || (r.removedIn && h.commit === r.removedIn.commit)) continue;
    steps.push({ key: `s${i}`, tone: 'change', t: h.t, pr: h.pr, commit: h.commit, title: `改为${label(h.state)}` });
  }
  if (r.removedIn) {
    steps.push({ key: 'removed', tone: 'end', t: r.removedIn.t, pr: r.removedIn.pr, commit: r.removedIn.commit, title: '从状态页删除', note: removedNote });
  } else if (r.present) {
    steps.push({ key: 'now', tone: 'now', title: `仍在状态页 · ${current}` });
  }
  return steps;
}

export function FindingPage({ finding: f }: { finding: Finding }) {
  const atlas = useAtlasAt();
  const steps = useMemo(() => registerSteps(f, stateLabel, FINDING_STATE_LABEL[f.state]), [f]);
  const sections: NavSection[] = [
    { id: 'finding', label: '发现' },
    { id: 'owner', label: '建议归属', count: f.ownerTasks.length + (f.rejectedBy?.length ?? 0) || undefined },
    { id: 'lifecycle', label: '生命周期', count: steps.length },
    { id: 'origin', label: '来源' },
    ...(f.src ? [{ id: 'source', label: '原文' }] : []),
    { id: 'mentions', label: '被提及' },
  ];

  return (
    <EntityShell
      sections={sections}
      asOfNote="状态、生命周期与归属任务的状态按当日；发现文本与来源取最新数据。"
      header={<FindingHeader f={f} />}
      aside={
        <AsideCard>
          <AsideBadges>
            <FindingStateBadge finding={f} />
          </AsideBadges>
          {f.day && <AsideRow label="登记日">{f.day}</AsideRow>}
          <AsideRow label="状态来源">{(STATE_SOURCE_LABEL[f.stateSource] ?? f.stateSource).split('（')[0]}</AsideRow>
          <AsideRow label="归属任务">{f.ownerTasks.length}</AsideRow>
          {f.rejectedBy && f.rejectedBy.length > 0 && <AsideRow label="已拒绝">{f.rejectedBy.length}</AsideRow>}
        </AsideCard>
      }
    >
      <PageSection id="finding" title="发现" description="状态页“发现登记”中这一行的“发现”一栏">
        <Panel className="px-4 py-3.5 md:px-5">
          <MarkdownView text={f.text} docPath={cellSrc(f)?.path} sha={cellSrc(f)?.sha} className="text-[13.5px] leading-relaxed" />
        </Panel>
        {(f.sameAs?.length || f.transferredTo) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {f.sameAs && f.sameAs.length > 0 && (
              <Fact label={<span className="inline-flex items-center gap-1"><Equal className="size-3.5" aria-hidden />同一发现</span>}>
                <ChipRow ids={f.sameAs} />
              </Fact>
            )}
            {f.transferredTo && (
              <Fact label={<span className="inline-flex items-center gap-1"><ArrowRightLeft className="size-3.5" aria-hidden />登记为</span>}>
                <ChipRow ids={[f.transferredTo, ...(f.transferredAlso ?? [])]} />
              </Fact>
            )}
          </div>
        )}
      </PageSection>

      <PageSection id="owner" title="建议归属" count={f.ownerTasks.length || undefined} description={`“建议归属”一栏原文，以及其中点名的任务${atlas.asOf ? '当日' : '当前'}的状态`}>
        <div className="flex min-w-0 flex-col gap-3">
          {f.owner ? (
            <Panel className="px-4 py-3 md:px-5">
              <MarkdownView text={f.owner} docPath={cellSrc(f)?.path} sha={cellSrc(f)?.sha} className="text-[13px]" />
            </Panel>
          ) : (
            <Muted>这一行没有写建议归属。</Muted>
          )}
          {f.ownerTasks.length > 0 && (
            <EntityRows
              ids={f.ownerTasks}
              label="归属任务"
              badges={e => {
                const w = workOf(e);
                return w ? <StatusBadge work={w} size="sm" /> : null;
              }}
            />
          )}
          {f.rejectedBy && f.rejectedBy.length > 0 && (
            <div className="flex min-w-0 flex-col gap-1.5" data-testid="finding-rejected">
              <div className="text-xs text-ink-3">
                <span className="font-medium text-ink-2">已拒绝</span> · 建议归属点名了这些任务，但写明它们没有承接（开工时拒绝、不纳入、不承接，或原建议已改）
              </div>
              <EntityRows
                ids={f.rejectedBy}
                label="已拒绝的任务"
                badges={e => {
                  const w = workOf(e);
                  return (
                    <span className="inline-flex items-center gap-1.5">
                      <Badge size="sm" variant="dashed">已拒绝</Badge>
                      {w && <StatusBadge work={w} size="sm" />}
                    </span>
                  );
                }}
              />
            </div>
          )}
        </div>
      </PageSection>

      <PageSection
        id="lifecycle"
        title="生命周期"
        count={steps.length}
        description={`登记、状态变化与删除各由哪次 casxi-build 合并写入（按首父提交重建）${atlas.asOf ? `；截至 ${atlas.asOf}` : ''}`}
      >
        {steps.length > 0 ? (
          <Panel className="px-4 py-4 md:px-5">
            <Lifecycle steps={steps} docPath={t => statusPageAt(f, t, atlas.docs.values())} />
          </Panel>
        ) : (
          <Muted>没有读到这一行的历史。</Muted>
        )}
      </PageSection>

      <OriginSection f={f} />
      <SourceRowSection entity={f} label="发现登记" />
      <MentionsSection target={f.id} />
    </EntityShell>
  );
}

function FindingHeader({ f }: { f: Finding }) {
  const atlas = useAtlasAt();
  const now = atlas.asOf ? atlas.latest.getAs(f.id, 'finding') : undefined;
  return (
    <EntityHeader
      entity={f}
      kicker={f.number}
      doc={headerDoc(atlas, f)}
      chain={f.version ? [f.version] : []}
      badges={
        <>
          <FindingStateBadge finding={f} className="h-6 px-2 text-xs" />
          <AsOfStamp now={now && (now.state !== f.state || now.present !== f.present) ? <FindingStateBadge finding={now} /> : undefined} />
          <Badge variant="muted" title="状态从哪里读出">
            {STATE_SOURCE_LABEL[f.stateSource] ?? f.stateSource}
          </Badge>
          {f.resolvedTable && <Badge variant="outline">在“已处置”表</Badge>}
          {f.stateFrom && (
            <span className="inline-flex items-center gap-1 text-xs text-ink-3" title="“状态”一栏写“同 KD-…”：状态与那一条相同">
              状态同 <EntityChip id={f.stateFrom} size="sm" showTitle={false} />
            </span>
          )}
          {f.day && (
            <Badge variant="outline">
              <CalendarDays aria-hidden />
              {f.day}
            </Badge>
          )}
        </>
      }
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        {f.addedIn && (
          <Fact label="登记">
            <Stamp t={f.addedIn.t} pr={f.addedIn.pr} />
          </Fact>
        )}
        {f.removedIn && (
          <Fact label="删除">
            <Stamp t={f.removedIn.t} pr={f.removedIn.pr} />
          </Fact>
        )}
        {f.sourceTask && (
          <Fact label="来源任务">
            <StateChip id={f.sourceTask} size="sm" statusIcon />
          </Fact>
        )}
      </div>
    </EntityHeader>
  );
}

function OriginSection({ f }: { f: Finding }) {
  const items: FactItem[] = [
    {
      key: 'task', label: '来源任务',
      value: f.sourceTask && (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <StateChip id={f.sourceTask} size="sm" statusIcon />
          {f.sourceBatch !== undefined && <Badge size="sm" variant="muted">批 {f.sourceBatch}</Badge>}
        </span>
      ),
    },
    { key: 'record', label: '登记它的记录', value: f.sourceRecord && <EntityChip id={f.sourceRecord} size="sm" /> },
    { key: 'pr', label: '来源 PR', value: f.sourcePr && <EntityChip id={f.sourcePr} size="sm" /> },
    { key: 'from', label: '来源的依据', value: f.sourceFrom && <span className="text-ink-2">{SOURCE_FROM_LABEL[f.sourceFrom] ?? f.sourceFrom}</span> },
    { key: 'text', label: '“来源”一栏', wide: true, value: f.sourceText && <MarkdownView text={f.sourceText} inline docPath={cellSrc(f)?.path} /> },
    { key: 'version', label: '版本', value: f.version && <EntityChip id={f.version} size="sm" /> },
  ];
  const any = items.some(i => i.value);
  return (
    <PageSection id="origin" title="来源" description="登记这条发现的任务、记录与 PR">
      {any ? (
        <Panel className="px-4 py-1">
          <FactGrid items={items} />
        </Panel>
      ) : (
        <Muted>状态页与记录都没有写明这条发现的来源。</Muted>
      )}
    </PageSection>
  );
}
