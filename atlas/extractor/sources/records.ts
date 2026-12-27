// History records (progress/history/**) and proposals (docs/proposals/*.md), archived ones included
// (lib/archive.ts).
//
// `parseRecord(path, text, ctx)` reads one record as committed at any casxi-build commit. A record with front matter is
// read from it only (`readRecordHead`; koine's docs/governance/metadata.md#历史记录, ADR-0081 decision 1): each field
// is what its key says, and a key the record does not write is none, whatever the text says. Its text gives the title
// (H1) and what is only shown as written: the first clause of 性质, the line of the criteria line, and the PRs and ADRs
// it names besides its own. A record without front matter has the old reading's fields where a reason lets it be read
// (old-reading/), else nothing but its title and file name.
//
// `extractRecords(ctx)` reads every record at the head, joins git (`attachRecordGit`: the casxi-build PR that added each
// record and later amendments), checks the artifacts against the component repositories (extractor/artifacts.ts) and
// adds the proposals as Doc entities with the task, batch, criteria and ADRs of their front matter. The records without
// front matter are filled and corrected among themselves and with git as before (`inferRecordSeries`,
// `dedupeFindingActs`, `reconcileMerges`, `confirmCandidates`).
//
// The kinds and enumerated values a front matter key may have are those of the page's tables at the commit read
// (lib/metadata.ts). Drift is reported as diagnostics, never thrown.

import { posix } from 'node:path';
import type { Diagnostic, Doc, EntityId, ProjectId, ProposalInfo, RecordKind, Result } from '../../shared/model.ts';
import { normRepo, scanRefs } from '../../shared/ids.ts';
import { ARCHIVE_DIR, isArchiveMove, isPureArchiveMove, originalPath } from '../lib/archive.ts';
import { BUILD, diag, emptyPart, firstParentHistory, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import type { GitCommit } from '../lib/git.ts';
import { readLeaf, type Facts, type Leaf } from '../lib/memory.ts';
import { DELETED_REPOS } from '../lib/repos.ts';
import { parseMd, plainText, type MdDoc } from '../../parse/md.ts';
import { enumerated, readMetadataRules } from '../lib/metadata.ts';
import { projectNames } from '../lib/projects.ts';
import { githubRefs, maskUrls, parseDoc, resolveDocLink } from './docs.ts';
import { checkRecordArtifacts, gitArtifacts } from '../artifacts.ts';
import {
  type ArtifactCandidate, type Confidence, DERIVED_KINDS, HISTORY_PATH, isNewDir, KIND_SET, parseArtifactRef, parseContextEntry, type ParsedRecord,
  type RecordExtra, type RecordField, type RecordOptions, type RecordPath, recordPathInfo, type RecordResult, type RepoTree, repoTree, review, uniq,
} from '../lib/records.ts';
import { confirmCandidates, dedupeFindingActs, inferRecordSeries, OldReading, oldReading, readRecordText } from '../old-reading/index.ts';

// ---- public parse ----

/** Parse one history record (any commit). Undefined record when `path` is not under progress/history. */
export function parseRecord(path: string, text: string, ctx: ParseCtx, opts: RecordOptions = {}): RecordResult {
  const info = recordPathInfo(path);
  if (!info) return { diagnostics: [] };
  const md = parseMd(text);
  // A block that does not parse is front matter all the same (`frontMatterEnd`): the record has a head, with nothing in it.
  const head = md.frontMatter.data !== undefined || md.frontMatter.error !== undefined;
  const permit = (opts.old ?? new OldReading()).permit({ kind: 'record', file: originalPath(path), head });
  return permit ? readRecordText(permit, path, info, md, ctx, opts) : readRecordHead(path, info, md, ctx, opts);
}

const strings = (v: unknown): string[] | undefined => (Array.isArray(v) && v.every(x => typeof x === 'string') ? v as string[] : undefined);
const text = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const natural = (v: unknown): number | undefined => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : undefined);
/** A mapping whose values all are `item`s, else undefined (the whole key is not read). */
const mapping = <T>(v: unknown, item: (x: unknown) => x is T): Record<string, T> | undefined => {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const e = Object.entries(v as Record<string, unknown>);
  return e.every(([, x]) => item(x)) ? Object.fromEntries(e) as Record<string, T> : undefined;
};
/** `koine#N`, `koine@sha` name the casxi-build repository under its new name (normRepo). */
const buildName = (x: string) => x.replace(/^([a-z][a-z-]*)(?=[#@])/, k => normRepo(k));
/** The one reference a key gives, by buildName. */
const reference = (v: unknown): string | undefined => { const x = text(v); return x === undefined ? undefined : buildName(x); };

/** One item of `criteria_reopened` (`{task, after_batch, criteria}`; front-matter.ts checks it against the task's records). */
function reopenedItem(x: unknown): NonNullable<ParsedRecord['criteriaReopened']>[number] | undefined {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const v = x as Record<string, unknown>;
  const task = text(v.task), after = natural(v.after_batch), criteria = strings(v.criteria);
  return task !== undefined && after !== undefined && criteria ? { task, afterBatch: after, criteria } : undefined;
}

/**
 * The record of its front matter (and of a file whose text may not be read: nothing but the title). Each key is read
 * when its value has the key's shape, else not at all; a key that is not written is absent, not 0 or a guess.
 */
function readRecordHead(path: string, info: RecordPath, md: MdDoc, ctx: ParseCtx, opts: RecordOptions): RecordResult {
  const diagnostics: Diagnostic[] = [];
  const warn = (code: string, message: string, line = 1) => { diagnostics.push(diag('warning', code, `${path}: ${message}`, ctx.src(path, line))); };
  const fm = md.frontMatter;
  const d = fm.data ?? {};
  const id = originalPath(path);
  const h1 = md.headings.find(h => h.depth === 1);
  if (!h1) warn('record-no-h1', 'no H1 heading');
  if (fm.error) warn('record-front-matter-invalid', `front matter not read: ${fm.error}`, fm.errorLine ?? 1);
  const fc: Partial<Record<RecordField, Confidence>> = {};
  /** `v` when the record writes it; its field is then the front matter's. */
  const read = <T>(field: RecordField, v: T | undefined): T | undefined => {
    if (v !== undefined) fc[field] = 'front-matter';
    return v;
  };

  const kinds = opts.rules?.recordKinds;
  const known = (k: string) => KIND_SET.has(k) && !DERIVED_KINDS.has(k as RecordKind) && (kinds?.has(k) ?? true);
  const written = text(d.kind);
  const recordKind = read('kind', written !== undefined && known(written) ? written as RecordKind : undefined);
  if (fm.data && recordKind === undefined) warn('record-front-matter-value', written === undefined ? 'front matter without kind' : `unknown kind ${written}`);

  const task = read('task', text(d.task));
  const checked = read('criteria', strings(d.criteria_checked));
  const unchecked = read('criteria', typeof d.criteria_unchecked === 'number' ? d.criteria_unchecked : undefined);
  const progress = d.criteria_progress && typeof d.criteria_progress === 'object' && !Array.isArray(d.criteria_progress)
    ? read('progress', Object.fromEntries(Object.entries(d.criteria_progress as Record<string, unknown>).map(([k, v]) => [k, String(v)]))) : undefined;
  const denominators = d.denominators && typeof d.denominators === 'object' && !Array.isArray(d.denominators)
    ? read('denominators', Object.fromEntries(Object.entries(d.denominators as Record<string, unknown>).map(([k, v]) => [k, typeof v === 'number' ? { total: v } : { text: String(v) }]))) : undefined;
  const prs = read('prs', strings(d.prs))?.map(buildName) ?? [];
  const budgetPrs = strings(d.budget_prs)?.map(buildName);
  const adrs = read('adrs', strings(d.adrs)) ?? [];
  const named = namedInText(path, md);
  const mentionedPrs = named.prs.filter(p => !prs.includes(p) && !budgetPrs?.includes(p));
  const citedAdrs = named.adrs.filter(a => !adrs.includes(a));
  const line = criteriaLineOf(md);
  const nature = natureOf(md);

  const optional = {
    day: read('date', text(d.date)), dayEnd: text(d.date_end), task, batch: read('batch', typeof d.batch === 'number' ? d.batch : undefined),
    unchecked, denominators,
    criteriaReopened: items(d.criteria_reopened, reopenedItem),
    criteriaOthers: strings(d.criteria_others),
    budgetUsed: natural(d.budget_used), budgetPrs, gateRunsUsed: natural(d.gate_runs_used),
    artifactRows: mapping(d.artifact_rows, (x): x is number => natural(x) !== undefined),
    artifactSha256: mapping(d.artifact_sha256, (x): x is string => typeof x === 'string'),
    absorbs: strings(d.absorbs), rejects: strings(d.rejects), defers: strings(d.defers),
    batchPlan: mapping(d.batches, (x): x is string[] => strings(x) !== undefined),
    reviewLimits: mapping(d.review_limits, (x): x is number => natural(x) !== undefined),
    reviews: items(d.reviews, x => review(x, buildName)),
    result: (text(d.result) || undefined) as Result | undefined,
    answers: strings(d.answers),
    commands: strings(d.commands),
    mentionedPrs: mentionedPrs.length > 0 ? mentionedPrs : undefined,
    citedAdrs: citedAdrs.length > 0 ? citedAdrs : undefined,
  } satisfies Partial<ParsedRecord>;
  const extra: RecordExtra = {
    fileDay: info.fileDay, slug: info.slug, nature: nature || undefined, criteriaLine: line,
    criteriaState: checked?.length ? 'checked' : unchecked !== undefined ? 'unchecked' : undefined,
    projects: read('projects', strings(d.projects)) as ProjectId[] | undefined,
    tag: read('tag', reference(d.tag)), commit: read('commit', reference(d.commit)), sample: read('sample', text(d.sample)),
    // The values are metadata.md's (the event row of its table of keys by kind); without them none is read.
    event: read('event', enumerated(opts.rules?.sampleEvent, d.event) ? d.event : undefined),
    context: strings(d.context)?.map(parseContextEntry),
  };
  const record: ParsedRecord = {
    id, kind: 'record', title: h1?.text || info.name, project: info.project, src: ctx.src(path, h1?.line ?? 1), dir: info.dir,
    recordKind: recordKind ?? 'evidence',
    tasks: uniq([...(task !== undefined ? [task] : []), ...(read('tasks', strings(d.tasks)) ?? [])]),
    checked: checked ?? [],
    progress: progress ?? {},
    closes: read('closes', typeof d.closes === 'boolean' ? d.closes : undefined) ?? false,
    prs,
    merges: read('merges', strings(d.merges))?.map(buildName) ?? [],
    baseline: read('baseline', strings(d.baseline))?.map(buildName) ?? [],
    artifacts: (read('artifacts', strings(d.artifacts)) ?? []).map(s => ({ ...parseArtifactRef(s), record: id })),
    adrs,
    findings: read('findings', strings(d.findings)) ?? [],
    resolves: read('resolves', strings(d.resolves)) ?? [],
    amendedBy: [],
    fromFrontMatter: fm.data !== undefined || fm.error !== undefined,
    confidence: fm.data !== undefined ? 'front-matter' : 'low',
    ...defined(optional),
    extra: defined(extra),
    fieldConfidence: fc,
  };
  return { record, diagnostics };
}

/** The items of a list key, or none of it when one has not the item's shape. */
function items<T>(v: unknown, item: (x: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = v.map(item);
  return out.every(x => x !== undefined) ? out as T[] : undefined;
}

/** `o` without its undefined keys. */
const defined = <T extends object>(o: T): { [K in keyof T]: Exclude<T[K], undefined> } =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as { [K in keyof T]: Exclude<T[K], undefined> };

/** Line of the criteria line (TS-09): the first line of the body, or the first after its H1, that starts with 本批勾选 or 本批未勾选. */
function criteriaLineOf(md: MdDoc): number | undefined {
  let title = false;
  for (let n = md.frontMatterEnd + 1; n <= md.lines.length; n++) {
    const t = md.textOfLine(n).trim();
    if (t === '') continue;
    if (!title && /^# /.test(t)) { title = true; continue; }
    return /^本批(?:未)?勾选/.test(t) ? n : undefined;
  }
  return undefined;
}

/** The first clause of the 性质 (类型) header bullet, as written (shown beside the title). */
function natureOf(md: MdDoc): string {
  const b = md.headerBullets().find(x => /^(?:性质|类型)$/.test(x.label));
  return b ? plainText(b.value.split(/[。，；]/)[0] ?? '').trim() : '';
}

/** The PRs a record's text names with their repository or links, and the ADRs it names or links, outside code blocks. */
function namedInText(path: string, md: MdDoc): { prs: EntityId[]; adrs: EntityId[] } {
  const code = new Set(md.fencedCode().flatMap(c => Array.from({ length: c.endLine - c.line + 1 }, (_, i) => c.line + i)));
  const prs: EntityId[] = [], adrs: EntityId[] = [];
  for (const link of md.links()) {
    const m = /^docs\/decisions\/(\d{4})-/.exec(resolveDocLink(path, link.url) ?? '');
    if (m) adrs.push(`ADR-${m[1]}`);
  }
  for (let n = md.frontMatterEnd + 1; n <= md.lines.length; n++) {
    if (code.has(n)) continue;
    const raw = md.textOfLine(n);
    for (const r of scanRefs(maskUrls(raw))) {
      if (r.kind === 'pr') prs.push(r.id);
      else if (r.kind === 'adr') adrs.push(r.id);
    }
    prs.push(...githubRefs(raw).map(r => buildName(r.id)).filter(x => x.includes('#')));
  }
  return { prs: uniq(prs), adrs: uniq(adrs) };
}

/**
 * Join casxi-build's first-parent log (oldest first, changes under progress/history, archived or
 * not): the PR and time that added each record and the PRs (or direct commits) that amended it
 * later. An archive move (lib/archive.ts) does not add the record and amends it only when it changed
 * the content. The adding PR is no PR the record mentions; the `prs` its front matter writes stay as
 * written (the join adds the adding PR of a batch the budget counts by it, join.ts). Of a record
 * without front matter the adding PR is removed from `prs` too, except that one whose adding PR
 * carries its work (`selfPr`: "本 PR 中的 ADR-0038", a delivery item without a PR number) lists it
 * first in `prs`, unless its own PRs include another casxi-build PR.
 */
export function attachRecordGit(records: ParsedRecord[], commits: GitCommit[]): void {
  const byId = new Map(records.map(r => [r.id, r]));
  for (const c of commits) {
    const by = c.pr ? `${BUILD}#${c.pr.number}` : `${BUILD}@${c.sha.slice(0, 7)}`;
    for (const ch of c.changes) {
      const r = byId.get(originalPath(ch.path));
      if (!r) continue;
      if (isArchiveMove(ch)) {
        if (!isPureArchiveMove(ch) && !r.amendedBy.includes(by)) r.amendedBy.push(by);
      } else if (ch.status === 'A' || ch.status === 'R' || ch.status === 'C') {
        r.addedAt = c.t;
        if (c.pr) r.addedBy = by;
        else delete r.addedBy;
        r.extra.addedCommit = c.sha;
        r.amendedBy = [];
      } else if (ch.status === 'M' && !r.amendedBy.includes(by)) {
        r.amendedBy.push(by);
      }
    }
  }
  for (const r of records) {
    if (r.addedBy && !r.fromFrontMatter) r.prs = r.prs.filter(p => p !== r.addedBy);
    // Another casxi-build PR of its own carries the work, whether the adding PR is known or not yet
    // (a record on a branch read from a working tree).
    if (r.extra.selfPr && r.prs.some(p => p.startsWith(`${BUILD}#`))) delete r.extra.selfPr;
    if (!r.addedBy) continue;
    if (r.extra.selfPr) r.prs.unshift(r.addedBy);
    if (r.mentionedPrs) {
      r.mentionedPrs = r.mentionedPrs.filter(p => p !== r.addedBy);
      if (r.mentionedPrs.length === 0) delete r.mentionedPrs;
    }
  }
}

// ---- proposals ----

export interface ProposalDoc extends Doc {
  proposal: ProposalInfo;
}

const PROPOSAL_ID = /(?<![A-Z0-9-])((?:CAS|SYS)-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3})(?![A-Z0-9-])/;

/** What a proposal's front matter says of it (docs/governance/metadata.md, 提案). */
export type ProposalHead = Pick<ProposalInfo, 'task' | 'batch' | 'criteria' | 'decidedBy'>;

/**
 * The keys of a proposal's front matter, each read only with its shape, else left out: `task` a task id (also one
 * without a stage version, as the frozen System's `system/V06/T00`), `batch` a whole number from 1, `criteria` a list
 * of criterion keys (`D3`), `decided_by` a list of ADRs (`ADR-0058`). A key it does not write is none.
 */
export function proposalHead(data: Readonly<Record<string, unknown>> | undefined): ProposalHead {
  if (!data) return { criteria: [] };
  const list = (v: unknown, re: RegExp) => (Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && re.test(x)) ? v as string[] : undefined);
  const task = typeof data.task === 'string' && /^[a-z]+\/(?:\d+\.\d+\/)?[A-Z]\d{2}\/T\d{2}$/.test(data.task) ? data.task : undefined;
  const batch = Number.isInteger(data.batch) && (data.batch as number) >= 1 ? data.batch as number : undefined;
  const decidedBy = list(data.decided_by, /^ADR-\d{4}$/);
  return { ...(task ? { task } : {}), ...(batch ? { batch } : {}), criteria: list(data.criteria, /^D\d+$/) ?? [], ...(decidedBy ? { decidedBy } : {}) };
}

/** What a proposal is: its id (its title's, else its front matter's `id`), and the family its file name or id gives. */
export function proposalId(path: string, md: MdDoc): Pick<ProposalInfo, 'id' | 'family'> {
  const own = md.frontMatter.data?.id;
  const id = PROPOSAL_ID.exec(md.title ?? '')?.[1] ?? (typeof own === 'string' ? PROPOSAL_ID.exec(own)?.[1] : undefined);
  return { ...(id ? { id } : {}), family: posix.basename(path).startsWith('cas-') ? 'cas-record' : id?.startsWith('SYS-') ? 'sys-feature' : 'other' };
}

/** Proposal as a Doc entity with its metadata (contentShard comes from sources/docs.ts on merge). */
export function parseProposal(path: string, text: string, ctx: ParseCtx): { doc: ProposalDoc; diagnostics: Diagnostic[] } {
  const { doc, md, diagnostics } = parseDoc(path, text, ctx);
  // Its task and tasks are the front matter's one; the page's proposal keys are those of the files other than cas-*.md.
  const own = proposalId(path, md);
  const head = proposalHead(own.family === 'cas-record' ? undefined : md.frontMatter.data);
  return { doc: { ...doc, proposal: { ...own, ...head, tasks: head.task ? [head.task] : [] } }, diagnostics };
}

// ---- extraction at casxi-build's head ----

/** What a record asks of the repositories read (only one without front matter does; old-reading/records.ts). */
type RecordFacts = {
  /** Whether koine has a file. */
  hasPath(path: string): boolean;
  /** Whether a component repository's tree is read, and whether it has a path or a name at its top level. */
  hasTree(repo: string): boolean;
  inTree(repo: string, path: string): boolean;
  atRoot(repo: string, name: string): boolean;
  /** The highest merged PR of a repository as far as the numbers of the record's text tell (`tellingMax`), and as it is. */
  tellingMax(repo: string): number | undefined;
  maxMerged(repo: string): number | undefined;
};

/**
 * The highest merged PR `max` as far as the numbers of `text` can tell it from another: the old reading asks of it only
 * whether a number is above it, or above twice it and 10 more (old-reading/records.ts, `prs`), and the numbers it asks
 * for are those the text writes and, in a range of at most 20, those between two of them. So the result is the largest
 * number at which one of these answers turns that `max` has reached, 0 when it has reached none: with it every answer is
 * as with `max`, and it stays the same while koine merges PRs the record says nothing of.
 */
export function tellingMax(max: number, text: string): number {
  let out = 0;
  for (const m of text.matchAll(/\d+/g)) {
    const first = Number(m[0]);
    if (first <= max) out = Math.max(out, Math.min(first + 20, max));
    if (first <= 2 * max + 10) out = Math.max(out, Math.ceil((Math.min(first + 20, 2 * max + 10) - 10) / 2));
  }
  return out;
}

/** An object that answers a key by asking. */
const asked = <V>(ask: (key: string) => V | undefined) => new Proxy<Record<string, V>>({}, { get: (_, key) => (typeof key === 'string' ? ask(key) : undefined) });

/** The messages of the old reading that name a repository's highest merged PR. */
const NAMES_MAX = /([a-z][a-z-]*) has merged PRs only up to #\d+/g;

/** One record; `floor`: PrHints.buildFloor of its directory (lib/memory.ts). */
const RECORD: Leaf<{ path: string; text: string; floor?: number }, RecordFacts, RecordResult> = {
  name: 'record',
  read({ path, text, floor }, facts, { ctx, old, rules }) {
    const read = parseRecord(path, text, ctx, {
      paths: { has: p => facts.hasPath(p) },
      prs: { ...(floor !== undefined ? { buildFloor: floor } : {}), maxMerged: asked(repo => facts.tellingMax(repo)) },
      trees: asked(repo => (facts.hasTree(repo) ? { has: (p: string) => facts.inTree(repo, p), roots: { has: (name: string) => facts.atRoot(repo, name) } } : undefined)),
      ...(rules ? { rules } : {}), old,
    });
    for (const d of read.diagnostics) {
      if (d.code === 'record-pr-implausible' || d.code === 'record-pr-repo-corrected') d.message = d.message.replace(NAMES_MAX, (_, repo: string) => `${repo} has merged PRs only up to #${facts.maxMerged(repo)}`);
    }
    return read;
  },
};

/** One proposal: nothing but its text (lib/memory.ts). */
const PROPOSAL: Leaf<{ path: string; text: string }, Facts, ReturnType<typeof parseProposal>> = {
  name: 'proposal',
  read: ({ path, text }, _facts, { ctx }) => parseProposal(path, text, ctx),
};

/**
 * PR hints from git: the lowest casxi-build PR that added a record per directory (from the
 * progress/history log) and the highest merged PR of every readable component repository (of a
 * deleted one, its last).
 */
export async function prHints(ctx: ExtractCtx, historyLog: GitCommit[]): Promise<{ buildFloor: Record<string, number>; maxMerged: Record<string, number>; merges: MergeIndex }> {
  const buildFloor: Record<string, number> = {};
  for (const c of historyLog) {
    if (!c.pr) continue;
    for (const ch of c.changes) {
      if (ch.status !== 'A') continue;
      const dir = recordPathInfo(ch.path)?.dir;
      if (dir !== undefined && (buildFloor[dir] === undefined || c.pr.number < buildFloor[dir])) buildFloor[dir] = c.pr.number;
    }
  }
  const maxMerged: Record<string, number> = Object.fromEntries(Object.entries(DELETED_REPOS).map(([k, r]) => [k, r.maxMerged]));
  const merges: MergeIndex = { byPr: new Map(), byCommit: new Map() };
  const infos = new Map(ctx.infos.map(i => [i.key, i]));
  await Promise.all(Object.entries(ctx.repos).map(async ([key, repo]) => {
    const info = infos.get(key);
    if (!repo || !info) return;
    const log = key === BUILD ? await firstParentHistory(ctx, { changes: false }) : await repo.firstParentLog(info.head, { changes: false });
    const max = Math.max(0, ...log.map(c => c.pr?.number ?? 0));
    if (max > 0) maxMerged[key] = max;
    if (key === BUILD) return;
    for (const c of log) {
      if (!c.pr) continue;
      const pr = `${key}#${c.pr.number}`, id = `${key}@${c.sha.slice(0, 7)}`;
      if (!merges.byPr.has(pr)) merges.byPr.set(pr, { id, ct: c.ct });
      merges.byCommit.set(id, { pr, ct: c.ct });
    }
  }));
  return { buildFloor, maxMerged, merges };
}

/** Component PRs and their merge commits on first-parent main (git), both ways. */
export interface MergeIndex {
  byPr: Map<EntityId, { id: EntityId; ct: number }>;
  byCommit: Map<EntityId, { pr: EntityId; ct: number }>;
}

/**
 * The merges of a record without front matter are the merge commits of its own PRs (git): a merge it
 * names that is another PR's leaves `merges`, an own PR whose merge it does not name adds it; in merge
 * order. Legacy records are left as they are. Returns info diagnostics.
 */
export function reconcileMerges(records: ParsedRecord[], index: MergeIndex, ctx?: ParseCtx): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const r of records) {
    if (!isNewDir(r.dir) && r.dir !== 'maintenance') continue;
    const kept = r.merges.filter(m => { const p = index.byCommit.get(m); return !p || r.prs.includes(p.pr); });
    const added = r.prs.map(p => index.byPr.get(p)?.id).filter((m): m is EntityId => !!m && !kept.includes(m));
    if (kept.length === r.merges.length && added.length === 0) continue;
    const dropped = r.merges.filter(m => !kept.includes(m));
    const at = (m: EntityId) => index.byCommit.get(m)?.ct ?? Number.MAX_SAFE_INTEGER;
    r.merges = [...kept, ...added].map((m, i) => ({ m, i })).sort((a, b) => at(a.m) - at(b.m) || a.i - b.i).map(x => x.m);
    out.push(diag('info', 'record-merges-from-git', `${r.id}: merges of its own PRs (git)${dropped.length ? `; ${dropped.join(', ')} is another PR's` : ''}${added.length ? `; ${added.join(', ')} added` : ''}`, ctx?.src(r.src?.path ?? r.id, r.src?.line)));
  }
  return out;
}

/**
 * One commit, one id: a commit a record's `merges`, `baseline` or (a checkpoint's) `commit` writes with more than 7
 * digits (`koine@0a7c2ef0` in the front matter) is named by its first 7, as text references, the timeline
 * and the PRs' merge commits name it, when the repository read has it (`commit`: a full SHA, the
 * commit reachable from the head read). One it does not have, or a repository that is not read
 * (the private ones in CI), keeps the id as written. Run after the artifact checks, whose pins stay
 * as they were found.
 */
export async function normalizeCommitIds(records: ParsedRecord[], commit: (repo: string, rev: string) => Promise<string | undefined>): Promise<void> {
  const short = async (id: EntityId): Promise<EntityId> => {
    const at = id.indexOf('@');
    const repo = id.slice(0, at), sha = id.slice(at + 1);
    if (at <= 0 || !/^[0-9a-f]{8,40}$/.test(sha)) return id;
    const full = await commit(repo, sha);
    return full?.startsWith(sha) ? `${repo}@${full.slice(0, 7)}` : id;
  };
  await Promise.all(records.map(async r => {
    r.merges = uniq(await Promise.all(r.merges.map(short)));
    r.baseline = uniq(await Promise.all(r.baseline.map(short)));
    if (r.extra.commit !== undefined) r.extra.commit = await short(r.extra.commit);
  }));
}

/** The component repositories of the new projects at their heads (relative artifact paths). */
export async function repoTrees(ctx: ExtractCtx): Promise<Record<string, RepoTree>> {
  const out: Record<string, RepoTree> = {};
  await Promise.all(projectNames().staged.map(async key => {
    const repo = ctx.repos[key];
    const head = ctx.infos.find(i => i.key === key)?.head;
    if (!repo || !head) return;
    out[key] = repoTree((await repo.lsTree(head)).map(e => e.path));
  }));
  return out;
}

/**
 * The records of progress/history/** at `ctx`'s head (archived ones included), each read by parseRecord, then
 * filled and checked against git as described in the header.
 */
export async function readRecords(ctx: ExtractCtx, old?: OldReading): Promise<{ records: ParsedRecord[]; diagnostics: Diagnostic[] }> {
  old ??= await oldReading(ctx.snap);
  const diagnostics: Diagnostic[] = [];
  const all = await ctx.snap.list();
  const paths = new Set(all);
  const recordPaths = (await ctx.snap.listMarkdownByOriginalPath('progress/history/')).filter(p => HISTORY_PATH.test(originalPath(p)));
  const [texts, log] = await Promise.all([
    Promise.all(recordPaths.map(p => ctx.snap.readText(p))),
    firstParentHistory(ctx, { paths: ['progress/history', `${ARCHIVE_DIR}progress/history`] }),
  ]);
  const [{ buildFloor, maxMerged, merges }, trees, { rules }] = await Promise.all([prHints(ctx, log), repoTrees(ctx), readMetadataRules(ctx)]);
  const records: ParsedRecord[] = [];
  const candidates = new Map<EntityId, ArtifactCandidate[]>();
  recordPaths.forEach((path, i) => {
    const text = texts[i];
    if (text === undefined) {
      diagnostics.push(diag('error', 'record-unreadable', `${path}: blob listed but not readable`, ctx.src(path)));
      return;
    }
    const dir = recordPathInfo(path)?.dir ?? '';
    const facts: RecordFacts = {
      hasPath: p => paths.has(p),
      hasTree: repo => trees[repo] !== undefined,
      inTree: (repo, p) => trees[repo].has(p),
      atRoot: (repo, name) => trees[repo].roots.has(name),
      tellingMax: repo => (maxMerged[repo] === undefined ? undefined : tellingMax(maxMerged[repo], text)),
      maxMerged: repo => maxMerged[repo],
    };
    const read = readLeaf(RECORD, { path, text, ...(buildFloor[dir] !== undefined ? { floor: buildFloor[dir] } : {}) }, facts, { ctx, old, ...(rules ? { rules } : {}) });
    diagnostics.push(...read.diagnostics);
    if (read.record) records.push(read.record);
    if (read.record && read.candidates) candidates.set(read.record.id, read.candidates);
  });
  // The records the old reading may read are filled and corrected among themselves.
  const olds = records.flatMap(r => { const permit = old.permit({ kind: 'record', file: r.id, head: r.fromFrontMatter }); return permit ? [{ r, permit }] : []; });
  const oldRecords = olds.map(x => x.r), permits = olds.map(x => x.permit);
  diagnostics.push(...inferRecordSeries(permits, oldRecords, ctx));
  attachRecordGit(records, log);
  diagnostics.push(...dedupeFindingActs(permits, oldRecords, ctx));
  diagnostics.push(...reconcileMerges(oldRecords, merges, ctx));
  // Artifacts against git: of those the old reading reads, the paths only the merges can confirm; then every artifact at its commit.
  const git = gitArtifacts(ctx);
  await confirmCandidates(permits, oldRecords, candidates, git);
  diagnostics.push(...await checkRecordArtifacts(records, git, ctx));
  await normalizeCommitIds(records, (repo, rev) => git.commit?.(repo, rev) ?? Promise.resolve(undefined));
  return { records, diagnostics };
}

/** HistoryRecord entities for progress/history/** and proposal Docs for docs/proposals/*.md (archived ones included). */
export async function extractRecords(ctx: ExtractCtx, old?: OldReading): Promise<Part> {
  old ??= await oldReading(ctx.snap);
  const part = emptyPart();
  const run = { ctx, old };
  const proposalPaths = (await ctx.snap.listMarkdownByOriginalPath('docs/proposals/')).filter(p => /^docs\/proposals\/[^/]+\.md$/.test(originalPath(p)));
  const [{ records, diagnostics }, proposalTexts] = await Promise.all([
    readRecords(ctx, old),
    Promise.all(proposalPaths.map(p => ctx.snap.readText(p))),
  ]);
  part.diagnostics.push(...diagnostics);
  part.entities.push(...records);
  proposalPaths.forEach((path, i) => {
    const text = proposalTexts[i];
    if (text === undefined) return;
    const { doc, diagnostics } = readLeaf(PROPOSAL, { path, text }, {}, run);
    part.diagnostics.push(...diagnostics);
    part.entities.push(doc);
  });
  return part;
}
