// Signing, wherever it is done: the page 命令, and the sheet that a button on the page of a task, on 待你决定 and beside a session
// opens (./SignSheet.tsx). It reads the list, says whether anything can be signed, makes the command from what the owner chose,
// shows all of it, has the passkey sign that, sends it, and says what became of it. What can be signed and what is said of it are
// src/board/command.ts's and acts.ts's, the sending src/data/commands.ts's.

import { Lock } from 'lucide-react';
import { useDeferredValue, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { actsOf, awayText, choiceKey, comesOf, deafText, endOf, memoryText, openBeside, openStill, seated, sessionActs, shutSince, UNTOLD, wayOf, type Choice, type Way } from '@/board/acts';
import { appRoster, appShut, barredIn, cannotInApp, comesInApp, waitsInApp } from '@/board/antigravity';
import {
  aboutOf, actDraft, advanceDraft, advanceSteps, answerDraft, backOf, commandOfRow, commandTitle, dispatchDraft, FINAL, inHand, messageDraft, RESENT, shutOf, signedBefore, stepNow, underWay, withdrawable, withdrawDraft,
  type Act, type AdvanceStep, type CommandsTopic, type Draft, type Row, type Shut,
} from '@/board/command';
import { appOf, appStatusOf, carries, launcherOf, statusOf } from '@/board/launcher';
import { accountOf, appAccountOf, sessionsOf } from '@/board/sessions';
import { Button } from '@/components/ui/button';
import { useAtlas, useLive } from '@/data';
import type { Signed } from '@/data/commands';
import { formatTime } from '@/lib/format';
import type { Command } from '@shared/command/command';
import type { Question } from '@shared/command/digest';
import { ANTIGRAVITY } from '@shared/command/stages';
import { crewText, type Crew } from '@shared/ledger/advance';
import { forget, type Given } from './Answer';
import type { Asked } from './Confirm';
import { forgetMessage } from './Message';
import { Exact, LoginLink, SaidLine } from './parts';
import { supported } from './passkey';
import { linesOf } from './Recent';
import { commands } from './store';

/** After a request that failed, or one that did not arrive, while the channel says that the site is there. */
const RETRY = 5000;

/** What the confirmation is about, to see whether it has changed since. */
type About = { step: AdvanceStep; way: Way; /** The account that he chose (`choiceKey`). */ to?: string } | { question: Question } | { row: Row } | { act: Act; about: string } | { say: string };
/** What the owner chose on the card of a step. */
export interface Chosen { crew?: Crew; note?: string; to?: Choice }

/** What of a way the signed command rests on: where it goes. */
const keyOf = (w: Way): string => `${w.by} ${'own' in w && w.own ? `${w.own.account} ${w.own.session}` : 'inApp' in w && w.inApp ? w.inApp.session : ''}`;

/** `after`: a command was signed and is on its way. */
export function useSigning(after: (signed: Signed) => void) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const state = useSyncExternalStore(commands.subscribe, commands.get);
  const [asked, setAsked] = useState<(Asked & { about: About }) | null>(null);

  const topic = live.topics.commands as CommandsTopic | undefined;
  // The topic changes with every command; the questions are the ledger's and change with that.
  const decisions = Object.entries(live.projection?.groups.main.decisions ?? {}).filter(([, d]) => d.state === 'open').map(([id, d]) => `${id} ${d.seq}`).join();
  const sign = topic && live.phase === 'live' ? `${JSON.stringify(topic)} ${decisions}` : undefined;
  useEffect(() => {
    if (sign !== undefined) void commands.refresh();
  }, [sign]);
  const failed = sign !== undefined && (state.read === 'failed' || state.kept.some(k => k.sending === 'lost' || k.sending === 'disk-full'));
  useEffect(() => {
    if (!failed) return;
    const timer = window.setTimeout(() => void commands.refresh(), RETRY);
    return () => window.clearTimeout(timer);
  }, [failed, state]);

  const loading = live.phase === 'connecting';
  const shutBy = (l: typeof live) => shutOf(l, supported, state.keys.length > 0, t => formatTime(t));
  const why = shutBy(live), shut = state.read === 'login' && (!why || why.withdraw) ? shutBy({ ...live, phase: 'expired' }) : why;
  const steps = advanceSteps(atlas, live), launcher = launcherOf(live), view = sessionsOf(atlas, live);
  const wayFor = (s: AdvanceStep) => wayOf(launcher, view, s);
  const questions = state.list?.questions;
  const listed = state.list?.commands ?? [];
  // What this browser signed and still sends, or the site has; and what it no longer sends, though it may have arrived.
  const mine = state.kept.filter(({ sending: s }) => !s || s === 'sending' || RESENT.has(s));
  const doubt = new Set(state.kept.filter(k => k.sending && FINAL.has(k.sending)).flatMap(k => commandOfRow(k) ?? []).map(aboutOf));
  const rows = [...listed, ...mine.filter(k => !listed.some(c => c.digest === k.digest))], own = new Set(mine.map(k => k.digest));
  const under = underWay(rows, own);
  // Without a launcher nothing is carried out and nothing is ever over: there a second one is told of, and not kept from him.
  const hand = carries(launcher) ? inHand(rows, own) : new Map<string, Row>();
  const away = awayText(launcher, t => formatTime(t)), memory = launcher.is === 'on' ? memoryText(launcher.memory) : undefined;
  const sessions = launcher.is === 'on' ? seated(atlas, live, launcher.sessions) : undefined;

  const roster = sessions && [...sessions, ...appRoster(launcher)], ofApp = (session: string) => appOf(launcher)?.sessions.find(s => s.session === session);

  const ask = async (title: string, about: About, draft: Draft | Promise<Draft>, view: ReactNode) => setAsked({ title, about, draft: await draft, view });
  const nameOf = (account: number, app = false) => <Exact text={app ? appAccountOf(view, account) : accountOf(view, account)} />;

  /** The step as the card has it: `chosen` is what is signed, and nothing of the card is read again. */
  const onAdvance = (step: AdvanceStep, { crew, note, to }: Chosen) => {
    const way = wayFor(step), dispatched = way.by === 'dispatch' ? way.own?.account ?? to?.account : undefined;
    if (way.by === 'dispatch' && dispatched === undefined) return;
    const own = 'own' in way ? way.own : undefined, app = !own && to?.app, inApp = way.by === 'app' ? way.inApp : undefined;
    void (dispatched === undefined ? advanceDraft(step, crew, note) : dispatchDraft(step, dispatched, crew, note, app ? ANTIGRAVITY : undefined)).then(draft => ask(`${step.button} ${step.subject}`, { step, way, ...(to && { to: choiceKey(to) }) }, draft, (
      <>
        {draft.command.account !== undefined && (
          <>
            {/* The command has the number alone. */}
            <Fact name="账号">{nameOf(draft.command.account, app)}（命令里是{app && ' Antigravity 的'}账号 {draft.command.account}）</Fact>
            <div className="grid min-w-0 grid-cols-2 gap-3">
              <Fact name="会话">{own ? `续上原来的，编号 ${own.session}` : '新开一个'}</Fact>
              <Fact name="工作区">{String(draft.command.body.workspace)}</Fact>
            </div>
            <Fact name="模型与推理等级">照 Mac 上定的，命令里不写</Fact>
          </>
        )}
        {draft.command.account === undefined && own && <Fact name="送进会话">{nameOf(own.account)}，编号 {own.session}，现在{statusOf(own)}</Fact>}
        {inApp && <Fact name="送进会话">{nameOf(inApp.account, true)}，编号 {inApp.session}，现在{appStatusOf(inApp)}</Fact>}
        {way.by === 'lead' && <SaidLine said={{ tone: 'wait', word: `签了记进台账，不送进会话：由你交给项目会话 ${way.lead}。` }} />}
        {crew && <Fact name="代理">{crewText(crew)}</Fact>}
        {draft.command.account === undefined && <Fact name="依据">台账#{step.basis.seq}、koine@{step.basis.commit.slice(0, 9)}</Fact>}
        <div className="min-w-0">
          <p className="text-[12px] text-ink-3">发给会话的说明全文</p>
          <div className="mt-1 whitespace-pre-wrap rounded-md bg-wash px-3 py-2 text-[12px] leading-relaxed text-ink-1 [overflow-wrap:anywhere]" data-cell="brief"><Exact text={draft.brief!} /></div>
        </div>
      </>
    )));
  };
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
      <SaidLine said={{ tone: 'wait', word: command?.kind === 'answer' ? '比回答先到 Mac 才撤得掉；回答先到就已经算数。' : BACK[backOf(row, command)] }} />
    </>
  ));
  const onAct = (act: Act, about: string) => {
    const session = sessions?.find(s => (act === 'stop' || act === 'restart' ? s.session : s.task) === about), draft = actDraft(act, about), inApp = ofApp(about), to = act === 'stop' || act === 'restart' ? act : undefined;
    void ask(commandTitle(draft.command as Command), { act, about }, draft, (
      <>
        {session && session.task !== about && <Fact name="任务">{session.task}</Fact>}
        {session && <Fact name="会话">{nameOf(session.account)}，编号 {session.session}，现在{statusOf(session)}</Fact>}
        {inApp && <Fact name="任务">{inApp.task}</Fact>}
        {inApp && <Fact name="会话">{nameOf(inApp.account, true)}，编号 {inApp.session}，现在{appStatusOf(inApp)}</Fact>}
        <ul className="grid list-disc gap-1.5 pl-5 text-[13px] leading-snug text-ink-1">{(inApp && to ? comesInApp(to, inApp, endOf(atlas, live, inApp.task) === 'closed') : comesOf(act, session, session && endOf(atlas, live, session.task))).map(text => <li key={text}>{text}</li>)}</ul>
      </>
    ));
  };
  const onSay = (about: string, text: string) => {
    const session = sessions?.find(s => s.session === about), draft = messageDraft(about, text);
    void ask(commandTitle(draft.command as Command), { say: about }, draft, (
      <>
        {session && <Fact name="任务">{session.task}</Fact>}
        {session && <Fact name="会话">{nameOf(session.account)}，编号 {about}，现在{statusOf(session)}{session.status === 'stopped' ? '：先续上它，再送' : ''}</Fact>}
        <div data-cell="text"><Fact name="送进会话的话"><Exact text={draft.command.body.text as string} /></Fact></div>
        <SaidLine said={{ tone: 'wait', word: '签了就送进去。会话正忙时，它可能当场照做，也可能要等这一轮做完、再送一次才照做。撤得掉的时间很短，送进去了就撤不掉。' }} />
      </>
    ));
  };

  /** Why the act cannot be signed now, `undefined` when it can. */
  const cannot = (act: Act, about: string): string | undefined => {
    if (away) return away;
    if (launcher.is === 'untold') return UNTOLD;
    if (launcher.is !== 'on') return '调度程序不在';
    const barred = barredIn(launcher, act, about), inApp = ofApp(about);
    if (barred) return barred;
    if (inApp && (act === 'stop' || act === 'restart')) return cannotInApp(inApp, act);
    const session = launcher.sessions.find(s => s.session === about), beside = act === 'restart' && session ? openBeside(launcher, view, session.task) : undefined;
    if (beside) return beside;
    const can = act === 'pause' || act === 'resume' ? actsOf(launcher, about).acts.includes(act) : session !== undefined && sessionActs(session).includes(act);
    return can ? undefined : act === 'pause' ? '它已经标着“先停一下”，或没有会话' : act === 'resume' ? '它没有标着“先停一下”' : act === 'stop' ? '会话已经停了' : '没有这个会话了';
  };
  /** What has changed since the confirmation opened, or speaks against signing it: what is `told`, and what keeps it from being signed (`stop`). */
  const changed = (about: About): { told?: (string | false | undefined)[]; memory?: string; stop?: string } => {
    if ('step' in about) {
      const { step, step: { subject, button, last }, way, to } = about, now = stepNow(atlas, live, steps, step), hands = hand.get(subject), goes = wayFor(now ?? step);
      const told = [
        (now?.button !== button || now.last !== last) && '这个任务刚有了新的事件，下面的内容可能旧了。关掉再打开看新的。',
        launcher.is !== 'unread' && signedBefore(live, rows, own, step, launcher.is), 'twin' in goes && goes.twin,
        // That it is at work is no news; that the App is shut, or another account is signed in, he may not have seen.
        goes.by === 'app' && appShut(launcher, view, goes.inApp.account) && waitsInApp(launcher, view, goes.inApp, 'step'),
      ];
      return { told, memory: goes.by === 'dispatch' ? memory : undefined, stop: hands ? `它已经有一条在途（${hands.number}）` : now && keyOf(goes) !== keyOf(way) ? '它的会话刚变了，关掉再打开' : shutSince(goes, to) };
    }
    if ('act' in about) {
      const session = about.act === 'restart' && launcher.is === 'on' ? launcher.sessions.find(s => s.session === about.about) : undefined;
      const inApp = ofApp(about.about);
      return { told: [session && openStill(view, session), inApp && (about.act === 'stop' || about.act === 'restart') && waitsInApp(launcher, view, inApp, about.act)], stop: cannot(about.act, about.about) };
    }
    if ('say' in about) {
      const session = launcher.is === 'on' ? launcher.sessions.find(s => s.session === about.say) : undefined;
      return { told: [session && openStill(view, session)], stop: deafText(launcher, view, about.say) };
    }
    if ('question' in about) return { told: [questions?.some(q => JSON.stringify(q) === JSON.stringify(about.question)) === false && '题面刚改过，或已经有了回答。关掉再看。'] };
    const row = listed.find(r => r.digest === about.row.digest);
    return { told: [row && !withdrawable(row) && '这一条已经撤不掉了。关掉看它现在的状态。'] };
  };
  const { told = [], stop, memory: tight } = asked ? changed(asked.about) : {};
  const blocked = loading ? '还在读' : state.keys.length === 0 ? '还没有读到登记过的通行密钥' : asked && 'row' in asked.about && shut?.withdraw ? undefined
    // Whether one is under way already only the list says.
    : shut?.title ?? (launcher.is === 'on' && !state.list ? '还没有读到站点上的命令' : undefined) ?? stop;

  return {
    /** What became of each that was signed, the last first. */
    lines: linesOf(state, roster),
    atlas, live, state, topic, loading, shut, steps, questions, under, doubt, hand, launcher, view, away, memory, wayFor, cannot,
    asked, close: () => setAsked(null), onAdvance, onAnswer, onWithdraw, onAct, onSay,
    confirm: {
      asked, keys: state.keys, told: told.filter(t => typeof t === 'string'), memory: tight, shut: blocked, cancels: asked !== null && 'act' in asked.about,
      onSigned: (signed: Signed) => {
        if (asked && 'question' in asked.about) forget(asked.about.question);
        if (asked && 'say' in asked.about) forgetMessage(asked.about.say);
        setAsked(null);
        void commands.send(signed);
        after(signed);
      },
    },
  };
}

const BACK: Readonly<Record<ReturnType<typeof backOf>, string>> = {
  yes: '还没有交给执行者的才撤得掉。Mac 确认之后才显示“已撤”。',
  later: '它已经交给调度程序：还没有送进会话才撤得掉，Mac 问清楚了才知道。',
  no: '它已经送出去，撤不掉了。',
  ledger: '它没有交给会话去做，撤销只改台账那一边。',
};

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] text-ink-3">{name}</p>
      <div className="mt-0.5 whitespace-pre-wrap text-[13px] leading-snug text-ink-1 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

export function Closed({ shut }: { shut: Shut }) {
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
