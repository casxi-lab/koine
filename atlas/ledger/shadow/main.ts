// The shadow comparison as a command (koine/0.3/A05/T02 D4, inventory no 124–126; ADR-0076 decision 11). Usage
// (atlas/README.md, Ledger, Shadow comparison):
//
//   npm run -s ledger:shadow -- [--ref <repository>=<revision>]… [--project <key>]… [--day <YYYY-MM-DD>] --out <report.json>
//
// On one koine commit (`--ref casxi-build=<rev>`, else the checkout's HEAD, as `npm run sync` reads it) it runs the
// extractor twice: once as every run does (the pages), once with the compared projects read from the export
// (extractor/main.ts BundleOptions.readExport), each at the stage of its current status page (the overview's first
// link, as the gate's snapshotTargets takes the export's directories, koine@57c777d3:atlas/extractor/spec-gate.ts:775–786).
// The compared projects: `--project`, else those the ledger effectivity table (T55) gives 影子 at the commit; a
// project switched (台账) reads the export on both sides and is not compared, nor is one rolled back, whose page's wording
// is not read (extractor/old-reading/permit.ts). 下一步: the page's is the status page's
// list (the tasks' items, in order); the export's is the injected NextStepsFn's for the export's ledger (the plan at
// the commit, ledger/plan.ts readPlan, and the facts of the exported events, shared/ledger/facts.ts, with N of the
// compared stage: its own slots.set, as the export's T56 and the snapshot's 下一步 take it, ledger/plan.ts viewOn;
// DD-233, 0.3's DD-397): the command injects atlas/shared/ledger/next.ts nextSteps (koine/0.3/A03/T01 batch 1), the
// tests a sample function.
//
// It writes the daily report (extractor/ledger-quality.ts ShadowReport: the day, the commits, each difference, the
// SHA-256 of each side's compared text) to --out, and the two compared texts beside it (`<out>.page.txt`,
// `<out>.export.txt`), and prints a summary line (JSON). The run that builds the site reads the report with
// ATLAS_SHADOW_REPORT=<file> (/quality, `ledger-shadow-diff`). Exit codes: 0 no difference, 1 differences (the report
// is written), 2 usage, 3 the commit or the export cannot be read, or a project named with --project was not compared
// (the report is written, and says which and why; koine/0.4/A05/T01, 0.3's DD-497): no difference of a project left out
// must not read as both sides being the same.

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { BUILD, createContext, type ExtractCtx, type OpenedContext } from '../../extractor/lib/context.ts';
import { isEntryPoint } from '../../extractor/lib/entry.ts';
import { CLOSED_BY, ledgerViewOf, ROLLED_BACK, statusPagePath } from '../../extractor/lib/ledger-view.ts';
import { REPO_KEYS } from '../../extractor/lib/repos.ts';
import type { ShadowReport } from '../../extractor/ledger-quality.ts';
import { buildBundle } from '../../extractor/main.ts';
import { laDay, laTime } from '../../extractor/timeline.ts';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import { nextSteps, type NextStepsFn } from '../../shared/ledger/next.ts';
import type { Core, Task } from '../../shared/model.ts';
import { GitTree } from '../import/tree.ts';
import { AddOrder, PlanCache, readPlan } from '../plan.ts';
import { compareSides, type ShadowDifference } from './compare.ts';

/** The state of T55 whose projects are compared. */
export const COMPARED_STATE = '影子';

export interface ShadowOptions {
  /**
   * Opens the repositories (called twice: each side reads a context of its own); the second call names the commit of
   * casxi-build the first read, so that both sides read the same one.
   */
  open: (build?: string) => Promise<OpenedContext>;
  /** The day the report covers (America/Los_Angeles). */
  day: string;
  /** The compared projects; default the projects T55 gives COMPARED_STATE. */
  projects?: readonly string[];
  next: NextStepsFn;
  env?: NodeJS.ProcessEnv;
}

export interface ShadowResult {
  report: ShadowReport;
  /** The compared projects and their stages. */
  compared: Map<string, string>;
  /** Projects asked for that are not compared, and why. */
  skipped: { project: string; reason: string }[];
  texts: { page: string; export: string };
}

/** The 下一步 items the page gives a stage: the items of its tasks (activeLabel), by their place. */
export function pageNext(core: Pick<Core, 'entities'>, project: string, stage: string): string[] {
  return core.entities.filter((e): e is Task => e.kind === 'task' && e.version === `${project}@${stage}` && e.next !== undefined && e.activeLabel !== undefined)
    .sort((a, b) => a.next!.ordinal - b.next!.ordinal).map(t => t.activeLabel!);
}

async function opened(open: () => Promise<OpenedContext>): Promise<{ ctx: ExtractCtx; close: () => void }> {
  const o = await open();
  if (!o.ctx) {
    o.close();
    throw new ShadowError(`${BUILD} cannot be read: ${o.diagnostics.map(d => d.message).join('; ') || 'no context'}`);
  }
  return { ctx: o.ctx, close: o.close };
}

/** The comparison cannot run (exit 3). */
export class ShadowError extends Error {}

/** The shadow comparison of the commit `o.open` opens; see the head of this file. */
export async function shadowReport(o: ShadowOptions): Promise<ShadowResult> {
  const env = o.env ?? process.env;
  const generatedAt = laTime(Math.floor(Date.now() / 1000));
  const a = await opened(() => o.open());
  let pageCore: Core, rows: { project: string; state: string }[], commit: string, plan: Awaited<ReturnType<typeof readPlan>>;
  try {
    pageCore = (await buildBundle(a.ctx, { generatedAt, env })).core;
    rows = (await ledgerViewOf(a.ctx)).rows;
    commit = a.ctx.buildHead;
    plan = await readPlan(new GitTree(a.ctx.build.dir, commit), new PlanCache(), new Map(), undefined, new AddOrder(a.ctx.build.dir));
  } finally {
    a.close();
  }
  const skipped: ShadowResult['skipped'] = [];
  const asked = o.projects ?? rows.filter(r => r.state === COMPARED_STATE).map(r => r.project);
  const compared = new Map<string, string>();
  for (const p of [...new Set(asked)].sort()) {
    const state = rows.find(r => r.project === p)?.state;
    const stage = plan.current.get(p);
    if (state === '台账') skipped.push({ project: p, reason: 'switched (台账): both sides read the export' });
    else if (state === ROLLED_BACK) skipped.push({ project: p, reason: `rolled back (${ROLLED_BACK}): what its page words is not read before ${CLOSED_BY} is reverted` });
    else if (stage === undefined) skipped.push({ project: p, reason: 'the overview links no current status page' });
    else compared.set(p, stage);
  }
  const b = await opened(() => o.open(commit));
  let exportCore: Core, view: Awaited<ReturnType<typeof ledgerViewOf>>;
  try {
    exportCore = (await buildBundle(b.ctx, { generatedAt, env, readExport: compared })).core;
    view = await ledgerViewOf(b.ctx);
  } finally {
    b.close();
  }
  const differences: ShadowDifference[] = [];
  if (compared.size > 0 && !view.sha) throw new ShadowError(`the repository has no ledger branch to compare ${[...compared.keys()].join(', ')} with`);
  const pageNextOf = new Map<string, string[]>(), exportNextOf = new Map<string, string[]>();
  for (const [p, stage] of [...compared]) {
    // A stage the export has not written: one difference, the project's other values are not compared.
    if (view.switched.get(p)?.page === undefined) {
      differences.push({ project: p, kind: 'entity', id: `${p}@${stage}`, page: statusPagePath(p, stage), export: `— (no snapshot/${p}-${stage}/status.md)` });
      compared.delete(p);
      continue;
    }
    pageNextOf.set(p, pageNext(pageCore, p, stage));
    const planStage = plan.stages.find(s => s.project === p && s.stage === stage);
    const spec = view.spec;
    // N of the compared stage (DD-233): a slots.set another stage wrote later is not this one's (0.3's DD-397)
    exportNextOf.set(p, planStage && spec && view.group ? o.next(planStage, ledgerFacts(spec, view.group, p, factsIndex(spec, view.events ?? []), stage), spec).items.map(i => i.text) : []);
  }
  const c = compareSides([...compared.keys()], { core: pageCore, next: pageNextOf }, { core: exportCore, next: exportNextOf }, p => statusPagePath(p, compared.get(p)!));
  differences.push(...c.differences);
  return { report: { schema: 1, day: o.day, commit, ledger: view.sha ?? '', compared: Object.fromEntries(compared), skipped, differences, sha256: c.sha256 }, compared, skipped, texts: c.texts };
}

const USAGE = 'usage: npm run -s ledger:shadow -- [--ref <repository>=<revision>]... [--project <key>]... [--day <YYYY-MM-DD>] --out <report.json>';

/** `npm run ledger:shadow` with `argv` and `env`; returns the exit code. */
export async function shadow(argv: readonly string[], env: NodeJS.ProcessEnv = process.env, next: NextStepsFn = nextSteps): Promise<number> {
  let values: { ref?: string[]; project?: string[]; day?: string; out?: string };
  try {
    ({ values } = parseArgs({ args: [...argv], options: { ref: { type: 'string', multiple: true }, project: { type: 'string', multiple: true }, day: { type: 'string' }, out: { type: 'string' } }, strict: true, allowPositionals: false }));
  } catch (e) {
    console.error(`${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  const revs: Record<string, string> = {};
  for (const spec of values.ref ?? []) {
    const [key, rev] = [spec.slice(0, Math.max(spec.indexOf('='), 0)), spec.slice(spec.indexOf('=') + 1)];
    if (!key || !rev || !(REPO_KEYS as readonly string[]).includes(key) || Object.hasOwn(revs, key)) {
      console.error(`--ref ${spec}: expected <repository>=<revision>, once per known repository\n${USAGE}`);
      return 2;
    }
    revs[key] = rev;
  }
  if (!values.out || (values.day !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(values.day))) {
    console.error(`${values.out ? `--day ${values.day}: expected YYYY-MM-DD` : '--out is required'}\n${USAGE}`);
    return 2;
  }
  const out = resolve(values.out);
  let r: ShadowResult;
  try {
    r = await shadowReport({
      open: build => createContext({ env, revs: build ? { ...revs, [BUILD]: build } : revs }), day: values.day ?? laDay(Math.floor(Date.now() / 1000)), next, env,
      ...(values.project ? { projects: values.project } : {}),
    });
  } catch (e) {
    if (!(e instanceof ShadowError)) throw e;
    console.error(`ledger:shadow: ${e.message}`);
    return 3;
  }
  writeFileSync(out, `${JSON.stringify(r.report, null, 1)}\n`);
  writeFileSync(`${out}.page.txt`, r.texts.page);
  writeFileSync(`${out}.export.txt`, r.texts.export);
  console.log(JSON.stringify({
    day: r.report.day, commit: r.report.commit, ledger: r.report.ledger, compared: r.report.compared, skipped: r.skipped,
    differences: r.report.differences.length, sha256: r.report.sha256, report: out,
  }));
  if (values.project && r.skipped.length > 0) {
    console.error(`ledger:shadow: not compared: ${r.skipped.map(s => `${s.project} (${s.reason})`).join('; ')}`);
    return 3;
  }
  return r.report.differences.length > 0 ? 1 : 0;
}

if (isEntryPoint(import.meta.url)) {
  process.exitCode = await shadow(process.argv.slice(2));
}
