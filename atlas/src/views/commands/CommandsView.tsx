// /commands (命令, koine/0.4/A02/T00): the owner signs a command here with a passkey, and sees what became of it. How that goes is
// ./signing.tsx's. That the list has changed comes with the live channel, as its topic `commands`; without that topic the server is
// not asked for a list.

import { useEffect, useState } from 'react';
import { UNTOLD } from '@/board/acts';
import { commandOfRow, questionAbout } from '@/board/command';
import { together } from '@/board/todo';
import { canTalk } from '@/board/launcher';
import { eventsOf } from '@/board/steps';
import { PageHeader, Section } from '@/components/Layout';
import { Skeleton } from '@/components/ui/skeleton';
import { AsOfNote } from '@/views/asof-ui';
import { LatestAtlas } from '@/views/atlasAt';
import { Advance } from './Advance';
import { Answer } from './Answer';
import { Confirm } from './Confirm';
import { Enrol } from './Enrol';
import { MessageForm } from './Message';
import { Notices } from './Notices';
import { Notify } from './Notify';
import { SaidLine } from './parts';
import { enrolsHere, supported } from './passkey';
import { Lines, Recent, takenBack } from './Recent';
import { Closed, useSigning } from './signing';
import { commands } from './store';

export default function CommandsView() {
  // On a phone the list is below what was signed from; not before the sheet has gone, which holds the page still.
  const [sent, setSent] = useState(0);
  const signing = useSigning(signed => {
    const isMessage = commandOfRow(signed)?.kind === 'message';
    if (isMessage) setSent(n => n + 1);
    window.setTimeout(() => document.getElementById(isMessage ? 'messages' : 'recent')?.scrollIntoView({ block: 'start' }), 300);
  });
  const { atlas, live, state, topic, loading, shut, steps, questions, under, launcher, lines } = signing;
  const notices = state.list?.notices, talks = canTalk(launcher), isSaid = (l: (typeof lines)[number]) => talks && l.command?.kind === 'message', messages = lines.filter(isSaid);
  const acts = { under, back: takenBack(lines), shut: shut !== undefined && !shut.withdraw, onWithdraw: signing.onWithdraw, onDrop: commands.drop };
  useEffect(() => {
    const prev = document.title;
    document.title = '命令 · atlas';
    return () => {
      document.title = prev;
    };
  }, []);

  const about = (id: string) => questionAbout(atlas, live, id);
  return (
    <div className="min-w-0">
      <PageHeader title="命令" description="用通行密钥签名，让会话开工、开批、关闭，或回答它们的问题。签过名、Mac 验过的才算数。">
        <AsOfNote>这一页只有现在的情况，不随所选的日子变。</AsOfNote>
      </PageHeader>
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-x-8">
        <div className="flex min-w-0 flex-col gap-6">
          {loading ? <Skeleton className="h-24 rounded-xl" /> : shut ? <Closed shut={shut} /> : (
            // Of now, as the whole page: the states of the tasks too.
            <LatestAtlas>
              <Section title="回答问题" count={questions?.length}>
                {questions === undefined ? <Skeleton className="h-20 rounded-xl" /> : <Answer questions={questions && together(questions, q => about(q.decision))} about={about} under={under} onAsk={signing.onAnswer} />}
              </Section>
              <Section title="推进" count={steps.length}>
                {launcher.is === 'untold' && <div className="mb-3"><SaidLine said={{ tone: 'wait', word: `${UNTOLD}。` }} /></div>}
                {launcher.is === 'removed' && <div className="mb-3"><SaidLine said={{ tone: 'wait', word: '调度程序拿掉了，签了由你转交。' }} /></div>}
                <Advance signing={signing} />
              </Section>
            </LatestAtlas>
          )}
          {talks && (
            <Section title="消息" description="写给调度程序开的会话，它答的话也在这里。" id="messages">
              <div className="flex min-w-0 flex-col gap-4">
                {/* Anew once it is signed. */}
                {!loading && !shut && <MessageForm key={sent} signing={signing} />}
                {messages.length > 0 ? <div className="min-w-0"><Lines lines={messages} first={5} {...acts} /></div> : <p className="text-[13px] text-ink-2">还没有消息。</p>}
              </div>
            </Section>
          )}
          {notices && (
            <Section title="通知" description="会话之间发的，只作信息，不是命令。" id="notices">
              <Notices notices={notices} view={signing.view} events={eventsOf(live.recent)} after={live.recent?.after} />
            </Section>
          )}
        </div>
        <Section title="最近的命令" className="lg:col-start-2" id="recent">
          {state.kept.some(k => k.unstored) && <SaidLine said={{ tone: 'bad', word: '这个浏览器存不下签过的命令', next: '有结果之前不要关这一页。' }} />}
          <Recent state={state} lines={lines.filter(l => !isSaid(l))} others={messages.length > 0} cut={live.phase === 'expired' || live.phase === 'retrying'} reads={topic !== undefined || live.phase !== 'live'} {...acts} />
        </Section>
        {live.topics.push !== undefined && <Notify topic={live.topics.push} />}
        {topic && supported && enrolsHere && (
          <Section title="登记通行密钥" description="先在 Mac 上运行登记命令。只有登记过的通行密钥签的命令才算数。" className="lg:col-start-1" id="enrol">
            <Enrol keys={state.keys} />
          </Section>
        )}
      </div>
      <Confirm {...signing.confirm} onClose={signing.close} />
    </div>
  );
}
