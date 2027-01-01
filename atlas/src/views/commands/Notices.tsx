// 通知 (koine/0.4/A02/T02): what the sessions sent one another, the last first. He gives on himself, if he wants to, what did not get
// there: nothing here makes a command of his of a notice.

import { useState } from 'react';
import { copyOf, isCut, kindOf, ledgerSaid, noticeSaid, receiptsOf, type NoticeRow, type NoticesListed } from '@/board/notices';
import { accountOf, type SessionsView } from '@/board/sessions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatTime } from '@/lib/format';
import type { LedgerEvent } from '@shared/ledger/projection';
import { CopyText } from './copy';
import { Care, Exact, SaidLine, Words } from './parts';

/** So many until he asks for the others. */
const FIRST = 5;
/** So many events of others at most the report has with each of the two (`REJECTED` in deploy/atlas_server/commands.py). */
const REJECTED = 5;

/** What was read of the ledger: its last events, those after the seq `after`. */
interface Read { events: readonly LedgerEvent[]; after?: number }

export function Notices({ notices: { list, missed, unread }, view, ...read }: { notices: NoticesListed; view: SessionsView } & Read) {
  const [all, setAll] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {unread && <Care cell="unread">通知的账读不出来：现在一条都不送，都算超过限频。到 Mac 上看，办法在部署说明第 33 条。</Care>}
      {missed.map(({ task, n }) => <Care key={task} cell="missed">{task} 的会话另有 {n} 条没有收：超过限频，这里也没有。</Care>)}
      <ul className="grid min-w-0 gap-2">{(all ? list : list.slice(0, FIRST)).map(n => <Notice key={n.number} notice={n} view={view} {...read} />)}</ul>
      {!all && list.length > FIRST && <Button variant="ghost" className="-ml-3 self-start max-md:h-11" onClick={() => setAll(true)}>另有 {list.length - FIRST} 条</Button>}
    </div>
  );
}

function Notice({ notice: n, view, events, after }: { notice: NoticeRow; view: SessionsView } & Read) {
  const ledger = ledgerSaid(n), who = ({ account, session }: NoticeRow['from']) => [account !== undefined && accountOf(view, account), session !== undefined && `会话 ${session}`].filter(Boolean).join('，');
  const receipts = receiptsOf(n, events), isAnswered = receipts.some(r => r.by === 'project'), rejected = [...(n.rejected ?? []), ...(n.ack?.rejected ?? [])];
  return (
    <li>
      <Card className="flex min-w-0 flex-col gap-1.5 px-4 py-3" data-notice={n.number} data-state={n.ack ? 'acked' : n.state}>
        <h3 className="text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]">{n.from.task} 发给 {n.to.task}</h3>
        <p className="text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="who"><Exact text={[who(n.from), who(n.to)].filter(Boolean).join(' → ')} /></p>
        <Words by="会话写的" cell="notice"><Exact text={n.text} /></Words>
        <SaidLine said={noticeSaid(n, isAnswered)} />
        {receipts.map(r => <p key={`${r.by} ${r.at}`} className="pl-5 text-[13px] leading-snug text-ink-1 [overflow-wrap:anywhere]" data-cell={`receipt-${r.by}`}><Exact text={r.text} /><span className="ml-2 text-[11px] text-ink-3">{formatTime(r.at)}</span></p>)}
        {!isAnswered && isCut(n, after) && <p className="pl-5 text-[12px] leading-snug text-ink-3" data-cell="cut">项目会话若早先答复过，这里没有读到。</p>}
        <p className="text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="ledger">台账：<Exact text={ledger.notice} />{ledger.ack !== undefined && <>；回执：<Exact text={ledger.ack} /></>}</p>
        {rejected.map((r, i) => <p key={i} className="text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="rejected">台账另外说，别的会话先前写的 {r.type} <Exact text={`${r.subject} 被驳回：${r.reason}（${r.code}）`} /></p>)}
        {[n, n.ack].some(e => (e?.rejected?.length ?? 0) >= REJECTED) && <p className="text-[12px] leading-snug text-ink-2" data-cell="rejected-more">被驳回的这里至多列 {REJECTED} 条，写通知或回执的会话听得到全部。</p>}
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <span className="min-w-0 flex-1 text-[11px] text-ink-3 [overflow-wrap:anywhere]">{[n.number, kindOf(n), n.about, `${formatTime(n.at)} 发`, n.since && `${formatTime(n.since)} 送到`].filter(Boolean).join(' · ')}</span>
          {n.state === 'left' && <CopyText label="复制" text={() => copyOf(n)} />}
        </div>
      </Card>
    </li>
  );
}
