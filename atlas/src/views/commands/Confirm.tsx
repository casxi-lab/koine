// The last look before a command is signed: all it says, and the one button that has the passkey sign it. What is shown was
// made when this opened and does not follow the ledger; that something has changed since, or was signed before, is said (`told`).

import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { commandOf, type Draft, type Said } from '@/board/command';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import type { Signed } from '@/data/commands';
import { identify, type Identified } from '@shared/command/digest';
import { Care, Exact, SaidLine } from './parts';
import { cancel, sign, whyNot } from './passkey';

export interface Asked { title: string; draft: Draft; view: ReactNode }

/** The command is made again so often while this is open, with the time and the random of then: it is good for 5 minutes, and a long text takes a while to read. */
const FRESH = 30_000;

/** The digest to sign, there before the click that signs it. */
function useIdentified(draft: Draft | undefined): Identified | Error | undefined {
  const [made, setMade] = useState<{ of: Draft; value: Identified | Error }>();
  useEffect(() => {
    if (!draft) return;
    let on = true;
    const make = () => void Promise.resolve(commandOf(draft, Date.now(), crypto.getRandomValues(new Uint8Array(16)))).then(identify)
      .catch((e: Error) => e).then(value => on && setMade({ of: draft, value }));
    make();
    const timer = window.setInterval(make, FRESH);
    return () => {
      on = false;
      window.clearInterval(timer);
    };
  }, [draft]);
  return made && made.of === draft ? made.value : undefined;
}

/** `cancels`: there is no card to go back to, and a way out is to be seen (a phone's sheet has none of its own). `memory`: that it runs short, which speaks against nothing. */
interface Props { asked: Asked | null; keys: readonly string[]; told: readonly string[]; memory?: string; shut?: string; cancels: boolean; onSigned: (s: Signed) => void }

export const CONFIRM = '下面就是你要签的全部内容。';
/** The page 命令 has it in a sheet of its own, over the cards: whatever it is of, it is left as it came. */
export function Confirm({ onClose, ...of }: Props & { onClose: () => void }) {
  return (
    <Sheet open={of.asked !== null} onOpenChange={open => !open && onClose()} title={<Exact text={of.asked?.title ?? ''} />} description={CONFIRM}>
      <ConfirmBody {...of} cancels onBack={onClose} />
    </Sheet>
  );
}

/** What stands in the sheet; `onBack`: to the card it was made on, or out of it; `top`: where it begins, for the keyboard to go there. */
export function ConfirmBody({ asked, keys, told, memory, shut, cancels, onSigned, onBack, top }: Props & { onBack: () => void; top?: Ref<HTMLDivElement> }) {
  const [state, setState] = useState<{ of?: Asked | null; signing?: boolean; error?: string }>({});
  const now = state.of === asked ? state : {};
  const made = useIdentified(asked?.draft);
  const ready = made && !(made instanceof Error) ? made : undefined;

  // Closed, or gone to another page: a finger that comes later signs nothing.
  useEffect(() => cancel, [asked]);

  function go() {
    if (!ready || !asked) return;
    setState({ of: asked, signing: true });
    sign(ready.challenge, keys).then(
      assertion => onSigned({ number: ready.number, digest: ready.digest, command: ready.text, assertion, ...(asked.draft.brief === undefined ? {} : { brief: asked.draft.brief }) }),
      (e: unknown) => setState({ of: asked, error: whyNot(e) }),
    );
  }

  if (!asked) return null;
  const bad: Said[] = [
    ...told.map((word): Said => ({ tone: 'bad', word })), ...(made instanceof Error ? [{ tone: 'bad', word: '这条命令签不了', next: made.message } as const] : []),
    ...(now.error ? [{ tone: 'bad', word: now.error } as const] : []),
  ];
  return (
    <div ref={top} tabIndex={-1} role="group" aria-label={asked.title} className="flex min-w-0 flex-col gap-3 outline-none" data-testid="confirm">
      {asked.view}
      {/* Always in reach under a long text, and over the sheet's own padding, where the text would show below it. What speaks against signing stands with the button: at the end of the text nobody would see it. */}
      <div className="sticky -bottom-[var(--pad)] -mx-5 -mb-[var(--pad)] flex min-w-0 flex-wrap items-center gap-3 border-t border-line bg-surface px-5 pt-3 pb-[max(0.75rem,var(--pad))] [--pad:max(1.25rem,env(safe-area-inset-bottom))] md:[--pad:1rem]">
        {(bad.length > 0 || memory) && <div className="grid min-w-0 basis-full gap-1.5" data-cell="told">{bad.map(b => <SaidLine key={b.word} said={b} />)}{memory && <Care cell="memory">{memory}</Care>}</div>}
        <Button size="lg" variant="primary" disabled={!ready || now.signing || shut !== undefined} onClick={go}>{now.signing ? '等你确认' : '签名并发送'}</Button>
        <Button size="lg" variant="ghost" disabled={now.signing} onClick={onBack}>{cancels ? '取消' : '回去改'}</Button>
        {shut && <span className="min-w-0 text-[12px] text-ink-2">{shut}，现在不能签</span>}
      </div>
    </div>
  );
}
