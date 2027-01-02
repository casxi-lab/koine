// 回答问题: the questions that wait for the owner, one open at a time, each a card as on 决定清单: its number, 待决定, its project,
// the day it was registered and its tasks, of which what is not known is left out. The question and the options are shown as
// they are signed (`Exact`), never as Markdown.

import { useState } from 'react';
import { flushSync } from 'react-dom';
import { lineNote, type questionAbout, type UnderWay } from '@/board/command';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { dayOfTime } from '@/data/asof';
import { CardDay, CardHead, CardTasks, OdStateBadge } from '@/views/lists/bits';
import type { Question } from '@shared/command/digest';
import { Exact, PublicLine } from './parts';

export interface Given { chosen: string[]; own: string; note: string }

/** What was written and not signed, by the question as it was asked: going to look something up on another page must not lose it. */
const written = new Map<string, Given>();
const keyOf = (q: Question) => JSON.stringify(q);

/** What stands under the question while it is open, in the card's last block; beside its button comes the one that shuts it. */
function Form({ question: q, onAsk }: { question: Question; onAsk: (g: Given) => void }) {
  const [given, setGiven] = useState<Given>(() => written.get(keyOf(q)) ?? { chosen: [], own: '', note: '' });
  const change = (more: Partial<Given>) => {
    const next = { ...given, ...more };
    written.set(keyOf(q), next);
    setGiven(next);
  };
  const wrong = [given.own, given.note].some(t => lineNote(t)?.wrong);
  return (
    <>
      <fieldset className="min-w-0 basis-full">
        <legend className="sr-only">选项</legend>
        {q.options.map(o => (
          <label key={o} className="flex min-h-11 min-w-0 cursor-pointer items-start gap-2.5 rounded-md px-2 py-2.5 text-[13px] leading-snug text-ink-1 hover:bg-wash md:min-h-8 md:py-1.5">
            <input
              type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[var(--ink-1)]" checked={given.chosen.includes(o)}
              onChange={e => change({ chosen: e.target.checked ? [...given.chosen, o] : given.chosen.filter(c => c !== o) })}
            />
            <span className="min-w-0 [overflow-wrap:anywhere]"><Exact text={o} /></span>
          </label>
        ))}
      </fieldset>
      <div className="min-w-0 basis-full"><PublicLine label="自填" value={given.own} onChange={own => change({ own })} /></div>
      <div className="min-w-0 basis-full"><PublicLine label="备注" value={given.note} onChange={note => change({ note })} /></div>
      <Button size="lg" disabled={wrong || (given.chosen.length === 0 && given.own.trim() === '')} data-cell="go" onClick={() => onAsk(given)}>看一遍再签</Button>
    </>
  );
}

/** Forget what was written for a question: it is signed. */
export const forget = (q: Question): void => void written.delete(keyOf(q));

/** `alone`: one question, open from the first. `about`: what the card has beside the question. `under`: the decisions with an answer under way; the ledger has them as open until that is in. */
export function Answer({ questions, about, under, onAsk, alone }: {
  alone?: true; questions: Question[] | null; about: (decision: string) => ReturnType<typeof questionAbout>; under: UnderWay; onAsk: (q: Question, g: Given) => void;
}) {
  const [open, setOpen] = useState(alone && questions?.[0]?.decision);
  // The button stands behind what it opens: the keyboard goes on from the first option. Only when it is pressed, for the
  // form also comes anew by itself, as when the question is put right, and he may be typing then.
  const press = (button: HTMLElement, decision: string, on: boolean) => {
    flushSync(() => setOpen(on ? undefined : decision));
    if (!on) button.closest('[data-question]')?.querySelector('input')?.focus();
  };
  if (!questions) return <p className="text-[13px] text-ink-2">站点现在读不到台账，问题列不出来。</p>;
  if (questions.length === 0) return <p className="text-[13px] text-ink-2">没有等你回答的问题。</p>;
  return (
    <div className="grid min-w-0 gap-3">
      {questions.map(q => {
        const signed = under.signed.has(q.decision), on = open === q.decision && !signed;
        const { project, tasks, at, by } = about(q.decision);
        return (
          <Card key={keyOf(q)} className="flex min-w-0 flex-col gap-3 p-4" data-question={q.decision}>
            <CardHead id={q.decision} state={<OdStateBadge state="open" />} project={project}>{at && <CardDay word="登记" day={dayOfTime(at)} />}</CardHead>
            {tasks.length > 0 && <div className="min-w-0 text-xs" data-cell="tasks"><CardTasks ids={tasks} /></div>}
            {by && <p className="text-[12px] text-ink-3 [overflow-wrap:anywhere]" data-cell="by">{by} 的会话问的</p>}
            <h3 className="min-w-0 whitespace-pre-wrap text-[14px] font-medium leading-relaxed text-ink-1 [overflow-wrap:anywhere]"><Exact text={q.question} /></h3>
            {q.earlier.length > 0 && <p className="text-[12px] text-ink-3 [overflow-wrap:anywhere]">前几轮：{q.earlier.join('、')}</p>}
            {!signed && under.unproven.has(q.decision) && <p className="text-[12px] text-ink-2">另有一条回答在等 Mac，还没有验过签名</p>}
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              {on && <Form question={q} onAsk={g => onAsk(q, g)} />}
              {signed
                ? <p className="text-[12px] text-ink-2">已经签了回答，结果在“最近的命令”里</p>
                : !alone && <Button size="lg" variant={on ? 'ghost' : 'secondary'} aria-expanded={on} onClick={e => press(e.currentTarget, q.decision, on)}>{on ? '收起' : '回答'}</Button>}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
