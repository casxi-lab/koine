// Choosing an account (koine/0.4/A02/T01, design row 68; of the Antigravity App koine/0.4/A02/T04, rows 29 and 58): one a line, and where there are two products
// each under its name. None is chosen until he does. One that cannot be chosen stands there all the same, shut, and says why. Which there are, and why one is
// shut, is src/board/acts.ts's (`Choice`); this knows nothing of what is done with the one he takes.

import { Fragment, useId } from 'react';
import { choiceGroups, choiceKey, type Choice } from '@/board/acts';
import type { SessionsView } from '@/board/sessions';
import { weekTexts } from '@/board/usage';
import { cn } from '@/lib/cn';
import { Exact } from './parts';

/** `of`: the accounts of Claude Code, and where the Mac has the App those of it (`apps`). `chosen`: the `choiceKey` of the one that he has taken, if it can still be taken. */
export function Accounts({ legend, of, chosen, view, onSet }: { legend: string; of: { choices: Choice[]; apps?: Choice[] }; chosen?: string; view: SessionsView; onSet: (key: string) => void }) {
  const name = useId(), weeks = weekTexts(view, Date.now());
  const line = (c: Choice) => {
    const key = choiceKey(c), week = c.app ? undefined : weeks.get(`账号 ${c.account}`);
    return (
      <label key={key} className={cn('flex min-h-11 min-w-0 items-center gap-2.5 px-3 py-1.5 text-[13px] leading-snug md:min-h-9', c.shut ? 'bg-wash text-ink-3' : 'cursor-pointer text-ink-1 hover:bg-wash')}>
        <input type="radio" name={name} className="size-4 shrink-0 accent-[var(--ink-1)]" checked={chosen === key} disabled={c.shut} onChange={() => onSet(key)} />
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <Exact text={c.name} />
          {week !== undefined && <span className="tabular block text-[12px] text-ink-3" data-cell="week">{week}</span>}
          {c.app && <span className="tabular block text-[12px] text-ink-3" data-cell="opened">{c.seats}</span>}
          {c.why !== undefined && <span className="block text-[12px] text-ink-2" data-cell="why"><Exact text={c.why} /></span>}
        </span>
        {!c.app && c.seats && <span className="tabular shrink-0 text-[12px] text-ink-2" data-cell="seats">{c.seats}</span>}
      </label>
    );
  };
  return (
    <fieldset className="min-w-0" data-cell="accounts">
      <legend className="text-xs text-ink-3">{legend}</legend>
      {choiceGroups(of).map(({ title, choices }) => {
        const lines = <div className="mt-1 grid min-w-0 divide-y divide-line overflow-hidden rounded-lg border border-line">{choices.map(line)}</div>;
        return title === undefined ? <Fragment key="all">{lines}</Fragment>
          : <div key={title} role="group" aria-label={title} className="mt-2 min-w-0"><p aria-hidden className="text-[12px] font-medium text-ink-2">{title}</p>{lines}</div>;
      })}
    </fieldset>
  );
}
