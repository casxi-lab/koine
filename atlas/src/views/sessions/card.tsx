// What the cards of the launcher's sessions have in common, those of Claude Code (./Controlled.tsx) and those in the Antigravity App (./InApp.tsx).

import { RotateCw, TriangleAlert } from 'lucide-react';
import { numberOf } from '@/board/board';
import { EntityLink } from '@/components/EntityLink';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { useAtlas } from '@/data';
import { Sign } from '@/views/commands/Sign';
import { HIT } from '@/views/task/ui';

/** Where a link to one leads, below the bar at the top. */
export const PLACE = 'min-w-0 scroll-mt-[calc(var(--nav-h)+0.75rem)]';
export const CARD = 'flex min-w-0 flex-col gap-2.5 p-4', HEAD = 'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] text-ink-3', ACTS = 'flex min-w-0 flex-wrap items-center gap-2 pt-0.5 pointer-coarse:gap-y-3';
/** One that was put away: a line. */
export const LINE = `${PLACE} px-4 py-2.5 text-[13px] leading-snug`, LINE_HEAD = 'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3';

export const Restart = ({ session, shut, gone }: { session: string; shut: boolean; gone?: boolean }) => <Sign gone={gone} what={{ act: 'restart', about: session }} size="sm" disabled={shut}><RotateCw aria-hidden />重启</Sign>;

/** Its project and its number. */
export function TaskMark({ task }: { task: string }) {
  const atlas = useAtlas(), project = task.slice(0, task.indexOf('/'));
  return <><ProjectBadge project={project} size="sm" /><EntityLink id={task} preview={false} className={`${HIT} font-mono text-[11px] text-ink-1`}>{numberOf(atlas, project, task)}</EntityLink></>;
}
export function TaskTitle({ task }: { task: string }) {
  return <RichTitle text={useAtlas().getAs(task, 'task')?.title ?? task} />;
}

/** What it was to run with and, where that is not the same, what it runs with. */
export const Runs = ({ of }: { of: readonly { name: string; asked: string; actual?: string }[] }) => of.length > 0 && (
  <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] leading-snug text-ink-2" data-cell="tuning">
    {of.map(t => (
      <li key={t.name} className={t.actual ? 'font-medium text-ink-1' : undefined}>
        {t.actual && <TriangleAlert aria-hidden className="mr-1 inline size-3.5 align-[-2px]" style={{ color: 'var(--st-warning)' }} />}
        {t.name}：{t.actual ? `定的是 ${t.asked}，读回来是 ${t.actual}` : t.asked}
      </li>
    ))}
  </ul>
);
