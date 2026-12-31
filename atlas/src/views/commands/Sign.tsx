// A button that signs, on a page that is not 命令 (koine/0.4/A02/T01, design row 67): the page of a task, 待你决定, and beside a
// session. All that signing takes, the list of the commands too, is loaded when it is pressed (./SignSheet.tsx) and not with the page.
// The same confirmation as on 命令, and what became of the command stands under the button.

import { useEffect, useState, type ComponentProps } from 'react';
import type { Act } from '@/board/command';
import { Button } from '@/components/ui/button';
import { useKept } from '@/lib/kept';

/** The step of a task or of a stage's gate, an open decision, or what is done to a session or a task. */
export type What = { step: string } | { question: string } | { act: Act; about: string };

type Sheet = typeof import('./SignSheet').SignSheet;
let loaded: Sheet | undefined;

export function Sign({ what, children, ...button }: { what: What } & Omit<ComponentProps<typeof Button>, 'onClick'>) {
  const [signed, setSigned] = useKept<string | undefined>(undefined, `signed ${JSON.stringify(what)}`);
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
  return (
    <>
      <Button {...button} aria-haspopup="dialog" onClick={press}>{children}</Button>
      {failed && <span role="alert" className="min-w-0 text-[12px] text-critical-ink">签名的部分没有载成，再点一次；还是不行，就刷新。</span>}
      {used && Sheet && <Sheet what={what} open={open} onClose={() => setOpen(false)} signed={signed} onSigned={digest => {
        setSigned(digest);
        setOpen(false);
      }} />}
    </>
  );
}
