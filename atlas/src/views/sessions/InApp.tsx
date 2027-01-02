// The launcher's sessions in the Antigravity App, beside those of Claude Code (koine/0.4/A02/T04, design rows 26, 51, 54 and 56): how each is, 停止 and 重启, each
// signed, and what is not done there. Their accounts are none of Claude Code's, and take none of its seats. What is said of them: src/board/antigravity.ts.

import { ArrowUpRight, MonitorPlay, Square } from 'lucide-react';
import { endOf } from '@/board/acts';
import { appActs, appShut, barredOf, careInApp, modelInApp } from '@/board/antigravity';
import { appStatusOf, type LauncherNow } from '@/board/launcher';
import { ANTIGRAVITY, appAccountOf, type SessionsView } from '@/board/sessions';
import { Names } from '@/components/Names';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAtlas, useLive } from '@/data';
import { formatTime } from '@/lib/format';
import { BarredButtons } from '@/views/commands/Barred';
import { Care } from '@/views/commands/parts';
import { Sign } from '@/views/commands/Sign';
import { WordBadge } from '@/views/lists/bits';
import type { AppSession } from '../../../launcher/protocol.ts';
import { ACTS, CARD, HEAD, LINE, LINE_HEAD, Restart, Runs, TaskMark, TaskTitle } from './card';
import { controlledId } from './controlled-id';

/** `away`: the launcher does not answer, and nothing can be signed. */
interface Props { of: AppSession; view: SessionsView; launcher: LauncherNow; away: boolean }

export function InApp({ of: s, view, launcher, away }: Props) {
  const atlas = useAtlas(), live = useLive(), acts = appActs(s), shut = s.status === 'unread' ? appShut(launcher, view, s.account) : undefined;
  const cares = [...(shut && !away ? [`读不到：${shut}`] : []), ...careInApp(s, endOf(atlas, live, s.task) !== undefined)];
  return (
    <Card className={CARD} data-session={s.session} data-status={s.status} data-product="antigravity">
      <div className={HEAD}><WordBadge on={!['lost', 'unsure', 'unread'].includes(s.status)} icon={<MonitorPlay aria-hidden className="size-3 shrink-0" />}>{appStatusOf(s)}</WordBadge><TaskMark task={s.task} /></div>
      <h3 className="min-w-0 text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]"><TaskTitle task={s.task} /></h3>
      <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]"><Names text={appAccountOf(view, s.account)} /> · 编号 <span className="font-mono text-[12px]">{s.session}</span></p>
      <Runs of={modelInApp(s)} />
      {cares.map(text => <Care key={text} cell="care">{text}</Care>)}
      <div className={ACTS}>
        <Sign gone={!acts.includes('stop')} what={{ act: 'stop', about: s.session }} size="sm" disabled={away}><Square aria-hidden />停止</Sign>
        <Restart gone={!acts.includes('restart')} session={s.session} shut={away} />
        <a href={ANTIGRAVITY} target="_blank" rel="noreferrer" className={buttonVariants({ size: 'sm', variant: 'ghost' })} data-cell="app">打开 Antigravity<ArrowUpRight aria-hidden /></a>
      </div>
      <BarredButtons of={barredOf(launcher, s.session, ['message'])} size="sm" />
    </Card>
  );
}

/** One that was put away. */
export const AwayInApp = ({ of: s, view, away }: Props) => (
  <li id={controlledId(s.session)} data-session={s.session} data-status={s.status} data-product="antigravity" className={LINE}>
    <div className={LINE_HEAD}>
      <TaskMark task={s.task} />
      <span className="min-w-0"><Names text={appAccountOf(view, s.account)} /></span>
      <span className="tabular" data-cell="archived">{formatTime(s.archived!)} 归档</span>
    </div>
    <p className="mt-1 text-ink-1 [overflow-wrap:anywhere]"><TaskTitle task={s.task} /></p>
    {careInApp(s, true).map(text => <p key={text} className="mt-1 text-ink-2 [overflow-wrap:anywhere]" data-cell="care">{text}</p>)}
    {appActs(s).includes('restart') && <div className="mt-2"><Restart session={s.session} shut={away} /></div>}
  </li>
);
