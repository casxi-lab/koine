// 发消息 (koine/0.4/A02/T02, design row 30): beside a session of the launcher's and on the page of its task. Nothing where no launcher is, or
// one that can hear no answer.

import { canTalk, type LauncherNow } from '@/board/launcher';
import type { ButtonProps } from '@/components/ui/button';
import type { SessionReport } from '../../../launcher/protocol.ts';
import { Sign } from './Sign';

export function Say({ to: s, launcher, size }: { to: SessionReport; launcher: LauncherNow; size: ButtonProps['size'] }) {
  if (!canTalk(launcher) || s.status === 'lost') return null;
  return <Sign what={{ say: s.session }} size={size} disabled={s.oldChannel} says={s.oldChannel && '先重启这个会话，才能发消息'}>发消息</Sign>;
}
