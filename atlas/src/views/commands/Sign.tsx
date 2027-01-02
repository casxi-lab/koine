// A button that signs, on a page that is not 命令 (koine/0.4/A02/T01, design row 67): the page of a task, 待你决定, and beside a
// session. All that signing takes, the list of the commands too, is loaded when it is pressed (./SignSheet.tsx) and not with the page.
// The same confirmation as on 命令, and what became of the command stands under the button.

import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import type { Act } from '@/board/command';
import { Button } from '@/components/ui/button';
import { useKept } from '@/lib/kept';
import type { Other } from '@shared/ledger/other';

/** The step of a task or of a stage's gate, or what is done of a task besides (`other`), an open decision, or what is done to a session or a task, or `say`: a message to a session. */
export type What = { say: string } | { step: string; /** Which one, for what was signed for a step is not said of the next: its action, and of a batch its number. */ which: string; other?: Other } | { question: string } | { act: Act; about: string };

/** What was signed here: its digest, and the text that went with it, for him to hand on where nobody else does. */
export interface Own { digest: string; brief?: string }
/** What of it still stands (`standingOf`), in words beside the button. */
export type Standing = '已签，还在途' | '已签。要再签一条，到“命令”页' | undefined;

type Sheet = typeof import('./SignSheet').SignSheet;
let loaded: Sheet | undefined;
/** What was signed in this tab and is not known to be over, by what it was for: the same button on another page is shut as well. */
const signings = new Map<string, Own>();

/** `says`: beside the button, while nothing that was signed with it still stands. `gone`: there is no such button now; what he has open of it stays, and says why it cannot be signed. */
export function Sign({ what, says, gone = false, children, ...button }: { what: What; says?: ReactNode; gone?: boolean } & Omit<ComponentProps<typeof Button>, 'onClick'>) {
  const key = JSON.stringify(what);
  // The same button may come to stand for the next step, and what was signed for the last is not said of that.
  const [last, setLast] = useKept<{ key: string; own?: Own }>({ key, own: signings.get(key) }, `signed ${key}`), signed = last.key === key ? last.own : signings.get(key), [stands, setStands] = useState<Standing>();
  const [open, setOpen] = useState(false), [used, setUsed] = useState(signed !== undefined), [failed, setFailed] = useState(false);
  const [Sheet, setSheet] = useState(() => loaded);
  useEffect(() => {
    if (!used || Sheet) return;
    let on = true;
    import('./SignSheet').then(m => {
      loaded = m.SignSheet;
      if (on) setSheet(() => m.SignSheet);
    }, () => {
      if (!on) return;
      setUsed(false);
      setOpen(false);
      setFailed(true);
    });
    return () => {
      on = false;
    };
  }, [used, Sheet]);
  const press = () => {
    setFailed(false);
    setUsed(true);
    setOpen(true);
  };
  if (gone && !open) return null;
  return (
    <>
      {!gone && <Button {...button} {...(stands && { disabled: true, variant: 'subtle' })} aria-haspopup="dialog" onClick={press}>{children}</Button>}
      {!gone && (stands ?? says) && <span className="min-w-0 text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell={stands ? 'stands' : 'says'}>{stands ?? says}</span>}
      {failed && <span role="alert" className="min-w-0 text-[12px] text-critical-ink">签名的部分没有载成，再点一次；还是不行，就刷新。</span>}
      {used && Sheet && <Sheet what={what} open={open} onClose={() => setOpen(false)} signed={signed} onStands={(now, over) => {
        setStands(now);
        if (over) signings.delete(key);
      }} onSigned={own => {
        signings.set(key, own);
        setLast({ key, own });
        setOpen(false);
      }} />}
    </>
  );
}
