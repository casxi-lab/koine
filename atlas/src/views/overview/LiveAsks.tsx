// 待你决定 on the overview, as it follows the ledger and the sessions while the page is open: the first three things that
// wait for the owner, and one more beside one that is open. What the project's session does and the questions that can wait
// are a line of numbers, for they are on the page itself. It subscribes to the live channel by itself, so that an event
// draws it again and not the page around it.

import { ChevronRight } from 'lucide-react';
import { useDeferredValue } from 'react';
import { Link } from 'react-router';
import { noteOf } from '@/board/alerts';
import { sessionsOf, timesOf } from '@/board/sessions';
import { leadText, noneText, owing, partOf, todosOf } from '@/board/todo';
import { Section } from '@/components/Layout';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAtlas, useLive } from '@/data';
import { cn } from '@/lib/cn';
import { useKept } from '@/lib/kept';
import { useNow } from './states';
import { TodoList } from './Todos';

const FIRST = 3;

export function LiveAsks() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
  const [open, setOpen] = useKept<string | null>(null);
  if (live.phase === 'connecting') {
    return (
      <div data-testid="asks">
        <Section title="待你决定"><div className="grid gap-3 lg:grid-cols-3" aria-busy="true">{[0, 1, 2].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}</div></Section>
      </div>
    );
  }
  const { mine, lead, later } = todosOf(atlas, live);
  const view = sessionsOf(atlas, live), unread = partOf(view);
  const at = mine.findIndex(t => t.key === open);
  // The open one takes a line of its own, and the fourth fills the one under it.
  const shown = mine.slice(0, at >= 0 && at < FIRST ? FIRST + 1 : FIRST);
  const rest = [lead.length > 0 && `${leadText(lead)}，由项目会话做`, later.length > 0 && `不急的题 ${later.length}`].filter(Boolean).join('；');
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
        {unread && <p className="mt-2 text-[12px] text-ink-3" data-cell="unread">{unread}</p>}
        {rest && <p className="mt-2 text-[12px] text-ink-3" data-cell="rest">不用你动手的：{rest}</p>}
      </Section>
    </div>
  );
}
