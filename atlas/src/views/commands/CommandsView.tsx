// /commands (命令, koine/0.4/A02/T00): the owner signs a command here with a passkey, and sees what became of it. What can
// be signed and what is said of it are src/board/command.ts's, the sending src/data/commands.ts's. That the list has
// changed comes with the live channel, as its topic `commands`; without that topic the server is not asked for a list.

import { Lock } from 'lucide-react';
import { useDeferredValue, useEffect, useState, useSyncExternalStore } from 'react';
import {
  aboutOf, advanceDraft, advanceSteps, answerDraft, commandOfRow, commandTitle, FINAL, RESENT, shutOf, underWay, withdrawable, withdrawDraft, type AdvanceStep, type CommandsTopic, type Row, type Shut,
} from '@/board/command';
import { PageHeader, Section } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAtlas, useLive } from '@/data';
import { formatTime } from '@/lib/format';
import { AsOfNote } from '@/views/asof-ui';
import type { Command } from '@shared/command/command';
import type { Question } from '@shared/command/digest';
import { crewText, type Crew } from '@shared/ledger/advance';
import { Advance } from './Advance';
import { Answer, forget, type Given } from './Answer';
import { Confirm, type Asked } from './Confirm';
import { Enrol } from './Enrol';
import { Exact, LoginLink, SaidLine } from './parts';
import { enrolsHere, supported } from './passkey';
import { Recent } from './Recent';
import { commands } from './store';

/** After a request that failed, or one that did not arrive, while the channel says that the site is there. */
const RETRY = 5000;

/** What the confirmation is about, to see whether it has changed since. */
type About = { step: AdvanceStep } | { question: Question } | { row: Row };

export default function CommandsView() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const state = useSyncExternalStore(commands.subscribe, commands.get);
  const [asked, setAsked] = useState<(Asked & { about: About }) | null>(null);
  useEffect(() => {
    const prev = document.title;
    document.title = '命令 · atlas';
    commands.open(true);
    return () => {
      document.title = prev;
      commands.open(false);
    };
  }, []);

  const topic = live.topics.commands as CommandsTopic | undefined;
  // The topic changes with every command; the questions are the ledger's and change with that.
  const decisions = Object.entries(live.projection?.groups.main.decisions ?? {}).filter(([, d]) => d.state === 'open').map(([id, d]) => `${id} ${d.seq}`).join();
  const sign = topic && live.phase === 'live' ? `${JSON.stringify(topic)} ${decisions}` : undefined;
  useEffect(() => {
    if (sign !== undefined) void commands.refresh();
  }, [sign]);
  // The page that is looked at manages the commands: another one may be asleep, and send nothing.
  const reads = sign !== undefined;
  useEffect(() => {
    if (!reads) return;
    const look = () => {
      if (document.visibilityState === 'visible' && document.hasFocus()) void commands.take();
    };
    look();
    window.addEventListener('focus', look);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.removeEventListener('focus', look);
      document.removeEventListener('visibilitychange', look);
    };
  }, [reads]);
  const failed = sign !== undefined && (state.read === 'failed' || state.kept.some(k => k.sending === 'lost' || k.sending === 'disk-full'));
  useEffect(() => {
    if (!failed) return;
    const timer = window.setTimeout(() => void commands.refresh(), RETRY);
    return () => window.clearTimeout(timer);
  }, [failed, state]);

  const loading = live.phase === 'connecting';
  const shutBy = (l: typeof live) => shutOf(l, supported, state.keys.length > 0, t => formatTime(t));
  const why = shutBy(live), shut = state.read === 'login' && (!why || why.withdraw) ? shutBy({ ...live, phase: 'expired' }) : why;
  const steps = advanceSteps(atlas, live);
  const questions = state.list?.questions;
  const listed = state.list?.commands ?? [];
  // What this browser signed and still sends, or the site has; and what it no longer sends, though it may have arrived.
  const mine = state.kept.filter(({ sending: s }) => !s || s === 'sending' || RESENT.has(s));
  const doubt = new Set(state.kept.filter(k => k.sending && FINAL.has(k.sending)).flatMap(k => commandOfRow(k) ?? []).map(aboutOf));
  const under = underWay([...listed, ...mine.filter(k => !listed.some(c => c.digest === k.digest))], new Set(mine.map(k => k.digest)));

  const ask = async (title: string, about: About, draft: Asked['draft'] | Promise<Asked['draft']>, view: Asked['view']) => setAsked({ title, about, draft: await draft, view });
  const onAdvance = (step: AdvanceStep, crew?: Crew) => void advanceDraft(step, crew).then(draft => ask(`${step.button} ${step.subject}`, { step }, draft, (
    <>
      {crew && <Fact name="代理">{crewText(crew)}</Fact>}
      <Fact name="依据">台账#{step.basis.seq}、koine@{step.basis.commit.slice(0, 9)}</Fact>
      <div className="min-w-0">
        <p className="text-[12px] text-ink-3">发给会话的说明全文</p>
        <div className="mt-1 whitespace-pre-wrap rounded-md bg-wash px-3 py-2 text-[12px] leading-relaxed text-ink-1 [overflow-wrap:anywhere]" data-cell="brief"><Exact text={draft.brief!} /></div>
      </div>
    </>
  )));
  const onAnswer = (question: Question, given: Given) => void answerDraft(question, given).then(draft => {
    const { chosen, own, note } = draft.command.body as { chosen: string[]; own?: string; note?: string };
    return ask(`回答 ${question.decision}`, { question }, draft, (
      <>
        <Fact name="问题"><Exact text={question.question} /></Fact>
        {question.earlier.length > 0 && <Fact name="前几轮">{question.earlier.join('、')}</Fact>}
        <Fact name="所选">{chosen.length === 0 ? '没有选' : <ul>{chosen.map(c => <li key={c}><Exact text={c} /></li>)}</ul>}</Fact>
        {own && <Fact name="自填"><Exact text={own} /></Fact>}
        {note && <Fact name="备注"><Exact text={note} /></Fact>}
        <SaidLine said={{ tone: 'wait', word: '回答会公开。送到 Mac 之后就算数，不能再撤。' }} />
      </>
    ));
  });
  const onWithdraw = (row: Row, command?: Command) => void ask(`撤销 ${commandTitle(command)}`, { row }, withdrawDraft(row), (
    <>
      <Fact name="撤哪一条">{row.number}</Fact>
      <SaidLine said={{ tone: 'wait', word: command?.kind === 'answer' ? '比回答先到 Mac 才撤得掉；回答先到就已经算数。' : '还没有交给执行者的才撤得掉。Mac 确认之后才显示“已撤”。' }} />
    </>
  ));

  return (
    <div className="min-w-0">
      <PageHeader title="命令" description="用通行密钥签名，让会话开工、开批、关闭，或回答它们的问题。签过名、Mac 验过的才算数。">
        <AsOfNote>这一页只有现在的情况，不随所选的日子变。</AsOfNote>
      </PageHeader>
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-x-8">
        <div className="flex min-w-0 flex-col gap-6">
          {loading ? <Skeleton className="h-24 rounded-xl" /> : shut ? <Closed shut={shut} /> : (
            <>
              <Section title="回答问题" count={questions?.length}>
                {questions === undefined ? <Skeleton className="h-20 rounded-xl" /> : <Answer questions={questions} under={under} onAsk={onAnswer} />}
              </Section>
              <Section title="推进" count={steps.length}><Advance steps={steps} under={under} doubt={doubt} onAsk={onAdvance} /></Section>
            </>
          )}
        </div>
        <Section title="最近的命令" className="lg:col-start-2" id="recent">
          {state.volatile && <SaidLine said={{ tone: 'bad', word: '签过的命令还没有存进这个浏览器', next: '这一行还在，就先不要关这一页；一直在，就是浏览器存满了。' }} />}
          <Recent state={state} under={under} cut={live.phase === 'expired' || live.phase === 'retrying'} reads={topic !== undefined || live.phase !== 'live'} shut={shut !== undefined && !shut.withdraw} onWithdraw={onWithdraw} onDrop={commands.drop} />
        </Section>
        {topic && supported && enrolsHere && (
          <Section title="登记通行密钥" description="先在 Mac 上运行登记命令。只有登记过的通行密钥签的命令才算数。" className="lg:col-start-1" id="enrol">
            <Enrol keys={state.keys} />
          </Section>
        )}
      </div>
      <Confirm
        asked={asked} keys={state.keys} old={asked ? changed(asked.about, steps, questions, state.list?.commands) : undefined} shut={loading ? '还在读' : state.keys.length === 0 ? '还没有读到登记过的通行密钥' : asked && 'row' in asked.about && shut?.withdraw ? undefined : shut?.title}
        onClose={() => setAsked(null)}
        onSigned={signed => {
          if (asked && 'question' in asked.about) forget(asked.about.question);
          setAsked(null);
          void commands.send(signed);
          // On a phone the list is below what was signed from; not before the sheet has gone, which holds the page still.
          window.setTimeout(() => document.getElementById('recent')?.scrollIntoView({ block: 'start' }), 300);
        }}
      />
    </div>
  );
}

/** What of the thing has changed since the confirmation opened. */
function changed(about: About, steps: AdvanceStep[], questions: Question[] | null | undefined, rows: Row[] | undefined): string | undefined {
  if ('step' in about) {
    const { subject, button, last } = about.step;
    const now = steps.find(s => s.subject === subject);
    return now?.button === button && now.last === last ? undefined : '这个任务刚有了新的事件，下面的内容可能旧了。关掉再打开看新的。';
  }
  if ('question' in about) return questions?.some(q => JSON.stringify(q) === JSON.stringify(about.question)) === false ? '题面刚改过，或已经有了回答。关掉再看。' : undefined;
  const row = rows?.find(r => r.digest === about.row.digest);
  return row && !withdrawable(row) ? '这一条已经撤不掉了。关掉看它现在的状态。' : undefined;
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] text-ink-3">{name}</p>
      <div className="mt-0.5 whitespace-pre-wrap text-[13px] leading-snug text-ink-1 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

function Closed({ shut }: { shut: Shut }) {
  return (
    <div role="status" className="flex min-w-0 gap-3 rounded-xl border border-line bg-wash px-4 py-4" data-testid="commands-shut">
      <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-2" />
      <div className="min-w-0 text-[13px] leading-relaxed text-ink-2">
        <h2 className="text-[15px] font-semibold text-ink-1">{shut.title}</h2>
        <p className="mt-0.5">{shut.text}{shut.withdraw === 'now' ? '现在只能签撤销，它再来时先收到撤销。' : shut.withdraw ? '现在只能签撤销，签了先留在这个浏览器里，能发时自己发出去。没有送到之前，都不算撤成。' : '现在什么都不能签。'}</p>
        {shut.help === 'login' && <LoginLink />}
        {shut.help === 'reload' && <Button className="mt-2 max-md:h-11" onClick={() => window.location.reload()}>刷新</Button>}
      </div>
    </div>
  );
}
