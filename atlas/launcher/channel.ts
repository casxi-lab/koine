// The channel server of a session (koine/0.4/A02/T01, design rows 32 to 35; ADR-0072 decision 12), a bundle of its own. Claude Code starts one
// for each session, as its child, and speaks MCP with it on its standard input and output; the package does that part. Its socket,
// in the launcher's 0700 directory, listens to one process: the one that launchd says is the launcher's job. Of any other not a
// byte is read.
//   node channel.mjs <the launcher's label>     with ATLAS_CHANNEL, the socket to make, in the environment (host.ts)
// It puts what the launcher sends into the session as it is, and has two tools. With `done` the session says of a command that it
// was given what came of it, in one of three words; with `reply` (koine/0.4/A02/T02, design rows 16 to 22) it answers a message of the
// owner's, once, in words that go to his site. That is the one way for a text of the session's to get out. It is the launcher that keeps
// it: where that is not there, or does not say in time that it has it, the session is told to come again, and nothing is kept here.

import { execFile } from 'node:child_process';
import { chmodSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { checkPrivateDir } from '../ledger/agent/secrets.ts';
import { loadPeercred, peerOf, prepareSocketPath } from '../ledger/agent/socket.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { LINES, REPLY, unfit } from '../shared/session-text.ts';
import { versionOf } from './files.ts';
import { type ChannelState, type Heard, KINDS, type Message, readLines, type Result, RESULTS } from './wire.ts';

const [label, launchctl = '/bin/launchctl'] = process.argv.slice(2);
const socket = process.env.ATLAS_CHANNEL;
if (!label || !socket) {
  console.error('the channel server is started by a session of the launcher\'s');
  process.exit(2);
}
const self = fileURLToPath(import.meta.url);
const readPeer = loadPeercred(path.join(path.dirname(self), 'peercred.node'));

/** How long the launcher has to say what became of a reply. */
const HEARD_MS = 15_000;

const state: ChannelState & Required<Pick<ChannelState, 'replies'>> = { version: versionOf(readFileSync(self, 'utf8')), listed: false, results: {}, replies: {} };
/** Who waits to hear what became of a reply, by its number; undefined: nobody says. */
const waiting = new Map<string, (h: Heard | undefined) => void>();
/** The commands that this server has given the session. */
const given = new Set<string>();
const listening = new Set<net.Socket>();
const tell = (c: net.Socket) => c.write(`${JSON.stringify(state)}\n`);

const mcp = new Server({ name: 'atlas', version: '1.0.0' }, {
  capabilities: { experimental: { 'claude/channel': {} }, tools: {} },
  instructions: 'atlas 送来的消息以 <channel source="atlas" kind="…" number="…" seq="…"> 开头。各种 kind 当什么，见系统提示。负责人发来的消息用 reply 回一次，别的 owner-command 用 done 报一次结果。',
});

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
      description: '回答负责人从网站发来的一条消息。每条回一次，他在网站上看到。按会公开的来写：会话写记录时可能引用这段文字。密钥与令牌不要写。',
      inputSchema: {
        type: 'object',
        properties: {
          number: { type: 'string', description: '那条消息的编号，照标记里的 number 写' },
          text: { type: 'string', description: `你的话，纯文字，可以换行，至多 ${REPLY} 个字、${LINES} 行` },
        },
        required: ['number', 'text'],
        additionalProperties: false,
      },
    }],
  };
});

const say = (text: string, isError = false) => ({ content: [{ type: 'text' as const, text }], isError });
const NOT_HEARD = '没有收下，过一会儿再试';
/** What the session is told of a reply that is not taken. */
const WHY: Record<NonNullable<Heard['why']>, string> = {
  'not-a-message': '没有收下：会话这次打开之后没有收到过这个编号的消息。别的命令用 done 报结果',
  again: '这条已经回过，网站上是第一次的话，这次的没有收下',
  long: `没有收下：超过 ${REPLY} 个字。写短一点再回`,
  lines: `没有收下：超过 ${LINES} 行。写短一点再回`,
  control: '没有收下：里面有换行与制表符以外的控制字符。去掉再回',
  unseen: '没有收下：里面有看不见的字符，或会把文字次序倒过来的字符。去掉再回',
  broken: '没有收下：里面有不成对的代理字符。去掉再回',
  secret: '没有收下：里面有样子像密钥或令牌的一段。去掉再回',
};

async function reply({ number, text, ...other }: Record<string, unknown>) {
  if (typeof number !== 'string' || typeof text !== 'string' || text.trim() === '' || Object.keys(other).length > 0) return say('reply 要两项：number 与 text，text 里要有字', true);
  const why = given.has(number) ? unfit(text, REPLY) : 'not-a-message';
  if (why) return say(WHY[why], true);
  if (listening.size === 0 || waiting.has(number)) return say(NOT_HEARD, true);
  const heard = await new Promise<Heard | undefined>(resolve => {
    const late = setTimeout(() => resolve(undefined), HEARD_MS);
    waiting.set(number, h => (clearTimeout(late), resolve(h)));
    state.replies[number] = text;
    listening.forEach(tell);
  });
  waiting.delete(number);
  delete state.replies[number];
  if (heard) return heard.why === undefined ? say('收下了，会送到网站') : say(WHY[heard.why] ?? NOT_HEARD, true);
  listening.forEach(tell); // so that it is not taken after the session was told that it is not
  return say(NOT_HEARD, true);
}

mcp.setRequestHandler(CallToolRequestSchema, ({ params }) => {
  if (params.name === 'reply') return reply(params.arguments ?? {});
  const { number, result, ...other } = params.arguments ?? {};
  if (params.name !== 'done' || typeof number !== 'string' || !RESULTS.includes(result as Result) || Object.keys(other).length > 0) return say(`done 要两项：number 与 result（${RESULTS.join('、')} 之一）；此外只有 reply`, true);
  if (!given.has(number)) return say('会话这次打开之后没有收到过这个编号，没有记下。打开之前收到的不用再报', true);
  if (Object.hasOwn(state.results, number)) return say(`已经报过：${state.results[number]}`);
  state.results[number] = result as Result;
  listening.forEach(tell);
  return say('记下了');
});

function isMessage(v: unknown): v is Message {
  return isObj(v) && Object.keys(v).sort().join() === 'kind,number,op,seq,text' && v.op === 'send' && KINDS.includes(v.kind as Message['kind'])
    && typeof v.number === 'string' && Number.isSafeInteger(v.seq) && typeof v.text === 'string';
}

function take(c: net.Socket, v: unknown): void {
  if (isObj(v) && Object.keys(v).length === 1 && v.op === 'hello') return void tell(c);
  if (isObj(v) && v.op === 'heard') return waiting.get(String(v.number))?.(v as unknown as Heard);
  if (!isMessage(v)) throw new Error('not a message of the launcher\'s');
  if (v.kind === 'owner-command') given.add(v.number);
  void mcp.notification({ method: 'notifications/claude/channel', params: { content: v.text, meta: { kind: v.kind, number: v.number, seq: String(v.seq) } } });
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
