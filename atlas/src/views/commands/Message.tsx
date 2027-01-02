// 消息 (koine/0.4/A02/T02): the box in which the owner writes to a session of the launcher's. It is the same on the page 命令, where he
// chooses the session, and in the sheet that opens beside a session and on the page of a task (./Say.tsx).

import { useId, useState } from 'react';
import { deafText } from '@/board/acts';
import { messageNote, stopNote } from '@/board/command';
import { appOf, statusOf } from '@/board/launcher';
import { accountOf } from '@/board/sessions';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import { cn } from '@/lib/cn';
import { noteText } from '@shared/ledger/advance';
import { Care, Exact } from './parts';
import type { useSigning } from './signing';

/** What was written and not signed, by its session: going to look something up on another page must not lose it. */
const written = new Map<string, string>();
/** Forget it: it is signed. */
export const forgetMessage = (session: string): void => void written.delete(session);

/** `session`: the one that it is for; without it he chooses. */
export function MessageForm({ signing: { launcher, view, onSay }, session }: { signing: ReturnType<typeof useSigning>; session?: string }) {
  const sessions = launcher.is === 'on' ? launcher.sessions.filter(s => s.status !== 'lost') : [];
  const [to, setTo] = useState(session ?? (sessions.length === 1 ? sessions[0].session : '')), [text, setText] = useState(written.get(to) ?? '');
  const id = useId(), said = messageNote(text), stop = stopNote(text), deaf = to === '' ? undefined : deafText(launcher, view, to), is = sessions.find(s => s.session === to);
  const change = (next: string, of = to) => {
    written.delete(to);
    written.set(of, next);
    setTo(of);
    setText(next);
  };
  const label = (s: (typeof sessions)[number]) => `${s.task}，${accountOf(view, s.account)}，${statusOf(s)}${s.archived ? '，归档了' : ''}`;
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="message-form">
      {session === undefined
        ? <Choice name="给哪个会话" value={to} options={[...(is ? [] : [{ value: to, label: '选一个' }]), ...sessions.map(s => ({ value: s.session, label: label(s) }))]} onChange={of => change(text || (written.get(of) ?? ''), of)} />
        : is && <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="to">给 {label(is)}</p>}
      {session === undefined && appOf(launcher)?.sessions.some(s => !s.archived) && <p className="min-w-0 text-[12px] text-ink-2" data-cell="in-app">Antigravity 的会话不在里面：这一版不做，到 App 里说。</p>}
      <div className="min-w-0">
        <label htmlFor={id} className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-[13px] text-ink-1">写什么<span className="min-w-0 text-[12px] text-ink-2">按会公开的来写：会话写记录时可能引用这段文字。</span></label>
        <textarea
          id={id} value={text} rows={4} onChange={e => change(e.target.value)} aria-invalid={said?.wrong} aria-describedby={said && `${id}-note`}
          className="mt-1 block w-full min-w-0 resize-y rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-1 hover:border-line-strong focus-visible:border-ink-1 focus-visible:outline-none max-md:text-base"
        />
        {said && <p id={`${id}-note`} className={cn('mt-1 text-[12px]', said.wrong ? 'text-critical-ink' : 'text-ink-2')} data-cell="note">{said.text}</p>}
        {said && !said.wrong && <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink-1 [overflow-wrap:anywhere]" data-cell="marked"><Exact text={noteText(text)} /></p>}
      </div>
      {stop && <Care cell="stop">{stop}</Care>}
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <Button size="lg" disabled={said?.wrong || noteText(text) === '' || to === '' || deaf !== undefined} data-cell="go" onClick={() => onSay(to, text)}>看一遍再签</Button>
        <span className="min-w-0 text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell={deaf ? 'deaf' : 'soon'}>{deaf ?? '签了就送。会话正忙时，它可能当场照做，也可能要等这一轮做完、再送一次才照做；撤得掉的时间很短。'}</span>
      </div>
    </div>
  );
}
