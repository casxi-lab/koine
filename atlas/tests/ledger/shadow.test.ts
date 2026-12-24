// The shadow comparison (koine/0.3/A05/T02 D4, inventory no 124–125): ledger/shadow/ on the importer's samples
// (fixture-read.ts), the export imported from them on the `ledger` branch. One commit, the extractor reading the pages
// against the extractor reading the export, entities, edges and 下一步; the daily report (ShadowReport) and its
// diagnostics on /quality; the exit codes. 下一步 comes from the injected function: a sample one here, the daily
// report's case too (the page's items, so that the cases do not move with koine/0.3/A03/T01's rules; review 1 M-7),
// atlas/shared/ledger/next.ts nextSteps in the command; it is given N of the compared stage (DD-233, DD-397).

import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUILD, createContext } from '../../extractor/lib/context.ts';
import { CLOSED_BY } from '../../extractor/lib/ledger-view.ts';
import { isShadowReport } from '../../extractor/ledger-quality.ts';
import { budgetCore, compareSides, itemBudgetCore, type ShadowSide } from '../../ledger/shadow/compare.ts';
import { shadow, shadowReport, type ShadowResult } from '../../ledger/shadow/main.ts';
import { activeSlots, budgetText, type NextStepsFn } from '../../shared/ledger/next.ts';
import { replay, slotsOf } from '../../shared/ledger/projection.ts';
import type { Core } from '../../shared/model.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { spec } from './agent-fixture.ts';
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
const SHADOW = { kalyx: ['0.2', '影子'], koine: ['0.3', '影子'], kosmo: ['0.1', '影子'], krepi: ['0.1', '影子'], kyto: ['0.1', '影子'] } as const;

/** The items of 下一步 a status page writes, without their numbers. */
const pageItems = (text: string) => (/\n## 下一步\n([\s\S]*?)\n## /.exec(text)?.[1] ?? '').split('\n').flatMap(l => /^\d+\. (.*)$/.exec(l)?.[1] ?? []);

/**
 * A sample NextStepsFn: the items `items` gives the stage's project (and N the function is given), with the real slots;
 * each call is noted in `calls`.
 */
function sampleNext(items: (project: string, slots: number | undefined) => string[], calls: string[] = []): NextStepsFn {
  return (plan, facts, reading) => {
    calls.push(`${plan.project} ${plan.stage}: ${plan.tasks.length} tasks, ${plan.tasks.filter(t => facts.task(t.id) !== undefined).length} with facts, slots ${facts.slots}`);
    return { slots: activeSlots(plan, facts, reading), tasks: new Map(), items: items(plan.project, facts.slots).map(text => ({ task: '', tags: [], criteria: '', budget: '', text })), gate: false };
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
/**
 * The differences every comparison of the samples has: the import's (batch 1). The section intros (kosmo's sources of
 * UD-01 and UD-02 in 发现登记, the decisions kyto and krepi decided in the prose of 待负责人决定) are on the rendered page
 * as on the status page (DD-241); what the page's side reads of their wording is the old reading's, which the comparison
 * leaves out (WORDED_FIELDS; koine/0.3/A02/T01), so they give none.
 */
const SAMPLES = [
  // 等补记录 (batch 1, no 6): RESOLVED on the page, no record resolves it, so the ledger keeps it OPEN
  'koine entity DD-201 resolvedTable: true | —', 'koine entity DD-201 state: "resolved" | "open"',
  'krepi entity KD-05 resolvedTable: true | —', 'krepi entity KD-05 state: "resolved" | "open"',
];

describe('the shadow comparison on one commit (no 124)', () => {
  it('compares every project T55 gives 影子, each at its current status page\'s stage, entities, edges and 下一步', LIMIT, async () => {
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

  it('a switched project and one rolled back are not compared; a stage the export has not written is one difference', LIMIT, async () => {
    const r = repo(SHADOW);
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a, [], { view: { stages: new Map(Object.entries(STAGES).filter(([p]) => p !== 'kyto')) } });
    const c = r.cutover('koine', { ...SHADOW, koine: ['0.3', '台账'], kosmo: ['0.1', '已回退'] });
    const res = await compare(r, c, sampleNext(() => []), ['koine', 'kosmo', 'kyto']);
    expect(res.skipped).toEqual([
      { project: 'koine', reason: 'switched (台账): both sides read the export' },
      { project: 'kosmo', reason: `rolled back (已回退): what its page words is not read before ${CLOSED_BY} is reverted` },
    ]);
    expect([...res.compared]).toEqual([]);
    expect(res.report.differences.map(show)).toEqual(['kyto entity kyto@0.1: progress/projects/kyto-0.1.md | — (no snapshot/kyto-0.1/status.md)']);
  });

  it('the export\'s 下一步 is given N of the compared stage, as T56 takes it: a later slots.set of another stage is not this one\'s (DD-397; DD-233)', LIMIT, async () => {
    const r = repo(SHADOW);
    const a = r.git('rev-parse', 'HEAD').trim();
    // after the import (0.3's N, OD-D274's six slots), a slots.set of koine 0.2 with one slot: the last N written
    const { events } = await r.exportAt(a, [{ type: 'slots.set', project: 'koine', subject: 'koine', payload: { slots: 1, decision: 'OD-D274', date: '2026-12-07', stage: '0.2' }, mode: 'ledger' }]);
    const g = replay(spec, events).groups.main;
    expect([slotsOf(g, 'koine')?.slots, slotsOf(g, 'koine', '0.3')?.slots]).toEqual([1, 6]);
    // a function giving the page's items, as many as N it is given: 0.3's own N gives them all, so no difference of 下一步
    const items = pageItems(r.read('progress/projects/koine-0.3.md'));
    expect(items.length).toBe(3);
    const calls: string[] = [];
    const res = await compare(r, a, sampleNext((p, slots) => (p === 'koine' ? items.slice(0, slots) : []), calls), ['koine']);
    expect(res.report.differences.map(show)).toEqual(SAMPLES.filter(d => d.startsWith('koine ')));
    expect(calls).toEqual(['koine 0.3: 6 tasks, 5 with facts, slots 6']);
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

  it('DD-497: a project named with --project and not compared is exit 3, beside a compared one too: the report is written and says which were compared and which not; without --project the exit code is that of the differences (koine/0.4/A05/T01)', LIMIT, async () => {
    const r = repo(SHADOW);
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a);
    const c = r.cutover('koine', { ...SHADOW, koine: ['0.3', '台账'] });
    const out = path.join(mkdtempSync(path.join(tmpdir(), 'sr-')), 'shadow-2026-12-07.json');
    const { env, done } = runEnv(r);
    const errors: string[] = [];
    const said = vi.spyOn(console, 'error').mockImplementation((...x: unknown[]) => void errors.push(x.join(' ')));
    const run = async (...projects: string[]) => {
      rmSync(out, { force: true });
      const code = await shadow(['--ref', `${BUILD}=${c}`, '--day', '2026-12-07', '--out', out, ...projects.flatMap(p => ['--project', p])], env, sampleNext(() => []));
      const report: unknown = JSON.parse(readFileSync(out, 'utf8'));
      if (!isShadowReport(report)) throw new Error('not a ShadowReport');
      return [code, report.compared, report.skipped, report.differences.length];
    };
    const skipped = [{ project: 'koine', reason: 'switched (台账): both sides read the export' }];
    try {
      expect(await run('koine')).toEqual([3, {}, skipped, 0]);
      expect(errors).toEqual(['ledger:shadow: not compared: koine (switched (台账): both sides read the export)']);
      expect(await run('koine', 'kyto')).toEqual([3, { kyto: '0.1' }, skipped, 0]);
      expect(await run('kyto')).toEqual([0, { kyto: '0.1' }, [], 0]);
      // krepi's KD-05 (SAMPLES): koine is not asked for, so nothing is left out
      expect(await run()).toEqual([1, { kalyx: '0.2', kosmo: '0.1', krepi: '0.1', kyto: '0.1' }, [], 2]);
      expect(errors).toHaveLength(2);
    } finally {
      said.mockRestore();
      done();
    }
  });

  it('DD-497: a report written before it, without `compared` and `skipped`, is still read; one where they have another form is not (koine/0.4/A05/T01)', () => {
    const old = { schema: 1, day: '2026-12-07', commit: 'a'.repeat(40), ledger: 'b'.repeat(40), differences: [], sha256: { page: 'c', export: 'd' } };
    expect(isShadowReport(old)).toBe(true);
    expect(isShadowReport({ ...old, compared: { koine: '0.3' }, skipped: [{ project: 'kyto', reason: 'r' }] })).toBe(true);
    for (const x of [{ compared: ['koine'] }, { compared: { koine: 0.3 } }, { skipped: {} }, { skipped: ['kyto'] }, { skipped: [{ project: 'kyto' }] }]) {
      expect([x, isShadowReport({ ...old, ...x })]).toEqual([x, false]);
    }
  });
});

describe('下一步\'s 剩余预算: the size, the limit and the budget used (OD-D537; DD-354)', () => {
  const side = (items: string[]): ShadowSide => ({ core: { entities: [], edges: [] }, next: new Map([['koine', items]]) });
  const diff = (page: string[], exp: string[]) => compareSides(['koine'], side(page), side(exp), () => 'progress/projects/koine-0.3.md').differences.map(d => [d.id, d.page, d.export]);
  const item = (budget: string, task = 'koine/0.3/C00/T02', criteria = '批 2，D3') => `\`${task}\`（活动，已开工）：${criteria}；剩余预算 ${budget}。`;
  // the 12-12 report's item 2: the page's short form, the function's text (ADR-0081 decision 30)
  const short = 'M，≤4 批，用 1';
  const full = 'M，≤4 批（记录 1 批，计划页与提案 1 批，目标全集中三格的表 2 批：机械改写 1 批、该线逐行确认 1 批），用尽按 TS-07 停止，用 1';

  it('reads a budget as its size, its limit without the note and its budget used; another text as written', () => {
    expect(budgetCore(full)).toBe(short);
    expect(budgetCore(short)).toBe(short);
    expect(budgetCore('S，1 批（切换 PR），用尽按 TS-07 停止，用 0')).toBe('S，1 批，用 0');
    // a size alone and a clause after it; the old cells' clauses; full gate runs; no budget used declared
    expect(budgetCore('M，用尽按 TS-07 停止，用 0')).toBe('M，用 0');
    expect(budgetCore('M，≤4 PR（koine 2、krepi 2），完整门 ≤2 次，用 3、1')).toBe('M，≤4 PR，用 3、1');
    expect(budgetCore('L，≤6 批，用量未声明')).toBe('L，≤6 批，用量未声明');
    for (const other of ['待定', 'M，≤4 批', '≤4 批，用 1']) expect(budgetCore(other)).toBe(other);
    expect(itemBudgetCore(item(full))).toBe(item(short));
    expect(itemBudgetCore('`koine/0.3/C00/T02`（活动，已开工）：批 2，D3')).toBe('`koine/0.3/C00/T02`（活动，已开工）：批 2，D3');
  });

  it('the item of a cell with links, the full gate\'s limit and the clause of TS-07 reads as the page\'s short form, which the rollback writes (koine/0.3/A04/T07 D3)', () => {
    const cell = 'M，≤3 个 `atlas/` 的 PR（PR 1 新增；见 [关闭记录](../progress/history/koine/2026-12-05-g00-t03-close.md)、[交付计划](koine.md#任务行与执行)），完整门 ≤2 次；用尽按 TS-07 停止';
    const text = budgetText(cell, { used: 0 });
    expect(text).toBe(`${cell.replace('；用尽', '，用尽')}，用 0`);
    expect(diff([item('M，≤3 个 `atlas/` 的 PR，用 0')], [item(text)])).toEqual([]);
    expect(diff([item('M，≤3 个 `atlas/` 的 PR，用 1')], [item(text)])).toEqual([['koine/0.3/C00/T02', ...['1', '0'].map(n => `1. ${item(`M，≤3 个 atlas/ 的 PR，用 ${n}`).replace(/`/g, '')}`)]]);
  });

  it('the short form and the full text of the same values are equal', () => {
    expect(diff([item(short)], [item(full)])).toEqual([]);
    expect(diff([item('S，1 批，用 0', 'koine/0.3/C01/T01', '本批判据待开工记录')], [item('S，1 批（切换 PR），用尽按 TS-07 停止，用 0', 'koine/0.3/C01/T01', '本批判据待开工记录')])).toEqual([]);
  });

  it('a size, a limit or a budget used that differs is a difference; so are the tags, the criteria and the place, as before', () => {
    for (const other of [full.replace(/^M/, 'L'), full.replace('≤4 批', '≤3 批'), full.replace('≤4 批', '≤4 PR'), full.replace(/用 1$/, '用 2')]) {
      expect(diff([item(short)], [item(other)])).toEqual([['koine/0.3/C00/T02', `1. ${itemBudgetCore(item(short)).replace(/`/g, '')}`, `1. ${itemBudgetCore(item(other)).replace(/`/g, '')}`]]);
    }
    expect(diff([item(short)], [item(full, 'koine/0.3/C00/T02', '批 3，D3')])).toHaveLength(1);
    expect(diff([item(short)], [item(full).replace('活动，已开工', '可执行，不在活动位')])).toHaveLength(1);
    expect(diff([item(short), item(short, 'koine/0.3/C00/T03')], [item(full, 'koine/0.3/C00/T03'), item(full)]).map(([id]) => id)).toEqual(['koine/0.3/C00/T02', 'koine/0.3/C00/T03']);
  });
});
