// The status rows and 下一步 of the current stage status pages (extractor/sources/stage-pages.ts; koine/0.3/A01/T01 batch
// 2): the checker's StatusRows, PerformanceMilestone, NextSteps, ActiveSlotCount and the status-row case of SplitStages of
// scripts/test_krepi_stages.py, by name, on the same fixtures; each case checks one project. A page is current when the
// progress overview's project table names it (ROWS_README). Where the checker patched UNREWRITTEN_STATUS_PAGES for a
// case, the case puts the page in the constant and takes it out after.

import { describe, expect, it } from 'vitest';
import { noteTaskText, UNREWRITTEN_STATUS_PAGES } from '../../extractor/sources/stage-pages.ts';
import type { ProjectId } from '../../shared/model.ts';
import {
  depthTable, FIXTURE_MIGRATION, FIXTURE_OVERVIEW, KOINE_FIXTURE_OVERVIEW, KOINE_OVERVIEW, KOSMO_DEPTH_LIMIT, KOSMO_OVERVIEW, KOSMO_ROW, KYTO_FIXTURE_OVERVIEW,
  MIGRATION, OVERVIEW, PLAN, README, README_TABLE, ROWS_FIXTURE_PLAN, ROWS_FIXTURE_STATE, ROWS_PLAN, ROWS_README, ROWS_RULE, ROWS_STATE,
  SPLIT_FIXTURE_PLAN, SPLIT_FIXTURE_PLAN_F00, SPLIT_FIXTURE_PLAN_V00, SPLIT_FIXTURE_STATE, SPLIT_FIXTURE_STATE_F00, SPLIT_FIXTURE_STATE_V00,
  SPLIT_PLAN_F00, SPLIT_PLAN_V00, SPLIT_README, SPLIT_STATE_F00, SPLIT_STATE_V00, STATE, STATUS_HEADER,
} from './fixture.ts';
import { Tree } from './tree.ts';

/** The koine 0.2 stage whose status page the overview names (the checker's StatusRows.FILES). */
const rows = () => new Tree([[ROWS_PLAN, ROWS_FIXTURE_PLAN], [ROWS_STATE, ROWS_FIXTURE_STATE], [KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW], [README, ROWS_README]], 'koine');

/** The checker's message for a milestone note that its tasks do not give. */
const noteError = (t: Tree, id: string, note: string, expected: string) =>
  `${ROWS_STATE}:${t.line(ROWS_STATE, `| ${id} |`)}: the note of ${id} is '${note}', but its tasks give <name>；${expected}, the name naming no queue position or task count ${ROWS_RULE}`;

/** The checker's message for a 下一步 item that is not of the rule's shape. */
const shapeError = (path: string, line: number, place: number) =>
  `${path}:${line}: 下一步 item ${place} is not n. \`<Task ID>\`（<tags>）：<criteria>；剩余预算 <size>，<cap>，用 <n>。 ${ROWS_RULE}`;

describe('StatusRows', () => {
  // D2 of koine/0.2/G01/T00: no queue position in a task row's note; a milestone row's work state, result and note as
  // its tasks give them.

  it('fixture is valid', () => {
    expect(rows().errors()).toEqual([]);
  });

  it('only current pages outside the transition constant are checked', () => {
    const t = rows();
    t.replace(ROWS_STATE, '| 开工；判据未勾选；', '| 队列第 5 位；判据未勾选；');
    expect(t.errors()).toHaveLength(1);
    // A page of the transition constant is not reported until its batch removes it (koine/0.2/G01/T00 D5).
    UNREWRITTEN_STATUS_PAGES.add(ROWS_STATE);
    try {
      expect(t.errors()).toEqual([]);
    } finally {
      UNREWRITTEN_STATUS_PAGES.delete(ROWS_STATE);
    }
    // Nor is a page the overview does not name: a closed stage, or a root without the overview.
    t.replace(README, '[koine 0.2 状态](projects/koine-0.2.md)', '[koine 0.1 状态](projects/koine-0.1.md)');
    expect(t.errors()).toEqual([]);
    t.remove(README);
    expect(t.errors()).toEqual([]);
  });

  it('the constant lists the pages not yet rewritten', () => {
    // Batches 2-4 of koine/0.2/G01/T00 rewrote kalyx 0.2, kosmo 0.1 and kyto 0.1 and removed them; koine/0.2/C00/T00
    // split and rewrote krepi 0.1 and removed it, the last page (its D3).
    expect([...UNREWRITTEN_STATUS_PAGES]).toEqual([]);
  });

  it('a task note names no queue position', () => {
    for (const [note, position] of [['队列第 5 位', '第 5 位'], ['推进队列第 5–7、11 位', '第 5–7、11 位'], ['第 24–36、41 位已关闭', '第 24–36、41 位']]) {
      const t = rows();
      t.replace(ROWS_STATE, '| 开工；判据未勾选；', `| ${note}；判据未勾选；`);
      expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, '| koine/0.2/A00/T01 |')}: the note of koine/0.2/A00/T01 names the queue position '${position}'; `
        + 'the progress queue alone orders the tasks (TS-17, docs/governance/metadata.md#计划与状态页的表)']);
    }
    // A batch or an ordinal of something else is not a position.
    const t = rows();
    t.replace(ROWS_STATE, '| 开工；判据未勾选；', '| 开工；第 2 批；负责人第 118 项；判据未勾选；');
    expect(t.errors()).toEqual([]);
  });

  it('the milestone work state is derived', () => {
    const t = rows();
    t.replace(ROWS_STATE, '| koine/0.2/A00 | IN PROGRESS |', '| koine/0.2/A00 | PLANNED |');
    expect(t.errors()).toEqual([`${ROWS_STATE}:6: koine/0.2/A00 is PLANNED NOT RUN, but its tasks give IN PROGRESS NOT RUN ${ROWS_RULE}`]);
  });

  it('every task planned or complete', () => {
    const t = rows();
    t.replace(ROWS_STATE, '| koine/0.2/G00 | COMPLETE | PASS |', '| koine/0.2/G00 | IN PROGRESS | NOT RUN |');
    expect(t.errors()).toEqual([`${ROWS_STATE}:5: koine/0.2/G00 is IN PROGRESS NOT RUN, but its tasks give COMPLETE PASS ${ROWS_RULE}`]);
    t.replace(ROWS_STATE, '| koine/0.2/G00 | IN PROGRESS | NOT RUN |', '| koine/0.2/G00 | COMPLETE | PASS |');
    t.replace(ROWS_STATE, '| koine/0.2/C00 | PLANNED |', '| koine/0.2/C00 | IN PROGRESS |');
    expect(t.errors()).toEqual([`${ROWS_STATE}:7: koine/0.2/C00 is IN PROGRESS NOT RUN, but its tasks give PLANNED NOT RUN ${ROWS_RULE}`]);
  });

  it('a task without a status row is planned', () => {
    // C00/T00 has no status row: C00 is PLANNED; were it IN PROGRESS, the row would say so.
    const t = rows();
    expect(t.errors()).toEqual([]);
    t.replace(ROWS_STATE, '| koine/0.2/A00/T01 | IN PROGRESS | NOT RUN | 开工；判据未勾选；预算 M，≤2 批，用 0 |\n', '');
    t.replace(ROWS_STATE, '| 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |', '| 门；2 个任务；T00 COMPLETE |');
    expect(t.errors()).toEqual([]);
  });

  it('the result is derived', () => {
    // QUALIFIED when a task is QUALIFIED and none FAILED; NOT RUN until every task is COMPLETE.
    const t = rows();
    t.replace(ROWS_STATE, '| koine/0.2/G00/T01 | COMPLETE | PASS |', '| koine/0.2/G00/T01 | COMPLETE | QUALIFIED |');
    expect(t.errors()).toEqual([`${ROWS_STATE}:5: koine/0.2/G00 is COMPLETE PASS, but its tasks give COMPLETE QUALIFIED ${ROWS_RULE}`]);
    t.replace(ROWS_STATE, '| koine/0.2/G00 | COMPLETE | PASS |', '| koine/0.2/G00 | COMPLETE | QUALIFIED |');
    expect(t.errors()).toEqual([]);
    t.replace(ROWS_STATE, '| koine/0.2/A00 | IN PROGRESS | NOT RUN |', '| koine/0.2/A00 | IN PROGRESS | PASS |');
    expect(t.errors()).toEqual([`${ROWS_STATE}:6: koine/0.2/A00 is IN PROGRESS PASS, but its tasks give IN PROGRESS NOT RUN ${ROWS_RULE}`]);
  });

  it('the note writes the tasks of each state', () => {
    // Sets are compared: a run, single tasks and mixed writing name the same tasks.
    for (const tasks of ['T00、T01、T02', 'T00、T01–T02', 'T02、T00、T01']) {
      const t = rows();
      t.replace(ROWS_STATE, '；T00–T02 COMPLETE |', `；${tasks} COMPLETE |`);
      expect(t.errors()).toEqual([]);
    }
    const given = '2 个任务；T00 COMPLETE；T01 IN PROGRESS';
    for (const note of [
      '门；2 个任务；T00 COMPLETE；T01 已开工', '门；3 个任务；T00 COMPLETE；T01 IN PROGRESS', '门；2 个任务；T00 COMPLETE',
      '门；2 个任务；T01 IN PROGRESS；T00 COMPLETE', '门；2 个任务；T00 COMPLETE；T01 IN PROGRESS；T01 IN PROGRESS',
      '门；2 个任务；T00 COMPLETE；T01 IN PROGRESS；T02 PLANNED', '门；2 个任务（T01 由计划变更新建）；T00 COMPLETE；T01 IN PROGRESS',
      '门；队列第 2、5 位；2 个任务；T00 COMPLETE；T01 IN PROGRESS', '门（队列第 2 位）；2 个任务；T00 COMPLETE；T01 IN PROGRESS',
      '2 个任务；T00 COMPLETE；T01 IN PROGRESS', '门，2 个任务；T00 COMPLETE；T01 IN PROGRESS', '门；2 个任务；T01–T00 COMPLETE；T01 IN PROGRESS',
    ]) {
      const t = rows();
      t.replace(ROWS_STATE, '| 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |', `| ${note} |`);
      expect(t.errors(), note).toEqual([noteError(t, 'koine/0.2/A00', note, given)]);
    }
  });

  it('the name may be the whole outcome', () => {
    // The name is the stage plan's 成果, usually the part before its first colon; the check does not read its text, so a
    // whole 成果 with ； passes (kosmo/0.1/F00 keeps its own), and it still names no queue position.
    const t = rows();
    const note = '门：CI；抽取器；比较；2 个任务；T00 COMPLETE；T01 IN PROGRESS';
    t.replace(ROWS_STATE, '| 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |', `| ${note} |`);
    expect(t.errors()).toEqual([]);
    const bad = '门：CI；队列第 2 位；2 个任务；T00 COMPLETE；T01 IN PROGRESS';
    t.replace(ROWS_STATE, `| ${note} |`, `| ${bad} |`);
    expect(t.errors()).toEqual([noteError(t, 'koine/0.2/A00', bad, '2 个任务；T00 COMPLETE；T01 IN PROGRESS')]);
  });

  it('runs of three and blocked tasks', () => {
    // Five G00 tasks: T00 COMPLETE, T01 IN PROGRESS, T02–T04 BLOCKED; the rule writes the run, a mixed writing of the same
    // set passes (the check compares sets), and the derived note names BLOCKED after IN PROGRESS.
    const t = rows();
    const t02 = '| koine/0.2/G00/T02 | 引文 ADR | — | D1：ADR | — | M |\n';
    t.replace(ROWS_PLAN, t02, `${t02}| koine/0.2/G00/T03 | 读法 ADR | — | D1：ADR | — | M |\n| koine/0.2/G00/T04 | 线数 ADR | — | D1：ADR | — | M |\n`);
    t.replace(ROWS_PLAN, '| 6 | `koine/0.2/C00/T00` | 拆分 |\n', '| 6 | `koine/0.2/C00/T00` | 拆分 |\n| 7 | `koine/0.2/G00/T03` | 读法 ADR |\n| 8 | `koine/0.2/G00/T04` | 线数 ADR |\n');
    t.replace(ROWS_STATE, '| koine/0.2/G00/T01 | COMPLETE | PASS | D1 勾选 |\n', '| koine/0.2/G00/T01 | IN PROGRESS | NOT RUN | 批 1 |\n');
    t.replace(ROWS_STATE, '| koine/0.2/G00/T02 | COMPLETE | PASS | D1 勾选 |\n',
      '| koine/0.2/G00/T02 | BLOCKED | NOT RUN | 停在批 1 |\n| koine/0.2/G00/T03 | BLOCKED | NOT RUN | 停 |\n| koine/0.2/G00/T04 | BLOCKED | NOT RUN | 停 |\n');
    const expected = '5 个任务；T00 COMPLETE；T01 IN PROGRESS；T02–T04 BLOCKED';
    t.replace(ROWS_STATE, '| koine/0.2/G00 | COMPLETE | PASS | 复核与写法（决策）；3 个任务；T00–T02 COMPLETE |', `| koine/0.2/G00 | IN PROGRESS | NOT RUN | 复核与写法（决策）；${expected} |`);
    expect(t.errors()).toEqual([]);
    t.replace(ROWS_STATE, '；T02–T04 BLOCKED |', '；T02、T03–T04 BLOCKED |');
    expect(t.errors()).toEqual([]);
    t.replace(ROWS_STATE, '；T01 IN PROGRESS；T02、T03–T04 BLOCKED |', '；T01 IN PROGRESS；T02、T03 BLOCKED |');
    const note = '复核与写法（决策）；5 个任务；T00 COMPLETE；T01 IN PROGRESS；T02、T03 BLOCKED';
    expect(t.errors()).toEqual([noteError(t, 'koine/0.2/G00', note, expected)]);
  });

  it('note task text writes runs of three', () => {
    expect(noteTaskText([0, 1])).toBe('T00、T01');
    expect(noteTaskText([0, 1, 2, 4])).toBe('T00–T02、T04');
    expect(noteTaskText([0, 2, 3, 4, 7, 8])).toBe('T00、T02–T04、T07、T08');
  });
});

describe('PerformanceMilestone', () => {
  // A P milestone whose tasks are all COMPLETE and one FAILED is COMPLETE FAILED, as its rejected task is (the exception
  // of the COMPLETE rule reads for the milestone as for the task); in other streams both are reported.
  const PLAN_TEXT = [
    '# kosmo 0.2', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| kosmo/0.2/P00 | 性能实验 | 本节任务全部 COMPLETE |', '',
    '### kosmo/0.2/P00 性能实验', '',
    '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
    '| kosmo/0.2/P00/T00 | 实验甲 | — | D1：测量 | — | S |', '| kosmo/0.2/P00/T01 | 实验乙 | — | D1：测量 | — | S |', '',
    '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', '| 1 | `kosmo/0.2/P00/T00` | 实验甲 |', '| 2 | `kosmo/0.2/P00/T01` | 实验乙 |', '',
  ].join('\n');
  const STATE_TEXT = [
    '# kosmo 0.2 状态', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
    '| kosmo/0.2/P00 | COMPLETE | FAILED | 性能实验；2 个任务；T00、T01 COMPLETE |', '| kosmo/0.2/P00/T00 | COMPLETE | PASS | D1 勾选 |',
    '| kosmo/0.2/P00/T01 | COMPLETE | FAILED | 候选被否决 |', '',
  ].join('\n');

  it('failed milestone', () => {
    const t = new Tree([['plans/kosmo-0.2.md', PLAN_TEXT], ['progress/projects/kosmo-0.2.md', STATE_TEXT],
      [KOSMO_OVERVIEW, `# kosmo\n\n链深上限为 ${KOSMO_DEPTH_LIMIT}。\n${depthTable(KOSMO_DEPTH_LIMIT)}`], [README, `# 进度总览\n\n${README_TABLE}${KOSMO_ROW}`]], 'kosmo');
    expect(t.errors()).toEqual([]);
    t.replace('progress/projects/kosmo-0.2.md', '| kosmo/0.2/P00 | COMPLETE | FAILED |', '| kosmo/0.2/P00 | COMPLETE | PASS |');
    expect(t.errors()).toEqual([`progress/projects/kosmo-0.2.md:5: kosmo/0.2/P00 is COMPLETE PASS, but its tasks give COMPLETE FAILED ${ROWS_RULE}`]);
    // The exception is the performance stream's: an F milestone and task COMPLETE / FAILED are still reported.
    for (const path of ['plans/kosmo-0.2.md', 'progress/projects/kosmo-0.2.md']) t.write(path, t.text(path).replaceAll('kosmo/0.2/P00', 'kosmo/0.2/F00'));
    t.replace('progress/projects/kosmo-0.2.md', '| kosmo/0.2/F00 | COMPLETE | PASS |', '| kosmo/0.2/F00 | COMPLETE | FAILED |');
    expect(t.errors()).toEqual(['kosmo/0.2/F00: COMPLETE without a scoped passing result', 'kosmo/0.2/F00/T01: COMPLETE without a scoped passing result']);
  });
});

describe('NextSteps', () => {
  // D3 of koine/0.2/G01/T00: the shape and number of the items of 下一步.
  const ITEM = '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 批，用 0。';

  it('fixture is valid', () => {
    expect(rows().errors()).toEqual([]);
  });

  it('items may leave out the tags and name criteria keys', () => {
    const t = rows();
    t.replace(ROWS_STATE, '`koine/0.2/A00/T01`（活动，已开工）：批 1，D1；', '`koine/0.2/A00/T01`：D1–D3、D5；');
    expect(t.errors()).toEqual([]);
    t.replace(ROWS_STATE, '`koine/0.2/A00/T01`：D1–D3、D5；', '`koine/0.2/A00/T01`（纯等待负责人决定）：批 2，D4；');
    expect(t.errors()).toEqual([]);
  });

  it('an item may check no criterion', () => {
    // ADR-0080 decision 29 (0.3's DD-183): a batch that checks no criterion writes "批 n，不勾判据".
    const t = rows();
    t.replace(ROWS_STATE, '`koine/0.2/A00/T01`（活动，已开工）：批 1，D1；', '`koine/0.2/A00/T01`（活动，已开工）：批 2，不勾判据；');
    expect(t.errors()).toEqual([]);
    t.replace(ROWS_STATE, '：批 2，不勾判据；', '：不勾判据；');
    expect(t.errors()).toEqual([shapeError(ROWS_STATE, t.line(ROWS_STATE, '1. '), 1)]);
  });

  it('a section without items or an introduction', () => {
    const t = rows();
    t.replace(ROWS_STATE, '按 [推进队列](../../plans/koine-0.2.md#推进队列) 与 TS-17 投影，活动位是前 3 个可执行条目；P0 不是任务。\n\n', '');
    expect(t.errors()).toEqual([]);
    const page = t.text(ROWS_STATE);
    t.write(ROWS_STATE, `${page.slice(0, page.indexOf('\n1. '))}\n`);
    expect(t.errors()).toEqual([]);
  });

  it('the introduction is one sentence', () => {
    const t = rows();
    t.replace(ROWS_STATE, '可执行条目；P0 不是任务。', '可执行条目。P0 不是任务。');
    expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, '## 下一步')}: the introduction of 下一步 has 2 sentences; it is at most one sentence of projection, `
      + `the rest belongs in the history records or the plans ${ROWS_RULE}`]);
  });

  it('the introduction is one paragraph', () => {
    for (const added of ['\n负责人另行指定的经过见历史记录', '- 负责人另行指定的经过见历史记录']) {
      const t = rows();
      t.replace(ROWS_STATE, '；P0 不是任务。\n', `；P0 不是任务。\n${added}\n`);
      expect(t.errors()).toContain(`${ROWS_STATE}:${t.line(ROWS_STATE, added.trim())}: 下一步 has more than one paragraph before its list; `
        + `the introduction is at most one sentence of projection ${ROWS_RULE}`);
    }
  });

  it('nothing after the list', () => {
    const t = rows();
    const page = t.text(ROWS_STATE);
    const after = '活动位只有上列两项。';
    t.write(ROWS_STATE, `${page}\n${after}\n`);
    expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, after)}: 下一步 has text after or between its items; each item is one line and the list ends the section ${ROWS_RULE}`]);
    const between = '   开工前先写开工记录。';
    t.write(ROWS_STATE, page.replace('，用 0。\n2.', `，用 0。\n${between}\n2.`));
    expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, between)}: 下一步 has text after or between its items; each item is one line and the list ends the section ${ROWS_RULE}`]);
  });

  it('the shape of an item', () => {
    for (const written of [
      '1. `koine/0.2/A00/T01`（活动，已开工）：批 1（抽取器的读法），D1；剩余预算 M，≤2 批，用 0。',
      '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；预算 M，≤2 批，用 0 个。',
      '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 ≤2 PR。',
      '1. `koine/0.2/A00/T01`（活动，已开工）：批 1 → D1；剩余预算 M，≤2 批，用 0。',
      '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1 的 N5 部分；剩余预算 M，≤2 批，用 0。',
      '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 批，用 0。另见记录。',
    ]) {
      const t = rows();
      t.replace(ROWS_STATE, ITEM, written);
      expect(t.errors(), written).toEqual([shapeError(ROWS_STATE, t.line(ROWS_STATE, '1. '), 1)]);
    }
  });

  it('a budget with two caps gives both uses', () => {
    // A budget of several caps (a kalyx task: PRs and full gate runs) gives the uses in the order of the caps.
    const written = '1. `koine/0.2/A00/T01`（活动，已开工）：批 4，D5、D6；剩余预算 L，≤5 PR、完整门 ≤1，用 4、0。';
    const t = rows();
    t.replace(ROWS_STATE, ITEM, written);
    expect(t.errors()).toEqual([]);
    for (const wrong of ['用 4、。', '用 4，0。', '用 4、0 个。', '用 4/0。', '用 、0。']) {
      const u = rows();
      u.replace(ROWS_STATE, ITEM, written.replace('用 4、0。', wrong));
      expect(u.errors(), wrong).toEqual([shapeError(ROWS_STATE, u.line(ROWS_STATE, '1. '), 1)]);
    }
  });

  it('tags numbers and tasks', () => {
    const t = rows();
    t.replace(ROWS_STATE, '（活动，已开工）', '（活动，IN PROGRESS）');
    expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, '1. ')}: 下一步 item 1 has the tag 'IN PROGRESS'; the tags are `
      + `活动、已开工、未开工、可执行、不在活动位、纯等待负责人决定、决定后收尾 ${ROWS_RULE}`]);
    t.replace(ROWS_STATE, '（活动，IN PROGRESS）', '（活动，已开工）');
    t.replace(ROWS_STATE, '\n2. `koine/0.2/C00/T00`', '\n3. `koine/0.2/C00/T00`');
    expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, '3. ')}: 下一步 item 2 is numbered 3`]);
    t.replace(ROWS_STATE, '\n3. `koine/0.2/C00/T00`', '\n2. `koine/0.2/C00`');
    expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, '2. ')}: 下一步 item 2 names koine/0.2/C00, not a koine task`]);
  });

  it('at most five items', () => {
    // kosmo lists at most five items, without lines.
    const t = rows();
    const items = Array.from({ length: 6 }, (_, i) => `${i + 1}. \`kosmo/0.2/P00/T0${(i + 1) % 2}\`（活动）：D1；剩余预算 S，1 PR，用 0。\n`).join('');
    t.write('plans/kosmo-0.2.md', [
      '# kosmo 0.2', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| kosmo/0.2/P00 | 性能实验 | 本节任务全部 COMPLETE |', '',
      '### kosmo/0.2/P00 性能实验', '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      '| kosmo/0.2/P00/T00 | 实验甲 | — | D1：测量 | — | S |', '| kosmo/0.2/P00/T01 | 实验乙 | — | D1：测量 | — | S |', '',
      '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', '| 1 | `kosmo/0.2/P00/T00` | 实验甲 |', '| 2 | `kosmo/0.2/P00/T01` | 实验乙 |', '',
    ].join('\n'));
    t.write('progress/projects/kosmo-0.2.md', `${[
      '# kosmo 0.2 状态', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
      '| kosmo/0.2/P00 | COMPLETE | FAILED | 性能实验；2 个任务；T00、T01 COMPLETE |', '| kosmo/0.2/P00/T00 | COMPLETE | PASS | D1 勾选 |',
      '| kosmo/0.2/P00/T01 | COMPLETE | FAILED | 候选被否决 |', '',
    ].join('\n')}\n## 下一步\n\n${items}`);
    t.write(KOSMO_OVERVIEW, `# kosmo\n\n链深上限为 ${KOSMO_DEPTH_LIMIT}。\n${depthTable(KOSMO_DEPTH_LIMIT)}`);
    t.replace(README, '| casξ · koine |', `${KOSMO_ROW}| casξ · koine |`);
    expect(t.errors('kosmo')).toEqual(['progress/projects/kosmo-0.2.md:9: 下一步 has 6 items, limit 5 (TS-17)']);
  });
});

// DD-190 of koine/0.3/A04/T00 (ADR-0079 decisions 2 and 3): 下一步 lists at most N + 2 items, N being the one row of the
// `## 活动位数` table of the page (T54), else 3; no tag names a line; 纯等待负责人决定 and 决定后收尾 are koine's; other
// projects may list the runnable items next after the active slots, tagged 可执行，不在活动位.

/** A `## 活动位数` section of one row (T54), placed before `## 下一步`. */
const slotsSection = (count: string | number, decision = '—') => `## 活动位数\n\n| 活动位数 | 决定 | 日期 |\n| --- | --- | --- |\n| ${count} | ${decision} | 2026-12-04 |\n\n`;

/**
 * A stage plan and a current status page of `project` 0.2: one milestone of `count` PLANNED tasks queued in order, the
 * 下一步 items as [task number, tags], and `slots` (a `## 活动位数` section or nothing) before 下一步.
 */
function stagePages(project: string, stream: string, count: number, items: [number, string][], slots = ''): [string, string] {
  const tasks = Array.from({ length: count }, (_, n) => `${project}/0.2/${stream}00/T${String(n).padStart(2, '0')}`);
  const plan = `# ${project} 0.2\n\n| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n| ${project}/0.2/${stream}00 | 成果 | 本节任务全部 COMPLETE |\n\n`
    + `### ${project}/0.2/${stream}00 成果\n\n`
    + '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n'
    + tasks.map(task => `| ${task} | 交付 | — | D1：交付 | — | S |\n`).join('')
    + '\n## 推进队列\n\n| 位次 | Task ID | 目标 |\n| --- | --- | --- |\n'
    + tasks.map((task, i) => `| ${i + 1} | \`${task}\` | 目标 |\n`).join('');
  const state = `# ${project} 0.2 状态\n\n${STATUS_HEADER}| ${project}/0.2/${stream}00 | PLANNED | NOT RUN | 成果；${count} 个任务 |\n`
    + tasks.map(task => `| ${task} | PLANNED | NOT RUN | 未开工 |\n`).join('') + `\n${slots}`
    + '## 下一步\n\n按推进队列投影（TS-17）。\n\n'
    + items.map(([n, tags], i) => `${i + 1}. \`${tasks[n]}\`（${tags}）：本批判据待开工记录；剩余预算 S，1 PR，用 0。\n`).join('');
  return [plan, state];
}

const KOSMO_02 = 'progress/projects/kosmo-0.2.md';
const KYTO_02 = 'progress/projects/kyto-0.2.md';

describe('ActiveSlotCount', () => {
  // DD-190 of koine/0.3/A04/T00: the number of items of 下一步 by the page's 活动位数, and its tags without lines.

  /** Give the koine fixture page `count` 下一步 items (its six tasks in turn) and `slots` before 下一步. */
  function koineItems(t: Tree, count: number, tags = '活动，未开工', slots = ''): void {
    const page = t.text(ROWS_STATE);
    const tasks = ['koine/0.2/G00/T00', 'koine/0.2/A00/T00', 'koine/0.2/G00/T01', 'koine/0.2/G00/T02', 'koine/0.2/A00/T01', 'koine/0.2/C00/T00'];
    const items = Array.from({ length: count }, (_, i) => `${i + 1}. \`${tasks[i % 6]}\`（${tags}）：本批判据待开工记录；剩余预算 M，≤2 批，用 0。\n`).join('');
    const head = page.slice(0, page.indexOf(page.includes('## 活动位数') ? '## 活动位数' : '## 下一步'));
    t.write(ROWS_STATE, head + slots + page.slice(page.indexOf('## 下一步'), page.indexOf('\n1. ') + 1) + items);
  }

  /** The errors of a current `project` 0.2 page (stagePages) named by the overview. */
  function other(t: Tree, project: ProjectId, stream: string, overview: string, count: number, items: [number, string][], slots = ''): string[] {
    const [plan, state] = stagePages(project, stream, count, items, slots);
    t.write(`plans/${project}-0.2.md`, plan);
    t.write(`progress/projects/${project}-0.2.md`, state);
    t.write(`plans/${project}.md`, overview);
    t.replace(README, '| casξ · koine |', `| casξ · ${project} | IN PROGRESS | [${project} 0.2 状态](projects/${project}-0.2.md) |\n| casξ · koine |`);
    return t.errors(project);
  }
  const kosmo = (t: Tree, count: number, items: [number, string][], slots = '') => other(t, 'kosmo', 'F', `# kosmo\n\n链深上限为 ${KOSMO_DEPTH_LIMIT}。\n${depthTable(KOSMO_DEPTH_LIMIT)}`, count, items, slots);
  const kyto = (t: Tree, count: number, items: [number, string][], slots = '') => other(t, 'kyto', 'E', KYTO_FIXTURE_OVERVIEW, count, items, slots);

  it('without the section three slots and two more', () => {
    // koine lists its items without lines: at most 3 + 2 without `## 活动位数`.
    const t = rows();
    koineItems(t, 5);
    expect(t.errors()).toEqual([]);
    koineItems(t, 6);
    expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, '## 下一步')}: 下一步 has 6 items, limit 5 (TS-17)`]);
  });

  it('the section gives the number of slots', () => {
    // koine 0.3 writes 4 (ADR-0079 decision 14): six items; the owner may set any positive number.
    for (const [count, listed] of [[4, 6], [1, 3], [6, 8]]) {
      const t = rows();
      koineItems(t, listed, undefined, slotsSection(count));
      expect(t.errors()).toEqual([]);
      koineItems(t, listed + 1, undefined, slotsSection(count, 'OD-D999'));
      expect(t.errors()).toEqual([`${ROWS_STATE}:${t.line(ROWS_STATE, '## 下一步')}: 下一步 has ${listed + 1} items, limit ${listed} (TS-17)`]);
    }
  });

  it('a section without one row of a positive integer', () => {
    const written = slotsSection(4);
    for (const wrong of [
      written.replace('| 4 |', '| 0 |'), written.replace('| 4 |', '| 四 |'), written.replace('| 4 |', '| 4（OD-D999） |'),
      written.replace('2026-12-04 |\n', '2026-12-04 |\n| 5 | — | 2026-12-05 |\n'), written.replace('| 活动位数 | 决定 | 日期 |', '| 活动位数 | 日期 |'),
      '## 活动位数\n\n4\n\n',
    ]) {
      const t = rows();
      koineItems(t, 6, undefined, wrong);
      expect(t.errors(), wrong).toEqual([
        `${ROWS_STATE}:${t.line(ROWS_STATE, '## 活动位数')}: 活动位数 is not one row of a 活动位数|决定|日期 table whose first cell is a positive integer; 3 is taken `
          + '(docs/governance/metadata.md#t54-状态页活动位数)',
        `${ROWS_STATE}:${t.line(ROWS_STATE, '## 下一步')}: 下一步 has 6 items, limit 5 (TS-17)`,
      ]);
    }
  });

  it('no tag names a line', () => {
    for (const tags of ['A 线，活动，已开工', '数据线，活动，未开工', '灵活线，活动，未开工', 'G/C 线，纯等待负责人决定']) {
      const t = rows();
      koineItems(t, 2, tags);
      const line = tags.split('，')[0];
      expect(t.errors()).toEqual([1, 2].map(place => `${ROWS_STATE}:${t.line(ROWS_STATE, `${place}. `)}: 下一步 item ${place} has the tag '${line}'; `
        + `the tags are 活动、已开工、未开工、可执行、不在活动位、纯等待负责人决定、决定后收尾 ${ROWS_RULE}`));
    }
  });

  it('items outside the active slots', () => {
    // Other projects may list the two runnable items next after the slots (ADR-0079 decision 3, kosmo's reply).
    const items: [number, string][] = [[0, '活动，已开工'], [1, '活动，未开工'], [2, '活动，未开工'], [3, '可执行，不在活动位'], [4, '可执行，不在活动位']];
    const t = rows();
    expect(kosmo(t, 6, items)).toEqual([]);
    const errors = kosmo(t, 6, [...items, [5, '可执行，不在活动位']]);
    expect(errors).toEqual([`${KOSMO_02}:${t.line(KOSMO_02, '## 下一步')}: 下一步 has 6 items, limit 5 (TS-17)`]);
  });

  it('the waiting tags are koine s', () => {
    // In kosmo a task waiting on the owner holds its slot, tagged 活动，已开工; its status row says what it waits for.
    for (const tag of ['纯等待负责人决定', '决定后收尾']) {
      const t = rows();
      expect(kosmo(t, 3, [[0, tag], [1, '活动，未开工'], [2, '活动，未开工']])).toEqual([
        `${KOSMO_02}:${t.line(KOSMO_02, '1. ')}: 下一步 item 1 has the tag '${tag}', which marks the decision task koine passes over; a kosmo task waiting on `
          + `the owner holds its slot, tagged 活动，已开工, and its status row says what it waits for ${ROWS_RULE}`,
      ]);
      const u = rows();
      koineItems(u, 2, tag);
      expect(u.errors()).toEqual([]);
    }
  });

  it('a kyto page with the section', () => {
    const items: [number, string][] = [...[0, 1, 2, 3].map((n): [number, string] => [n, '活动，未开工']), [4, '可执行，不在活动位'], [5, '可执行，不在活动位']];
    expect(kyto(rows(), 6, items, slotsSection(4, 'OD-M99'))).toEqual([]);
    const t = rows();
    expect(kyto(t, 6, items)).toEqual([`${KYTO_02}:${t.line(KYTO_02, '## 下一步')}: 下一步 has 6 items, limit 5 (TS-17)`]);
  });
});

describe('SplitStages', () => {
  // ADR-0066 decisions 2–5 (DD-176 of koine/0.2/A01/T02): the krepi stage split by milestone, the overview naming its
  // index status page; its other cases are in tests/stages/stages.test.ts.
  const split = () => new Tree([
    [PLAN, SPLIT_FIXTURE_PLAN], [SPLIT_PLAN_F00, SPLIT_FIXTURE_PLAN_F00], [SPLIT_PLAN_V00, SPLIT_FIXTURE_PLAN_V00], [STATE, SPLIT_FIXTURE_STATE],
    [SPLIT_STATE_F00, SPLIT_FIXTURE_STATE_F00], [SPLIT_STATE_V00, SPLIT_FIXTURE_STATE_V00], [OVERVIEW, FIXTURE_OVERVIEW], [MIGRATION, FIXTURE_MIGRATION],
    [README, SPLIT_README],
  ], 'krepi');

  it('status rows on milestone pages are checked', () => {
    const t = split();
    t.replace(SPLIT_STATE_F00, '| 开工 |', '| 队列第 1 位 |');
    expect(t.errors()).toEqual([`${SPLIT_STATE_F00}:7: the note of krepi/0.1/F00/T00 names the queue position '第 1 位'; the progress queue alone orders the tasks `
      + '(TS-17, docs/governance/metadata.md#计划与状态页的表)']);
    // The milestone row on the index page is derived from the task rows on the milestone page.
    t.replace(SPLIT_STATE_F00, '| IN PROGRESS | NOT RUN | 队列第 1 位 |', '| COMPLETE | PASS | D1 勾选 |');
    t.assertError(`${STATE}:5: the note of krepi/0.1/F00 is`);
  });
});
