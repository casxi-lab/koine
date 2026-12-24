// First-parent reconstruction of casxi-build history: status changes, register additions and
// removals, document events, casxi-build pull requests, per-path times and burn-up series.
//
// One `git log --first-parent -m --raw -M` call lists every first-parent commit of casxi-build
// (oldest first) with the blobs it changed against its first parent. Only changed blobs are read
// (cat-file batch), and every parsed status page and record head is cached on disk by blob SHA, so
// a warm rebuild reads and parses almost nothing.
//
// History is replayed commit by commit. Each tracked page (progress/projects, progress/milestones,
// progress/archive, progress/README.md) is held as a parsed snapshot; the union over all pages
// gives the state of every task, milestone, R stage, finding, owner decision and checkpoint after
// each commit. Comparing the union before and after a commit gives exactly what that commit
// changed: a page moving to progress/archive/ changes nothing, a row that vanishes from every page
// is a removal (renumbering included, with a note). Paths are classified by their original paths
// (lib/archive.ts), so moving files to the archive directory adds or removes nothing.
// Non-first-parent traversal is never used: it produces false delete/re-add events (survey
// status.md, risks).
//
// The tasks of a record are its front matter's, and a casxi-build PR is about the tasks of the records
// it added (the join adds those whose records name it). A record without front matter is read by its H1,
// and a PR merged before koine's switch to the ledger by its title and branch, where old-reading/permit.ts
// lets them, judged by the effectivity table (T55) as it is after each commit.
//
// The status reader is header-driven (parse/md.ts tables): the ID column is `ID`, `Task ID`, `引用`
// or `阶段` (R stages), the status columns are `工作状态` and the first header starting with
// `验证结果`, and the note column is `说明` or one of its historical names. Free-text verification
// cells (`PASS，仅模拟：…`) contribute their leading vocabulary token. Drift is a Diagnostic, never
// an exception. Survey: casxi-atlas-survey/git.md §1–§3, status.md §2, §5, §6.

import { parseWorkId, versionOf } from '../shared/ids.ts';
import type {
  ChangeEvent, Commit, Day, Diagnostic, EntityId, FindingState, Md, ProjectId, PullRequest, RepoInfo, Result,
  StatusChange, Time, Timeline, Work,
} from '../shared/model.ts';
import { isArchiveMove, isPureArchiveMove, originalPath } from './lib/archive.ts';
import { BUILD, diag, emptyPart, firstParentHistory, sourceRef, type ExtractCtx, type Part } from './lib/context.ts';
import { splitFrontMatter } from '../parse/frontmatter.ts';
import { cached, ZERO_SHA, type GitChange, type GitCommit, type GitRepo } from './lib/git.ts';
import { isTrackedPage } from './lib/history.ts';
import { ofBlob } from './lib/memory.ts';
import { alternation, projectNames, projectPattern } from './lib/projects.ts';
import { resumeReplay } from './lib/replay-state.ts';
import { bindTable, LEGACY_FINGERPRINT, tableSpec, type BoundTable } from './lib/spec.ts';
import { vocab } from './lib/vocab.ts';
import { parseMd, plainText, type MdRow, type MdTable } from '../parse/md.ts';
import { commitUrl, prUrl } from './lib/repos.ts';
import { findingTablesOf } from './sources/stage-read.ts';
import { odTitle } from './sources/status.ts';
import { EFFECTIVITY_PAGE, effectivityTable, LEDGER_REFS, pageForm, ROLLED_BACK, SWITCHED, type EffectivityRow } from './lib/ledger-view.ts';
import {
  branchProject, inferPrTasks, inheritSameAs, OldReading, parseRecordHead, proseFindingState, sameAsOf, slugProject, titleProject, type Permit,
} from './old-reading/index.ts';

/**
 * Bump when a cached parse result (page snapshot, record head) changes shape or meaning (3: three-digit owner-decision
 * ids, OD-D108; 4: a record's tasks are its front matter's, its H1 kept as written, koine/0.3/A02/T01; 5: a finding
 * without the 状态 column keeps its 建议归属, whose wording the replay reads, the same task; 6: the findings are those of
 * the page's `## 发现登记`, their states the spec's, the same task; 7: four-digit finding and owner-decision ids,
 * koine/0.4/A00/T00 D5).
 */
export const TIMELINE_PARSER_VERSION = 7;

// ---------------------------------------------------------------------------------------------
// Result types (local extensions of the model are listed in the module report)

/** A point in casxi-build history. */
export interface When {
  t: Time;
  commit: string;
  pr?: EntityId;
}

/** StatusChange plus the removal marker: the row vanished from every tracked page. */
export interface StatusChangeX extends StatusChange {
  removed?: true;
}

/** ChangeEvent plus a note (why a row vanished, which page an alias lives on, …). */
export interface TimelineEvent extends ChangeEvent {
  note?: Md;
}

/** Creation and last change of one path (renames followed). */
export interface PathTimes {
  created: When;
  lastChanged: When;
  /** Number of first-parent commits that changed the path (creation and renames included). */
  changes: number;
  /** casxi-build PRs that changed the path, oldest first (the creating PR included). */
  prs: EntityId[];
  /** Earlier paths of the file, oldest first. */
  renamedFrom?: string[];
}

/** Lifetime of one finding or owner decision on the status pages. */
export interface RegisterTimes {
  kind: 'finding' | 'owner-decision';
  /** First appearance. */
  addedIn?: When;
  /** Last disappearance (findings: row deleted; owner decisions: left the open table), when not back. */
  removedIn?: When;
  /** Page that holds (or last held) the row. */
  page?: string;
  /** State after each change, oldest first (findings: FindingState; owner decisions: open/decided). */
  states: (When & { state: string })[];
  /** Owner decisions: the row as it last stood in an open table (`commit`: the last commit that
   *  changed the page while the row was there, so `line` is its line at that commit). */
  lastRow?: { question: Md; concerns: Md; recommendation?: Md; title: string; commit: string; page: string; line: number };
}

/** PullRequest plus where its title came from (local extension). */
export interface PullRequestX extends PullRequest {
  /** `body`: first merge-body line; `subject`: squash subject; `branch-commit`: oldest branch commit (body empty). */
  titleFrom?: 'body' | 'subject' | 'branch-commit' | 'branch';
}

export interface TimelineResult {
  timeline: Omit<Timeline, 'events'> & { events: TimelineEvent[] };
  /** casxi-build PullRequest entities (every PR merge on first-parent main) and Commit entities for first-parent commits without a PR. */
  part: Part;
  /** Status changes per task, milestone and R stage: first appearance, then only changes of 工作状态/验证结果. */
  statusHistory: Record<EntityId, StatusChangeX[]>;
  /** Every Markdown path at the head. */
  pathTimes: Record<string, PathTimes>;
  /** Every finding and owner decision that ever appeared on first-parent main. */
  registerTimes: Record<EntityId, RegisterTimes>;
  /** The leave each decision's `lastRow` may be read with (old-reading/permit.ts), at its commit: none of a page of the export. */
  rowPermits?: Map<EntityId, Permit>;
  /** The leave each koine PR's title and branch were read with for its project and tasks: of those merged before koine's switch. */
  prPermits?: Map<EntityId, Permit>;
  /** The leave a finding's `states` were read with, of one that had a row without the 状态 column. */
  statePermits?: Map<EntityId, Permit>;
}

// ---------------------------------------------------------------------------------------------
// Time (America/Los_Angeles, the project's time zone)

const LA_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  timeZoneName: 'longOffset',
});

function laParts(epochSeconds: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of LA_PARTS.formatToParts(new Date(epochSeconds * 1000))) out[p.type] = p.value;
  return out;
}

/** ISO 8601 time in America/Los_Angeles with its offset, e.g. "2026-11-11T20:07:51-08:00". */
export function laTime(epochSeconds: number): Time {
  const p = laParts(epochSeconds);
  const off = (p.timeZoneName ?? 'GMT').replace(/^GMT/, '') || '+00:00';
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${off}`;
}

/** Calendar day in America/Los_Angeles. */
export function laDay(epochSeconds: number): Day {
  const p = laParts(epochSeconds);
  return `${p.year}-${p.month}-${p.day}`;
}

/** The calendar day after `day`. */
export function nextDay(day: Day): Day {
  return new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}

/** Epoch seconds of an ISO time (any offset). */
export function epochOf(t: Time): number {
  return Math.floor(Date.parse(t) / 1000);
}

// ---------------------------------------------------------------------------------------------
// Status page snapshots (pure; cached by blob SHA)

export interface SnapRow {
  id: EntityId;
  kind: 'task' | 'milestone' | 'stage';
  work?: Work;
  result?: Result;
  note?: Md;
  line: number;
}

export interface SnapFinding {
  id: EntityId;
  state: FindingState;
  stateSource: 'column' | 'prose' | 'none';
  /** 建议归属 of a row of a table without the 状态 column, as plain text, until its wording is read (wordedSnapshot). */
  owner?: string;
  /** `同 KD-34`, and the finding whose state a row without its own state repeats (old-reading/status.ts inheritSameAs). */
  sameAs?: EntityId[];
  stateFrom?: EntityId;
  day?: Day;
  /** Plain text of 发现 (short excerpt for event titles). */
  text: string;
  line: number;
}

export interface SnapOd {
  id: EntityId;
  state: 'open' | 'decided';
  /** Plain text of 待决定事项 (or 结论 in a decided table), short excerpt. */
  text: string;
  line: number;
  /** Open rows: the cells as written (待决定事项, 涉及…, …决定前的处理) and the title (status.ts odTitle). */
  question?: Md;
  concerns?: Md;
  recommendation?: Md;
  title?: string;
}

export interface SnapCheckpoint {
  tag: string;
  /** Commit the tag points to, as the 标签 cell writes it (short SHA); absent while 未打. */
  tagged?: string;
  cell: Md;
  line: number;
}

export interface SnapDiagnostic {
  level: Diagnostic['level'];
  code: string;
  message: string;
  line?: number;
}

/** What the timeline needs from one version of a page; JSON-serialisable (cached). */
export interface PageSnapshot {
  rows: SnapRow[];
  findings: SnapFinding[];
  ods: SnapOd[];
  checkpoints: SnapCheckpoint[];
  diagnostics: SnapDiagnostic[];
}

/** Work ids over the whole history, of the paged projects (lib/projects.ts; system/M04 and cas/M02 have no stage). */
const historyId = () => projectPattern('history-id', p => new RegExp(`^(?:${alternation(p.paged)})(?:\\/\\d+\\.\\d+)?\\/[A-Z]\\d{2}(?:\\/T\\d{2})?$`));
const STAGE_CELL = /^(R\d{2})(?:\s|$)/;
const OD_ID = /^OD-[A-Z]?\d{2,4}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TAG_RE = /^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/;

const unticked = (s: string) => s.replace(/`/g, '').trim();

function excerpt(s: string, n = 60): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length <= n ? one : `${one.slice(0, n - 1)}…`;
}

/**
 * Parse the registers of one status page version (snapshotColumns) and read the wording of its findings (wordedSnapshot):
 * a text read on its own, by default as before the switch.
 */
export function parseStatusSnapshot(text: string, old = new OldReading()): PageSnapshot {
  const snap = snapshotColumns(text);
  const permit = worded(snap) ? old.permit({ kind: 'page', file: '', project: 'koine' }) : undefined;
  return permit ? wordedSnapshot(permit, snap) : snap;
}

/** Whether the snapshot has a finding whose state only its 建议归属 words. */
const worded = (snap: PageSnapshot) => snap.findings.some(f => f.owner !== undefined);

/** The snapshot with the states its findings' 建议归属 words, in tables without the 状态 column (old-reading/). */
function wordedSnapshot(permit: Permit, snap: PageSnapshot): PageSnapshot {
  const findings = snap.findings.map(({ owner, ...f }): SnapFinding => {
    if (owner === undefined) return f;
    const state = proseFindingState(permit, owner);
    const same = sameAsOf(permit, owner);
    return { ...f, ...(state ? { state, stateSource: 'prose' as const } : {}), ...(same.length > 0 ? { sameAs: same } : {}) };
  });
  inheritSameAs(permit, findings);
  return { ...snap, findings };
}

/**
 * Parse the registers of one status page version by their columns: milestone/task/R-stage status rows (T08, T09,
 * T17), findings (T14, the tables sources/stage-read.ts findingTablesOf tells as the checks and the reader of the current
 * pages take them, with the states of the spec: no version ever had another table or state, 0.3's DD-267 (b)), owner
 * decisions (T12, T13) and version checkpoints (T11), with the old headers of lib/legacy.ts (a version in history). Pure; `text` is any commit's version of the page,
 * read with the run's table spec (lib/spec.ts).
 */
export function snapshotColumns(text: string): PageSnapshot {
  const doc = parseMd(text);
  const v = vocab();
  const snap: PageSnapshot = { rows: [], findings: [], ods: [], checkpoints: [], diagnostics: [] };
  const d = (level: Diagnostic['level'], code: string, message: string, line?: number) =>
    snap.diagnostics.push(line !== undefined ? { level, code, message, line } : { level, code, message });
  const seenRows = new Set<string>(), seenFindings = new Set<string>(), seenOds = new Set<string>(), seenTags = new Set<string>();
  const width = (t: MdTable, row: MdRow) => {
    if (row.cells.length !== t.headers.length) {
      d('warning', 'table-row-width', `row has ${row.cells.length} cells, the header ${t.headers.length} (${t.headers.join(' | ')})`, row.line);
    }
  };

  const plainOf = (b: BoundTable, row: MdRow, i: number) => (b.col(i) === -1 ? undefined : row.plain[b.col(i)]);
  const registers = new Map(findingTablesOf(doc, true).map(x => [x.t, x]));
  for (const t of doc.tables()) {
    const hs = t.headers.map(h => h.trim());

    // Status rows: the id, 工作状态, 验证结果 and 说明 of T08 and T09 (the R stages of T17: no note column).
    const st = bindTable(t, ['T08', 'T09', 'T17'], true);
    if (st) {
      const idCol = st.col(0), workCol = st.col(1), resultCol = st.col(2);
      const stages = st.type === 'T17';
      const noteCol = stages ? -1 : st.col(3);
      for (const row of t.rows) {
        width(t, row);
        const idPlain = unticked(row.plain[idCol] ?? '');
        let id: string | undefined, kind: SnapRow['kind'] | undefined;
        if (stages) {
          const m = STAGE_CELL.exec(idPlain);
          if (m) { id = m[1]; kind = 'stage'; }
        } else if (historyId().test(idPlain)) {
          id = idPlain;
          kind = /\/T\d{2}$/.test(idPlain) ? 'task' : 'milestone';
        }
        if (!id || !kind) {
          if (idPlain !== '' && idPlain !== '—') d('info', 'status-row-id', `status row "${excerpt(idPlain, 40)}" has no work id`, row.line);
          continue;
        }
        if (seenRows.has(id)) {
          d('warning', 'status-row-duplicate', `${id} has more than one status row on the page; the first is kept`, row.line);
          continue;
        }
        seenRows.add(id);
        const workPlain = unticked(row.plain[workCol] ?? '');
        const resultPlain = unticked(row.plain[resultCol] ?? '');
        const work = v.workToken.exec(workPlain)?.[1] as Work | undefined;
        const result = v.resultToken.exec(resultPlain)?.[1] as Result | undefined;
        if (!work) d('warning', 'status-vocabulary', `${id}: 工作状态 "${excerpt(workPlain, 40)}" is not in the vocabulary`, row.line);
        if (!result) d('warning', 'status-vocabulary', `${id}: ${hs[resultCol]} "${excerpt(resultPlain, 40)}" is not in the vocabulary`, row.line);
        // Early pages (`验证结果与验收条件`) keep the condition after the token; it is the note there.
        let note = noteCol !== -1 ? row.cells[noteCol] : undefined;
        if (note === undefined && result && resultPlain !== result) note = row.cells[resultCol];
        const r: SnapRow = { id, kind, line: row.line };
        if (work) r.work = work;
        if (result) r.result = result;
        if (note !== undefined && note !== '') r.note = note;
        snap.rows.push(r);
      }
      continue;
    }

    // T14: 编号, 日期, 状态, 来源, 发现, 建议归属, 承接任务.
    const { bound: fb, disposed: resolvedTable } = registers.get(t) ?? {};
    if (fb) {
      const stateCol = fb.col(2);
      for (const row of t.rows) {
        width(t, row);
        const id = unticked(plainOf(fb, row, 0) ?? '');
        if (!v.findingId.test(id)) {
          d('info', 'finding-bad-id', `finding id "${excerpt(id, 40)}"`, row.line);
          continue;
        }
        if (seenFindings.has(id)) {
          d('warning', 'finding-duplicate', `${id} has more than one row on the page; the first is kept`, row.line);
          continue;
        }
        seenFindings.add(id);
        let state: FindingState = 'open';
        let stateSource: SnapFinding['stateSource'] = 'none';
        if (stateCol !== -1) {
          stateSource = 'column';
          const value = unticked(row.plain[stateCol] ?? '').toUpperCase();
          state = v.findingStates[value] ?? 'unknown';
          if (state === 'unknown') d('warning', 'finding-state-vocabulary', `${id}: 状态 "${excerpt(value, 30)}" is not in the vocabulary`, row.line);
        } else if (resolvedTable) {
          state = 'resolved';
          stateSource = 'prose';
        }
        const day = (plainOf(fb, row, 1) ?? '').trim();
        const f: SnapFinding = { id, state, stateSource, text: excerpt(plainOf(fb, row, 4) ?? ''), line: row.line };
        if (stateCol === -1) f.owner = plainOf(fb, row, 5) ?? '';
        if (DAY_RE.test(day)) f.day = day;
        snap.findings.push(f);
      }
      continue;
    }

    // T12 (编号, 待决定事项, 涉及的任务与判据, 推荐默认值与决定前的处理); T13 (编号, 决定日期, 结论, 记入) under 已决定.
    const decidedTable = t.sectionPath.some(s => s.trim() === '已决定');
    const ob = bindTable(t, decidedTable ? ['T12', 'T13'] : 'T12', true);
    if (ob) {
      const open = ob.type === 'T12';
      for (const row of t.rows) {
        width(t, row);
        const id = unticked(plainOf(ob, row, 0) ?? '');
        if (!OD_ID.test(id)) {
          d('info', 'od-bad-id', `owner decision id "${excerpt(id, 40)}"`, row.line);
          continue;
        }
        if (seenOds.has(id)) {
          d('warning', 'od-duplicate', `${id} has more than one row on the page; the first is kept`, row.line);
          continue;
        }
        seenOds.add(id);
        const text = plainOf(ob, row, open ? 1 : 2) ?? '';
        const od: SnapOd = { id, state: decidedTable ? 'decided' : 'open', text: excerpt(text), line: row.line };
        if (!decidedTable && open) {
          const concernsCol = ob.col(2), recCol = ob.col(3);
          od.question = ob.col(1) === -1 ? '' : row.cells[ob.col(1)] ?? '';
          od.concerns = concernsCol !== -1 ? row.cells[concernsCol] ?? '' : '';
          if (recCol !== -1 && row.cells[recCol] !== undefined) od.recommendation = row.cells[recCol];
          od.title = odTitle(text || id);
        }
        snap.ods.push(od);
      }
      continue;
    }

    // T11: 版本（标签）, 标签, 收据.
    const cb = bindTable(t, 'T11', true);
    if (cb) {
      for (const row of t.rows) {
        width(t, row);
        const tag = unticked(plainOf(cb, row, 0) ?? '');
        if (!TAG_RE.test(tag)) {
          d('info', 'checkpoint-bad-tag', `checkpoint "${excerpt(tag, 40)}" is not a version tag`, row.line);
          continue;
        }
        if (seenTags.has(tag)) continue;
        seenTags.add(tag);
        const cell = cb.col(1) === -1 ? '' : row.cells[cb.col(1)] ?? '';
        const plain = unticked(plainOf(cb, row, 1) ?? '');
        const c: SnapCheckpoint = { tag, cell, line: row.line };
        if (!plain.startsWith('未打')) {
          const m = /→\s*([0-9a-f]{7,40})(?![0-9A-Za-z_])/.exec(plain);
          if (m) c.tagged = m[1];
          else d('info', 'checkpoint-tag-cell', `${tag}: 标签 "${excerpt(plain, 60)}" names no commit`, row.line);
        }
        snap.checkpoints.push(c);
      }
    }
  }
  return snap;
}

/** Paths whose status tables the timeline follows (by original path); defined with the history it replays. */
export { isTrackedPage };

/** Lower is preferred when one id is on several pages at once. */
function pageRank(page: string): number {
  const path = originalPath(page);
  if (path.startsWith('progress/projects/') || isRenderedPage(path)) return 0;
  if (path.startsWith('progress/milestones/')) return 1;
  if (path === 'progress/README.md') return 2;
  if (path.startsWith('progress/archive/')) return 3;
  return 4;
}

/**
 * Project a status page belongs to (`progress/projects/cas-features.md` → cas): a project of the key table
 * (lib/projects.ts), a paged one under progress/projects/, any under progress/archive/, a founded one's rendered page.
 */
export function pageProject(path: string): ProjectId | undefined {
  const p = projectNames();
  const m = /^progress\/(projects|archive)\/([a-z]+)(?:-[^/]*)?\.md$/.exec(originalPath(path));
  if (m) return (m[1] === 'archive' ? p.all : p.paged).includes(m[2]) ? m[2] : undefined;
  const r = /^snapshot\/([a-z]+)-\d+\.\d+\/status\.md$/.exec(path);
  return r && p.founded.includes(r[1]) ? r[1] : undefined;
}

/**
 * Stage of a status page or stage plan (`progress/projects/kalyx-0.2.md`, `plans/kalyx-0.2.md` → "0.2"), also of a
 * milestone page of one split by milestone (`plans/krepi-0.1-f02.md`, ADR-0066).
 */
function pathStage(path: string): { project: string; stage?: string } | undefined {
  const m = /^(?:progress\/(?:projects|(archive))|plans(?:\/(archive))?)\/([a-z]+)(?:-(\d+\.\d+))?(?:-[a-z]\d{2}|-[a-z-]+)?\.md$/.exec(originalPath(path));
  if (!m || !(m[1] ?? m[2] ? projectNames().all : projectNames().paged).includes(m[3])) return undefined;
  return { project: m[3], ...(m[4] ? { stage: m[4] } : {}) };
}

// ---------------------------------------------------------------------------------------------
// History record heads (pure; cached by blob SHA)

export interface RecordHead {
  /** Plain H1 text. */
  title?: string;
  /** The H1 as written, without `# `. */
  h1?: string;
  /** The tasks its front matter names (`task`, `tasks`), none without the keys. */
  tasks: EntityId[];
  /** It has front matter (of the old reading of an H1: false). */
  fromFrontMatter: boolean;
}

/** Title and tasks of a history record or ADR: the H1 (one of the first 30 lines of the body) and its front matter. */
export function recordHead(text: string): RecordHead {
  const fm = splitFrontMatter(text);
  const h1 = fm.body.split('\n').slice(0, 30).find(l => /^# \S/.test(l))?.slice(2).trim();
  const list = [fm.data?.task, ...(Array.isArray(fm.data?.tasks) ? fm.data.tasks : [])].filter((x): x is string => typeof x === 'string');
  return {
    ...(h1 ? { title: plainText(h1), h1 } : {}),
    tasks: [...new Set(list.filter(x => parseWorkId(x)?.isTask))],
    fromFrontMatter: fm.data !== undefined || fm.error !== undefined,
  };
}

// ---------------------------------------------------------------------------------------------
// Replay

/** Reads blobs for the replay; buildTimeline wires it to git and the on-disk cache. */
export interface ReplayIO {
  page(blob: string, path: string): Promise<PageSnapshot>;
  head(blob: string, path: string): Promise<RecordHead>;
  /** The effectivity table and the export (koine/0.3/A05/T02 D3); without it no project is switched, and history is read from the pages alone. */
  ledger?: LedgerHistory;
}

/**
 * What the replay reads of the ledger (koine/0.3/A05/T02 D3): the rows of a version of the ledger effectivity table (a
 * project whose 状态 is 台账 is switched, at the row's stage), and the rendered page of a switched stage at a time (the
 * newest `ledger` branch commit that was there by then, and the page's blob in it).
 */
export interface LedgerHistory {
  rows(blob: string): Promise<EffectivityRow[]>;
  page(project: string, stage: string, ct: number): Promise<{ blob: string; commit: string } | undefined>;
}

/** A switched stage's rendered page as the replay holds it: a tracked page that is no file of koine. */
const RENDERED_PAGE = /^snapshot\/([a-z]+)-(\d+\.\d+)\/status\.md$/;
const isRenderedPage = (path: string) => RENDERED_PAGE.test(path);
const tracked = (path: string) => isTrackedPage(path) || isRenderedPage(path);

export interface ReplayOptions {
  repo?: string;
  /** Versions whose burn-up is computed: projects whose task ids carry a stage (default the founded projects
   *  and the frozen cas 0.5 and kyma 0.1, lib/projects.ts withStages, so as-of reads their counts on past days
   *  too). */
  burnupProjects?: readonly string[];
  /** Last day of the burn-up series (default: the day of the last commit). */
  lastDay?: Day;
  /** Counts what the old reading reads (old-reading/permit.ts); each commit is judged by its own table. */
  old?: OldReading;
}

/** Everything the replay derives; buildTimeline turns it into the TimelineResult. */
export interface Replay {
  commits: Timeline['commits'];
  events: TimelineEvent[];
  statusHistory: Record<EntityId, StatusChangeX[]>;
  pathTimes: Record<string, PathTimes>;
  registerTimes: Record<EntityId, RegisterTimes>;
  /** TimelineResult.rowPermits, prPermits and statePermits. */
  rowPermits: Map<EntityId, Permit>;
  prPermits: Map<EntityId, Permit>;
  statePermits: Map<EntityId, Permit>;
  burnup: Timeline['burnup'];
  /** Per PR commit: what inference needs. */
  prs: { commit: GitCommit; when: When; files: string[]; records: string[]; recordTasks: EntityId[]; stages: Map<string, string[]>; tasks: EntityId[]; project?: ProjectId }[];
  /** First-parent commits without a PR. */
  plain: { commit: GitCommit; when: When }[];
  diagnostics: Diagnostic[];
  /** Latest snapshot per tracked page (at the last commit). */
  pages: Map<string, PageSnapshot>;
  /** Current state per row id (at the last commit; unreadable cells carry the previous value). */
  rows: Map<EntityId, SnapRow & { page: string }>;
}

type Counts = { total: number; complete: number; inProgress: number; blocked: number };
type Eff = { kind: SnapRow['kind']; work?: Work; result?: Result };

const RECORD_PATH = /^progress\/history\/.+\.md$/;
const ADR_PATH = /^docs\/decisions\/(\d{4})-[^/]+\.md$/;
/**
 * The project and stage of a stage plan: plans/<p>-<x.y>.md of a paged project, or plans/archive/<p>-<x.y>.md of any
 * project of the key table (lib/projects.ts).
 */
function stagePlan(path: string): [string, string] | undefined {
  const m = /^plans\/(archive\/)?([a-z]+)-(\d+\.\d+)\.md$/.exec(path);
  return m && (m[1] ? projectNames().all : projectNames().paged).includes(m[2]) ? [m[2], m[3]] : undefined;
}
/** A milestone page of a stage plan split by milestone (ADR-0066): its changes are changes of the stage plan. */
const milestonePlan = () => projectPattern('milestone-plan', p => new RegExp(`^plans\\/(${alternation(p.staged)})-(\\d+\\.\\d+)-[a-z]\\d{2}\\.md$`));
const MIGRATION_PLAN = /^plans\/(?:archive\/)?(?:[a-z]+-)?id-migration\.md$/;
/** The project of a record directory: a paged project's own (lib/projects.ts); maintenance and roadmap are koine's. */
const recordProject = (dir: string): ProjectId | undefined =>
  (projectNames().paged.includes(dir) ? dir : dir === 'maintenance' || dir === 'roadmap' ? 'build' : undefined);
const KIND_ORDER: Record<ChangeEvent['kind'], number> = {
  'version-instantiated': 0, 'plan-changed': 1, 'adr-added': 2, 'adr-amended': 3, 'record-added': 4,
  'task-added': 5, 'milestone-status': 6, 'task-status': 7, 'task-removed': 8, 'checkpoint-tagged': 9,
  'finding-added': 10, 'finding-state': 11, 'finding-removed': 12, 'od-added': 13, 'od-removed': 14,
  'component-pr': 15, 'tag': 16,
};

const stateOf = (r: { work?: Work; result?: Result }) => `${r.work ?? '?'} / ${r.result ?? '?'}`;
const workProject = (id: string) => parseWorkId(id)?.project as ProjectId | undefined;

interface Indexed {
  rows: Map<string, SnapRow>;
  findings: Map<string, SnapFinding>;
  ods: Map<string, SnapOd>;
  checkpoints: Map<string, SnapCheckpoint>;
}

function indexSnapshot(path: string, s: PageSnapshot): Indexed {
  const project = pageProject(path);
  return {
    rows: new Map(s.rows.map(r => [r.id, r])),
    findings: new Map(s.findings.map(f => [f.id, f])),
    ods: new Map(s.ods.map(o => [o.id, o])),
    checkpoints: new Map(project ? s.checkpoints.map(c => [`${project}@${c.tag}`, c]) : []),
  };
}

type Kind = keyof Indexed;
const KINDS: Kind[] = ['rows', 'findings', 'ods', 'checkpoints'];

/** The union of all tracked pages: which pages hold each key, and the preferred holder's item. */
class Union {
  readonly pages = new Map<string, { snap: PageSnapshot; idx: Indexed }>();
  private holders: Record<Kind, Map<string, Set<string>>> = { rows: new Map(), findings: new Map(), ods: new Map(), checkpoints: new Map() };

  keysOf(path: string): Record<Kind, string[]> {
    const p = this.pages.get(path);
    const out = { rows: [], findings: [], ods: [], checkpoints: [] } as Record<Kind, string[]>;
    if (p) for (const k of KINDS) out[k] = [...p.idx[k].keys()];
    return out;
  }

  set(path: string, snap: PageSnapshot): void {
    this.remove(path);
    const idx = indexSnapshot(path, snap);
    this.pages.set(path, { snap, idx });
    for (const k of KINDS) {
      for (const key of idx[k].keys()) {
        let s = this.holders[k].get(key);
        if (!s) this.holders[k].set(key, (s = new Set()));
        s.add(path);
      }
    }
  }

  remove(path: string): void {
    const p = this.pages.get(path);
    if (!p) return;
    for (const k of KINDS) for (const key of p.idx[k].keys()) this.holders[k].get(key)?.delete(path);
    this.pages.delete(path);
  }

  /** Preferred holder of `key` (projects/ over milestones/ over README over archive/, then path order). */
  holder(kind: Kind, key: string): string | undefined {
    const s = this.holders[kind].get(key);
    if (!s || s.size === 0) return undefined;
    return [...s].sort((a, b) => pageRank(a) - pageRank(b) || originalPath(a).localeCompare(originalPath(b)) || a.localeCompare(b))[0];
  }

  get<K extends Kind>(kind: K, key: string): { item: Indexed[K] extends Map<string, infer V> ? V : never; page: string } | undefined {
    const page = this.holder(kind, key);
    if (!page) return undefined;
    const item = this.pages.get(page)!.idx[kind].get(key);
    return item ? { item: item as never, page } : undefined;
  }
}

/**
 * Replay first-parent history (oldest first). `log` must be the output of
 * `GitRepo.firstParentLog(head)` or `firstParentHistory(ctx)` (changes against the first parent,
 * renames detected; lib/history.ts).
 */
export async function replayHistory(log: GitCommit[], io: ReplayIO, opts: ReplayOptions = {}): Promise<Replay> {
  const repo = opts.repo ?? BUILD;
  const burnupProjects = new Set(opts.burnupProjects ?? projectNames().withStages);
  const union = new Union();
  const out: Replay = {
    commits: [], events: [], statusHistory: {}, pathTimes: {}, registerTimes: {}, rowPermits: new Map(), prPermits: new Map(), statePermits: new Map(), burnup: {},
    prs: [], plain: [], diagnostics: [], pages: new Map(), rows: new Map(),
  };
  const firstSeen = new Map<string, number>();       // row id → commit index of first appearance
  const knownStages = new Map<string, Set<string>>(); // project → stages ("" = unstaged) its ids had so far
  const effective = new Map<string, Eff>();           // row id → state after the last commit (carried forward)
  const counts = new Map<string, Counts>();           // version → current task counts
  const dayPoints = new Map<string, Map<Day, Counts>>();
  const adrCanonical = new Map<string, string>();     // ADR number → canonical path
  const rawDiags: { d: SnapDiagnostic; path: string; commit: string; blob: string }[] = [];
  const blobOfPage = new Map<string, string>();      // tracked page → blob at the current commit
  const reportedBlobs = new Set<string>();            // page blobs whose diagnostics were collected
  let switched = new Map<string, string>();           // switched project → stage, after the last commit (koine/0.3/A05/T02 D3)
  const since = new Map<string, string>();            // project switched, or rolled back since → the stage it switched at
  const ledgerCommitOf = new Map<string, string>();   // rendered page blob → the ledger commit it was read at
  let old = (opts.old ?? new OldReading()).at([]);    // what the old reading may read after the last commit
  /** The leave to read the wording of a status page as it is after the last commit. */
  const pagePermit = (path: string): Permit | undefined => {
    const at = pathStage(path);
    const from = at && since.get(at.project);
    return old.permit({ kind: 'page', file: path, project: at?.project ?? 'koine', ...(at?.stage ? { stage: at.stage } : {}), ...(from ? { since: from } : {}) });
  };

  // CANCELLED tasks are not counted (as join.ts countTasks): cas 0.5 cancelled 60 rows on 2026-11-06.
  const bump = (version: string | undefined, r: Eff | undefined, sign: 1 | -1) => {
    if (!version || !r || r.kind !== 'task' || r.work === 'CANCELLED') return;
    let c = counts.get(version);
    if (!c) counts.set(version, (c = { total: 0, complete: 0, inProgress: 0, blocked: 0 }));
    c.total += sign;
    if (r.work === 'COMPLETE') c.complete += sign;
    else if (r.work === 'IN PROGRESS') c.inProgress += sign;
    else if (r.work === 'BLOCKED') c.blocked += sign;
  };
  const burnupVersion = (id: string): string | undefined => {
    const v = versionOf(id);
    return v && burnupProjects.has(v.split('@')[0]) ? v : undefined;
  };

  // A session goes on where its last replay ended: a map, set or list here that one commit leaves to the next is in `held`.
  const resumed = await resumeReplay(log, io, opts, { out, union, held: { firstSeen, knownStages, effective, counts, dayPoints, adrCanonical, rawDiags, blobOfPage, reportedBlobs, since, ledgerCommitOf } });
  if (resumed) ({ io, old, switched } = resumed);
  for (let ci = resumed?.from ?? 0; ci < log.length; ci++) {
    const c = log[ci];
    const when: When = { t: laTime(c.ct), commit: c.sha, ...(c.pr ? { pr: `${repo}#${c.pr.number}` } : {}) };
    const day = laDay(c.ct);
    const title = c.pr?.title ?? c.subject;
    out.commits.push({ sha: c.sha, t: when.t, ...(when.pr ? { pr: when.pr } : {}), title });
    const events: TimelineEvent[] = [];
    const ev = (kind: ChangeEvent['kind'], entity: EntityId, evTitle: string, extra: Partial<TimelineEvent> = {}) => {
      const e: TimelineEvent = {
        id: `${c.sha.slice(0, 10)}:${kind}:${entity}`, t: when.t, day, commit: c.sha,
        ...(when.pr ? { pr: when.pr } : {}), kind, entity, title: evTitle, ...extra,
      };
      if (e.project === undefined) delete e.project;
      events.push(e);
    };

    // ---- per-path times (Markdown files)
    for (const ch of c.changes) {
      if (ch.oldPath && ch.oldPath.endsWith('.md') && (ch.status === 'R')) {
        const prev = out.pathTimes[ch.oldPath];
        delete out.pathTimes[ch.oldPath];
        if (prev && isPureArchiveMove(ch)) {
          out.pathTimes[ch.path] = { ...prev, renamedFrom: [...(prev.renamedFrom ?? []), ch.oldPath] };
        } else if (ch.path.endsWith('.md')) {
          const base = prev ?? { created: when, lastChanged: when, changes: 0, prs: [] };
          out.pathTimes[ch.path] = {
            ...base, lastChanged: when, changes: base.changes + 1,
            prs: when.pr && !base.prs.includes(when.pr) ? [...base.prs, when.pr] : base.prs,
            renamedFrom: [...(base.renamedFrom ?? []), ch.oldPath],
          };
        }
        continue;
      }
      if (!ch.path.endsWith('.md')) continue;
      if (ch.status === 'D') { delete out.pathTimes[ch.path]; continue; }
      const prev = ch.status === 'A' || ch.status === 'C' ? undefined : out.pathTimes[ch.path];
      out.pathTimes[ch.path] = prev
        ? { ...prev, lastChanged: when, changes: prev.changes + 1, prs: when.pr && !prev.prs.includes(when.pr) ? [...prev.prs, when.pr] : prev.prs }
        : { created: when, lastChanged: when, changes: 1, prs: when.pr ? [when.pr] : [] };
    }

    // ---- the effectivity table after this commit: which projects are switched, and what the old reading may read
    const table = io.ledger && c.changes.find(ch => ch.path === EFFECTIVITY_PAGE);
    if (table) {
      const rows = table.status === 'D' ? [] : await io.ledger!.rows(table.blob);
      const now = new Map(rows.filter(r => r.state === SWITCHED).map(r => [r.project, r.stage]));
      // A project rolled back keeps the stage it switched at; one that switches again has a new one.
      for (const p of [...since.keys()]) if (!rows.some(r => r.project === p && (r.state === SWITCHED || r.state === ROLLED_BACK))) since.delete(p);
      for (const [p, stage] of now) if (!switched.has(p)) since.set(p, stage);
      switched = now;
      old = old.at(rows);
    }

    // ---- documents: ADRs, records, stage plans
    const recordsAdded: string[] = [];
    const recordTasks: string[] = [];
    for (const ch of c.changes) {
      if (isPureArchiveMove(ch)) continue;
      const adr = ADR_PATH.exec(ch.path);
      if (adr) {
        const n = adr[1], id = `ADR-${n}`;
        if (ch.status === 'D') {
          if (adrCanonical.get(n) === ch.path) adrCanonical.delete(n);
          continue;
        }
        if (ch.status === 'R' && ch.oldPath && adrCanonical.get(ADR_PATH.exec(ch.oldPath)?.[1] ?? '') === ch.oldPath) {
          adrCanonical.delete(ADR_PATH.exec(ch.oldPath)![1]);
          adrCanonical.set(n, ch.path);
          ev('adr-amended', id, `${id} 改名为 ${ch.path}`, { from: ch.oldPath, to: ch.path });
          continue;
        }
        const canon = adrCanonical.get(n);
        if (ch.status === 'A' || ch.status === 'C' || (ch.status === 'R' && !canon)) {
          if (canon && canon !== ch.path) {
            out.diagnostics.push(diag('info', 'timeline-adr-alias', `${ch.path} reuses ${id} (already ${canon}); no adr-added event`, sourceRef(repo, c.sha, ch.path)));
            continue;
          }
          adrCanonical.set(n, ch.path);
          const head = await io.head(ch.blob, ch.path);
          ev('adr-added', id, `新增 ${head.title ?? id}`, { to: ch.path });
        } else if (canon === ch.path) {
          ev('adr-amended', id, `修订 ${id}${c.pr?.title ? `：${c.pr.title}` : ''}`, { to: ch.path });
        }
        continue;
      }
      const record = originalPath(ch.path);
      if (RECORD_PATH.test(record)) {
        const added = ch.status === 'A' || ch.status === 'C' || (ch.status === 'R' && !RECORD_PATH.test(originalPath(ch.oldPath ?? '')));
        if (!added) continue;
        const read = await io.head(ch.blob, ch.path);
        const permit = old.permit({ kind: 'record', file: record, head: read.fromFrontMatter });
        const head = permit && read.h1 ? parseRecordHead(permit, `# ${read.h1}`) : read;
        recordsAdded.push(record);
        for (const t of head.tasks) if (!recordTasks.includes(t)) recordTasks.push(t);
        const dir = record.split('/')[2] ?? '';
        const project = recordProject(dir.replace(/\.md$/, '')) ?? (dir === 'linear.md' ? 'system' : undefined);
        ev('record-added', record, `新增记录：${head.title ?? record}`, project ? { project } : {});
        continue;
      }
      const plan = stagePlan(originalPath(ch.path));
      const oldPlan = ch.oldPath ? stagePlan(originalPath(ch.oldPath)) : undefined;
      const page = milestonePlan().exec(originalPath(ch.path)) ?? (ch.oldPath ? milestonePlan().exec(originalPath(ch.oldPath)) : null);
      if (!plan && !oldPlan && page) {
        // One plan-changed event per stage and commit, whichever of its pages changed (the index page's comes first).
        const [, p, v] = page;
        const id = `${p}@${v}`;
        if (!events.some(e => e.entity === id && (e.kind === 'plan-changed' || e.kind === 'version-instantiated'))
            && !c.changes.some(x => stagePlan(originalPath(x.path))?.join('@') === id)) {
          ev('plan-changed', id, `${p} ${v} 阶段计划变更${c.pr?.title ? `：${c.pr.title}` : ''}`, { project: p as ProjectId });
        }
        continue;
      }
      if (plan || oldPlan) {
        const [p, v] = (plan ?? oldPlan)!;
        const id = `${p}@${v}`;
        const project = p as ProjectId;
        if (ch.status === 'A' || ch.status === 'C') {
          ev('version-instantiated', id, `${p} ${v} 实例化（${ch.path}）`, { project, to: ch.path });
        } else if (ch.status === 'R' && !isArchiveMove(ch)) {
          ev('plan-changed', id, `${p} ${v} 阶段计划移到 ${ch.path}${c.pr?.title ? `：${c.pr.title}` : ''}`, { project, from: ch.oldPath, to: ch.path });
        } else if (ch.status === 'D') {
          ev('plan-changed', id, `${p} ${v} 阶段计划删除（${ch.path}）`, { project, from: ch.path });
        } else {
          ev('plan-changed', id, `${p} ${v} 阶段计划变更${c.pr?.title ? `：${c.pr.title}` : ''}`, { project });
        }
      }
    }

    // ---- status pages; a switched project's current stage (the ledger effectivity table at this commit) is read from
    // its rendered page in the export as it was at this commit's time, held as one more tracked page (its pointer pages
    // hold no rows), and its rows go back to the pages when a rollback leaves the table (koine/0.3/A05/T02 D3)
    const pageChanges = pageChangesOf(c.changes);
    if (io.ledger) {
      const want = new Map<string, { blob: string; commit: string }>();
      for (const [project, stage] of switched) {
        const at = await io.ledger.page(project, stage, c.ct);
        if (at) want.set(`snapshot/${project}-${stage}/status.md`, at);
      }
      // A stage the project leaves while switched (a new stage instantiated) keeps its last rendered page, as a closed
      // stage keeps its page; a rollback (the project no longer switched) drops it, its page holds the rows again.
      const held = [...blobOfPage.keys()].filter(isRenderedPage);
      for (const path of held) {
        if (want.has(path) || switched.has(/^snapshot\/([a-z]+)-/.exec(path)![1])) continue;
        pageChanges.push({ status: 'D', path, blob: ZERO_SHA, oldBlob: blobOfPage.get(path)!, mode: '', oldMode: '' });
      }
      for (const [path, at] of want) {
        if (blobOfPage.get(path) === at.blob) continue;
        ledgerCommitOf.set(at.blob, at.commit);
        pageChanges.push({ status: blobOfPage.has(path) ? 'M' : 'A', path, blob: at.blob, oldBlob: blobOfPage.get(path) ?? ZERO_SHA, mode: '100644', oldMode: '' });
      }
    }
    if (pageChanges.length > 0) {
      // Keys whose state may change: everything on the old and new versions of the changed pages.
      const affected: Record<Kind, Set<string>> = { rows: new Set(), findings: new Set(), ods: new Set(), checkpoints: new Set() };
      const touch = (keys: Record<Kind, string[]>) => { for (const k of KINDS) for (const key of keys[k]) affected[k].add(key); };
      const loaded = new Map<string, PageSnapshot>();
      for (const ch of pageChanges) {
        if (ch.oldPath && isTrackedPage(ch.oldPath)) touch(union.keysOf(ch.oldPath));
        touch(union.keysOf(ch.path));
        if (ch.status !== 'D' && tracked(ch.path) && ch.blob !== ZERO_SHA) {
          const read = await io.page(ch.blob, ch.path);
          const permit = worded(read) ? pagePermit(ch.path) : undefined;
          const snap = permit ? wordedSnapshot(permit, read) : read;
          loaded.set(ch.path, snap);
          const idx = indexSnapshot(ch.path, snap);
          touch({ rows: [...idx.rows.keys()], findings: [...idx.findings.keys()], ods: [...idx.ods.keys()], checkpoints: [...idx.checkpoints.keys()] });
          if (!reportedBlobs.has(ch.blob)) {
            reportedBlobs.add(ch.blob);
            // A rendered page's diagnostics point into the export, at the ledger commit it was read at.
            for (const d of snap.diagnostics) rawDiags.push({ d, path: ch.path, commit: ledgerCommitOf.get(ch.blob) ?? c.sha, blob: ch.blob });
          }
        }
      }
      const before = {
        rows: new Map([...affected.rows].map(k => [k, union.get('rows', k)])),
        findings: new Map([...affected.findings].map(k => [k, union.get('findings', k)])),
        ods: new Map([...affected.ods].map(k => [k, union.get('ods', k)])),
        checkpoints: new Map([...affected.checkpoints].map(k => [k, union.get('checkpoints', k)])),
      };
      for (const ch of pageChanges) {
        if (ch.oldPath && ch.oldPath !== ch.path && isTrackedPage(ch.oldPath)) { union.remove(ch.oldPath); blobOfPage.delete(ch.oldPath); }
        if (ch.status === 'D') { union.remove(ch.path); blobOfPage.delete(ch.path); continue; }
        const snap = loaded.get(ch.path);
        if (snap) { union.set(ch.path, snap); blobOfPage.set(ch.path, ch.blob); }
      }
      const migration = c.changes.filter(ch => MIGRATION_PLAN.test(originalPath(ch.path))).map(ch => ch.path);
      // Versions (or unstaged projects) that gained ids in this commit: a hint that vanished ids were renumbered.
      const gained = new Map<string, number>();
      for (const id of affected.rows) {
        if (!before.rows.get(id) && union.get('rows', id)) {
          const w = parseWorkId(id);
          if (w) gained.set(w.stage ? `${w.project}/${w.stage}` : w.project, (gained.get(w.stage ? `${w.project}/${w.stage}` : w.project) ?? 0) + 1);
        }
      }

      // Rows: tasks, milestones, R stages. A cell without a vocabulary token keeps the id's previous
      // value (an unreadable cell carries no information), so drift never fakes a change.
      for (const id of [...affected.rows].sort()) {
        const b = before.rows.get(id), a = union.get('rows', id);
        if (!a && !b) continue;
        const kind = (a ?? b)!.item.kind;
        const project = kind === 'stage' ? undefined : workProject(id);
        const label = kind === 'task' ? '任务' : kind === 'milestone' ? '里程碑' : '阶段';
        const prev = effective.get(id);
        const next: Eff | undefined = a ? { kind, work: a.item.work ?? prev?.work, result: a.item.result ?? prev?.result } : undefined;
        if (next) effective.set(id, next);
        else effective.delete(id);
        const changed = !!next && (!prev || prev.work !== next.work || prev.result !== next.result);
        const hist = (out.statusHistory[id] ??= []);
        if (changed) {
          const change: StatusChangeX = { t: when.t, commit: c.sha, ...(when.pr ? { pr: when.pr } : {}) };
          if (next!.work) change.work = next!.work;
          if (next!.result) change.result = next!.result;
          if (a!.item.note) change.note = a!.item.note;
          hist.push(change);
        }
        if (next && !prev) {
          if (!firstSeen.has(id)) {
            firstSeen.set(id, ci);
            const w = parseWorkId(id);
            if (w) {
              let ks = knownStages.get(w.project);
              if (!ks) knownStages.set(w.project, (ks = new Set()));
              ks.add(w.stage ?? '');
            }
          }
          if (kind === 'task') ev('task-added', id, `新增任务 ${id}（${stateOf(next)}）`, { project, to: stateOf(next) });
          else if (kind === 'milestone') ev('milestone-status', id, `新增里程碑 ${id}（${stateOf(next)}）`, { project, to: stateOf(next) });
        } else if (!next && prev && b) {
          hist.push({ t: when.t, commit: c.sha, ...(when.pr ? { pr: when.pr } : {}), removed: true });
          if (kind !== 'stage') {
            const w = parseWorkId(id);
            const scope = w ? (w.stage ? `${w.project}/${w.stage}` : w.project) : '';
            const pageGone = !union.pages.has(b.page);
            const parts = [pageGone ? `状态页 ${b.page} 已删除` : `从 ${b.page} 删去`];
            if ((gained.get(scope) ?? 0) > 0) parts.push(`同一提交新增 ${gained.get(scope)} 个 ${scope} 编号，可能为重新编号`);
            const own = migration.filter(m => m.endsWith('/id-migration.md') || (w && m.endsWith(`/${w.project}-id-migration.md`)));
            if (own.length > 0) parts.push(`编号对照见 ${own.join('、')}`);
            const note = parts.join('；');
            ev('task-removed', id, `移除${label} ${id}（${parts.slice(1).join('；') || parts[0]}）`, { project, from: stateOf(prev), note });
          }
        } else if (changed && prev && kind !== 'stage') {
          ev(kind === 'task' ? 'task-status' : 'milestone-status', id, `${id}：${stateOf(prev)} → ${stateOf(next!)}`, {
            project, from: stateOf(prev), to: stateOf(next!),
          });
        }
        if (hist.length === 0) delete out.statusHistory[id];
        // Burn-up counts.
        const v = burnupVersion(id);
        if (v && (prev?.work !== next?.work || !prev !== !next)) {
          bump(v, prev, -1);
          bump(v, next, 1);
        }
      }

      // Findings.
      for (const id of [...affected.findings].sort()) {
        const b = before.findings.get(id), a = union.get('findings', id);
        const project = vocab().findingProjects.get(id.slice(0, 2)) ?? (a ? pageProject(a.page) : undefined);
        const reg = (out.registerTimes[id] ??= { kind: 'finding', states: [] });
        if (a) reg.page = a.page;
        if (a && a.item.stateSource !== 'column' && a.item.state !== b?.item.state) {
          const permit = pagePermit(a.page);
          if (permit) out.statePermits.set(id, permit);
        }
        if (a && !b) {
          reg.addedIn ??= when;
          delete reg.removedIn;
          reg.states.push({ ...when, state: a.item.state });
          ev('finding-added', id, `登记发现 ${id}${a.item.text ? `：${a.item.text}` : ''}`, { project, to: a.item.state });
        } else if (!a && b) {
          reg.removedIn = when;
          reg.states.push({ ...when, state: 'deleted' });
          ev('finding-removed', id, `删去发现 ${id}${b.item.text ? `：${b.item.text}` : ''}`, { project, from: b.item.state });
        } else if (a && b && a.item.state !== b.item.state) {
          reg.states.push({ ...when, state: a.item.state });
          ev('finding-state', id, `发现 ${id}：${b.item.state} → ${a.item.state}`, { project, from: b.item.state, to: a.item.state });
        }
      }

      // Owner decisions: presence in the open table.
      for (const id of [...affected.ods].sort()) {
        const b = before.ods.get(id), a = union.get('ods', id);
        const pageProj = (a ?? b) ? pageProject((a ?? b)!.page) : undefined;
        const project = pageProj ?? vocab().decisionProjects.get(/^OD-([A-Z]?)/.exec(id)?.[1] ?? '');
        const reg = (out.registerTimes[id] ??= { kind: 'owner-decision', states: [] });
        if (a) reg.page = a.page;
        if (a && a.item.state === 'open' && a.item.question !== undefined) {
          const it = a.item;
          reg.lastRow = {
            question: it.question!, concerns: it.concerns ?? '', ...(it.recommendation !== undefined ? { recommendation: it.recommendation } : {}),
            title: it.title ?? id, commit: c.sha, page: a.page, line: it.line,
          };
          const permit = pagePermit(a.page);
          if (permit) out.rowPermits.set(id, permit);
          else out.rowPermits.delete(id);
        }
        const wasOpen = b?.item.state === 'open', isOpen = a?.item.state === 'open';
        const before_ = b?.item.state ?? 'absent', after_ = a?.item.state ?? 'absent';
        if (before_ !== after_) reg.states.push({ ...when, state: a ? a.item.state : 'deleted' });
        if (a && !b) reg.addedIn ??= when;
        if (isOpen && !wasOpen) {
          delete reg.removedIn;
          ev('od-added', id, `新增待负责人决定 ${id}${a!.item.text ? `：${a!.item.text}` : ''}`, { project, to: 'open' });
        } else if (wasOpen && !isOpen) {
          reg.removedIn = when;
          ev('od-removed', id, `${id} 移出待负责人决定表${a ? '（已决定）' : ''}${b!.item.text ? `：${b!.item.text}` : ''}`, {
            project, from: 'open', to: a ? 'decided' : 'deleted',
          });
        }
      }

      // Checkpoints: the tag cell gains (or changes) its commit.
      for (const key of [...affected.checkpoints].sort()) {
        const b = before.checkpoints.get(key), a = union.get('checkpoints', key);
        if (!a?.item.tagged || a.item.tagged === b?.item.tagged) continue;
        const project = key.split('@')[0] as ProjectId;
        ev('checkpoint-tagged', key, `${key} 打标签 → ${a.item.tagged}`, { project, from: b?.item.tagged ?? '未打', to: a.item.tagged });
      }
    }

    // Burn-up: last state of the day.
    for (const [v, cnt] of counts) {
      let m = dayPoints.get(v);
      if (!m) dayPoints.set(v, (m = new Map()));
      m.set(day, { ...cnt });
    }

    // ---- PR / plain commit bookkeeping
    const stages = new Map<string, string[]>();
    for (const ch of c.changes) {
      for (const p of [ch.path, ch.oldPath]) {
        if (!p) continue;
        const s = /^progress\/projects\//.test(p) || stagePlan(originalPath(p)) !== undefined || milestonePlan().test(originalPath(p)) ? pathStage(p) : undefined;
        if (!s) continue;
        const list = stages.get(s.project) ?? [];
        const stage = s.stage ?? '';
        if (!list.includes(stage)) list.push(stage);
        stages.set(s.project, list);
      }
    }
    if (c.pr) {
      const files = [...new Set(c.changes.flatMap(ch => (ch.oldPath && ch.oldPath !== ch.path ? [ch.oldPath, ch.path] : [ch.path])))];
      const statusProjects = [...stages.keys()].filter(p => c.changes.some(ch => ch.path.startsWith(`progress/projects/${p}`))) as ProjectId[];
      const recordProjects = (records: string[]) => [...new Set(records.map(p => recordProject(p.split('/')[2])).filter((x): x is ProjectId => x !== undefined))];
      const only = <T>(xs: T[]) => (xs.length === 1 ? xs[0] : undefined);
      // From koine's switch on, a PR's tasks are those of the records it adds, and its project is that of these tasks, of
      // the records it changes or of the status pages it changes, the first of the three that is one project (none here:
      // the join gives that of its tasks); before it, its title and branch come first.
      const permit = old.permit({ kind: 'pr', file: when.pr! });
      if (permit) out.prPermits.set(when.pr!, permit);
      const project = permit
        ? titleProject(permit, c.pr.title) ?? branchProject(permit, c.pr.branch).project ?? only(statusProjects) ?? only(recordProjects(recordsAdded)) ?? 'build'
        : only([...new Set(recordTasks.map(t => t.split('/')[0] as ProjectId))]) ?? only(recordProjects(files.filter(p => RECORD_PATH.test(p)))) ?? only(statusProjects);
      const tasks = permit ? inferPrTasks(permit, {
        title: c.pr.title, branch: c.pr.branch, project: project!, stages: stages.get(project!) ?? [...(knownStages.get(project!) ?? [])],
        recordTasks, known: id => (firstSeen.get(id) ?? Infinity) <= ci,
      }) : recordTasks;
      out.prs.push({ commit: c, when, files, records: recordsAdded, recordTasks, stages, tasks, project });
      for (const e of events) if (e.project === undefined && e.kind.startsWith('adr-')) e.project = project;
    } else {
      out.plain.push({ commit: c, when });
    }
    // ADR events of commits without a PR, or whose PR has no project: before koine's switch the first project token of the
    // file slug, else casxi-build.
    for (const e of events) {
      if (e.project !== undefined || !e.kind.startsWith('adr-')) continue;
      const slug = /^docs\/decisions\/\d{4}-([^/]+)\.md$/.exec(e.to ?? '')?.[1] ?? '';
      const permit = old.permit({ kind: 'pr', file: `${repo}@${c.sha.slice(0, 7)}` });
      e.project = (permit ? slugProject(permit, slug) : undefined) ?? 'build';
    }

    events.sort((x, y) => KIND_ORDER[x.kind] - KIND_ORDER[y.kind] || x.entity.localeCompare(y.entity));
    out.events.push(...events);
  }

  resumed?.save(switched);

  // ---- burn-up series: one point per day from the first appearance to the last day, carried forward
  const lastDay = opts.lastDay ?? (log.length > 0 ? laDay(log[log.length - 1].ct) : undefined);
  for (const [v, points] of [...dayPoints].sort(([a], [b]) => a.localeCompare(b))) {
    const days = [...points.keys()].sort();
    const series: Timeline['burnup'][string] = [];
    let cur: Counts | undefined;
    const start = days.find(d => (points.get(d)?.total ?? 0) > 0);
    if (!start || !lastDay) continue;
    for (let d = start; d <= lastDay; d = nextDay(d)) {
      cur = points.get(d) ?? cur;
      if (cur) series.push({ day: d, ...cur });
    }
    out.burnup[v] = series;
  }

  // ---- diagnostics of page versions: once per (code, path, message); a warning only at the head version
  const seen = new Map<string, { d: SnapDiagnostic; path: string; commit: string; atHead: boolean }>();
  for (const r of rawDiags) {
    const key = `${r.d.code}\u0000${r.path}\u0000${r.d.message}`;
    const atHead = blobOfPage.get(r.path) === r.blob;
    const prev = seen.get(key);
    if (!prev) seen.set(key, { d: r.d, path: r.path, commit: r.commit, atHead });
    else if (atHead && !prev.atHead) seen.set(key, { d: r.d, path: r.path, commit: r.commit, atHead });
  }
  for (const { d, path, commit, atHead } of seen.values()) {
    const level = atHead ? d.level : (d.level === 'error' ? 'warning' : 'info');
    out.diagnostics.push(diag(level, d.code, `${atHead ? '' : 'historical version: '}${d.message}`, sourceRef(repo, commit, path, d.line)));
  }

  for (const [path, p] of union.pages) {
    out.pages.set(path, p.snap);
    for (const r of p.snap.rows) {
      const best = union.get('rows', r.id);
      const eff = effective.get(r.id);
      if (best && best.page === path) {
        const row: SnapRow & { page: string } = { ...r, page: path };
        if (eff?.work) row.work = eff.work;
        if (eff?.result) row.result = eff.result;
        out.rows.set(r.id, row);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Entities

/** Oldest commit of a merge's side branch (first-parent chain from the second parent until main), from `git log --format=%H%x1f%P%x1f%s`. */
export function branchFirstCommits(allLog: string, firstParent: Set<string>): Map<string, { sha: string; subject: string }> {
  const commits = new Map<string, { parents: string[]; subject: string }>();
  for (const line of allLog.split('\n')) {
    if (line === '') continue;
    const [sha, parents, ...subject] = line.split('\x1f');
    commits.set(sha, { parents: parents ? parents.split(' ') : [], subject: subject.join('\x1f') });
  }
  const out = new Map<string, { sha: string; subject: string }>();
  for (const sha of firstParent) {
    const m = commits.get(sha);
    if (!m || m.parents.length < 2) continue;
    let cur = m.parents[1], oldest: string | undefined;
    for (let guard = 0; guard < 10_000 && cur && !firstParent.has(cur); guard++) {
      oldest = cur;
      cur = commits.get(cur)?.parents[0] ?? '';
    }
    if (oldest) out.set(sha, { sha: oldest, subject: commits.get(oldest)!.subject });
  }
  return out;
}

/** PullRequest entities (casxi-build) and Commit entities (first-parent commits without a PR). */
export function timelineEntities(replay: Replay, info: Pick<RepoInfo, 'url' | 'key'>, branchCommits = new Map<string, { sha: string; subject: string }>()): Part {
  const part = emptyPart();
  const seen = new Set<number>();
  for (const p of replay.prs) {
    const c = p.commit, pr = c.pr!;
    if (seen.has(pr.number)) {
      part.diagnostics.push(diag('warning', 'timeline-pr-duplicate', `${info.key}#${pr.number} is merged by more than one first-parent commit; the first is kept`, sourceRef(info.key, c.sha, '')));
      continue;
    }
    seen.add(pr.number);
    let title = pr.title, titleFrom: PullRequestX['titleFrom'] = pr.branch ? 'body' : 'subject';
    if (!title) {
      const bc = branchCommits.get(c.sha);
      if (bc) { title = bc.subject; titleFrom = 'branch-commit'; }
      else { title = pr.branch ?? c.subject; titleFrom = 'branch'; }
    }
    const e: PullRequestX = {
      id: `${info.key}#${pr.number}`, kind: 'pr', title, repo: info.key, number: pr.number,
      ...(pr.branch ? { branch: pr.branch } : {}),
      mergedAt: p.when.t, mergeCommit: c.sha, files: p.files, tasks: p.tasks, records: p.records,
      url: info.url ? prUrl(info, pr.number) : '', titleFrom,
      ...(p.project ? { project: p.project } : {}),
    };
    part.entities.push(e);
  }
  for (const { commit: c, when } of replay.plain) {
    const e: Commit = {
      id: `${info.key}@${c.sha.slice(0, 7)}`, kind: 'commit', title: c.subject, repo: info.key, sha: c.sha, t: when.t,
      url: info.url ? commitUrl(info, c.sha) : '',
    };
    part.entities.push(e);
  }
  return part;
}

/** Merge event lists (oldest first, stable): e.g. the timeline's events and extractComponents' events. */
export function mergeEvents<T extends ChangeEvent>(...lists: T[][]): T[] {
  return lists.flat().map((e, i) => ({ e, i, s: epochOf(e.t) })).sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.e);
}

// ---------------------------------------------------------------------------------------------
// Entry point

/** Cached, git-backed ReplayIO for `repo`. */
export function gitReplayIO(repo: GitRepo): ReplayIO {
  const pages = new Map<string, Promise<PageSnapshot>>();
  const heads = new Map<string, Promise<RecordHead>>();
  const empty: PageSnapshot = { rows: [], findings: [], ods: [], checkpoints: [], diagnostics: [] };
  return {
    page(blob, path) {
      let p = pages.get(blob);
      if (!p) {
        // The page is read with the run's spec and the old headers of lib/legacy.ts: both key the cache. A rendered page
        // is read as its status page writes it (lib/ledger-view.ts pageForm, no 75), which keys it too.
        const rendered = RENDERED_PAGE.exec(path);
        p = cached('timeline-page', blob, `${TIMELINE_PARSER_VERSION}:${tableSpec()?.fingerprint ?? 'no-spec'}:${LEGACY_FINGERPRINT}${rendered ? ':page-form' : ''}`, async () => {
          const text = await repo.readBlob(blob, true);
          if (text === undefined) return { ...empty, diagnostics: [{ level: 'warning' as const, code: 'timeline-blob-missing', message: `blob ${blob} of ${path} is missing` }] };
          try {
            return snapshotColumns(rendered ? pageForm(text, rendered[1], rendered[2]) : text);
          } catch (e) {
            return { ...empty, diagnostics: [{ level: 'warning' as const, code: 'timeline-parse-failed', message: `${path}: ${(e as Error).message}` }] };
          }
        });
        pages.set(blob, p);
      }
      return p;
    },
    head(blob, path) {
      let p = heads.get(blob);
      if (!p) {
        p = cached('timeline-head', blob, TIMELINE_PARSER_VERSION, async () => {
          const text = await repo.readBlob(blob, true);
          if (text === undefined) return { tasks: [], fromFrontMatter: false };
          try {
            return recordHead(text);
          } catch {
            return { tasks: [], fromFrontMatter: false, title: path };
          }
        });
        heads.set(blob, p);
      }
      return p;
    },
  };
}

/**
 * The replay's reading of the ledger from `repo` (LedgerHistory; koine/0.3/A05/T02 D3): a tracking.md blob's
 * table rows (lib/ledger-view.ts effectivityTable, by the run's table spec), and the rendered pages of the
 * `ledger` branch (ATLAS_LEDGER_REF, else LEDGER_REFS) by time: its first-parent log over `snapshot/`, read once, when
 * a commit first has a switched project.
 */
export function gitLedgerHistory(repo: GitRepo, env: NodeJS.ProcessEnv = process.env): LedgerHistory {
  let pages: Promise<Map<string, { ct: number; blob: string; commit: string }[]>> | undefined;
  const load = async () => {
    const out = new Map<string, { ct: number; blob: string; commit: string }[]>();
    const tip = await repo.resolveHead(env.ATLAS_LEDGER_REF ? [env.ATLAS_LEDGER_REF] : LEDGER_REFS);
    if (!tip) return out;
    for (const c of await repo.firstParentLog(tip.sha, { paths: ['snapshot/'] })) {
      for (const ch of c.changes) {
        if (!isRenderedPage(ch.path)) continue;
        out.set(ch.path, [...(out.get(ch.path) ?? []), { ct: c.ct, blob: ch.status === 'D' ? ZERO_SHA : ch.blob, commit: c.sha }]);
      }
    }
    return out;
  };
  return {
    async rows(blob) {
      return await ofBlob('effectivity', blob, () => repo.readBlob(blob, true), text => effectivityTable(text, () => sourceRef(repo.key, blob, EFFECTIVITY_PAGE)).rows) ?? [];
    },
    async page(project, stage, ct) {
      pages ??= load();
      const versions = (await pages).get(`snapshot/${project}-${stage}/status.md`) ?? [];
      const at = versions.filter(v => v.ct <= ct).at(-1);
      return at && at.blob !== ZERO_SHA ? { blob: at.blob, commit: at.commit } : undefined;
    },
  };
}

/**
 * Reconstruct casxi-build history up to `ctx.buildHead`: the Timeline (first-parent commits, change
 * events, burn-up), PullRequest/Commit entities, status history per task/milestone/R stage, times
 * of every Markdown path and the lifetime of every finding and owner decision.
 */
export async function buildTimeline(ctx: ExtractCtx, opts: ReplayOptions & { env?: NodeJS.ProcessEnv } = {}): Promise<TimelineResult> {
  const log = await firstParentHistory(ctx);
  const { env, ...replayOpts } = opts;
  const replay = await replayHistory(log, { ...gitReplayIO(ctx.build), ledger: gitLedgerHistory(ctx.build, env) }, { repo: ctx.build.key, ...replayOpts });
  const info = ctx.infos.find(i => i.key === ctx.build.key) ?? { key: ctx.build.key, url: '' };
  // Titles of merges with an empty body (12 krepi merges of 2026-11-08): the oldest branch commit.
  let branchCommits = new Map<string, { sha: string; subject: string }>();
  if (replay.prs.some(p => !p.commit.pr?.title)) {
    const all = await ctx.build.commitLines(ctx.buildHead);
    branchCommits = branchFirstCommits(all, new Set(log.map(c => c.sha)));
  }
  const part = timelineEntities(replay, info, branchCommits);
  for (const c of replay.commits) {
    const bc = branchCommits.get(c.sha);
    if (bc && c.title.startsWith('Merge pull request #')) c.title = bc.subject;
  }
  part.diagnostics.push(...replay.diagnostics);
  // Paths at the head only (the replay already dropped deleted and renamed-away paths).
  const head = new Set(await ctx.snap.listMarkdown());
  const pathTimes: Record<string, PathTimes> = {};
  for (const p of [...head].sort()) {
    if (replay.pathTimes[p]) pathTimes[p] = replay.pathTimes[p];
    else part.diagnostics.push(diag('warning', 'timeline-path-unknown', `${p} is at the head but no first-parent commit adds it`, ctx.src(p)));
  }
  return {
    timeline: { commits: replay.commits, events: replay.events, burnup: replay.burnup },
    part,
    statusHistory: replay.statusHistory,
    pathTimes,
    registerTimes: replay.registerTimes,
    rowPermits: replay.rowPermits,
    prPermits: replay.prPermits,
    statePermits: replay.statePermits,
  };
}

/** Changes of a commit that touch tracked pages (exported for tests and tools). */
export function pageChangesOf(changes: GitChange[]): GitChange[] {
  return changes.filter(ch => isTrackedPage(ch.path) || (ch.oldPath !== undefined && isTrackedPage(ch.oldPath)));
}
