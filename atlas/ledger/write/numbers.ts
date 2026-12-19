// The writing tool's numbers beside the lease (koine/0.3/A03/T01 D1, inventory no 19 and 21–24):
//
// - `fill`: a record an agent drafts holds placeholders `{{<prefix>:<label>}}` (one label, one number,
//   however often it is written); the project session fills them before committing, each label with
//   a number taken from the project's lease (no 19).
// - `id verify`: before merging, the numbers a branch uses for the first time (on the lines it adds
//   under progress/, plans/ and docs/, and its new ADR files) that main now holds too, or new ADR files
//   whose number is taken on main or leaves a number free before it (numbers are consecutive; the first
//   to merge takes the next). The two precedents: OD-D54 drafted, then taken first by another branch,
//   became OD-D55 (koine@1c3cdc93:progress/history/koine/2026-11-24-a01-t03-start.md:164); ADR 0038
//   drafted, with 0037 still free on main at merge, became 0037
//   (koine@1c3cdc93:docs/decisions/0037-kalyx-term-core-extension-and-algebraic-numbers.md:17).
// - `pending`: read only, for checking and for the pull request's body: what the records a branch (or
//   a pull request) adds or changes claim, the claims of them the ledger holds proposed and not yet
//   confirmed or rejected, where the two differ (koine/0.3/A03/T00 no 27), and the numbers new on it (no 24).
//
// The numbers are read as the CI step 台账引用 reads them (ci/ledger-refs.ts numberTokens and
// numbersInGit), so the tool and the step agree on what a number is and where it counts.

import { leasedPrefixes, numbersInGit, numberTokens, NUMBER_DIRS, type NumberToken } from '../../ci/ledger-refs.ts';
import type { GitRepo } from '../../extractor/lib/git.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { groupOfEvent, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { readHead, readRecord, type ClaimDraft } from '../reconcile/records.ts';

/** A placeholder `{{<prefix>:<label>}}` of a prefix the ledger leases. */
const PLACEHOLDER = /\{\{([A-Z][A-Z-]*):([A-Za-z0-9._-]+)\}\}/g;

export interface Placeholder { prefix: string; label: string; files: string[]; count: number }

/** The placeholders of the files' texts, in first-seen order (one per prefix and label). */
export function placeholders(spec: LedgerSpec, texts: ReadonlyMap<string, string>): Placeholder[] | Error {
  const out = new Map<string, Placeholder>();
  for (const [file, text] of texts) {
    for (const m of text.matchAll(PLACEHOLDER)) {
      if (!Object.hasOwn(spec.leaseSizes, m[1])) return new Error(`${file}: ${m[0]}: ${m[1]} is not a prefix the ledger leases`);
      const key = `${m[1]}:${m[2]}`;
      const p = out.get(key) ?? { prefix: m[1], label: m[2], files: [], count: 0 };
      if (!p.files.includes(file)) p.files.push(file);
      p.count++;
      out.set(key, p);
    }
  }
  return [...out.values()];
}

/** The texts with each placeholder replaced by its label's number (`numbers`: `<prefix>:<label>` → number). */
export function filled(texts: ReadonlyMap<string, string>, numbers: ReadonlyMap<string, string>): Map<string, string> {
  return new Map([...texts].map(([f, t]) => [f, t.replace(PLACEHOLDER, (all, prefix: string, label: string) => numbers.get(`${prefix}:${label}`) ?? all)]));
}

const DECISION_FILE = /^docs\/decisions\/([0-9]{4})-[^/]+\.md$/;
const pad4 = (n: number) => String(n).padStart(4, '0');

export interface NewNumber { token: string; prefix: string; n: number; path: string; line: number }
export interface Collision { token: string; path: string; line: number; message: string }

/** The numbers `rev` uses first since it left `base` (merge base `from`): each once, at its first added line. */
export async function newNumbers(git: GitRepo, spec: LedgerSpec, from: string, rev: string): Promise<NewNumber[]> {
  const { prefixes } = leasedPrefixes(spec);
  const diff = await git.lineDiff(from, rev);
  const seen = new Map<string, NewNumber>();
  for (const f of diff.files) {
    if (!NUMBER_DIRS.some(d => f.path.startsWith(`${d}/`))) continue;
    for (const a of f.added) {
      for (const t of numberTokens(a.text, prefixes, true)) if (!seen.has(t.token)) seen.set(t.token, { ...t, path: f.path, line: a.line });
    }
  }
  const before = await numbersInGit(git, from, [...seen.keys()], prefixes, true);
  return [...seen.values()].filter(x => !before.has(x.token));
}

/** The ADR numbers of docs/decisions/ at a commit. */
async function adrFiles(git: GitRepo, commit: string): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  for (const p of ((await git.tryRun(['ls-tree', '--name-only', '-z', commit, 'docs/decisions/'])) ?? '').split('\0')) {
    const m = DECISION_FILE.exec(p);
    if (m) out.set(Number(m[1]), p);
  }
  return out;
}

/** The first line under NUMBER_DIRS at `commit` that holds `t` as numberTokens reads it. */
async function firstAt(git: GitRepo, commit: string, t: NumberToken, prefixes: readonly string[]): Promise<string | undefined> {
  const out = (await git.tryRun(['grep', '--no-color', '-n', '-I', '-F', '-e', t.token, commit, '--', ...NUMBER_DIRS])) ?? '';
  for (const line of out.split('\n')) {
    const m = /^[^:]+:([^:]+):([0-9]+):(.*)$/.exec(line);
    if (m && numberTokens(m[3], prefixes, true).some(x => x.token === t.token)) return `${m[1]}:${m[2]}`;
  }
  return undefined;
}

/** The highest number of `prefix` under NUMBER_DIRS at `commit` (0 when none). */
async function highest(git: GitRepo, commit: string, prefix: string, prefixes: readonly string[]): Promise<number> {
  const probe = prefix.startsWith('OD-') ? prefix : `${prefix}-`;
  const out = (await git.tryRun(['grep', '--no-color', '-h', '-I', '-F', '-e', probe, commit, '--', ...NUMBER_DIRS])) ?? '';
  let max = 0;
  for (const line of out.split('\n')) for (const t of numberTokens(line, prefixes, true)) if (t.prefix === prefix && t.n > max) max = t.n;
  return max;
}

/**
 * `id verify`: the numbers `rev` uses first that collide with `base` (main) now. A finding or decision
 * number new on the branch that main holds since the branch left it is taken: the next free one on
 * main is named. A new ADR file's number is taken when main has that file, and leaves a gap when an
 * earlier number is still free on main (the precedent 0038 → 0037).
 */
export async function verifyNumbers(git: GitRepo, spec: LedgerSpec, rev: string, base: string): Promise<{ from: string; fresh: NewNumber[]; collisions: Collision[] }> {
  const from = (await git.run(['merge-base', base, rev])).trim();
  const { prefixes } = leasedPrefixes(spec);
  const fresh = await newNumbers(git, spec, from, rev);
  const collisions: Collision[] = [];
  const onBase = await numbersInGit(git, base, fresh.map(x => x.token), prefixes, true);
  const next = new Map<string, number>();
  for (const x of fresh) {
    if (!onBase.has(x.token)) continue;
    const at = await firstAt(git, base, x, prefixes);
    if (!next.has(x.prefix)) {
      const own = fresh.filter(y => y.prefix === x.prefix && !onBase.has(y.token)).map(y => y.n);
      next.set(x.prefix, Math.max(await highest(git, base, x.prefix, prefixes), ...own) + 1);
    }
    const free = x.prefix === 'ADR' ? `ADR-${pad4(next.get(x.prefix)!)}` : x.prefix.startsWith('OD-') ? `${x.prefix}${next.get(x.prefix)}` : `${x.prefix}-${next.get(x.prefix)}`;
    next.set(x.prefix, next.get(x.prefix)! + 1);
    collisions.push({ token: x.token, path: x.path, line: x.line, message: `${x.token} is new here and on ${base} since the branch left it${at ? ` (${at})` : ''}: take ${free}` });
  }
  // New ADR files (numbers are consecutive in docs/decisions/; the first to merge takes the next).
  const was = await adrFiles(git, from);
  const now = await adrFiles(git, base);
  const mine = [...(await adrFiles(git, rev))].filter(([n]) => !was.has(n)).sort(([a], [b]) => a - b);
  let expect = Math.max(0, ...now.keys()) + 1;
  for (const [n, p] of mine) {
    if (now.has(n)) collisions.push({ token: `ADR-${pad4(n)}`, path: p, line: 1, message: `ADR-${pad4(n)} is on ${base} already (${now.get(n)}): take ADR-${pad4(expect)}` });
    else if (n > expect) collisions.push({ token: `ADR-${pad4(n)}`, path: p, line: 1, message: `ADR-${pad4(n)} leaves ADR-${pad4(expect)} free on ${base} (consecutive numbers; the first to merge takes the next): take ADR-${pad4(expect)}` });
    expect = Math.max(expect, n) + 1;
  }
  return { from, fresh, collisions };
}

/** A claim the ledger holds proposed, not yet confirmed or rejected: its group (a shadow trial's is for comparison) and values. */
export interface Proposed { subject: string; claim: string; seq: number; group: string; values: Record<string, unknown> }

export interface RecordClaims { path: string; claims: ClaimDraft[]; proposed: Omit<Proposed, 'values'>[]; mismatches: string[] }

/** The claims of `record` the ledger holds proposed (in either group), the latest of each subject and claim. */
export function proposedFor(spec: LedgerSpec, events: readonly LedgerEvent[], record: string): Proposed[] {
  const open = new Map<string, Proposed>();
  for (const ev of events) {
    if (!ev.type.startsWith('claim.') || String(ev.payload.record) !== record) continue;
    const group = groupOfEvent(spec, ev);
    const k = `${group}\u0000${ev.subject}\u0000${String(ev.payload.claim)}`;
    const values = ev.payload.values !== null && typeof ev.payload.values === 'object' ? (ev.payload.values as Record<string, unknown>) : {};
    if (ev.type === 'claim.propose') open.set(k, { subject: ev.subject, claim: String(ev.payload.claim), seq: ev.seq, group, values });
    else open.delete(k);
  }
  return [...open.values()];
}

/**
 * Where a record and the claims proposed for it differ (koine/0.3/A03/T00 inventory no 27): a proposed claim the record no
 * longer carries, or carries with other values (compared as the reconciler compares them, JCS). At the merge the
 * reconciler rejects the proposed one and confirms what the record carries (以记录为准); said, not silent.
 */
export function claimMismatches(claims: readonly ClaimDraft[], proposed: readonly Proposed[]): string[] {
  const out: string[] = [];
  for (const p of proposed) {
    const c = claims.find(x => x.subject === p.subject && x.claim === p.claim);
    const shadow = p.group === 'shadow' ? ' (shadow)' : '';
    if (!c) out.push(`${p.claim} ${p.subject} is proposed${shadow} (seq ${p.seq}) and the record no longer carries it: the reconciler rejects it at the merge`);
    else if (jcs(c.values) !== jcs(p.values)) out.push(`${p.claim} ${p.subject} is proposed${shadow} (seq ${p.seq}) as ${JSON.stringify(p.values)}, the record carries ${JSON.stringify(c.values)}: the reconciler rejects the proposed one and confirms the record's (以记录为准)`);
  }
  return out;
}

/**
 * `pending`: per record `rev` adds or changes (progress/history/), what it claims as the reconciler
 * reads it at a merge (ledger/reconcile/records.ts readRecord, against the record at the merge base),
 * the claims of it the ledger holds proposed, not yet confirmed or rejected (in either group: a
 * shadow trial's for comparison), and where the two differ (claimMismatches).
 */
export async function pendingClaims(git: GitRepo, spec: LedgerSpec, from: string, rev: string, events: readonly LedgerEvent[]): Promise<RecordClaims[]> {
  const out: RecordClaims[] = [];
  const changed = (await git.run(['diff', '--name-only', '--diff-filter=AM', '-z', from, rev, '--', 'progress/history/'])).split('\0').filter(p => p.endsWith('.md')).sort();
  for (const path of changed) {
    const head = readHead(await git.tryRun(['show', `${rev}:${path}`])) ?? {};
    const before = readHead(await git.tryRun(['show', `${from}:${path}`]));
    const r = readRecord(spec, path, head, before);
    const proposed = proposedFor(spec, events, path);
    out.push({ path, claims: r.claims, proposed: proposed.map(({ values: _v, ...p }) => p), mismatches: claimMismatches(r.claims, proposed) });
  }
  return out;
}
