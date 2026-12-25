// The extractor's diagnostics of the ledger group of /quality (shared/ledger-quality.ts; koine/0.3/A05/T02 D3,
// inventory no 41–45). All are info: they report the ledger's state, they do not judge the commit read, and a
// run with no switched project gives none.
// - `ledger-claim-rejected`: each claim of a switched project the reconciler rejected (`claim.reject`), at its
//   line in the events file of the `ledger` branch.
// - `ledger-claim-stale`: a claim pending CLAIM_STALE_DAYS days or longer: rejected that late because its pull
//   request was closed without merging (the reconciler's reason, read with shared/ledger/reasons.ts, the one
//   place both sides take its wording from; koine/0.3/A05/T01 D1), or still pending that long at the export
//   time (HEAD.json `exported_at`). The second kind says its pull request may still be open: the extractor does
//   not read GitHub, and the reconciler rejects the claim once it reads the close (design decision of the PR).
// - `ledger-export-lag`: the export is reconciled through a main commit (HEAD.json `reconciled_through`) that is
//   neither the one read nor after it: the claims of the later merges may still read pending.
// - `ledger-shadow-diff`: each difference of the daily shadow report the run is given (ATLAS_SHADOW_REPORT; the
//   report of koine/0.3/A05/T02 D4, whose format ShadowReport is).
// - `ledger-pr-unlinked`: a koine PR merged on main after a switched project's cutover (the `cutover` event's
//   commit) that adds or changes a record of that project, whose merge commit no claim confirms and no
//   `record.merged` names.

import type { Diagnostic, Entity, PullRequest, SourceRef, Timeline } from '../shared/model.ts';
import { CLAIM_STALE_DAYS } from '../shared/ledger-quality.ts';
import { isClosedWithoutMerge } from '../shared/ledger/reasons.ts';
import { diag, sourceRef } from './lib/context.ts';
import { seqLine, type LedgerClaim, type LedgerView } from './lib/ledger-view.ts';

const DAY_MS = 24 * 3600 * 1000;
const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY_MS;

/** Where an exported seq is on the `ledger` branch. */
function seqSrc(view: LedgerView, repo: string, seq: number): SourceRef | undefined {
  const at = seqLine(view.files, seq);
  return at && view.sha ? sourceRef(repo, view.sha, at.file, at.line) : undefined;
}

const what = (c: LedgerClaim) => `the ${c.claim} claim of ${c.subject}${c.criteria.length ? ` (${c.criteria.join('、')})` : ''} in ${c.record || 'no record'}`;

/** `ledger-claim-rejected` and `ledger-claim-stale` from the view's claims. */
export function claimDiagnostics(view: LedgerView, repo: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  const open = new Map<string, LedgerClaim>();
  const key = (c: LedgerClaim) => `${c.subject}\0${c.claim}\0${c.record}`;
  const stale = (since: LedgerClaim, until: string) => days(since.at, until) >= CLAIM_STALE_DAYS;
  for (const c of view.claims) {
    const proposed = open.get(key(c));
    if (c.verb === 'propose') {
      open.set(key(c), c);
      continue;
    }
    open.delete(key(c));
    if (c.verb !== 'reject') continue;
    const src = seqSrc(view, repo, c.seq);
    out.push(diag('info', 'ledger-claim-rejected', `台账#${c.seq}: ${what(c)} was rejected: ${c.reason ?? 'no reason'}`, src));
    if (proposed && isClosedWithoutMerge(c.reason) && stale(proposed, c.at)) {
      out.push(diag('info', 'ledger-claim-stale', `台账#${proposed.seq}: ${what(proposed)} was pending ${Math.floor(days(proposed.at, c.at))} days until its pull request was closed without merging (台账#${c.seq})`, src));
    }
  }
  const now = view.head?.exportedAt;
  if (now) {
    for (const c of open.values()) {
      if (!stale(c, now)) continue;
      out.push(diag('info', 'ledger-claim-stale', `台账#${c.seq}: ${what(c)} has been pending ${Math.floor(days(c.at, now))} days at the export (${now}); its pull request may still be open (the reconciler rejects the claim once it reads a close)`, seqSrc(view, repo, c.seq)));
    }
  }
  return out;
}

/**
 * `ledger-export-lag`: `head` is the main commit the run stands on: a working tree's first-parent base on its branch,
 * else the first parent of the commit read (a pull request's test merge commit is never reconciled, and on main the
 * newest merge is not yet; review 1 L6). Under a merge queue's merge commit (OD-D461) that first parent is main's head
 * or the entry ahead of it in the queue; the latter is not on main yet, so it gives the info as well. `isAncestor(a, b)`
 * whether a is b or an ancestor of it.
 */
export async function lagDiagnostic(view: LedgerView, repo: string, head: string, isAncestor: (a: string, b: string) => Promise<boolean>): Promise<Diagnostic[]> {
  const through = view.head?.reconciledThrough;
  if (!through || !/^[0-9a-f]{40}$/.test(through) || await isAncestor(head, through)) return [];
  return [diag('info', 'ledger-export-lag', `the export is reconciled through ${through.slice(0, 8)} (HEAD.json at ${view.sha?.slice(0, 8)}), not through ${head.slice(0, 8)}, the main commit the run stands on: claims of the later merges may still read pending`, view.sha ? sourceRef(repo, view.sha, 'HEAD.json') : undefined)];
}

/** The daily report of the shadow comparison (koine/0.3/A05/T02 D4): one JSON object. */
export interface ShadowReport {
  schema: 1;
  /** The day it covers (America/Los_Angeles) and the main and `ledger` commits it compared. */
  day: string;
  commit: string;
  ledger: string;
  /** The compared projects and their stages, and those left out with why; a report before koine/0.4/A05/T01 (0.3's DD-497) has neither. */
  compared?: Record<string, string>;
  skipped?: { project: string; reason: string }[];
  /** Each difference: the project, what differs (an entity, an edge or a 下一步 item), its id and the two sides' values. */
  differences: { project: string; kind: 'entity' | 'edge' | 'next'; id: string; page: string; export: string }[];
  /** The SHA-256 of the two sides' compared texts. */
  sha256: { page: string; export: string };
}

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Whether `v` is a ShadowReport. */
export function isShadowReport(v: unknown): v is ShadowReport {
  if (!isObj(v) || v.schema !== 1 || typeof v.day !== 'string' || typeof v.commit !== 'string' || typeof v.ledger !== 'string') return false;
  if (!isObj(v.sha256) || typeof v.sha256.page !== 'string' || typeof v.sha256.export !== 'string' || !Array.isArray(v.differences)) return false;
  if (v.compared !== undefined && !(isObj(v.compared) && Object.values(v.compared).every(s => typeof s === 'string'))) return false;
  if (v.skipped !== undefined && !(Array.isArray(v.skipped) && v.skipped.every(s => isObj(s) && typeof s.project === 'string' && typeof s.reason === 'string'))) return false;
  return v.differences.every(d => isObj(d) && typeof d.project === 'string' && ['entity', 'edge', 'next'].includes(d.kind as string)
    && typeof d.id === 'string' && typeof d.page === 'string' && typeof d.export === 'string');
}

/** `ledger-shadow-diff`: one per difference of the report `text` (read from `path`); a text that is no report is one too. */
export function shadowDiagnostics(text: string, path: string): Diagnostic[] {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    v = undefined;
  }
  if (!isShadowReport(v)) return [diag('info', 'ledger-shadow-diff', `${path} is not a shadow report (ShadowReport of extractor/ledger-quality.ts); not read`)];
  return v.differences.map(d => diag('info', 'ledger-shadow-diff',
    `${v.day} (${v.commit.slice(0, 8)}, ledger ${v.ledger.slice(0, 8)}): ${d.project} ${d.kind} ${d.id}: the page gives ${d.page}, the export ${d.export}`));
}

/** `ledger-pr-unlinked`: from the timeline's first-parent commits and the PR entities. */
export function unlinkedPrs(view: LedgerView, timeline: Pick<Timeline, 'commits'>, entities: readonly Entity[]): Diagnostic[] {
  const out: Diagnostic[] = [];
  const order = new Map(timeline.commits.map((c, i) => [c.sha, i]));
  const prs = entities.filter((e): e is PullRequest => e.kind === 'pr' && !!e.mergeCommit && !!e.files);
  for (const s of view.switched.values()) {
    const cut = view.group?.cutovers[s.project];
    const from = cut?.state === 'cutover' ? order.get(cut.commit) : undefined;
    if (from === undefined) continue;
    for (const pr of prs) {
      const at = order.get(pr.mergeCommit!);
      if (at === undefined || at <= from || view.merged.has(pr.mergeCommit!)) continue;
      const records = pr.files!.filter(f => f.startsWith(`progress/history/${s.project}/`));
      if (records.length === 0) continue;
      out.push(diag('info', 'ledger-pr-unlinked', `${pr.id} (${pr.mergeCommit!.slice(0, 8)}) changes ${records.join(', ')} of ${s.project}, switched at ${cut!.commit.slice(0, 8)}, but no claim of the ledger confirms its merge`, pr.src));
    }
  }
  return out;
}
