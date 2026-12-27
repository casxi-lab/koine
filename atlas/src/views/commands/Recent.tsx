// 最近的命令: what this browser signed and nobody has said the end of, then the server's list, the last first.

import { useState } from 'react';
import { commandOfRow, commandTitle, rowSaid, sendingSaid, withdrawable, type Row, type Said, type Sending } from '@/board/command';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FINAL, UNSENT, type CommandsState } from '@/data/commands';
import { formatTime } from '@/lib/format';
import type { Command } from '@shared/command/command';
import { LoginLink, SaidLine } from './parts';

const FIRST = 20;

interface Line { row: Row; command?: Command; said: Said; status: string; sending?: Sending }

/** `shut`: not even a withdrawal can be signed. */
export function Recent({ state, shut, onWithdraw, onDrop }: { state: CommandsState; shut: boolean; onWithdraw: (r: Row, c?: Command) => void; onDrop: (digest: string) => void }) {
  const [all, setAll] = useState(false);
  const rows = state.list?.commands ?? [];
  const here = new Set(rows.map(r => r.digest));
  const lines: Line[] = [
    ...state.kept.filter(k => k.sending && !here.has(k.digest)).map((k): Line => {
      const row = { number: k.number, digest: k.digest, command: k.command }, sending = k.sending!;
      const command = commandOfRow(row);
      return { row, command, said: sendingSaid(sending, command, !state.volatile), status: sending, sending };
    }),
    ...rows.map((row): Line => {
      const command = commandOfRow(row);
      return { row, command, said: rowSaid(row, command), status: row.status ?? 'received' };
    }),
  ];
  // What is being taken back, by a withdrawal that the Mac has not judged: until then it is not taken back.
  const going = new Set(lines.filter(l => l.command?.kind === 'withdraw' && !(l.sending && FINAL.has(l.sending)) && (l.row.status === undefined || l.row.status === 'waiting')).map(l => l.command!.object));
  if (lines.length === 0) return <p className="text-[13px] text-ink-2">还没有命令。</p>;
  return (
    <>
      <ul className="grid min-w-0 gap-2">
        {(all ? lines : lines.slice(0, FIRST)).map(({ row, command, said, status, sending }) => {
          const can = withdrawable(row, command);
          const unsent = sending && UNSENT.has(sending), final = sending && FINAL.has(sending);
          return (
            <li key={row.digest}>
              <Card className="flex min-w-0 flex-col gap-1.5 px-4 py-3" data-command={row.number} data-status={status}>
                <h3 className="text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]">{commandTitle(command)}</h3>
                <SaidLine said={said} />
                {can && going.has(row.digest) && <SaidLine said={{ tone: 'wait', word: '撤销还没有送到' }} />}
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3">
                  <span className="min-w-0 text-[11px] text-ink-3 [overflow-wrap:anywhere]">{[row.number, command && formatTime(command.at)].filter(Boolean).join(' · ')}</span>
                  <span className="ml-auto flex items-center gap-2">
                    {sending === 'login' && <LoginLink />}
                    {(unsent || final) && <Button size="sm" onClick={() => onDrop(row.digest)}>{unsent ? '不发了' : '不再显示'}</Button>}
                    {!unsent && !final && can && !shut && !going.has(row.digest) && <Button size="sm" onClick={() => onWithdraw(row, command)}>撤销</Button>}
                  </span>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      {!all && lines.length > FIRST && <Button variant="ghost" className="-ml-3 mt-2 max-md:h-11" onClick={() => setAll(true)}>另有 {lines.length - FIRST} 条</Button>}
    </>
  );
}
