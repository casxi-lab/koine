// /commands (命令, koine/0.4/A02/T00): the owner signs a command here with a passkey, and sees what became of it. How that goes is
// ./signing.tsx's. That the list has changed comes with the live channel, as its topic `commands`; without that topic the server is
// not asked for a list.

import { useEffect } from 'react';
import { UNTOLD } from '@/board/acts';
import { questionAbout } from '@/board/command';
import { PageHeader, Section } from '@/components/Layout';
import { Skeleton } from '@/components/ui/skeleton';
import { AsOfNote } from '@/views/asof-ui';
import { LatestAtlas } from '@/views/atlasAt';
import { Advance } from './Advance';
import { Answer } from './Answer';
import { Confirm } from './Confirm';
import { Enrol } from './Enrol';
import { SaidLine } from './parts';
import { enrolsHere, supported } from './passkey';
import { Recent } from './Recent';
import { Closed, useSigning } from './signing';
import { commands } from './store';

export default function CommandsView() {
  // On a phone the list is below what was signed from; not before the sheet has gone, which holds the page still.
  const signing = useSigning(() => window.setTimeout(() => document.getElementById('recent')?.scrollIntoView({ block: 'start' }), 300));
  const { atlas, live, state, topic, loading, shut, steps, questions, under, launcher } = signing;
  useEffect(() => {
    const prev = document.title;
    document.title = '命令 · atlas';
    return () => {
      document.title = prev;
    };
  }, []);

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
                {questions === undefined ? <Skeleton className="h-20 rounded-xl" /> : <Answer questions={questions} about={id => questionAbout(atlas, live, id)} under={under} onAsk={signing.onAnswer} />}
              </Section>
              <Section title="推进" count={steps.length}>
                {launcher.is === 'untold' && <div className="mb-3"><SaidLine said={{ tone: 'wait', word: `${UNTOLD}。` }} /></div>}
                {launcher.is === 'removed' && <div className="mb-3"><SaidLine said={{ tone: 'wait', word: '调度程序拿掉了，签了由你转交。' }} /></div>}
                <Advance signing={signing} />
              </Section>
            </LatestAtlas>
          )}
        </div>
        <Section title="最近的命令" className="lg:col-start-2" id="recent">
          {state.kept.some(k => k.unstored) && <SaidLine said={{ tone: 'bad', word: '这个浏览器存不下签过的命令', next: '有结果之前不要关这一页。' }} />}
          <Recent state={state} lines={signing.lines} under={under} cut={live.phase === 'expired' || live.phase === 'retrying'} reads={topic !== undefined || live.phase !== 'live'} shut={shut !== undefined && !shut.withdraw} onWithdraw={signing.onWithdraw} onDrop={commands.drop} />
        </Section>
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
