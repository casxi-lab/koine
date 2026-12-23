// 0.3's DD-239 (koine/0.3/A04/T00 batch 5): once the progress overview's project table has the migration's header
// (T16 of docs/governance/metadata.md: Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录, which koine/0.3/C00/T00
// writes; ADR-0079 decision 12), the paragraphs after it that tell of the frozen, archived and repo-only projects go. The
// project reader (sources/plans-projects.ts parseProjects) read the freeze day, the successor and the display name of
// those projects from the paragraphs only, and named the project of a row by its Project cell's last word in the case of
// the project key: the rows `casxi · System` and `casxi · CAS` named none. Without the paragraphs System, CAS and kyma had
// no freeze day (three warnings project-frozen-day), kyma no successor, and System and CAS took their repositories' names
// (the cases marked "failed before"). A row not in 进行 now gives its 继任 (a project key), a frozen or archived one
// also its 日期 (the day it was frozen or merged and archived), and the Project cell names its project in any case. The freeze ADR, which the paragraphs
// gave (ADR-0017, ADR-0024, ADR-0036), a frozen or archived row links in its 当前权威记录 after the archive page (T16, the
// owner's OD-D310): the first link of the cell to an ADR gives it, and a cell without one gives none, with no diagnostic.
// The header before the migration and its paragraphs are read as before (old-reading/overview.ts). Every table is invented after the fixture's
// overview.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { parseProjects } from '../../extractor/sources/plans.ts';

const SHA = 'f'.repeat(40);
const ctx = parseCtx(SHA);
const README = 'progress/README.md';
const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');
const REPOSITORIES = fixture('repositories-excerpt.md');
/** The fixture's overview: the header before the migration, the frozen and archived projects in the paragraphs after it. */
const BEFORE = fixture('progress-README.md');
const OLD = '| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n';
const NEW = '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const IN_PROGRESS = [
  '| casξ · krepi | 进行 | IN PROGRESS | 2026-11-03 | — | krepi | [krepi 0.1 状态](projects/krepi-0.1.md) |',
  '| casξ · kalyx | 进行 | IN PROGRESS | 2026-11-06 | — | kalyx | [kalyx 0.2 状态](projects/kalyx-0.2.md) |',
  '| casξ · kosmo | 进行 | PLANNED | 2026-11-08 | — | kosmo | [kosmo 0.1 状态](projects/kosmo-0.1.md) |',
  '| casξ · kyto | 进行 | PLANNED | 2026-11-08 | — | kyto | [kyto 0.1 状态](projects/kyto-0.1.md) |',
];
/** The frozen and archived rows as T16 has them: the archive page, then the ADR that froze or merged the project. */
const FROZEN = [
  '| casxi · System | 冻结 | — | 2026-11-03 | krepi | casxi-system | [System 状态归档](archive/system.md)；[ADR-0017](../docs/decisions/0017-krepi-refoundation.md) |',
  '| casxi · CAS | 冻结 | — | 2026-11-05 | kalyx | casxi-cas | [CAS 状态归档](archive/cas.md)；[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md) |',
  '| casξ · kyma | 归档 | — | 2026-11-10 | kyto | kyma | [kyma 0.1 状态归档](archive/kyma-0.1.md)；[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) |',
];
/** The same rows without the ADR links. */
const FROZEN_BARE = FROZEN.map(r => r.replace(/；\[ADR-\d{4}\]\([^)]*\)/, ''));
const REPO_ONLY = ['kamp', 'krino', 'kyklo'].map(p => `| casξ · ${p} | 只建仓 | — | 2026-11-08 | — | ${p} | [仓库地图](../docs/governance/repositories.md) |`);
const ROWS = [...IN_PROGRESS, ...FROZEN, ...REPO_ONLY];

/** BEFORE with `rows` under the migration's header; with `keep`, the paragraphs after the table stay, else only build's. */
function migrated(rows: readonly string[], keep = false): string {
  const start = BEFORE.indexOf(OLD);
  const tableEnd = BEFORE.indexOf('\n\n', start) + 1;
  const end = keep ? tableEnd : BEFORE.indexOf('## 跨项目阶段');
  const out = `${BEFORE.slice(0, start)}${NEW}${rows.map(r => `${r}\n`).join('')}${keep ? '' : '\nbuild 是协调仓库。\n\n'}${BEFORE.slice(end)}`;
  expect(out).not.toBe(BEFORE);
  return out;
}
const lineOf = (text: string, row: string) => text.split('\n').indexOf(row) + 1;
const read = (readme: string) => parseProjects(readme, REPOSITORIES, [], ctx, []);
type Facts = ReturnType<typeof read>;
const project = (f: Facts, id: string) => f.projects.find(p => p.id === id)!;
/**
 * What the overview gives a project. A repo-only project's display name is its row's (`casξ · kamp`) once it has one,
 * its repository's name (`kamp`) before: a change of the migration itself, the same on either side of the fix, so the
 * repo-only projects are compared without it.
 */
const view = (f: Facts) => f.projects.map(p => {
  const name = p.state === 'repo-only' ? null : p.displayName;
  return [p.id, p.state, name, p.frozenAt ?? null, p.successor ?? null, p.currentVersion ?? null];
});
const adrs = (f: Facts) => ['system', 'cas', 'kyma'].map(id => project(f, id).frozenAt?.adr ?? null);
const said = (f: Facts) => f.diagnostics.map(d => [d.level, d.code, d.src?.path, d.src?.line, d.message]);
const successions = (f: Facts) => f.successors.map(s => [s.from, s.to, s.label, s.src?.path, s.src?.line]);

describe('the project table after the migration, without the paragraphs (DD-239)', () => {
  const text = migrated(ROWS);
  const [before, after] = [read(BEFORE), read(text)];

  it('dates the frozen and archived projects and names their successors and freeze ADRs from 日期, 继任 and 当前权威记录 (failed before)', () => {
    expect(said(after)).toEqual([]);
    expect(project(after, 'system')).toMatchObject({ state: 'frozen', displayName: 'casxi · System', frozenAt: { day: '2026-11-03', ref: 'ec8305c', adr: 'ADR-0017' }, successor: 'krepi' });
    expect(project(after, 'cas')).toMatchObject({ state: 'frozen', displayName: 'casxi · CAS', frozenAt: { day: '2026-11-05', ref: 'f2d2fba', adr: 'ADR-0024' }, successor: 'kalyx' });
    expect(project(after, 'kyma')).toMatchObject({ state: 'archived', displayName: 'casξ · kyma', frozenAt: { day: '2026-11-10', ref: '3dd6dd9', adr: 'ADR-0036' }, successor: 'kyto' });
    // System's and CAS's successions are the product name table's (接替冻结的 …), as before; kyma's is its row's.
    expect(successions(after)).toEqual([
      ['system', 'krepi', '接替冻结的 erthoaers/casxi-system', 'docs/governance/repositories.md', 14],
      ['cas', 'kalyx', '接替冻结的 erthoaers/casxi-cas', 'docs/governance/repositories.md', 16],
      ['kyma', 'kyto', 'casξ · kyma 于 2026-11-10 归档，继任 kyto', README, lineOf(text, FROZEN[2])],
    ]);
    expect(project(after, 'system').src).toEqual(ctx.src(README, lineOf(text, FROZEN[0])));
  });

  it('gives every project what the header before the migration and its paragraphs give (failed before)', () => {
    expect(view(after)).toEqual(view(before));
    expect(['kamp', 'krino', 'kyklo'].map(id => [project(before, id).displayName, project(after, id).displayName])).toEqual(
      ['kamp', 'krino', 'kyklo'].map(id => [id, `casξ · ${id}`]),
    );
    expect(view(before).filter(([, , , frozen]) => frozen !== null)).toEqual([
      ['kyma', 'archived', 'casξ · kyma', { day: '2026-11-10', ref: '3dd6dd9', adr: 'ADR-0036' }, 'kyto', null],
      ['system', 'frozen', 'casxi · System', { day: '2026-11-03', ref: 'ec8305c', adr: 'ADR-0017' }, 'krepi', null],
      ['cas', 'frozen', 'casxi · CAS', { day: '2026-11-05', ref: 'f2d2fba', adr: 'ADR-0024' }, 'kalyx', null],
    ]);
  });

  it('without an ADR link in 当前权威记录 a frozen or archived project has no freeze ADR, and nothing is said (failed before: no day)', () => {
    const f = read(migrated([...IN_PROGRESS, ...FROZEN_BARE, ...REPO_ONLY]));
    expect(said(f)).toEqual([]);
    expect(adrs(f)).toEqual([null, null, null]);
    expect(['system', 'cas', 'kyma'].map(id => project(f, id).frozenAt?.day)).toEqual(['2026-11-03', '2026-11-05', '2026-11-10']);
  });

  it('takes the first link of 当前权威记录 to an ADR, wherever it stands, and no link of another column (failed before)', () => {
    const rows = [
      // After other links, before a second ADR.
      '| casxi · System | 冻结 | — | 2026-11-03 | krepi | casxi-system | [System 状态归档](archive/system.md)、[仓库地图](../docs/governance/repositories.md)；[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)、[ADR-0013](../docs/decisions/0013-system-rust-test-tooling.md#决策) |',
      // An ADR link in another column only.
      '| casxi · CAS | 冻结 | — | 2026-11-05 | kalyx | [casxi-cas](../docs/decisions/0024-kalyx-refoundation.md) | [CAS 状态归档](archive/cas.md) |',
      // The ADR first, with an anchor.
      '| casξ · kyma | 归档 | — | 2026-11-10 | kyto | kyma | [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md#决策)；[kyma 0.1 状态归档](archive/kyma-0.1.md) |',
    ];
    const f = read(migrated(rows));
    expect(said(f)).toEqual([]);
    expect(adrs(f)).toEqual(['ADR-0017', null, 'ADR-0036']);
  });

  it('a row\'s 继任 names the project\'s successor where the product name table names another, as a paragraph does (failed before)', () => {
    // The product name table pairs System with krepi (接替冻结的 erthoaers/casxi-system). A row naming kalyx gives the
    // project kalyx, as the paragraph "… 冻结，重新立项为 kalyx" does (below); the succession, and so the edge, stays the table's.
    const row = '| casxi · System | 冻结 | — | 2026-11-03 | kalyx | casxi-system | [System 状态归档](archive/system.md) |';
    const f = read(migrated([row, ...FROZEN.slice(1)]));
    expect(project(f, 'system').successor).toBe('kalyx');
    expect(successions(f)[0]).toEqual(['system', 'krepi', '接替冻结的 erthoaers/casxi-system', 'docs/governance/repositories.md', 14]);
  });

  it('names the project of a Project cell in any case (failed before)', () => {
    const rows = [
      '| CASXI · SYSTEM | 冻结 | — | 2026-11-03 | Krepi | casxi-system | [System 状态归档](archive/system.md) |',
      '| casxi · cas | 冻结 | — | 2026-11-05 | kalyx | casxi-cas | [CAS 状态归档](archive/cas.md) |',
      '| casξ · Kyma | 归档 | — | 2026-11-10 | KYTO | kyma | [kyma 0.1 状态归档](archive/kyma-0.1.md) |',
    ];
    const f = read(migrated(rows));
    expect(said(f)).toEqual([]);
    expect(project(f, 'system')).toMatchObject({ displayName: 'CASXI · SYSTEM', frozenAt: { day: '2026-11-03' }, successor: 'krepi' });
    expect(project(f, 'cas')).toMatchObject({ displayName: 'casxi · cas', frozenAt: { day: '2026-11-05' }, successor: 'kalyx' });
    expect(project(f, 'kyma')).toMatchObject({ displayName: 'casξ · Kyma', frozenAt: { day: '2026-11-10' }, successor: 'kyto' });
  });
});

describe('what does not change', () => {
  it('reads the header before the migration and its paragraphs as before', () => {
    const f = read(BEFORE);
    expect(said(f)).toEqual([]);
    expect(project(f, 'system')).toMatchObject({ displayName: 'casxi · System', frozenAt: { day: '2026-11-03', ref: 'ec8305c', adr: 'ADR-0017' }, successor: 'krepi' });
    expect(project(f, 'kyma')).toMatchObject({ displayName: 'casξ · kyma', frozenAt: { day: '2026-11-10', ref: '3dd6dd9', adr: 'ADR-0036' }, successor: 'kyto' });
    const kyma = BEFORE.split('\n').findIndex(l => l.startsWith('casξ · kyma 于')) + 1;
    expect(successions(f)[2]).toEqual(['kyma', 'kyto', 'casξ · kyma 于 2026-11-10 并入 kyto 并归档（ADR-0036）', README, kyma]);
  });

  it('a paragraph names the project\'s successor where the product name table names another', () => {
    const f = read(BEFORE.replace('冻结，重新立项为 krepi', '冻结，重新立项为 kalyx'));
    expect(project(f, 'system').successor).toBe('kalyx');
    expect(successions(f)[0]).toEqual(['system', 'krepi', '接替冻结的 erthoaers/casxi-system', 'docs/governance/repositories.md', 14]);
  });

  it('with the migration\'s header the paragraphs are not read, though they are kept; without its columns only before koine\'s switch (koine/0.3/A02/T01)', () => {
    const kept = (frozen: readonly string[]) => read(migrated([...IN_PROGRESS, ...frozen, ...REPO_ONLY], true));
    expect(view(kept(FROZEN))).toEqual(view(read(BEFORE)));
    expect([said(kept(FROZEN_BARE)), adrs(kept(FROZEN_BARE))]).toEqual([[], [null, null, null]]);
    const switched = parseProjects(BEFORE, REPOSITORIES, [], ctx, [], new OldReading([{ project: 'koine', stage: '0.3', state: '台账' }]));
    expect(['system', 'cas', 'kyma'].map(id => project(switched, id).frozenAt?.day ?? null)).toEqual([null, null, null]);
  });

  it('a repo-only row\'s 日期 is no freeze day, and no row in 进行 nor 继任 "—" gives a successor, nor their ADR links a freeze ADR', () => {
    const rows = [
      '| casξ · krepi | 进行 | IN PROGRESS | 2026-11-03 | kalyx | krepi | [krepi 0.1 状态](projects/krepi-0.1.md)；立项见 [ADR-0017](../docs/decisions/0017-krepi-refoundation.md) |',
      ...REPO_ONLY.map(r => r.replace('[仓库地图](../docs/governance/repositories.md)', '[ADR-0029](../docs/decisions/0029-kamp-krino-kyklo-repositories.md)')),
    ];
    const f = read(migrated(rows));
    // (System, CAS and kyma have neither a row nor a paragraph here: their warnings are not this case's.)
    expect(said(f).filter(d => /krepi|kamp|krino|kyklo/.test(String(d[4])))).toEqual([]);
    for (const id of ['krepi', 'kamp', 'krino', 'kyklo']) expect([id, project(f, id).frozenAt ?? null, project(f, id).successor ?? null]).toEqual([id, null, null]);
    expect(project(f, 'kamp').state).toBe('repo-only');
  });

  it('a frozen or archived row without a day is still the warning project-frozen-day, with an ADR link too', () => {
    const row = '| casξ · kyma | 归档 | — | — | kyto | kyma | [kyma 0.1 状态归档](archive/kyma-0.1.md)；[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) |';
    const text = migrated([row]);
    expect(said(read(text)).filter(d => String(d[4]).includes('kyma'))).toEqual([['warning', 'project-frozen-day', README, lineOf(text, row), 'project kyma: frozen without a date']]);
  });
});
