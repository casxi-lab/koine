// 最近的命令, and the messages under 消息: what this browser signed and nobody has said the end of, then the server's list, the last first.

import { useState } from 'react';
import { commandOfRow, commandTitle, DROPS, RESENT, rowSaid, sendingSaid, withdrawable, type Row, type Said, type Sending, type UnderWay } from '@/board/command';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { CommandsState } from '@/data/commands';
import { formatTime } from '@/lib/format';
import type { Command } from '@shared/command/command';
import { Exact, LoginLink, Reply, SaidLine, Words } from './parts';

export interface Line { row: Row; command?: Command; title: string; said: Said; status: string; sending?: Sending }

/** Whether what is shown is the site's, and of when. `cut`: it is not asked any more. */
function readSaid({ list, read, at, kept }: CommandsState, cut: boolean): Said | undefined {
  if (read === 'none' || (read === 'ok' && !cut)) return undefined;
  return { tone: 'bad', word: '没有读到站点上的命令', next: list ? `下面是 ${formatTime(new Date(at!).toISOString())} 读到的。` : kept.length > 0 ? '下面只有这个浏览器签过的。' : undefined };
}

/** What this browser signed and nobody has said the end of, then the server's list. */
export function linesOf(state: CommandsState, roster?: Parameters<typeof rowSaid>[2]): Line[] {
  const rows = state.list?.commands ?? [];
  const titleOf = (c: Command | undefined) => {
    const session = c?.kind === 'message' ? roster?.find(s => s.session === c.target.session) : undefined;
    return session ? `发给 ${session.task} 的会话` : commandTitle(c);
  };
  const here = new Set(rows.map(r => r.digest));
  return [
    ...state.kept.filter(k => !here.has(k.digest)).map((k): Line => {
      const row = { number: k.number, digest: k.digest, command: k.command }, { sending } = k;
      const command = commandOfRow(row);
      // Without `sending` the site has it, and only the list has not been read yet.
      return { row, command, title: titleOf(command), said: sending ? sendingSaid(sending, command, !k.unstored) : rowSaid(row, command, roster), status: sending ?? 'received', sending };
    }),
    ...rows.map((row): Line => {
      const command = commandOfRow(row);
      return { row, command, title: titleOf(command), said: rowSaid(row, command, roster), status: row.status ?? 'received' };
    }),
  ];
}

/** The digests of what a withdrawal that the Mac has taken is for. */
export const takenBack = (lines: readonly Line[]): ReadonlySet<string> =>
  new Set(lines.flatMap(l => ((l.row.status === 'accepted' || l.row.status === 'tried') && l.command?.kind === 'withdraw' ? l.command.object! : [])));

/** `back`: what was taken back. `shut`: not even a withdrawal can be signed. */
interface Acts { under: UnderWay; back: ReadonlySet<string>; shut: boolean; onWithdraw: (r: Row, c?: Command) => void; onDrop: (digest: string) => void }
/** `lines`: those of `linesOf(state)` that stand here; `others`: some stand elsewhere. `reads`: the site has commands to be read. */
export function Recent({ state, lines, others, reads, cut, ...acts }: { state: CommandsState; lines: Line[]; others: boolean; reads: boolean; cut: boolean } & Acts) {
  const note = readSaid(state, cut);
  if (lines.length === 0) return note ? <SaidLine said={note} /> : <p className="text-[13px] text-ink-2">{reads && !state.list ? '正在读……' : others ? '还没有别的命令。' : '还没有命令。'}</p>;
  return (
    <>
      {note && <div className="mb-2"><SaidLine said={note} /></div>}
      <Lines lines={lines} first={20} {...acts} />
    </>
  );
}

/** `first`: so many until he asks for the others. */
export function Lines({ lines, first, under, back, shut, onWithdraw, onDrop }: { lines: readonly Line[]; first: number } & Acts) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="grid min-w-0 gap-2">
        {(all ? lines : lines.slice(0, first)).map(({ row, command, title, said, status, sending }) => {
          const can = withdrawable(row, command), going = can && under.signed.has(row.digest);
          const text = command?.kind === 'message' ? command.body.text as string : undefined, since = text !== undefined && row.stage?.at !== 'queued' ? row.stage?.since : undefined;
          const asks = can && !shut && !going && !back.has(row.digest);
          return (
            <li key={row.digest}>
              <Card className="flex min-w-0 flex-col gap-1.5 px-4 py-3" data-command={row.number} data-status={status}>
                <h3 className="text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]"><Exact text={title} /></h3>
                {text !== undefined && <Words by="你写的" cell="text"><Exact text={text} /></Words>}
                <SaidLine said={said} />
                {row.reply !== undefined && <Reply text={row.reply} />}
                {going && <SaidLine said={{ tone: 'wait', word: '撤销还没有结果' }} />}
                {can && !going && under.unproven.has(row.digest) && <SaidLine said={{ tone: 'wait', word: '另有一条撤销在等 Mac，还没有验过签名' }} />}
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3">
                  <span className="min-w-0 text-[11px] text-ink-3 [overflow-wrap:anywhere]">{[row.number, text !== undefined && `会话 ${command!.target.session}`, command?.account !== undefined && `Claude Code ${command.account}`, command && `${formatTime(command.at)}${text === undefined ? '' : ' 签'}`, since && `${formatTime(since)} 送到`].filter(Boolean).join(' · ')}</span>
                  <span className="ml-auto flex items-center gap-2">
                    {sending === 'login' && <LoginLink />}
                    {sending && DROPS.has(sending) && <Button size="sm" onClick={() => onDrop(row.digest)}>不再显示</Button>}
                    {asks && sending && RESENT.has(sending) && <span className="min-w-0 text-[12px] text-ink-2">要停它，签一次撤销：{command?.kind === 'answer' ? '两条里先到 Mac 的算数。' : '还没有交给执行者就撤得掉。'}</span>}
                    {asks && <Button size="sm" onClick={() => onWithdraw(row, command)}>撤销</Button>}
                  </span>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      {!all && lines.length > first && <Button variant="ghost" className="-ml-3 mt-2 max-md:h-11" onClick={() => setAll(true)}>另有 {lines.length - first} 条</Button>}
    </>
  );
}
