// 回答问题: the questions that wait for the owner, one open at a time.

import { useState } from 'react';
import { lineNote, type UnderWay } from '@/board/command';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Question } from '@shared/command/digest';
import { Exact, PublicLine } from './parts';

export interface Given { chosen: string[]; own: string; note: string }

/** What was written and not signed, by the question as it was asked: going to look something up on another page must not lose it. */
const written = new Map<string, Given>();
const keyOf = (q: Question) => JSON.stringify(q);

function Form({ question: q, onAsk }: { question: Question; onAsk: (g: Given) => void }) {
  const [given, setGiven] = useState<Given>(() => written.get(keyOf(q)) ?? { chosen: [], own: '', note: '' });
  const change = (more: Partial<Given>) => {
    const next = { ...given, ...more };
    written.set(keyOf(q), next);
    setGiven(next);
  };
  const wrong = [given.own, given.note].some(t => lineNote(t)?.wrong);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <fieldset className="min-w-0">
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
      <PublicLine label="自填" value={given.own} onChange={own => change({ own })} />
      <PublicLine label="备注" value={given.note} onChange={note => change({ note })} />
      <Button size="lg" className="self-start" disabled={wrong || (given.chosen.length === 0 && given.own.trim() === '')} onClick={() => onAsk(given)}>看一遍再签</Button>
    </div>
  );
}

/** Forget what was written for a question: it is signed. */
export const forget = (q: Question): void => void written.delete(keyOf(q));

/** `under`: the decisions with an answer under way; the ledger has them as open until that is in. */
export function Answer({ questions, under, onAsk }: { questions: Question[] | null; under: UnderWay; onAsk: (q: Question, g: Given) => void }) {
  const [open, setOpen] = useState<string>();
  if (!questions) return <p className="text-[13px] text-ink-2">站点现在读不到台账，问题列不出来。</p>;
  if (questions.length === 0) return <p className="text-[13px] text-ink-2">没有等你回答的问题。</p>;
  return (
    <div className="grid min-w-0 gap-3">
      {questions.map(q => {
        const signed = under.signed.has(q.decision), on = open === q.decision && !signed;
        return (
          <Card key={keyOf(q)} className="flex min-w-0 flex-col gap-2 px-4 py-3" data-question={q.decision}>
            <h3 className="min-w-0 whitespace-pre-wrap text-[14px] leading-snug text-ink-1 [overflow-wrap:anywhere]"><Exact text={q.question} /></h3>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-ink-3">{[q.decision, ...(q.earlier.length > 0 ? [`前几轮：${q.earlier.join('、')}`] : [])].join(' · ')}</span>
              {signed
                ? <span className="text-[12px] text-ink-2">已经签了回答，结果在“最近的命令”里</span>
                : <Button className="max-md:h-11" aria-expanded={on} onClick={() => setOpen(on ? undefined : q.decision)}>{on ? '收起' : '回答'}</Button>}
            </div>
            {!signed && under.unproven.has(q.decision) && <p className="text-[12px] text-ink-2">另有一条回答在等 Mac，还没有验过签名</p>}
            {on && <Form question={q} onAsk={g => onAsk(q, g)} />}
          </Card>
        );
      })}
    </div>
  );
}
