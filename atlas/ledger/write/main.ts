// The writing tool (koine/0.3/A03/T01 D1 and D3; ADR-0076 decision 4: the guards are atlas/shared's
// one copy, run by the ledger agent): `npm run -s ledger:write -- <command> …` from a task's worktree
// (forms.ts has the commands). Without --write a command previews: the drafts the agent completes
// (project, mode, source, actor, expect; `at` by the agent's injected clock) and the guards' answer,
// nothing signed or sent; an agent or a workflow hands that output back as a draft (`--json`), and
// the session writes it with `submit --draft` (inventory no 1–4). With --write the drafts go to the
// ledger agent's socket after its peer is checked (DD-203, client.ts); a draft refused for a stale
// `expect` (`server-409`) is previewed again on what the agent now holds and sent once more (no 2).
//
// The project (写入者, 认项目): the ledger agent recognises it from the working directory of this
// process, which it reads itself (koine/0.3/A05/T03 D3, DD-278; ledger/agent/socket.ts); the tool
// recognises it locally from the same directory, its own (for the mode line and the local preview).
// There is no --cwd (a usage error): run the tool in the project's worktree. Under `npm run` the
// process runs in the checkout's atlas/, so the worktree is the one whose atlas/ runs it. npm's
// INIT_CWD (else the working directory) is only where relative paths of --draft, --file and fill are
// read from.
//
// D3: the mode is the effectivity table's, read with ledger/agent/effectivity.ts (through the agent's
// reading of main): a project without a row only previews; 影子 and 已回退 write `shadow`, 台账
// `ledger` (no 83). The tool writes events only, no page, nothing twice (no 84). A number taken in
// `shadow` is for comparison and does not go into a record (no 85). Every answer's queue (homelab
// unreachable; the agent posts later) and the events refused when posted later are reported (no 80);
// "租约用尽" is said as such (no 86); each refusal with its time and whose event it was (DD-435). When
// the agent cannot be reached, the tool says why, writes nothing and exits 3, and the preview is
// judged locally (local.ts; no 81); once a record or some of the drafts are written, it says which and
// exits 1. When a request that hands something over was sent and gets no answer, the agent may have taken
// it: the tool says so, gives the ids sent, how to look for them and how to send them again with the same
// ids, and exits 5 (DD-427; client.ts noAnswer); so too when the agent answers a `submit` with `internal`
// (DD-460). A request the agent refuses unread because the working-directory helper did not answer it in time
// (`peer-cwd-timeout`) is sent again, up to five times within a minute (DD-528; client.ts askAgain).
// An event the agent posted without a whole answer waits in its queue: the tool says that the
// server may hold it, and exits 0 as for any that waits. There is no
// `replay` and no `status` (no 87). Batch opens are compared with the latest merged record that writes
// `batches` (DD-207): a difference is a warning, never a refusal (no 38). The texts written into the tables'
// cells are checked, by the preview and again by the agent (ledger/cells.ts; koine/0.3/A05/T06 D4,
// koine/0.4/A05/T01 D1): a line break, an unpinned line citation and a link to a file main does not hold are
// refused, naming the cell; a cell whose pipes the table escapes is shown as it writes it.
//
// `record new` (record.ts; koine/0.3/A03/T00 D1 and D2) writes the seven records of a task in the worktree it runs
// in and hands their claims to the agent as `claim.propose` drafts, previewed and written as above; a project without
// a row writes the record only. A start claim on a single record's path (`start`, `submit`) is refused before the
// preview as `record new single` refuses the record (record.ts singleStartRefusal). So is a `decision.answer`, given on the
// command line or in a draft file, whose answer file does not keep the key table (forms.ts answerRefusal; koine/0.4/A05/T03
// D4): it is judged before the agent is asked, so while the agent does not answer too.
//
// Exit: 0 done (also when the export shows that the draft was written before, under its id: `held`), 1
// refused, or the agent lost after the record or part of the drafts was written (or a collision of `id
// verify`), 2 usage (also when the native module cannot be loaded, DD-337), 3 the agent unreachable and
// nothing written, 4 the socket's peer is not the agent's user, 5 a request was sent and got no answer, or
// a `submit` got `internal`: what it hands over may be written (DD-427, DD-460).

import { randomUUID } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { GitRepo } from '../../extractor/lib/git.ts';
import { batchPlan } from '../../shared/ledger/next.ts';
import { FACT, type Answer, type Outcome } from '../agent/agent.ts';
import { modeFor } from '../agent/effectivity.ts';
import type { ReadPeer } from '../agent/socket.ts';
import type { RejectionSource } from '../agent/store.ts';
import { recognise } from '../agent/worktree.ts';
import { AgentFailed, AgentUnreachable, agentUidOf, askAgain, NativeUnavailable, NoAnswer, noAnswer, NoSuchUser, peerReading, PeerMismatch, type ClientOptions } from './client.ts';
import { answerRefusal, draftOf, draftsOfPreview, one, OTHER_COMMANDS, parseArgv, SESSION_KINDS, startDraft, Unreadable, UsageError, USAGE, type Args } from './forms.ts';
import { localAgent, readLocal, type Local } from './local.ts';
import { filled, malformedPlaceholders, pendingClaims, placeholders, PLACEHOLDER_FORM, verifyNumbers, newNumbers } from './numbers.ts';
import { laDayOf, RECORD_SWITCHES, recordNew, SINGLE_FROM, singleStartRefusal } from './record.ts';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

export interface WriteDeps {
  argv: readonly string[];
  env: Readonly<Record<string, string | undefined>>;
  /** The process's own working directory (process.cwd()): the project is recognised from it, as the ledger agent reads it. */
  cwd: string;
  /** npm's INIT_CWD, where relative paths of --draft, --file and fill are read from; the working directory without it. */
  initCwd?: string;
  now(): string;
  out(line: string): void;
  err(line: string): void;
  /** The koine checkout's reading (local.ts); injected in tests. */
  local?(koine: string): Promise<Local>;
  ask?(o: ClientOptions, request: Record<string, unknown>): Promise<Answer>;
  /** The wait before a request the agent did not read is sent again, and the clock it is within (client.ts askAgain). */
  sleep?(ms: number): Promise<unknown>;
  clock?(): number;
  /** Loads the peer reading (atlas/native/peercred by default; client.ts peerReading). */
  readPeer?(): ReadPeer;
  /** A user name's uid (`id -u -- <user>`). */
  uidOf?(user: string): number;
  /** The effective day of the single record in place of SINGLE_FROM, for `record new` and `start` (tests; record.ts). */
  singleFrom?: string;
}

/** With the checkout's exported events, which say what an id the ledger holds is (`held`). */
type Told = WriteDeps & Pick<Local, 'events'>;

class Exit extends Error {
  constructor(readonly code: number, message: string) {
    super(message);
  }
}

/** The worktrees' root of a checkout under `…/worktrees/<repo>/<topic>` or `…/repos/<repo>`. */
export function worktreesOf(root: string): string {
  const up2 = path.resolve(root, '..', '..');
  return path.basename(up2) === 'worktrees' ? up2 : path.resolve(root, '..', '..', 'worktrees');
}

export async function run(d: WriteDeps): Promise<number> {
  try {
    return await main(d);
  } catch (e) {
    if (e instanceof UsageError) {
      d.err(`ledger:write: ${e.message}`);
      d.err(USAGE);
      // Again, after the usage: who reads only the last lines reads why, not what exit 5 means (DD-519).
      d.err(`ledger:write: ${e.message}`);
      return 2;
    }
    if (e instanceof Exit || e instanceof Unreadable) {
      d.err(`ledger:write: ${e.message}`);
      return e instanceof Exit ? e.code : 1;
    }
    throw e;
  }
}

async function main(deps: WriteDeps): Promise<number> {
  const args = parseArgv(deps.argv);
  if (args.switches.has('help')) {
    deps.out(USAGE);
    return 0;
  }
  const known = [...SESSION_KINDS, ...OTHER_COMMANDS.filter(c => c !== 'id' && c !== 'record'), 'id verify', 'record new'];
  if (!args.command) throw new UsageError('no command');
  if (args.command === 'replay' || args.command === 'status') throw new UsageError(`there is no ${args.command}: the agent posts what waits itself, and every answer says what waits and what was refused (inventory no 87)`);
  if (!known.includes(args.command)) throw new UsageError(`no command ${args.command}`);
  if (args.flags.has('cwd')) throw new UsageError('there is no --cwd: the ledger agent recognises the project from the working directory of the process (koine/0.3/A05/T03); run the tool in the project\'s worktree');
  const cwd = realpathSync(path.resolve(deps.cwd));
  const pathsFrom = path.resolve(deps.initCwd ?? deps.cwd);
  const koine = path.resolve(one(args, 'koine') ?? ROOT);
  const worktrees = path.resolve(one(args, 'worktrees') ?? deps.env.ATLAS_LEDGER_WORKTREES ?? worktreesOf(koine));
  const local = await (deps.local ?? readLocal)(koine);
  const d: Told = { ...deps, events: local.events };
  const spec = local.pages.spec;

  if (args.command === 'id verify' || args.command === 'pending') return numbersCommand(d, args, koine, local);

  const where = recognise(cwd, realpathOr(worktrees), spec.projects);
  if (where.kind === 'refused') throw new Exit(1, `${cwd}: ${where.reason}`);
  const project = where.kind === 'project' ? where.project : undefined;
  const state = project ? local.pages.effectivity.get(project) : undefined;
  const mode = project ? modeFor(state, 'session') : undefined;
  const write = args.switches.has('write');
  // With --json the standard output is the draft alone (submit --draft reads it as it is; the D5
  // trial): what is said besides goes to the standard error.
  const say = args.switches.has('json') ? d.err : d.out;
  const recording = args.command === 'record new';
  if (project) say(`${project}: ${state ? `${state} in the effectivity table, mode ${mode}` : `no row in the effectivity table: ${recording ? 'the record only, no claim' : 'preview only'}`}`);
  else say(`${cwd} is in no worktree: drafts of no task wait, unsigned, until sent from their project's worktree`);
  for (const s of RECORD_SWITCHES) if (!recording && args.switches.has(s)) throw new UsageError(`--${s} is an option of record new`);
  if (write && project && !mode && !recording) throw new Exit(1, `${project} has no row in the effectivity table: preview only (三种模式)`);

  const actor = actorOf(args, d.env);
  const agent = agentOptions(d, args, (write && !recording) || args.command === 'take' || args.command === 'fill' || args.command === 'flush');
  const toAgent = async (request: Record<string, unknown>) => {
    const a = withSources(await askAgain(agent!, { ...request, actor }, d));
    // A submit the agent failed on may have stored or queued some of its events (DD-460): not a refusal.
    if (request.op === 'submit' && !a.ok && a.code === 'internal') throw new AgentFailed(`the ledger agent answered internal (${a.reason})`, { ...request, actor });
    return a;
  };

  if (recording) {
    // koine/0.3/A03/T00 (record.ts): a record is written in the project's koine worktree, the one the tool runs in.
    if (where.kind !== 'project' || where.repository !== 'koine') throw new Exit(1, `${cwd}: a record is written from a koine worktree of its project (写入者, 认项目)`);
    const top = realpathOr(koine);
    if (cwd !== top && !cwd.startsWith(`${top}${path.sep}`)) throw new Exit(1, `${cwd} is not in ${top}: the record is written in the worktree the tool runs in`);
    return recordNew({
      args, out: d.out, err: d.err, now: d.now, koine: top, pathsFrom, project: where.project, ...(state ? { state } : {}), ...(mode === 'shadow' || mode === 'ledger' ? { mode } : {}), local,
      preview: async drafts => {
        try {
          if (!agent) throw new AgentUnreachable('no --socket and --agent-user (ATLAS_LEDGER_SOCKET, ATLAS_LEDGER_AGENT_USER)');
          return { answer: await toAgent({ op: 'preview', events: drafts }) };
        } catch (e) {
          if (e instanceof PeerMismatch) throw new Exit(4, e.message);
          if (!(e instanceof AgentUnreachable)) throw e;
          d.err(`the ledger agent does not answer: ${e.message}; the claims are previewed locally`);
          return { answer: await localAgent(local, realpathOr(worktrees), d.now).handle({ op: 'preview', actor, events: drafts }, cwd), unreachable: e.message };
        }
      },
      // The agent not answering the write is record.ts's to tell: the record is written by then.
      write: async (drafts, first) => (await writePreviewed(d, args, toAgent, drafts, first)).answers,
      print: a => print(d, args, a),
      ...(d.singleFrom !== undefined ? { singleFrom: d.singleFrom } : {}),
    });
  }

  switch (args.command) {
    case 'flush': {
      const a = await reach(() => toAgent({ op: 'flush' }), 'run `flush` again');
      report(d, a);
      return a.ok ? 0 : 1;
    }
    case 'take':
      return take(d, args, toAgent, write);
    case 'fill':
      return fill(d, args, pathsFrom, toAgent, write, mode, spec);
  }

  const files = { pathsFrom, artifacts: path.resolve(worktrees, '..', 'artifacts') };
  const drafts = args.command === 'submit' ? draftsOfPreview(readFileSync(path.resolve(pathsFrom, need(one(args, 'draft'), '--draft')), 'utf8'))
    : [args.command === 'start' ? startDraft(args) : draftOf(args.command, args, {
      spec, ...files, ...(project ? { project } : {}), ...(project && local.pages.stages.get(project) ? { stage: local.pages.stages.get(project) } : {}),
    })];
  // A start claim on a single record's path, judged as record new single judges the record (record.ts; koine#1394 review 1 R1-1);
  // an answer file, judged as the importer judges it (forms.ts; DD-320).
  for (const draft of drafts) {
    const why = singleStartRefusal(draft, { spec, effectivity: local.pages.effectivity, today: laDayOf(d.now()), from: d.singleFrom ?? SINGLE_FROM }) ?? answerRefusal(draft, files);
    if (why) throw new Exit(1, why);
  }
  for (const w of batchWarnings(local, drafts)) d.err(`warning: ${w}`);
  // The next stage's N, written before the table names that stage, would be kept for this one (DD-481).
  if (args.command === 'slots.set' && !args.flags.has('stage')) say(`stage ${String((drafts[0].payload as { stage?: unknown }).stage)} is taken from the effectivity table (台账生效表): to keep N for another stage, give --stage`);

  // The preview: the agent's, or the local one while the agent does not answer.
  let first: Answer;
  let unreachable: string | undefined;
  try {
    if (!agent) throw new AgentUnreachable('no --socket and --agent-user (ATLAS_LEDGER_SOCKET, ATLAS_LEDGER_AGENT_USER)');
    first = await toAgent({ op: 'preview', events: drafts });
  } catch (e) {
    if (e instanceof PeerMismatch) throw new Exit(4, e.message);
    if (!(e instanceof AgentUnreachable)) throw e;
    unreachable = e.message;
    d.err(`the ledger agent does not answer: ${e.message}`);
    d.err(`local preview on origin/ledger${local.ledger ? ` at seq ${local.events.at(-1)?.seq ?? 0}${local.ledger.at ? `, exported at ${local.ledger.at}` : ''}` : ' (no branch: no events)'}`);
    first = await localAgent(local, realpathOr(worktrees), d.now).handle({ op: 'preview', actor, events: drafts }, cwd);
  }
  print(d, args, first);
  if (!first.ok) return writtenBefore(d, first, drafts.length, drafts.length) ? 0 : 1;
  if (!write) return 0;
  if (unreachable) throw new Exit(3, `nothing was written: ${unreachable}`);
  if (!project) {
    // Outside a worktree the drafts wait unjudged (inventory no 82). Their preview gives no id, so the tool does: known when no answer comes.
    const events = drafts.map(dr => ({ ...dr, id: dr.id ?? randomUUID() }));
    const a = await reach(() => toAgent({ op: 'submit', events }), sameIds(args, drafts), { outside: [...new Set(drafts.map(dr => String(dr.project)))].join(', ') });
    print(d, args, a);
    return a.ok ? 0 : 1;
  }
  const { answers, before } = await writePreviewed(d, args, toAgent, drafts, first, sameIds(args, drafts));
  return answers.at(-1)!.ok || before ? 0 : 1;
}

/** How the drafts of a command that got no answer are sent again with the ids they had (DD-427). */
const sameIds = (args: Args, drafts: readonly Record<string, unknown>[]): string => args.command !== 'submit' ? 'the same command with `--id <id>`'
  : `the same \`submit --draft <file> --write\`, the file as it is but for the drafts found (it keeps the ids${drafts.some(dr => dr.id === undefined) ? '; a draft without one is given the `id` above first' : ''})${
    drafts.length > 1 ? `; first take out of the file those of its ${drafts.length} drafts that are found: at one the ledger holds, the drafts after it are not sent, or none of them` : ''}`;

/**
 * Whether nothing is left to write after the preview `a` of the last `n` of `all` drafts: the only one is refused because
 * the ledger holds it under its id (`id-stored`, agent.ts; DD-476). Of several, a preview refused has sent none, those
 * before that one neither: what to take out of the file is said.
 */
function writtenBefore(d: Told, a: Answer, n: number, all: number): boolean {
  const at = a.outcomes?.find(o => o.code === 'id-stored')?.index;
  if (at === undefined || n === 1) return at !== undefined;
  const from = all - n;
  d.err(`draft ${from + at} is written already, and nothing was sent${from > 0 ? ` after draft ${from - 1}` : ''}: take ${from > 0 ? `it and those up to ${from - 1}` : 'it'} out of the file and send the file again`);
  return false;
}

/** The server's refusal (`server-409`) of an id it holds (deploy/atlas_server/ledger.py `_checked`), not of a stale `expect`; the seq it names. */
const ID_HELD = /^id .*?(?:seq (\d+) )?with other content$/;

/**
 * What a refusal of an id the ledger holds says of the event refused (DD-427), undefined for another refusal. The server
 * refuses alike the event sent before and another one given its id, so the event held is looked up in the checkout's
 * export and compared: the same fact (`same`), it is written; another, this one was not. An event not exported or not
 * fetched yet, or a refusal told later (which keeps the type and the subject only), leaves it to the reader.
 */
function held(events: Local['events'], reason: string | undefined, ev: Record<string, unknown>): { same: boolean; says: string } | undefined {
  const m = ID_HELD.exec(reason ?? '');
  if (!m) return undefined;
  const id = String(ev.id);
  const was = events.find(e => e.id === id) as Record<string, unknown> | undefined;
  const seq = m[1] ?? was?.seq;
  const holds = `the ledger holds the id ${id} already${seq === undefined ? '' : `, seq ${String(seq)}`}`;
  const rest = 'this one was NOT written: write it without `--id`, or without the `id` in the draft file';
  const look = `\`git fetch origin ledger && git grep -F ${id} origin/ledger -- :/events\``;
  if (!was) return { same: false, says: `${holds}, which this checkout's export does not show yet: read it with ${look}. The same type, project, subject, mode, payload, \`note\` and \`corrects\`: sent before, it is written, nothing to do. Otherwise ${rest}` };
  const text = JSON.stringify(was.payload);
  const what = `${String(was.type)} ${String(was.subject)} ${text.length > 300 ? `${text.slice(0, 300)}…` : text}`;
  const differs = FACT.filter(k => (ev.payload !== undefined || k === 'type' || k === 'subject') && !isDeepStrictEqual(was[k] ?? null, ev[k] ?? null));
  if (differs.length > 0) return { same: false, says: `${holds}, another event (${differs.join(', ')}): ${what}. So ${rest}` };
  if (ev.payload === undefined) return { same: false, says: `${holds}: ${what}. The same payload, and the same project, mode, \`note\` and \`corrects\` (${look}): sent before, it is written, nothing to do. Otherwise ${rest}` };
  return { same: true, says: `${holds}, and it is this event: sent before, it is written, nothing to do` };
}

/**
 * Write what was previewed (the ids kept), once more after a stale expect: the answers in order (the last says
 * whether it was written). The drafts are previewed again as they were given: an id the session gave (`--id`,
 * `submit --draft`) stays, since the draft may be one sent before without an answer, and under a new id it would be
 * stored twice (DD-427). `before`: the last draft was refused because it was written before under its id, and nothing is
 * left to write. When the agent is lost after part of the drafts was written, what is said names both parts. A record's
 * claims are written the same way (record.ts, without `again`), the agent not answering thrown as it is (`reach`).
 */
async function writePreviewed(d: Told, args: Args, toAgent: (r: Record<string, unknown>) => Promise<Answer>, drafts: readonly Record<string, unknown>[], first: Answer, again?: string): Promise<{ answers: Answer[]; before?: boolean }> {
  const answers: Answer[] = [];
  let given = drafts;
  let previewed = first.outcomes ?? [];
  const line = (i: number, id: unknown) => `  ${i}: ${String(drafts[i].type)} ${String(drafts[i].subject)}${id === undefined ? '' : `, id ${String(id)}`}`;
  const written: string[] = [];
  const parts = () => ({ written, left: given.map((dr, i) => line(drafts.length - given.length + i, dr.id)) });
  for (let attempt = 0; ; attempt++) {
    const pending = previewed.map((o, i) => ({ ...given[i], id: o.id }));
    const a = await reach(() => toAgent({ op: 'submit', events: pending }), again, parts());
    answers.push(a);
    print(d, args, a);
    const at = (a.outcomes ?? []).findIndex(o => o.status === 'refused');
    // Written before under its id, by the server's refusal (`held`, below) or by a guard's: those before it are stored or queued by now.
    if (at === -1 || a.outcomes![at].code !== 'server-409') return { answers, before: a.outcomes?.[at]?.code === 'id-stored' && at + 1 === pending.length };
    const h = held(d.events, a.outcomes![at].reason, previewed[at].event ?? pending[at]);
    if (h) {
      const last = at + 1 === pending.length;
      d.err(`${h.says}${last ? '' : h.same ? '; the drafts after it were not sent: send the file again without it and those before it' : '; the drafts after it were not sent either'}`);
      return { answers, before: h.same && last };
    }
    if (attempt > 0) return { answers };
    d.err('the expect was stale: previewed again on what the ledger holds now');
    written.push(...a.outcomes!.slice(0, at).map((o, i) => `${line(i, o.id)}: ${o.status === 'stored' ? `stored as seq ${o.seq}` : o.status}`));
    given = given.slice(at);
    const next = await reach(() => toAgent({ op: 'preview', events: given }), again, parts());
    answers.push(next);
    print(d, args, next);
    if (!next.ok) return { answers, before: writtenBefore(d, next, given.length, drafts.length) };
    previewed = next.outcomes ?? [];
  }
}

/** Of several drafts, the lines of those stored or queued before a request failed and of those left; `outside`: client.ts noAnswer. */
interface Sent { written?: readonly string[]; left?: readonly string[]; outside?: string }

/**
 * The agent's answer. Not reached (or a preview not answered): exit 3, nothing written; exit 1 once drafts of the same
 * command were written, naming them and those left. A request sent and not answered, or a submit answered `internal`:
 * exit 5, with `again`, how to send it once more (DD-427, DD-460). Without `again`, either is thrown as it is.
 */
async function reach(f: () => Promise<Answer>, again?: string, { written = [], left = [], outside }: Sent = {}): Promise<Answer> {
  try {
    return await f();
  } catch (e) {
    const partly = (why: string) => [`only part of the drafts was written: ${why}`, 'Written or queued:', ...written, 'Not written:', ...left,
      'Once the agent answers, send those not written with the same `submit --draft <file> --write`, the others taken out of the file.'].join('\n');
    if (e instanceof PeerMismatch) throw new Exit(4, written.length > 0 && again !== undefined ? partly(e.message) : e.message);
    if (e instanceof NoAnswer && again !== undefined) throw new Exit(5, [noAnswer(e, again, { outside }), ...(written.length > 0 ? ['Written or queued before that, to be taken out of the file too:', ...written] : [])].join('\n'));
    if (e instanceof AgentUnreachable && again !== undefined) throw written.length > 0 ? new Exit(1, partly(e.message)) : new Exit(3, `nothing was written: ${e.message}`);
    throw e;
  }
}

const need = (v: string | undefined, what: string): string => {
  if (v === undefined) throw new UsageError(`${what} is needed`);
  return v;
};

function realpathOr(p: string): string {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
}

function actorOf(args: Args, env: WriteDeps['env']): Record<string, string> {
  const label = one(args, 'label') ?? env.ATLAS_SESSION_LABEL;
  if (!label) throw new UsageError('the session\'s name: --label or ATLAS_SESSION_LABEL');
  const session = one(args, 'session') ?? 'project';
  const role = one(args, 'role');
  return { session, label, ...(role ? { role } : {}) };
}

/** The socket and the agent's uid; undefined when not given and not needed. */
function agentOptions(d: WriteDeps, args: Args, needed: boolean): ClientOptions | undefined {
  const socket = one(args, 'socket') ?? d.env.ATLAS_LEDGER_SOCKET;
  const user = one(args, 'agent-user') ?? d.env.ATLAS_LEDGER_AGENT_USER;
  if (!socket || !user) {
    if (needed) throw new UsageError('the ledger agent: --socket and --agent-user (ATLAS_LEDGER_SOCKET, ATLAS_LEDGER_AGENT_USER)');
    return undefined;
  }
  let agentUid: number;
  try {
    agentUid = agentUidOf(user, d.uidOf);
  } catch (e) {
    if (e instanceof NoSuchUser) throw new UsageError(e.message);
    throw e;
  }
  // the native module, before anything is sent: one that cannot be loaded is a usage error, with how to build it (DD-337)
  let readPeer: ReadPeer;
  try {
    readPeer = peerReading(d.readPeer ? () => d.readPeer!() : undefined);
  } catch (e) {
    if (e instanceof NativeUnavailable) throw new Exit(2, e.message);
    throw e;
  }
  return { socket, agentUid, readPeer };
}

/**
 * DD-207 (inventory no 38): a batch.open whose criteria differ from those the latest merged record that writes `batches` gives that
 * batch, with what the batches since left unchecked (batchPlan, as the 下一步 item reads them: OD-D637, DD-411, DD-459); the warning
 * names the stops that moved the batches and the batch before, when what it left joined this one.
 */
export function batchWarnings(local: Local, drafts: readonly Record<string, unknown>[]): string[] {
  const out: string[] = [];
  for (const dr of drafts) {
    if (dr.type !== 'batch.open') continue;
    const task = String(dr.subject);
    const pl = dr.payload as { batch?: unknown; criteria?: unknown };
    const stage = local.pages.plan.stages.find(s => s.tasks.some(t => t.id === task));
    if (!stage) continue;
    const planned = batchPlan(stage, task);
    const want = planned?.batches[String(pl.batch)];
    const past = planned && planned.moved.length > 0 ? `, moved on by the stop of batch ${planned.moved.join(', ')}` : '';
    const before = Number(pl.batch) - 1;
    const left = planned?.joined.includes(before) ? `, with what batch ${before} left unchecked` : '';
    const given = Array.isArray(pl.criteria) ? (pl.criteria as string[]) : [];
    if (!planned) out.push(`${task}: no merged record of it writes batches; the criteria of batch ${String(pl.batch)} are not compared (DD-207)`);
    else if (!want) out.push(`${task}: the latest record that writes batches gives no batch ${String(pl.batch)}${past} (DD-207)`);
    else if ([...want].sort().join() !== [...given].sort().join()) out.push(`${task}: batch ${String(pl.batch)} opens with ${given.join(',') || 'no criterion'}; the latest record that writes batches gives ${want.join(',') || 'none'}${past}${left} (DD-207)`);
  }
  return out;
}

/** The cells the table writes otherwise than the draft's text, under its line (its pipes escaped; ledger/cells.ts, koine/0.3/A05/T06 D4). */
const rewriteLines = (o: Outcome): string[] => (o.rewrites ?? []).map(r => `     ${r.field} (${r.cell}): a | the table reads as a column break is written \\|: ${r.as}`);

function outcomeLine(o: Outcome): string {
  const what = o.event ? `${String(o.event.type)} ${String(o.event.subject)}` : o.id ?? '';
  switch (o.status) {
    case 'preview': {
      const stage = (o.event?.payload as { stage?: unknown } | undefined)?.stage;
      return [`  ${o.index}: preview ${what}: the guards pass; mode ${String(o.event?.mode)}${stage === undefined ? '' : `, stage ${String(stage)}`}, expect ${String(o.event?.expect)}, id ${String(o.event?.id)}`, ...rewriteLines(o)].join('\n');
    }
    case 'stored':
      return `  ${o.index}: stored as seq ${o.seq} (${o.id})`;
    case 'queued':
      // Posted, with no answer or not the whole of one: the server may hold it (DD-460).
      if (o.code === 'may-be-stored') return `  ${o.index}: queued (${o.id}): sent, and ${o.reason}; the server may have stored it already. The agent reads the ledger again when homelab answers, and takes it out of its queue, or posts it when it is not there: do not write it again under a new id`;
      return `  ${o.index}: queued (${o.id ?? 'unsigned'}): homelab is not reachable; the agent posts it when it is`;
    case 'outside':
      return [`  ${o.index}: ${o.reason}`, ...rewriteLines(o)].join('\n');
    case 'skipped':
      // The agent's reason when it gives one (`not-read-back`, DD-413); else a draft before it was refused.
      return `  ${o.index}: not sent (${o.reason ?? 'an event before it was refused'})`;
    default:
      return `  ${o.index}: refused: ${o.code}: ${o.code === 'lease-exhausted' ? `租约用尽 (${o.reason})` : o.reason}`;
  }
}

/** What to do without an option that the ledger agent, or the server behind it, does not know yet (koine/0.4/A02/T00): they are replaced later than the tool. */
const WITHOUT: Readonly<Record<string, string>> = {
  tiers: 'leave --tiers out and write the tiers in --note, as before', command: 'leave --command out', earlier: 'leave --earlier out',
};
function sayOlder(d: Told, reason: string | undefined): void {
  const key = /payload has an unknown key (tiers|command|earlier)$/.exec(reason ?? '')?.[1];
  if (key) d.err(`  the ledger agent or the site is still of a version that does not know \`${key}\` (atlas/deploy/README.md, deployment item 27). Until it is replaced: ${WITHOUT[key]}`);
}

/** What waits and what was refused when posted later (inventory no 80), every answer. */
function report(d: Told, a: Answer, json = false): void {
  if (!a.ok && a.code) d.err(`refused: ${a.code}: ${a.code === 'lease-exhausted' ? `租约用尽 (${a.reason})` : a.reason}`);
  if (a.waiting) (json ? d.err : d.out)(`${a.waiting} event(s) of this project wait in the agent's queue; it posts them when homelab answers`);
  for (const r of a.rejected ?? []) {
    d.err(`refused when posted later: ${r.type} ${r.subject} (${r.id}): ${r.code}: ${r.reason} [refused at ${r.at}; ${WHOSE[r.source ?? 'not-recorded']}]`);
    sayOlder(d, r.reason);
    // A session's draft sent twice under its id, once more while the first waited; an internal writer looks after its own.
    const h = r.source === 'importer' || r.source === 'reconciler' ? undefined : held(d.events, r.reason, { id: r.id, type: r.type, subject: r.subject });
    if (h) d.err(`  ${h.says}`);
  }
}

/** Whose event a refusal told later was: the answer that tells it may come days after, to a session that did not write it (DD-435). */
const WHOSE: Record<RejectionSource, string> = {
  session: 'a session\'s event',
  importer: 'an event of the import or the mirror, not a session\'s',
  reconciler: 'the reconciler\'s event, not a session\'s',
  'not-recorded': 'whose event is not recorded (refused by an agent that did not record it yet)',
};

/** The agent's answer with each refusal's source written, so that `--json` too says one that is not recorded (DD-435). */
const withSources = (a: Answer): Answer => (a.rejected?.length ? { ...a, rejected: a.rejected.map(r => ({ ...r, source: r.source ?? 'not-recorded' })) } : a);

function print(d: Told, args: Args, a: Answer): void {
  const json = args.switches.has('json');
  if (json) d.out(JSON.stringify(a, null, 2));
  else for (const o of a.outcomes ?? []) d.out(outcomeLine(o));
  for (const o of a.outcomes ?? []) if (o.status === 'refused') sayOlder(d, o.reason);
  report(d, a, json);
}

async function take(d: Told, args: Args, toAgent: (r: Record<string, unknown>) => Promise<Answer>, write: boolean): Promise<number> {
  const prefix = args.positionals[0];
  if (!prefix || args.positionals.length > 1) throw new UsageError('take <prefix>');
  if (!write) {
    d.out(`preview: with --write, the next number of ${prefix} from this project's lease`);
    return 0;
  }
  const a = await reach(() => toAgent({ op: 'take', prefix }), '`take` again gives the next number; one taken without an answer goes unused');
  report(d, a);
  if (!a.ok) return 1;
  d.out(`${a.number}${a.mode === 'shadow' ? ' (shadow: a trial for comparison; it does not go into a record, 三种模式)' : ''}`);
  return 0;
}

async function fill(d: Told, args: Args, pathsFrom: string, toAgent: (r: Record<string, unknown>) => Promise<Answer>, write: boolean, mode: string | undefined, spec: Local['pages']['spec']): Promise<number> {
  if (args.positionals.length === 0) throw new UsageError('fill <file> …');
  const texts = new Map(args.positionals.map(f => [path.resolve(pathsFrom, f), readFileSync(path.resolve(pathsFrom, f), 'utf8')]));
  const malformed = malformedPlaceholders(texts);
  if (malformed.length > 0) {
    for (const m of malformed) d.err(`refused: ${path.relative(pathsFrom, m.file)}:${m.line}: ${m.text}`);
    throw new Exit(1, `${malformed.length} place(s) are written like a placeholder and are none; no number was taken and no file changed: ${PLACEHOLDER_FORM}`);
  }
  const ps = placeholders(spec, texts);
  if (ps instanceof Error) throw new Exit(1, ps.message);
  for (const p of ps) d.out(`{{${p.prefix}:${p.label}}}: ${p.count} place(s) in ${p.files.map(f => path.relative(pathsFrom, f)).join(', ')}`);
  if (ps.length === 0) return 0;
  if (!write) {
    d.out(`preview: with --write, ${ps.length} number(s) are taken from this project's leases and written in`);
    return 0;
  }
  if (mode !== 'ledger') throw new Exit(1, `the project writes ${mode ?? 'no event'}: numbers of a shadow trial do not go into a record (三种模式); take them as before the cutover`);
  const numbers = new Map<string, string>();
  for (const p of ps) {
    const a = await reach(() => toAgent({ op: 'take', prefix: p.prefix }), 'no file was written, and `fill` again takes the next numbers; those taken go unused');
    report(d, a);
    if (!a.ok || !a.number) throw new Exit(1, `{{${p.prefix}:${p.label}}} not filled; nothing was written${numbers.size ? ` (taken and unused: ${[...numbers.values()].join(', ')})` : ''}`);
    numbers.set(`${p.prefix}:${p.label}`, a.number);
    d.out(`{{${p.prefix}:${p.label}}} → ${a.number}`);
  }
  for (const [f, t] of filled(texts, numbers)) writeFileSync(f, t);
  return 0;
}

async function numbersCommand(d: WriteDeps, args: Args, koine: string, local: Local): Promise<number> {
  const git = new GitRepo(koine);
  const base = one(args, 'base') ?? 'origin/main';
  let rev = one(args, 'rev') ?? 'HEAD';
  const pr = one(args, 'pr');
  if (pr !== undefined) {
    if (!/^[0-9]+$/.test(pr) || one(args, 'rev') !== undefined) throw new UsageError('--pr <number>, without --rev');
    await git.run(['fetch', '--quiet', 'origin', `refs/pull/${pr}/head`]);
    rev = (await git.run(['rev-parse', 'FETCH_HEAD'])).trim();
  }
  const spec = local.pages.spec;
  if (args.command === 'id verify') {
    const v = await verifyNumbers(git, spec, rev, base, local.ledger ? local.events : undefined, p => local.pages.effectivity.get(p));
    d.out(`id verify: ${rev} against ${base} (merge base ${v.from.slice(0, 8)}): ${v.fresh.length} new number(s)`);
    d.out(local.ledger ? `  origin/ledger read at seq ${local.events.at(-1)?.seq ?? 0}: ${v.held.length} number(s) skipped that the ledger holds${v.held.length ? ` (${v.held.join(', ')})` : ''}`
      : '  origin/ledger is not in the checkout: only git is compared, and a number the ledger holds may be reported too');
    for (const c of v.collisions) d.out(`  ${c.path}:${c.line}: ${c.message}`);
    if (v.collisions.length === 0) d.out('  no collision');
    return v.collisions.length === 0 ? 0 : 1;
  }
  const from = (await git.run(['merge-base', base, rev])).trim();
  const fresh = await newNumbers(git, spec, from, rev);
  const records = await pendingClaims(git, spec, from, rev, local.events);
  if (args.switches.has('json')) {
    d.out(JSON.stringify({ rev, base, from, numbers: fresh, records }, null, 2));
    return 0;
  }
  d.out(`pending: ${pr !== undefined ? `koine#${pr} (${rev.slice(0, 8)})` : rev} against ${base} (merge base ${from.slice(0, 8)})`);
  for (const r of records) {
    d.out(`  ${r.path}`);
    for (const c of r.claims) d.out(`    claims ${c.claim} ${c.subject}${Object.keys(c.values).length ? ` ${JSON.stringify(c.values)}` : ''}`);
    for (const c of r.proposed) d.out(`    proposed in the ledger${c.group === 'shadow' ? ' (shadow)' : ''}, not yet confirmed: ${c.claim} ${c.subject} (seq ${c.seq})`);
    for (const m of r.mismatches) d.out(`    differs: ${m}`);
  }
  d.out(`  new numbers: ${fresh.length ? fresh.map(x => `${x.token} (${x.path}:${x.line})`).join(', ') : 'none'}`);
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  run({
    argv: process.argv.slice(2), env: process.env, cwd: process.cwd(), ...(process.env.INIT_CWD ? { initCwd: process.env.INIT_CWD } : {}),
    now: () => `${new Date().toISOString().slice(0, 19)}Z`, out: l => process.stdout.write(`${l}\n`), err: l => process.stderr.write(`${l}\n`),
  }).then(code => process.exit(code), e => {
    process.stderr.write(`ledger:write: ${(e as Error).stack ?? (e as Error).message}\n`);
    process.exit(1);
  });
}
