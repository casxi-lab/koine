// The progress board (koine/0.4/A01/T02 D1): what each project does now, what is held up and what waits for the owner.
// On a wide screen it is a table, a row for a project and a column for a state; where that would not fit it is a card for
// each project, a label before each task saying its state, those that wait for the owner first. There a project in which
// nothing waits for the owner and nothing is held up is one line until the reader opens it. The rules are src/board/columns.ts.

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useDeferredValue, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import { cutOff } from '@/board/alerts';
import { COLUMNS, columnsOf, type Column, type Lane } from '@/board/columns';
import { PageHeader } from '@/components/Layout';
import { ProjectBadge, projectLabel } from '@/components/ProjectBadge';
import { TONES } from '@/components/TaskLine';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, useAtlas, useLive } from '@/data';
import { cn } from '@/lib/cn';
import { useKept } from '@/lib/kept';
import { useMediaQuery } from '@/lib/media';
import { AsOfNote } from '@/views/asof-ui';
import { useNow } from '@/views/overview/states';
import { Cards, NAME } from './Cards';

const MEANS: Record<Column, string> = {
  start: '前置都已关闭，有活动位', active: '开了工，还没有关闭', yours: '要你回答、批准或处置', blocked: '等前置、实机或授权', done: '今天关闭的，过零点清空',
};
/** Of which nothing is to be shown: no card, and the tasks left wait for a finding. */
const bare = ({ columns, later, idle }: Lane) => !!idle && later?.count === 0 && COLUMNS.every(c => columns[c].length === 0);
/** undefined: there is none, and no ledger is read, which alone tells what can begin and most of what waits for the owner. */
function totalOf(lanes: readonly Lane[], c: Column): number | undefined {
  const n = lanes.reduce((sum, x) => sum + x.columns[c].length, 0);
  return n === 0 && (c === 'start' || c === 'yours') && lanes.every(x => !x.later) ? undefined : n;
}

export default function BoardView() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
  // Five columns beside the names of the projects want this much; a column of less breaks every title.
  const wide = useMediaQuery('(min-width: 1200px)');
  useEffect(() => {
    const prev = document.title;
    document.title = '进度看板 · atlas';
    return () => {
      document.title = prev;
    };
  }, []);

  const lanes = live.phase === 'connecting' ? undefined : columnsOf(atlas, live, now).filter(l => !bare(l));
  const note = !lanes ? undefined : live.projection ? cutOff(live, now) : '读不到台账，下面照数据包里的状态';
  return (
    <div className="min-w-0">
      <PageHeader title="进度看板" description="每个项目现在在做什么，哪几件卡住，哪几件在等你。">
        <AsOfNote>看板只有现在的情况，不随所选的日子变。</AsOfNote>
        {note && <p className="text-[13px] text-ink-2" data-testid="board-note">{note}</p>}
      </PageHeader>
      {!lanes ? <Loading /> : lanes.length === 0 ? <p className="text-[13px] text-ink-2">没有进行中的项目。</p> : wide ? <Table lanes={lanes} /> : <Stack lanes={lanes} />}
    </div>
  );
}

const Loading = () => (
  <div aria-busy="true" className="grid gap-3">
    {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-36 rounded-xl" />)}
  </div>
);

/** The two columns to be seen at a glance; the word beside it says the same. */
const DOT: Partial<Record<Column, string>> = { yours: 'var(--st-warning)', blocked: 'var(--st-critical)' };
const Dot = ({ column }: { column: Column }) =>
  (DOT[column] ? <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: DOT[column] }} /> : null);

const HIT = 'relative text-inherit no-underline hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3 pointer-coarse:after:content-[\'\']';

/** The project and its stage, each a link. */
function Name({ lane: { project, stage } }: { lane: Lane }) {
  const version = useAtlas().get(`${project}@${stage}`)?.id;
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
      <Link to={entityHref(project)} className={cn(HIT, 'inline-flex min-w-0')}><ProjectBadge project={project} /></Link>
      {version && <Link to={entityHref(version)} className={cn(HIT, 'tabular text-[12px] font-normal text-ink-2')}>{stage}</Link>}
    </span>
  );
}

/** How many of a project's tasks cannot begin yet, with a link to them; or that this is not to be seen. */
function Later({ lane: { switched, later } }: { lane: Lane }) {
  return (
    <p className="text-[11px] font-normal leading-snug text-ink-3" data-cell="later">
      {!later ? `${switched ? '现在读不到台账' : '还没有接入台账'}，看不到阶段和可开工的任务` : later.count > 0 && (
        <Link to={`/tasks?v=${later.versions.map(encodeURIComponent).join(',')}&w=PLANNED`} className={cn(HIT, 'underline decoration-line-strong underline-offset-2')}>
          还有 {later.count} 个不能开工{later.asked > 0 && `，其中 ${later.asked} 个等你回答`}
        </Link>
      )}
    </p>
  );
}

function Table({ lanes }: { lanes: Lane[] }) {
  const head = 'sticky top-[var(--nav-h)] z-[11] border-b border-line bg-wash px-2.5 py-2 text-left align-top first:rounded-tl-xl first:pl-4 last:rounded-tr-xl';
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-2">
        {COLUMNS.map(c => (
          <span key={c} className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-0.5" data-total={c}><Dot column={c} />{NAME[c]} <b className="tabular font-semibold text-ink-1">{totalOf(lanes, c) ?? '—'}</b></span>
        ))}
        <p className="ml-auto flex gap-x-3 text-[11px] text-ink-3" data-testid="board-legend">
          {TONES.map(([key, word, colour]) => <span key={key} className="flex items-center gap-1"><span aria-hidden className="size-1.5 rounded-full" style={{ background: colour }} />{word}</span>)}
        </p>
      </div>
      <div className="rounded-xl border border-line bg-surface">
        <table className="w-full table-fixed border-separate border-spacing-0" data-testid="board-table">
          <caption className="sr-only">每个项目的任务，照现在的情况分列</caption>
          <thead>
            <tr>
              <th scope="col" className={cn(head, 'w-36 text-[13px] font-medium text-ink-2')}>项目</th>
              {COLUMNS.map(c => (
                <th key={c} scope="col" className={head} data-count={c}>
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-1">
                    <Dot column={c} />{NAME[c]} <span className="tabular font-normal text-ink-3">{totalOf(lanes, c) ?? '—'}</span>
                  </span>
                  <span className="mt-0.5 block text-[11px] font-normal leading-snug text-ink-3">{MEANS[c]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lanes.map(lane => (
              <tr key={lane.project} data-lane={lane.project} className="group">
                <th scope="row" className="border-b border-line py-2.5 pl-4 pr-2.5 text-left align-top group-last:border-0">
                  <div className="flex min-w-0 flex-col gap-1.5"><Name lane={lane} /><Later lane={lane} /></div>
                </th>
                {COLUMNS.map(c => (
                  <td key={c} data-col={c} className="border-b border-l border-line p-0 align-top group-last:border-b-0">
                    {lane.columns[c].length > 0 ? <Cards cards={lane.columns[c]} column={c} /> : <span className="block px-2.5 py-2.5 text-[13px] text-ink-3">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The states as a phone has them under each other. */
const ORDER: readonly Column[] = ['yours', 'active', 'blocked', 'start', 'done'];
/** Nothing in it waits for the owner and nothing is held up; of a project whose ledger is not read nothing says so. */
const calm = ({ columns, later }: Lane) => !!later && columns.yours.length === 0 && columns.blocked.length === 0;
const NONE: ReadonlySet<string> = new Set();

function Stack({ lanes }: { lanes: Lane[] }) {
  /** Of the calm ones, those that the reader has opened. */
  const [open, setOpen] = useKept(NONE);
  const set = (projects: string[], on: boolean) => setOpen(new Set(on ? [...open, ...projects] : [...open].filter(p => !projects.includes(p))));
  // The first place that has a task of the column: the projects stand below each other, and one that is shut hides its own.
  const go = (c: Column) => {
    flushSync(() => set(lanes.filter(x => x.columns[c].length > 0).map(x => x.project), true));
    document.querySelector(`[data-lane] [data-col="${c}"]`)?.scrollIntoView({ block: 'start' });
  };
  return (
    <>
      <div className="mb-4 grid grid-cols-5 overflow-hidden rounded-xl border border-line bg-surface" role="group" aria-label="各列的张数，点了到第一处">
        {COLUMNS.map(c => {
          const n = totalOf(lanes, c);
          return (
            <button key={c} type="button" disabled={!n} onClick={() => go(c)} data-count={c}
              className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 border-l border-line first:border-l-0 enabled:hover:bg-wash">
              <span className={cn('tabular text-[17px] font-semibold leading-none', n ? 'text-ink-1' : 'text-ink-3')}>{n ?? '—'}</span>
              <span className="flex items-center gap-1 text-[11px] text-ink-2">{!!n && <Dot column={c} />}{NAME[c]}</span>
            </button>
          );
        })}
      </div>
      <div className="grid min-w-0 items-start gap-3 md:grid-cols-2">
        {lanes.map(lane => {
          const quiet = calm(lane), shut = quiet && !open.has(lane.project), Chevron = shut ? ChevronDown : ChevronUp;
          return (
            <section key={lane.project} data-lane={lane.project} data-shut={shut ? '1' : undefined} aria-label={projectLabel(lane.project)} className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
              <div className="flex min-h-12 min-w-0 items-center gap-2 pl-3.5">
                <h2 className="shrink-0"><Name lane={lane} /></h2>
                {quiet ? (
                  <button type="button" aria-expanded={!shut} onClick={() => set([lane.project], shut)} className="flex min-h-12 min-w-0 flex-1 items-center justify-end gap-1.5 px-3.5 text-[12px] text-ink-2" data-cell="fold">
                    <span className="min-w-0 truncate">{shut ? ORDER.filter(c => lane.columns[c].length > 0).map(c => `${NAME[c]} ${lane.columns[c].length}`).join(' · ') || '没有在做的' : '收起'}</span>
                    <Chevron aria-hidden className="size-4 shrink-0 text-ink-3" />
                  </button>
                ) : <div className="ml-auto min-w-0 pr-3.5 text-right"><Later lane={lane} /></div>}
              </div>
              {!shut && ORDER.filter(c => lane.columns[c].length > 0).map(c => (
                <div key={c} data-col={c} className="scroll-mt-[calc(var(--nav-h)+0.75rem)] border-t border-line"><Cards cards={lane.columns[c]} column={c} phone /></div>
              ))}
              {quiet && !shut && lane.later!.count > 0 && <div className="border-t border-line px-3.5 py-2.5"><Later lane={lane} /></div>}
            </section>
          );
        })}
      </div>
    </>
  );
}
