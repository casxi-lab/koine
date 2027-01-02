// A program that stands for Claude Code in a real terminal: it shows the dialogs it is told to, starts the channel server of its
// --mcp-config as Claude Code does, and keeps the same files. What it does is in `fake.json` of its account's directory:
// `dialogs` (the screens, and the key each takes), `ignores` (signals), `busy` (how long a turn takes, in milliseconds) and
// `says` (what it reports, and of `number` when that is not the command's). Of a message from the owner it does not report: it runs the program
// `runs`, and answers with each of `answers` (`text`, and `number`; or the `tool`, and what it is called `with`), with those of a list at the same time; once, as
// it is told, however often that message comes: that a real session keeps to that is not shown by it. Of a
// notice and of an answer it says, where it `acks`, that it has read it, as often as that says, and calls `beside` at the same time. What comes while it is at work comes into that
// turn, and is not done: of a command it may say so (`merged`, what it reports). Each turn has its end in the record; with an `agent` in the background the session's file says busy
// after it, too. The keys it was given are in `keys`, its umask in `umask`.

import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2), after = flag => argv[argv.indexOf(flag) + 1], home = process.env.CLAUDE_CONFIG_DIR;
const resumed = argv.includes('--resume'), id = after(resumed ? '--resume' : '--session-id');
const { dialogs = [], ignores = [], busy = 50, says = null, number, runs, answers = [], acks = 0, beside = [], merged, agent = false, prompt } = JSON.parse(readFileSync(path.join(home, 'fake.json'), 'utf8'));
const record = path.join(home, 'projects', process.cwd().replace(/[^A-Za-z0-9]/g, '-'), `${id}.jsonl`);
if (existsSync(record) !== resumed) process.exit(1);
mkdirSync(path.dirname(record), { recursive: true });
const note = line => appendFileSync(record, `${JSON.stringify(line)}\n`), now = () => new Date().toISOString();
note({ type: 'mode', mode: 'normal', sessionId: id });
writeFileSync(path.join(home, 'argv.json'), JSON.stringify(argv));
writeFileSync(path.join(home, 'umask'), process.umask().toString(8));

for (const s of ['SIGTERM', 'SIGHUP']) process.on(s, () => ignores.includes(s) || process.exit(0));
process.stdin.setRawMode(true);
const show = text => process.stdout.write(`\x1b[2J\x1b[H${text.replaceAll('\n', '\r\n')}`);
const key = () => new Promise(resolve => process.stdin.once('data', d => resolve(d.toString())));
for (const { screen, takes } of dialogs) {
  show(screen);
  let given;
  do appendFileSync(path.join(home, 'keys'), `${JSON.stringify((given = await key()))}\n`);
  while (given !== takes);
}
process.stdin.on('data', d => appendFileSync(path.join(home, 'keys'), `${JSON.stringify(d.toString())}\n`));
show(prompt);

let status;
const startedAt = Date.now();
const set = to => writeFileSync(path.join(home, 'sessions', `${process.pid}.json`), JSON.stringify({ pid: process.pid, sessionId: id, name: after('-n'), startedAt, status: (status = to), statusUpdatedAt: Date.now(), version: '2.1.358' }));
const line = spawn('/bin/sh', ['-c', JSON.parse(after('--settings')).statusLine.command], { stdio: ['pipe', 'ignore', 'ignore'] });
line.stdin.end(JSON.stringify({ session_id: id, model: { id: after('--model') }, effort: { level: after('--effort') }, version: '2.1.358' }));

const { command, args } = JSON.parse(readFileSync(after('--mcp-config'), 'utf8')).mcpServers.atlas;
const server = spawn(command, args, { stdio: ['pipe', 'pipe', 'ignore'] });
const waiting = new Map();
let calls = 0;
const send = m => server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
const call = (method, params) => new Promise(resolve => (waiting.set(calls, resolve), send({ id: calls++, method, params })));
const queue = [], did = new Set(), origin = { kind: 'channel', server: 'atlas' };
const tagOf = ({ content, meta }) => `<channel source="atlas"${Object.entries(meta).map(([k, v]) => ` ${k}="${v}"`).join('')}>\n${content}\n</channel>`;
let isInTurn = false;

async function turn({ content, meta }) {
  isInTurn = true;
  note({ type: 'user', message: { role: 'user', content: tagOf({ content, meta }) }, origin, timestamp: now() });
  set('busy');
  await new Promise(resolve => setTimeout(resolve, busy));
  const came = queue.splice(0);
  for (const { at, ...m } of came) note({ type: 'attachment', attachment: { type: 'queued_command', prompt: tagOf(m), origin }, timestamp: at });
  const isMessage = content.startsWith('负责人从网站发来的一条消息'), isAgain = did.has(meta.number);
  did.add(meta.number);
  if (isMessage && !isAgain && runs) {
    const { status, stdout } = spawnSync(runs[0], runs.slice(1), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
    note({ type: 'ran', status, stdout });
  }
  const uses = async (name, args) => note({ type: 'answered', result: await call('tools/call', { name, arguments: args }) });
  const heeds = number => Promise.all([uses('ack', { number }), all(beside)]);
  const all = some => Promise.all(some.map(({ tool, with: args, ...a }) => (tool ? uses(tool, tool === 'done' ? { number: meta.number, ...args } : args) : uses('reply', { number: meta.number, ...a }))));
  if (isMessage) for (const a of isAgain ? [] : answers) await all([a].flat());
  else if (meta.kind === 'line-notice' || meta.kind === 'owner-answer') for (let i = 0; i < acks; i++) await heeds(meta.number);
  else if (says && meta.kind === 'owner-command') note({ type: 'tool', result: await call('tools/call', { name: 'done', arguments: { number: number ?? meta.number, result: says } }) });
  for (const { meta: { kind, number } } of came) {
    if (kind === 'line-notice' || kind === 'owner-answer') for (let i = 0; i < acks; i++) await heeds(number);
    else if (merged) await uses('done', { number, result: merged });
  }
  note({ type: 'system', subtype: 'turn_duration', isSidechain: false, durationMs: busy, messageCount: 2, ...(agent && { pendingBackgroundAgentCount: 1 }), isMeta: false, timestamp: now() });
  isInTurn = false;
  set(agent ? 'busy' : 'idle');
  if (queue.length > 0) await turn(queue.shift());
}

let rest = '';
server.stdout.setEncoding('utf8').on('data', text => {
  const lines = (rest + text).split('\n');
  rest = lines.pop();
  for (const m of lines.map(l => JSON.parse(l))) {
    if (m.method === 'notifications/claude/channel') {
      if (!isInTurn && status !== undefined) void turn(m.params);
      else queue.push({ ...m.params, at: now() });
    } else waiting.get(m.id)?.(m.result ?? m.error);
  }
});
await call('server/discover', {});
await call('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'claude-code', version: '2.1.358' } });
send({ method: 'notifications/initialized' });
note({ type: 'tools', tools: (await call('tools/list', {})).tools });
set('idle');
