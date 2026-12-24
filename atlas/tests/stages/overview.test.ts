// The progress overview's project rows against the stage status pages (extractor/sources/stage-pages.ts checkOverview),
// which koine/0.3/A01/T01 batch 3 moved from scripts/check_krepi_stages.py (validate_overview): the cases of the
// checker's OverviewStates and of SplitStages's overview case, as scripts/test_krepi_stages.py had them at koine@60e34d26
// (progress/data/koine-0.3/a01-t01-port-map.tsv), with the extractor's messages; then the cases of the one reading of
// 0.2's DD-148 (the status rows a page gives its state by) and DD-150 (the first link of the record cell), which failed
// before the fix on one side or the other. The rule is docs/governance/tracking.md#工作状态与验证结果.

import { describe, expect, it } from 'vitest';
import { checkOverview } from '../../extractor/sources/stage-pages.ts';
import { checkStages } from '../../extractor/sources/stages.ts';
import { README, SPLIT_FIXTURE_PLAN, SPLIT_FIXTURE_PLAN_F00, SPLIT_FIXTURE_PLAN_V00, SPLIT_FIXTURE_STATE, SPLIT_FIXTURE_STATE_F00,
  SPLIT_FIXTURE_STATE_V00, SPLIT_PLAN_F00, SPLIT_PLAN_V00, SPLIT_README, SPLIT_STATE_F00, SPLIT_STATE_V00, PLAN, STATE } from './fixture.ts';
import { ctx, LEDGER_DIGEST } from './tree.ts';

const README_TABLE = '| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n';
// The R-stage table below the project table is not read.
const README_STAGES = '\n## 跨项目阶段\n\n| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |\n| --- | --- | --- | --- |\n'
  + '| R03 串口计算器 | PLANNED | NOT RUN | 开始实际工作后登记联合证据 |\n';
const README_FIXTURE = `# 进度总览\n\n## 已启动项目\n\n${README_TABLE}`
  + '| casξ · kosmo | IN PROGRESS | [kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)；[0.1 阶段计划](../plans/kosmo-0.1.md) |\n'
  + '| casξ · koine | PLANNED | [koine 0.1 状态](projects/koine-0.1.md)；[0.1 阶段计划](../plans/koine-0.1.md) |\n'
  + README_STAGES;
const STATUS_HEADER = '| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n';
// kosmo has started work; every status row of koine is PLANNED, and a finding row is not a status row.
const STARTED_PAGE = `# kosmo 0.1\n\n${STATUS_HEADER}| kosmo/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |\n`
  + '| kosmo/0.1/F00/T00 | COMPLETE | PASS | D1 勾选 |\n| kosmo/0.1/F00/T01 | PLANNED | NOT RUN | — |\n';
const PLANNED_PAGE = `# koine 0.1\n\n${STATUS_HEADER}| koine/0.1/A00 | PLANNED | NOT RUN | CI |\n`
  + '| `koine/0.1/A00/T00` | PLANNED | NOT RUN | — |\n\n## 发现登记\n\n'
  + '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n'
  + '| DD-01 | 2026-11-18 | OPEN | 开工 | 缺漏 | — | — |\n';
// casxi-build@ae0f6469, before casxi-build #467: rows 11 and 12 of the overview wrote kosmo and kyto as PLANNED while
// both status pages had started work. Excerpts of the two rows and of the status rows of the two pages, notes shortened.
const REGRESSION_README = `# 进度总览\n\n## 已启动项目\n\n${README_TABLE}`
  + '| casξ · kosmo | PLANNED | [kosmo 0.1 状态](projects/kosmo-0.1.md)；任务定义见 '
  + '[0.1 阶段计划](../plans/kosmo-0.1.md)，…；任务尚未开工；本地记录，Linear 尚未登记 |\n'
  + '| casξ · kyto | PLANNED | [kyto 0.1 状态](projects/kyto-0.1.md)；任务定义见 '
  + '[0.1 阶段计划](../plans/kyto-0.1.md)，…；仓库 2026-11-08 建立，2026-11-10 转公开，任务尚未开工；本地记录，Linear 尚未登记 |\n';
const REGRESSION_KOSMO = `# kosmo 0.1 阶段：当前状态\n\n${STATUS_HEADER}`
  + '| kosmo/0.1/F01 | IN PROGRESS | NOT RUN | 一行输入与公式转换；2 个任务；T00 COMPLETE |\n'
  + '| kosmo/0.1/F01/T00 | COMPLETE | PASS | D1–D6 勾选；… |\n| kosmo/0.1/F01/T01 | PLANNED | NOT RUN | 队列第 10 位；dev.1；… |\n';
const REGRESSION_KYTO = `# kyto 0.1 阶段：当前状态\n\n${STATUS_HEADER}| kyto/0.1/H00 | IN PROGRESS | NOT RUN | HIL 首版；… |\n`
  + '| kyto/0.1/H00/T00 | COMPLETE | PASS | D1–D6 勾选；… |\n| kyto/0.1/H00/T02 | BLOCKED | NOT RUN | 停在批 3；… |\n'
  + '| kyto/0.1/H00/T03 | PLANNED | NOT RUN | 队列第 4 位；… |\n';
// A status page is a page of progress/projects/ with the stage plan of the same name (OD-D90, the answer to DD-141).
const STAGE_PLAN = '# 阶段计划\n';
const NOT_A_STATUS_PAGE = 'progress/README.md: the first link of the record cell of kosmo is not a stage status page '
  + 'progress/projects/<project>-<stage>.md with the stage plan plans/<project>-<stage>.md';
const KOSMO_STARTED = (written: string) => `progress/README.md shows kosmo as ${written}, but a project row is PLANNED or IN PROGRESS; `
  + 'progress/projects/kosmo-0.1.md gives IN PROGRESS (it has started work)';

/** The checker's OverviewStates fixture: the overview, the kosmo and koine pages and three stage plans. */
const FILES: readonly [string, string][] = [
  [README, README_FIXTURE], ['progress/projects/kosmo-0.1.md', STARTED_PAGE], ['progress/projects/koine-0.1.md', PLANNED_PAGE],
  ['plans/kosmo-0.1.md', STAGE_PLAN], ['plans/koine-0.1.md', STAGE_PLAN], ['plans/kyto-0.1.md', STAGE_PLAN],
];

/** The fixture as documents by path (the checker's Fixture): write, replace the first match, delete. */
class Files extends Map<string, string> {
  constructor(entries: readonly (readonly [string, string])[] = FILES) {
    super(entries);
  }

  replace(path: string, old: string, text: string): this {
    const now = this.get(path) ?? '';
    expect(now, `${path} holds ${old}`).toContain(old);
    this.set(path, now.replace(old, () => text));
    return this;
  }
}

/** The overview's judgments on `files` (`switched`: the projects the ledger effectivity table switches; `effective`: the stage each row of it gives): [line, code, message]. */
function judge(files: ReadonlyMap<string, string>, switched: ReadonlySet<string> = new Set(), effective?: ReadonlyMap<string, string>): [number | undefined, string, string][] {
  const out: [number | undefined, string, string][] = [];
  checkOverview(files, (code, message, at) => out.push([at.line, code, message]), switched, effective);
  return out;
}
const messages = (files: ReadonlyMap<string, string>) => judge(files).map(([, , m]) => m);

describe('OverviewStates', () => {
  it('fixture is valid', () => {
    expect(judge(new Files())).toEqual([]);
  });

  it('casxi build 467 regression', () => {
    const f = new Files();
    f.set(README, REGRESSION_README).set('progress/projects/kosmo-0.1.md', REGRESSION_KOSMO).set('progress/projects/kyto-0.1.md', REGRESSION_KYTO);
    expect(judge(f)).toEqual([
      [7, 'readme-state-stale', 'progress/README.md shows kosmo as PLANNED, but progress/projects/kosmo-0.1.md has started work'],
      [8, 'readme-state-stale', 'progress/README.md shows kyto as PLANNED, but progress/projects/kyto-0.1.md has started work'],
    ]);
  });

  it('started page written planned', () => {
    const f = new Files().replace(README, '| casξ · kosmo | IN PROGRESS |', '| casξ · kosmo | PLANNED |');
    expect(judge(f)).toEqual([[7, 'readme-state-stale', 'progress/README.md shows kosmo as PLANNED, but progress/projects/kosmo-0.1.md has started work']]);
  });

  it('planned page written in progress', () => {
    const f = new Files().replace(README, '| casξ · koine | PLANNED |', '| casξ · koine | IN PROGRESS |');
    expect(judge(f)).toEqual([[8, 'readme-state-stale', 'progress/README.md shows koine as IN PROGRESS, but every row of progress/projects/koine-0.1.md is PLANNED']]);
  });

  it('a third value is an error', () => {
    for (const value of ['BLOCKED', 'COMPLETE']) {
      const f = new Files().replace(README, '| casξ · kosmo | IN PROGRESS |', `| casξ · kosmo | ${value} |`);
      expect(judge(f), value).toEqual([[7, 'readme-state-value', KOSMO_STARTED(value)]]);
    }
  });

  it('the first link names a status page', () => {
    const record = '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)；[0.1 阶段计划](../plans/kosmo-0.1.md)';
    for (const written of ['kosmo 0.1 状态', '[0.1 阶段计划](../plans/kosmo-0.1.md)；[kosmo 0.1 状态](projects/kosmo-0.1.md)',
      '[kosmo 0.2 状态](projects/kosmo-0.2.md)', '[kosmo 交付计划](../plans/kosmo.md)']) {
      const f = new Files().replace(README, record, written);
      expect(judge(f), written).toEqual([[7, 'readme-record-link', NOT_A_STATUS_PAGE]]);
    }
  });

  // D3 of koine/0.2/A00/T01 (progress/data/koine-0.2/a00-t01-d3-differences.tsv).

  it('k1 a page without status rows gives planned', () => {
    // DD-141 (1), answered by OD-D90: such a page gives PLANNED, as "every status row is PLANNED" reads.
    const f = new Files();
    f.set('progress/projects/koine-0.1.md', '# koine 0.1\n\n暂无状态行。\n');
    expect(judge(f)).toEqual([]);
    f.replace(README, '| casξ · koine | PLANNED |', '| casξ · koine | IN PROGRESS |');
    expect(judge(f)).toEqual([[8, 'readme-state-stale', 'progress/README.md shows koine as IN PROGRESS, but every row of progress/projects/koine-0.1.md is PLANNED']]);
  });

  it('k2 text after the state is a third value', () => {
    const f = new Files().replace(README, '| casξ · kosmo | IN PROGRESS |', '| casξ · kosmo | IN PROGRESS（试） |');
    expect(judge(f)).toEqual([[7, 'readme-state-value', KOSMO_STARTED('IN PROGRESS（试）')]]);
  });

  it('k3 an autolink is the first link', () => {
    const record = '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)';
    for (const first of ['<https://github.com/casxi-lab/kosmo>', 'https://github.com/casxi-lab/kosmo', '仓库 www.example.com', '[仓库][repo]',
      '<kosmo@example.com>']) {
      const f = new Files().replace(README, record, `${first}；${record}`);
      f.replace(README, README_STAGES, `${README_STAGES}\n[repo]: https://github.com/casxi-lab/kosmo\n`);
      expect(messages(f), first).toEqual([NOT_A_STATUS_PAGE]);
    }
    // Code spans, raw HTML, images and undefined labels are no links; the status page after them is the first link.
    for (const before of ['`<https://x.example>`', '![图](../plans/kosmo-0.1.md)', '[未定义]', 'ahttps://x.example',
      '<a href="https://github.com/casxi-lab/kosmo">仓库</a>', '<!-- https://x.example -->']) {
      const f = new Files().replace(README, record, `${before}；${record}`);
      expect(messages(f), before).toEqual([]);
    }
  });

  it('k4 a reference link is the first link', () => {
    const record = '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)；[0.1 阶段计划](../plans/kosmo-0.1.md)';
    for (const written of ['[kosmo 0.1 状态][s]；[0.1 阶段计划](../plans/kosmo-0.1.md)', '[KOSMO 0.1 状态][]；[0.1 阶段计划](../plans/kosmo-0.1.md)',
      '[kosmo  0.1 状态]；[0.1 阶段计划](../plans/kosmo-0.1.md)']) {
      const f = new Files().replace(README, record, written);
      f.replace(README, README_STAGES, `${README_STAGES}\n[s]: projects/kosmo-0.1.md\n[kosmo 0.1 状态]: <projects/kosmo-0.1.md#下一步>\n`);
      expect(messages(f), written).toEqual([]);
    }
    const plan = new Files().replace(README, record, '[kosmo 0.1 计划][p]；[kosmo 0.1 状态](projects/kosmo-0.1.md)');
    plan.replace(README, README_STAGES, `${README_STAGES}\n[p]: ../plans/kosmo-0.1.md\n`);
    expect(messages(plan)).toEqual([NOT_A_STATUS_PAGE]);
    // The other ways CommonMark writes the same first link: a definition indented by up to three spaces, a link text
    // with escaped or balanced brackets (nested too) or with a code span or raw HTML holding a bracket, spaces around
    // the destination and a title in "", '' or ().
    for (const written of ['[kosmo 0.1 状态][t]', '[kosmo \\] 状态](projects/kosmo-0.1.md)', '[kosmo [0.1] 状态](projects/kosmo-0.1.md)',
      '[kosmo [0.1 [甲]] 状态](projects/kosmo-0.1.md)', '[kosmo `]` 状态](projects/kosmo-0.1.md)', '[kosmo `[` 状态](projects/kosmo-0.1.md)',
      '[<span title="]">kosmo</span>](projects/kosmo-0.1.md)', '[kosmo 0.1 状态]( projects/kosmo-0.1.md )',
      '[kosmo 0.1 状态](projects/kosmo-0.1.md "kosmo")', "[kosmo 0.1 状态](projects/kosmo-0.1.md 'kosmo')",
      '[kosmo 0.1 状态](projects/kosmo-0.1.md (kosmo))']) {
      const f = new Files().replace(README, record, `${written}；[0.1 阶段计划](../plans/kosmo-0.1.md)`);
      f.replace(README, README_STAGES, `${README_STAGES}\n   [t]: projects/kosmo-0.1.md\n`);
      expect(messages(f), written).toEqual([]);
    }
    // A line with more after the destination and its title defines no label; the plan is then the first link.
    const junk = new Files().replace(README, record, '[kosmo 0.1 状态][u]；[0.1 阶段计划](../plans/kosmo-0.1.md)');
    junk.replace(README, README_STAGES, `${README_STAGES}\n[u]: projects/kosmo-0.1.md "kosmo" 另有文字\n`);
    expect(messages(junk)).toEqual([NOT_A_STATUS_PAGE]);
  });

  it('k5 a status page has its stage plan', () => {
    // DD-141 (2), answered by OD-D90: only a page with the stage plan of the same name is a stage status page.
    const f = new Files();
    f.delete('plans/kosmo-0.1.md');
    expect(messages(f)).toEqual([NOT_A_STATUS_PAGE]);
    // A project the extractor reads no other pages of: its page is a status page when its stage plan exists.
    f.set('progress/projects/kamp-0.1.md', `# kamp 0.1\n\n${STATUS_HEADER}| kamp/0.1/F00 | IN PROGRESS | NOT RUN | — |\n`);
    f.replace(README, '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)', '[kamp 0.1 状态](projects/kamp-0.1.md)');
    expect(messages(f)).toEqual([NOT_A_STATUS_PAGE]);
    f.set('plans/kamp-0.1.md', STAGE_PLAN);
    expect(messages(f)).toEqual([]);
  });

  it('rows keep three cells', () => {
    const f = new Files().replace(README, '| casξ · koine | PLANNED |', '| casξ · koine | PLANNED | — |');
    expect(judge(f)).toEqual([[8, 'readme-project-row', 'progress/README.md: a project row has the cells Project | 工作状态 | 当前权威记录; this one has 4']]);
  });

  it('the project table is required', () => {
    const f = new Files().replace(README, '| Project | 工作状态 | 当前权威记录 |', '| 项目 | 工作状态 | 当前权威记录 |');
    expect(judge(f)).toEqual([[undefined, 'readme-project-table', 'progress/README.md has no project table with the header '
      + 'Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 or Project | 工作状态 | 当前权威记录']]);
  });

  it('without the overview nothing is checked', () => {
    const f = new Files();
    f.delete(README);
    expect(judge(f)).toEqual([]);
  });

  it('check docs runs the check', () => {
    // The stage checks judge the overview once, at error level, on a run of every project (as check-docs ran the
    // checker's validate_overview after the five projects), and not on a run of some of them.
    const f = new Files().replace(README, '| casξ · kosmo | IN PROGRESS |', '| casξ · kosmo | PLANNED |');
    const all = checkStages({ files: f, ledgerDigest: LEDGER_DIGEST }, ctx).diagnostics.filter(d => d.src?.path === README);
    expect(all.map(d => [d.level, d.code, d.src?.line])).toEqual([['error', 'readme-state-stale', 7]]);
    expect(checkStages({ files: f, projects: ['kosmo'] }, ctx).diagnostics.filter(d => d.src?.path === README)).toEqual([]);
  });
});

describe('SplitStages', () => {
  it('the overview reads the milestone pages', () => {
    // ADR-0066 decisions 2–5 (DD-176 of koine/0.2/A01/T02): only a task row on a milestone page has started work; the
    // milestone rows of the index page say PLANNED.
    const f = new Files([[PLAN, SPLIT_FIXTURE_PLAN], [SPLIT_PLAN_F00, SPLIT_FIXTURE_PLAN_F00], [SPLIT_PLAN_V00, SPLIT_FIXTURE_PLAN_V00],
      [STATE, SPLIT_FIXTURE_STATE], [SPLIT_STATE_F00, SPLIT_FIXTURE_STATE_F00], [SPLIT_STATE_V00, SPLIT_FIXTURE_STATE_V00], [README, SPLIT_README]]);
    f.replace(STATE, '| krepi/0.1/F00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00 | PLANNED | NOT RUN |');
    f.replace(README, '| casξ · krepi | IN PROGRESS |', '| casξ · krepi | PLANNED |');
    expect(judge(f)).toEqual([[5, 'readme-state-stale', 'progress/README.md shows krepi as PLANNED, but progress/projects/krepi-0.1.md has started work']]);
  });
});

describe('the one reading of the overview (0.2 DD-148, DD-150)', () => {
  // DD-148 (OD-D185 question 13, ADR-0078 decision 17): a page's status rows are the rows of its T08 and T09 tables,
  // not every row of the page whose first cell is an ID. A dependency table whose second cell is no work state does not
  // start the stage. The checker read every such row (both pages gave IN PROGRESS); the extractor read the tables of
  // the status reader for the projects it knows, and every such row for the others (kamp: IN PROGRESS).
  const DEPENDENCIES = '\n## 依赖\n\n| ID | 依赖 |\n| --- | --- |\n';
  it('derives the state from the status rows of the T08 and T09 tables only (DD-148)', () => {
    const f = new Files().replace(README, '| casξ · kosmo | IN PROGRESS |', '| casξ · kosmo | PLANNED |');
    f.set('progress/projects/kosmo-0.1.md', `# kosmo 0.1\n\n${STATUS_HEADER}| kosmo/0.1/F00 | PLANNED | NOT RUN | 基座 |\n`
      + `| kosmo/0.1/F00/T01 | PLANNED | NOT RUN | — |\n${DEPENDENCIES}| kosmo/0.1/F00/T01 | kosmo/0.1/F00/T00 |\n`);
    expect(judge(f)).toEqual([]);
    // A page of a project without a status reader is read alike.
    f.replace(README, '| casξ · kosmo | PLANNED | [kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)', '| casξ · kamp | PLANNED | [kamp 0.1 状态](projects/kamp-0.1.md)');
    f.set('plans/kamp-0.1.md', STAGE_PLAN);
    f.set('progress/projects/kamp-0.1.md', `# kamp 0.1\n\n${STATUS_HEADER}| kamp/0.1/F00 | PLANNED | NOT RUN | — |\n${DEPENDENCIES}`
      + '| kamp/0.1/F00/T01 | kamp/0.1/F00/T00 |\n');
    expect(judge(f)).toEqual([]);
    // A row of the status table that has started work still does.
    f.replace('progress/projects/kamp-0.1.md', '| kamp/0.1/F00 | PLANNED |', '| kamp/0.1/F00 | IN PROGRESS |');
    expect(messages(f)).toEqual(['progress/README.md shows kamp as PLANNED, but progress/projects/kamp-0.1.md has started work']);
  });

  // DD-150: the first link of the record cell is the parser's (CommonMark and GFM, parse/md.ts), the checker's
  // _link_text is gone. An extended email autolink (GFM) is a link, and a shortcut reference inside brackets that are no
  // link is one; the checker read neither (0.2's samples t4, v17 and v26).
  it('takes the first link of the record cell as the parser reads it (DD-150)', () => {
    const record = '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)';
    for (const first of ['kosmo@example.com', '<kosmo@-x.com>']) {
      const f = new Files().replace(README, record, `${first}；${record}`);
      expect(messages(f), first).toEqual([NOT_A_STATUS_PAGE]);
    }
    const inner = new Files().replace(README, `${record}；[0.1 阶段计划](../plans/kosmo-0.1.md)`, '[a [s] c]；[计划](../plans/kosmo-0.1.md)');
    inner.replace(README, README_STAGES, `${README_STAGES}\n[s]: projects/kosmo-0.1.md\n`);
    expect(messages(inner)).toEqual([]);
    inner.replace(README, '[s]: projects/kosmo-0.1.md', '[s]: ../plans/kosmo-0.1.md');
    expect(messages(inner)).toEqual([NOT_A_STATUS_PAGE]);
  });

  it('judges the rows of the project table after the migration that are in progress, not those the ledger gives', () => {
    // T16's header from koine/0.3/C00/T00 on: every project has a row; 工作状态 only on rows whose 状态 is 进行.
    const table = '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n'
      + '| casξ · kosmo | 进行 | PLANNED | 2026-11-08 | — | kosmo | [kosmo 0.1 状态](projects/kosmo-0.1.md) |\n'
      + '| casξ · koine | 进行 | 见台账 | 2026-11-17 | — | koine | [koine 0.1 状态](projects/koine-0.1.md) |\n'
      + '| casξ · kyma | 归档 | — | 2026-11-10 | kyto | kyma | [kyma 0.1 状态归档](../archive/progress/archive/kyma-0.1.md) |\n';
    const f = new Files();
    f.set(README, `# 进度总览\n\n## 项目\n\n${table}`);
    // The ledger gives koine's state: koine is switched (the ledger effectivity table; koine/0.3/A05/T02 D3).
    expect(judge(f, new Set(['koine']))).toEqual([[7, 'readme-state-stale', 'progress/README.md shows kosmo as PLANNED, but progress/projects/kosmo-0.1.md has started work']]);
  });

  // koine/0.3/A05/T02 D3 (inventory no 105–112, 148): a switched project's row is judged by T16's writing for it, `见台账`
  // in 工作状态, its first link still its pointer page; only a switched project's row says `见台账`.
  it('a switched project writes 见台账, and only a switched one (koine/0.3/A05/T02 D3)', () => {
    const table = '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n'
      + '| casξ · kosmo | 进行 | IN PROGRESS | 2026-11-08 | — | kosmo | [kosmo 0.1 状态](projects/kosmo-0.1.md) |\n'
      + '| casξ · koine | 进行 | 见台账 | 2026-11-17 | — | koine | [koine 0.1 状态](projects/koine-0.1.md) |\n';
    const f = new Files();
    f.set(README, `# 进度总览\n\n## 项目\n\n${table}`);
    expect(judge(f, new Set(['koine']))).toEqual([]);
    expect(judge(f)).toEqual([[8, 'readme-state-value', 'progress/README.md shows koine as 见台账, but koine is not switched to the ledger (docs/governance/tracking.md, 台账生效表): its work state is PLANNED or IN PROGRESS']]);
    expect(judge(f, new Set(['koine', 'kosmo']))).toEqual([[7, 'readme-state-value', 'progress/README.md shows kosmo as IN PROGRESS, but kosmo is switched to the ledger (docs/governance/tracking.md, 台账生效表): its work state is 见台账']]);
    // A switched project's row still names its status page (the pointer page) first.
    f.replace(README, '[koine 0.1 状态](projects/koine-0.1.md)', '[koine 计划](../plans/koine-0.1.md)');
    expect(judge(f, new Set(['koine']))).toEqual([[8, 'readme-record-link', 'progress/README.md: the first link of the record cell of koine is not a stage status page progress/projects/<project>-<stage>.md with the stage plan plans/<project>-<stage>.md']]);
  });

  // 0.3's DD-451: an instantiation that changes the effectivity table and not the overview, or the reverse, was said by nothing.
  it('the first link names the stage the ledger effectivity table gives, whatever its state; a project without a row is not judged', () => {
    const table = '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n'
      + '| casξ · kosmo | 进行 | IN PROGRESS | 2026-11-08 | — | kosmo | [kosmo 0.1 状态](projects/kosmo-0.1.md) |\n'
      + '| casξ · koine | 进行 | 见台账 | 2026-11-17 | — | koine | [koine 0.1 状态](projects/koine-0.1.md) |\n';
    const f = new Files();
    f.set(README, `# 进度总览\n\n## 项目\n\n${table}`);
    // koine is in 台账, kosmo in 影子 (the states are not the function's: every row gives its stage)
    const of = (koine: string, kosmo: string) => judge(f, new Set(['koine']), new Map([['koine', koine], ['kosmo', kosmo]]));
    const said = (project: string, page: string, stage: string) => `progress/README.md: the first link of the record cell of ${project} is progress/projects/${page}.md, `
      + `but the ledger effectivity table (docs/governance/tracking.md, 台账生效表) gives stage ${stage}: an instantiation changes both in one pull request`;
    expect(of('0.1', '0.1')).toEqual([]);
    expect(of('0.2', '0.1')).toEqual([[8, 'readme-record-stage', said('koine', 'koine-0.1', '0.2')]]);
    expect(of('0.1', '0.2')).toEqual([[7, 'readme-record-stage', said('kosmo', 'kosmo-0.1', '0.2')]]);
    expect(judge(f, new Set(['koine']), new Map([['kyto', '0.2']]))).toEqual([]);
    // the page of another project; then no status page at all, which readme-record-link says alone
    f.replace(README, '[koine 0.1 状态](projects/koine-0.1.md)', '[kosmo 0.1 状态](projects/kosmo-0.1.md)');
    expect(of('0.1', '0.1')).toEqual([[8, 'readme-record-stage', said('koine', 'kosmo-0.1', '0.1')]]);
    f.replace(README, '见台账 | 2026-11-17 | — | koine | [kosmo 0.1 状态](projects/kosmo-0.1.md)', '见台账 | 2026-11-17 | — | koine | [koine 计划](../plans/koine-0.1.md)');
    expect(of('0.2', '0.1').map(([line, code]) => [line, code])).toEqual([[8, 'readme-record-link']]);
    // a row that is not in progress is not judged
    f.replace(README, '| casξ · kosmo | 进行 | IN PROGRESS |', '| casξ · kosmo | 归档 | — |');
    expect(of('0.1', '0.2').map(([line, code]) => [line, code])).toEqual([[8, 'readme-record-link']]);
  });
});
