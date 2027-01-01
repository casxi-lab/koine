// 调度程序开的会话 (koine/0.4/A02/T01, design rows 62, 69, 78 and 81): the sessions of the launcher's, a card each: its task, its account, how it
// stands, what it runs with where that is not what was asked, how full its context is, and 停止 and 重启, each signed; before them those that lead a
// project's stage, of which one says when it is to be handed over (koine/0.4/A03/T01); above them how many seats are taken and whether the
// Mac's memory runs short, and under them, folded, those that were put away. Nothing is here without any of it.

import { ArrowUpRight, MonitorPlay, OctagonPause, RotateCw, Square, TriangleAlert } from 'lucide-react';
import { awayText, careOf, endOf, memoryText, openBeside, openStill, putAway, rowOfOwn, seatsText, seatsUnread, sessionActs, tuningOf } from '@/board/acts';
import { numberOf } from '@/board/board';
import { cardHint, contextText, leadId, leadTitle } from '@/board/handoff';
import { stands, statusOf, type LauncherNow } from '@/board/launcher';
import { accountOf, type SessionsView } from '@/board/sessions';
import { unwrittenSaid } from '@/board/unwritten';
import type { Group } from '@/board/usage';
import { EntityLink } from '@/components/EntityLink';
import { Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAtlas, useLive } from '@/data';
import { formatTime } from '@/lib/format';
import { Care, SaidLine } from '@/views/commands/parts';
import { Say } from '@/views/commands/Say';
import { Sign } from '@/views/commands/Sign';
import { Fold, WordBadge } from '@/views/lists/bits';
import { HIT } from '@/views/task/ui';
import { sessionNameOf } from '@shared/session-names';
import type { LeadReport, SessionReport } from '../../../launcher/protocol.ts';
import { controlledId } from './controlled-id';

/** `groups`: the quotas as they are at `now`. */
export function Controlled({ launcher, view, groups, now }: { launcher: LauncherNow; view: SessionsView; groups: Group[]; now: number }) {
  if (launcher.is !== 'on') return null;
  const [archived, sessions] = putAway(launcher.sessions), leads = launcher.leads ?? [], memory = memoryText(launcher.memory), unread = seatsUnread(view, launcher.seats);
  if (launcher.sessions.length === 0 && leads.length === 0 && !memory && !unread) return null;
  const away = awayText(launcher, t => formatTime(t)), seats = seatsText(view, launcher.seats);
  return (
    <Section title="调度程序开的会话" id="controlled" count={sessions.length + leads.length} description={away && `${away}，下面是那时的样子。停止与重启现在不能签。`}>
      <div className="grid min-w-0 gap-3">
        {memory && <Care cell="memory">{memory}</Care>}
        {unread ? <Care cell="seats">{unread}</Care> : seats && <p className="tabular min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="seats"><Names text={seats} /></p>}
        {sessions.length + leads.length > 0 && (
          <ul className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
            {leads.map(s => <li key={s.session} id={leadId(s.session)} className={PLACE}><Lead of={s} view={view} hint={cardHint(s, view, groups, now)} /></li>)}
            {sessions.map(s => (
              <li key={s.session} id={controlledId(s.session)} className={PLACE}>
                <One of={s} hint={cardHint(s, view, groups, now)} view={view} launcher={launcher} paused={launcher.paused.includes(s.task)} away={away !== undefined} beside={openBeside(launcher, view, s.task)} />
              </li>
            ))}
          </ul>
        )}
        {archived.length > 0 && (
          <Fold name="put-away" title={`归档的 ${archived.length} 个`} note="任务关闭了，不占位子">
            <p className="px-4 py-2.5 text-[13px] leading-relaxed text-ink-2">
              任务关闭以后空闲满 10 分钟，调度程序就把会话停掉，收到这里；已经停着的直接收。说过的话还在。App 里的那一条不会自己收起：到 <a href={APP} target="_blank" rel="noreferrer" className={`${HIT} text-ink-1 underline decoration-line-strong underline-offset-2`} data-cell="app">App 的会话列表</a> 里照标题找，标题是项目、版本与任务编号，如“{sessionNameOf(archived[0].task)}”。
            </p>
            <ul className="divide-y divide-line border-t border-line">{archived.map(s => <Away key={s.session} of={s} view={view} launcher={launcher} away={away !== undefined} beside={openBeside(launcher, view, s.task)} />)}</ul>
          </Fold>
        )}
      </div>
    </Section>
  );
}

/** Where a link to one leads, below the bar at the top. */
const PLACE = 'min-w-0 scroll-mt-[calc(var(--nav-h)+0.75rem)]';
/** Where the app lists its sessions. The way to one of them is not among what the site has of it. */
const APP = 'https://claude.ai/code';

const Restart = ({ of: s, shut }: { of: SessionReport; shut: boolean }) => <Sign what={{ act: 'restart', about: s.session }} size="sm" disabled={shut}><RotateCw aria-hidden />重启</Sign>;

/** One that was put away: a line. */
function Away({ of: s, view, launcher, away, beside }: { of: SessionReport; view: SessionsView; launcher: LauncherNow; away: boolean; beside?: string }) {
  const atlas = useAtlas(), project = s.task.slice(0, s.task.indexOf('/')), can = sessionActs(s).includes('restart');
  return (
    <li id={controlledId(s.session)} data-session={s.session} data-status={s.status} className={`${PLACE} px-4 py-2.5 text-[13px] leading-snug`}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3">
        <ProjectBadge project={project} size="sm" />
        <EntityLink id={s.task} preview={false} className={`${HIT} font-mono text-[11px] text-ink-1`}>{numberOf(atlas, project, s.task)}</EntityLink>
        <span className="min-w-0"><Names text={accountOf(view, s.account)} /></span>
        <span className="tabular" data-cell="archived">{formatTime(s.archived!)} 归档</span>
      </div>
      <p className="mt-1 text-ink-1 [overflow-wrap:anywhere]"><RichTitle text={atlas.getAs(s.task, 'task')?.title ?? s.task} /></p>
      {s.status === 'lost' ? <p className="mt-1 text-ink-2" data-cell="care">{statusOf(s)}</p> : careOf(s).map(text => <p key={text} className="mt-1 text-ink-2" data-cell="care">{text}</p>)}
      {can && <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2"><Restart of={s} shut={away || beside !== undefined} /><Say to={s} launcher={launcher} size="sm" />{beside && <span className="min-w-0 text-[12px] text-ink-2 [overflow-wrap:anywhere]" data-cell="beside">{beside}</span>}</div>}
    </li>
  );
}

/** Whether it runs, and how it stands. */
const Standing = ({ of: s }: { of: SessionReport | LeadReport }) => (
  <WordBadge on={!stands(s)} icon={stands(s) ? <Square aria-hidden className="size-3 shrink-0" /> : <MonitorPlay aria-hidden className="size-3 shrink-0" />}>{statusOf(s)}</WordBadge>
);
/** The account it is in, its number, and how full its context is while it runs. */
const Where = ({ of: s, view }: { of: SessionReport | LeadReport; view: SessionsView }) => (
  <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]">
    <Names text={accountOf(view, s.account)} /> · 编号 <span className="font-mono text-[12px]">{s.session}</span>{!stands(s) && <> · <span className="tabular" data-cell="context">{contextText(s.context)}</span></>}
  </p>
);
function Runs({ of: s }: { of: SessionReport | LeadReport }) {
  const tuning = tuningOf(s);
  return tuning.length > 0 && (
    <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] leading-snug text-ink-2" data-cell="tuning">
      {tuning.map(t => (
        <li key={t.name} className={t.actual ? 'font-medium text-ink-1' : undefined}>
          {t.actual && <TriangleAlert aria-hidden className="mr-1 inline size-3.5 align-[-2px]" style={{ color: 'var(--st-warning)' }} />}
          {t.name}：{t.actual ? `定的是 ${t.asked}，读回来是 ${t.actual}` : t.asked}
        </li>
      ))}
    </ul>
  );
}

/** One that leads a project's stage. Nothing can be signed for it here. */
function Lead({ of: s, view, hint }: { of: LeadReport; view: SessionsView; hint?: string }) {
  return (
    <Card className="flex min-w-0 flex-col gap-2.5 p-4" data-session={s.session} data-status={s.status}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] text-ink-3"><Standing of={s} /><ProjectBadge project={s.stage.slice(0, s.stage.indexOf('/'))} size="sm" /></div>
      <h3 className="min-w-0 text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]">{leadTitle(s)}</h3>
      <Where of={s} view={view} />
      <Runs of={s} />
      {hint && <Care cell="handoff">{hint}</Care>}
      {s.handed && <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="handed">已经交给 <Names text={accountOf(view, s.handed.account)} /> 的会话，编号 <span className="font-mono text-[12px]">{s.handed.session}</span></p>}
    </Card>
  );
}

/** What it reported and the ledger does not have. */
function Reports({ of: s }: { of: SessionReport }) {
  const lines = unwrittenSaid(s);
  return lines.length > 0 && (
    <div className="grid min-w-0 gap-1" data-cell="unwritten">
      <p className="text-[12px] text-ink-3">没有记进台账的，看板上看不到{[s.unwritten, s.refused].some(x => (x?.length ?? 0) >= 5) && '（只列最近几件）'}</p>
      {lines.map((said, i) => <SaidLine key={i} said={said} />)}
    </div>
  );
}

function One({ of: s, hint, view, launcher, paused, away, beside }: { of: SessionReport; hint?: string; view: SessionsView; launcher: LauncherNow; paused: boolean; away: boolean; /** Why it cannot be opened again now. */ beside?: string }) {
  const atlas = useAtlas(), live = useLive(), href = rowOfOwn(view, s)?.href, project = s.task.slice(0, s.task.indexOf('/')), acts = sessionActs(s);
  const cares = [...careOf(s, endOf(atlas, live, s.task)), ...[openStill(view, s)].flatMap(t => t ?? []), ...(beside && acts.includes('restart') ? [`重启不了：${beside}`] : [])];
  return (
    <Card className="flex min-w-0 flex-col gap-2.5 p-4" data-session={s.session} data-status={s.status}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] text-ink-3">
        <Standing of={s} />
        {paused && <WordBadge on icon={<OctagonPause aria-hidden className="size-3 shrink-0" />}>先停一下</WordBadge>}
        <ProjectBadge project={project} size="sm" />
        <EntityLink id={s.task} preview={false} className={`${HIT} font-mono text-[11px] text-ink-1`}>{numberOf(atlas, project, s.task)}</EntityLink>
      </div>
      <h3 className="min-w-0 text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]"><RichTitle text={atlas.getAs(s.task, 'task')?.title ?? s.task} /></h3>
      <Where of={s} view={view} />
      <Runs of={s} />
      {cares.map(text => <Care key={text} cell="care">{text}</Care>)}
      {hint && <Care cell="handoff">{hint}</Care>}
      <Reports of={s} />
      <div className="flex min-w-0 flex-wrap items-center gap-2 pt-0.5 pointer-coarse:gap-y-3">
        {acts.includes('stop') && <Sign what={{ act: 'stop', about: s.session }} size="sm" disabled={away}><Square aria-hidden />停止</Sign>}
        {acts.includes('restart') && <Restart of={s} shut={away || beside !== undefined} />}
        <Say to={s} launcher={launcher} size="sm" />
        {href && <a href={href} target="_blank" rel="noreferrer" className={buttonVariants({ size: 'sm', variant: 'ghost' })} data-cell="app">在 App 打开<ArrowUpRight aria-hidden /></a>}
      </div>
    </Card>
  );
}
