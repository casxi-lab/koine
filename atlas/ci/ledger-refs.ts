// The step 台账引用 of the CI entry (step 7 of ci/main.ts; koine/0.3/A05/T01 D3, inventory rows
// 35–51; ADR-0076 decisions 7 and 10, ADR-0080 decisions 17 and 20–23; koine's
// docs/governance/metadata.md, 编号与租约 and 指向页). It reads the commit read (`rev`), its first
// parent (`base`: main's head under a pull request's test merge commit; main's head, or the entry
// ahead of it in the queue, under a merge queue's merge commit (OD-D461), which is where the pull
// request will be merged; the main commit before a push), the export branch `origin/ledger` as the
// checkout has it (the job's checkout fetches every branch, ledger with them) and the public key
// directory atlas/ledger/keys/ at `base`. It judges no claim: what it reports depends only on the
// change from `base` to `rev` and on what the export holds (row 48). git runs read-only; the
// extractor reads the branch only for the projects in 台账 (extractor/lib/ledger-view.ts), not its
// leases: the step gives it the ADR numbers the ledger voided and leases (`--void-adr`,
// `--leased-adr`).
//
// - Which projects: those whose row of the effectivity table (T55, docs/governance/tracking.md) reads
//   台账 at `base`, read with ledger/agent/effectivity.ts (the one reader, row 51): numbers are judged
//   as the table read before the change (rows 41, 42), so a pull request that turns a row from 影子
//   or 已回退 into 台账 is judged as before it, and a project without a row, in 影子 or in 已回退,
//   is not judged. Without such a project the step judges nothing (it still reads the ADR numbers, below).
// - Numbers (rows 36–40, 50): the finding and decision numbers of the prefixes the ledger leases
//   (the ledger spec's lease sizes; the frozen projects' prefixes are not leased) on every line the
//   change adds to a record of such a project (`progress/history/<project>/…md`; YAML head and body,
//   a section appended to a merged record too), each number once per record, at its first line. A
//   maintenance record (`progress/history/maintenance/`) can register and dispose of one project's
//   numbers, the project by their prefix (ADR-0082 decision 6): there each finding or decision
//   number goes with the project of its prefix (review 1 H1), an ADR number with the record's
//   project as the reconciler reads it (records.ts readRecord; an ADR number is the leasing
//   project's, OD-D301 question 2); a number is judged when its project is in 台账, and as a
//   reference only when just the record's is (verification 1 M1, L1).
//   A project without a row (kamp until its cutover) has its numbers in git alone: they are not judged.
//   A number that no file under progress/, plans/ or docs/ holds at `base` (the importer's reading
//   of a floor, ledger/import/importer.ts `floors`), that no event of the ledger's main group names
//   and that no row the importer wrote gives (DD-516) is new: it must lie in a segment leased (`id.lease`) by the record's project, and that event's
//   signature must verify with the key of `base`'s directory for its seq. Any other number is a
//   reference, of any project (row 39): it must be at most its prefix's floor (the import's, raised
//   by the mirror; 导入时的下限), lie in a segment of the ledger or be named by an event. The importer's
//   and the mirror's events (`source: importer`, mode `derived`, ids `im-`, `ig-`, `ic-`) are in the
//   main group and count as they are; shadow trial leases do not (三种模式).
// - ADR numbers (rows 37, 43; OD-D301 questions 2–4): only while koine, kalyx, kosmo, kyto and krepi all
//   read 台账 at `base` (sharedInGit in shared/ledger/spec.ts, as the lease's guard); otherwise ADRs take
//   numbers in git as now. A project that joined later does not count, and while it is not in 台账 its ADR
//   holds a number koine's project session leased, the head naming koine too (OD-D661). The shared prefix
//   ADR is leased one number at a time by the project that writes the ADR, the number under that project.
//   In a record a new `ADR-<nnnn>` is judged as a new number with the prefix ADR, and a reference as any
//   reference: at most ADR's floor (the highest ADR in docs/decisions/ when the last of the five cut over,
//   which the import of that cutover wrote) or in the ledger. An ADR file the change adds
//   (`docs/decisions/<nnnn>-*.md`, not at `base`) must hold a number leased to one of the projects of
//   its YAML head, the lease's signature verified; a voided one passes here and is left to the
//   extractor: the ADR numbers voided in the ledger (segments of ADR in the state void) go to it, its
//   `adr-numbering` holds them as placeholders and reports an ADR that holds one, naming the number
//   (DD-272, OD-D345), so such a file fails the run there, in the bundle, not in this step.
// - The ADR numbers the extractor takes as held (DD-265, DD-266; OD-D338): those voided and those still
//   leased (segments of ADR in the state leased: an ADR not merged yet, merged after a later one, or
//   leased and not used until a void), read from the branch's main group whenever the branch reads,
//   whatever the effectivity table says (after the last project in 台账 rolled back too); when they are
//   not read, `adrsNotRead` says why.
// - Answers and signed commands (`answers`, `commands` of a record's head; ADR-0122, metadata.md 回答与命令的引用; koine/0.4/A02/T00
//   D4): the ones the change adds to a record of any project, or all the commands of a record whose `task` it changes: only what
//   the ledger holds can be cited, whatever the project's row reads. The shape is the record gate's to judge
//   (extractor/record-gate.ts), as is a maintenance record's `commands`; here what has the shape is looked up. A command
//   is an advance or a dispatch the ledger holds, neither withdrawn nor void, of the record's task or, without one, of the project whose
//   directory the record is in. An answer to the second under krepi, kyto or krino is a signed one the ledger holds; under
//   another project it is read as a transcribed one where the ledger has no such answer. The event of either verifies with the
//   key for its seq. The passkey's signature is not in the ledger: the verifier checked it before the agent signed.
// - Pointer pages (rows 44, 45): the current stage status page of such a project (the stage of its
//   row at `base`; krepi's milestone pages `<p>-<x.y>-<m>.md` too) reads the same at `rev` as at
//   `base` outside the exception sections POINTER_EXCEPTIONS gives (指向页, 例外节), unless the change
//   changes that project's row of the table (a rollback, an instantiation of a new stage; a cutover
//   is not judged at all, the row read 影子 before).
// - Without the branch, or without a key at `base` (no directory, or keys.tsv with its header alone;
//   row 47: 公钥尚不存在), the step reports info only: what it finds is logged as info lines and the
//   run does not fail on it; without the branch numbers are not read. A directory that does not load
//   is the error `ledger-ref-keys` (review 1 M3), as a branch that does not read is `ledger-ref-branch`.
//   A number not found carries the export's time and seq and the hint to run the job again when the
//   number was leased or registered after them (row 46).

import type { KeyObject } from 'node:crypto';
import { parseCtx } from '../extractor/lib/context.ts';
import { GitError, GitRepo } from '../extractor/lib/git.ts';
import { keptHashes } from '../extractor/lib/ledger-view.ts';
import { parseTableSpec, SPEC_PAGE, type TableSpec } from '../extractor/lib/spec.ts';
import { effectivityRowsWith, ledgerStages, type EffectivityRow } from '../ledger/agent/effectivity.ts';
import { verifyEvent } from '../ledger/agent/sign.ts';
import { BranchError, loadBranch } from '../ledger/export/branch.ts';
import { readHead, readRecord } from '../ledger/reconcile/records.ts';
import { KEYS_DIR, parseKeyDirectory, type KeyDirectory } from '../ledger/export/keys.ts';
import { ledgerSpec, replayExport } from '../ledger/spec-json.ts';
import type { Command } from '../shared/command/command.ts';
import { answerNumberProblem, commandNumberProblem } from '../shared/command/numbers.ts';
import { ASKS } from '../shared/ledger/guards.ts';
import { answerNumber } from '../shared/ledger/kinds.ts';
import { type LedgerEvent, type Projection, type Segment } from '../shared/ledger/projection.ts';
import { sharedInGit, type LedgerSpec } from '../shared/ledger/spec.ts';

/** The page that holds the effectivity table (T55). */
const TRACKING = 'docs/governance/tracking.md';
/** The ref the step reads the export at: the checkout's remote-tracking branch, as ci/main.ts ledgerGate. */
export const LEDGER_TIP = 'refs/remotes/origin/ledger';
/** A ref as the messages write it (`origin/ledger`). */
const shortRef = (ref: string) => ref.replace(/^refs\/remotes\//, '');
/** Where a number counts as given in git (the importer's floors read the same directories). */
export const NUMBER_DIRS = ['progress', 'plans', 'docs'] as const;
/** The ADRs' directory, whose file names carry their numbers (as the importer's ADR floor reads them). */
const DECISIONS_DIR = 'docs/decisions';
/** The history directory of maintenance records, whose numbers go by their prefixes. */
const MAINTENANCE = 'maintenance';

/**
 * The exception sections of 指向页 (metadata.md, 例外节; OD-D203 question 9, ADR-0080 decision 20; krino's by OD-D661):
 * per project, the `## ` sections whose body may change and the lines of the page head (before the
 * first `## `) that may. kalyx's krepi arrival warning is in its 版本检查点 section. A project this table
 * does not name (kalyx, kosmo, krino, kamp, one founded later) has 版本检查点 alone (pointerExceptions).
 */
interface PointerExceptions { sections: readonly string[]; head?: RegExp }
export const POINTER_EXCEPTIONS: Readonly<Record<string, PointerExceptions>> = {
  krepi: { sections: ['版本检查点'], head: /^- 每周运行：/ },
  kyto: { sections: ['样件登记'] },
  koine: { sections: [] },
};
const DEFAULT_EXCEPTIONS: PointerExceptions = { sections: ['版本检查点'] };
/** The exception sections of a project's pointer page. */
export const pointerExceptions = (project: string): PointerExceptions => (Object.hasOwn(POINTER_EXCEPTIONS, project) ? POINTER_EXCEPTIONS[project] : DEFAULT_EXCEPTIONS);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
const pad4 = (n: number) => String(n).padStart(4, '0');

/** One number on a line: as written, its lease prefix and its value. */
export interface NumberToken { token: string; prefix: string; n: number }

/**
 * The prefixes of one project the ledger leases (the ledger spec's lease sizes), without the shared ones (ADR). With
 * `hasRow`, only those of the projects it holds for (a row in the effectivity table): the ledger has neither floor nor
 * lease of a project that has never been on it (kamp), whose numbers are in git alone and are not judged.
 */
export function leasedPrefixes(spec: LedgerSpec, hasRow: (project: string) => boolean = () => true): string[] {
  return Object.keys(spec.leaseSizes).filter(p => Object.hasOwn(spec.prefixes, p) && hasRow(spec.prefixes[p])).sort();
}

/**
 * The numbers on a line: a finding number `<prefix>-<n>`, a decision number `OD-<letter><n>` of the
 * leased prefixes, and with `adr` an `ADR-<nnnn>`; not right after a letter, digit or `-`, not
 * followed by a digit (the importer's floors read them so).
 */
export function numberTokens(line: string, prefixes: readonly string[], adr: boolean): NumberToken[] {
  const alts = [...prefixes].sort((a, b) => b.length - a.length).map(p => (p.startsWith('OD-') ? esc(p) : `${esc(p)}-`));
  if (adr) alts.push('ADR-');
  if (alts.length === 0) return [];
  const re = new RegExp(`(?<![A-Za-z0-9-])(${alts.join('|')})([0-9]+)(?![0-9])`, 'g');
  const out: NumberToken[] = [];
  for (const m of line.matchAll(re)) {
    const prefix = m[1].endsWith('-') ? m[1].slice(0, -1) : m[1];
    if (prefix === 'ADR' && m[2].length !== 4) continue;
    out.push({ token: m[0], prefix, n: Number(m[2]) });
  }
  return out;
}

/** What judging a number reads from the ledger (the main group of the exported events' projection). */
export interface LedgerView {
  projection: Projection;
  /** The exported events by seq. */
  events: ReadonlyMap<number, LedgerEvent>;
  /** The key directory of `base`; undefined when it has no key or does not load. */
  keys?: KeyDirectory;
  /** The export's head: its seq and time (HEAD.json's `exported_at`). */
  head: { seq: number; at?: string };
}

/** One problem the step reports at a koine path and line (line 0: the file as a whole). */
export interface RefProblem { code: string; path: string; line: number; message: string }

const segmentAt = (p: Projection, prefix: string, n: number): Segment | undefined =>
  (Object.hasOwn(p.groups.main.leases, prefix) ? p.groups.main.leases[prefix].segments.find(s => s.from <= n && n <= s.to) : undefined);

const floorOf = (p: Projection, prefix: string): number | undefined =>
  (Object.hasOwn(p.groups.main.leases, prefix) ? p.groups.main.leases[prefix].floor : undefined);

const lagHint = (v: LedgerView) =>
  `; the export read is at seq ${v.head.seq}${v.head.at ? `, exported at ${v.head.at}` : ''}: when the number was leased or registered after it, run the job again once the export has caught up`;

/**
 * The problem of one number of a record of `project` (undefined when it passes), as the head of this
 * module says; `inGit`: the numbers git holds at `base`. `referenceOnly`: a new number is not judged
 * (a maintenance record's number of a project not in 台账).
 */
export function numberProblem(t: NumberToken, project: string, v: LedgerView, inGit: ReadonlySet<string>, referenceOnly = false): { code: string; message: string } | undefined {
  const p = v.projection;
  // Named by an event, or a row of the page a project was imported from: that event names the project, not the number (DD-516).
  const main = p.groups.main;
  const known = [main.subjects, main.findings, main.decisions].some(m => Object.hasOwn(m, t.token));
  const seg = segmentAt(p, t.prefix, t.n);
  if (inGit.has(t.token) || known) {
    // A reference (an ADR's too: its floor is the import's at the last cutover, OD-D301 question 4).
    const floor = floorOf(p, t.prefix);
    if ((floor !== undefined && t.n <= floor) || seg || known) return undefined;
    return {
      code: 'ledger-ref-unknown',
      message: `${t.token} is neither in the ledger nor at most the floor of ${t.prefix} (${floor ?? 'none: no import gave one'})${lagHint(v)}`,
    };
  }
  // A new number: leased by the record's project, the lease's signature verified.
  if (referenceOnly) return undefined;
  return leaseProblem(t, v, [project], `${t.token} is new (in no file at the first parent, named by no event)`);
}

/**
 * Why a new number is not leased to one of `owners` with a verified signature (undefined when it
 * is): `what` says what holds the number, for the message.
 */
export function leaseProblem(t: NumberToken, v: LedgerView, owners: readonly string[], what: string): { code: string; message: string } | undefined {
  const seg = segmentAt(v.projection, t.prefix, t.n);
  if (!seg || seg.state !== 'leased') {
    return { code: 'ledger-ref-unleased', message: `${what} and lies in no lease of ${t.prefix}${seg ? ` (its segment is ${seg.state}, seq ${seg.seq})` : ''}${lagHint(v)}` };
  }
  const ev = v.events.get(seg.seq);
  if (!ev || ev.type !== 'id.lease' || ev.subject !== t.prefix) {
    return { code: 'ledger-ref-unleased', message: `${t.token} lies in a segment of ${t.prefix} that no exported id.lease gave (seq ${seg.seq})` };
  }
  if (!owners.includes(ev.project)) return { code: 'ledger-ref-other-project', message: `${t.token} is new and leased to ${ev.project} (seq ${seg.seq}), not to ${owners.join(' or ') || 'a project the file names'}` };
  return signatureProblem(t.token, ev, v, 'lease');
}

/** Why the event that gives `token` is not known to be the ledger agent's (undefined when its signature verifies). */
function signatureProblem(token: string, ev: LedgerEvent, v: LedgerView, what: 'lease' | 'event'): { code: string; message: string } | undefined {
  const key = v.keys?.keyFor(ev.seq);
  if (!key) return { code: 'ledger-ref-signature', message: `${token}: no key of ${KEYS_DIR} at the first parent covers seq ${ev.seq}, the ${what} that gave it` };
  if (!verifies(key.public, ev)) return { code: 'ledger-ref-signature', message: `${token}: the signature of its ${what} (seq ${ev.seq}) does not verify with key ${key.key}` };
  return undefined;
}

/** The problem of a command number a record cites (undefined when it passes). `task`: the record's; `project`: whose directory it is in. */
function citedCommandProblem(number: string, task: string | undefined, project: string, v: LedgerView): { code: string; message: string } | undefined {
  const commands = v.projection.groups.main.commands ?? {};
  const held = Object.hasOwn(commands, number) ? commands[number] : undefined;
  const ev = held?.seq ? v.events.get(held.seq) : undefined;
  const problem = (message: string) => ({ code: 'ledger-ref-command', message: `${number} ${message}` });
  if (!held || !ev) return problem(`is no command of the ledger${lagHint(v)}`);
  if (held.kind === 'answer') return problem(`is a signed answer (seq ${ev.seq}): its answer number goes into \`answers\``);
  if (!ASKS.has(held.kind)) return problem(`is no advance or dispatch (${held.kind}, seq ${ev.seq}): \`commands\` lists no other kind`);
  if (held.state === 'withdrawn') return problem(`was withdrawn (seq ${held.by})`);
  if (held.state === 'voided') return problem(`is void: its passkey was revoked before it was carried out (seq ${held.by})`);
  const { target } = ev.payload.command as Command;
  if (task !== undefined && target.task !== task) return problem(`is of ${target.task ?? target.stage} (seq ${ev.seq}), the record of ${task}`);
  if (ev.project !== project) return problem(`is of ${ev.project} (seq ${ev.seq}), the record in ${project}'s directory`);
  return signatureProblem(number, ev, v, 'event');
}

/** The problem of an answer number a record cites (undefined when it passes). */
function citedAnswerProblem(number: string, v: LedgerView): { code: string; message: string } | undefined {
  const [, project, moment] = /^(.+)-([0-9]{8}T[0-9]{6}Z)$/.exec(number) ?? [];
  if (moment === undefined) return undefined;
  for (const ev of v.events.values()) {
    if (ev.type === 'decision.answer' && ev.source === 'signed' && ev.payload.number === number) return signatureProblem(number, ev, v, 'event');
  }
  // krepi, kyto and krino count their transcribed answers, so a moment names a signed one alone.
  const transcribed = new RegExp(`^${answerNumber(project)}$`).test(number);
  return transcribed ? undefined : { code: 'ledger-ref-answer', message: `${number}: an answer of ${project} with a moment is a signed one, and the ledger holds none of this number${lagHint(v)}` };
}

/**
 * The problems of the answers and commands the head of the record at `path` cites. `was`: its head before the change, whose
 * citations were judged then; but every command is judged where the change gives the record another task. What has not the
 * shape of a number, and the commands of a maintenance record, are the record gate's to refuse.
 */
export function citedProblems(path: string, head: Record<string, unknown> | undefined, was: Record<string, unknown> | undefined, spec: LedgerSpec, v: LedgerView): { number: string; code: string; message: string }[] {
  const project = /^progress\/history\/([a-z][a-z0-9-]*)\/.+\.md$/.exec(path)?.[1];
  if (project === undefined) return [];
  const list = (h: typeof head, key: 'answers' | 'commands') => (Array.isArray(h?.[key]) ? h[key].map(String) : []);
  const added = (key: 'answers' | 'commands', judged: boolean) => {
    const old = judged ? list(was, key) : [];
    return [...new Set(list(head, key))].filter(x => !old.includes(x));
  };
  const task = typeof head?.task === 'string' ? head.task : undefined;
  const answers = added('answers', true).filter(x => !answerNumberProblem(x, spec.projects)).map(x => ({ number: x, ...citedAnswerProblem(x, v) }));
  const commands = project === MAINTENANCE ? [] : added('commands', was?.task === head?.task).filter(x => !commandNumberProblem(x)).map(x => ({ number: x, ...citedCommandProblem(x, task, project, v) }));
  return [...answers, ...commands].flatMap(({ number, code, message }) => (code === undefined || message === undefined ? [] : [{ number, code, message }]));
}

function verifies(key: KeyObject, ev: LedgerEvent): boolean {
  try {
    return verifyEvent(key, ev);
  } catch {
    return false;
  }
}

/**
 * A page's lines outside its exception sections, each with its 1-based line: the heading of an
 * exception section is kept (its title and anchor stay), its body up to the next heading of depth 1
 * or 2 is one marker; an exception line of the head is a marker. Headings in code fences are text.
 */
export function outsideExceptions(text: string, project: string): { text: string; line: number }[] {
  const ex = pointerExceptions(project);
  const out: { text: string; line: number }[] = [];
  let fence: string | undefined;
  let inHead = true;
  let skipping = false;
  text.split('\n').forEach((line, i) => {
    const heading = fence === undefined ? /^(#{1,2})\s+(.*?)\s*#*\s*$/.exec(line) : null;
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (f) fence = fence === undefined ? f[1] : line.trimStart().startsWith(fence) ? undefined : fence;
    if (heading) {
      if (heading[1].length === 2) inHead = false;
      skipping = heading[1].length === 2 && ex.sections.includes(heading[2].trim());
      out.push({ text: line, line: i + 1 });
      if (skipping) out.push({ text: '\u0000exception section', line: i + 1 });
      return;
    }
    if (skipping) return;
    out.push({ text: inHead && ex.head?.test(line) ? '\u0000exception line' : line, line: i + 1 });
  });
  return out;
}

/**
 * Where a pointer page of `project` changes from `before` to `after` outside its exception sections:
 * the first line of `after` that differs (1-based; 0 when the page is gone, 1 when it is new), or
 * undefined when nothing outside them changes.
 */
export function pointerChange(before: string | undefined, after: string | undefined, project: string): number | undefined {
  if (before === after) return undefined;
  if (after === undefined) return 0;
  if (before === undefined) return 1;
  const a = outsideExceptions(before, project), b = outsideExceptions(after, project);
  let i = 0;
  while (i < a.length && i < b.length && a[i].text === b[i].text) i++;
  if (i === a.length && i === b.length) return undefined;
  return b[i]?.line ?? b.at(-1)?.line ?? 1;
}

/** What the step read before the extractor runs. */
export interface LedgerRefs {
  rev: string;
  base?: string;
  /** Lines logged as they are (what was read, why something is not judged). */
  lines: string[];
  /** Projects in 台账 at `base`, with the stage of their row; empty: nothing to judge. */
  ledger: Map<string, string>;
  /** Projects with a row at `base`, whatever its state: whose numbers the ledger holds a floor or a lease of. */
  rows: Set<string>;
  /** Projects whose row of the table differs between `base` and `rev` (their pointer pages are not judged). */
  rowChanged: Set<string>;
  /** The five projects of the shared prefix ADR read 台账 at `base` (sharedInGit): ADR numbers are judged. */
  allLedger: boolean;
  spec?: LedgerSpec;
  view?: LedgerView;
  /** Why only info is reported (no branch, no key), or undefined. */
  infoOnly?: string;
  /** Voided ADR numbers of the ledger, for `npm run sync -- --void-adr`. */
  voidAdrs: number[];
  /** ADR numbers the ledger still leases, for `npm run sync -- --leased-adr` (DD-265). */
  leasedAdrs: number[];
  /** Why the ledger's ADR numbers were not read (no branch, a branch that does not read or replay, a spec that does not read); undefined when read (DD-266). */
  adrsNotRead?: string;
}

const rowsDiffer = (a: readonly EffectivityRow[], b: readonly EffectivityRow[], project: string) => {
  const x = a.find(r => r.project === project), y = b.find(r => r.project === project);
  return x?.state !== y?.state || x?.stage !== y?.stage;
};

/**
 * Read what the step needs at `rev` of the checkout (before the extractor runs: the voided ADR numbers go to it).
 * `branch`: the commit of the ledger branch to read, or a name of it; the step reads LEDGER_TIP (a run of the
 * extractor given ATLAS_LEDGER_REF names that one, main.ts readLedgerAdrs). `from`: the checkout, or a reader of it, which
 * is left open (the extractor's: what it has read of the pages and the export is not read again).
 */
export async function readLedgerRefs(from: string | GitRepo, rev: string, branch = LEDGER_TIP): Promise<LedgerRefs> {
  const git = typeof from === 'string' ? new GitRepo(from, 'casxi-build') : from;
  try {
    const { refs, projection } = await readWith(git, rev, branch);
    await readAdrs(refs, git, refs.base ?? rev, branch, projection);
    return refs;
  } finally {
    if (git !== from) git.close();
  }
}

/**
 * The ADR numbers of the ledger's main group that ADR numbering takes as held (DD-265, DD-266; OD-D338): the voided
 * and the still leased, whatever the effectivity table says. `projection`: the branch's, when the step read it; else
 * the branch is read here with the ledger spec of `at`'s metadata.md. Sets `voidAdrs` and `leasedAdrs`, or `adrsNotRead`.
 */
async function readAdrs(out: LedgerRefs, git: GitRepo, at: string, branch: string, projection?: Projection): Promise<void> {
  let p = projection;
  if (!p) {
    const why = await (async (): Promise<string | Projection> => {
      const metadata = await git.tryRun(['show', '--no-textconv', `${at}:${SPEC_PAGE}`]);
      if (metadata === undefined) return `${SPEC_PAGE} is not at ${at.slice(0, 8)}`;
      const { spec: table } = parseTableSpec(metadata, parseCtx(at));
      if (!table) return `${SPEC_PAGE} at ${at.slice(0, 8)} gives no table spec`;
      let spec: LedgerSpec;
      try {
        spec = ledgerSpec(table);
      } catch (e) {
        return `the ledger spec at ${at.slice(0, 8)} cannot be built: ${(e as Error).message}`;
      }
      const tip = (await git.tryRun(['rev-parse', '--verify', '--quiet', `${branch}^{commit}`]))?.trim();
      if (!tip) return `the ledger branch ${shortRef(branch)} does not exist`;
      // A branch that does not load (BranchError, or git failing) or does not replay (an event the spec's replay cannot
      // apply) leaves the numbers unread, said so, and the run goes on: the branch is read on every run, not only with
      // a project in 台账 (DD-266; review 1 L4 of batch 5).
      const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
      let events: LedgerEvent[];
      try {
        events = (await loadBranch(branchRepo(git), tip, keptHashes)).events;
      } catch (e) {
        return `${shortRef(branch)} ${tip.slice(0, 8)} does not read: ${message(e)}`;
      }
      try {
        return replayExport(spec, events);
      } catch (e) {
        return `${shortRef(branch)} ${tip.slice(0, 8)} does not replay: ${message(e)}`;
      }
    })();
    if (typeof why === 'string') {
      out.adrsNotRead = why;
      return;
    }
    p = why;
  }
  const adr = Object.hasOwn(p.groups.main.leases, 'ADR') ? p.groups.main.leases.ADR.segments : [];
  for (const s of adr) {
    for (let n = s.from; n <= s.to && n <= 9999; n++) {
      if (s.state === 'void') out.voidAdrs.push(n);
      else if (s.state === 'leased') out.leasedAdrs.push(n);
    }
  }
}

async function readWith(git: GitRepo, rev: string, branch: string): Promise<{ refs: LedgerRefs; projection?: Projection }> {
  const out: LedgerRefs = { rev, lines: [], ledger: new Map(), rows: new Set(), rowChanged: new Set(), allLedger: false, voidAdrs: [], leasedAdrs: [] };
  const base = (await git.tryRun(['rev-parse', '--verify', '--quiet', `${rev}^1^{commit}`]))?.trim();
  if (!base) {
    out.lines.push(`info: ledger references: ${rev} has no first parent; not judged`);
    return { refs: out };
  }
  out.base = base;
  const at = base.slice(0, 8);
  const read = (commit: string, path: string) => git.readFile(commit, path);
  const tableAt = async (commit: string): Promise<{ table: TableSpec; rows: EffectivityRow[] } | string> => {
    const metadata = await read(commit, SPEC_PAGE);
    if (metadata === undefined) return `${SPEC_PAGE} is not there`;
    const { spec: table } = parseTableSpec(metadata, parseCtx(commit));
    if (!table) return `${SPEC_PAGE} gives no table spec`;
    // A commit without tracking.md, or without its 台账生效表 section, has no row (as for the reconciler).
    const tracking = await read(commit, TRACKING);
    try {
      return { table, rows: tracking === undefined ? [] : effectivityRowsWith(tracking, table) };
    } catch (e) {
      return (e as Error).message;
    }
  };
  const before = await tableAt(base);
  if (typeof before === 'string') {
    out.lines.push(`info: ledger references: the effectivity table at the first parent ${at} does not read (${before}); not judged`);
    return { refs: out };
  }
  out.ledger = ledgerStages(before.rows);
  out.rows = new Set(before.rows.map(r => r.project));
  if (out.ledger.size === 0) {
    out.lines.push(`ledger references: no project reads 台账 in the effectivity table at the first parent ${at}; nothing to judge`);
    return { refs: out };
  }
  out.lines.push(`ledger references: at the first parent ${at} in 台账: ${[...out.ledger].map(([p, s]) => `${p} ${s}`).join(', ')}`);
  const after = await tableAt(rev);
  if (typeof after === 'string') out.lines.push(`ledger references: the effectivity table at ${rev.slice(0, 8)} does not read (${after}); every pointer page is judged`);
  else for (const p of out.ledger.keys()) if (rowsDiffer(before.rows, after.rows, p)) out.rowChanged.add(p);
  let spec: LedgerSpec;
  try {
    spec = ledgerSpec(before.table);
  } catch (e) {
    out.lines.push(`error: ledger-ref-spec: the ledger spec at the first parent ${at} cannot be built: ${(e as Error).message}`);
    return { refs: out };
  }
  out.spec = spec;
  out.allLedger = sharedInGit(p => (out.ledger.has(p) ? '台账' : undefined)).length === 0;

  // The key directory of the first parent (main's, never the change's own). Only a directory that is
  // not there, or whose keys.tsv has its header alone, makes the step info only (ADR-0076 decision 10:
  // 公钥尚不存在); one that does not load is an error, and signatures are then not verified.
  let keys: KeyDirectory | undefined;
  let noKey: string | undefined;
  let keysError: string | undefined;
  const names = ((await git.tryRun(['ls-tree', '--name-only', '-z', base, `${KEYS_DIR}/`])) ?? '').split('\0').filter(Boolean);
  if (names.length === 0) noKey = `${KEYS_DIR} is not at the first parent ${at}`;
  else {
    try {
      const files = new Map<string, string>();
      for (const n of names) files.set(n.slice(KEYS_DIR.length + 1), (await read(base, n)) ?? '');
      keys = parseKeyDirectory(files);
      if (keys.ranges.length === 0) noKey = `${KEYS_DIR} at the first parent ${at} holds no key`;
    } catch (e) {
      keys = undefined;
      keysError = `ledger-ref-keys: ${KEYS_DIR} at the first parent ${at} does not load: ${(e as Error).message}`;
    }
  }

  const tip = (await git.tryRun(['rev-parse', '--verify', '--quiet', `${branch}^{commit}`]))?.trim();
  if (!tip) {
    out.infoOnly = `the ledger branch ${shortRef(branch)} does not exist`;
    out.lines.push(`info: ledger references: ${out.infoOnly}; numbers are not read, and the step reports info only`);
    if (keysError) out.lines.push(`info: ${keysError}`);
    return { refs: out };
  }
  if (keysError) out.lines.push(`error: ${keysError}`);
  const repo = branchRepo(git);
  let events: LedgerEvent[];
  let headAt: string | undefined;
  try {
    const branch = await loadBranch(repo, tip, keptHashes);
    events = branch.events;
    const h = JSON.parse((await read(tip, 'HEAD.json')) ?? '{}') as { exported_at?: unknown };
    headAt = typeof h.exported_at === 'string' ? h.exported_at : undefined;
  } catch (e) {
    if (!(e instanceof BranchError)) throw e;
    const level = noKey ? 'info' : 'error';
    out.lines.push(`${level}: ledger-ref-branch: ${shortRef(branch)} ${tip.slice(0, 8)} does not read: ${e.message}`);
    if (noKey) out.infoOnly = noKey;
    return { refs: out };
  }
  const projection = replayExport(spec, events);
  out.view = { projection, events: new Map(events.map(ev => [ev.seq, ev])), ...(keys && !noKey ? { keys } : {}), head: { seq: events.at(-1)?.seq ?? 0, ...(headAt ? { at: headAt } : {}) } };
  out.lines.push(`ledger references: ${shortRef(branch)} ${tip.slice(0, 8)} at seq ${out.view.head.seq}${headAt ? `, exported at ${headAt}` : ''}; ${keys && !noKey ? `${keys.ranges.length} key(s)` : 'no key'} at the first parent`);
  if (noKey) {
    out.infoOnly = noKey;
    out.lines.push(`info: ledger references: ${noKey}; the step reports info only`);
  }
  return { refs: out, projection };
}

/** A checkout's commits as loadBranch reads the ledger branch (here, and the writing tool's local preview). */
export function branchRepo(git: GitRepo): Parameters<typeof loadBranch>[0] {
  return {
    read: (commit: string, file: string) => git.readFile(commit, file),
    entries: async (commit: string | null) => {
      const m = new Map<string, { mode: string; type: string; id: string }>();
      if (!commit) return m;
      for (const entry of (await git.run(['ls-tree', '-r', '-z', '--full-tree', commit])).split('\0')) {
        const tab = entry.indexOf('\t');
        if (tab === -1) continue;
        const [mode, type, id] = entry.slice(0, tab).split(' ');
        m.set(entry.slice(tab + 1), { mode, type, id });
      }
      return m;
    },
  };
}

/** The step's judgement after the extractor (ci/main.ts): its lines and whether it fails the run. */
export async function judgeLedgerRefs(checkout: string, refs: LedgerRefs): Promise<{ lines: string[]; failed: boolean }> {
  const lines = [...refs.lines];
  if (!refs.base || refs.ledger.size === 0) return { lines, failed: lines.some(l => l.startsWith('error:')) };
  const git = new GitRepo(checkout, 'casxi-build');
  try {
    const problems = await problemsWith(git, refs);
    const level = refs.infoOnly ? 'info' : 'error';
    for (const p of problems) lines.push(`${level}: ${p.code}: ${p.message} (${p.path}${p.line ? `:${p.line}` : ''})`);
    lines.push(`ledger references: ${problems.length} problem(s)${refs.infoOnly && problems.length > 0 ? ' (info only)' : ''}`);
    return { lines, failed: !refs.infoOnly && (problems.length > 0 || lines.some(l => l.startsWith('error:'))) };
  } finally {
    git.close();
  }
}

async function problemsWith(git: GitRepo, refs: LedgerRefs): Promise<RefProblem[]> {
  const base = refs.base!;
  const out: RefProblem[] = [];
  const read = (commit: string, path: string) => git.tryRun(['show', '--no-textconv', `${commit}:${path}`]);

  // Pointer pages (rows 44, 45).
  const pages = async (commit: string, project: string, stage: string) => {
    const re = new RegExp(`^progress/projects/${esc(project)}-${esc(stage)}(?:-[a-z][0-9]{2})?\\.md$`);
    return ((await git.tryRun(['ls-tree', '--name-only', '-z', commit, 'progress/projects/'])) ?? '').split('\0').filter(p => re.test(p));
  };
  for (const [project, stage] of refs.ledger) {
    if (refs.rowChanged.has(project)) continue;
    const paths = [...new Set([...(await pages(base, project, stage)), ...(await pages(refs.rev, project, stage))])].sort();
    for (const path of paths) {
      const was = await read(base, path);
      const line = pointerChange(was, await read(refs.rev, path), project);
      if (line === undefined) continue;
      const ex = pointerExceptions(project);
      const kept = ex.sections.length > 0 ? ` outside ${[...ex.sections.map(s => `## ${s}`), ...(ex.head ? ['the head line 每周运行'] : [])].join(' and ')}` : '';
      const what = line === 0 ? 'is deleted' : was === undefined ? 'is added' : `changes${kept}`;
      out.push({
        code: 'ledger-pointer-changed', path, line,
        message: `the pointer page of ${project} (台账 at the first parent) ${what}; only a pull request that changes ${project}'s row of the effectivity table changes it (a rollback, a new stage)`,
      });
    }
  }

  // Numbers (rows 36–40, 50) and new ADR numbers (row 37); without the branch nothing is read.
  if (!refs.view || !refs.spec) return out;
  const prefixes = leasedPrefixes(refs.spec, p => refs.rows.has(p));
  const diff = await git.lineDiff(base, refs.rev);
  const found: { path: string; project: string; line: number; t: NumberToken; referenceOnly: boolean }[] = [];
  for (const f of diff.files) {
    const m = /^progress\/history\/([a-z][a-z0-9-]*)\/.+\.md$/.exec(f.path);
    const maintenance = m?.[1] === MAINTENANCE;
    if (!m || (!maintenance && !refs.ledger.has(m[1]))) continue;
    const tokens: { line: number; t: NumberToken }[] = [];
    const seen = new Set<string>();
    for (const a of f.added) {
      for (const t of numberTokens(a.text, prefixes, refs.allLedger)) {
        if (seen.has(t.token)) continue;
        seen.add(t.token);
        tokens.push({ line: a.line, t });
      }
    }
    // A maintenance record's finding and decision numbers belong to the projects of their prefixes
    // (ADR-0082 decision 6), a new one leased to that project. The record's own project is the
    // reconciler's (ledger/reconcile/records.ts readRecord: the project of the numbers it disposes
    // of, else koine): an ADR number goes with it (provisional until koine/0.3/A03/T01 settles how
    // ADR numbers are leased and whose they are), and when that project is in 台账 the record's
    // other numbers are judged as an ordinary record's references are (row 39; verification 1 L1):
    // a number of a project not in 台账 is then judged as a reference only, a new one being that
    // project's registration, which is not judged.
    const recordProject = maintenance ? readRecord(refs.spec, f.path, readHead(await read(refs.rev, f.path)) ?? {}).project : m[1];
    for (const x of tokens) {
      const project = maintenance && x.t.prefix !== 'ADR' ? refs.spec.prefixes[x.t.prefix] : recordProject;
      const own = !maintenance || refs.ledger.has(project);
      if (!own && !refs.ledger.has(recordProject)) continue;
      found.push({ path: f.path, project, line: x.line, t: x.t, referenceOnly: !own });
    }
  }
  // The answers and commands the records' heads cite.
  for (const f of diff.files) {
    if (!/^progress\/history\/.+\.md$/.test(f.path)) continue;
    const [head, was] = [readHead(await read(refs.rev, f.path)), readHead(await read(base, f.from ?? f.path))];
    for (const { number, ...p } of citedProblems(f.path, head, was, refs.spec, refs.view)) out.push({ ...p, path: f.path, line: f.added.find(a => a.text.includes(number))?.line ?? 1 });
  }

  const inGit = await numbersInGit(git, base, [...new Set(found.map(x => x.t.token))], prefixes, refs.allLedger);
  for (const x of found) {
    const p = numberProblem(x.t, x.project, refs.view, inGit, x.referenceOnly);
    if (p) out.push({ ...p, path: x.path, line: x.line });
  }

  // ADR files the change adds (OD-D301 question 3): the number leased to a project of the YAML head.
  if (refs.allLedger) {
    const re = new RegExp(`^${esc(DECISIONS_DIR)}/([0-9]{4})-[^/]+\\.md$`);
    for (const f of diff.files) {
      const m = re.exec(f.path);
      if (!m || (await read(base, f.path)) !== undefined) continue;
      const text = await read(refs.rev, f.path);
      if (text === undefined) continue;
      const p = adrFileProblem(f.path, Number(m[1]), readHead(text)?.projects, refs.view);
      if (p) out.push({ ...p, path: f.path, line: 1 });
    }
  }
  return out;
}

/**
 * The problem of an ADR file a change adds (undefined when it passes): its number must be leased to
 * one of the projects its YAML head lists (`projects`), the lease's signature verified; a number the
 * ledger voided passes here, as the extractor's `adr-numbering` reports it (OD-D301 question 3; DD-272).
 */
export function adrFileProblem(path: string, n: number, projects: unknown, v: LedgerView): { code: string; message: string } | undefined {
  const t: NumberToken = { token: `ADR-${pad4(n)}`, prefix: 'ADR', n };
  if (segmentAt(v.projection, 'ADR', n)?.state === 'void') return undefined;
  const owners = Array.isArray(projects) ? projects.filter((p): p is string => typeof p === 'string') : [];
  return leaseProblem(t, v, owners, `the new ADR file ${path} takes ${t.token}`);
}

/** The numbers of `tokens` some file under NUMBER_DIRS holds at `commit` (one git grep; then read as numberTokens reads). */
export async function numbersInGit(git: GitRepo, commit: string, tokens: readonly string[], prefixes: readonly string[], adr: boolean): Promise<Set<string>> {
  const found = new Set<string>();
  if (tokens.length === 0) return found;
  const want = new Set(tokens);
  let text = '';
  try {
    text = await git.run(['grep', '--no-color', '-h', '-I', '-F', ...tokens.flatMap(t => ['-e', t]), commit, '--', ...NUMBER_DIRS]);
  } catch (e) {
    if (!(e instanceof GitError) || e.code !== 1) throw e; // 1: no line matched
  }
  for (const line of text.split('\n')) for (const t of numberTokens(line, prefixes, adr)) if (want.has(t.token)) found.add(t.token);
  return found;
}

/** What was read of the ledger's ADR numbers, as one phrase: the voided and the leased, or why none were read (DD-266). */
export const adrsRead = (refs: Pick<LedgerRefs, 'voidAdrs' | 'leasedAdrs' | 'adrsNotRead'>): string => {
  if (refs.adrsNotRead !== undefined) return `not read (${refs.adrsNotRead})`;
  const list = (ns: readonly number[]) => (ns.length > 0 ? ns.map(pad4).join(', ') : 'none');
  return `voided ${list(refs.voidAdrs)}; leased ${list(refs.leasedAdrs)}`;
};

/** The arguments that give the ledger's voided and leased ADR numbers to `npm run sync` (DD-265). */
export const ledgerAdrArgs = (refs: Pick<LedgerRefs, 'voidAdrs' | 'leasedAdrs'>): string[] =>
  [...refs.voidAdrs.flatMap(n => ['--void-adr', pad4(n)]), ...refs.leasedAdrs.flatMap(n => ['--leased-adr', pad4(n)])];
