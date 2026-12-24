// The stage checks on a switched stage (koine/0.3/A05/T02 D3; extractor/sources/stages.ts and stage-pages.ts with
// StagesInput.ledger): its status pages are pointer pages, its status rows, slots and findings register those of the
// export's rendered page, judged there (the sources point into the `ledger` branch); the milestone rows, 下一步 and
// the COMPLETE of a milestone are the ledger's mirror and are not checked; what the export has no row of yet reads
// PLANNED, NOT RUN; a reserved row is judged by the export's slots (T56). Inventory rows (a05-t02-inventory.tsv and
// the batch's a05-t02-b2-scan.tsv) are named where a case asserts them.

import { describe, expect, it } from 'vitest';
import { checkStages, type SwitchedStage } from '../../extractor/sources/stages.ts';
import { sourceRef } from '../../extractor/lib/context.ts';
import { renderedPage } from '../../extractor/lib/ledger-view.ts';
import type { ProjectId } from '../../shared/model.ts';
import {
  depthTable, FIXTURE_MIGRATION, README, SPLIT_README, KOINE_FIXTURE_OVERVIEW, KOINE_FIXTURE_PLAN, KOINE_FIXTURE_STATE, KOINE_OVERVIEW, KOINE_PLAN, KOINE_STATE, MIGRATION, SPLIT_FIXTURE_PLAN,
  SPLIT_FIXTURE_PLAN_F00, SPLIT_FIXTURE_PLAN_V00, SPLIT_PLAN_F00, SPLIT_PLAN_V00, SPLIT_STATE_F00, SPLIT_STATE_V00, PLAN, STATE, withReserved,
} from './fixture.ts';
import { ctx, LEDGER_DIGEST } from './tree.ts';

const LEDGER = 'a'.repeat(40);
const POINTER = '# 指向页\n\n## 里程碑\n\n本节的内容在 atlas 台账。\n\n## 任务\n\n本节的内容在 atlas 台账。\n\n## 下一步\n\n本节的内容在 atlas 台账。\n';
const HEAD = '| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n';
const FINDINGS = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n';

/** The switched stage of `project`: its rendered page, its slots (T56) when given. */
const switched = (project: string, stage: string, page: string | undefined, slots?: Record<string, boolean>): Map<string, SwitchedStage> =>
  new Map([[project, {
    stage, ...(page !== undefined ? { page } : {}), ...(slots ? { slots: new Map(Object.entries(slots)) } : {}),
    src: (path: string, line?: number) => sourceRef('casxi-build', LEDGER, path, line),
  }]]);

/** The errors of `project`'s checks: [code, path, line, message]. */
function judge(files: Map<string, string>, project: ProjectId, ledger?: Map<string, SwitchedStage>): [string, string, number | undefined, string][] {
  const r = checkStages({ files, projects: [project], ledgerDigest: LEDGER_DIGEST, ...(ledger ? { ledger } : {}) }, ctx);
  return r.diagnostics.map(d => [d.code, d.src?.path ?? '', d.src?.line, d.message]);
}

/** krepi 0.1 split by milestone (ADR-0066), switched: its index and milestone status pages are pointer pages. */
function splitTree(): Map<string, string> {
  return new Map([
    [PLAN, SPLIT_FIXTURE_PLAN], [SPLIT_PLAN_F00, SPLIT_FIXTURE_PLAN_F00], [SPLIT_PLAN_V00, SPLIT_FIXTURE_PLAN_V00],
    [STATE, POINTER], [SPLIT_STATE_F00, '# krepi/0.1/F00 基座（指向页）\n'], [SPLIT_STATE_V00, '# krepi/0.1/V00 证明（指向页）\n'], [MIGRATION, FIXTURE_MIGRATION],
  ]);
}

/** A rendered page of krepi 0.1 as ledger/import/render.ts writes a split stage: each milestone page's rows under its ID. */
function splitRendered(f00: string, v00: string, milestones = '| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座；3 个任务；T00 COMPLETE |\n'): string {
  return `# krepi 0.1 阶段：当前状态（由台账生成，非权威）\n\n## 里程碑\n\n${HEAD}${milestones}\n## 任务\n\n### krepi/0.1/F00\n\n${HEAD}${f00}\n### krepi/0.1/V00\n\n${HEAD}${v00}`;
}

describe('a switched stage is checked on the rendered page (no 70–80, 145–147)', () => {
  it('the rows are the rendered page\'s, its sources in the export; what it has no row of reads PLANNED; the mirror is not checked', () => {
    // V00 has no milestone row (the export has not written it yet): not stage-status-missing (no 33, 79); F00's row says
    // T00 COMPLETE while the ledger's T00 is COMPLETE and T01 IN PROGRESS: the milestone row is the mirror (no 146, 147);
    // V00/T00 COMPLETE before its dependency F00/T01: the mirror again (no 80); a note with a queue position (no 145)
    // and a row under the wrong milestone (no 70) are judged on the rendered page.
    const f00 = '| krepi/0.1/F00/T00 | COMPLETE | PASS | 开工、关闭 |\n| krepi/0.1/F00/T01 | IN PROGRESS | NOT RUN | 队列第 2 位 |\n';
    const v00 = '| krepi/0.1/V00/T00 | COMPLETE | PASS | 已关闭 |\n| krepi/0.1/F00/T02 | PLANNED | NOT RUN | 未开工 |\n';
    // F00's row also says PLANNED while its T00 is COMPLETE: stage-milestone-state on a page in git, the mirror here (no 146)
    const milestone = '| krepi/0.1/F00 | PLANNED | NOT RUN | 基座；3 个任务；T00 COMPLETE |\n';
    const page = splitRendered(f00, v00, milestone);
    const path = renderedPage('krepi', '0.1');
    const lineOf = (start: string) => page.split('\n').findIndex(l => l.startsWith(start)) + 1;
    expect(judge(splitTree(), 'krepi', switched('krepi', '0.1', page))).toEqual([
      ['stage-page-row', 'snapshot/krepi-0.1/status.md', lineOf('| krepi/0.1/F00/T02'), `${path}:${lineOf('| krepi/0.1/F00/T02')}: krepi/0.1/F00/T02 is not a task of krepi/0.1/V00; the rendered page holds the task rows of each milestone page under its ID (ADR-0066)`],
      ['stage-status-queue-position', path, lineOf('| krepi/0.1/F00/T01'), `${path}:${lineOf('| krepi/0.1/F00/T01')}: the note of krepi/0.1/F00/T01 names the queue position '第 2 位'; the progress queue alone orders the tasks (TS-17, docs/governance/metadata.md#计划与状态页的表)`],
    ]);
    // the same rows on the pages of a stage that is not switched: the mirror is checked there
    const pages = new Map([...splitTree(), [STATE, `# krepi 0.1\n\n${HEAD}${milestone}`],
      [SPLIT_STATE_F00, `# F00\n\n${HEAD}${f00}`], [SPLIT_STATE_V00, `# V00\n\n${HEAD}${v00.split('\n')[0]}\n`], [README, SPLIT_README]]);
    const codes = judge(pages, 'krepi').map(([code]) => code);
    for (const code of ['stage-status-missing', 'stage-complete-dependency', 'stage-milestone-state', 'stage-milestone-note']) expect(codes).toContain(code);
  });

  it('the stage the export has not written yet has no status page: nothing is missing (no 33)', () => {
    expect(judge(splitTree(), 'krepi', switched('krepi', '0.1', undefined))).toEqual([]);
  });

  it('the rows\' IDs, words and notes are judged on the rendered page (no 71–79)', () => {
    const page = splitRendered('| krepi/0.1/F00/T00 | DONE | PASS | x |\n| krepi/0.1/F00/T09 | PLANNED | NOT RUN | x |\n'
      + `| krepi/0.1/F00/T01 | COMPLETE | NOT RUN | ${'长'.repeat(301)} |\n| krepi/0.1/F00/T01 | PLANNED | NOT RUN | 重复 |\n`, '| krepi/0.1/V00/T01 | PLANNED | NOT RUN | 已取消 |\n',
    '| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |\n| krepi/0.2/F00 | PLANNED | NOT RUN | 别的阶段 |\n| krepi/0.1/X1 | PLANNED | NOT RUN | 编号 |\n');
    const got = judge(splitTree(), 'krepi', switched('krepi', '0.1', page));
    expect(got.map(([code, path]) => [code, path])).toEqual([
      ['stage-id-stage', 'snapshot/krepi-0.1/status.md'], ['stage-id-invalid', 'snapshot/krepi-0.1/status.md'], ['stage-status-row', 'snapshot/krepi-0.1/status.md'],
      ['stage-status-note', 'snapshot/krepi-0.1/status.md'], ['stage-status-unpassed', 'snapshot/krepi-0.1/status.md'],
      ['stage-status-duplicate', 'snapshot/krepi-0.1/status.md'], ['stage-status-undefined', 'snapshot/krepi-0.1/status.md'], ['stage-status-cancelled', 'snapshot/krepi-0.1/status.md'],
    ]);
    expect(got.every(([, , line]) => line !== undefined)).toBe(true);
  });
});

describe('the queue and the depth take the export\'s work states (no 81–83)', () => {
  it('a task queued before its dependency is reported unless the rendered page has the dependency COMPLETE; so the depth', () => {
    const files = splitTree();
    files.set(PLAN, SPLIT_FIXTURE_PLAN.replace('| 2 | `krepi/0.1/F00/T01` | 工具链 |', '| 2 | `krepi/0.1/F00/T02` | CI |').replace('| 4 | `krepi/0.1/F00/T02` | CI |', '| 4 | `krepi/0.1/F00/T01` | 工具链 |'));
    files.set('plans/krepi.md', `# krepi\n\n链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。\n${depthTable(1)}`);
    const page = (t01: string) => splitRendered(`| krepi/0.1/F00/T00 | COMPLETE | PASS | 关闭 |\n| krepi/0.1/F00/T01 | ${t01} | 关闭 |\n`, '', '| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |\n| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n');
    const codes = (t01: string) => judge(files, 'krepi', switched('krepi', '0.1', page(t01))).map(([code]) => code);
    expect(codes('IN PROGRESS | NOT RUN')).toEqual(expect.arrayContaining(['stage-queue-order', 'stage-depth']));
    expect(codes('COMPLETE | PASS').filter(c => c === 'stage-queue-order' || c === 'stage-depth')).toEqual([]);
    // a task of a later stage (not switched) on a task of the switched one waits on the rendered page's COMPLETE too:
    // neither COMPLETE nor queued is stage-queue-dependency (no 82; review 1 L3)
    files.set('plans/krepi-0.2.md', ['# krepi 0.2', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| krepi/0.2/F00 | 后续 | — |', '',
      '### krepi/0.2/F00 后续', '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', '| krepi/0.2/F00/T00 | 后续 | `krepi/0.1/F00/T01` | D1：甲 | — | S |', '',
      '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', '| 1 | `krepi/0.2/F00/T00` | 后续 |', ''].join('\n'));
    files.set('progress/projects/krepi-0.2.md', `# 0.2 状态\n\n${HEAD}| krepi/0.2/F00 | PLANNED | NOT RUN | — |\n`);
    expect(codes('IN PROGRESS | NOT RUN')).toContain('stage-queue-dependency');
    expect(codes('COMPLETE | PASS')).not.toContain('stage-queue-dependency');
  });
});

describe('the findings register, the slots and the reserved row of a switched stage (no 63, 65, 66, 93, 102–104, 137–144)', () => {
  const koineFiles = (): Map<string, string> => new Map([[KOINE_PLAN, KOINE_FIXTURE_PLAN], [KOINE_STATE, POINTER], [KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW]]);
  /** koine 0.1 with the reserved task koine/0.1/A00/T01 (the queue's 预留 column; findings.test.ts `reserve`). */
  const reserved = (): Map<string, string> => {
    const f = koineFiles();
    const row = '| koine/0.1/C00/T00 | 归档迁移 | `koine/0.1/G00/T00` | D1：迁移 | — | M |\n';
    f.set(KOINE_PLAN, withReserved(KOINE_FIXTURE_PLAN.replace(row, `${row}| koine/0.1/A00/T01 | 预留 | — | D1：条目 | — | L |\n`)
      .replace('| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n', '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n| 4 | `koine/0.1/A00/T01` | 预留 |\n'), 'koine/0.1/A00/T01'));
    return f;
  };
  const rendered = (rows: string, findings: string, slots = '') => `# koine 0.1（由台账生成，非权威）\n\n## 里程碑\n\n${KOINE_FIXTURE_STATE.split('\n').slice(2, 7).join('\n')}\n\n## 任务\n\n${HEAD}${rows}${slots}\n## 发现登记\n\n${FINDINGS}${findings}\n### 已处置\n\n${FINDINGS}`;
  const A00 = '| koine/0.1/A00/T00 | PLANNED | NOT RUN | 未开工 |\n';

  it('the register is judged on the rendered page: states, dates, the 承接任务 cell; not the severity (no 66, 102–104, 141–144; koine/0.3/A04/T03 D3)', () => {
    // DD-03 dated after SEVERITY_FROM without a severity: the rendered page holds the ledger's findings, low ones too
    // (metadata.md#发现), so finding-severity is not judged there (0.3's DD-372)
    const page = rendered(A00, '| DD-01 | 2026-11-20 | RESOLVED | 开工 | 发现 | — | — |\n| DD-02 | 2026-13-01 | OPEN | 开工 | 发现 | — | — |\n'
      + '| DD-03 | 2026-12-03 | OPEN | 开工 | 无分级 | — | — |\n| DD-04 | 2026-11-20 | OPEN | 开工 | 发现 | — | koine/0.1/A00/T00 |\n| DD-05 | 2026-11-20 | OPEN | 开工 | 发现 | — | `koine/0.1/A00/T09` |\n');
    expect(judge(koineFiles(), 'koine', switched('koine', '0.1', page)).map(([code, path]) => [code, path])).toEqual([
      ['finding-state-table', 'snapshot/koine-0.1/status.md'], ['finding-date', 'snapshot/koine-0.1/status.md'],
      ['finding-assignee-format', 'snapshot/koine-0.1/status.md'], ['finding-assignee-unknown', 'snapshot/koine-0.1/status.md'],
    ]);
    const header = rendered(A00, '').replace(FINDINGS, '| 编号 | 日期 | 状态 |\n| --- | --- | --- |\n');
    expect(judge(koineFiles(), 'koine', switched('koine', '0.1', header)).map(([code]) => code)).toEqual(['finding-register']);
    // the register's other two header checks (no 142, 144; review 1 L3): 已处置 under other columns than the open table, and
    // both without the 承接任务 column (ADR-0056)
    const OLD = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |\n| --- | --- | --- | --- | --- | --- |\n';
    const said = (p: string) => judge(koineFiles(), 'koine', switched('koine', '0.1', p)).map(([code, path, , m]) => [code, path, m.replace(/^[^:]*:\d+: /, '')]);
    const disposed = rendered(A00, '');
    expect(said(`${disposed.slice(0, disposed.lastIndexOf(FINDINGS))}${OLD}`)).toEqual([
      ['finding-register', 'snapshot/koine-0.1/status.md', 'the disposed findings table has other columns than the first one'],
    ]);
    expect(said(rendered(A00, '').split(FINDINGS).join(OLD)).map(([code, path, m]) => [code, path, m.split(';')[0]])).toEqual([
      ['finding-register', 'snapshot/koine-0.1/status.md', 'the findings register lacks the 承接任务 column (ADR-0056)'],
    ]);
  });

  it('a low finding registered by the ledger is not a finding-severity: on the rendered page, nor on the pages in git of a project in 台账 (koine/0.3/A04/T03 D3, the rehearsal\'s r01)', () => {
    // r01 of koine/0.3/C01/T00 batch 2's rehearsal: after the cutover the test service registered low findings (dated on or
    // after SEVERITY_FROM, 发现 starting with （低）), which the rendered page lists (0.3's DD-372)
    const low = '| DD-06 | 2026-12-15 | OPEN | 开工 | （低）渲染页上一行低级发现 | — | — |\n';
    const severity = (rows: [string, string, number | undefined, string][]) => rows.filter(([code]) => code === 'finding-severity').map(([code, path]) => [code, path]);
    expect(severity(judge(koineFiles(), 'koine', switched('koine', '0.1', rendered(A00, low))))).toEqual([]);
    // the same row on a page in git of a project in 台账: koine switched at 0.2, its 0.1 page read from git
    const inGit = new Map([...koineFiles(), [KOINE_STATE, rendered(A00, low).replace('（由台账生成，非权威）', '')]]);
    expect(severity(judge(inGit, 'koine', switched('koine', '0.2', undefined)))).toEqual([]);
    // a project not in 台账 keeps the transition's rule (findings.test.ts): the row is reported there
    expect(severity(judge(inGit, 'koine'))).toEqual([['finding-severity', KOINE_STATE]]);
  });

  it('the slots of the rendered page are read and judged; 下一步 is not (no 93, 94, 137)', () => {
    const slots = '\n## 活动位数\n\n| 活动位数 | 决定 | 日期 |\n| --- | --- | --- |\n| 六 | — | 2026-12-01 |\n';
    expect(judge(koineFiles(), 'koine', switched('koine', '0.1', rendered(A00, '', slots))).map(([code, path]) => [code, path]))
      .toEqual([['slot-count-unparsed', 'snapshot/koine-0.1/status.md']]);
    // a 下一步 in the rendered page (none is rendered) is not judged: its items are the ledger's
    const next = '\n## 下一步\n\n1. 不是条目\n2. 也不是\n3. 3\n4. 4\n5. 5\n6. 6\n';
    expect(judge(koineFiles(), 'koine', switched('koine', '0.1', rendered(A00, '', next)))).toEqual([]);
  });

  it('a reserved row is judged by the export\'s slots, T56 (no 63, 65, 138–140)', () => {
    const rows = `${A00}| koine/0.1/A00/T01 | PLANNED | NOT RUN | 预留 |\n`;
    const named = '| DD-01 | 2026-11-20 | OPEN | 开工 | 发现 | — | `koine/0.1/A00/T01` |\n';
    const page = (findings: string, state = 'PLANNED') => rendered(rows.replace('| koine/0.1/A00/T01 | PLANNED |', `| koine/0.1/A00/T01 | ${state} |`), findings);
    const codes = (findings: string, slots: Record<string, boolean>, state?: string) => judge(reserved(), 'koine', switched('koine', '0.1', page(findings, state), slots)).map(([code, , , m]) => `${code}: ${m.replace(/^.*reserved task koine\/0\.1\/A00\/T01 /, '')}`);
    // runnable (an OPEN finding names it, no dependency) and given a slot: right; given none: wrong
    expect(codes(named, { 'koine/0.1/A00/T01': true })).toEqual([]);
    expect(codes(named, { 'koine/0.1/A00/T01': false })).toEqual(['reserved-next-step: is runnable: an OPEN finding names it in 承接任务 and its dependencies are COMPLETE, so it takes an active slot and the export gives it one (T56 slot) (ADR-0056)']);
    // idle (no finding names it) and given a slot: wrong
    expect(codes('', { 'koine/0.1/A00/T01': true })).toEqual(['reserved-next-step: is idle: no OPEN finding names it in 承接任务, so it takes no active slot, but the export gives it one (T56 slot) (ADR-0056)']);
    // IN PROGRESS without a slot: wrong
    expect(codes(named, { 'koine/0.1/A00/T01': false }, 'IN PROGRESS')).toEqual(['reserved-next-step: is IN PROGRESS, but the export gives it no active slot (T56 slot)']);
    // without tasks.tsv (the export writes it once koine/0.3/A03/T01 wires the slot function) the row is not judged
    expect(judge(reserved(), 'koine', switched('koine', '0.1', page('', 'IN PROGRESS')))).toEqual([]);
  });

  it('a reserved row waits for a task of a stage the project left by the ledger\'s state of it (0.3\'s DD-484)', () => {
    const [id, left] = ['koine/0.2/A00/T00', 'koine/0.1/G00/T00'];
    const files = koineFiles();
    files.set('plans/koine-0.2.md', withReserved(['# koine 0.2', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| koine/0.2/A00 | 预留 | — |', '',
      '### koine/0.2/A00 预留', '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', `| ${id} | 预留 | \`${left}\` | D1：条目 | — | L |`, '',
      '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', `| 1 | \`${id}\` | 预留 |`, ''].join('\n'), id));
    files.set('progress/projects/koine-0.2.md', POINTER);
    const page = `# koine 0.2（由台账生成，非权威）\n\n## 里程碑\n\n${HEAD}| koine/0.2/A00 | PLANNED | NOT RUN | 预留 |\n\n## 任务\n\n${HEAD}| ${id} | PLANNED | NOT RUN | 预留 |\n`
      + `\n## 发现登记\n\n${FINDINGS}| DD-01 | 2026-11-20 | OPEN | 开工 | 发现 | — | \`${id}\` |\n\n### 已处置\n\n${FINDINGS}`;
    // 0.1 was left after the switch: its pages are not read, its tasks' states are the ledger's (SwitchedStage.closed)
    const said = (work: string) => {
      const stage = { ...switched('koine', '0.2', page, { [id]: false }).get('koine')!, since: '0.1', closed: new Map([[left, work]]) };
      return judge(files, 'koine', new Map([['koine', stage]])).filter(([code]) => code === 'reserved-next-step').map(([, path, , m]) => [path, m.replace(/^.*reserved task /, '').split(':')[0]]);
    };
    expect(said('COMPLETE')).toEqual([[renderedPage('koine', '0.2'), `${id} is runnable`]]);
    expect(said('IN PROGRESS')).toEqual([]);
  });
});

describe('the 承接任务 cell against the plan read and the T56 beside the page (0.3\'s DD-429)', () => {
  it('a task only that T56 lists is defined; one neither lists, and one the plan read has cancelled though T56 lists it, are errors', () => {
    const [later, none, gone] = ['krepi/0.1/F00/T09', 'krepi/0.1/F00/T08', 'krepi/0.1/V00/T01'];
    const rows = [later, none, gone].map((id, i) => `| KD-0${i + 1} | 2026-11-20 | OPEN | 开工 | 发现 | — | \`${id}\` |\n`).join('');
    const page = `${splitRendered('| krepi/0.1/F00/T00 | COMPLETE | PASS | 开工、关闭 |\n', '')}\n## 发现登记\n\n${FINDINGS}${rows}\n### 已处置\n\n${FINDINGS}`;
    const said = (tasks?: string[]) => {
      const stage = { ...switched('krepi', '0.1', page).get('krepi')!, ...(tasks ? { tasks: new Map(tasks.map(t => [t, ['PLANNED', 'NOT RUN'] as const])) } : {}) };
      return judge(splitTree(), 'krepi', new Map([['krepi', stage]])).filter(([code]) => code.startsWith('finding-')).map(([code, path, , m]) => [code, path, m.replace(/^[^:]*:\d+: 承接任务 of /, '')]);
    };
    const path = renderedPage('krepi', '0.1');
    const errors = [['finding-assignee-unknown', path, `KD-02 names the undefined task ${none}`], ['finding-assignee-unknown', path, `KD-03 names the cancelled task ${gone}`]];
    expect(said(['krepi/0.1/F00/T00', later, gone])).toEqual(errors);
    // an export without tasks.tsv: the plan read alone says what is defined
    expect(said()).toEqual([['finding-assignee-unknown', path, `KD-01 names the undefined task ${later}`], ...errors]);
  });
});

describe('a row of the rendered page the plan read does not define, the T56 beside it listing it (koine/0.3/A05/T07 D5 (d), 0.3\'s DD-417)', () => {
  it('a milestone row is info where the T56 beside a page with the mark lists a task of it, and an error where it lists none or the page has no mark', () => {
    const page = splitRendered('| krepi/0.1/F00/T00 | COMPLETE | PASS | 开工、关闭 |\n', '', '| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |\n| krepi/0.1/F09 | PLANNED | NOT RUN | 新里程碑 |\n');
    const read = (tasks: string[], derived: boolean): Map<string, SwitchedStage> => new Map([['krepi', {
      stage: '0.1', page, tasks: new Map(tasks.map(t => [t, ['PLANNED', 'NOT RUN'] as const])), ...(derived ? { derived } : {}),
      src: (path: string, line?: number) => sourceRef('casxi-build', LEDGER, path, line),
    }]]);
    const f09 = (tasks: string[], derived: boolean) => checkStages({ files: splitTree(), projects: ['krepi'], ledgerDigest: LEDGER_DIGEST, ledger: read(tasks, derived) }, ctx).diagnostics
      .filter(d => d.code === 'stage-status-undefined' && / krepi\/0\.1\/F09(?![/0-9A-Za-z])/.test(d.message)).map(d => [d.level, d.src?.path]);
    const path = renderedPage('krepi', '0.1');
    expect(f09(['krepi/0.1/F00/T00'], true)).toEqual([['error', path]]);
    expect(f09(['krepi/0.1/F00/T00', 'krepi/0.1/F09/T00'], true)).toEqual([['info', path]]);
    expect(f09(['krepi/0.1/F00/T00', 'krepi/0.1/F09/T00'], false)).toEqual([['error', path]]);
  });
});
