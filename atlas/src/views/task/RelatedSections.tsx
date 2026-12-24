// Related ADRs and owner decisions of a task, a milestone or a version (src/views/entity/related.ts
// gathers them): one row per ADR (status, why it is related, the tasks it belongs to) and one row
// per owner decision (state, why it is related, the recommendation while open, the decision once
// decided). Decided owner decisions start collapsed when there are many.

import { useState } from 'react';
import type { EntityId } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { RichTitle } from '@/components/RichTitle';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { askedSrc } from '@/lib/entity';
import { ADR_STATUS_LABEL } from '@/lib/labels';
import { cellSrc } from '@/lib/ledger';
import { StateChip } from '@/views/asof-ui';
import { OdStateBadge } from '@/views/entity/OwnerDecisionPage';
import type { AdrVia, OdVia, RelatedAdr, RelatedOd } from '@/views/entity/related';
import { shortWorkId } from './model';
import { Clamp, HIT, Muted } from './ui';

const ADR_VIA: Record<AdrVia, string> = {
  task: '任务的记录引入或决定',
  record: '记录引入或决定',
  delivers: '交付其判据',
  authority: '“状态”一条链接本版计划或状态页',
};

const OD_VIA: Record<OdVia, string> = {
  task: '涉及任务',
  record: '由任务的记录决定',
  adr: '由相关 ADR 决定',
  register: '登记在本版状态页',
};

function TaskChips({ ids, relativeTo, limit = 4 }: { ids: EntityId[]; relativeTo?: EntityId; limit?: number }) {
  if (ids.length === 0) return null;
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-1">
      {ids.slice(0, limit).map(t => (
        <StateChip key={t} mono id={t} size="sm" statusIcon showTitle={false} label={relativeTo ? shortWorkId(t, relativeTo) : undefined} />
      ))}
      {ids.length > limit && <span className="text-ink-3">等 {ids.length} 项</span>}
    </span>
  );
}

export function RelatedAdrList({ rows, relativeTo, empty, showVia = true }: { rows: RelatedAdr[]; relativeTo?: EntityId; empty: string; showVia?: boolean }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return <Muted>{empty}</Muted>;
  const shown = all ? rows : rows.slice(0, 10);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <ul className="overflow-hidden rounded-xl border border-line bg-surface" data-testid="related-adrs">
        {shown.map(({ adr, via, tasks }) => (
          <li key={adr.id} className="flex min-w-0 flex-col gap-1 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4" data-adr={adr.id}>
            <div className="flex min-w-0 items-center gap-2">
              <EntityChip id={adr.id} size="sm" showTitle={false} className="shrink-0" />
              <EntityLink id={adr.id} className="min-w-0 flex-1 truncate text-[13px] no-underline hover:underline">
                <RichTitle text={adr.title} />
              </EntityLink>
              <Badge size="sm" variant={adr.status === 'accepted' ? 'outline' : 'dashed'} className="shrink-0">{ADR_STATUS_LABEL[adr.status]}</Badge>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
              {showVia && <span>{via.map(v => ADR_VIA[v]).join(' · ')}</span>}
              <TaskChips ids={tasks} relativeTo={relativeTo} />
              {adr.day && <span className="tabular ml-auto">{adr.day}</span>}
            </div>
          </li>
        ))}
      </ul>
      {rows.length > 10 && (
        <button type="button" onClick={() => setAll(v => !v)} className={cn(HIT, 'self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')}>
          {all ? '收起' : `显示全部 ${rows.length} 份`}
        </button>
      )}
    </div>
  );
}

export function RelatedOdList({ rows, relativeTo, empty, showVia = true }: { rows: RelatedOd[]; relativeTo?: EntityId; empty: string; showVia?: boolean }) {
  const open = rows.filter(r => r.od.state === 'open');
  const decided = rows.filter(r => r.od.state !== 'open');
  const [showDecided, setShowDecided] = useState(decided.length <= 4);
  if (rows.length === 0) return <Muted>{empty}</Muted>;
  const shown = showDecided ? rows : open;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {shown.length > 0 ? (
        <ul className="overflow-hidden rounded-xl border border-line bg-surface" data-testid="related-ods">
          {shown.map(({ od, via, tasks }) => {
            const title = od.title !== od.id && od.title !== od.number ? od.title : undefined;
            return (
              <li key={od.id} className="flex min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-2.5 last:border-b-0 md:px-4" data-od={od.id}>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <EntityChip id={od.id} size="sm" showTitle={false} className="shrink-0" />
                  <OdStateBadge od={od} size="sm" />
                  {title && (
                    <EntityLink id={od.id} className="min-w-0 flex-1 text-[13px] font-medium no-underline hover:underline">
                      <RichTitle text={title} />
                    </EntityLink>
                  )}
                </div>
                {od.state === 'open' && od.recommendation && (
                  <div className="flex min-w-0 items-baseline gap-1.5 text-[12px]">
                    <span className="shrink-0 rounded border border-line bg-wash px-1 text-[11px] text-ink-2">推荐</span>
                    <Clamp lines={2} contentClassName="text-ink-2">
                      <MarkdownView text={od.recommendation} inline docPath={askedSrc(od)?.path} />
                    </Clamp>
                  </div>
                )}
                {od.state !== 'open' && od.decidedText && (
                  <Clamp lines={2} contentClassName="text-[12px] leading-relaxed text-ink-2">
                    <MarkdownView text={od.decidedText} inline docPath={cellSrc(od)?.path} />
                  </Clamp>
                )}
                {(showVia || tasks.length > 0) && (
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
                    <span>{showVia ? via.map(v => OD_VIA[v]).join(' · ') : '涉及任务'}</span>
                    <TaskChips ids={tasks} relativeTo={relativeTo} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Muted>没有待决定的事项。</Muted>
      )}
      {decided.length > 4 && (
        <button type="button" onClick={() => setShowDecided(v => !v)} className={cn(HIT, 'self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')}>
          {showDecided ? '只看待决定的' : `另有 ${decided.length} 项已决定`}
        </button>
      )}
    </div>
  );
}
