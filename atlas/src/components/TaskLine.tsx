// What several pages show of a task in hand in the same words: the dot before its phase, how far its batch is, whom it
// waits for, and which session works on it (the progress board, the overview, the pages of a task and of the pull requests).

import { User } from 'lucide-react';
import { waitsFor } from '@/board/board';
import type { Card, Column } from '@/board/columns';
import type { SessionLine } from '@/board/sessions';
import { PHASES } from '@shared/ledger/kinds';
import { Names } from '@/components/Names';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';

export const clock = (t: string) => formatTime(t).slice(-5);

/** The number of a task, beside its project. */
export const TaskNumber = ({ children }: { children: string }) => <span className="shrink-0 rounded-md border border-line bg-wash px-1.5 font-mono text-[11px] leading-[18px] text-ink-1" data-cell="number">{children}</span>;

/** What the dot before a phase says, and its colour; the words beside it say the same. */
export const TONES = [['going', '在走', 'var(--st-good)'], ['you', '等你', 'var(--st-warning)'], ['else', '等别处', 'var(--axis)'], ['held', '阻塞', 'var(--st-critical)']] as const;
const toneOf = (c: Pick<Card, 'on'>, column: Column) => (column === 'yours' ? 'you' : column === 'blocked' ? 'held' : c.on !== undefined ? 'else' : 'going');

export function PhaseDot({ card, column }: { card: Pick<Card, 'on'>; column: Column }) {
  const [key, word, colour] = TONES.find(([k]) => k === toneOf(card, column))!;
  return <span aria-hidden title={word} data-tone={key} className="size-1.5 shrink-0 -translate-y-px rounded-full" style={{ background: colour }} />;
}

/** The 8 steps of a batch as a small bar: those behind it, the one it is at, those ahead. */
export function StepBar({ step, you, className }: { step: number; you?: boolean; className?: string }) {
  return (
    <span role="img" aria-label={`一批分 ${PHASES.length} 步，在第 ${step} 步`} data-step={step} className={cn('inline-flex shrink-0 items-center gap-0.5', className)}>
      {PHASES.map((p, i) => (
        <i key={p} className={cn('block h-1 w-2.5 rounded-full', i + 1 < step ? 'bg-good' : i + 1 > step ? 'bg-track' : you ? 'bg-warning' : 'bg-active')} />
      ))}
    </span>
  );
}

/**
 * Whom something waits for; where it is the owner the figure of a person stands before the words. `bare`: under a heading
 * that says 在等谁. `on`: what the ledger has it wait for, where the words are shorter.
 */
export function Waits({ waits, on, bare, className }: { waits: string; on?: string; bare?: boolean; className?: string }) {
  const you = waits.startsWith('你');
  return (
    <span data-cell="waits" data-you={you ? '1' : undefined} title={waitsFor(on ?? waits)} className={cn('inline-flex min-w-0 max-w-full items-center text-ink-2', className)}>
      {you ? (
        <>{!bare && '在等'}<User aria-hidden className={cn('size-3 shrink-0 text-warning', bare ? 'mr-1' : 'mx-1')} strokeWidth={2.5} /><span className="truncate font-medium text-ink-1">{waits}</span></>
      ) : <span className="truncate">{bare ? waits : waitsFor(waits)}</span>}
    </span>
  );
}

/**
 * `会话 Koine 0.4 A01/T02 等 2 个 · Claude Code 2 · north-2 · 忙 12 分钟`; where none has the task who leads the stage, `项目会话 Koine 0.4 · …`,
 * or that there is none. `phone`: in a card of the board there, where the space around it belongs to its link.
 */
export function SessionNote({ line: { kind, apart, session: s, more, last }, phone, className }: { line: SessionLine; phone?: boolean; className?: string }) {
  if (kind === 'unread') return <p data-cell="session" data-kind={kind} className={className}>会话：没有读数</p>;
  const name = s && (s.href ? (
    <a href={s.href} target="_blank" rel="noreferrer" title="在 App 打开"
      className={cn('relative z-10 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:content-[\'\']', phone ? 'pointer-coarse:after:-bottom-[15px] pointer-coarse:after:-top-3' : 'pointer-coarse:after:-inset-y-3.5')}>
      {s.name}
    </a>
  ) : <span className="text-ink-2">{s.name}</span>);
  return (
    <p className={cn('[overflow-wrap:anywhere]', phone && 'mt-1.5', className)} data-cell="session" data-kind={kind}>
      {kind === 'own' ? '会话 ' : s ? '项目会话 ' : '没有自己的会话'}
      {name}{more > 0 && ` 等 ${more + 1} 个`}
      {s && <> · <Names text={s.account} whole after=" ·" /> <span className="inline-block max-w-full">{s.status}</span></>}{last && `（到 ${clock(last)}）`}{apart && '；Antigravity 的会话没有读全'}
    </p>
  );
}
