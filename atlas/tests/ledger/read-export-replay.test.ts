// The replay command on a switched project (koine/0.3/A05/T02 D3, inventory no 30: 回放同上): `npm run replay --
// --active <project>` at a commit after the project's cutover makes its bundle with the extractor, which reads the
// stage from the export, and slices the active entries with the slice command, which quotes the rendered page. The
// repository is a minimal kosmo stage (the replay needs a bundle without errors), with koine's own metadata.md (its IDs
// and its links to other files written as tests/lib/spec-setup.ts writes them) and a `ledger` branch whose rendered page
// holds the page's rows.

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { replay } from '../../replay/main.ts';
import type { Core } from '../../shared/model.ts';
import type { ReplayActive } from '../../shared/replay.ts';
import type { Slice } from '../../shared/slice.ts';
import { slice } from '../../slice/main.ts';
import { branchFiles, chain, commitBranch } from '../lib/ledger-branch.ts';
import { documentsPageInRepos, FROZEN_LOCK_ENV_IN_REPOS, FROZEN_PAGE_RULES, frozenPagesInRepos, readmeLinking, withoutLinksOut, withoutStageIds } from '../lib/spec-setup.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { commitFiles, initRepo } from '../lib/temp-repo.ts';
import { METADATA, pointerPage, tracking } from './fixture-read.ts';

const text = (lines: string[]) => `${lines.join('\n')}\n`;
const T = (n: number) => `kosmo/0.1/F00/T0${n}`;
const ROWS = ['| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |'];
const milestone = '| kosmo/0.1/F00 | IN PROGRESS | NOT RUN | 基座；2 个任务；T00 IN PROGRESS |';
const tasks = [`| ${T(0)} | IN PROGRESS | NOT RUN | 开工 |`, `| ${T(1)} | PLANNED | NOT RUN | — |`];
const page = (title: string) => text([`# ${title}`, '', '## 里程碑', '', ...ROWS, milestone, '', '## 任务', '', ...ROWS, ...tasks]);
/** The files of the base commit, with the page of the document checks and a README.md that links every file. */
const FILES: Record<string, string> = {
  'docs/governance/metadata.md': withoutStageIds(withoutLinksOut(METADATA)), 'docs/governance/tracking.md': tracking({ kosmo: ['0.1', '影子'] }),
  'docs/governance/documents.md': documentsPageInRepos({ governance: ['docs/governance/metadata.md'], frozen: FROZEN_PAGE_RULES }), 'AGENTS.md': '# AGENTS\n',
  ...frozenPagesInRepos(),
  'plans/kosmo.md': text(['# kosmo 交付计划', '', '## 版本', '', '| 版本 | 主题 | 内容 | 配对与外部前提 | 计划与状态 |', '| --- | --- | --- | --- | --- |',
    '| 0.1 | 一 | 二 | — | [0.1 阶段计划](kosmo-0.1.md)、[0.1 阶段状态](../progress/projects/kosmo-0.1.md) |', '', '链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。',
    '', '#### 链深上限', '', '| 链深上限 | 说明 |', '| --- | --- |', '| 13 | — |']),
  'plans/kosmo-0.1.md': text(['# kosmo 0.1 阶段里程碑', '', '## 功能里程碑', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| kosmo/0.1/F00 | 基座 | 全部 COMPLETE |', '',
    '## 功能任务', '', '### kosmo/0.1/F00 基座', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
    `| ${T(0)} | 基座 | — | D1：写。 | — | S；1 PR |`, `| ${T(1)} | 第二 | \`${T(0)}\` | D1：写。 | — | S；1 PR |`, '',
    '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', `| 1 | \`${T(0)}\` | 一 |`, `| 2 | \`${T(1)}\` | 二 |`]),
  'progress/projects/kosmo-0.1.md': page('kosmo 0.1 阶段状态'),
};
FILES['README.md'] = readmeLinking(Object.keys(FILES));

const root = mkdtempSync(path.join(tmpdir(), 'rp-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('the replay command after a cutover (no 30)', () => {
  it('its bundle reads the switched stage from the export, and its slices quote the rendered page', { timeout: 300_000 }, async () => {
    const repos = path.join(root, 'repos');
    mkdirSync(repos);
    const koine = path.join(root, 'koine');
    initRepo(koine, 'https://github.com/casxi-lab/koine.git');
    commitFiles(koine, FILES, 'base', '2026-12-07T08:00:00Z');
    const ledger = commitBranch(koine, branchFiles(chain([]), { 'snapshot/kosmo-0.1/status.md': page('kosmo 0.1 阶段：当前状态（由台账生成，非权威）') }), '2026-12-07T08:30:00Z');
    const c = commitFiles(koine, { 'docs/governance/tracking.md': tracking({ kosmo: ['0.1', '台账'] }), 'progress/projects/kosmo-0.1.md': pointerPage('kosmo', '0.1') }, 'cutover', '2026-12-07T09:00:00Z');
    symlinkSync(koine, path.join(repos, 'casxi-build'), 'dir');
    const work = path.join(root, 'work');
    const env = { ...process.env, ...FROZEN_LOCK_ENV_IN_REPOS, CASXI_REPOS: repos };
    const run = await replay(['--active', 'kosmo', '--ref', `casxi-build=${c}`, '--work', work, '--json'], env);
    expect(run.code, run.stderr).toBe(0);
    const active = JSON.parse(run.stdout) as ReplayActive;
    expect([active.version, active.tasks.map(t => t.task)]).toEqual(['kosmo@0.1', [T(0)]]);
    const [dir] = readdirSync(path.join(work, 'bundles'));
    const data = path.join(work, 'bundles', dir, 'data');
    expect((JSON.parse(readFileSync(path.join(data, 'core.json'), 'utf8')) as Core).ledger?.sha).toBe(ledger);
    const s = JSON.parse((await slice([T(0), '--data', data, '--json'], env)).stdout) as Slice;
    expect(s.segments.filter(x => x.kind === 'status-row').map(x => [x.path, x.sha, x.text])).toEqual([['snapshot/kosmo-0.1/status.md', ledger, `${tasks[0]}\n`]]);
  });
});

/** The progress overview with kosmo's row, its work state `state` (T16 with the header before the migration). */
const overview = (state: string) => text(['# 进度总览', '', '## 已启动项目', '', '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |',
  `| casξ · kosmo | ${state} | [kosmo 0.1 状态](projects/kosmo-0.1.md)；[0.1 阶段计划](../plans/kosmo-0.1.md) |`]);
const PLANNED = text(['# kosmo 0.1 阶段：当前状态（由台账生成，非权威）', '', '## 里程碑', '', ...ROWS, '| kosmo/0.1/F00 | PLANNED | NOT RUN | 基座；2 个任务 |', '',
  '## 任务', '', ...ROWS, `| ${T(0)} | PLANNED | NOT RUN | — |`, `| ${T(1)} | PLANNED | NOT RUN | — |`]);

describe('the overview\'s row of a switched project (no 67, 68, 105–112, 148)', () => {
  /** The bundle of kosmo switched (or not) with the overview's work state `state`; every task PLANNED. */
  async function run(state: string, switched: boolean): Promise<Core> {
    const dir = mkdtempSync(path.join(root, 'ov-'));
    const koine = path.join(dir, 'koine');
    initRepo(koine, 'https://github.com/casxi-lab/koine.git');
    const files = { ...FILES, 'progress/README.md': overview(state), 'progress/projects/kosmo-0.1.md': switched ? pointerPage('kosmo', '0.1') : PLANNED.replace('（由台账生成，非权威）', ''),
      'docs/governance/tracking.md': tracking({ kosmo: ['0.1', switched ? '台账' : '影子'] }) };
    commitBranch(koine, branchFiles(chain([]), { 'snapshot/kosmo-0.1/status.md': PLANNED }), '2026-12-07T08:30:00Z');
    const c = commitFiles(koine, files, 'base', '2026-12-07T09:00:00Z');
    return (await extractSample(koine, c, path.join(dir, 'data'), FROZEN_LOCK_ENV_IN_REPOS)).core;
  }
  // (the overview has no R-stage table: readme-no-stage-table is left out)
  const said = (c: Core) => c.diagnostics.filter(d => /^(readme-|status-vocabulary|join-project-state-derived|join-current-version)/.test(d.code) && d.code !== 'readme-no-stage-table')
    .map(d => [d.level, d.code]).sort();

  it('says 见台账, is not judged against the pages, and takes its state from its versions', { timeout: 300_000 }, async () => {
    const c = await run('见台账', true);
    expect(said(c)).toEqual([]);
    expect(c.entities.find(e => e.id === 'kosmo')).toMatchObject({ state: 'planned', currentVersion: 'kosmo@0.1' });
    expect((c.entities.find(e => e.id === 'kosmo') as { readmeState?: string }).readmeState).toBeUndefined();
  });

  it('a project that is not switched does not say 见台账; a switched one says nothing else', { timeout: 300_000 }, async () => {
    // not switched: 见台账 is no work state, and the README's state differs from the versions'
    expect(said(await run('见台账', false))).toEqual([['error', 'readme-state-value'], ['info', 'join-project-state-derived']]);
    expect(said(await run('IN PROGRESS', true))).toEqual([['error', 'readme-state-value']]);
    // the same page read from git: the README's PLANNED is right
    expect(said(await run('PLANNED', false))).toEqual([]);
  });
});
