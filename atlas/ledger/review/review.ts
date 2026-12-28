// The periodic review of the ledger (koine/0.3/A05/T01 D4, inventory rows 57–64; ADR-0076 decisions 3,
// 8 and 10; koine's docs/governance/metadata.md, 宣称与证据键 and 导出、对账与重建). One command
// (`npm run -s ledger:review`, ledger/review/main.ts), which the workflow
// .github/workflows/ledger-review.yml runs every 6 hours and the pusher runs when `ledger` holds a new
// export, at most every 3 hours and beside its updates of the site (OD-D279 question 4). It reads a koine clone: main (its tree and first-parent history),
// the export branch `ledger` (its tree), and the remote's refs (their names and the commits they name); nothing else.
//
// 1. Chain and signatures (row 58): the branch loads as the export loads it (ledger/export/branch.ts),
//    then every event from seq 1 is verified as the export verifies it (ledger/export/verify.ts): the
//    chain, and the signature with the key of main's key directory atlas/ledger/keys/ whose range holds
//    its seq, so after a change of key the old events are verified with the old key.
// 2. The projection replayed (row 59; 设计定): every event's form is checked under main's ledger spec as
//    the server checks its stored events at its start (atlas/shared/ledger/validate.ts, with the chain
//    keys), then the events are replayed into the shared projection (atlas/shared/ledger/projection.ts,
//    the one the server, the agent and the export use) and its digest is given, as the rebuild gives
//    it. The snapshot files are not compared: T58's `next` comes from the numbers the agent handed out
//    and T56 from the plan the agent read when it wrote them, neither on main or the branch (the rebuild
//    compares the projection, never a snapshot, for the same reason).
// 3. The claims computed again on `reconciled_through` (row 60): from the import's commit (the commit
//    the ledger's first `ig-` or `ic-` event names, or `--since`) to HEAD.json's `reconciled_through`,
//    each commit's reconciler events computed again with `recompute` of ledger/reconcile/reconcile.ts
//    (the hourly self-check's function, D1 rows 14 and 15) and compared with those the export holds; the
//    start's carry is the reconciler's prime (`primeCarry`) with the closes the import holds at its
//    commit (`importAt`, DD-224), and the plan and findings views are the agent's
//    (ledger/reconcile/views.ts). The genesis events and the importer's claims are where it starts from:
//    they are applied as they are (README, Import). A difference is the error `ledger-reconcile-mismatch`,
//    the code `/quality` reads as 对账不符 (koine/0.3/A05/T02).
// 4. Every reference re-read (row 61): each `claim.confirm` and `record.merged` names a commit on main's
//    first-parent history and a record that is there at that commit; a reconciler's confirmation (`rc-`,
//    and the import's replay `im-`) is carried by that record's YAML head (its claims as if it were new:
//    the claimed checks among the head's, a count's numerators, a reopen's criteria within an entry of
//    the head, else the same values); an importer's claim (`ic-`) is only what no evidence key carries,
//    so its record is only found. Each genesis event's source `koine@<commit>:<path>:<line>` names a
//    commit of that history, a file there and lines it has.
// 5. Unexpected branches and tags (row 62; 设计定, DD-204, OD-D279 question 1): from the remote's refs
//    (`git ls-remote`), a branch is expected when it is main, ledger, a merge queue's temporary branch
//    for a pull request the refs list (`MERGE_QUEUE_BRANCH`, OD-D461) or its tip is the head of a pull
//    request (open, merged or closed: `refs/pull/<n>/head`); a tag when a checkpoint record of koine on
//    main (`kind: checkpoint`, `tag: koine@<name>` or `casxi-build@<name>`) names it. Each other one is
//    a warning; the run does not fail on it.
// 6. Moved tags (koine/0.4/A05/T01, 0.3's DD-238): the commit a tag names on the remote (an annotated tag's
//    by its `^{}` line, a lightweight one's its own) is the one its checkpoint record gives, `commit:
//    koine@<commit>` or `casxi-build@<commit>`, of which the record writes the first 7 digits or more. Of
//    a tag with several records (tagged again), the one merged last counts. A tag that names another commit
//    is a warning, like the refs of 5: someone has to look, but the ledger is not wrong by it, and a tag
//    made again reads so until its new record is merged. A record without `commit`, or with one of another
//    form, says nothing of the tag.
//
// Diagnostics (row 63) have the extractor's form (shared/model.ts Diagnostic), code `ledger-…`: the
// workflow logs them, and the pusher hands its run's to the extractor (`npm run sync -- --ledger-review
// <file>`), which puts them into the bundle and so on /quality. Without the export branch, or without a
// key on main (no directory, or keys.tsv with its header alone), every diagnostic is info and the run
// does not fail (row 64; ADR-0076 decision 10): nothing is registered. An error is a failed run, for
// which the project session registers a DD.

import { BUILD } from '../../extractor/lib/context.ts';
import type { TableSpec } from '../../extractor/lib/spec.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import type { Diagnostic, SourceRef } from '../../shared/model.ts';
import { BranchError, EVENTS_FILE, loadBranch } from '../export/branch.ts';
import { KEYS_DIR, parseKeyDirectory, type KeyDirectory } from '../export/keys.ts';
import { verifyRun } from '../export/verify.ts';
import { execWithin } from '../exec.ts';
import { importAt } from '../import/importer.ts';
import { tableSpecOf } from '../import/read.ts';
import { catFile, GitTree, listedBlobs } from '../import/tree.ts';
import { AddOrder } from '../plan.ts';
import { digestOf } from '../rebuild.ts';
import type { Held } from '../reconcile/decide.ts';
import { CliGit, GitReadError } from '../reconcile/git.ts';
import { primeCarry, recompute, TableReader } from '../reconcile/reconcile.ts';
import { readHead, readRecord, type Head } from '../reconcile/records.ts';
import { reconcileViews, type ReconcileViews } from '../reconcile/views.ts';
import { ledgerSpec } from '../spec-json.ts';

/** The diagnostic codes of the review. */
export const REVIEW_CODES = {
  noExport: 'ledger-review-no-export',
  noKey: 'ledger-review-no-key',
  spec: 'ledger-review-spec',
  keys: 'ledger-review-keys',
  branch: 'ledger-review-branch',
  chain: 'ledger-review-chain',
  signature: 'ledger-review-signature',
  form: 'ledger-review-form',
  /** The code koine/0.3/A05/T02's `/quality` reads as 对账不符. */
  mismatch: 'ledger-reconcile-mismatch',
  reread: 'ledger-review-reread',
  refs: 'ledger-review-refs',
  unexpectedRef: 'ledger-review-unexpected-ref',
  movedTag: 'ledger-review-moved-tag',
} as const;

/** One line of `git ls-remote`: a commit (or tag object) and its ref. */
export interface RemoteRef { sha: string; ref: string }

/** At most this many form problems are listed one by one; the rest are counted in one more. */
const FORM_LIMIT = 50;
const COMMIT = /^[0-9a-f]{40}$/;
/** An event id of the import (genesis `ig-`, the importer's claims `ic-`): the import's commit's first 12 hex digits. */
const IMPORT_COMMIT_ID = /^(?:ig|ic)-([0-9a-f]{12})-/;
/** A genesis event's source line (README, Ledger: lines `<a>`, `<a>-<b>` or `<a>–<b>`, the path without `:`). */
const SOURCE = /^([a-z][a-z0-9-]*)@([0-9a-f]{7,40}):([^:\s][^:]*):([1-9][0-9]*)(?:[-–]([1-9][0-9]*))?$/;
/** The repository keys that name koine (the table spec's 仓库键表: the old key and the new). */
const KOINE_KEYS = new Set([BUILD, 'koine']);
/** The commit of a checkpoint record (`commit`): the repository key and 7–40 hex digits. */
const RECORD_COMMIT = /^([a-z][a-z0-9-]*)@([0-9a-f]{7,40})$/;

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** git in the clone, asynchronously, with a time limit (../exec.ts); `ok`: the exit codes that are answers. */
export function gitIn(repo: string, args: string[], ok: number[] = [0], timeoutMs = 300_000): Promise<{ code: number; out: string }> {
  return new Promise((resolve, reject) => {
    execWithin(timeoutMs, 'git', ['-C', repo, ...args], {
      maxBuffer: 512 << 20, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }, (e, out) => {
      const code = e ? (typeof (e as { code?: unknown }).code === 'number' ? (e as { code: number }).code : -1) : 0;
      if (ok.includes(code)) resolve({ code, out });
      else reject(new Error(`git ${args[0]}: ${(e as Error).message}`));
    });
  });
}

/** The lines of `git ls-remote` output as refs. */
export function parseRemoteRefs(text: string): RemoteRef[] {
  const out: RemoteRef[] = [];
  for (const line of text.split('\n')) {
    const m = /^([0-9a-f]{40})\t(\S+)$/.exec(line.trimEnd());
    if (m) out.push({ sha: m[1], ref: m[2] });
  }
  return out;
}

/**
 * The name of the temporary branch a merge queue makes for a pull request into main (group 1: the
 * pull request's number). main merges through a queue (OD-D461), so while a pull request waits in it
 * such a branch exists, its tip a merge commit that is no pull request's head. The prefix
 * `gh-readonly-queue/<base>` is in GitHub's docs on managing a merge queue; the shape `pr-<n>-<sha>`
 * after it is observed, and item 4 of the trial run checks it. Only this shape, with
 * `refs/pull/<n>/head` among the refs, is taken for a queue's branch: another branch the deploy key
 * makes under the prefix is still listed (the residual risk of ADR-0076 decision 8).
 */
export const MERGE_QUEUE_BRANCH = /^gh-readonly-queue\/main\/pr-([0-9]+)-[0-9a-f]{40}$/;

/**
 * The branches and tags that are not expected (row 62): a branch other than main, ledger and a merge
 * queue's temporary branch for a pull request among the refs (`MERGE_QUEUE_BRANCH`) whose tip is no
 * pull request's head, a tag no checkpoint record names (`tags`). Peeled tag lines (`^{}`) and other
 * namespaces are not read.
 */
export function unexpectedRefs(refs: readonly RemoteRef[], tags: Pick<ReadonlySet<string>, 'has'>): RemoteRef[] {
  const heads = new Set(refs.filter(r => /^refs\/pull\/[0-9]+\/head$/.test(r.ref)).map(r => r.sha));
  const prs = new Set(refs.flatMap(r => /^refs\/pull\/([0-9]+)\/head$/.exec(r.ref)?.[1] ?? []));
  const queued = (name: string) => { const m = MERGE_QUEUE_BRANCH.exec(name); return m !== null && prs.has(m[1]); };
  const out: RemoteRef[] = [];
  for (const r of refs) {
    if (r.ref.startsWith('refs/heads/')) {
      const name = r.ref.slice('refs/heads/'.length);
      if (name !== 'main' && name !== 'ledger' && !queued(name) && !heads.has(r.sha)) out.push(r);
    } else if (r.ref.startsWith('refs/tags/') && !r.ref.endsWith('^{}')) {
      if (!tags.has(r.ref.slice('refs/tags/'.length))) out.push(r);
    }
  }
  return out;
}

/** What a tag's checkpoint record says: its path, and the commit it gives (7–40 hex digits), if it gives one of koine. */
export interface TagRecord { record: string; commit?: string }

/**
 * The remote's tags that name another commit than their checkpoint record gives (`tags`), each with that commit: an
 * annotated tag's its `^{}` line's, a lightweight one's its own.
 */
export function movedTags(refs: readonly RemoteRef[], tags: ReadonlyMap<string, TagRecord>): { name: string; at: string; record: string; commit: string }[] {
  const at = new Map(refs.map(r => [r.ref, r.sha]));
  return [...tags].flatMap(([name, { record, commit }]) => {
    const sha = at.get(`refs/tags/${name}^{}`) ?? at.get(`refs/tags/${name}`);
    return sha === undefined || commit === undefined || sha.startsWith(commit) ? [] : [{ name, at: sha, record, commit }];
  });
}

/**
 * The tags koine's checkpoint records on main name (`kind: checkpoint`, `tag: <koine key>@<name>`), each with its record,
 * of several the one merged last (by name within a merge); a record git does not read throws a GitReadError.
 */
export async function expectedTags(repo: string, main: string): Promise<Map<string, TagRecord>> {
  const tree = new GitTree(repo, main);
  const paths = [...new Set((await tree.grep('^kind:[[:space:]]*["\']?checkpoint["\']?[[:space:]]*$', ['progress/history'])).map(l => l.path))];
  const texts = await tree.readMany(paths);
  const byTag = new Map<string, TagRecord[]>();
  for (const [record, text] of texts) {
    const head = readHead(text);
    if (head?.kind !== 'checkpoint' || typeof head.tag !== 'string') continue;
    const at = head.tag.indexOf('@');
    if (at <= 0 || !KOINE_KEYS.has(head.tag.slice(0, at))) continue;
    const m = RECORD_COMMIT.exec(typeof head.commit === 'string' ? head.commit : '');
    const name = head.tag.slice(at + 1);
    byTag.set(name, [...(byTag.get(name) ?? []), { record, ...(m && KOINE_KEYS.has(m[1]) ? { commit: m[2] } : {}) }]);
  }
  const again = [...byTag.values()].filter(rs => rs.length > 1).flat().map(r => r.record);
  const ranks = again.length > 0 ? await new AddOrder(repo).at(main, again) : new Map<string, number>();
  // `…-v0.1.0.md` before `…-v0.1.0-retag.md`: the names are compared without their ending
  const stem = (r: TagRecord) => r.record.slice(0, -'.md'.length);
  const merged = (a: TagRecord, b: TagRecord) => (ranks.get(a.record) ?? -1) - (ranks.get(b.record) ?? -1) || (stem(a) < stem(b) ? -1 : 1);
  return new Map([...byTag].map(([name, rs]) => [name, rs.sort(merged).at(-1)!]));
}

const numerator = (v: string) => /^([0-9]+)\/[0-9]+$/.exec(v)?.[1] ?? v;

/**
 * Why a record's head does not carry a reconciler's confirmation of `subject` (undefined when it does;
 * row 61): its claims read as if the record were new (ledger/reconcile/records.ts), so a confirmation
 * of what an earlier merge of the record added is carried too.
 */
export function notCarried(spec: LedgerSpec, path: string, subject: string, payload: Record<string, unknown>, head: Head | undefined): string | undefined {
  if (!head) return 'the record has no YAML head there';
  const claim = String(payload.claim);
  const values = isObj(payload.values) ? payload.values : {};
  const r = readRecord(spec, path, head);
  if (claim === 'merged') {
    // A reopen (criteria_reopened, 由记录推出): each entry within one of the head's for the task.
    for (const e of Array.isArray(values.criteria_reopened) ? values.criteria_reopened : [undefined]) {
      if (!isObj(e)) return 'the confirmation carries no criteria_reopened entry';
      const want = strList(e.criteria);
      const rest = jcs({ ...e, criteria: [] });
      const found = r.reopen.some(x => x.task === subject && jcs({ ...x.entry, criteria: [] }) === rest && want.every(c => strList(x.entry.criteria).includes(c)));
      if (!found) return `its head's criteria_reopened has no entry of ${subject} with ${want.join(', ')}`;
    }
    return undefined;
  }
  // One claim at most, but for a finding a head names under two keys (a single record's absorbs and resolves).
  const claims = r.claims.filter(x => x.subject === subject && x.claim === claim);
  if (claims.length === 0) return `its head carries no ${claim} of ${subject}`;
  const c = claims[0];
  if (claim === 'checked') {
    for (const k of ['criteria_checked', 'criteria_others']) {
      const have = strList(c.values[k]);
      for (const x of strList(values[k])) if (!have.includes(x)) return `its head's ${k} lacks ${x}`;
    }
    return undefined;
  }
  if (claim === 'progress') {
    // Confirmed with the frozen denominator (decide.ts, L6): the numerators are compared.
    const have = isObj(c.values.criteria_progress) ? c.values.criteria_progress : {};
    for (const [k, v] of Object.entries(isObj(values.criteria_progress) ? values.criteria_progress : {})) {
      const h = Object.hasOwn(have, k) ? have[k] : undefined;
      if (typeof h !== 'string' || numerator(h) !== numerator(String(v))) return `its head's criteria_progress gives ${k} ${JSON.stringify(h ?? null)}, the confirmation ${JSON.stringify(v)}`;
    }
    return undefined;
  }
  // Each of a finding's claims is confirmed on its own: one of them alike carries it (DD-525).
  const given = claims.map(x => jcs(x.values));
  return given.includes(jcs(values)) ? undefined : `its head gives ${given.join(' and ')}, the confirmation ${jcs(values)}`;
}

/** Where an event is on the ledger branch: its events file and line. */
type Locate = (seq: number) => { path: string; line: number } | undefined;

/** HEAD.json of the branch, as far as the review reads it. */
interface HeadJson { reconciled_through?: unknown; exported_at?: unknown }

export interface ReviewOptions {
  /** The koine clone. */
  repo: string;
  /** main's commit (40 hex digits). */
  main: string;
  /** The export branch's commit; undefined when the branch does not exist. */
  ledger?: string;
  /** The remote's refs (`git ls-remote`); undefined: they could not be listed (an error). */
  refs?: readonly RemoteRef[];
  /** Why the refs could not be listed, when `refs` is undefined. */
  refsError?: string;
  /** The import's commit, when the ledger names none (`--since`). */
  since?: string;
  /** The new keys' effective day: the agent's, SPEC_GATE_FROM (the command gives it); undefined, every record is old (records.ts isOld). */
  effectiveDay?: string;
  /** The views the claims are computed with (default: reconcileViews on the clone, as the agent). */
  views?: (spec: LedgerSpec, table: TableSpec) => ReconcileViews;
  /** The closes the import holds at its commit (default: importAt there, as the mirror's first import). */
  held?: (start: string, spec: LedgerSpec, views: ReconcileViews) => Promise<Held[]>;
}

export interface ReviewResult {
  main: string;
  ledger: string | null;
  /** The exported head's seq (0 without the branch). */
  seq: number;
  reconciledThrough: string | number | null;
  /** The import's commit the claims were computed from. */
  start: string | null;
  /** The SHA-256 of the JCS text of the projection the events replay to. */
  digest: string | null;
  /** What was read: events, the commits computed again, the references re-read, the refs listed. */
  counts: { events: number; computed: number; confirmations: number; merged: number; genesis: number; refs: number; unexpected: number };
  /** Why every diagnostic is info (no export, no key), or null. */
  infoOnly: string | null;
  diagnostics: Diagnostic[];
}

const diag = (level: Diagnostic['level'], code: string, message: string, src?: SourceRef): Diagnostic => ({ level, code, message, ...(src ? { src } : {}) });

/** The closes the import holds at `start` (DD-224): importAt for the projects in 影子 or 已回退 there, as the mirror's first import. */
export async function importHeld(repo: string, start: string, spec: LedgerSpec, views: ReconcileViews, effectiveDay: string | undefined): Promise<Held[]> {
  const git = new CliGit(repo);
  const t = await new TableReader(git).on(start);
  const projects = (t.projects?.() ?? []).filter(p => t.effectivity(p) === '影子' || t.effectivity(p) === '已回退');
  if (projects.length === 0) return [];
  const r = await importAt({ spec, tree: new GitTree(repo, start), git, projects, planAt: views.planAt, planReady: views.planReady, effectiveDay: () => effectiveDay });
  if (r.hold) throw new Error(`the import at ${start.slice(0, 8)} cannot be computed again (${r.hold.code}: ${r.hold.reason})`);
  return r.held;
}

/** The review of the ledger at `main` and `ledger` of a clone; see the head of this module. */
export async function review(o: ReviewOptions): Promise<ReviewResult> {
  const { repo, main } = o;
  const out: ReviewResult = {
    main, ledger: o.ledger ?? null, seq: 0, reconciledThrough: null, start: null, digest: null,
    counts: { events: 0, computed: 0, confirmations: 0, merged: 0, genesis: 0, refs: 0, unexpected: 0 }, infoOnly: null, diagnostics: [],
  };
  const d = out.diagnostics;
  const at8 = main.slice(0, 8);
  const show = async (commit: string, path: string) => {
    const r = await gitIn(repo, ['show', '--no-textconv', `${commit}:${path}`], [0, 128]);
    return r.code === 0 ? r.out : undefined;
  };

  // main's ledger spec and key directory.
  let table: TableSpec | undefined;
  let spec: LedgerSpec | undefined;
  try {
    const metadata = await show(main, 'docs/governance/metadata.md');
    if (metadata === undefined) throw new Error('docs/governance/metadata.md is not there');
    table = tableSpecOf(metadata, main);
    spec = ledgerSpec(table);
  } catch (e) {
    d.push(diag('error', REVIEW_CODES.spec, `the ledger spec of main ${at8} cannot be built: ${(e as Error).message}`));
  }
  let keys: KeyDirectory | undefined;
  let noKey: string | undefined;
  const names = (await gitIn(repo, ['ls-tree', '--name-only', '-z', main, `${KEYS_DIR}/`])).out.split('\0').filter(Boolean);
  if (names.length === 0) noKey = `${KEYS_DIR} is not on main ${at8}`;
  else {
    try {
      const files = new Map<string, string>();
      for (const n of names) files.set(n.slice(KEYS_DIR.length + 1), (await show(main, n)) ?? '');
      keys = parseKeyDirectory(files);
      if (keys.ranges.length === 0) noKey = `${KEYS_DIR} on main ${at8} holds no key`;
    } catch (e) {
      keys = undefined;
      d.push(diag('error', REVIEW_CODES.keys, `${KEYS_DIR} on main ${at8} does not load: ${(e as Error).message}`));
    }
  }

  if (o.ledger === undefined) {
    out.infoOnly = 'the export branch ledger does not exist';
    d.push(diag('info', REVIEW_CODES.noExport, `${out.infoOnly}: nothing to review (ADR-0076 decision 10)`));
  } else if (noKey) {
    out.infoOnly = noKey;
    d.push(diag('info', REVIEW_CODES.noKey, `${noKey}: the signatures cannot be verified, and the review reports info only (ADR-0076 decision 10)`));
  }

  if (o.ledger !== undefined && spec && table) {
    const tip = o.ledger;
    const branch = await readBranch(repo, tip, d);
    if (branch) {
      const { events, locate } = branch;
      out.seq = events.at(-1)?.seq ?? 0;
      out.counts.events = events.length;
      const where = (seq: number): SourceRef | undefined => {
        const l = locate(seq);
        return l ? { repo: BUILD, path: l.path, sha: tip, line: l.line } : undefined;
      };
      // 1. Chain and signatures (row 58).
      if (keys && !noKey) {
        const v = verifyRun(events, { seq: 0, hash: ZERO_HASH }, keys, spec);
        if (v.failure) {
          const code = v.failure.code === 'chain' ? REVIEW_CODES.chain : REVIEW_CODES.signature;
          d.push(diag('error', code, `${v.failure.reason}; the ${events.length - v.valid.length} event(s) from seq ${v.failure.seq} on are not verified`, where(v.failure.seq)));
        }
      }
      // 2. The projection replayed (row 59).
      let forms = 0;
      for (const ev of events) {
        const r = validateEvent(spec, ev, true);
        if (!r) continue;
        if (++forms <= FORM_LIMIT) d.push(diag('error', REVIEW_CODES.form, `event ${ev.seq}: ${r.error} (the server refuses it at its start, status ${r.status})`, where(ev.seq)));
      }
      if (forms > FORM_LIMIT) d.push(diag('error', REVIEW_CODES.form, `${forms - FORM_LIMIT} more event(s) whose form main's ledger spec refuses`));
      out.digest = digestOf(replay(spec, events));
      // 3. The claims computed again on reconciled_through (row 60).
      const fp = (await gitIn(repo, ['rev-list', '--first-parent', '--reverse', main])).out.split('\n').filter(Boolean);
      const views = (o.views ?? ((s, t) => reconcileViews(repo, () => s, () => t)))(spec, table);
      await recomputeCheck({ o, spec, views, events, head: branch.head, fp, out });
      // 4. Every reference re-read (row 61).
      await rereadCheck({ repo, spec, events, fp, where, out });
    }
  }

  // 5. Unexpected branches and tags (row 62).
  if (o.refs === undefined) {
    d.push(diag('error', REVIEW_CODES.refs, `the remote's branches and tags cannot be listed: ${o.refsError ?? 'not given'}`));
  } else {
    out.counts.refs = o.refs.length;
    // A checkpoint record git does not read may name any of the tags: none is told unexpected (koine/0.3/A05/T09 D3).
    let tags: Map<string, TagRecord> | undefined;
    try {
      tags = await expectedTags(repo, main);
    } catch (e) {
      if (!(e instanceof GitReadError)) throw e;
      d.push(diag('error', REVIEW_CODES.refs, `the checkpoint records of koine on main ${at8} cannot be read, so no tag is judged: ${e.message}`));
    }
    const bad = unexpectedRefs(tags ? o.refs : o.refs.filter(r => !r.ref.startsWith('refs/tags/')), tags ?? new Map());
    out.counts.unexpected = bad.length;
    for (const r of bad) {
      const tag = r.ref.startsWith('refs/tags/');
      d.push(diag('warning', REVIEW_CODES.unexpectedRef, tag
        ? `the tag ${r.ref.slice('refs/tags/'.length)} (${r.sha.slice(0, 8)}) is named by no checkpoint record of koine on main ${at8}`
        : `the branch ${r.ref.slice('refs/heads/'.length)} (${r.sha.slice(0, 8)}) is neither main nor ledger, and its tip is no pull request's head`));
    }
    // 6. Moved tags (DD-238).
    for (const t of movedTags(o.refs, tags ?? new Map())) {
      d.push(diag('warning', REVIEW_CODES.movedTag, `the tag ${t.name} names ${t.at.slice(0, 8)} on the remote, not the commit ${t.commit} its checkpoint record gives`, { repo: BUILD, path: t.record, sha: main }));
    }
  }

  // Row 64: without the export or a key, info only.
  if (out.infoOnly) for (const x of d) x.level = 'info';
  return out;
}

/** The export branch at `tip` as the export loads it, with where each event is; a branch that does not load, or whose files git does not read, is an error. */
async function readBranch(repo: string, tip: string, d: Diagnostic[]): Promise<{ events: LedgerEvent[]; head: HeadJson; locate: Locate } | undefined> {
  const entries = new Map<string, { mode: string; type: string; id: string }>();
  for (const entry of (await gitIn(repo, ['ls-tree', '-r', '-z', '--full-tree', tip])).out.split('\0')) {
    const tab = entry.indexOf('\t');
    if (tab === -1) continue;
    const [mode, type, id] = entry.slice(0, tab).split(' ');
    entries.set(entry.slice(tab + 1), { mode, type, id });
  }
  let blobs: Map<string, string>;
  try {
    blobs = await listedBlobs(repo, tip, [...entries].filter(([, e]) => e.type === 'blob').map(([path, e]) => ({ path, blob: e.id })));
  } catch (e) {
    if (!(e instanceof GitReadError)) throw e;
    d.push(diag('error', REVIEW_CODES.branch, `the export branch ledger ${tip.slice(0, 8)} cannot be read: ${e.message}`));
    return undefined;
  }
  const text = (path: string) => {
    const e = entries.get(path);
    return e ? blobs.get(e.id) : undefined;
  };
  let events: LedgerEvent[];
  try {
    events = (await loadBranch({ entries: async () => entries, read: async (_c, path) => text(path) }, tip)).events;
  } catch (e) {
    if (!(e instanceof BranchError)) throw e;
    d.push(diag('error', REVIEW_CODES.branch, `the export branch ledger ${tip.slice(0, 8)} does not load: ${e.message}`));
    return undefined;
  }
  const at = new Map<number, { path: string; line: number }>();
  for (const path of [...entries.keys()].filter(p => EVENTS_FILE.test(p)).sort()) {
    (text(path) ?? '').split('\n').forEach((line, i) => {
      if (line === '') return;
      const seq = (JSON.parse(line) as { seq?: unknown }).seq;
      if (typeof seq === 'number') at.set(seq, { path, line: i + 1 });
    });
  }
  let head: HeadJson = {};
  try {
    const h = JSON.parse(text('HEAD.json') ?? '{}') as unknown;
    if (isObj(h)) head = h;
  } catch {
    // loadBranch has refused a HEAD.json that is not JSON
  }
  return { events, head, locate: seq => at.get(seq) };
}

/** Row 60: the reconciler's events computed again from the import's commit to reconciled_through. */
async function recomputeCheck(x: { o: ReviewOptions; spec: LedgerSpec; views: ReconcileViews; events: readonly LedgerEvent[]; head: HeadJson; fp: readonly string[]; out: ReviewResult }): Promise<void> {
  const { o, spec, views, events, fp, out } = x;
  const d = out.diagnostics;
  const mismatch = (message: string) => d.push(diag('error', REVIEW_CODES.mismatch, message));
  const rt = x.head.reconciled_through;
  out.reconciledThrough = typeof rt === 'string' || typeof rt === 'number' ? rt : null;
  if (rt === 0) return; // the reconciler has not started (or its lost state is not rebuilt yet): nothing to compute
  if (typeof rt !== 'string' || !COMMIT.test(rt)) return void mismatch(`HEAD.json's reconciled_through is ${JSON.stringify(rt ?? null)}, neither 0 nor a commit`);
  const index = new Map(fp.map((c, i) => [c, i]));
  if (!index.has(rt)) return void mismatch(`HEAD.json's reconciled_through ${rt.slice(0, 8)} is not on main's first-parent history (main ${o.main.slice(0, 8)}): main was rewritten, or the export names another history`);
  let start = o.since;
  if (start === undefined) {
    const first = events.find(e => IMPORT_COMMIT_ID.test(String(e.id ?? '')));
    const c12 = first ? IMPORT_COMMIT_ID.exec(String(first.id))![1] : undefined;
    start = c12 === undefined ? undefined : fp.find(c => c.startsWith(c12));
    if (start === undefined) {
      return void mismatch(c12 === undefined
        ? `HEAD.json's reconciled_through is ${rt.slice(0, 8)}, but the ledger holds no event of the import (ig-, ic-) to compute the claims from`
        : `the import's commit ${c12} (event ${first!.seq}) is not on main's first-parent history`);
    }
  }
  if (!index.has(start)) return void mismatch(`the import's commit ${start.slice(0, 8)} is not on main's first-parent history`);
  out.start = start;
  if (index.get(start)! > index.get(rt)!) return void mismatch(`HEAD.json's reconciled_through ${rt.slice(0, 8)} comes before the import's commit ${start.slice(0, 8)}`);
  if (start === rt) return;
  const git = new CliGit(o.repo);
  const effectiveDay = o.effectiveDay;
  let problems: string[];
  try {
    const base = await primeCarry(spec, git, start, effectiveDay);
    base.held = [...base.held, ...(await (o.held ?? ((s, sp, v) => importHeld(o.repo, s, sp, v, effectiveDay)))(start, spec, views))];
    problems = await recompute({ spec, git, events, planAt: views.planAt, planReady: views.planReady, findingsAt: views.findingsAt, effectiveDay, start, through: rt, base, tables: new TableReader(git) });
  } catch (e) {
    return void mismatch(`the claims cannot be computed again from ${start.slice(0, 8)} to ${rt.slice(0, 8)}: ${(e as Error).message}`);
  }
  out.counts.computed = index.get(rt)! - index.get(start)!;
  for (const p of problems) mismatch(`computed again from the import's commit ${start.slice(0, 8)} to reconciled_through ${rt.slice(0, 8)}: ${p}`);
}

/** Row 61: the commits and paths the confirmations, the merged records and the genesis events name, re-read on main. */
async function rereadCheck(x: { repo: string; spec: LedgerSpec; events: readonly LedgerEvent[]; fp: readonly string[]; where: (seq: number) => SourceRef | undefined; out: ReviewResult }): Promise<void> {
  const { spec, fp, out } = x;
  const d = out.diagnostics;
  const onMain = new Set(fp);
  // Listed in seq order once all are read.
  const found: { seq: number; d: Diagnostic }[] = [];
  const fail = (ev: LedgerEvent, message: string) => found.push({ seq: ev.seq, d: diag('error', REVIEW_CODES.reread, `event ${ev.seq} (${ev.type} ${ev.subject}): ${message}`, x.where(ev.seq)) });
  interface Need { ev: LedgerEvent; commit: string; path: string; kind: 'confirm' | 'merged' | 'genesis'; lines?: [number, number] }
  const needs: Need[] = [];
  for (const ev of x.events) {
    const p = isObj(ev.payload) ? ev.payload : {};
    if (ev.type === 'claim.confirm' || ev.type === 'record.merged') {
      const commit = p.commit;
      const path = ev.type === 'record.merged' ? ev.subject : p.record;
      if (typeof commit !== 'string' || !COMMIT.test(commit) || typeof path !== 'string' || path === '') {
        fail(ev, `names no merge commit and record (commit ${JSON.stringify(commit ?? null)}, record ${JSON.stringify(path ?? null)})`);
        continue;
      }
      if (!onMain.has(commit)) {
        fail(ev, `its commit ${commit.slice(0, 8)} is not on main's first-parent history`);
        continue;
      }
      needs.push({ ev, commit, path, kind: ev.type === 'claim.confirm' ? 'confirm' : 'merged' });
      if (ev.type === 'claim.confirm') out.counts.confirmations++;
      else out.counts.merged++;
    } else if (ev.type === 'genesis') {
      out.counts.genesis++;
      const m = SOURCE.exec(typeof p.source === 'string' ? p.source : '');
      if (!m) {
        fail(ev, `its source ${JSON.stringify(p.source ?? null)} is not <repository>@<commit>:<path>:<line>`);
        continue;
      }
      if (!KOINE_KEYS.has(m[1])) {
        fail(ev, `its source ${String(p.source)} is not in koine`);
        continue;
      }
      const found = fp.filter(c => c.startsWith(m[2]));
      if (found.length !== 1) {
        fail(ev, `its source's commit ${m[2]} is ${found.length === 0 ? 'not on' : 'ambiguous in'} main's first-parent history`);
        continue;
      }
      const a = Number(m[4]), b = m[5] === undefined ? a : Number(m[5]);
      needs.push({ ev, commit: found[0], path: m[3], kind: 'genesis', lines: [Math.min(a, b), Math.max(a, b)] });
    }
  }
  const names = [...new Set(needs.map(n => `${n.commit}:${n.path}`))];
  const texts = await catFile(x.repo, names, 600_000);
  for (const n of needs) {
    const text = texts.get(`${n.commit}:${n.path}`);
    if (text === undefined) {
      fail(n.ev, `${n.path} is not there at ${n.commit.slice(0, 8)}`);
      continue;
    }
    if (n.kind === 'genesis') {
      const lines = text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
      if (n.lines![1] > lines) fail(n.ev, `${n.path} has ${lines} line(s) at ${n.commit.slice(0, 8)}, not line ${n.lines![1]}`);
      continue;
    }
    // A reconciler's confirmation (its own, and the import's replay) is carried by the record's head; an importer's claim is what no key carries.
    if (n.kind === 'confirm' && n.ev.source === 'reconciler') {
      const why = notCarried(spec, n.path, n.ev.subject, n.ev.payload, readHead(text));
      if (why) fail(n.ev, `${n.path} at ${n.commit.slice(0, 8)} does not carry it: ${why}`);
    }
  }
  d.push(...found.sort((a, b) => a.seq - b.seq).map(f => f.d));
}
