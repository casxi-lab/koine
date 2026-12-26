// The progress board (koine/0.4/A01/T02 D1): what each project does now, what is held up and what waits for the owner.
// On a wide screen it is a table, a row for a project and a column for a state; where that would not fit it is a card for
// each project with the columns that have something. The rules are src/board/columns.ts.

import { useDeferredValue, useEffect } from 'react';
import { Link } from 'react-router';
import { cutOff } from '@/board/alerts';
import { COLUMNS, columnsOf, type Column, type Lane } from '@/board/columns';
import { PageHeader } from '@/components/Layout';
import { projectLabel, ProjectStripe } from '@/components/ProjectBadge';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, useAtlas, useLive } from '@/data';
import { cn } from '@/lib/cn';
import { useMediaQuery } from '@/lib/media';
import { AsOfNote } from '@/views/asof-ui';
import { useNow } from '@/views/overview/states';
import { Cards, EDGE } from './Cards';

const NAME: Record<Column, string> = { start: '可开工', active: '进行中', yours: '等你', blocked: '阻塞', done: '今日完成' };
const MEANS: Record<Column, string> = {
  start: '前置都已关闭，有活动位', active: '开了工，还没有关闭', yours: '要你回答、批准或处置', blocked: '等前置、实机或授权', done: '今天关闭的，过零点清空',
};
const totalOf = (lanes: readonly Lane[], c: Column) => lanes.reduce((n, x) => n + x.columns[c].length, 0);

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

  const lanes = live.phase === 'connecting' ? undefined : columnsOf(atlas, live, now);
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

const Dot = ({ column }: { column: Column }) =>
  (EDGE[column] ? <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: EDGE[column] }} /> : null);

/** The project, its stage, and how many of its tasks cannot begin yet. */
function Head({ lane: { project, stage, switched, later }, as: Name }: { lane: Lane; as: 'p' | 'h2' }) {
  const atlas = useAtlas();
  const version = atlas.get(`${project}@${stage}`)?.id;
  const link = 'relative text-inherit no-underline hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3 pointer-coarse:after:content-[\'\']';
  return (
    <>
      <Name className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[14px] font-semibold text-ink-1">
        <Link to={entityHref(project)} className={link}>{projectLabel(project)}</Link>
        {version && <Link to={entityHref(version)} className={cn(link, 'tabular font-normal text-ink-2')}>{stage}</Link>}
      </Name>
      <p className="mt-1 text-[11px] font-normal leading-snug text-ink-3" data-cell="later">
        {!later ? `${switched ? '现在读不到台账' : '还没有接入台账'}，看不到阶段和可开工的任务` : later.count > 0 && (
          <Link to={`/tasks?v=${later.versions.map(encodeURIComponent).join(',')}&w=PLANNED`} className={cn(link, 'underline decoration-line-strong underline-offset-2')}>
            还有 {later.count} 个不能开工{later.asked > 0 && `，其中 ${later.asked} 个等你回答`}
          </Link>
        )}
      </p>
    </>
  );
}

function Table({ lanes }: { lanes: Lane[] }) {
  const head = 'sticky top-[var(--nav-h)] z-[11] border-b border-line bg-wash px-2.5 py-2 text-left align-top first:rounded-tl-xl first:pl-4 last:rounded-tr-xl';
  return (
    <div className="rounded-xl border border-line bg-surface">
      <table className="w-full table-fixed border-separate border-spacing-0" data-testid="board-table">
        <caption className="sr-only">每个项目的任务，照现在的情况分列</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(head, 'w-36 text-[13px] font-medium text-ink-2')}>项目</th>
            {COLUMNS.map(c => (
              <th key={c} scope="col" className={head} data-count={c}>
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-1">
                  <Dot column={c} />{NAME[c]} <span className="tabular font-normal text-ink-3">{totalOf(lanes, c)}</span>
                </span>
                <span className="mt-0.5 block text-[11px] font-normal leading-snug text-ink-3">{MEANS[c]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lanes.map(lane => (
            <tr key={lane.project} data-lane={lane.project} className="group">
              <th scope="row" className="relative border-b border-line py-3 pl-4 pr-2.5 text-left align-top group-last:border-0">
                <ProjectStripe project={lane.project} className="absolute inset-y-0 left-0 rounded-none group-last:rounded-bl-xl" />
                <Head lane={lane} as="p" />
              </th>
              {COLUMNS.map(c => (
                <td key={c} data-col={c} className="border-b border-l border-line p-2 align-top group-last:border-b-0">
                  {lane.columns[c].length > 0 ? <Cards cards={lane.columns[c]} column={c} /> : <span className="block px-1 py-1 text-[13px] text-ink-3">—</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stack({ lanes }: { lanes: Lane[] }) {
  // The first place that has a card of the column: the projects stand below each other.
  const go = (c: Column) => document.querySelector(`[data-lane] [data-col="${c}"]`)?.scrollIntoView({ block: 'start' });
  return (
    <>
      <div className="mb-4 grid grid-cols-5 overflow-hidden rounded-xl border border-line bg-surface" role="group" aria-label="各列的张数，点了到第一处">
        {COLUMNS.map(c => {
          const n = totalOf(lanes, c);
          return (
            <button key={c} type="button" disabled={n === 0} onClick={() => go(c)} data-count={c}
              className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 border-l border-line first:border-l-0 enabled:hover:bg-wash">
              <span className={cn('tabular text-[17px] font-semibold leading-none', n > 0 ? 'text-ink-1' : 'text-ink-3')}>{n}</span>
              <span className="flex items-center gap-1 text-[11px] text-ink-2">{n > 0 && <Dot column={c} />}{NAME[c]}</span>
            </button>
          );
        })}
      </div>
      <div className="grid min-w-0 items-start gap-4 md:grid-cols-2">
        {lanes.map(lane => (
          <section key={lane.project} data-lane={lane.project} aria-label={projectLabel(lane.project)} className="relative min-w-0 overflow-hidden rounded-xl border border-line bg-surface py-3 pl-4 pr-3">
            <ProjectStripe project={lane.project} className="absolute inset-y-0 left-0 rounded-none" />
            <Head lane={lane} as="h2" />
            {COLUMNS.filter(c => lane.columns[c].length > 0).map(c => (
              <div key={c} data-col={c} className="mt-3 scroll-mt-[calc(var(--nav-h)+0.75rem)]">
                <h3 className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-ink-2">
                  <Dot column={c} />{NAME[c]} <span className="tabular font-normal text-ink-3">{lane.columns[c].length}</span>
                </h3>
                <Cards cards={lane.columns[c]} column={c} />
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
