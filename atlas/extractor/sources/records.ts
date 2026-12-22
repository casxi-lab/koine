// History records (progress/history/**) and proposals (docs/proposals/*.md), archived ones included
// (lib/archive.ts).
//
// `parseRecord(path, text, ctx)` reads one record as committed at any casxi-build commit and returns
// a HistoryRecord with a confidence per field (formats: casxi-atlas-survey history.md §1–§2, koine's
// docs/governance/metadata.md#历史记录). `extractRecords(ctx)` reads every record at the head, fills the
// fields that need neighbouring records (`inferRecordSeries`: batch numbers of the early krepi
// closes, unchecked streaks), joins git (`attachRecordGit`: the casxi-build PR that added each
// record and later amendments; `reconcileMerges`: the merge commits of each record's own PRs),
// checks the artifacts against the component repositories (extractor/artifacts.ts) and adds the
// proposals as Doc entities with derived metadata.
//
// Front matter is preferred when present (`fromFrontMatter`, confidence 'front-matter'); every
// other field is derived from the H1, the header bullets, the criteria line and fixed phrases. The
// kinds and keys the front matter may have are those of the page's tables at the commit read
// (lib/metadata.ts); without the page they are not checked. Drift is reported as diagnostics,
// never thrown.

import { posix } from 'node:path';
import type { Diagnostic, Doc, EntityId, ProposalInfo } from '../../shared/model.ts';
import { ARCHIVE_DIR, isArchiveMove, isPureArchiveMove, originalPath } from '../lib/archive.ts';
import { BUILD, diag, emptyPart, firstParentHistory, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import type { GitCommit } from '../lib/git.ts';
import { DELETED_REPOS } from '../lib/repos.ts';
import { parseMd, plainText, type MdDoc } from '../../parse/md.ts';
import { readMetadataRules } from '../lib/metadata.ts';
import { projectNames } from '../lib/projects.ts';
import { maskUrls, parseDoc } from './docs.ts';
import { checkRecordArtifacts, gitArtifacts } from '../artifacts.ts';
import {
  type ArtifactCandidate, HISTORY_PATH, isNewDir, type ParsedRecord, type RecordOptions, recordPathInfo, type RecordResult, type RepoTree, repoTree,
  uniq,
} from '../lib/records.ts';
import { confirmCandidates, dedupeFindingActs, expandCriteria, inferRecordSeries, RecordReader, workIdsIn } from '../old-reading/index.ts';

// ---- public parse ----

/** Parse one history record (any commit). Undefined record when `path` is not under progress/history. */
export function parseRecord(path: string, text: string, ctx: ParseCtx, opts: RecordOptions = {}): RecordResult {
  const info = recordPathInfo(path);
  const diagnostics: Diagnostic[] = [];
  if (!info) return { diagnostics };
  const reader = new RecordReader(path, info, parseMd(text), ctx, opts, diagnostics);
  const record = reader.read();
  return { record, diagnostics, ...(reader.candidates.length > 0 && record.fieldConfidence.artifacts !== 'front-matter' ? { candidates: reader.candidates } : {}) };
}

/**
 * Join casxi-build's first-parent log (oldest first, changes under progress/history, archived or
 * not): the PR and time that added each record and the PRs (or direct commits) that amended it
 * later. An archive move (lib/archive.ts) does not add the record and amends it only when it changed
 * the content. The adding PR is removed from `prs` and `mentionedPrs` (it is not named in the
 * record; docs/governance/metadata.md does not store it), except that a record whose adding PR carries its
 * work (`selfPr`: "本 PR 中的 ADR-0038", a delivery item without a PR number) lists it first in `prs`.
 * A record whose own PRs include another casxi-build PR is that PR's work: it is not `selfPr`, and
 * the adding PR stays out of `prs` (an `atlas/` PR of a koine batch, a koine PR a component
 * record's front matter names).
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
    if (r.addedBy) r.prs = r.prs.filter(p => p !== r.addedBy);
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

export interface ProposalMeta {
  /** Stable proposal id (`CAS-CTX-001`, `SYS-WAIT-001`), when the proposal has one. */
  id?: string;
  /** Specification version as written in the id bullet ("3"). */
  version?: string;
  family: 'cas-record' | 'sys-feature' | 'comparison' | 'selection' | 'position' | 'plan-change' | 'other';
  /** Owning task (krepi/kosmo: the 性质 bullet; CAS/SYS: the first feature/proof task). */
  task?: EntityId;
  tasks: EntityId[];
  batch?: number;
  criteria: string[];
  /** The front matter's task, batch, criteria and decided_by, each read when it has its shape (proposalHead). */
  head?: NonNullable<ProposalInfo['head']>;
}

export interface ProposalDoc extends Doc {
  proposal: ProposalMeta;
}

const PROPOSAL_ID = /(?<![A-Z0-9-])((?:CAS|SYS)-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3})(?![A-Z0-9-])/;

/**
 * The keys of a proposal's front matter (docs/governance/metadata.md, 提案; koine/0.3/A02/T00, 0.2's DD-168),
 * each read only with its shape, else left out: `task` a task id (also one without a stage version, as the frozen
 * System's `system/V06/T00`), `batch` a whole number from 1,
 * `criteria` a list of criterion keys (`D3`), `decided_by` a list of ADRs (`ADR-0058`). Undefined when none reads.
 */
export function proposalHead(data: Readonly<Record<string, unknown>> | undefined): ProposalMeta['head'] {
  if (!data) return undefined;
  const list = (v: unknown, re: RegExp) => (Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && re.test(x)) ? v as string[] : undefined);
  const task = typeof data.task === 'string' && /^[a-z]+\/(?:\d+\.\d+\/)?[A-Z]\d{2}\/T\d{2}$/.test(data.task) ? data.task : undefined;
  const batch = Number.isInteger(data.batch) && (data.batch as number) >= 1 ? data.batch as number : undefined;
  const criteria = list(data.criteria, /^D\d+$/);
  const decidedBy = list(data.decided_by, /^ADR-\d{4}$/);
  const head = { ...(task ? { task } : {}), ...(batch ? { batch } : {}), ...(criteria ? { criteria } : {}), ...(decidedBy ? { decidedBy } : {}) };
  return Object.keys(head).length > 0 ? head : undefined;
}

/** Proposal metadata from the H1 and header bullets (decided_by comes from ADR backlinks later); `head` from the front matter. */
export function parseProposalMeta(path: string, md: MdDoc): ProposalMeta {
  const h1 = md.title ?? '';
  const bullets = md.headerBullets();
  const idBullet = bullets.find(b => /提案 ID/.test(b.label));
  const id = PROPOSAL_ID.exec(h1)?.[1] ?? (idBullet ? PROPOSAL_ID.exec(idBullet.value)?.[1] : undefined);
  const version = idBullet ? /`[^`]+`\s*\/\s*(\d+)|规格版本：\s*(\d+)/.exec(idBullet.value) : undefined;
  const nature = bullets.find(b => b.label === '性质');
  const natureText = nature ? plainText(nature.value) : '';
  const base = posix.basename(path);
  const family: ProposalMeta['family'] = base.startsWith('cas-') ? 'cas-record'
    : id?.startsWith('SYS-') ? 'sys-feature'
    : /立场清单/.test(natureText) ? 'position'
    : /(?<!不是)比较提案/.test(natureText) ? 'comparison'
    : /选型提案/.test(natureText) ? 'selection'
    : /计划变更提案/.test(natureText) ? 'plan-change'
    : 'other';
  const taskBullets = bullets.filter(b => /^(?:功能任务 \/ 证明任务|执行责任|对应功能 \/ 证明任务|功能责任|证明责任)$/.test(b.label));
  const sources = nature ? [nature, ...taskBullets] : taskBullets;
  const tasks = uniq(sources.flatMap(b => workIdsIn(maskUrls(b.value)))).filter(t => /\/T\d{2}$/.test(t) || !nature);
  const batch = /批\s*(\d+)/.exec(natureText)?.[1];
  const crit = /(?:覆盖|对应)判据\s*(D\d+(?:\s*[–、]\s*D\d+)*)/.exec(natureText) ?? /\/T\d{2}\s*(?:批\s*\d+\s*的?\s*)?(D\d+(?:[–、]D\d+)*)/.exec(natureText);
  // The spec's front matter of a proposal is that of the files other than cas-*.md.
  const head = family === 'cas-record' ? undefined : proposalHead(md.frontMatter.data);
  return {
    ...(id ? { id } : {}),
    ...(version ? { version: version[1] ?? version[2] } : {}),
    family,
    ...(tasks[0] ? { task: tasks[0] } : {}),
    tasks,
    ...(batch ? { batch: Number(batch) } : {}),
    criteria: crit ? expandCriteria(crit[1].replace(/\s+/g, '')) : [],
    ...(head ? { head } : {}),
  };
}

/** Proposal as a Doc entity with its metadata (contentShard comes from sources/docs.ts on merge). */
export function parseProposal(path: string, text: string, ctx: ParseCtx): { doc: ProposalDoc; diagnostics: Diagnostic[] } {
  const { doc, md, diagnostics } = parseDoc(path, text, ctx);
  const proposal = parseProposalMeta(path, md);
  if (!proposal.task && proposal.family !== 'other') {
    diagnostics.push(diag('info', 'proposal-no-task', `${path}: no owning task in the header bullets`, ctx.src(path, 1)));
  }
  return { doc: { ...doc, proposal }, diagnostics };
}

// ---- extraction at casxi-build's head ----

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
 * The merges of a record are the merge commits of its own PRs (git): a merge it names that is
 * another PR's leaves `merges`, an own PR whose merge it does not name adds it; in merge order.
 * Legacy records are left as they are. Returns info diagnostics.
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
 * One commit, one id: a commit a record's `merges` or `baseline` writes with more than 7 digits
 * (`koine@0a7c2ef0` in the front matter) is named by its first 7, as text references, the timeline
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
 * filled and checked against git as described in the header; with `prose`, every record is read from its text
 * only (RecordOptions.prose), through the same steps.
 */
export async function readRecords(ctx: ExtractCtx, opts: Pick<RecordOptions, 'prose'> = {}): Promise<{ records: ParsedRecord[]; diagnostics: Diagnostic[] }> {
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
    const read = parseRecord(path, text, ctx, { paths, prs: { buildFloor: buildFloor[dir], maxMerged }, trees, rules, ...(opts.prose ? { prose: true } : {}) });
    diagnostics.push(...read.diagnostics);
    if (read.record) records.push(read.record);
    if (read.record && read.candidates) candidates.set(read.record.id, read.candidates);
  });
  diagnostics.push(...inferRecordSeries(records, ctx));
  attachRecordGit(records, log);
  diagnostics.push(...dedupeFindingActs(records, ctx));
  diagnostics.push(...reconcileMerges(records, merges, ctx));
  // Artifacts against git: paths only the merges can confirm, then every artifact at its commit.
  const git = gitArtifacts(ctx);
  await confirmCandidates(records, candidates, git);
  diagnostics.push(...await checkRecordArtifacts(records, git, ctx));
  await normalizeCommitIds(records, (repo, rev) => git.commit?.(repo, rev) ?? Promise.resolve(undefined));
  return { records, diagnostics };
}

/** HistoryRecord entities for progress/history/** and proposal Docs for docs/proposals/*.md (archived ones included). */
export async function extractRecords(ctx: ExtractCtx): Promise<Part> {
  const part = emptyPart();
  const proposalPaths = (await ctx.snap.listMarkdownByOriginalPath('docs/proposals/')).filter(p => /^docs\/proposals\/[^/]+\.md$/.test(originalPath(p)));
  const [{ records, diagnostics }, proposalTexts] = await Promise.all([
    readRecords(ctx),
    Promise.all(proposalPaths.map(p => ctx.snap.readText(p))),
  ]);
  part.diagnostics.push(...diagnostics);
  part.entities.push(...records);
  proposalPaths.forEach((path, i) => {
    const text = proposalTexts[i];
    if (text === undefined) return;
    const { doc, diagnostics } = parseProposal(path, text, ctx);
    part.diagnostics.push(...diagnostics);
    part.entities.push(doc);
  });
  return part;
}
