// Extractor entry point (`npm run sync`): read the repositories, parse, join, write the bundle.
//
// 1. Open the repositories (lib/context.ts) at origin/main (fallback main), or as the options say:
//    `--ref <key>=<rev>` reads a repository at a revision, `--worktree <dir>` reads casxi-build's
//    tracked files from a working tree (history from its HEAD); `--void-adr <nnnn>` (repeated) names
//    an ADR number voided in the ledger, and `--leased-adr <nnnn>` one the ledger still leases, which
//    ADR numbering takes as held (DD-265; the CI entry gives them, ci/ledger-refs.ts; the extractor
//    reads the ledger branch only for the projects in 台账, lib/ledger-view.ts, not its leases). A run
//    that reads casxi-build at origin/main (the pusher's) or from a working tree and is given neither
//    reads them itself, as the CI entry does, at the commit it reads, whatever the effectivity table
//    says, and logs what it read or why it read none (readLedgerAdrs; DD-260, DD-266).
//    `--ledger-review <file>` names the result file of the
//    periodic review of the ledger (`npm run -s ledger:review -- --out <file>`, koine/0.3/A05/T01 D4),
//    whose diagnostics go into the bundle as they are, for /quality, with what the review read
//    (Core.ledgerReview; the pusher gives the file, OD-D279 question 4).
// 2. Run the extractors concurrently: plans, status, ADRs, records, documents, the component
//    repositories, the contract-type documents of the implementation repositories and the
//    timeline replay. They share the per-repository cat-file readers and the tables of
//    docs/governance/metadata.md (lib/metadata.ts, read once); the timeline and the status pages are
//    cached on disk by blob SHA (lib/cache.ts), so a warm run reads little.
// 3. Read the register rows that exist only in git history (findings deleted from a status page):
//    the last page version that held each row, parsed with the status parser.
// 4. Check front matter (sources/front-matter.ts), the stage plans and status pages of the five projects
//    (sources/stages.ts), the shape of the TS reading table (sources/readings.ts), the links and anchors
//    (sources/links.ts) and the math (sources/math.ts) of the documents, and the document categories,
//    the frozen list, the archive directory and entry reachability (sources/documents.ts), and the
//    frozen CAS material (sources/cas.ts): the checks moved from scripts/ (koine/0.3/A01/T00,
//    koine/0.3/A01/T01, koine/0.3/A01/T02, koine/0.3/A01/T03).
// 5. Check the kyto target research's `codes` against the kyto code entries
//    (sources/plans-scope.ts), join (extractor/join.ts, pure), check the tasks' unpinned artifacts
//    against git (extractor/artifacts.ts), check the lines the commit read adds for bare PR and
//    commit references (extractor/gate.ts) and write public/data/ (extractor/write.ts).
// 6. With `--diff-list <file>`, also write the diff list of the commit read (extractor/diff-list.ts,
//    koine/0.3/A02/T00 D3) to <file> as a TSV and print its counts; without it nothing more is read.
//
// Prints the repository heads, timings per stage, entity counts per stage plan and a diagnostics
// summary by level and code. Exit code 1 when casxi-build cannot be read or any error diagnostic
// remains (a `--ref` revision that does not resolve is one), 2 on a usage error (a review file that
// does not read is one). The review's diagnostics do not count: its errors fail the review's own run
// (the workflow), and the bundle that carries them is still written and uploaded (设计定).
//
// Output: public/data/, or the directory given by `--out <dir>` or the ATLAS_DATA_OUT environment
// variable (`--out` wins). The directory must be named `data`: the writer clears it first.

import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { configureIds, idKeys } from '../shared/ids.ts';
import type { BundleIds, Checkpoint, Diagnostic, Entity, LedgerReview, Milestone, Task, Time, Version } from '../shared/model.ts';
import { checkTaskArtifacts, gitArtifacts } from './artifacts.ts';
import { buildDiffList, diffListCounts, diffListTsv, type DiffRow } from './diff-list.ts';
import { BOARD_FILE } from './board-file.ts';
import { bareRefGate } from './gate.ts';
import { specGate } from './spec-gate.ts';
import { BUILD, createContext, diag, sourceRef, type ExtractCtx } from './lib/context.ts';
import { readDocumentRules } from './lib/documents.ts';
import { isEntryPoint } from './lib/entry.ts';
import type { GitRepo } from './lib/git.ts';
import { digestOf, leafMemory } from './lib/memory.ts';
import { readMetadataRules, withMetadataRules } from './lib/metadata.ts';
import { OriginMarks } from './lib/origins.ts';
import { historyRun, LEGACY_FINGERPRINT, readTableSpec, SPEC_PAGE, tableSpec, withTableSpec } from './lib/spec.ts';
import { projectNames } from './lib/projects.ts';
import { archivedProjects, liveIds, vocab } from './lib/vocab.ts';
import { OldReading, type OldReadingCount, type Permit } from './old-reading/index.ts';
import { EFFECTIVITY_PAGE, effectivityTable, ledgerViewOf, standsOn, type LedgerView } from './lib/ledger-view.ts';
import { claimDiagnostics, lagDiagnostic, shadowDiagnostics, unlinkedPrs } from './ledger-quality.ts';
import { REPO_KEYS } from './lib/repos.ts';
import { diagnosticSummary, join, type HistoricalRegisters, type JoinOutput } from './join.ts';
import { extractAdrs } from './sources/adrs.ts';
import { extractCas, FROZEN_LOCK_PIN_ENV } from './sources/cas.ts';
import { extractCitations } from './sources/citations.ts';
import { extractComponents } from './sources/components.ts';
import { extractContracts } from './sources/contracts.ts';
import { extractDocs } from './sources/docs.ts';
import { extractDocuments } from './sources/documents.ts';
import { extractFrontMatter, recordSizeLines } from './sources/front-matter.ts';
import { extractLinks } from './sources/links.ts';
import { extractMath } from './sources/math.ts';
import { extractPages } from './sources/pages.ts';
import { extractPlans } from './sources/plans.ts';
import { extractReadings } from './sources/readings.ts';
import { extractRecords } from './sources/records.ts';
import { closedStagePlans, extractStages } from './sources/stages.ts';
import { statedDecisions } from './sources/stated-decisions.ts';
import { extractStatus, pageMeta, parseStatusPage, type FindingX, type OwnerDecisionX, type StatusPart } from './sources/status.ts';
import { extractSystem } from './sources/system.ts';
import { buildTimeline, laTime, type TimelineResult } from './timeline.ts';
import { writeBundle } from './write.ts';
import { reviewDiagnostics, reviewSource } from '../ledger/review/file.ts';
import { adrsRead, readLedgerRefs } from '../ci/ledger-refs.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export type Timing = [label: string, ms: number];

export async function timed<T>(timings: Timing[], label: string, fn: () => Promise<T>): Promise<T> {
  const t = performance.now();
  try {
    return await fn();
  } finally {
    timings.push([label, performance.now() - t]);
  }
}

/**
 * Findings and owner decisions whose rows were deleted from the status pages: parse the page as
 * it was just before the deleting commit (its first parent), old headers included, and take the
 * row. Only numbers of projects that are not frozen or archived (`archived`; lib/vocab.ts liveIds).
 * `old`: the run's old reading; each page is judged by the effectivity table of the commit it is read at.
 */
export async function readHistoricalRegisters(
  ctx: ExtractCtx, timeline: TimelineResult, status: StatusPart, archived: ReadonlySet<string> = new Set(), old = new OldReading(),
): Promise<HistoricalRegisters> {
  const live = liveIds(archived);
  const present = new Set(status.entities.map(e => e.id));
  const order = timeline.timeline.commits.map(c => c.sha);
  const index = new Map(order.map((sha, i) => [sha, i]));
  const groups = new Map<string, { page: string; parent: string; ids: string[] }>();
  for (const [id, r] of Object.entries(timeline.registerTimes)) {
    if (present.has(id) || !r.removedIn || !r.page) continue;
    if (!(r.kind === 'finding' ? live.finding : live.decision).test(id)) continue;
    const i = index.get(r.removedIn.commit);
    if (i === undefined || i === 0) continue;
    const parent = order[i - 1];
    const key = `${parent}\u0000${r.page}`;
    const g = groups.get(key) ?? { page: r.page, parent, ids: [] };
    g.ids.push(id);
    groups.set(key, g);
  }
  const permits = new Map<string, Permit>();
  const out: HistoricalRegisters = { findings: [], ownerDecisions: [], permits };
  await Promise.all([...groups.values()].map(async g => {
    const text = await ctx.build.readFile(g.parent, g.page);
    const meta = pageMeta(g.page);
    if (text === undefined || !meta) return;
    const at = (path: string, line?: number) => sourceRef(ctx.build.key, g.parent, path, line);
    const then = old.at(effectivityTable(await ctx.build.readFile(g.parent, EFFECTIVITY_PAGE), line => at(EFFECTIVITY_PAGE, line)).rows);
    const page = parseStatusPage(text, at(g.page), { ...meta, legacy: true, old: then });
    const permit = then.permit({ kind: 'page', file: g.page, project: meta.project, ...(meta.stage ? { stage: meta.stage } : {}) });
    for (const id of g.ids) {
      const f = page.findings.find(x => x.id === id);
      if (f) out.findings.push(f);
      const od = page.ownerDecisions.find(x => x.id === id);
      if (od) out.ownerDecisions.push(od);
      if ((f || od) && permit) permits.set(id, permit);
    }
  }));
  const byId = (a: FindingX | OwnerDecisionX, b: FindingX | OwnerDecisionX) => a.id.localeCompare(b.id, 'en', { numeric: true });
  out.findings.sort(byId);
  out.ownerDecisions.sort(byId);
  return out;
}

/**
 * The options of buildBundle; `stageCounts` receives the counts of the stage checks (stageCountLines), `linkCounts`
 * those of the link checks (linkCountLine), of the document checks (documentCountLine), of the System IDs and the
 * catalogues (systemCountLine and `capabilities=…, interfaces=…`) and of the citations (citationCountLine).
 */
export interface BundleOptions {
  generatedAt: Time;
  diagnostics?: Diagnostic[];
  timings?: Timing[];
  stageCounts?: string[];
  linkCounts?: string[];
  /**
   * The environment: ATLAS_LEDGER_REF (the `ledger` branch's ref) and ATLAS_SHADOW_REPORT (lib/ledger-view.ts,
   * ledger-quality.ts), and ATLAS_FROZEN_LOCK_SHA256 (an invented repository's lock of the frozen CAS files, sources/cas.ts).
   */
  env?: NodeJS.ProcessEnv;
  /**
   * Projects not switched read from the export as if they were, each at its stage (lib/ledger-view.ts readLedgerView):
   * the export side of the shadow comparison (ledger/shadow/); `npm run sync` gives none.
   */
  readExport?: ReadonlyMap<string, string>;
  /**
   * Receives the diff list of the commit read and the mention counts (extractor/diff-list.ts), built after the join
   * with the run's spec and rules; absent, the list is not built (`npm run sync -- … --diff-list <file>` gives it).
   */
  diffList?: { rows?: DiffRow[]; mentions?: string[] };
}

/**
 * Run every extractor on `ctx` (concurrently), read the historical register rows and join, with the
 * table spec and the metadata rules read at `ctx`'s head (lib/spec.ts, lib/metadata.ts) as the
 * run's, and shared/ids.ts configured from the spec for the run (the keys it had before are
 * restored after).
 */
export async function buildBundle(ctx: ExtractCtx, opts: BundleOptions): Promise<JoinOutput> {
  const spec = await readTableSpec(ctx);
  // The keys of shared/ids.ts for the run, and for the bundle also the founded projects (Core.ids.founded, from which the
  // site configures the projects it draws; not a key of the identifier grammar).
  const ids: BundleIds | undefined = spec.spec ? { ...vocab(spec.spec).ids, founded: [...projectNames(spec.spec).founded] } : undefined;
  const before = idKeys();
  configureIds(ids ?? { repos: [], findings: [], decisions: [], staged: [] });
  try {
    // A key of the project key table that is not a project (lib/projects.ts PROJECT_RULES.notProjects): nothing is read as
    // its; the message is the one written when the model listed its projects (koine/0.3/A02/T02 D5 keeps it).
    const untyped = spec.spec ? vocab(spec.spec).untypedProjects : [];
    const specDiagnostics = [...spec.diagnostics, ...untyped.map(k => diag('info', 'spec-key-untyped',
      `project key ${k} of the project key table is not in the model's ProjectId (shared/model.ts); no entity is read as its`, ctx.src(SPEC_PAGE)))];
    return await withTableSpec(spec.spec, async () => {
      // metadata.md's tables, found by the run's spec when the page has none of its own (a head read as history).
      const rules = await readMetadataRules(ctx);
      return withMetadataRules(rules.rules, () => extractAndJoin(ctx, opts, specDiagnostics, ids));
    }, spec.history);
  } finally {
    configureIds(before);
  }
}

/**
 * The run's old reading: what it may read at this commit, and the count of its calls (old-reading/; koine/0.3/A02/T01 D3).
 * The memory of the run, when it has one (a session's; lib/memory.ts), is opened with it: the tables every reader may read
 * are known from here on, and a change of one of them is a change of every reading. Lines of the pages are left out: no
 * remembered reader reads them.
 */
async function openReading(ctx: ExtractCtx, ledger: LedgerView): Promise<OldReading> {
  const counter: OldReadingCount[] = [];
  const old = new OldReading(ledger.rows, counter);
  const memory = leafMemory();
  if (!memory) return old;
  const [{ rules }, { rules: documents }] = await Promise.all([readMetadataRules(ctx), readDocumentRules(ctx)]);
  const fingerprint = digestOf([
    tableSpec()?.fingerprint, historyRun(), LEGACY_FINGERPRINT, idKeys(), rules,
    documents && [documents.categories.map(({ line: _line, ...c }) => c), documents.frozen.map(({ line: _line, ...f }) => f), documents.lifecycles],
    ledger.rows.map(r => [r.project, r.stage, r.state]),
  ]);
  memory.open({ fingerprint, old, counter, oldWith: own => new OldReading(ledger.rows, own), ...(rules ? { rules } : {}), ...(documents ? { documents } : {}) });
  return old;
}

async function extractAndJoin(ctx: ExtractCtx, opts: BundleOptions, specDiagnostics: Diagnostic[], ids: BundleIds | undefined): Promise<JoinOutput> {
  const timings = opts.timings ?? [];
  const env = opts.env ?? process.env;
  // The switched projects and their export (koine/0.3/A05/T02 D3), read once before the extractors that share it.
  const ledger = await timed(timings, 'ledger export', () => ledgerViewOf(ctx, env, opts.readExport));
  const old = await openReading(ctx, ledger);
  const [plans, status, adrs, records, docs, components, contracts, timeline] = await timed(timings, 'extract (concurrent)', () => Promise.all([
    timed(timings, '  plans', () => extractPlans(ctx, old)),
    timed(timings, '  status', () => extractStatus(ctx, old)),
    timed(timings, '  adrs', () => extractAdrs(ctx, old)),
    timed(timings, '  records', () => extractRecords(ctx, old)),
    timed(timings, '  docs', () => extractDocs(ctx, old)),
    timed(timings, '  components', () => extractComponents(ctx)),
    timed(timings, '  contracts', () => extractContracts(ctx)),
    timed(timings, '  timeline', () => buildTimeline(ctx, { env, old })),
  ]));
  // The decisions of the switched projects that neither a page nor the ledger holds (sources/stated-decisions.ts).
  const present = new Set(status.entities.map(e => e.id));
  status.entities.push(...await statedDecisions(ctx, ledger, present, records.entities, adrs.entities));
  const history = await timed(timings, 'historical register rows', () => readHistoricalRegisters(ctx, timeline, status, archivedProjects(plans.entities), old));
  const rules = await readMetadataRules(ctx);
  // The checks of front matter moved from scripts/check_metadata.py (sources/front-matter.ts).
  const frontMatter = await timed(timings, 'front matter', () => extractFrontMatter(ctx));
  // The checks of the stage plans, the stage status pages, the retired ID ledger, the progress overview and the reading
  // table moved from scripts/check_krepi_stages.py and scripts/check_readings.py (sources/stages.ts, stage-pages.ts,
  // id-ledger.ts, readings.ts); the counts are D3 of koine/0.3/A01/T01.
  const { part: stages, counts: stageCounts } = await timed(timings, 'stage checks', () => extractStages(ctx, closedStagePlans(plans.entities)));
  opts.stageCounts?.push(...stageCounts);
  const readings = await extractReadings(ctx);
  // The link and anchor checks and the math checks moved from scripts/check-docs.py, heading_anchors.py,
  // check_documents.py and check_math.py (sources/links.ts, math.ts; koine/0.3/A01/T02 batch 1), then the checks of the
  // document categories and entry reachability on the same files and links (sources/documents.ts; batch 2), with the
  // counts check-docs printed.
  const links = await timed(timings, 'link checks', () => extractLinks(ctx));
  opts.linkCounts?.push(...links.counts);
  const documents = await timed(timings, 'document checks', () => extractDocuments(ctx, links));
  opts.linkCounts?.push(...documents.counts);
  const math = await timed(timings, 'math checks', () => extractMath(ctx));
  // The checks of the documents' shape, their line citations and the System IDs moved from scripts/check-docs.py and
  // check_citations.py (sources/pages.ts, citations.ts, system.ts; koine/0.3/A01/T02 batch 3), on the same documents,
  // with the counts check-docs printed (the capabilities and interfaces: the catalogues' entities, sources/plans.ts).
  const pages = await timed(timings, 'page checks', () => extractPages(ctx, links.docs));
  const citations = await timed(timings, 'citation checks', () => extractCitations(ctx, links));
  const system = await timed(timings, 'System ID checks', () => extractSystem(ctx, links));
  if (system.counts.length > 0) {
    const n = (kind: string) => plans.entities.filter(e => e.kind === kind).length;
    opts.linkCounts?.push(...system.counts, `capabilities=${n('capability')}, interfaces=${n('interface')}`, ...citations.counts);
  }
  // The frozen CAS material (sources/cas.ts; koine/0.3/A01/T03 batch 1): the lock of the files scripts/check_cas_*.py
  // read, and the references of the current pages to their IDs, with the counts check-docs printed for them. The lock
  // is checked against its pinned SHA-256 unless the environment gives an invented repository's (FROZEN_LOCK_PIN_ENV).
  const cas = await timed(timings, 'CAS checks', () => extractCas(ctx, links, env[FROZEN_LOCK_PIN_ENV] || undefined));
  opts.linkCounts?.push(...cas.counts);
  // The ledger group of /quality (ledger-quality.ts): the export's claims, its lag and the PRs no claim confirms, and
  // the shadow report the run is given.
  const marks = new OriginMarks();
  const quality: Diagnostic[] = [...ledger.diagnostics];
  if (ledger.switched.size > 0) {
    const isAncestor = async (a: string, b: string) => (await ctx.build.tryRun(['merge-base', '--is-ancestor', a, b])) !== undefined;
    // The main commit the run stands on: a working tree's branch base, else the first parent of the commit read
    // (lib/ledger-view.ts standsOn).
    quality.push(...claimDiagnostics(ledger, ctx.build.key), ...await lagDiagnostic(ledger, ctx.build.key, await standsOn(ctx), isAncestor),
      ...unlinkedPrs(ledger, timeline.timeline, timeline.part.entities));
  }
  if (env.ATLAS_SHADOW_REPORT) {
    const path = env.ATLAS_SHADOW_REPORT;
    let text: string | undefined;
    try {
      text = readFileSync(path, 'utf8');
    } catch {
      text = undefined;
    }
    quality.push(...(text === undefined ? [diag('info', 'ledger-shadow-diff', `the shadow report ${path} cannot be read; not read`)] : shadowDiagnostics(text, path)));
  }
  const out = await timed(timings, 'join + search', async () => join({
    generatedAt: opts.generatedAt, repos: ctx.infos, plans, status, adrs, records, docs, components, contracts, timeline, history,
    diagnostics: [...(opts.diagnostics ?? []), ...specDiagnostics, ...rules.diagnostics, ...frontMatter.diagnostics, ...stages.diagnostics, ...readings.diagnostics,
      ...links.part.diagnostics, ...documents.part.diagnostics, ...math.diagnostics, ...pages.diagnostics, ...citations.part.diagnostics,
      ...system.part.diagnostics, ...cas.part.diagnostics, ...quality],
    ...(ids ? { ids } : {}), ledger, old, origins: marks,
  }));
  out.core.diagnostics.push(...old.diagnostics());
  // Where the marked values come from, and the same counts of the old reading as data (Core.origins).
  const { origins, diagnostics: unmarked } = marks.origins(out.core, old);
  out.core.origins = origins;
  out.core.diagnostics.push(...unmarked);
  // Unpinned task artifacts against the task's last merge (artifacts.ts; the join is pure).
  out.core.diagnostics.push(...await timed(timings, 'task artifacts', () => checkTaskArtifacts(out.core.entities, gitArtifacts(ctx))));
  // The lines this commit (or working tree) adds, against the rule for PR and commit references (gate.ts).
  out.core.diagnostics.push(...await timed(timings, 'bare-reference gate', () => bareRefGate(ctx)));
  // The same lines against the table spec (spec-gate.ts; judged from SPEC_GATE_FROM on).
  out.core.diagnostics.push(...await timed(timings, 'spec gate', () => specGate(ctx, out.core.entities)));
  if (opts.diffList) {
    const list = await timed(timings, 'diff list', () => buildDiffList({ ctx, entities: out.core.entities, shards: out.shards }));
    opts.diffList.rows = list.rows;
    opts.diffList.mentions = list.mentions;
  }
  return out;
}

function countsByStage(entities: Entity[]): string[] {
  const versions = entities.filter((e): e is Version => e.kind === 'version' && e.instantiated);
  return versions.map(v => {
    const ms = entities.filter((e): e is Milestone => e.kind === 'milestone' && e.version === v.id);
    const ts = entities.filter((e): e is Task => e.kind === 'task' && e.version === v.id && e.work !== 'CANCELLED');
    const cps = entities.filter((e): e is Checkpoint => e.kind === 'checkpoint' && e.version === v.id);
    const c = v.counts;
    const state = c ? ` (complete ${c.complete}, in progress ${c.inProgress}, blocked ${c.blocked}, planned ${c.planned})` : '';
    const active = ts.filter(t => t.active).map(t => t.id.split('/').slice(2).join('/'));
    return `${v.id.padEnd(10)} ${String(ms.length).padStart(2)} milestones / ${String(ts.length).padStart(2)} tasks / ${cps.length} checkpoints, phase ${v.phase}${state}; active ${active.join(', ') || '—'}`;
  });
}

const kb = (n: number) => `${(n / 1024).toFixed(0).padStart(6)} KB`;

/** Bundle directory: `--out <dir>`, else ATLAS_DATA_OUT, else public/data (relative paths from the cwd). */
export function outputDir(out: string | undefined, env: Readonly<Record<string, string | undefined>>): string {
  if (out) return resolve(out);
  if (env.ATLAS_DATA_OUT) return resolve(env.ATLAS_DATA_OUT);
  return resolve(ROOT, 'public/data');
}

const USAGE = 'usage: npm run sync -- [--out <dir>/data] [--ref <repository>=<revision>]... [--worktree <dir>] [--void-adr <nnnn>]... [--leased-adr <nnnn>]... [--ledger-review <file>] [--diff-list <file>]';

/** The options of `npm run sync`. */
export interface SyncOptions {
  /** `--out <dir>`. */
  out?: string;
  /** `--ref <key>=<rev>`, at most once per repository key. */
  revs: Record<string, string>;
  /** `--worktree <dir>`, resolved from the cwd: a working tree of casxi-build. */
  worktree?: string;
  /** `--void-adr <nnnn>`: ADR numbers voided in the ledger (ExtractCtx.voidAdrs; the CI entry gives them). */
  voidAdrs?: number[];
  /** `--leased-adr <nnnn>`: ADR numbers the ledger still leases (ExtractCtx.leasedAdrs; the CI entry gives them; DD-265). */
  leasedAdrs?: number[];
  /** `--ledger-review <file>`, resolved from the cwd: the periodic review's result file, whose diagnostics join the bundle's, with what it read (Core.ledgerReview). */
  ledgerReview?: string;
  /** `--diff-list <file>`, resolved from the cwd: where the diff list of the commit read is written (extractor/diff-list.ts). */
  diffList?: string;
}

/** A command line `parseSyncArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run sync`; throws UsageError. */
export function parseSyncArgs(argv: readonly string[]): SyncOptions {
  let values: { out?: string; ref?: string[]; worktree?: string; 'void-adr'?: string[]; 'leased-adr'?: string[]; 'ledger-review'?: string; 'diff-list'?: string };
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: {
        out: { type: 'string' }, ref: { type: 'string', multiple: true }, worktree: { type: 'string' }, 'void-adr': { type: 'string', multiple: true },
        'leased-adr': { type: 'string', multiple: true }, 'ledger-review': { type: 'string' }, 'diff-list': { type: 'string' },
      },
      strict: true,
      allowPositionals: false,
    }));
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const revs: Record<string, string> = {};
  for (const spec of values.ref ?? []) {
    const eq = spec.indexOf('=');
    const key = spec.slice(0, Math.max(eq, 0)), rev = eq < 0 ? '' : spec.slice(eq + 1);
    if (key === '' || rev === '') throw new UsageError(`--ref ${spec}: expected <repository>=<revision>`);
    if (!(REPO_KEYS as readonly string[]).includes(key)) throw new UsageError(`--ref ${spec}: unknown repository ${key} (known: ${REPO_KEYS.join(', ')})`);
    if (Object.hasOwn(revs, key)) throw new UsageError(`--ref ${spec}: ${key} is given more than once`);
    revs[key] = rev;
  }
  if (values.worktree !== undefined && Object.hasOwn(revs, BUILD)) {
    throw new UsageError(`--worktree reads ${BUILD} from a working tree; it cannot be combined with --ref ${BUILD}=…`);
  }
  const adrs = (flag: 'void-adr' | 'leased-adr') => (values[flag] ?? []).map(v => {
    if (!/^[0-9]{4}$/.test(v) || v === '0000') throw new UsageError(`--${flag} ${v}: expected an ADR number of four digits`);
    return Number(v);
  });
  const voidAdrs = adrs('void-adr');
  const leasedAdrs = adrs('leased-adr');
  return {
    ...(values.out !== undefined ? { out: values.out } : {}),
    revs,
    ...(values.worktree !== undefined ? { worktree: resolve(values.worktree) } : {}),
    ...(voidAdrs.length > 0 ? { voidAdrs } : {}),
    ...(leasedAdrs.length > 0 ? { leasedAdrs } : {}),
    ...(values['ledger-review'] !== undefined ? { ledgerReview: resolve(values['ledger-review']) } : {}),
    ...(values['diff-list'] !== undefined ? { diffList: resolve(values['diff-list']) } : {}),
  };
}

/**
 * The ADR numbers of the ledger for a run given none (DD-260, DD-265, DD-266): one that reads casxi-build at
 * origin/main (the pusher's run) or from a working tree (`--worktree`) reads them as the CI entry does
 * (ci/ledger-refs.ts readLedgerRefs, step 7 of ci/main.ts), at the commit it reads (origin/main's head, or the working
 * tree's HEAD) and from that repository's `origin/ledger`, or the ref ATLAS_LEDGER_REF of `env` names, as the rest of the
 * run reads the export (0.3's DD-412): the voided and the still leased, whatever the effectivity table says; a run
 * given `--void-adr` or `--leased-adr`, or reading casxi-build at `--ref` (the CI entry's own), takes what it is given.
 * Sets `ctx.voidAdrs` and `ctx.leasedAdrs` and returns the line to log: what was read, or that nothing was and why;
 * undefined when it did not read.
 */
export async function readLedgerAdrs(ctx: Pick<ExtractCtx, 'build' | 'buildHead' | 'voidAdrs' | 'leasedAdrs'>, opts: Pick<SyncOptions, 'revs' | 'voidAdrs' | 'leasedAdrs'>, env: NodeJS.ProcessEnv = process.env): Promise<string | undefined> {
  if (opts.voidAdrs !== undefined || opts.leasedAdrs !== undefined || Object.hasOwn(opts.revs, BUILD)) return undefined;
  const refs = await readLedgerRefs(ctx.build, ctx.buildHead, env.ATLAS_LEDGER_REF || undefined);
  if (refs.voidAdrs.length > 0) ctx.voidAdrs = new Set(refs.voidAdrs);
  if (refs.leasedAdrs.length > 0) ctx.leasedAdrs = new Set(refs.leasedAdrs);
  return `ADR numbers of the ledger, read as the CI entry reads them at ${ctx.buildHead.slice(0, 7)}: ${adrsRead(refs)}`;
}

/** An error as a run says it (`npm run sync` and serve.ts). */
export const errorLine = (d: Diagnostic): string => `error: ${d.code}: ${d.message}${d.src ? ` (${d.src.path}${d.src.line ? `:${d.src.line}` : ''})` : ''}`;

/** What the periodic review of the ledger gives a bundle (`--ledger-review`; koine/0.3/A05/T01 D4): its diagnostics, and what it read. */
export interface ReviewRead { diagnostics: Diagnostic[]; source: LedgerReview }

/** Read the review's result file; throws when it does not read. */
export function readReview(file: string): ReviewRead {
  const text = readFileSync(file, 'utf8');
  return { diagnostics: reviewDiagnostics(text, REPO_KEYS), source: reviewSource(text) };
}

/** Put the review into the bundle; the export's time is its commit's own, when the repository read (`build`) has it. */
export async function addReview(core: JoinOutput['core'], review: ReviewRead, build: GitRepo): Promise<void> {
  core.diagnostics.push(...review.diagnostics);
  const exported = review.source.ledger ? await build.commit(review.source.ledger) : undefined;
  core.ledgerReview = { ...review.source, ...(exported ? { exportedAt: exported.t } : {}) };
}

/** `npm run sync` with `argv` (the arguments after the script) and `env`; returns the exit code. */
export async function sync(argv: readonly string[], env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const started = performance.now();
  let opts: SyncOptions;
  try {
    opts = parseSyncArgs(argv);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    console.error(`${e.message}\n${USAGE}`);
    return 2;
  }
  // The periodic review's diagnostics (koine/0.3/A05/T01 D4): read before anything, a file that does not read is a usage error.
  let review: ReviewRead | undefined;
  if (opts.ledgerReview !== undefined) {
    try {
      review = readReview(opts.ledgerReview);
    } catch (e) {
      console.error(`--ledger-review ${opts.ledgerReview}: ${(e as Error).message}\n${USAGE}`);
      return 2;
    }
  }
  // The diff list's file goes into a directory that exists, checked before anything is read.
  if (opts.diffList !== undefined && (!existsSync(dirname(opts.diffList)) || !statSync(dirname(opts.diffList)).isDirectory() || (existsSync(opts.diffList) && statSync(opts.diffList).isDirectory()))) {
    console.error(`--diff-list ${opts.diffList}: not a file in a directory that exists\n${USAGE}`);
    return 2;
  }
  const outDir = outputDir(opts.out, env);
  const timings: Timing[] = [];
  const opened = await timed(timings, 'open repositories', () => createContext({
    env, revs: opts.revs, ...(opts.worktree !== undefined ? { worktree: opts.worktree } : {}), ...(opts.voidAdrs ? { voidAdrs: opts.voidAdrs } : {}),
    ...(opts.leasedAdrs ? { leasedAdrs: opts.leasedAdrs } : {}),
  }));
  const { ctx, close } = opened;
  try {
    for (const d of opened.diagnostics) console.warn(`${d.level}: ${d.code}: ${d.message}`);
    if (!ctx) {
      console.error('casxi-build cannot be read; nothing extracted');
      return 1;
    }
    for (const info of ctx.infos) {
      console.log(`${info.key.padEnd(13)} ${info.ref.padEnd(11)} ${info.head.slice(0, 7)} ${info.headTime ?? ''} ${info.url}`);
    }
    if (opts.worktree !== undefined) console.log(`${BUILD} read from the working tree ${opts.worktree} (history from its HEAD)`);
    const adrs = await timed(timings, 'ADR numbers of the ledger', () => readLedgerAdrs(ctx, opts, env));
    if (adrs !== undefined) console.log(adrs);

    const generatedAt = laTime(Math.floor(Date.now() / 1000));
    const stageCounts: string[] = [], linkCounts: string[] = [];
    const diffList: BundleOptions['diffList'] = opts.diffList !== undefined ? {} : undefined;
    const out = await buildBundle(ctx, { generatedAt, diagnostics: opened.diagnostics, timings, stageCounts, linkCounts, env, ...(diffList ? { diffList } : {}) });
    // The extractor's own errors decide the exit code; the review's join the bundle after them.
    const errors: Diagnostic[] = out.core.diagnostics.filter(d => d.level === 'error');
    if (review) await addReview(out.core, review, ctx.build);
    if (review && review.diagnostics.length > 0) console.log(`ledger review: ${review.diagnostics.length} diagnostic(s) from ${opts.ledgerReview}`);
    const manifest = await timed(timings, 'write', () => writeBundle(outDir, out, { generatedAt, repos: ctx.infos }));
    if (opts.diffList !== undefined && diffList?.rows) writeFileSync(opts.diffList, diffListTsv(diffList.rows));

    const tally = (keys: string[]) => {
      const m = new Map<string, number>();
      for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
      return [...m].map(([k, n]) => `${k} ${n}`).join(', ');
    };
    console.log(`\ncasxi-build ${ctx.buildHead.slice(0, 7)} → ${outDir}`);
    console.log(`entities ${out.core.entities.length}: ${tally(out.core.entities.map(e => e.kind))}`);
    console.log(`edges ${out.core.edges.length}: ${tally(out.core.edges.map(e => e.kind + (e.aggregate ? ' (aggregate)' : '')))}`);
    console.log(`timeline: ${out.timeline.commits.length} commits, ${out.timeline.events.length} events, burn-up ${Object.keys(out.timeline.burnup).join(' ')}`);
    console.log(`backlinks ${Object.keys(out.backlinks).length} targets, search ${out.searchDocs.length} documents in ${out.searchShards.docs.length} shards, ${Object.keys(out.shards).length} document shards`);
    console.log('\nstage plans:');
    for (const line of countsByStage(out.core.entities)) console.log(`  ${line}`);
    if (stageCounts.length > 0) {
      console.log('\nstage counts (the keys check-docs printed; koine/0.3/A01/T01 D3):');
      for (const line of stageCounts) console.log(`  ${line}`);
    }
    if (linkCounts.length > 0) {
      console.log('\nlink, document, ID and citation counts (the keys check-docs printed; koine/0.3/A01/T02 D3 and batch 3):');
      for (const line of linkCounts) console.log(`  ${line}`);
    }
    console.log('\nfiles:');
    const shardFiles = manifest.files.filter(f => f.file.startsWith('docs/') && f.file !== BOARD_FILE);
    for (const f of manifest.files.filter(f => !shardFiles.includes(f))) console.log(`  ${f.file.padEnd(16)} ${kb(f.bytes)}`);
    console.log(`  docs/*.json      ${kb(shardFiles.reduce((s, f) => s + f.bytes, 0))} in ${shardFiles.length} shards`);
    console.log(`  total            ${kb(manifest.files.reduce((s, f) => s + f.bytes, 0))}`);
    console.log('\ndiagnostics:');
    for (const line of diagnosticSummary(out.core.diagnostics)) console.log(`  ${line}`);
    const sizes = recordSizeLines(out.core.diagnostics);
    if (sizes.length > 0) {
      console.log('\nrecords over 8 KiB (TS-19; the rule\'s warning, info here):');
      for (const line of sizes) console.log(`  ${line}`);
    }
    if (opts.diffList !== undefined && diffList?.rows) {
      console.log(`\ndiff list (koine/0.3/A02/T00 D3) of casxi-build ${ctx.buildHead.slice(0, 7)} → ${opts.diffList}:`);
      for (const line of diffListCounts(diffList.rows)) console.log(`  ${line}`);
      console.log('mentions of target-scope entries by 「名称」, by the entry\'s project:');
      for (const line of diffList.mentions ?? []) console.log(`  ${line}`);
    }
    for (const d of errors) console.error(errorLine(d));
    timings.push(['total', performance.now() - started]);
    console.log('\ntimings:');
    for (const [label, ms] of timings) console.log(`  ${label.padEnd(26)} ${(ms / 1000).toFixed(2).padStart(6)} s`);
    return errors.length > 0 ? 1 : 0;
  } finally {
    close();
  }
}

// Run only as the entry point (a session, session.ts, and tests import buildBundle and the rest).
if (isEntryPoint(import.meta.url)) {
  process.exitCode = await sync(process.argv.slice(2));
}
