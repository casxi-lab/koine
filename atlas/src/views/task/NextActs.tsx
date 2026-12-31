// The buttons of 下一步 where a launcher carries out what the owner signs (koine/0.4/A02/T01, design rows 66, 67 and 69): the step, or
// why it is not to be signed here and the text for the session that does it; 先停一下 and 继续; and the session the task has there.

import { Play } from 'lucide-react';
import { Link } from 'react-router';
import { accountOf, actsOf, awayText, statusOf, wayOf } from '@/board/acts';
import type { LauncherNow } from '@/board/launcher';
import { sessionsOf } from '@/board/sessions';
import type { NextCard } from '@/board/task';
import { Button } from '@/components/ui/button';
import { useAtlas } from '@/data';
import type { LiveState } from '@/data/live';
import { formatTime } from '@/lib/format';
import { AppLink, CopyText } from '@/views/commands/copy';
import { Sign } from '@/views/commands/Sign';
import { controlledId } from '@/views/sessions/controlled-id';
import type { EntityId } from '@shared/model';
import { HIT } from './ui';

const SHUT = 'border border-dashed border-line-strong text-ink-3 disabled:opacity-100';

export function NextActs({ id, live, launcher, next: n }: { id: EntityId; live: LiveState; launcher: LauncherNow; next: NextCard }) {
  const atlas = useAtlas(), view = sessionsOf(atlas, live);
  const { own, paused, acts } = actsOf(launcher, id), away = awayText(launcher, t => formatTime(t));
  const subject = n.action === 'gate' ? id.split('/').slice(0, 2).join('/') : id;
  const way = n.action ? wayOf(launcher, view, { subject, action: n.action }) : undefined;
  const signs = way?.by === 'dispatch' || way?.by === 'session' || way?.by === 'lead';
  const says = !way ? n.why : way.by === 'dispatch' ? (way.own ? '续上原来的会话再送' : '点开选账号') : way.by === 'session' ? '送进它的会话' : way.by === 'lead' ? `签完由你交给项目会话 ${way.lead}` : way.by === 'hand' ? undefined : way.why;
  return (
    <div className="flex min-w-0 flex-col gap-2.5 border-t border-line pt-2.5 [[data-cell=brief]+&]:border-t-0 [[data-cell=brief]+&]:pt-0" data-testid="next-acts" data-way={way?.by}>
      {own && (
        <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="own">
          调度程序开的会话：<Link to={`/sessions#${controlledId(own.session)}`} className={`${HIT} text-ink-1 underline decoration-line-strong underline-offset-2`}>{accountOf(view, own.account)}</Link>，{statusOf(own)}
        </p>
      )}
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        {signs && <Sign what={{ step: subject }} size="lg" variant="primary">{n.button}</Sign>}
        {paused && <Sign what={{ act: 'resume', about: id }} size="lg" variant="primary" disabled={away !== undefined}><Play aria-hidden />继续</Sign>}
        {(way?.by === 'copy' || way?.by === 'lead') && <><CopyText text={() => n.brief} /><AppLink to={way.app} lead={way.by === 'lead' || way.leads} /></>}
        {!signs && !paused && way?.by !== 'copy' && <Button disabled size="lg" variant="subtle" className={SHUT}>{n.button}</Button>}
        {acts.includes('pause') && <Sign what={{ act: 'pause', about: id }} size="lg" disabled={away !== undefined}>先停一下</Sign>}
        {says && <span className="min-w-0 text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="says">{says}</span>}
      </div>
      {away && <p className="text-[12px] text-ink-2" data-cell="away">{away}：先停一下与继续现在不能签{signs ? '，这一步签了先排着' : ''}</p>}
    </div>
  );
}
