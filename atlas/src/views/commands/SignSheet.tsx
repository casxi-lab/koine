// What a button to sign opens (./Sign.tsx): the card of the step or of the question as on the page 命令, or for what has nothing to
// choose at once the confirmation; and once it is signed, what becomes of the command, in the place it was signed from.

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { questionAbout, standingOf, stepNow, YOURS_TO_HAND } from '@/board/command';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { loadWhole, useWhole } from '@/data';
import { StepForm, StepTitle } from './Advance';
import { Answer } from './Answer';
import { CONFIRM, ConfirmBody } from './Confirm';
import { CopyText } from './copy';
import { MessageForm } from './Message';
import { Exact, Reply, SaidLine } from './parts';
import type { Own, Standing, What } from './Sign';
import { Closed, useSigning } from './signing';

const Reading = ({ children }: { children: string }) => <div aria-busy="true" className="grid gap-3"><Skeleton className="h-24 rounded-xl" /><p className="text-[13px] text-ink-2">{children}</p></div>;
const Gone = ({ children }: { children: string }) => <p className="pb-2 text-[13px] text-ink-2" data-cell="gone">{children}</p>;

export function SignSheet({ what, open, onClose, signed, onSigned, onStands }: {
  what: What; open: boolean; onClose: () => void; signed?: Own; onSigned: (own: Own) => void; onStands: (now: Standing, over: boolean) => void;
}) {
  const signing = useSigning(({ digest, brief }) => onSigned({ digest, ...(brief === undefined ? {} : { brief }) }));
  const { atlas, live, state, loading, shut, steps, questions, under, asked, confirm, onAct, close, launcher, lines } = signing;
  const whole = useWhole();
  // The full text of a step is written from the whole bundle and the whole ledger, of which a phone may have begun with little.
  const little = 'step' in what && (whole.status !== 'ready' || live.part);
  useEffect(() => {
    if (open && little) loadWhole();
  }, [open, little]);
  const can = shut === undefined && !loading;
  useEffect(() => {
    // Once: what was shown first stays, whatever comes and goes while it is open.
    if (open && can && !asked && 'act' in what) onAct(what.act, what.about);
  }, [open, can]);
  // The card and the confirmation take each other's place in one box, which stays scrolled as it was: down at the card's button, where
  // what the confirmation begins with, the account, would be out of sight. And the keyboard was on something that is hidden now.
  const form = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), confirming = asked !== null, was = useRef(false);
  useLayoutEffect(() => {
    if (confirming === was.current) return;
    was.current = confirming;
    if (confirming) {
      if (form.current?.parentElement) form.current.parentElement.scrollTop = 0;
      top.current?.focus({ preventScroll: true });
    } else form.current?.querySelector<HTMLElement>('[data-cell=go]')?.focus();
  }, [confirming]);
  const leave = () => {
    close();
    onClose();
  };

  const step = 'step' in what ? (what.other ? stepNow(atlas, live, steps, { subject: what.step, action: what.other }) : steps.find(s => s.subject === what.step)) : undefined;
  const question = 'question' in what ? questions?.filter(q => q.decision === what.question) : undefined;
  const card = (): ReactNode => {
    if (loading) return <Reading>正在连站点……</Reading>;
    if (shut) return <Closed shut={shut} />;
    if ('act' in what) return null;
    if ('say' in what) return <MessageForm signing={signing} session={what.say} />;
    if ('step' in what) {
      if (little) return whole.status === 'error' ? <Gone>数据没有载成，关掉再试一次。</Gone> : <Reading>正在载入写说明要用的数据……</Reading>;
      return step ? <div className="flex min-w-0 flex-col gap-3" data-advance={step.subject} data-action={step.action}><StepTitle step={step} /><StepForm key={step.button} step={step} signing={signing} go="看一遍再签" /></div> : <Gone>现在没有可以签的：任务刚有了新的事件，关掉看它现在的样子。</Gone>;
    }
    if (questions === undefined) return state.read === 'failed' ? <Gone>没有读到站点上的题，过几秒自己再读。</Gone> : <Reading>正在读题面……</Reading>;
    if (question?.length === 0) return <Gone>站点上没有这道题了：已经有了回答，或题改过。</Gone>;
    return <Answer key={question ? 'there' : 'none'} alone questions={question ?? null} about={id => questionAbout(atlas, live, id)} under={under} onAsk={signing.onAnswer} />;
  };
  const line = signed && lines.find(l => l.row.digest === signed.digest), standing = line && standingOf(line, launcher.is === 'none' || launcher.is === 'removed');
  // After a message another one can be signed at any time: the session gets them one after the other.
  const stands = standing && !('say' in what) && (standing === 'going' ? '已签，还在途' : '已签。要再签一条，到“命令”页');
  const over = line !== undefined && !standing;
  useEffect(() => onStands(stands || undefined, over), [stands, over]);
  const yours = standing === 'yours' || line?.row.stage?.at === 'relayed';
  return (
    <>
      <Sheet
        open={open} onOpenChange={on => !on && leave()} description={asked ? CONFIRM : undefined}
        title={asked ? <Exact text={asked.title} /> : 'question' in what ? `回答 ${what.question}` : 'say' in what ? '发消息' : step ? `${step.button} ${step.subject}` : '签名'}
      >
        {/* The card stays as he filled it in while he reads what he is to sign. */}
        <div ref={form} hidden={confirming} className="min-w-0 pb-2" data-testid="sign-card">{card()}</div>
        <ConfirmBody top={top} {...confirm} onBack={confirm.cancels ? leave : close} />
      </Sheet>
      {signed !== undefined && (
        <div className="order-last min-w-0 basis-full" role="status" data-testid="signed" data-status={line?.status} data-command={line?.row.number}>
          {line ? <SaidLine said={standing === 'yours' ? YOURS_TO_HAND : line.said} /> : <p className="text-[13px] text-ink-2">{state.list ? '签过的一条，站点的单子上已经没有了' : '正在读它的结果……'}</p>}
          {line?.row.reply !== undefined && <div className="mt-1.5"><Reply text={line.row.reply} /></div>}
          {yours && signed.brief !== undefined && <div className="mt-2 flex min-w-0 flex-wrap items-center gap-3"><CopyText text={() => signed.brief!} /></div>}
          <Link to="/commands" className="inline-flex min-h-11 items-center text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 md:min-h-7">去“命令”页看全部{line ? `，这一条是 ${line.row.number}` : ''}</Link>
        </div>
      )}
    </>
  );
}
