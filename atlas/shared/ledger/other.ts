// What the owner can have a session do of a task besides its next step (koine/0.4/A02/T01, rows 7 to 9 of a02-t01-actions.tsv): to
// write a change of the plan, to tell the other projects, and to lift what holds the task up. Each has a full text of its own, written
// as advance.ts writes that of a step: the same input gives the same text byte for byte, and it has no time in it.

import { fullText, leadName, type BriefInput } from './advance.ts';

export const OTHERS = ['plan-change', 'notify', 'unblock'] as const;
export type Other = (typeof OTHERS)[number];
export const OTHER_NAME: Readonly<Record<Other, string>> = { 'plan-change': '写计划变更', notify: '告知各项目', unblock: '解除阻塞、恢复' };

/** What holds a task up, as the ledger has it: `until` and `on` in the words they were written with, and the record that was written of it. */
export interface Halt { kind: 'paused' | 'stopped' | 'wait'; what: string; on?: string | null; until?: string | null; record?: string }
/** A notice of a shared page that not everybody has answered: who has not. */
export interface OpenNotice { about: string; of: number; waits: readonly string[] }

export interface OtherInput extends Pick<BriefInput, 'plan' | 'task' | 'title' | 'row' | 'stagePlan' | 'seq' | 'commit' | 'note'> {
  halts: readonly Halt[];
  notices: readonly OpenNotice[];
}

/** The event that ends each, and what it takes. */
const ENDS: Readonly<Record<Halt['kind'], string>> = {
  paused: '写 `task.unpause`。它要负责人的决定编号或回答文件：还没有，就先问他要',
  stopped: '写 `task.resume`，`basis` 写负责人签了这条命令，与条件是怎样满足的',
  wait: '写 `wait.clear`',
};

function halted({ kind, what, on, until, record }: Halt): string[] {
  const none = kind === 'paused' ? '台账里没有写' : `没有读到${record ? '，照那份记录写的' : '，去台账里看'}`;
  return [`- ${what}${on ? `（${on}）` : ''}${record ? `，记录 \`${record}\`` : ''}。`, `  - 解除条件：${until ? `“${until}”` : none}`, `  - 条件确实满足了，${ENDS[kind]}。`];
}

const telling = ({ about, of, waits }: OpenNotice): string => `- ${about} 告知了 ${of} 个项目，还没有答的：${waits.join('、')}。`;

export function otherBrief(action: Other, x: OtherInput): string {
  const { plan: { project, stage }, task } = x, lead = leadName(project, stage);
  const row = x.row === x.stagePlan ? [`- 计划页 \`${x.row}\`：本任务的一行。`] : [`- 计划页 \`${x.row}\`：本任务的一行。`, `- 阶段计划 \`${x.stagePlan}\`。`];
  const own: Readonly<Record<Other, () => [string, string[]][]>> = {
    'plan-change': () => [
      ['要改什么', ['- 照最后一节“负责人另外写的”。它没有写清的，先问，不自己补。', '- 只写这一份计划变更：不顺手开批，不改它没有提到的。']],
      ['先读', [...row, '- 模板 `templates/plan-change-record.md`。', '- skill `koine-plan-change`，写记录时再看 `koine-record`。']],
      ['合并之前', ['- 这条命令只叫你写，不算批准：要负责人批准的，照旧等他批准。', `- 照 \`plans/${project}.md#任务行与执行\` 的“合并”一条，先问项目会话 ${lead}。`]],
    ],
    notify: () => [
      ['告知什么', x.notices.length > 0 ? x.notices.map(telling) : ['- 台账里没有还没答完的告知。这一批改了共享页面的，改了哪几页就告知哪几页；没有改，就回报没有做。']],
      ['怎样告知', ['- 照 `plans/koine.md#任务行与执行` 的“共享页面的改动”一条：写明改了哪些页、对它们正在写的记录有什么影响。', '- 发出时写 `notice.send`，已经发过的不重发；谁回了写 `notice.ack`。', '- 哪个项目的会话不在线，回报时写明，由负责人转交。']],
    ],
    unblock: () => [
      ['挡着它的', x.halts.flatMap(halted)],
      ['怎样做', ['- 负责人签这一条，是要你解除。先逐条核对上面的条件；有一条没有满足，就不解除，回报是哪一条、差什么。', '- 条件是要负责人定的：看他在最后一节写了没有，没有写就先问他。', '- 解除之后，照 skill `koine-line` 接着做它的下一步。']],
      ['先读', [...row, '- skill `koine-line`。']],
    ],
  };
  return fullText(`${task}：${OTHER_NAME[action]}`, [
    ['任务', [`- 任务：\`${task}\` ${x.title}`, `- 动作：${OTHER_NAME[action]}`, `- 依据：\`台账#${x.seq}\`、\`koine@${x.commit}\``]],
    ...own[action](),
  ], x.note);
}
