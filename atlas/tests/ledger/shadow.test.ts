// The shadow comparison (koine/0.3/A05/T02 D4, inventory no 124–125): ledger/shadow/ on the importer's samples
// (fixture-read.ts), the export imported from them on the `ledger` branch. One commit, the extractor reading the pages
// against the extractor reading the export, entities, edges and 下一步; the daily report (ShadowReport) and its
// diagnostics on /quality; the exit codes. 下一步 comes from the injected function: a sample one here, the daily
// report's case too (the page's items, so that the cases do not move with koine/0.3/A03/T01's rules; review 1 M-7),
// atlas/shared/ledger/next.ts nextSteps in the command.

import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BUILD, createContext } from '../../extractor/lib/context.ts';
import { isShadowReport } from '../../extractor/ledger-quality.ts';
import { shadow, shadowReport, type ShadowResult } from '../../ledger/shadow/main.ts';
import { activeSlots, type NextStepsFn } from '../../shared/ledger/next.ts';
import type { Core } from '../../shared/model.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { ReadRepo, STAGES } from './fixture-read.ts';

const LIMIT = { timeout: 300_000 };
const repos: ReadRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.remove();
});
const repo = (...a: ConstructorParameters<typeof ReadRepo>) => {
  const r = new ReadRepo(...a);
  repos.push(r);
  return r;
};
const SHADOW = { kalyx: ['0.2', '影子'], koine: ['0.3', '影子'], kosmo: ['0.1', '影子'], krepi: ['0.1', '已回退'], kyto: ['0.1', '影子'] } as const;

/** The items of 下一步 a status page writes, without their numbers. */
const pageItems = (text: string) => (/\n## 下一步\n([\s\S]*?)\n## /.exec(text)?.[1] ?? '').split('\n').flatMap(l => /^\d+\. (.*)$/.exec(l)?.[1] ?? []);

/** A sample NextStepsFn: the items `items` gives the stage's project, with the real slots; each call is noted in `calls`. */
function sampleNext(items: (project: string) => string[], calls: string[] = []): NextStepsFn {
  return (plan, facts, reading) => {
    calls.push(`${plan.project} ${plan.stage}: ${plan.tasks.length} tasks, ${plan.tasks.filter(t => facts.task(t.id) !== undefined).length} with facts, slots ${facts.slots}`);
    return { slots: activeSlots(plan, facts, reading), tasks: new Map(), items: items(plan.project).map(text => ({ task: '', tags: [], criteria: '', budget: '', text })), gate: false };
  };
}

/** The environment of a run on `r` alone (its CASXI_REPOS, the parse cache off), and its cleanup. */
function runEnv(r: ReadRepo): { env: NodeJS.ProcessEnv; done: () => void } {
  const dir = mkdtempSync(path.join(tmpdir(), 'sh-'));
  symlinkSync(r.work, path.join(dir, BUILD), 'dir');
  const cache = process.env.ATLAS_CACHE;
  process.env.ATLAS_CACHE = 'off';
  return {
    env: { ...process.env, CASXI_REPOS: dir, ATLAS_CACHE: 'off' },
    done: () => {
      if (cache === undefined) delete process.env.ATLAS_CACHE;
      else process.env.ATLAS_CACHE = cache;
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

async function compare(r: ReadRepo, rev: string, next: NextStepsFn, projects?: string[]): Promise<ShadowResult> {
  const { env, done } = runEnv(r);
  try {
    return await shadowReport({ open: build => createContext({ env, revs: { [BUILD]: build ?? rev } }), day: '2026-12-07', next, env, ...(projects ? { projects } : {}) });
  } finally {
    done();
  }
}

const show = (d: ShadowResult['report']['differences'][number]) => `${d.project} ${d.kind} ${d.id}: ${d.page} | ${d.export}`;
/** The differences every comparison of the samples has: the import's (batch 1) and the section intro's. */
const SAMPLES = [
  // 等补记录 (batch 1, no 6): RESOLVED on the page, no record resolves it, so the ledger keeps it OPEN
  'koine entity DD-201 resolvedTable: true | —', 'koine entity DD-201 state: "resolved" | "open"',
  'krepi entity KD-05 resolvedTable: true | —', 'krepi entity KD-05 state: "resolved" | "open"',
  // the source record kosmo's 发现登记 gives in its section intro, which the rendered page does not hold (OD-D285 question 2)
  'kosmo entity UD-01 sourceRecord: "progress/history/kosmo/2026-11-08-founding.md" | —',
  'kosmo entity UD-02 sourceRecord: "progress/history/kosmo/2026-11-08-founding.md" | —',
  'kosmo entity progress/history/kosmo/2026-11-08-founding.md findings: ["UD-01","UD-02"] | []',
];

describe('the shadow comparison on one commit (no 124)', () => {
  it('compares every project T55 gives 影子 or 已回退, each at its current status page\'s stage, entities, edges and 下一步', LIMIT, async () => {
    // T55 gives koine 0.2: the stage compared is the current status page's, 0.3 (the gate's snapshotTargets)
    const r = repo({ ...SHADOW, koine: ['0.2', '影子'] });
    const a = r.git('rev-parse', 'HEAD').trim();
    const { commit: ledger } = await r.exportAt(a);
    const calls: string[] = [];
    const koine = pageItems(r.read('progress/projects/koine-0.3.md'));
    expect(koine.length).toBe(3);
    const res = await compare(r, a, sampleNext(p => (p === 'koine' ? koine : []), calls));
    expect([...res.compared]).toEqual(Object.entries(STAGES));
    expect(res.skipped).toEqual([]);
    expect([res.report.commit, res.report.ledger, res.report.day]).toEqual([a, ledger, '2026-12-07']);
    expect(res.report.differences.map(show)).toEqual(SAMPLES);
    // the function is given each compared stage the plan has (only koine's is in the sample repository), with the ledger's
    // facts: the five tasks the samples import (A05/T02, PLANNED, has no task event) and OD-D274's six slots
    expect(calls).toEqual(['koine 0.3: 6 tasks, 5 with facts, slots 6']);
  });

  it('a status row or a 下一步 item the page changes after the export is a difference', LIMIT, async () => {
    const r = repo(SHADOW);
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a);
    const page = r.read('progress/projects/koine-0.3.md');
    const items = pageItems(page);
    const changed = page.replace('| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN | 已开工，未勾选；', '| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN | 批 1 勾选 D1；')
      .replace(`1. ${items[0]}\n2. ${items[1]}`, `1. ${items[1]}\n2. ${items[0]}`);
    expect(changed).not.toBe(page);
    const b = r.merge({ 'progress/projects/koine-0.3.md': changed });
    const res = await compare(r, b, sampleNext(p => (p === 'koine' ? items : [])), ['koine']);
    expect([...res.compared]).toEqual([['koine', '0.3']]);
    const note = (x: string) => JSON.stringify(`${x}[开工](../history/koine/2026-12-06-a05-t01-start.md)`);
    const plain = (s: string) => s.replace(/`/g, '');
    expect(res.report.differences.map(show)).toEqual([
      'koine entity DD-201 resolvedTable: true | —', 'koine entity DD-201 state: "resolved" | "open"',
      `koine entity koine/0.3/A05/T01 note: ${note('批 1 勾选 D1；')} | ${note('已开工，未勾选；')}`,
      `koine next koine/0.3/A05/T01: 2. ${plain(items[0])} | 1. ${plain(items[0])}`,
      `koine next koine/0.3/A05/T02: 1. ${plain(items[1])} | 2. ${plain(items[1])}`,
    ]);
  });

  it('a switched project is not compared; a stage the export has not written is one difference', LIMIT, async () => {
    const r = repo(SHADOW);
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a, [], { view: { stages: new Map(Object.entries(STAGES).filter(([p]) => p !== 'kyto')) } });
    const c = r.cutover('koine', { ...SHADOW, koine: ['0.3', '台账'] });
    const res = await compare(r, c, sampleNext(() => []), ['koine', 'kyto']);
    expect(res.skipped).toEqual([{ project: 'koine', reason: 'switched (台账): both sides read the export' }]);
    expect([...res.compared]).toEqual([]);
    expect(res.report.differences.map(show)).toEqual(['kyto entity kyto@0.1: progress/projects/kyto-0.1.md | — (no snapshot/kyto-0.1/status.md)']);
  });
});

describe('the daily report (no 125)', () => {
  it('is a ShadowReport with each difference and each side\'s SHA-256; the run given it lists each difference on /quality', LIMIT, async () => {
    const r = repo(SHADOW);
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a);
    const out = path.join(mkdtempSync(path.join(tmpdir(), 'sr-')), 'shadow-2026-12-07.json');
    // the command, with a sample function giving koine's first two items of 下一步 the other way round
    const items = pageItems(r.read('progress/projects/koine-0.3.md'));
    const swapped = [items[1], items[0], ...items.slice(2)];
    const { env, done } = runEnv(r);
    let code: number;
    try {
      code = await shadow(['--ref', `${BUILD}=${a}`, '--day', '2026-12-07', '--out', out], env, sampleNext(p => (p === 'koine' ? swapped : [])));
      expect(await shadow(['--out', out, '--day', '7 Dec'], env)).toBe(2);
      expect(await shadow(['--ref', `${BUILD}=${a}`], env)).toBe(2);
    } finally {
      done();
    }
    expect(code).toBe(1);
    const report: unknown = JSON.parse(readFileSync(out, 'utf8'));
    expect(isShadowReport(report)).toBe(true);
    if (!isShadowReport(report)) return;
    const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
    expect(report.sha256).toEqual({ page: sha(`${out}.page.txt`), export: sha(`${out}.export.txt`) });
    expect(report.sha256.page).not.toBe(report.sha256.export);
    expect(report.differences.filter(d => d.kind !== 'next').map(show)).toEqual(SAMPLES);
    expect(report.differences.filter(d => d.kind === 'next').map(d => d.id)).toEqual(['koine/0.3/A05/T01', 'koine/0.3/A05/T02']);
    // the run that builds the site reads it (ATLAS_SHADOW_REPORT): one ledger-shadow-diff per difference
    const before = process.env.ATLAS_SHADOW_REPORT;
    process.env.ATLAS_SHADOW_REPORT = out;
    let core: Core;
    try {
      core = (await extractSample(r.work, a, path.join(mkdtempSync(path.join(tmpdir(), 'sq-')), 'data'))).core;
    } finally {
      if (before === undefined) delete process.env.ATLAS_SHADOW_REPORT;
      else process.env.ATLAS_SHADOW_REPORT = before;
    }
    expect(core.diagnostics.filter(d => d.code === 'ledger-shadow-diff').length).toBe(report.differences.length);
  });

  it('exits 0 when T55 gives no project to compare (no difference), 3 when a project is asked and there is no ledger branch (review 1 M-6)', LIMIT, async () => {
    // T55 with no row, as on koine's main before the first shadow period; no export
    const r = repo({});
    const a = r.git('rev-parse', 'HEAD').trim();
    const out = path.join(mkdtempSync(path.join(tmpdir(), 'sr-')), 'shadow-2026-12-07.json');
    const { env, done } = runEnv(r);
    try {
      expect(await shadow(['--ref', `${BUILD}=${a}`, '--day', '2026-12-07', '--out', out], env, sampleNext(() => []))).toBe(0);
      const report: unknown = JSON.parse(readFileSync(out, 'utf8'));
      expect(isShadowReport(report) && report.differences).toEqual([]);
      expect(await shadow(['--ref', `${BUILD}=${a}`, '--project', 'koine', '--day', '2026-12-07', '--out', out], env, sampleNext(() => []))).toBe(3);
    } finally {
      done();
    }
  });
});
