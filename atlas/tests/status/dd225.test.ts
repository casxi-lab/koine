// 0.3's DD-225 (koine/0.3/A04/T00 batch 4): the readers of the progress overview's project table (T16 of
// docs/governance/metadata.md) read its 状态 once the table has the migration's header (Project | 状态 | 工作状态 | 日期 |
// 继任 | 仓库 | 当前权威记录, which koine/0.3/C00/T00 writes; ADR-0079 decision 12): a row's project state is its 状态
// (只建仓, 归档, 冻结), and only a row in 进行 has a 工作状态, which gives its state; the others write "—" there, which is not
// read. Before, both readers (sources/status.ts parseProgressReadme and sources/plans-projects.ts parseProjects) read
// the 工作状态 of every row: "—" was the error status-vocabulary and every such row was an active project (the cases
// marked "failed before"). The header before the migration has no 状态 and only the projects in progress; its rows are
// read as before. A switched project's 见台账 is no error on either header (koine/0.3/A05/T02 batch 2, koine#988; on the
// header before the migration it was one until then, as at koine@6c0da48b, the commit DD-225 was found on); another
// project's 见台账 still is where the stage checks do not judge the overview, as here, where the text is read on its own
// (on the commit a run reads as current it is their readme-state-value alone: 0.3's DD-226, tests/status/duplicates.test.ts).
// Every table is invented.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { parseProjects } from '../../extractor/sources/plans.ts';
import { parseProgressReadme } from '../../extractor/sources/status.ts';

const SHA = 'f'.repeat(40);
const OLD = '| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n';
const NEW = '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const STAGES = '\n## 跨项目阶段\n\n| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |\n| --- | --- | --- | --- |\n| R00 规划基线 | COMPLETE | PASS | — |\n';
/** The overview with `rows` under `header`; its project rows are lines 7 onwards. */
const overview = (header: string, rows: readonly string[]) => `# 进度总览\n\n## 已启动项目\n\n${header}${rows.map(r => `${r}\n`).join('')}${STAGES}`;
const read = (text: string, switched?: ReadonlySet<string>) => parseProgressReadme(text, sourceRef('casxi-build', SHA, 'progress/README.md'), false, switched);
const said = (r: ReturnType<typeof read>) => r.diagnostics.map(d => [d.level, d.code, d.src?.line, d.message]);
const states = (r: ReturnType<typeof read>) => r.projects.map(p => [p.project, p.state, p.work ?? null, p.statusPage ?? null]);
const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');

// One row of each kind: in progress (IN PROGRESS, PLANNED, 见台账), frozen, archived and repo-only.
const NEW_ROWS = [
  '| casξ · krepi | 进行 | IN PROGRESS | 2026-11-03 | — | krepi | [krepi 0.1 状态](projects/krepi-0.1.md) |',
  '| casξ · kosmo | 进行 | PLANNED | 2026-11-08 | — | kosmo | [kosmo 0.1 状态](projects/kosmo-0.1.md) |',
  '| casξ · koine | 进行 | 见台账 | 2026-11-17 | — | koine | [koine 0.3 状态](projects/koine-0.3.md) |',
  '| casxi · System | 冻结 | — | 2026-11-03 | krepi | casxi-system | [System 状态归档](../archive/progress/archive/system.md) |',
  '| casξ · kyma | 归档 | — | 2026-11-10 | kyto | kyma | [kyma 0.1 状态归档](../archive/progress/archive/kyma-0.1.md) |',
  '| casξ · kamp | 只建仓 | — | 2026-11-08 | — | kamp | [仓库地图](../docs/governance/repositories.md) |',
];
const NEW_STATES = [
  ['krepi', 'active', 'IN PROGRESS', 'progress/projects/krepi-0.1.md'], ['kosmo', 'planned', 'PLANNED', 'progress/projects/kosmo-0.1.md'],
  ['koine', 'active', null, 'progress/projects/koine-0.3.md'], ['system', 'frozen', null, null], ['kyma', 'archived', null, null],
  ['kamp', 'repo-only', null, null],
];
// The same projects in progress under the header before the migration.
const OLD_ROWS = [
  '| casξ · krepi | IN PROGRESS | [krepi 0.1 状态](projects/krepi-0.1.md) |',
  '| casξ · kosmo | PLANNED | [kosmo 0.1 状态](projects/kosmo-0.1.md) |',
  '| casξ · koine | 见台账 | [koine 0.3 状态](projects/koine-0.3.md) |',
];
const KOINE = new Set(['koine']);
const LEDGER_WORD = 'casξ · koine: work state "见台账" is not in the vocabulary';

describe('the project table after the migration (DD-225)', () => {
  it('takes the state of a row from 状态 and reads 工作状态 only in 进行 (failed before)', () => {
    const r = read(overview(NEW, NEW_ROWS), KOINE);
    expect(said(r)).toEqual([]);
    expect(states(r)).toEqual(NEW_STATES);
  });

  it('a project not switched to the ledger that writes 见台账 is still the one error (failed before: the "—" rows too)', () => {
    const r = read(overview(NEW, NEW_ROWS));
    expect(said(r)).toEqual([['error', 'status-vocabulary', 9, LEDGER_WORD]]);
    expect(states(r)).toEqual(NEW_STATES);
  });

  it('a 状态 outside the vocabulary is one error, and the row\'s 工作状态 is not read (failed before)', () => {
    const text = overview(NEW, ['| casξ · krepi | 进行中 | IN PROGRESS | 2026-11-03 | — | krepi | [krepi 0.1 状态](projects/krepi-0.1.md) |']);
    const r = read(text);
    expect(said(r)).toEqual([['error', 'status-vocabulary', 7, 'casξ · krepi: project state "进行中" is not in the vocabulary']]);
    expect(states(r)).toEqual([['krepi', 'active', null, 'progress/projects/krepi-0.1.md']]);
    // Nor does the row set the project entity's state: it is the one the other sources give, as without the overview.
    // For krepi none gives one (the default); for kyma the repository table's 已归档 does, which such a row of kyma
    // neither replaces nor clears.
    const entity = (id: string, readme?: string) => parseProjects(readme, fixture('repositories-excerpt.md'), [], parseCtx(SHA), []).projects.find(p => p.id === id)?.state;
    expect(entity('krepi')).toBe('repo-only');
    expect(entity('krepi', text)).toBe(entity('krepi'));
    const kyma = overview(NEW, ['| casξ · kyma | 归档中 | — | 2026-11-10 | kyto | kyma | [kyma 0.1 状态归档](../archive/progress/archive/kyma-0.1.md) |']);
    expect(entity('kyma')).toBe('archived');
    expect(entity('kyma', kyma)).toBe(entity('kyma'));
  });

  it('a row in 进行 without a work state is an error, as before', () => {
    const r = read(overview(NEW, ['| casξ · krepi | 进行 | — | 2026-11-03 | — | krepi | [krepi 0.1 状态](projects/krepi-0.1.md) |']));
    expect(said(r)).toEqual([['error', 'status-vocabulary', 7, 'casξ · krepi: work state "—" is not in the vocabulary']]);
  });

  it('the project entities take the same states as from the header before the migration and its paragraphs (failed before)', () => {
    // The overview of tests/fixtures/plans/ (header before the migration, the frozen, archived and repo-only projects in the
    // paragraphs after the table), and the same with every project a row of the migration's header, the paragraphs kept (not read
    // beside the migration's columns).
    const before = fixture('progress-README.md');
    const table = before.slice(before.indexOf(OLD), before.indexOf('\n\n', before.indexOf(OLD)) + 1);
    const after = before.replace(table, NEW + [
      '| casξ · krepi | 进行 | IN PROGRESS | 2026-11-03 | — | krepi | [krepi 0.1 状态](projects/krepi-0.1.md) |',
      '| casξ · kalyx | 进行 | IN PROGRESS | 2026-11-06 | — | kalyx | [kalyx 0.2 状态](projects/kalyx-0.2.md) |',
      '| casξ · kosmo | 进行 | PLANNED | 2026-11-08 | — | kosmo | [kosmo 0.1 状态](projects/kosmo-0.1.md) |',
      '| casξ · kyto | 进行 | PLANNED | 2026-11-08 | — | kyto | [kyto 0.1 状态](projects/kyto-0.1.md) |',
      '| casxi · System | 冻结 | — | 2026-11-03 | krepi | casxi-system | [System 状态归档](archive/system.md)；[ADR-0017](../docs/decisions/0017-krepi-refoundation.md) |',
      '| casxi · CAS | 冻结 | — | 2026-11-05 | kalyx | casxi-cas | [CAS 状态归档](archive/cas.md)；[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md) |',
      '| casξ · kyma | 归档 | — | 2026-11-10 | kyto | kyma | [kyma 0.1 状态归档](archive/kyma-0.1.md)；[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) |',
      ...['kamp', 'krino', 'kyklo'].map(p => `| casξ · ${p} | 只建仓 | — | 2026-11-08 | — | ${p} | [仓库地图](../docs/governance/repositories.md) |`),
    ].map(r => `${r}\n`).join(''));
    expect(after).not.toBe(before);
    const projects = (readme: string) => parseProjects(readme, fixture('repositories-excerpt.md'), [], parseCtx(SHA), []);
    const [old, migrated] = [projects(before), projects(after)];
    const view = (f: typeof old) => f.projects.map(p => [p.id, p.state, p.frozenAt ?? null, p.successor ?? null, p.currentVersion ?? null]);
    expect(view(migrated)).toEqual(view(old));
    expect(view(old).map(([id, state]) => [id, state])).toEqual([
      ['build', 'active'], ['krepi', 'active'], ['kalyx', 'active'], ['kosmo', 'planned'], ['kyto', 'planned'],
      ['kamp', 'repo-only'], ['krino', 'repo-only'], ['kyklo', 'repo-only'], ['kyma', 'archived'], ['system', 'frozen'], ['cas', 'frozen'],
    ]);
    expect(migrated.diagnostics).toEqual([]);
    expect(said(read(after))).toEqual([]);
  });
});

describe('the project table before the migration', () => {
  it('reads every row as a project in progress, as before: 见台账 only for a switched project, "—" an error', () => {
    const r = read(overview(OLD, OLD_ROWS), KOINE);
    expect(said(r)).toEqual([]);
    expect(states(r)).toEqual(NEW_STATES.slice(0, 3));
    // Not switched (failed before koine/0.3/A05/T02 batch 2 also when switched, as at koine@6c0da48b).
    expect(said(read(overview(OLD, OLD_ROWS)))).toEqual([['error', 'status-vocabulary', 9, LEDGER_WORD]]);
    const dash = read(overview(OLD, ['| casξ · kyma | — | [kyma 0.1 状态归档](../archive/progress/archive/kyma-0.1.md) |']), KOINE);
    expect(said(dash)).toEqual([['error', 'status-vocabulary', 7, 'casξ · kyma: work state "—" is not in the vocabulary']]);
    expect(states(dash)).toEqual([['kyma', 'active', null, null]]);
  });
});

describe('the readers that pass no switched projects', () => {
  // The gate's rules (spec-gate.ts), the ledger's plan (ledger/plan.ts) and its importer (ledger/import/importer.ts)
  // take only the rows' projects and status pages: those do not depend on the switched projects.
  it('read the same projects with and without them, on either header', () => {
    for (const text of [overview(NEW, NEW_ROWS), overview(OLD, OLD_ROWS)]) {
      expect(read(text).projects).toEqual(read(text, KOINE).projects);
      expect(read(text).projects.map(p => p.statusPage ?? null)).toEqual(read(text, new Set(['koine', 'krepi', 'kosmo'])).projects.map(p => p.statusPage ?? null));
    }
  });
});
