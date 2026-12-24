// A stage plan split by milestone (ADR-0066 decisions 2–5; DD-176 of koine/0.2/A01/T02): the index
// page plans/<p>-<x.y>.md and one page plans/<p>-<x.y>-<milestone>.md per milestone, read joined.
//
// Fixtures (tests/fixtures/plans/split/) are SYNTHETIC: krepi-0.1-unsplit.md is a stage plan before
// the split, and krepi-0.1.md, krepi-0.1-f00.md and krepi-0.1-v00.md are the same plan split by the
// rule of ADR-0066 decision 3 (koine/0.2/C00/T00's split: the body of each milestone section moves to its
// page after an H1 with the section's title and a line linking the index page; the index keeps the
// heading and a line linking the page).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { docKindOf } from '../../extractor/sources/docs.ts';
import { parsePlans, parseStagePlan, planPaths, type StagePlan } from '../../extractor/sources/plans.ts';
import { joinStagePlan, milestonePages } from '../../extractor/sources/plans-stage.ts';

const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/split/${name}`, import.meta.url), 'utf8');
const ctx = parseCtx('f'.repeat(40));
const PLAN = 'plans/krepi-0.1.md';
const F00 = 'plans/krepi-0.1-f00.md';
const V00 = 'plans/krepi-0.1-v00.md';
const files = (): Record<string, string> => ({
  [PLAN]: fixture('krepi-0.1.md'), [F00]: fixture('krepi-0.1-f00.md'), [V00]: fixture('krepi-0.1-v00.md'),
});
const pages = () => milestonePages(files(), PLAN);

/** The entities of a parsed plan without their sources (and the title, the only text the split changes). */
function bare(s: StagePlan) {
  const strip = <T extends { src?: unknown }>(xs: readonly T[]) => xs.map(({ src: _src, ...rest }) => rest);
  return {
    milestones: strip(s.milestones), tasks: strip(s.tasks), cancelled: strip(s.cancelled), criteria: strip(s.criteria),
    checkpoints: strip(s.checkpoints), edges: strip(s.edges),
    diagnostics: s.diagnostics.map(d => [d.level, d.code]),
  };
}

describe('a stage plan split by milestone', () => {
  it('lists the milestone pages of a live stage plan only', () => {
    const all = { ...files(), 'plans/krepi-0.2-f00.md': '# x\n', 'plans/kalyx-0.1-f00.md': '# x\n', 'plans/krepi-target-v0.2.md': '# x\n' };
    expect(milestonePages(all, PLAN).map(p => p.path)).toEqual([F00, V00]);
    expect(milestonePages(all, 'plans/archive/krepi-0.1.md')).toEqual([]);
    expect(planPaths(Object.keys(all))).toEqual(expect.arrayContaining([PLAN, F00, V00, 'plans/krepi-0.2-f00.md']));
    expect(docKindOf(F00)).toBe('stage-plan');
    expect(docKindOf('progress/projects/krepi-0.1-f00.md')).toBe('status');
  });

  it('reads the same milestones, tasks, criteria, dependencies, checkpoints and queue as before the split', () => {
    const before = parseStagePlan(fixture('krepi-0.1-unsplit.md'), PLAN, ctx)!;
    const after = parseStagePlan(fixture('krepi-0.1.md'), PLAN, ctx, pages())!;
    expect(after.milestones.map(m => m.id)).toEqual(['krepi/0.1/F00', 'krepi/0.1/V00']);
    expect(after.tasks.map(t => [t.id, t.queue, t.deps])).toEqual([
      ['krepi/0.1/F00/T00', 1, []], ['krepi/0.1/F00/T01', 2, ['krepi/0.1/F00/T00']],
      ['krepi/0.1/V00/T00', 3, ['krepi/0.1/F00/T01']], ['krepi/0.1/V00/T02', 4, ['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01']],
    ]);
    // The intro, exit condition and closed requirements are the section's, without the page's own first paragraph.
    expect(after.milestones[0].intro).toBe('建立仓库与固定工具链，见 [交付计划](krepi.md)。\n\n导言的第二段。');
    expect(bare(after)).toEqual(bare(before));
  });

  it('reads the list after 关闭的需求 on a milestone page (0.3\'s DD-515)', () => {
    const listed = pages().map(p => (p.path === F00 ? { ...p, text: p.text.replace('`krepi/0.1/F00/T01`）。\n', '`krepi/0.1/F00/T01`）。部分关闭：\n- CAP-22；\n- IF-10。\n') } : p));
    const s = parseStagePlan(fixture('krepi-0.1.md'), PLAN, ctx, listed)!;
    expect(s.milestones[0].closesRequirements).toBe('DR28（固定工具链，`krepi/0.1/F00/T01`）。部分关闭：\n- CAP-22；\n- IF-10。');
    expect(s.milestones[1].closesRequirements).toBeUndefined();
  });

  it('gives each entity the page its line is on', () => {
    const after = parseStagePlan(fixture('krepi-0.1.md'), PLAN, ctx, pages())!;
    const at = (e: { src?: Entity['src'] }) => [e.src?.path, e.src?.line, e.src?.endLine];
    const line = (path: string, start: string) => fixture(path.slice('plans/'.length)).split('\n').findIndex(l => l.startsWith(start)) + 1;
    expect(at(after.milestones[0])).toEqual([F00, 1, line(F00, '| krepi/0.1/F00/T01 |')]);
    expect(after.milestones[0].src?.anchor).toBe('krepi01f00-基座');
    expect(at(after.tasks[1])).toEqual([F00, line(F00, '| krepi/0.1/F00/T01 |'), undefined]);
    expect(at(after.tasks[3])).toEqual([V00, line(V00, '| krepi/0.1/V00/T02 |'), undefined]);
    expect(after.criteria.find(c => c.id === 'krepi/0.1/F00/T00#D2')?.src?.path).toBe(F00);
    expect(at(after.cancelled[0])).toEqual([PLAN, line(PLAN, '| krepi/0.1/V00/T01 |'), undefined]);
    expect(after.checkpoints[0].src?.path).toBe(PLAN);
    const named = after.edges.find(e => e.kind === 'cross-ref');
    expect([named?.from, named?.src?.path]).toEqual(['krepi/0.1/F00/T01', F00]);
    expect(after.path).toBe(PLAN);
  });

  it('reads a page whose milestone has no section on the index page, with a warning', () => {
    const index = fixture('krepi-0.1.md').replace('### krepi/0.1/V00 证明工程\n\n导言、退出条件与任务表见 [里程碑页](krepi-0.1-v00.md)。\n\n', '');
    const joined = joinStagePlan(index, PLAN, pages(), ctx);
    expect(joined.diagnostics.map(d => [d.level, d.code, d.src?.path])).toEqual([['warning', 'plan-milestone-page-unlinked', V00]]);
    const s = parseStagePlan(index, PLAN, ctx, pages())!;
    expect(s.tasks.map(t => t.id)).toEqual(['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01', 'krepi/0.1/V00/T00', 'krepi/0.1/V00/T02']);
    expect(s.diagnostics.filter(d => d.level === 'error')).toEqual([]);
  });

  it('is read by parsePlans from the commit\'s files', () => {
    const part = parsePlans(files(), ctx);
    const tasks = part.entities.filter(e => e.kind === 'task' && e.id.startsWith('krepi/0.1/'));
    expect(tasks.map(t => [t.id, t.src?.path])).toEqual([
      ['krepi/0.1/F00/T00', F00], ['krepi/0.1/F00/T01', F00], ['krepi/0.1/V00/T00', V00], ['krepi/0.1/V00/T02', V00], ['krepi/0.1/V00/T01', PLAN],
    ]);
    expect(part.diagnostics.filter(d => d.level === 'error')).toEqual([]);
  });
});

// A closed stage's plan keeps the headers it was written with (the old writings of lib/legacy.ts), as a frozen plan
// does; the plan of the current stage is read by the spec only (koine/0.3/A01/T00 batch 2, batch 1 review L1).
describe('a closed stage plan', () => {
  const text = ['# krepi 0.1', '', '| ID | 名称 | 退出条件 |', '| --- | --- | --- |', '| krepi/0.1/F00 | 基座 | 全部 COMPLETE |', '',
    '## krepi/0.1/F00 基座', '', '| Task ID | 成果 | 验收依赖 | 必须验证的行为 |', '| --- | --- | --- | --- |', '| krepi/0.1/F00/T00 | 甲 | — | D1：乙 |', ''].join('\n');
  it('reads an old task table header only when the stage is closed', () => {
    const current = parseStagePlan(text, PLAN, ctx)!;
    expect(current.tasks.map(t => t.id)).toEqual([]);
    expect(current.diagnostics.map(d => d.code)).toContain('plan-no-task-table');
    const closed = parseStagePlan(text, PLAN, ctx, [], true)!;
    expect(closed.tasks.map(t => t.id)).toEqual(['krepi/0.1/F00/T00']);
    expect(closed.diagnostics.map(d => d.code)).not.toContain('plan-no-task-table');
  });
});

// The whole path (batch 2 review L1): parsePlans takes the current version from progress/README.md and the order of the
// versions from the version table; the plan of an earlier stage reads an old task table header, the current one does not.
describe('closed stages in parsePlans', () => {
  const plans = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');
  const stage = (v: string) => ['# krepi ' + v, '', '| ID | 名称 | 退出条件 |', '| --- | --- | --- |', `| krepi/${v}/F00 | 基座 | 全部 COMPLETE |`, '',
    `## krepi/${v}/F00 基座`, '', '| Task ID | 成果 | 验收依赖 | 必须验证的行为 |', '| --- | --- | --- | --- |', `| krepi/${v}/F00/T00 | 甲 | — | D1：乙 |`, ''].join('\n');
  it('reads the old header of the stage before the current one only', () => {
    const readme = plans('progress-README.md');
    expect(readme).toContain('[krepi 0.1 状态](projects/krepi-0.1.md)');
    const files = {
      'plans/krepi.md': plans('krepi.md'),
      'progress/README.md': readme.replace('[krepi 0.1 状态](projects/krepi-0.1.md)', '[krepi 0.2 状态](projects/krepi-0.2.md)'),
      'plans/krepi-0.1.md': stage('0.1'),
      'plans/krepi-0.2.md': stage('0.2'),
    };
    const part = parsePlans(files, ctx);
    const tasks = part.entities.filter(e => e.kind === 'task').map(e => e.id);
    expect(tasks).toContain('krepi/0.1/F00/T00');
    expect(tasks).not.toContain('krepi/0.2/F00/T00');
    const noTable = part.diagnostics.filter(d => d.code === 'plan-no-task-table').map(d => d.src?.path);
    expect(noTable).toEqual(['plans/krepi-0.2.md']);
  });
});
