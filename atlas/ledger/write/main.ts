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
// judged locally (local.ts; no 81). When a request that hands something over was sent and gets no
// answer, the agent may have taken it: the tool says so, gives the ids sent, how to look for them and
// how to send them again with the same ids, and exits 5 (DD-427; client.ts noAnswer). There is no
// `replay` and no `status` (no 87). Batch opens are compared with the latest merged record that writes
// `batches` (DD-207): a difference is a warning, never a refusal (no 38). The preview checks the texts written
// into the tables' cells (ledger/cells.ts; koine/0.3/A05/T06 D4): an unpinned line citation, and a link
// of `origin` to a file main does not hold, are refused, naming the cell; a cell whose pipes the table
// escapes is shown as it writes it.
//
// `record new` (record.ts; koine/0.3/A03/T00 D1 and D2) writes the seven records of a task in the worktree it runs
// in and hands their claims to the agent as `claim.propose` drafts, previewed and written as above; a project without
// a row writes the record only. A start claim on a single record's path (`start`, `submit`) is refused before the
// preview as `record new single` refuses the record (record.ts singleStartRefusal).
//
// Exit: 0 done, 1 refused (or a collision of `id verify`), 2 usage (also when the native module cannot
// be loaded, DD-337), 3 the agent unreachable, 4 the socket's peer is not the agent's user, 5 a request
// was sent and got no answer: what it hands over may be written (DD-427).

import { randomUUID } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GitRepo } from '../../extractor/lib/git.ts';
import { latestBatches } from '../../shared/ledger/next.ts';
import type { Answer, Outcome } from '../agent/agent.ts';
import { modeFor } from '../agent/effectivity.ts';
import type { ReadPeer } from '../agent/socket.ts';
import type { RejectionSource } from '../agent/store.ts';
import { recognise } from '../agent/worktree.ts';
import { AgentUnreachable, agentUidOf, ask as askSocket, NativeUnavailable, NoAnswer, noAnswer, NoSuchUser, peerReading, PeerMismatch, type ClientOptions } from './client.ts';
import { draftOf, draftsOfPreview, one, OTHER_COMMANDS, parseArgv, SESSION_KINDS, startDraft, UsageError, USAGE, type Args } from './forms.ts';
import { localAgent, readLocal, type Local } from './local.ts';
import { filled, pendingClaims, placeholders, verifyNumbers, newNumbers } from './numbers.ts';
import type { ReadbackRun } from './readback.ts';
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
  /** Loads the peer reading (atlas/native/peercred by default; client.ts peerReading). */
  readPeer?(): ReadPeer;
  /** A user name's uid (`id -u -- <user>`). */
  uidOf?(user: string): number;
  /** `record new`'s readback (readback.ts); injected in tests. */
  readback?: ReadbackRun;
  /** The effective day of the single record in place of SINGLE_FROM, for `record new` and `start` (tests; record.ts). */
  singleFrom?: string;
}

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
      return 2;
    }
    if (e instanceof Exit) {
      d.err(`ledger:write: ${e.message}`);
      return e.code;
    }
    throw e;
  }
}

async function main(d: WriteDeps): Promise<number> {
  const args = parseArgv(d.argv);
  if (args.switches.has('help')) {
    d.out(USAGE);
    return 0;
  }
  const known = [...SESSION_KINDS, ...OTHER_COMMANDS.filter(c => c !== 'id' && c !== 'record'), 'id verify', 'record new'];
  if (!args.command) throw new UsageError('no command');
  if (args.command === 'replay' || args.command === 'status') throw new UsageError(`there is no ${args.command}: the agent posts what waits itself, and every answer says what waits and what was refused (inventory no 87)`);
  if (!known.includes(args.command)) throw new UsageError(`no command ${args.command}`);
  if (args.flags.has('cwd')) throw new UsageError('there is no --cwd: the ledger agent recognises the project from the working directory of the process (koine/0.3/A05/T03); run the tool in the project\'s worktree');
  const cwd = realpathSync(path.resolve(d.cwd));
  const pathsFrom = path.resolve(d.initCwd ?? d.cwd);
  const koine = path.resolve(one(args, 'koine') ?? ROOT);
  const worktrees = path.resolve(one(args, 'worktrees') ?? d.env.ATLAS_LEDGER_WORKTREES ?? worktreesOf(koine));
  const local = await (d.local ?? readLocal)(koine);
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
  const toAgent = async (request: Record<string, unknown>) => withSources(await (d.ask ?? askSocket)(agent!, { ...request, actor }));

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
      write: (drafts, first) => writePreviewed(d, args, toAgent, drafts, first),
      print: a => print(d, args, a),
      readback: d.readback ?? (async (k, files) => (await import('./readback.ts')).readback(k, files, { ...process.env, ...d.env })),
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

  const drafts = args.command === 'submit' ? draftsOfPreview(readFileSync(path.resolve(pathsFrom, need(one(args, 'draft'), '--draft')), 'utf8'))
    : [args.command === 'start' ? startDraft(args) : draftOf(args.command, args, {
      spec, pathsFrom, artifacts: path.resolve(worktrees, '..', 'artifacts'),
      ...(project ? { project } : {}), ...(project && local.pages.stages.get(project) ? { stage: local.pages.stages.get(project) } : {}),
    })];
  // A start claim on a single record's path, judged as record new single judges the record (record.ts; koine#1394 review 1 R1-1).
  for (const draft of drafts) {
    const why = singleStartRefusal(draft, { spec, effectivity: local.pages.effectivity, today: laDayOf(d.now()), from: d.singleFrom ?? SINGLE_FROM });
    if (why) throw new Exit(1, why);
  }
  for (const w of batchWarnings(local, drafts)) d.err(`warning: ${w}`);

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
  if (!first.ok) return 1;
  if (!write) return 0;
  if (unreachable) throw new Exit(3, `nothing was written: ${unreachable}`);
  if (!project) {
    // Outside a worktree the drafts wait unjudged (inventory no 82). Their preview gives no id, so the tool does: known when no answer comes.
    const a = await reach(() => toAgent({ op: 'submit', events: drafts.map(dr => ({ id: randomUUID(), ...dr })) }), sameIds(args));
    print(d, args, a);
    return a.ok ? 0 : 1;
  }
  const answers = await writePreviewed(d, args, toAgent, drafts, first, sameIds(args));
  return answers.at(-1)!.ok ? 0 : 1;
}

/** How the drafts of a command that got no answer are sent again with the ids they had (DD-427). */
const sameIds = (args: Args): string => args.command === 'submit'
  ? 'the same `submit --draft <file> --write`, the file as it is but for the drafts found (it keeps the ids)'
  : 'the same command with `--id <id>`';

/** The server's refusal (`server-409`) of an id it holds (deploy/atlas_server/ledger.py `_checked`), not of a stale `expect`. */
const ID_HELD = /^id .*with other content$/;

/**
 * Write what was previewed (the ids kept), once more after a stale expect: the answers in order (the last says
 * whether it was written). The drafts are previewed again as they were given: an id the session gave (`--id`,
 * `submit --draft`) stays, since the draft may be one sent before without an answer, and under a new id it would be
 * stored twice (DD-427). A record's claims are written the same way (record.ts, without `again`), the agent not
 * answering thrown as it is (`reach`).
 */
async function writePreviewed(d: WriteDeps, args: Args, toAgent: (r: Record<string, unknown>) => Promise<Answer>, drafts: readonly Record<string, unknown>[], first: Answer, again?: string): Promise<Answer[]> {
  const answers: Answer[] = [];
  let given = drafts;
  let pending = (first.outcomes ?? []).map((o, i) => ({ ...given[i], id: o.id }));
  for (let attempt = 0; ; attempt++) {
    const a = await reach(() => toAgent({ op: 'submit', events: pending }), again);
    answers.push(a);
    print(d, args, a);
    const at = (a.outcomes ?? []).findIndex(o => o.status === 'refused');
    if (at === -1 || a.outcomes![at].code !== 'server-409') return answers;
    if (ID_HELD.test(a.outcomes![at].reason ?? '')) {
      d.err(`the ledger holds the id ${String(pending[at].id)} already: sent before without an answer, the event is written, and it is not written again${at + 1 < pending.length ? '; send the drafts after it without it' : ''}`);
      return answers;
    }
    if (attempt > 0) return answers;
    d.err('the expect was stale: previewed again on what the ledger holds now');
    given = given.slice(at);
    const next = await reach(() => toAgent({ op: 'preview', events: given }), again);
    answers.push(next);
    print(d, args, next);
    if (!next.ok) return answers;
    pending = (next.outcomes ?? []).map((o, i) => ({ ...given[i], id: o.id }));
  }
}

/**
 * The agent's answer. Not reached (or a preview not answered): exit 3, nothing written. A request sent and not answered:
 * exit 5, with `again`, how to send it once more (DD-427). Without `again`, either is thrown as it is.
 */
async function reach(f: () => Promise<Answer>, again?: string): Promise<Answer> {
  try {
    return await f();
  } catch (e) {
    if (e instanceof PeerMismatch) throw new Exit(4, e.message);
    if (e instanceof NoAnswer && again !== undefined) throw new Exit(5, noAnswer(e, again));
    if (e instanceof AgentUnreachable && again !== undefined) throw new Exit(3, `nothing was written: ${e.message}`);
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

/** DD-207 (inventory no 38): a batch.open whose criteria differ from those the latest merged record that writes `batches` gives that batch. */
export function batchWarnings(local: Local, drafts: readonly Record<string, unknown>[]): string[] {
  const out: string[] = [];
  for (const dr of drafts) {
    if (dr.type !== 'batch.open') continue;
    const task = String(dr.subject);
    const pl = dr.payload as { batch?: unknown; criteria?: unknown };
    const stage = local.pages.plan.stages.find(s => s.tasks.some(t => t.id === task));
    if (!stage) continue;
    const batches = latestBatches(stage, task);
    const want = batches?.[String(pl.batch)];
    const given = Array.isArray(pl.criteria) ? (pl.criteria as string[]) : [];
    if (!batches) out.push(`${task}: no merged record of it writes batches; the criteria of batch ${String(pl.batch)} are not compared (DD-207)`);
    else if (!want) out.push(`${task}: the latest record that writes batches gives no batch ${String(pl.batch)} (DD-207)`);
    else if ([...want].sort().join() !== [...given].sort().join()) out.push(`${task}: batch ${String(pl.batch)} opens with ${given.join(',') || 'no criterion'}; the latest record that writes batches gives ${want.join(',') || 'none'} (DD-207)`);
  }
  return out;
}

/** The cells the table writes otherwise than the draft's text, under its line (its pipes escaped; ledger/cells.ts, koine/0.3/A05/T06 D4). */
const rewriteLines = (o: Outcome): string[] => (o.rewrites ?? []).map(r => `     ${r.field} (${r.cell}): a | the table reads as a column break is written \\|: ${r.as}`);

function outcomeLine(o: Outcome): string {
  const what = o.event ? `${String(o.event.type)} ${String(o.event.subject)}` : o.id ?? '';
  switch (o.status) {
    case 'preview':
      return [`  ${o.index}: preview ${what}: the guards pass; mode ${String(o.event?.mode)}, expect ${String(o.event?.expect)}, id ${String(o.event?.id)}`, ...rewriteLines(o)].join('\n');
    case 'stored':
      return `  ${o.index}: stored as seq ${o.seq} (${o.id})`;
    case 'queued':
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

/** What waits and what was refused when posted later (inventory no 80), every answer. */
function report(d: WriteDeps, a: Answer, json = false): void {
  if (!a.ok && a.code) d.err(`refused: ${a.code}: ${a.code === 'lease-exhausted' ? `租约用尽 (${a.reason})` : a.reason}`);
  if (a.waiting) (json ? d.err : d.out)(`${a.waiting} event(s) of this project wait in the agent's queue; it posts them when homelab answers`);
  for (const r of a.rejected ?? []) d.err(`refused when posted later: ${r.type} ${r.subject} (${r.id}): ${r.code}: ${r.reason} [refused at ${r.at}; ${WHOSE[r.source ?? 'not-recorded']}]`);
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

function print(d: WriteDeps, args: Args, a: Answer): void {
  const json = args.switches.has('json');
  if (json) d.out(JSON.stringify(a, null, 2));
  else for (const o of a.outcomes ?? []) d.out(outcomeLine(o));
  report(d, a, json);
}

async function take(d: WriteDeps, args: Args, toAgent: (r: Record<string, unknown>) => Promise<Answer>, write: boolean): Promise<number> {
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

async function fill(d: WriteDeps, args: Args, pathsFrom: string, toAgent: (r: Record<string, unknown>) => Promise<Answer>, write: boolean, mode: string | undefined, spec: Local['pages']['spec']): Promise<number> {
  if (args.positionals.length === 0) throw new UsageError('fill <file> …');
  const texts = new Map(args.positionals.map(f => [path.resolve(pathsFrom, f), readFileSync(path.resolve(pathsFrom, f), 'utf8')]));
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
    const v = await verifyNumbers(git, spec, rev, base);
    d.out(`id verify: ${rev} against ${base} (merge base ${v.from.slice(0, 8)}): ${v.fresh.length} new number(s)`);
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
