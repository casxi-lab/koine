// 待你决定 on the overview, as it follows the ledger and the sessions while the page is open: the first three things that
// wait for the owner, and one more beside one that is open. What the project's session does and the questions that can wait
// are a line of numbers, for they are on the page itself.

import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { noteOf } from '@/board/alerts';
import { carries, launcherOf } from '@/board/launcher';
import { sessionsOf, timesOf } from '@/board/sessions';
import { noneText, owing, partOf, todosOf } from '@/board/todo';
import { Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAtlas } from '@/data';
import type { LiveState } from '@/data/live';
import { cn } from '@/lib/cn';
import { useKept } from '@/lib/kept';
import { TodoList } from './Todos';

const FIRST = 3;

/** `start`: how many tasks can begin, the figure of 合计; undefined: that is not known. */
export function LiveAsks({ live, now, start = 0 }: { live: LiveState; now: number; start?: number }) {
  const atlas = useAtlas();
  const [open, setOpen] = useKept<string | null>(null);
  if (live.phase === 'connecting') {
    return (
      <div data-testid="asks">
        <Section title="待你决定"><div className="grid gap-3 lg:grid-cols-3" aria-busy="true">{[0, 1, 2].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}</div></Section>
      </div>
    );
  }
  const { mine, lead, starts, later } = todosOf(atlas, live);
  const view = sessionsOf(atlas, live), unread = partOf(view);
  const at = mine.findIndex(t => t.key === open);
  // The open one takes a line of its own, and the fourth fills the one under it.
  const shown = mine.slice(0, at >= 0 && at < FIRST ? FIRST + 1 : FIRST);
  // What a batch or a close waits for stands in the row of its task below.
  const gates = lead.filter(a => a.kind === 'gate').length;
  const rest = [starts.length > 0 ? `另有 ${starts.length} 件可以开工，等你签，在待你决定里` : start > 0 && !carries(launcherOf(live)) && `另有 ${start} 件可以开工，由项目会话做`, gates > 0 && `可以过阶段门 ${gates}`, later.length > 0 && `不急的题 ${later.length}`].filter(Boolean).join('；');
  return (
    <div data-testid="asks">
      <Section
        title="待你决定" count={owing(atlas, live)} description={noteOf(live, now)}
        actions={
          <Link to="/decisions" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-mr-2.5 max-sm:-ml-2.5')} data-cell="all">
            {mine.length > shown.length ? `全部，另有 ${mine.length - shown.length} 件` : '去这一页'}<ChevronRight />
          </Link>
        }
      >
        {mine.length > 0 ? <TodoList todos={shown} live={live} times={timesOf(view, now)} open={open ?? undefined} onOpen={setOpen} side />
          : live.projection && <p className="text-[13px] text-ink-2" data-cell="none">{noneText(view)}</p>}
        {unread && <p className="mt-2 text-[12px] text-ink-3" data-cell="unread"><Names text={unread} /></p>}
        {rest && <p className="mt-2 text-[12px] text-ink-3" data-cell="rest">{rest}</p>}
      </Section>
    </div>
  );
}
