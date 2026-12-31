// What a button to sign opens (./Sign.tsx): the card of the step or of the question as on the page 命令, or for what has nothing to
// choose at once the confirmation; and once it is signed, what becomes of the command, in the place it was signed from.

import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { questionAbout } from '@/board/command';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { loadWhole, useWhole } from '@/data';
import { StepForm, StepTitle } from './Advance';
import { Answer } from './Answer';
import { CONFIRM, ConfirmBody } from './Confirm';
import { Exact, SaidLine } from './parts';
import { linesOf } from './Recent';
import type { What } from './Sign';
import { Closed, useSigning } from './signing';

const Reading = ({ children }: { children: string }) => <div aria-busy="true" className="grid gap-3"><Skeleton className="h-24 rounded-xl" /><p className="text-[13px] text-ink-2">{children}</p></div>;
const Gone = ({ children }: { children: string }) => <p className="pb-2 text-[13px] text-ink-2" data-cell="gone">{children}</p>;

export function SignSheet({ what, open, onClose, signed, onSigned }: { what: What; open: boolean; onClose: () => void; signed?: string; onSigned: (digest: string) => void }) {
  const signing = useSigning(onSigned);
  const { atlas, live, state, loading, shut, steps, questions, under, asked, confirm, onAct, close } = signing;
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
  const leave = () => {
    close();
    onClose();
  };

  const step = 'step' in what ? steps.find(s => s.subject === what.step) : undefined;
  const question = 'question' in what ? questions?.filter(q => q.decision === what.question) : undefined;
  const card = (): ReactNode => {
    if (loading) return <Reading>正在连站点……</Reading>;
    if (shut) return <Closed shut={shut} />;
    if ('act' in what) return null;
    if ('step' in what) {
      if (little) return whole.status === 'error' ? <Gone>数据没有载成，关掉再试一次。</Gone> : <Reading>正在载入写说明要用的数据……</Reading>;
      return step ? <div className="flex min-w-0 flex-col gap-3" data-advance={step.subject}><StepTitle step={step} /><StepForm key={step.button} step={step} signing={signing} go="看一遍再签" /></div> : <Gone>现在没有可以签的：任务刚有了新的事件，关掉看它现在的样子。</Gone>;
    }
    if (questions === undefined) return state.read === 'failed' ? <Gone>没有读到站点上的题，过几秒自己再读。</Gone> : <Reading>正在读题面……</Reading>;
    if (question?.length === 0) return <Gone>站点上没有这道题了：已经有了回答，或题改过。</Gone>;
    return <Answer key={question ? 'there' : 'none'} alone questions={question ?? null} about={id => questionAbout(atlas, live, id)} under={under} onAsk={signing.onAnswer} />;
  };
  const line = signed === undefined ? undefined : linesOf(state).find(l => l.row.digest === signed);
  return (
    <>
      <Sheet
        open={open} onOpenChange={on => !on && leave()} description={asked ? CONFIRM : undefined}
        title={asked ? <Exact text={asked.title} /> : 'question' in what ? `回答 ${what.question}` : step ? `${step.button} ${step.subject}` : '签名'}
      >
        {/* The card stays as he filled it in while he reads what he is to sign. */}
        <div hidden={asked !== null} className="min-w-0 pb-2" data-testid="sign-card">{card()}</div>
        <ConfirmBody {...confirm} onBack={'act' in what ? undefined : close} />
      </Sheet>
      {signed !== undefined && (
        <div className="order-last min-w-0 basis-full" role="status" data-testid="signed" data-status={line?.status} data-command={line?.row.number}>
          {line ? <SaidLine said={line.said} /> : <p className="text-[13px] text-ink-2">{state.list ? '签过的一条，站点的单子上已经没有了' : '正在读它的结果……'}</p>}
          <Link to="/commands" className="inline-flex min-h-11 items-center text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 md:min-h-7">去“命令”页看全部{line ? `，这一条是 ${line.row.number}` : ''}</Link>
        </div>
      )}
    </>
  );
}
