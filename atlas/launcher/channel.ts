// The channel server of a session (koine/0.4/A02/T01, design rows 32 to 35; ADR-0072 decision 12), a bundle of its own. Claude Code starts one
// for each session, as its child, and speaks MCP with it on its standard input and output; the package does that part. Its socket,
// in the launcher's 0700 directory, listens to one process: the one that launchd says is the launcher's job. Of any other not a
// byte is read.
//   node channel.mjs <the launcher's label>     with ATLAS_CHANNEL, the socket to make, in the environment (host.ts)
// It puts what the launcher sends into the session as it is, and has seven tools. With `done` the session says of a command that it
// was given what came of it, in one of three words; with `reply` (koine/0.4/A02/T02, design rows 16 to 22) it answers a message of the
// owner's, once, in words that go to his site; with `notify` (rows 35 to 47) it sends the session of another task a notice, and with `ack` it
// says that it has read one. By these alone a text of the session's gets out. With `stage` (rows 58 to 74) it reports how far its batch is,
// which goes into the ledger from here and by no way to a command. With `ask` (koine/0.4/A02/T03) it asks the owner, and with `ask_merge`, which is an `ask` from here on, whether a PR may be merged. All else is the launcher's: it keeps
// it: where that is not there, or does not say in time that it has it, the session is told to come again, and nothing is kept here.
// Of a notice or a question that the launcher may have by then it is told that nobody knows, for a second one would be another. Whose
// the session is, no tool asks: the launcher says it on its connection.
//
// What of this goes into the ledger this server writes itself, from a program of its own each time (ledger.ts). Its own working directory is `/`.

import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { chmodSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { checkPrivateDir } from '../ledger/agent/secrets.ts';
import { loadPeercred, peerOf, prepareSocketPath } from '../ledger/agent/socket.ts';
import { PHASES, ROLES, TIERS } from '../shared/ledger/kinds.ts';
import { isObj } from '../shared/ledger/validate.ts';
import type { Ask } from '../shared/ask.ts';
import { askOfMerge, type Merge } from '../shared/ask-merge.ts';
import { LINES, NOTICE, REPLY, type Unfit, unfit } from '../shared/session-text.ts';
import { ASK_TOOL, askedSaid, misfitOf as misfitOfAsk } from './ask.ts';
import { ASK_MERGE_TOOL, misfitOf as misfitOfMerge } from './ask-merge.ts';
import { versionOf } from './files.ts';
import { AN_HOUR, LedgerWriter, type News } from './ledger.ts';
import { mergeTest } from './merge-test.ts';
import type { Left, Written } from './protocol.ts';
import { CRITERIA, draftOf, misfitOf, MOST, type Stage, stageOf } from './stage.ts';
import { type Call, type ChannelState, type Draft, type Heard, KINDS, type Message, misfit, NOTED, readLines, type Leading, type Result, RESULTS, type Task, type Told, type Write } from './wire.ts';

const [label, launchctl = '/bin/launchctl'] = process.argv.slice(2);
const socket = process.env.ATLAS_CHANNEL;
if (!label || !socket) {
  console.error('the channel server is started by a session of the launcher\'s');
  process.exit(2);
}
const self = fileURLToPath(import.meta.url);
const readPeer = loadPeercred(path.join(path.dirname(self), 'peercred.node'));
process.chdir('/');

/** How long the launcher has to say what became of a reply, or that it has a call; and then what became of that: another session may take two minutes to be there, and the ledger one. */
const HEARD_MS = 15_000, OVER_MS = 5 * 60_000;

const ledger = new LedgerWriter({ node: process.execPath, program: path.join(path.dirname(self), 'ledger-writer.mjs'), changed: () => listening.forEach(tell) });
const state: ChannelState & Required<Omit<ChannelState, 'version' | 'listed'>> = { version: versionOf(readFileSync(self, 'utf8')), listed: false, results: {}, replies: {}, calls: {}, wrote: ledger.wrote };
/** Who waits to hear what became of a reply, by its number; undefined: nobody says. */
const waiting = new Map<string, (h: Heard | undefined) => void>();
/** The same of each call. */
const calling = new Map<string, (t: Told) => void>();
/** The stage that the session leads: such a one has no task (koine/0.4/A03/T01). */
let leading: string | undefined;
/** The commands that this server has given the session. */
const given = new Set<string>();
const listening = new Set<net.Socket>();
const tell = (c: net.Socket) => c.write(`${JSON.stringify(state)}\n`);

const mcp = new Server({ name: 'atlas', version: '1.0.0' }, {
  capabilities: { experimental: { 'claude/channel': {} }, tools: {} },
  instructions: 'atlas 送来的消息以 <channel source="atlas" kind="…" number="…" seq="…"> 开头。各种 kind 当什么，见系统提示。负责人发来的消息用 reply 回一次，别的 owner-command 用 done 报一次结果，line-notice 与 owner-answer 用 ack 回执一次。',
});

const roles = (of: object) => ({ type: 'object', properties: Object.fromEntries(ROLES.map(r => [r, of])), additionalProperties: false });
mcp.setRequestHandler(ListToolsRequestSchema, () => {
  state.listed = true;
  listening.forEach(tell);
  return {
    tools: [{
      name: 'done',
      description: '回报一条 owner-command 的结果：做了、停住了，或没有做。每条报一次。',
      inputSchema: {
        type: 'object',
        properties: {
          number: { type: 'string', description: '命令编号，照标记里的 number 写' },
          result: { type: 'string', enum: [...RESULTS], description: '做完了写“做了”，做了一部分而停住写“停住了”，没有动手写“没有做”' },
        },
        required: ['number', 'result'],
        additionalProperties: false,
      },
    }, {
      name: 'reply',
      description: '回答负责人从网站发来的一条消息，或逐项回报一条“接手”命令。每条回一次，他在网站上看到。按会公开的来写：会话写记录时可能引用这段文字。密钥与令牌不要写。',
      inputSchema: {
        type: 'object',
        properties: {
          number: { type: 'string', description: '那条消息或命令的编号，照标记里的 number 写' },
          text: { type: 'string', description: `你的话，纯文字，可以换行，至多 ${REPLY} 个字、${LINES} 行` },
        },
        required: ['number', 'text'],
        additionalProperties: false,
      },
    }, {
      name: 'notify',
      description: '给另一个任务的会话发一条通知，对方只当信息看。按会公开的来写：会话写记录时可能引用这段文字，负责人在网站上也看得到。密钥与令牌不要写。规则或判据点名要告知某个项目的不用它，那要由项目会话发。只由主会话调用，派出的代理不用。',
      inputSchema: {
        type: 'object',
        properties: {
          to: { type: 'string', description: '收的任务，如 koine/0.4/A02/T02' },
          text: { type: 'string', description: `通知的话，纯文字，可以换行，至多 ${NOTICE} 个字、${LINES} 行` },
          kind: { type: 'string', enum: [...NOTED], description: '规则或判据要求告知的才写，另记进台账：prerequisite 是跨项目的前提，criterion 是判据要求的' },
          about: { type: 'string', description: '与 kind 一起写，只写编号：PR（koine#2248）、任务，或任务加判据（koine/0.4/A02/T02 D3）' },
        },
        required: ['to', 'text'],
        additionalProperties: false,
      },
    }, {
      name: 'ack',
      description: '回执：你读到了一条 line-notice 或 owner-answer。每条回一次。不算答应，也不算项目的答复；对通知有话要说的用 notify。只由主会话调用，派出的代理不用。',
      inputSchema: {
        type: 'object',
        properties: { number: { type: 'string', description: '它的编号，照标记里的 number 写' } },
        required: ['number'],
        additionalProperties: false,
      },
    }, {
      name: 'stage',
      description: '报你的任务到了哪一步，记进台账，网站的看板跟着变。这几个时候各报一次：开批；第一次派出实现的代理；派出审查者，收回审查者；开始改；派出核对者，收回核对者；请负责人批准合并（不用他批准的不报）；检查与审查都过了；实现的 PR 合并了。只由主会话调用，派出的代理不用。',
      inputSchema: {
        type: 'object',
        properties: {
          batch: { type: 'integer', minimum: 1, maximum: MOST, description: '第几批' },
          phase: { type: 'string', enum: [...PHASES], description: 'opened 开批，implementing 实现，review 审查，fixing 改正，verifying 核对，awaiting-owner 等负责人批准合并，ready 可以合并，recording 写记录' },
          round: { type: 'integer', minimum: 1, maximum: MOST, description: '只在 review 与 verifying 时写，一定要写：第几轮；核对写它所确认的那一轮' },
          edge: { type: 'string', enum: ['out', 'back'], description: '只在 review 与 verifying 时写，一定要写：派出写 out，收回写 back' },
          criteria: { type: 'array', items: { type: 'string' }, maxItems: CRITERIA, description: '只在 opened 时写，一定要写：这一批要勾的判据，如 ["D1","D2"]' },
          agents: { ...roles({ type: 'integer', minimum: 0, maximum: MOST }), required: [...ROLES], description: '只在 opened 时写，一定要写：写作、复核、核对各几名。别的节点不要写，派出时也不写' },
          tiers: { ...roles({ type: 'string', enum: [...TIERS] }), description: '只在 opened 时写：有代理的角色各是哪一档' },
          basis: { type: 'string', description: '只在 opened 时写，一定要写：依据的回答编号（如 koine-20270101T0221Z、krepi-677，照那个项目的编法）或决定编号（如 OD-D727），只写编号' },
          command: { type: 'string', description: '只在照负责人签名的“开第 k 批”命令开批时写：那条命令的编号 cmd-…。别的消息与命令的编号不是它，不要拿来填；不是照它开的，不写' },
        },
        required: ['batch', 'phase'],
        additionalProperties: false,
      },
    }, ASK_TOOL, ASK_MERGE_TOOL],
  };
});

const say = (text: string, isError = false) => ({ content: [{ type: 'text' as const, text }], isError });
const NOT_HEARD = '没有收下，过一会儿再试';
/** What is wrong with a text, and what to do about it, before 再回 or 再发. */
const WRONG: Record<Exclude<Unfit, 'long'>, string> = {
  lines: `没有收下：超过 ${LINES} 行。写短一点`,
  control: '没有收下：里面有换行与制表符以外的控制字符。去掉',
  unseen: '没有收下：里面有看不见的字符，或会把文字次序倒过来的字符。去掉',
  broken: '没有收下：里面有不成对的代理字符。去掉',
  secret: '没有收下：里面有样子像密钥或令牌的一段。去掉',
};
const wrongWith = (why: Unfit, most: number): string => (why === 'long' ? `没有收下：超过 ${most} 个字。写短一点` : WRONG[why] ?? '没有收下。改过');
/** What the session is told of a reply that is not taken. */
const whyNot = (why: NonNullable<Heard['why']>): string =>
  why === 'not-a-message' ? '没有收下：会话这次打开之后没有收到过这个编号的消息。别的命令用 done 报结果' : why === 'again' ? '这条已经回过，网站上是第一次的话，这次的没有收下' : `${wrongWith(why, REPLY)}再回`;

async function reply({ number, text, ...other }: Record<string, unknown>) {
  if (typeof number !== 'string' || typeof text !== 'string' || text.trim() === '' || Object.keys(other).length > 0) return say('reply 要两项：number 与 text，text 里要有字', true);
  const why = given.has(number) ? unfit(text, REPLY) : 'not-a-message';
  if (why) return say(whyNot(why), true);
  if (listening.size === 0 || waiting.has(number)) return say(NOT_HEARD, true);
  const heard = await new Promise<Heard | undefined>(resolve => {
    const late = setTimeout(() => resolve(undefined), HEARD_MS);
    waiting.set(number, h => (clearTimeout(late), resolve(h)));
    state.replies[number] = text;
    listening.forEach(tell);
  });
  waiting.delete(number);
  delete state.replies[number];
  if (heard) return heard.why === undefined ? say('收下了，会送到网站') : say(whyNot(heard.why), true);
  listening.forEach(tell); // so that it is not taken after the session was told that it is not
  return say(NOT_HEARD, true);
}

/** Why a notice was not sent: the first stays on the site, as all but the last do. */
const LEFT: Record<Exclude<Left, 'app'>, string> = {
  limit: '超过限频', 'launcher-stopped': '调度程序那时停着', stopped: '对方的会话没有开着', paused: '对方的任务标着“先停一下”', other: '对方的会话里换了对话', channel: '对方的会话现在连不上', 'no-session': '那个任务没有会话',
  closed: '那个任务已经关闭', 'not-ready': '对方的会话 2 分钟里没有起好', 'old-channel': '对方的会话要重启过才收得到通知', refused: '台账驳回了',
};
const FAILED: Record<string, string> = {
  'no-ledger': '这里没有配台账', 'no-worktree': '没有目录可用', unreachable: '台账代理没有答话', 'notice-not-stored': '那条通知没有记进台账', 'not-there': '代理与台账里都没有它',
  'too-often': `报得太勤，一小时至多 ${AN_HOUR} 件`,
  'keys-unread': '读不到项目的键表，不知道决定编号的前缀',
  'plan-not-set': '判据没有核成，这里没有配 koine 的主 checkout', 'plan-unread': '判据没有核成，读不到这一版的计划', 'plan-late': '判据没有核成，读计划太久了', 'not-in-plan': '计划里没有这个任务', criterion: '计划里这个任务没有这样的判据',
};
const ANEW = '之后没有再报过别的步，就把它再报一次';
/** What came of an event, as the agent said it. */
const entered = (w: Written): string =>
  w.is === 'stored' ? `台账：记进了${w.seq === undefined ? '' : `（seq ${w.seq}）`}` : w.is === 'queued' ? '台账：在代理里排着，还没有记进'
    : w.is === 'refused' ? `台账：驳回了，${w.code}：${w.reason}${w.code === 'server-409' ? `。同时有别的事件写进来，它没有记进；${ANEW}` : ''}` : w.is === 'failed' ? `台账：没有写成，${FAILED[w.code] ?? w.code}${w.code === 'not-there' ? `；${ANEW}` : ''}` : '台账：不知道记没记下，可能已经记下，不要重写';

/** What the session is told of a call, once it is over. */
function saidOf(t: Told): ReturnType<typeof say> {
  const more = t.ledger ? `。${entered(t.ledger)}` : '';
  if (t.is === 'sent') return say(`已经交给对方的会话，编号 ${t.number}。对方读到没有，网站上看得到${more}`);
  if (t.is === 'unknown') return say(`不知道送没送到对方（编号 ${t.number}），不会再送。网站上看得到，不要重发${more}`, true);
  if (t.is === 'acked') return say(`回执记下了，网站上看得到${more}`);
  if (t.is === 'asked') {
    const { text, isError } = askedSaid(t.asked!, entered);
    return say(text, isError);
  }
  if (t.is === 'left') return say(`没有送到对方：${LEFT[t.why as keyof typeof LEFT] ?? t.why}。已经留在网站上（编号 ${t.number}），由负责人决定要不要转交，不要重发${more}`, true);
  switch (t.why) {
    case 'too-many': return say('没有收：超过限频，网站上也没有留。不要重发', true);
    case 'not-yours': return say('没有收下：这个会话没有收到过这个编号的通知或回答。编号照标记里的 number 写', true);
    case 'again': return say('这条已经回执过，不用再回', true);
    case 'to': return say('没有收下：to 要写别的任务的编号，如 koine/0.4/A02/T02；它的项目要在这台 Mac 的名单里', true);
    case 'kind': return say(`没有收下：kind 只有 ${NOTED.join('、')}；别的种类由项目会话发`, true);
    case 'about': return say('没有收下：about 与 kind 一起写，只写编号：PR（koine#2248）、任务，或任务加判据（koine/0.4/A02/T02 D3）；它的项目要在这台 Mac 的名单里', true);
    case 'empty': return say('没有收下：text 里要有字', true);
    case 'unread': return say('没有收：调度程序读不出问过的题的账，要人去看。告诉负责人', true);
    case 'cleared': return say('没有收：这里换过对话（/clear），回答送不进来。请负责人在网站上给这个会话签“重启”，回到原来的对话再问', true);
    default: return say(`${wrongWith(t.why as Unfit, NOTICE)}再发`, true);
  }
}

/** Ask the launcher, and wait for what comes of it. `unheard`: what the session is told when it may have it and does not say so. */
async function call(c: Call, unheard: string, late = '不要重来，网站上看得到'): Promise<ReturnType<typeof say>> {
  if (listening.size === 0 || !ledger.task) return say(NOT_HEARD, true);
  const id = randomUUID();
  const told = await new Promise<Told | undefined>(resolve => {
    let late = setTimeout(() => resolve(undefined), HEARD_MS);
    calling.set(id, t => {
      clearTimeout(late);
      if (t.is !== 'taken') return resolve(t);
      late = setTimeout(() => resolve(t), OVER_MS);
    });
    state.calls[id] = c;
    listening.forEach(tell);
  });
  calling.delete(id);
  delete state.calls[id];
  const said = !told ? say(unheard, true) : told.is === 'taken' ? say(`收下了${told.number === undefined ? '' : `，编号 ${told.number}`}，还不知道后来怎样。${late}`) : saidOf(told);
  if (!told || told.is === 'taken') listening.forEach(tell);
  return said;
}
const isText = (v: unknown) => typeof v === 'string', isTextOrNone = (v: unknown) => v === undefined || typeof v === 'string';
function notify({ to, text, kind, about, ...other }: Record<string, unknown>) {
  if (!isText(to) || !isText(text) || !isTextOrNone(kind) || !isTextOrNone(about) || Object.keys(other).length > 0) return say('notify 要 to 与 text，另可以写 kind 与 about；没有别的项', true);
  const c = { tool: 'notify', to, text, ...(kind !== undefined && { kind, about }), ...(about !== undefined && { about }) } as Call & { tool: 'notify' }, why = misfit(c, ledger.task?.ledger?.projects);
  return why ? saidOf({ op: 'told', call: '', is: 'refused', why }) : call(c, '不知道收没收下。先不要重发，网站上看得到');
}
function ack({ number, ...other }: Record<string, unknown>) {
  if (!isText(number) || Object.keys(other).length > 0) return say('ack 只要一项：number，照标记里的 number 写', true);
  return call({ tool: 'ack', number: number as string }, NOT_HEARD);
}
function ask(args: Record<string, unknown>) {
  const { task } = ledger, UNKNOWN = '台账：不知道记没记下，不要重问。网站上看得到';
  if (!task) return say(NOT_HEARD, true);
  if (!task.ledger) return say('没有收：这里没有配台账。照项目原来的做法问他', true);
  const why = misfitOfAsk(args, task.task);
  return why ? say(`没有收：${why}`, true) : call({ tool: 'ask', questions: args.questions as Ask[] }, UNKNOWN, UNKNOWN);
}
/** The launcher's config is in `etc`, beside the directory that this is in (deploy/launcher/install.sh). */
function askMerge(args: Record<string, unknown>) {
  const why = misfitOfMerge(args, mergeTest(path.join(path.dirname(self), '..', 'etc')));
  return why ? say(`没有收：${why}`, true) : ask({ questions: [askOfMerge(args as unknown as Merge)] });
}

const saidOfStage = ({ batch, phase, round, edge }: Stage): string => `第 ${batch} 批 ${phase}${round === undefined ? '' : ` 第 ${round} 轮 ${edge}`}`;
/** The reports that are not written yet: one is after the other, as they were made. */
let before: Promise<unknown> = Promise.resolve(), inLine = 0;
const IN_LINE = 5;
/** Report how far the batch is. It goes into the ledger whether the launcher is there or not, once it has said whose the session is. */
async function stage(args: Record<string, unknown>) {
  const { task } = ledger;
  if (!task) return say('没有报：还不知道这是哪个任务的会话。过一会儿再报；一直这样，就用写入工具写', true);
  if (!task.ledger) return say('没有报：这里没有配台账，用写入工具写', true);
  const why = misfitOf(args, task.ledger.projects);
  if (why) return say(`没有报：${why}`, true);
  if (inLine >= IN_LINE) return say(`没有报：前面 ${IN_LINE} 步还没有写完，等它们有了结果再报`, true);
  inLine += 1;
  const s = args as unknown as Stage, draft = draftOf(randomUUID(), task.task, s), going = before.then(() => ledger.write(draft)).finally(() => (inLine -= 1));
  before = going.catch(() => undefined);
  const { written, plan, missing } = await going;
  const read = plan === undefined || written.is !== 'failed' ? '' : `${missing ? `：${missing.join('、')}` : ''}。读的是 koine@${plan.slice(0, 12)}；刚合并的要等几分钟才读得到`;
  return say(`${saidOfStage(s)}。${entered(written)}${read}${written.is === 'queued' || written.is === 'unknown' ? '；有了结果，你下一次用 atlas 的工具时说' : ''}`, written.is !== 'stored' && written.is !== 'queued');
}

/** What the ledger agent had to say besides: of an event that waited, and of others' events, which it tells once and to whoever asks. */
const nameOf = ({ type, subject, payload, note }: Draft): string => {
  const s = stageOf({ type, payload, note }, ledger.task!.ledger!.projects);
  return s ? `stage（${saidOfStage(s)}）` : type === 'decision.open' ? `ask（${subject}）` : `${type}（${String(payload.about ?? payload.notice)}）`;
};
const newsOf = (n: News): string => 'written' in n ? `先前的 ${nameOf(n.draft)}有结果了。${entered(n.written)}`
  : `台账代理另外捎来：别的会话先前写的 ${n.refused.type} ${n.refused.subject} 被驳回，${n.refused.code}：${n.refused.reason}`;

/** What only the session of a task has a use for. */
const OF_TASKS: readonly string[] = ['notify', 'ack', 'stage', 'ask', 'ask_merge'];
const NO_TASK = (stage: string) => `这里用不了：这个会话领着 ${stage}，没有任务。告知别的会话、写台账、问负责人，照项目会话原来的做法；命令用 done，负责人发来的消息与接手的逐项回报用 reply`;
const TOOLS: Record<string, (a: Record<string, unknown>) => ReturnType<typeof say> | Promise<ReturnType<typeof say>>> = { done, reply, notify, ack, stage, ask, ask_merge: askMerge };
mcp.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const said = leading !== undefined && OF_TASKS.includes(params.name) ? say(NO_TASK(leading), true) : Object.hasOwn(TOOLS, params.name) ? await TOOLS[params.name](params.arguments ?? {}) : say(`只有 ${Object.keys(TOOLS).join('、')}`, true);
  return say([said.content[0].text, ...ledger.news().map(newsOf)].join('\n'), said.isError);
});

function done({ number, result, ...other }: Record<string, unknown>) {
  if (typeof number !== 'string' || !RESULTS.includes(result as Result) || Object.keys(other).length > 0) return say(`done 要两项：number 与 result（${RESULTS.join('、')} 之一）`, true);
  if (!given.has(number)) return say('会话这次打开之后没有收到过这个编号，没有记下。打开之前收到的不用再报', true);
  if (Object.hasOwn(state.results, number)) return say(`已经报过：${state.results[number]}`);
  state.results[number] = result as Result;
  listening.forEach(tell);
  return say('记下了');
}

function isMessage(v: unknown): v is Message {
  const more = isObj(v) && v.kind === 'line-notice';
  return isObj(v) && Object.keys(v).sort().join() === (more ? 'from,kind,number,op,seq,session,text' : 'kind,number,op,seq,text') && v.op === 'send' && KINDS.includes(v.kind as Message['kind'])
    && (!more || [v.from, v.session].every(x => typeof x === 'string')) && typeof v.number === 'string' && Number.isSafeInteger(v.seq) && typeof v.text === 'string';
}

function take(c: net.Socket, v: unknown): void {
  if (isObj(v) && Object.keys(v).length === 1 && v.op === 'hello') return void tell(c);
  if (isObj(v) && v.op === 'heard') return waiting.get(String(v.number))?.(v as unknown as Heard);
  if (isObj(v) && v.op === 'task') return void (ledger.task = v as unknown as Task);
  if (isObj(v) && v.op === 'leads') return void (leading = (v as unknown as Leading).stage);
  if (isObj(v) && v.op === 'anew') {
    delete state.results[String(v.number)];
    return listening.forEach(tell);
  }
  if (isObj(v) && v.op === 'told') return calling.get(String(v.call))?.(v as unknown as Told);
  if (isObj(v) && v.op === 'write') return void (v.waits === true ? ledger.follow : ledger.write).call(ledger, (v as unknown as Write).draft);
  if (!isMessage(v)) throw new Error('not a message of the launcher\'s');
  if (v.kind === 'owner-command') given.add(v.number);
  // It is said again, so that it was not done is of the time before: what comes of it now can be reported.
  if (Object.hasOwn(state.results, v.number) && state.results[v.number] !== '做了') {
    delete state.results[v.number];
    listening.forEach(tell);
  }
  void mcp.notification({ method: 'notifications/claude/channel', params: { content: v.text, meta: { kind: v.kind, number: v.number, seq: String(v.seq), ...(v.kind === 'line-notice' && { from: v.from, session: v.session }) } } });
}

/** The pid of the launcher's job, as launchd has it. */
const launcher = () => new Promise<number | undefined>(resolve => {
  execFile(launchctl, ['print', `gui/${process.getuid!()}/${label}`], { timeout: 5000 }, (_, out) => {
    const pid = /^\tpid = ([0-9]+)$/m.exec(out)?.[1];
    resolve(pid === undefined ? undefined : Number(pid));
  });
});

const server = net.createServer({ pauseOnConnect: true }, c => {
  c.on('error', () => undefined);
  let pid: number;
  try {
    pid = peerOf(c, readPeer).pid;
  } catch {
    return void c.destroy();
  }
  void launcher().then(expected => {
    if (pid !== expected) return void c.destroy();
    listening.add(c);
    c.on('close', () => {
      listening.delete(c);
      if (listening.size === 0) for (const nobody of waiting.values()) nobody(undefined);
    });
    readLines(c, v => take(c, v));
    c.resume();
  });
});

checkPrivateDir(path.dirname(socket), 'the directory of the channel server\'s socket');
prepareSocketPath(socket);
server.listen(socket, () => chmodSync(socket, 0o600));
// The package does not notice that Claude Code is gone.
process.stdin.on('end', () => process.exit(0));
await mcp.connect(new StdioServerTransport());
