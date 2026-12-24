// 待你决定: what waits for the owner, a card for each in the order of src/board/board.ts, the first three shown. A card
// is read here and acted on elsewhere: it leads to the task's or the decision's page, and names where the fact is from.

import { useState } from 'react';
import { Link } from 'react-router';
import { Section } from '@/components/Layout';
import { ProjectStripe, projectLabel } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { SourceMark } from '@/components/SourceMark';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { Ask } from '@/board/board';
import { entityHref, useAtlas } from '@/data';
import { relativeTime } from './model';

const FIRST = 3;

function AskCard({ ask: a, now }: { ask: Ask; now: number }) {
  const atlas = useAtlas();
  const title = <RichTitle text={a.title} />;
  const small = [a.id, a.batch !== undefined && a.kind !== 'open-batch' && `批 ${a.batch}`, a.at && relativeTime(a.at, undefined, now), a.note].filter(Boolean).join(' · ');
  return (
    <Card interactive className="relative flex h-full flex-col gap-1.5 overflow-hidden py-3 pl-4 pr-3 lg:min-h-[7.5rem]">
      <ProjectStripe project={a.project} className="absolute inset-y-0 left-0 rounded-none" />
      <div className="flex min-w-0 items-baseline justify-between gap-2">
        <span className="text-[13px] font-semibold text-ink-1" data-cell="word">{a.word}</span>
        <span className="shrink-0 text-[12px] text-ink-2">{projectLabel(a.project)}</span>
      </div>
      <h3 className="line-clamp-2 text-[14px] leading-snug text-ink-1 [overflow-wrap:anywhere]">
        {/* The link covers the card, so that a thumb finds it. A decision newer than the bundle has no page yet. */}
        {atlas.get(a.id) ? <Link to={entityHref(a.id)} className="text-inherit no-underline after:absolute after:inset-0 hover:underline">{title}</Link> : title}
      </h3>
      <div className="mt-auto flex min-w-0 items-end justify-between gap-2">
        <span className="line-clamp-2 min-w-0 text-[11px] leading-snug text-ink-3 [overflow-wrap:anywhere]">{small}</span>
        <SourceMark entity={a.source} className="relative z-10 shrink-0 bg-surface pointer-coarse:after:absolute pointer-coarse:after:-inset-3 pointer-coarse:after:content-['']" />
      </div>
    </Card>
  );
}

/** `asks` undefined: nothing has been read yet. `note`: what the reader has to know of how current they are. */
export function Asks({ asks, note, empty, now }: { asks?: Ask[]; note?: string; empty: string; now: number }) {
  const [all, setAll] = useState(false);
  const later = asks?.slice(FIRST).filter(a => a.kind === 'answer' && !a.holds).length ?? 0;
  const grid = 'grid min-w-0 gap-3 lg:grid-cols-3';
  return (
    <div data-testid="asks">
      <Section title="待你决定" count={asks?.length} description={note}>
        {!asks ? (
          <div className={grid} aria-busy="true">{[0, 1, 2].map(i => <Skeleton key={i} className="h-24 rounded-xl lg:h-[7.5rem]" />)}</div>
        ) : asks.length === 0 ? (
          <p className="text-[13px] text-ink-2">{empty}</p>
        ) : (
          <ul className={grid}>
            {(all ? asks : asks.slice(0, FIRST)).map(a => <li key={`${a.kind} ${a.id}`} data-ask={a.kind} data-id={a.id} className="min-w-0"><AskCard ask={a} now={now} /></li>)}
          </ul>
        )}
        {asks && asks.length > FIRST && (
          <Button variant="ghost" className="-ml-3 mt-2 max-md:h-11" aria-expanded={all} onClick={() => setAll(v => !v)}>
            {all ? '收起' : `另有 ${asks.length - FIRST} 项${later > 0 ? `（其中 ${later} 个问题不急）` : ''}`}
          </Button>
        )}
      </Section>
    </div>
  );
}
