// 调度程序开的会话 (koine/0.4/A02/T01, design rows 62 and 69): the sessions of the launcher's, a card each: its task, its account, how it
// stands, what it runs with where that is not what was asked, and 停止 and 重启, each signed. Nothing is here without one.

import { ArrowUpRight, MonitorPlay, OctagonPause, RotateCw, Square, TriangleAlert } from 'lucide-react';
import { accountOf, awayText, careOf, rowOfOwn, sessionActs, statusOf, tuningOf } from '@/board/acts';
import { numberOf } from '@/board/board';
import type { LauncherNow } from '@/board/launcher';
import type { SessionsView } from '@/board/sessions';
import { EntityLink } from '@/components/EntityLink';
import { Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAtlas } from '@/data';
import { formatTime } from '@/lib/format';
import { Sign } from '@/views/commands/Sign';
import { WordBadge } from '@/views/lists/bits';
import { HIT } from '@/views/task/ui';
import type { SessionReport } from '../../../launcher/protocol.ts';
import { controlledId } from './controlled-id';

export function Controlled({ launcher, view }: { launcher: LauncherNow; view: SessionsView }) {
  if (launcher.is !== 'on' || launcher.sessions.length === 0) return null;
  const away = awayText(launcher, t => formatTime(t));
  return (
    <Section title="调度程序开的会话" id="controlled" count={launcher.sessions.length} description={away && `${away}，下面是那时的样子。停止与重启现在不能签。`}>
      <ul className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
        {launcher.sessions.map(s => <li key={s.session} id={controlledId(s.session)} className="min-w-0 scroll-mt-[calc(var(--nav-h)+0.75rem)]"><One of={s} view={view} paused={launcher.paused.includes(s.task)} away={away !== undefined} /></li>)}
      </ul>
    </Section>
  );
}

function One({ of: s, view, paused, away }: { of: SessionReport; view: SessionsView; paused: boolean; away: boolean }) {
  const atlas = useAtlas(), href = rowOfOwn(view, s)?.href, project = s.task.slice(0, s.task.indexOf('/')), acts = sessionActs(s), tuning = tuningOf(s);
  return (
    <Card className="flex min-w-0 flex-col gap-2.5 p-4" data-session={s.session} data-status={s.status}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] text-ink-3">
        <WordBadge on={s.status !== 'stopped'} icon={s.status === 'stopped' ? <Square aria-hidden className="size-3 shrink-0" /> : <MonitorPlay aria-hidden className="size-3 shrink-0" />}>{statusOf(s)}</WordBadge>
        {paused && <WordBadge on icon={<OctagonPause aria-hidden className="size-3 shrink-0" />}>先停一下</WordBadge>}
        <ProjectBadge project={project} size="sm" />
        <EntityLink id={s.task} preview={false} className={`${HIT} font-mono text-[11px] text-ink-1`}>{numberOf(atlas, project, s.task)}</EntityLink>
      </div>
      <h3 className="min-w-0 text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]"><RichTitle text={atlas.getAs(s.task, 'task')?.title ?? s.task} /></h3>
      <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]"><Names text={accountOf(view, s.account)} /> · 编号 <span className="font-mono text-[12px]">{s.session}</span></p>
      {tuning.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] leading-snug text-ink-2" data-cell="tuning">
          {tuning.map(t => (
            <li key={t.name} className={t.actual ? 'font-medium text-ink-1' : undefined}>
              {t.actual && <TriangleAlert aria-hidden className="mr-1 inline size-3.5 align-[-2px]" style={{ color: 'var(--st-warning)' }} />}
              {t.name}：{t.actual ? `定的是 ${t.asked}，读回来是 ${t.actual}` : t.asked}
            </li>
          ))}
        </ul>
      )}
      {careOf(s).map(text => (
        <p key={text} className="flex min-w-0 items-start gap-1.5 text-[13px] leading-snug text-ink-1" data-cell="care"><TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" style={{ color: 'var(--st-warning)' }} />{text}</p>
      ))}
      <div className="flex min-w-0 flex-wrap items-center gap-2 pt-0.5 pointer-coarse:gap-y-3">
        {acts.includes('stop') && <Sign what={{ act: 'stop', about: s.session }} size="sm" disabled={away}><Square aria-hidden />停止</Sign>}
        {acts.includes('restart') && <Sign what={{ act: 'restart', about: s.session }} size="sm" disabled={away}><RotateCw aria-hidden />重启</Sign>}
        {href && <a href={href} target="_blank" rel="noreferrer" className={buttonVariants({ size: 'sm', variant: 'ghost' })} data-cell="app">在 App 打开<ArrowUpRight aria-hidden /></a>}
      </div>
    </Card>
  );
}
