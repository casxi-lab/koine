// 待你决定: what waits for the owner, a card for each in the order of src/board/board.ts: the first three on the overview,
// all of them by group on the page 待你决定. A card is read here and acted on elsewhere: it leads to the task's or the
// decision's page, and names where the fact is from; one for a merge has its pull request with the checks.

import { Fragment, useState } from 'react';
import { Link } from 'react-router';
import { Section } from '@/components/Layout';
import { ProjectStripe, projectLabel } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { SourceMark } from '@/components/SourceMark';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { askGroup, type Ask } from '@/board/board';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { Pull } from './LiveRows';
import { relativeTime } from './model';

const FIRST = 3;
/** Of the last group, which has no bound, so many are drawn until the reader asks for the rest. */
const LATER = 20;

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
      {a.pulls && (
        <p className={cn('text-[12px] leading-snug text-ink-3', a.pulls.length > 0 && 'pointer-coarse:py-3.5')} data-cell="ci">
          {a.pulls.length > 0 ? a.pulls.map((p, i) => <Fragment key={p.label}>{i > 0 && '，'}<Pull pull={p} /></Fragment>) : a.noPulls}
        </p>
      )}
      <div className="mt-auto flex min-w-0 items-end justify-between gap-2">
        <span className="line-clamp-2 min-w-0 text-[11px] leading-snug text-ink-3 [overflow-wrap:anywhere]">{small}</span>
        <SourceMark entity={a.source} className="relative z-10 shrink-0 bg-surface pointer-coarse:after:absolute pointer-coarse:after:-inset-3 pointer-coarse:after:content-['']" />
      </div>
    </Card>
  );
}

const GRID = 'grid min-w-0 gap-3 lg:grid-cols-3';

const Cards = ({ asks, now }: { asks: Ask[]; now: number }) => (
  <ul className={GRID}>
    {asks.map(a => <li key={`${a.kind} ${a.id}`} data-ask={a.kind} data-id={a.id} className="min-w-0"><AskCard ask={a} now={now} /></li>)}
  </ul>
);

function First({ asks, waiting, now }: { asks: Ask[]; waiting?: number; now: number }) {
  const [all, setAll] = useState(false);
  const later = asks.slice(FIRST).filter(a => askGroup(a) === 4).length;
  return (
    <>
      {waiting === 0 && <p className="mb-2 text-[13px] text-ink-2" data-cell="none">现在没有急着要你动手的：写“不急”的问题可以等，其余的由项目会话做。</p>}
      <Cards asks={all ? asks : asks.slice(0, FIRST)} now={now} />
      {asks.length > FIRST && (
        <Button variant="ghost" className="-ml-3 mt-2 max-md:h-11" aria-expanded={all} onClick={() => setAll(v => !v)}>
          {all ? '收起' : `另有 ${asks.length - FIRST} 项${later > 0 ? `（其中 ${later} 个问题不急）` : ''}`}
        </Button>
      )}
    </>
  );
}

/** What each group of askGroup is. */
const GROUP = { 1: '挡着在做的任务', 2: '可以过门或关闭', 3: '可以开工或开批', 4: '不急的问题' };

/** Of a group that is not the owner's to do, who does it. */
const BY: Partial<Record<keyof typeof GROUP, string>> = { 2: '由项目会话做，过门要你授权时会来问你', 3: '由项目会话做，不用你动手' };

/** All of them, under the heading of their group; of the last group, which is long, LATER at first, and it can be shut. */
function Groups({ asks, now }: { asks: Ask[]; waiting?: number; now: number }) {
  const [shut, setShut] = useState(false);
  const [all, setAll] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {([1, 2, 3, 4] as const).map(g => {
        const own = asks.filter(a => askGroup(a) === g);
        const rest = g === 4 && !all ? Math.max(0, own.length - LATER) : 0;
        return own.length > 0 && (
          <section key={g} data-ask-group={g} aria-label={GROUP[g]} className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <h3 className="text-[13px] font-medium text-ink-2">{GROUP[g]} <span className="tabular font-normal text-ink-3">{own.length}</span></h3>
              {BY[g] && <p className="text-[12px] text-ink-3" data-cell="by">{BY[g]}</p>}
              {g === 4 && <Button variant="ghost" size="sm" className="max-md:h-11" aria-expanded={!shut} onClick={() => setShut(v => !v)}>{shut ? '展开' : '收起'}</Button>}
            </div>
            {!(g === 4 && shut) && <Cards asks={rest > 0 ? own.slice(0, LATER) : own} now={now} />}
            {rest > 0 && !shut && <Button variant="ghost" className="-ml-3 mt-2 max-md:h-11" onClick={() => setAll(true)}>另有 {rest} 个</Button>}
          </section>
        );
      })}
    </div>
  );
}

/**
 * `waiting`: how many of the cards the owner has to act on (`forOwner`), beside the title; undefined where the ledger, which
 * alone says so, is not read. `asks` undefined: nothing has been read yet. `note`: what the reader has to know of how current they are. `whole`: all of them by group, not the first three.
 */
export function Asks({ asks, waiting, note, empty, now, title = '待你决定', whole }: {
  asks?: Ask[]; waiting?: number; note?: string; empty: string; now: number; title?: string; whole?: boolean;
}) {
  const List = whole ? Groups : First;
  return (
    <div data-testid="asks">
      <Section title={title} count={waiting} description={note}>
        {!asks ? (
          <div className={GRID} aria-busy="true">{[0, 1, 2].map(i => <Skeleton key={i} className="h-24 rounded-xl lg:h-[7.5rem]" />)}</div>
        ) : asks.length === 0 ? (
          <p className="text-[13px] text-ink-2">{empty}</p>
        ) : <List asks={asks} waiting={waiting} now={now} />}
      </Section>
    </div>
  );
}
