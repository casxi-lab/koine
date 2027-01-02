// The buttons of 下一步 where the site takes commands (koine/0.4/A02/T01, design rows 66, 67 and 69): the step, signed here. Where a
// launcher carries out what the owner signs there is more: why the step is not to be signed here and the text for the session that
// does it, 先停一下 and 继续, the session the task has there, and, folded, what can be done of the task besides.

import { ChevronDown, ChevronUp, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { actsOf, awayText, signedFor, wayOf, type Way } from '@/board/acts';
import { barredIn, barredOf } from '@/board/antigravity';
import { appStatusOf, inAppOf, statusOf, type LauncherNow } from '@/board/launcher';
import { accountOf, appAccountOf, sessionsOf } from '@/board/sessions';
import type { NextCard } from '@/board/task';
import { Button } from '@/components/ui/button';
import { useAtlas } from '@/data';
import type { LiveState } from '@/data/live';
import { formatTime } from '@/lib/format';
import { BarredButtons, SHUT } from '@/views/commands/Barred';
import { AppLink, CopyText } from '@/views/commands/copy';
import { Say } from '@/views/commands/Say';
import { Sign } from '@/views/commands/Sign';
import { controlledId } from '@/views/sessions/controlled-id';
import { OTHER_NAME, type Other } from '@shared/ledger/other';
import type { EntityId } from '@shared/model';
import { HIT } from './ui';

/** Where what is signed goes, or why it is not to be signed. `signed`: what was signed for it before, where he hands on the text himself. */
function saysOf(w: Way, removed: boolean, signed?: string): string {
  switch (w.by) {
    case 'hand': return signed ? `签过一条 ${signed}，${removed ? '做到哪一步看“命令”页' : '由你交给项目会话'}` : `${removed ? '调度程序拿掉了，' : ''}签完由你交给会话`;
    case 'dispatch': return w.own ? '续上原来的会话再送' : '点开选账号';
    case 'session': case 'app': return '送进它的会话';
    case 'lead': return signed ? `签过一条 ${signed}，由你交给项目会话 ${w.lead}` : `签完由你交给项目会话 ${w.lead}`;
    case 'copy': return signed ? `${w.why}。这一步签过一条 ${signed}，做到哪一步看“命令”页` : w.why;
    default: return w.why;
  }
}

export function NextActs({ id, live, launcher, next: n, others }: { id: EntityId; live: LiveState; launcher: LauncherNow; next: NextCard; others: readonly Other[] }) {
  const atlas = useAtlas(), view = sessionsOf(atlas, live);
  const { own, acts } = actsOf(launcher, id), inApp = inAppOf(launcher, id), resumes = acts.includes('resume'), away = awayText(launcher, t => formatTime(t));
  const subject = n.action === 'gate' ? id.split('/').slice(0, 2).join('/') : id;
  const way = n.action ? wayOf(launcher, view, { subject, action: n.action }) : undefined;
  const signs = way && way.by !== 'copy' && way.by !== 'none', signed = way && ['hand', 'copy', 'lead'].includes(way.by) ? signedFor(live, { target: n.action === 'gate' ? { stage: subject } : { task: id }, action: n.action!, batch: n.batch, last: live.projection?.groups.main.tasks[id]?.seq ?? 0 }) : undefined;
  const says = way ? saysOf(way, launcher.is === 'removed', signed) : n.why;
  return (
    <div className="flex min-w-0 flex-col gap-2.5 border-t border-line pt-2.5 [[data-cell=brief]+&]:border-t-0 [[data-cell=brief]+&]:pt-0" data-testid="next-acts" data-way={way?.by}>
      {(own ?? inApp) && (
        <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="own">
          它的会话是调度程序开的：<Link to={`/sessions#${controlledId((own ?? inApp!).session)}`} className={`${HIT} text-ink-1 underline decoration-line-strong underline-offset-2`}>{own ? accountOf(view, own.account) : appAccountOf(view, inApp!.account)}</Link>，{own ? statusOf(own) : appStatusOf(inApp!)}
        </p>
      )}
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        {n.action && <Sign gone={!signs} what={{ step: subject, which: n.action === 'open-batch' ? n.button : n.action }} size="lg" variant="primary" says={says}>{n.button}</Sign>}
        {(resumes || inApp) && <Sign gone={!resumes} what={{ act: 'resume', about: id }} size="lg" variant="primary" disabled={away !== undefined} says={says}><Play aria-hidden />继续</Sign>}
        {(way?.by === 'copy' || way?.by === 'lead') && <><CopyText text={() => n.brief} /><AppLink to={way.app} lead={way.by === 'lead' || way.leads} /></>}
        {!signs && !resumes && way?.by !== 'copy' && <Button disabled size="lg" variant="subtle" className={SHUT}>{n.button}</Button>}
        {!signs && !resumes && says && <span className="min-w-0 text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="says">{says}</span>}
        {(acts.includes('pause') || inApp) && <Sign gone={!acts.includes('pause')} what={{ act: 'pause', about: id }} size="lg" disabled={away !== undefined}>先停一下</Sign>}
        {own && <Say to={own} launcher={launcher} size="lg" />}
      </div>
      {away && <p className="text-[12px] text-ink-2" data-cell="away">{away}{inApp ? signs && '：这一步签了先排着' : `：先停一下与继续现在不能签${signs ? '，这一步签了先排着' : ''}`}</p>}
      <BarredButtons of={barredOf(launcher, id)} size="lg" />
      {others.length > 0 && !resumes && <Others id={id} of={others} launcher={launcher} />}
    </div>
  );
}

/** What can be done besides, a line until it is opened: it is seldom needed. */
function Others({ id, of, launcher }: { id: EntityId; of: readonly Other[]; launcher: LauncherNow }) {
  const [open, setOpen] = useState(false), Chevron = open ? ChevronUp : ChevronDown;
  return (
    <div className="min-w-0" data-cell="others">
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className={`${HIT} inline-flex min-h-7 items-center gap-1 text-[12px] text-ink-2 hover:text-ink-1`}>别的动作<Chevron aria-hidden className="size-3.5" /></button>
      {open && (
        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-3">
          {of.map(o => <Sign key={o} gone={barredIn(launcher, o, id) !== undefined} what={{ step: id, which: o, other: o }}>{OTHER_NAME[o]}</Sign>)}
          <BarredButtons of={barredOf(launcher, id, of)} size="md" />
        </div>
      )}
    </div>
  );
}
