// Small parts of the page 命令: a text with the characters that do not show marked, a line that says how something stands,
// and a line the owner writes.

import { CircleAlert, CircleCheck, Clock, TriangleAlert } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { lineNote, pieces, type Said } from '@/board/command';
import { loginHref } from '@/data';
import { cn } from '@/lib/cn';
import { Clamp } from '@/views/task/ui';

/** Every text that is signed is shown with this. */
export function Exact({ text }: { text: string }) {
  return pieces(text).map((p, i) => (typeof p === 'string' ? p : (
    <span key={i} className="mx-px rounded bg-wash-strong px-1 font-mono text-[0.85em] text-critical-ink" title="不显示的字符" data-unseen>{p.code}</span>
  )));
}

const TONE = { good: [CircleCheck, 'text-good'], bad: [CircleAlert, 'text-critical'], wait: [Clock, 'text-ink-3'] } as const;

export function SaidLine({ said }: { said: Said }) {
  const [Icon, colour] = TONE[said.tone];
  return (
    <div className="flex min-w-0 items-start gap-1.5 text-[13px] leading-snug">
      <Icon aria-hidden className={cn('mt-0.5 size-3.5 shrink-0', colour)} />
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <span className="text-ink-1" data-cell="said">{said.word}</span>
        {said.next && <p className="mt-0.5 text-[12px] text-ink-2" data-cell="next">{said.next}</p>}
      </div>
    </div>
  );
}

/** What somebody wrote, as text alone, the first lines of it until it is opened. Whatever it is made of, nothing of it is drawn outside its box. */
export const Words = ({ by, cell, children }: { by: string; cell: string; children: ReactNode }) => (
  <div className="min-w-0 rounded-md bg-wash px-3 py-2" data-cell={cell}>
    <p className="text-[11px] text-ink-3">{by}</p>
    <Clamp lines={6} className="mt-0.5" contentClassName="whitespace-pre-wrap text-[13px] leading-relaxed text-ink-1 [contain:paint] [overflow-wrap:anywhere]">{children}</Clamp>
  </div>
);
/** What a session answered to a message. */
export const Reply = ({ text }: { text: string }) => <Words by="会话写的" cell="reply">{text}</Words>;

/** What is to be seen to, and keeps nothing from being signed. */
export const Care = ({ cell, children }: { cell: string; children: ReactNode }) => (
  <p className="flex min-w-0 items-start gap-1.5 text-[13px] leading-snug text-ink-1 [overflow-wrap:anywhere]" data-cell={cell}><TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" style={{ color: 'var(--st-warning)' }} /><span className="min-w-0">{children}</span></p>
);

/** 自填 and 备注: they go into the ledger, which anyone can read. */
export function PublicLine({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const note = lineNote(value);
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-ink-1">
        {label}<span className="text-[12px] text-ink-3">这段文字会公开</span>
      </label>
      <textarea
        id={id} value={value} rows={2} onChange={e => onChange(e.target.value)} aria-invalid={note?.wrong} aria-describedby={note && `${id}-note`}
        className="mt-1 block w-full min-w-0 resize-y rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-1 hover:border-line-strong focus-visible:border-ink-1 focus-visible:outline-none max-md:text-base"
      />
      {note && <p id={`${id}-note`} className={cn('mt-1 text-[12px]', note.wrong ? 'text-critical-ink' : 'text-ink-2')} data-cell="note">{note.text}</p>}
    </div>
  );
}

export const LoginLink = () => (
  <a href={loginHref()} className="inline-flex min-h-11 items-center text-[13px] font-medium text-ink-1 underline underline-offset-2 md:min-h-8">重新登录</a>
);
