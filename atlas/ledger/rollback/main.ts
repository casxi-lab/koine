// The rollback as a command (koine/0.3/A05/T02 D5, inventory no 127–131; docs/governance/metadata.md, 切换、回退与演练).
// Usage (atlas/README.md, Ledger, Rollback):
//
//   npm run -s ledger:rollback -- --project <key> [--repo <koine>] [--rev <revision>] [--ledger <ref>] [--since <commit>]
//                                 [--day <YYYY-MM-DD>] [--record <path>] [--out <directory>]
//   npm run -s ledger:rollback -- --project <key> --submit <socket> --agent-user <user> --commit <merge commit> [--repo …]
//                                 (in the session's worktree; --agent-user or ATLAS_LEDGER_AGENT_USER)
//
// The first form prepares the rollback pull request. At --rev of --repo (default HEAD of the koine checkout this atlas
// is in) the project's row of the effectivity table (T55) must read 台账; from the export on the `ledger` branch
// (--ledger, else origin/ledger, else ledger) it renders the stage's status page (and a split stage's milestone pages)
// back to the current format (rollback.ts): the seven tables from the ledger, 下一步 from atlas/shared/ledger/next.ts
// nextSteps for the plan at --rev and the ledger's facts, its 剩余预算 written as T10 has it (the size, the limit of the
// budget cell's first clause without its note in parentheses, and the use; ledger/shadow/compare.ts itemBudgetCore, the
// comparison's reading; koine/0.3/A04/T07 D3, 0.3's DD-467), the head and the section intros of the pages before the
// cutover (the first parent of the cutover's merge commit, the ledger's `cutover` event or --since), the exception
// sections of the pointer page (those it added after the template's), the floor line, and the records the project
// merged from the cutover on (first-parent history of progress/history/<project>/, the cutover's merge commit
// included). With --out it writes these pages, tracking.md with the row 已回退 and the overview's row back to IN PROGRESS
// (the cell under 工作状态 of its table's header, T16; a row with no such cell reading 见台账 stops it, DD-405) under that
// directory (the rollback branch's worktree), else it only lists them.
//
// The seven tables are the ledger's: its findings and decisions too, those it registered, changed, asked or answered
// after the cutover (ledger/import/render.ts; DD-240), 记入 from the records and ADRs merged since the cutover, else from
// --record, the record the rollback pull request adds (under progress/history/<project>/, read from the worktree of --out,
// else of --repo, not from --rev), when its `resolves` lists the decision; a decision neither records stops it, so that no
// row of 已决定 is written without its link (T13; DD-406); each
// task's work state is the active-slot function's on the plan at --rev, as T56 gives it (an idle reserved row PLANNED,
// a started task out of the slots BLOCKED; DD-356), the projection's for a task the function does not list; the
// milestone table is derived from the tasks of that plan (cancelled ones left out), with the names that plan gives
// (koine/0.4/A05/T01, 0.3's DD-418), and the task table lists them, their
// notes the criteria checked, the batch and its phase and the last merged record (koine/0.3/A05/T06 D3, 0.3's DD-408).
//
// The floor line gives ADR too once the ledger leased ADR numbers: the larger of the ledger's largest and main's largest
// in docs/decisions/ at --rev (OD-D331, DD-243). It does for the five projects whose rollback takes ADR numbers back to
// git (SHARED_PREFIX_PROJECTS in kinds.ts); another project's line says that they go on as before (OD-D661).
//
// The second form, after the rollback pull request is merged and the agent reads its row as 已回退, writes through the
// ledger agent's socket, as the project's session in whose worktree it runs (the agent recognises the project from the
// working directory of this process; there is no --cwd, koine/0.3/A05/T03 D3): the `rollback` (stage, --commit) unless the ledger already
// holds it, then the `id.void` of each unused tail of the project's leases in the export, and of each ADR number it
// leased whose file docs/decisions/ at HEAD does not hold (rollback.ts voidDrafts; the export read after the session's
// last event reached it). It prints the agent's answers. It writes nothing while the status page at HEAD gives a floor
// lower than the export's, or none (a lease after the first step): that is exit 3. It asks the agent through the
// writing tool's client (ledger/write/client.ts; DD-335): right after connecting, before a byte is sent, the socket's
// peer must run as the agent's user, --agent-user (else ATLAS_LEDGER_AGENT_USER; a user name or uid), as for
// `ledger:write`; another peer, or one that cannot be read, is disconnected and sent nothing (exit 4). A request the
// agent refuses unread with `peer-cwd-timeout` is sent again as there (DD-528). The agent's
// user and the native module are taken as the writing tool takes them (client.ts; DD-337): the module is loaded before
// anything is read, and one that cannot be loaded is a usage error that says how to build it. Each event's id is named
// after the project, the stage and --commit (a void's also after its range), so that step 2 run again gives the same
// ids and the server, which stores an id once, refuses one it holds: when a request was sent and got no answer, the
// agent may have taken it (exit 5, not "nothing was written"), and running step 2 again once the export has been read
// again sends only what the ledger lacks (DD-427; client.ts noAnswer).
//
// Prints one JSON line. Exit codes: 0 done, 2 usage (also when the native module cannot be loaded), 3 the repository,
// the row, the overview's row, the export, a decision with no record, the record of --record, the floor line, or the
// agent refuses or is not reached, 4 the socket's peer is not the agent's user, 5 a request was sent and got no answer.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isEntryPoint } from '../../extractor/lib/entry.ts';
import { laDay } from '../../extractor/timeline.ts';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import { activeSlots, currentBatch, nextSteps, type NextStepsFn } from '../../shared/ledger/next.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import type { ReadPeer } from '../agent/socket.ts';
import { BranchError, loadBranch } from '../export/branch.ts';
import { tableSpecOf } from '../import/read.ts';
import { GitTree } from '../import/tree.ts';
import { AddOrder, PlanCache, readPlan } from '../plan.ts';
import { adrConcludes, readHead, readRecord } from '../reconcile/records.ts';
import { itemBudgetCore } from '../shadow/compare.ts';
import { ledgerSpec, replayExport, serverSpec } from '../spec-json.ts';
import { AgentUnreachable, agentUidOf, askAgain, NativeUnavailable, NoAnswer, noAnswer, NoSuchUser, peerReading, PeerMismatch } from '../write/client.ts';
import { lowerFloors, overviewRow, pageFloors, rolledBackRow, rollbackFloors, rollbackPages, statusPage, voidDrafts } from './rollback.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const TRACKING = 'docs/governance/tracking.md';
const OVERVIEW = 'progress/README.md';
const LEDGER_REFS = ['origin/ledger', 'ledger'];

/** The command cannot run (exit 3). */
export class RollbackError extends Error {}

const git = (repo: string, ...args: string[]) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
/** A file's text at `rev:path`, untrimmed; undefined when it is not there. */
const blob = (repo: string, spec: string) => {
  try {
    return execFileSync('git', ['-C', repo, 'cat-file', 'blob', spec], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return undefined;
  }
};
const tryGit = (repo: string, ...args: string[]) => {
  try {
    return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return undefined;
  }
};

/**
 * The export at `ref` (or the first of LEDGER_REFS there is): its commit, events, spec-checked. It may hold events of a
 * project founded after the commit whose key table is read: they are replayed with replayExport (0.4's DD-529).
 */
export async function readExport(repo: string, ref?: string): Promise<{ sha: string; events: LedgerEvent[] }> {
  const sha = (ref ? [ref] : LEDGER_REFS).map(r => tryGit(repo, 'rev-parse', '--verify', '-q', `${r}^{commit}`)).find(Boolean);
  if (!sha) throw new RollbackError(`the repository has no ledger branch (${ref ?? LEDGER_REFS.join(', ')})`);
  const entries = new Map(git(repo, 'ls-tree', '-r', '--full-tree', sha).split('\n').filter(Boolean).map(l => {
    const [meta, file] = l.split('\t');
    const [mode, type, id] = meta.split(' ');
    return [file, { mode, type, id }] as const;
  }));
  try {
    const branch = await loadBranch({ entries: async () => entries, read: async (c, f) => blob(repo, `${c}:${f}`) }, sha);
    return { sha, events: branch.events };
  } catch (e) {
    if (e instanceof BranchError) throw new RollbackError(`the ledger branch at ${sha.slice(0, 8)} is not what the export writes: ${e.message}`);
    throw e;
  }
}

/** The ADR numbers of `docs/decisions/<nnnn>-*.md` at `rev` (main's, for the rollback's ADR floor and voids; OD-D331). */
export function adrNumbersAt(repo: string, rev: string): Set<number> {
  const out = new Set<number>();
  for (const f of (tryGit(repo, 'ls-tree', '--name-only', `${rev}:docs/decisions`) ?? '').split('\n')) {
    const m = /^([0-9]{4})-[^/]+\.md$/.exec(f);
    if (m) out.add(Number(m[1]));
  }
  return out;
}

const largest = (ns: ReadonlySet<number>) => Math.max(0, ...ns);

/** The voids' reading beyond the group: main's ADR numbers at `rev` and the project of each event (rollback.ts VoidInput). */
const voidInput = (repo: string, rev: string, events: readonly LedgerEvent[]) => {
  const projects = new Map(events.map(e => [e.seq, e.project]));
  return { adrOnMain: adrNumbersAt(repo, rev), projectAt: (seq: number) => projects.get(seq) };
};

/**
 * Where each decision is recorded from `range` on (T57's recorded_in, as the reconciler reads it: decide.ts
 * noteDecisions, DD-222, OD-D287): per first-parent commit, the ADRs it adds (`concludes`) before the records it adds
 * under progress/history/ (`resolves`), each in path order; the first listing keeps a decision.
 */
export async function recordedSince(repo: string, range: string, tree: GitTree, spec: LedgerSpec): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const log = git(repo, 'log', '--first-parent', '--diff-filter=A', '--name-only', '--format=%x00', '--reverse', range, '--', 'docs/decisions/', 'progress/history/');
  for (const commit of log.split('\0').map(c => c.split('\n').filter(p => p.endsWith('.md')))) {
    const adrs = commit.filter(p => p.startsWith('docs/decisions/')).sort();
    const records = commit.filter(p => p.startsWith('progress/history/')).sort();
    const take = (d: string, at: string) => {
      if (!out.has(d)) out.set(d, at);
    };
    for (const a of adrs) for (const d of adrConcludes(spec, readHead(await tree.read(a)))) take(d, a);
    for (const r of records) {
      const head = readHead(await tree.read(r));
      if (head) for (const d of readRecord(spec, r, head).decisions) take(d, r);
    }
  }
  return out;
}

/** The project's row of T55 in tracking.md: its stage and state. */
export function effectivityRow(tracking: string, project: string): { stage: string; state: string } | undefined {
  const m = new RegExp(`^\\| ${project} \\| ([0-9]+\\.[0-9]+) \\| (\\S+) \\|$`, 'm').exec(tracking);
  return m ? { stage: m[1], state: m[2] } : undefined;
}

export interface PrepareOptions {
  repo: string;
  rev: string;
  project: string;
  ledger?: string;
  since?: string;
  day: string;
  next?: NextStepsFn;
  /** The items of 下一步, instead of the function's (a stage the plan at --rev does not hold has none of its own). */
  nextItems?: (project: string, stage: string) => readonly string[] | undefined;
  /**
   * The record the rollback pull request adds (`--record`; its path from the repository root, under
   * progress/history/<project>/, and its text): 记入 of a decision the ledger answered that no record or ADR merged since
   * the cutover records, when its `resolves` lists the decision (DD-406).
   */
  record?: { path: string; text: string };
}

/** Whether `path` may be the rollback pull request's record (`--record`): a record of the project's directory. */
export const recordPath = (project: string, path: string) => new RegExp(`^progress/history/${project}/[^/]+\\.md$`).test(path);

/** The files of the rollback pull request (path → text) and what they were made from. */
export async function prepare(o: PrepareOptions): Promise<{ files: Map<string, string>; stage: string; since: string; ledger: string; records: string[]; voids: number }> {
  const rev = tryGit(o.repo, 'rev-parse', '--verify', '-q', `${o.rev}^{commit}`);
  if (!rev) throw new RollbackError(`${o.rev} is not a commit of ${o.repo}`);
  const tree = new GitTree(o.repo, rev);
  const tracking = await tree.read(TRACKING);
  const row = tracking === undefined ? undefined : effectivityRow(tracking, o.project);
  if (!row || row.state !== '台账') throw new RollbackError(`${TRACKING} at ${rev.slice(0, 8)}: ${o.project}'s row reads ${row?.state ?? 'nothing'}, not 台账`);
  const metadata = await tree.read('docs/governance/metadata.md');
  if (metadata === undefined) throw new RollbackError(`docs/governance/metadata.md is not at ${rev.slice(0, 8)}`);
  const ts = tableSpecOf(metadata, rev);
  const spec: LedgerSpec = ledgerSpec(ts);
  const { sha: ledger, events } = await readExport(o.repo, o.ledger);
  const group = replayExport(spec, events).groups.main;
  const cut = Object.hasOwn(group.cutovers, o.project) ? group.cutovers[o.project] : undefined;
  const since = o.since ?? (cut?.state === 'cutover' ? cut.commit : undefined);
  if (!since) throw new RollbackError(`the ledger at ${ledger.slice(0, 8)} holds no cutover of ${o.project}; give --since <the cutover's merge commit>`);
  const index = statusPage(o.project, row.stage);
  const prefix = `progress/projects/${o.project}-${row.stage}-`;
  const listed = (await tree.list('progress/projects')).map(e => e.path).filter(p => p === index || (p.startsWith(prefix) && /^[a-z][0-9]{2}\.md$/.test(p.slice(prefix.length))));
  const pages = new Map<string, string>();
  for (const p of listed) pages.set(p, (await tree.read(p))!);
  const parent = tryGit(o.repo, 'rev-parse', '--verify', '-q', `${since}^1`);
  const before = new Map<string, string>();
  if (parent) {
    const old = new GitTree(o.repo, parent);
    for (const p of listed) {
      const t = await old.read(p);
      if (t !== undefined) before.set(p, t);
    }
  }
  // from the cutover's merge commit on: the cutover pull request may add a record of its own
  const records = git(o.repo, 'log', '--first-parent', '--diff-filter=A', '--name-only', '--format=', '--reverse', parent ? `${parent}..${rev}` : rev, '--', `progress/history/${o.project}/`)
    .split('\n').filter(p => p.endsWith('.md'));
  const plan = await readPlan(tree, new PlanCache(), new Map(), undefined, new AddOrder(o.repo));
  const planStage = plan.stages.find(s => s.project === o.project && s.stage === row.stage);
  // N is that of the stage at --rev (DD-233), as the export's T56 takes it: another stage's slots.set is not this one's
  const facts = ledgerFacts(spec, group, o.project, factsIndex(serverSpec(spec), events), row.stage);
  const next = o.nextItems?.(o.project, row.stage)
    ?? (planStage ? (o.next ?? nextSteps)(planStage, facts, spec).items.map(x => itemBudgetCore(x.text)) : []);
  // Each task's work state the active-slot function's, as T56 has it (an idle reserved row PLANNED; DD-356, DD-352).
  const slots = planStage ? activeSlots(planStage, facts, spec) : undefined;
  const voids = voidInput(o.repo, rev, events);
  // 记入 of a decision the ledger answered: where a record or an ADR merged since the cutover records it (DD-240), else
  // the rollback pull request's own record that lists it in `resolves` (--record; DD-406); one neither records stops it,
  // so that no 已决定 row is written without its link (T13)
  if (o.record && !recordPath(o.project, o.record.path)) throw new RollbackError(`--record ${o.record.path} is not a record of progress/history/${o.project}/`);
  const recorded = await recordedSince(o.repo, parent ? `${parent}..${rev}` : rev, tree, spec);
  const head = o.record ? readHead(o.record.text) : undefined;
  const resolves = new Set(o.record && head ? readRecord(spec, o.record.path, head).decisions : []);
  const unrecorded = new Set<string>();
  const recordedIn = (d: string): string | undefined => {
    const at = recorded.get(d) ?? (resolves.has(d) ? o.record!.path : undefined);
    if (at === undefined) unrecorded.add(d);
    return at;
  };
  // The milestone and task tables of the plan at --rev (koine/0.3/A05/T06 D3, 0.3's DD-408): its tasks, cancelled ones left
  // out, each as T56 has it (the active-slot function's work state, else the projection's; the projection's result,
  // checked criteria and phase; currentBatch's batch, DD-277), so that the page reads against that plan as a page does.
  const own = (id: string) => (Object.hasOwn(group.tasks, id) ? group.tasks[id] : undefined);
  const tasks = planStage?.tasks.filter(t => !t.cancelled).map(t => ({
    id: t.id, work: slots?.tasks.get(t.id)?.work ?? own(t.id)?.work ?? spec.work.planned, result: own(t.id)?.result ?? spec.work.result,
    checked: own(t.id)?.checked ?? [], batch: currentBatch(planStage, t.id, own(t.id)?.batch), phase: own(t.id)?.phase ?? null,
  }));
  const files = rollbackPages({
    spec, names: t => ts.names(t), project: o.project, stage: row.stage, events, group, pages, before, next, records, day: o.day, adrOnMain: largest(voids.adrOnMain),
    recordedIn, ...(slots ? { work: (task: string) => slots.tasks.get(task)?.work } : {}), ...(tasks ? { tasks } : {}),
    ...(planStage ? { milestone: (id: string) => planStage.milestones?.[id] } : {}),
  });
  if (unrecorded.size > 0) {
    const ids = [...unrecorded].sort().join(', ');
    throw new RollbackError(o.record
      ? `${o.record.path} does not list ${ids} in resolves: the ledger answered them after the cutover, and no record or ADR merged since records them (DD-406)`
      : `the ledger answered ${ids} after the cutover, and no record or ADR merged since records them: list them in the resolves of a record the rollback pull request adds under progress/history/${o.project}/ (for koine its plan change; for another project one of its own, a decision record for one) and give it with --record <path> (DD-406)`);
  }
  files.set(TRACKING, rolledBackRow(tracking!, o.project));
  const overview = await tree.read(OVERVIEW);
  if (overview !== undefined) {
    const back = overviewRow(overview, o.project);
    if (back === undefined) throw new RollbackError(`${OVERVIEW} at ${rev.slice(0, 8)}: ${o.project}'s row has no 工作状态 reading 见台账 (T16; DD-405)`);
    files.set(OVERVIEW, back);
  }
  return { files, stage: row.stage, since, ledger, records, voids: voidDrafts(spec, group, o.project, voids).length };
}

export interface SubmitOptions {
  repo: string;
  project: string;
  socket: string;
  /** The uid the ledger agent runs as: the only peer a request goes to (DD-335; ledger/write/client.ts). */
  agentUid: number;
  /** The peer's credentials (atlas/native/peercred, loaded before the first request when not given; `NativeUnavailable` when it cannot be). */
  readPeer?: ReadPeer;
  commit: string;
  ledger?: string;
  label?: string;
  /** The wait before a request the agent did not read is sent again (client.ts askAgain). */
  sleep?(ms: number): Promise<unknown>;
}

/** The rollback's events through the agent: `rollback` unless the export holds it, then the voids; the answers. */
export async function submit(o: SubmitOptions): Promise<{ rollback?: Record<string, unknown>; voids: Record<string, unknown>; drafts: ReturnType<typeof voidDrafts> }> {
  const metadata = blob(o.repo, 'HEAD:docs/governance/metadata.md');
  const tracking = blob(o.repo, `HEAD:${TRACKING}`);
  if (metadata === undefined || tracking === undefined) throw new RollbackError(`${o.repo} has no metadata.md or tracking.md at HEAD`);
  const row = effectivityRow(tracking, o.project);
  if (row?.state !== '已回退') throw new RollbackError(`${TRACKING} at HEAD: ${o.project}'s row reads ${row?.state ?? 'nothing'}, not 已回退 (merge the rollback pull request first)`);
  const spec = ledgerSpec(tableSpecOf(metadata, '0'.repeat(40)));
  const { events } = await readExport(o.repo, o.ledger);
  const group = replayExport(spec, events).groups.main;
  // the floor line the rollback pull request wrote must not be lower than the ledger's now: a lease after the first step
  // leaves it stale, and git would take numbers the ledger handed out
  const page = statusPage(o.project, row.stage);
  const low = lowerFloors(rollbackFloors(spec, group, o.project), pageFloors(blob(o.repo, `HEAD:${page}`) ?? ''));
  if (low.length) throw new RollbackError(`${page} at HEAD gives a floor lower than the ledger's (${low.join('、')}): correct its floor line in another pull request, then submit again`);
  const actor = { session: 'project', label: o.label ?? 'ledger:rollback' };
  // the writing tool's client: the socket's peer is the agent's user before a byte is sent (DD-335)
  const client = { socket: o.socket, agentUid: o.agentUid, readPeer: o.readPeer ?? peerReading() };
  let rollback: Record<string, unknown> | undefined;
  /** The ids of this rollback's events, the same whenever step 2 runs for this stage and commit (DD-427). */
  const id = (what: string) => `rollback-${o.project}-${row.stage}-${o.commit.slice(0, 12)}${what}`;
  /** One request; a failure of the client says what this run wrote before it. */
  const send = async (request: Record<string, unknown>): Promise<Record<string, unknown>> => {
    try {
      return { ...(await askAgain(client, request, { sleep: o.sleep })) };
    } catch (e) {
      const before = rollback ? 'the rollback was written, the voids were not: ' : '';
      if (e instanceof PeerMismatch) throw new PeerMismatch(`${before}${e.message}`);
      if (e instanceof NoAnswer) throw new NoAnswer(`${rollback ? 'the rollback was written; ' : ''}${noAnswer(e, 'run step 2 again, which gives the events the same ids', { found: 'and step 2 run again leaves it out and sends the rest' })}`, e.request);
      if (e instanceof AgentUnreachable) throw new AgentUnreachable(`${before || 'nothing was written: '}${e.message}`);
      throw e;
    }
  };
  if (group.cutovers[o.project]?.state !== 'rollback') {
    rollback = await send({ op: 'submit', actor, events: [{ id: id(''), type: 'rollback', subject: o.project, payload: { stage: row.stage, commit: o.commit } }] });
    if (rollback.ok !== true) throw new RollbackError(`the agent refused the rollback: ${JSON.stringify(rollback)}`);
  }
  const drafts = voidDrafts(spec, group, o.project, voidInput(o.repo, 'HEAD', events));
  const voids = drafts.length ? await send({ op: 'submit', actor, events: drafts.map(v => ({ id: id(`-${v.subject}-${v.payload.from}-${v.payload.to}`), ...v })) }) : { ok: true, outcomes: [] };
  if (voids.ok !== true) throw new RollbackError(`the agent refused the voids: ${JSON.stringify(voids)}`);
  return { ...(rollback ? { rollback } : {}), voids, drafts };
}

const USAGE = 'usage: npm run -s ledger:rollback -- --project <key> [--repo <koine>] [--rev <revision>] [--ledger <ref>] [--since <commit>] [--day <YYYY-MM-DD>] [--record <path>] [--out <directory>]\n'
  + '       npm run -s ledger:rollback -- --project <key> --submit <socket> --agent-user <user> --commit <merge commit> [--repo <koine>] [--ledger <ref>]   (in the session\'s worktree; --agent-user or ATLAS_LEDGER_AGENT_USER)';

/** `npm run ledger:rollback` with `argv` (and `env`: ATLAS_LEDGER_AGENT_USER); returns the exit code. */
export async function rollback(argv: readonly string[], next?: NextStepsFn, env: Readonly<Record<string, string | undefined>> = process.env): Promise<number> {
  if (argv.some(a => a === '--cwd' || a.startsWith('--cwd='))) {
    console.error(`there is no --cwd: the agent recognises the project from the working directory of the process (koine/0.3/A05/T03); run step 2 in the session's worktree\n${USAGE}`);
    return 2;
  }
  let values: Record<string, string | undefined>;
  try {
    ({ values } = parseArgs({
      args: [...argv], strict: true, allowPositionals: false,
      options: Object.fromEntries(['project', 'repo', 'rev', 'ledger', 'since', 'day', 'out', 'submit', 'agent-user', 'commit', 'record'].map(k => [k, { type: 'string' as const }])),
    }) as { values: Record<string, string | undefined> });
  } catch (e) {
    console.error(`${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  const bad = !values.project ? '--project is required'
    : values.day !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(values.day) ? `--day ${values.day}: expected YYYY-MM-DD`
    : values.submit !== undefined && !/^[0-9a-f]{40}$/.test(values.commit ?? '') ? '--submit needs --commit (40 hex digits)'
    : values.submit !== undefined && values.out !== undefined ? '--submit and --out are two steps'
    : values.submit !== undefined && values.record !== undefined ? '--record goes with the first step'
    : values.record !== undefined && !recordPath(values.project, values.record) ? `--record ${values.record}: a record of progress/history/${values.project}/, from the repository root`
    : values.submit === undefined && values['agent-user'] !== undefined ? '--agent-user goes with --submit' : undefined;
  if (bad) {
    console.error(`${bad}\n${USAGE}`);
    return 2;
  }
  // the agent's user, as for ledger:write (DD-335): the option, else the environment; a user name or uid
  let agentUid = -1;
  let readPeer: ReadPeer | undefined;
  if (values.submit !== undefined) {
    const user = values['agent-user'] ?? env.ATLAS_LEDGER_AGENT_USER;
    let why = user ? undefined : '--submit needs --agent-user (ATLAS_LEDGER_AGENT_USER): the ledger agent\'s user, checked on the socket';
    try {
      if (user) agentUid = agentUidOf(user);
    } catch (e) {
      if (!(e instanceof NoSuchUser)) throw e;
      why = e.message;
    }
    if (why) {
      console.error(`${why}\n${USAGE}`);
      return 2;
    }
    // the native module, before anything is read: one that cannot be loaded is a usage error (DD-337)
    try {
      readPeer = peerReading();
    } catch (e) {
      if (!(e instanceof NativeUnavailable)) throw e;
      console.error(`ledger:rollback: ${e.message}`);
      return 2;
    }
  }
  const repo = path.resolve(values.repo ?? path.join(ATLAS, '..'));
  try {
    if (values.submit !== undefined) {
      const r = await submit({ repo, project: values.project!, socket: values.submit, agentUid, ...(readPeer ? { readPeer } : {}), commit: values.commit!, ...(values.ledger ? { ledger: values.ledger } : {}) });
      console.log(JSON.stringify({ project: values.project, ...r }));
      return 0;
    }
    // the rollback pull request's record, from the worktree it is prepared in (--out, else --repo), not from --rev: it is
    // not merged, and a record at --rev would be one of those merged since the cutover
    let record: { path: string; text: string } | undefined;
    if (values.record !== undefined) {
      const file = path.join(path.resolve(values.out ?? repo), values.record);
      try {
        record = { path: values.record, text: readFileSync(file, 'utf8') };
      } catch (e) {
        throw new RollbackError(`--record ${values.record}: ${file} does not read (${(e as NodeJS.ErrnoException).code ?? (e as Error).message})`);
      }
    }
    const r = await prepare({ repo, rev: values.rev ?? 'HEAD', project: values.project!, day: values.day ?? laDay(Math.floor(Date.now() / 1000)), ...(values.ledger ? { ledger: values.ledger } : {}), ...(values.since ? { since: values.since } : {}), ...(next ? { next } : {}), ...(record ? { record } : {}) });
    if (values.out !== undefined) {
      for (const [p, text] of r.files) {
        const to = path.join(path.resolve(values.out), p);
        mkdirSync(path.dirname(to), { recursive: true });
        writeFileSync(to, text);
      }
    }
    console.log(JSON.stringify({ project: values.project, stage: r.stage, since: r.since, ledger: r.ledger, files: [...r.files.keys()], records: r.records, voids: r.voids, written: values.out !== undefined }));
    return 0;
  } catch (e) {
    // the writing tool's exit codes for its client's failures (ledger/write/main.ts): 4, 5 and 3
    if (e instanceof PeerMismatch) {
      console.error(`ledger:rollback: ${e.message}`);
      return 4;
    }
    if (e instanceof AgentUnreachable) {
      console.error(`ledger:rollback: ${e.message}`);
      return e instanceof NoAnswer ? 5 : 3;
    }
    if (!(e instanceof RollbackError)) throw e;
    console.error(`ledger:rollback: ${e.message}`);
    return 3;
  }
}

if (isEntryPoint(import.meta.url)) {
  process.exitCode = await rollback(process.argv.slice(2));
}
