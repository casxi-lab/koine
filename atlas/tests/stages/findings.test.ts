// The findings register of a status page and the reserved tasks it makes runnable (extractor/sources/stage-pages.ts;
// koine/0.3/A01/T01 batch 2): the checker's KoineFindings and KrepiFindings of scripts/test_krepi_stages.py, by name,
// on the same fixtures (S1–S12 of docs/proposals/koine-context-ownership.md). The pages are not current (no overview),
// so only the register and the reserved tasks are checked. Where the checker patched LEGACY_FINDING_HEADER for a case,
// the case puts the fixture page in the constant and takes it out after. Besides the ported cases, 0.2's DD-151: the
// state of an entry against its table is judged in a whole run of the extractor, once (tests/stages/bundle.test.ts).

import { describe, expect, it } from 'vitest';
import { entryDate, LEGACY_FINDING_HEADER, SEVERITY_FROM } from '../../extractor/sources/stage-pages.ts';
import {
  FIXTURE_MIGRATION, FIXTURE_OVERVIEW, FIXTURE_PLAN, FIXTURE_STATE, KOINE_FIXTURE_OVERVIEW, KOINE_FIXTURE_PLAN, KOINE_FIXTURE_STATE, KOINE_OVERVIEW,
  KOINE_PLAN, KOINE_STATE, MIGRATION, OVERVIEW, PLAN, STATE,
} from './fixture.ts';
import { Tree } from './tree.ts';

const NEW_HEADER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const OLD_HEADER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |\n| --- | --- | --- | --- | --- | --- |\n';

/** A findings register row; assignee null leaves out the 承接任务 cell (the columns before ADR-0056). */
function finding(number: string, o: { status?: string; assignee?: string | null; text?: string; owner?: string; date?: string } = {}): string {
  const { status = 'OPEN', assignee = '—', text = '发现', owner = '建议', date = '2026-11-20' } = o;
  return `| ${[number, date, status, '开工', text, owner, ...(assignee === null ? [] : [assignee])].join(' | ')} |\n`;
}

/** A `## 发现登记` section with its `### 已处置` table. */
function register(rows: string[] = [], disposed: string[] = [], header = NEW_HEADER, disposedHeader?: string): string {
  return `\n## 发现登记\n\n${header}${rows.join('')}\n### 已处置\n\n${disposedHeader ?? header}${disposed.join('')}`;
}

/** A `## 下一步` section whose numbered items start with `tasks`. */
function nextSteps(...tasks: string[]): string {
  return `\n## 下一步\n\n${tasks.map((task, i) => `${i + 1}. \`${task}\`（活动）：本批判据 D1。\n`).join('')}`;
}

/** Run `fn` with `page` standing in for kalyx 0.1 in LEGACY_FINDING_HEADER. */
function legacy(page: string, fn: () => void): void {
  LEGACY_FINDING_HEADER.add(page);
  try {
    fn();
  } finally {
    LEGACY_FINDING_HEADER.delete(page);
  }
}

describe('KoineFindings', () => {
  // The 承接任务 column and the reserved task of a koine page (S1–S12, S7 as corrected by its review).
  // koine/0.1/A00/T01 is the reserved task where a case adds it.
  const koine = () => new Tree([[KOINE_PLAN, KOINE_FIXTURE_PLAN], [KOINE_STATE, KOINE_FIXTURE_STATE], [KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW]], 'koine');
  const page = (t: Tree, ...sections: string[]) => t.append(KOINE_STATE, sections.join(''));

  /** Add the reserved task koine/0.1/A00/T01 (its plan row, queue entry, SR rule and status row). */
  function reserve(t: Tree, state = 'PLANNED', deps = '—'): void {
    const row = '| koine/0.1/C00/T00 | 归档迁移 | `koine/0.1/G00/T00` | D1：迁移 | — | M |\n';
    t.replace(KOINE_PLAN, row, `${row}| koine/0.1/A00/T01 | 预留 | ${deps} | D1：条目 | — | L |\n`);
    t.replace(KOINE_PLAN, '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n', '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n| 4 | `koine/0.1/A00/T01` | 预留 |\n');
    t.replace(KOINE_PLAN, '## 推进队列\n', '**SR：预留任务的规则**（适用 `koine/0.1/A00/T01`）\n\n## 推进队列\n');
    const status = '| koine/0.1/A00/T00 | PLANNED | NOT RUN | 队列第 1 位 |\n';
    t.replace(KOINE_STATE, status, `${status}| koine/0.1/A00/T01 | ${state} | NOT RUN | 预留，已处置 0 项 |\n`);
  }

  /** reserve() as a migrated page writes it: the queue's 预留 column marks the task, the SR line states the rule only (koine/0.3/A02/T00 no 71). */
  function reserveByColumn(t: Tree): void {
    reserve(t);
    t.replace(KOINE_PLAN, '**SR：预留任务的规则**（适用 `koine/0.1/A00/T01`）', '**SR：预留任务的规则**：推进队列中“预留”一列写 `是` 的任务');
    t.replace(KOINE_PLAN, '| 位次 | Task ID | 目标 |\n| --- | --- | --- |\n| P0 | — | 立项 |\n| 1 | `koine/0.1/A00/T00` | CI |\n| 2 | `koine/0.1/G00/T00` | 类别与生命周期 |\n| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n| 4 | `koine/0.1/A00/T01` | 预留 |\n',
      '- P0：立项\n\n| 位次 | Task ID | 预留 | 目标 |\n| --- | --- | --- | --- |\n| 1 | `koine/0.1/A00/T00` | — | CI |\n| 2 | `koine/0.1/G00/T00` | — | 类别与生命周期 |\n| 3 | `koine/0.1/C00/T00` | — | 归档迁移 |\n| 4 | `koine/0.1/A00/T01` | 是 | 预留 |\n');
  }

  it('valid cells', () => {
    // S1: —, one task, several tasks and another project's task, in both tables.
    const t = koine();
    page(t, nextSteps('koine/0.1/A00/T00'), register(
      [finding('DD-01'), finding('DD-02', { assignee: '`koine/0.1/C00/T00`' }), finding('DD-03', { assignee: '`koine/0.1/G00/T00`、`krepi/0.1/F00/T02`' })],
      [finding('DD-04', { status: 'RESOLVED', assignee: '`koine/0.1/A00/T00`' }), finding('DD-05', { status: 'RESOLVED' })]));
    expect(t.errors()).toEqual([]);
  });

  it('pages outside the legacy list need the column', () => {
    // S2: koine 0.1 is not in LEGACY_FINDING_HEADER.
    const t = koine();
    page(t, register([finding('DD-01', { assignee: null })], [], OLD_HEADER));
    t.assertError('progress/projects/koine-0.1.md:12: the findings register lacks the 承接任务 column (ADR-0056)');
  });

  it('both tables have the same columns', () => {
    // S4
    const t = koine();
    page(t, register([finding('DD-01')], [finding('DD-02', { status: 'RESOLVED', assignee: null })], NEW_HEADER, OLD_HEADER));
    t.assertError('the disposed findings table has other columns than the first one');
  });

  it('other columns are rejected', () => {
    const t = koine();
    page(t, register([], [], '| 编号 | 日期 | 状态 | 发现 |\n| --- | --- | --- | --- |\n'));
    t.assertError('the findings register has the columns 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务');
  });

  it('cell format', () => {
    // S5: spaces, bare IDs, other separators, — with IDs, an empty cell; S6: a milestone and a range.
    for (const [cell, repr] of [
      ['`koine/0.1/C00/T00`、 `koine/0.1/G00/T00`', "'`koine/0.1/C00/T00`、 `koine/0.1/G00/T00`'"], ['koine/0.1/C00/T00', "'koine/0.1/C00/T00'"],
      ['`koine/0.1/C00/T00`,`koine/0.1/G00/T00`', "'`koine/0.1/C00/T00`,`koine/0.1/G00/T00`'"], ['—、`koine/0.1/C00/T00`', "'—、`koine/0.1/C00/T00`'"],
      ['', "''"], ['`koine/0.1/C00`', "'`koine/0.1/C00`'"], ['`koine/0.1/C00/T00`–`T01`', "'`koine/0.1/C00/T00`–`T01`'"],
      ['`koine/0.1/C00/T00` 等', "'`koine/0.1/C00/T00` 等'"],
    ]) {
      const t = koine();
      page(t, register([finding('DD-01', { assignee: cell })]));
      t.assertError(`承接任务 of DD-01 is — or backticked task IDs separated by 、, not ${repr}`);
    }
  });

  it('cell tasks are defined', () => {
    // S6: an undefined task, a cancelled task and a task named twice.
    const t = koine();
    t.replace(KOINE_PLAN, '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n', '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n\n## 取消的任务\n\n| 取消的 ID | 取消日期 | 原范围 | 继任 |\n'
      + '| --- | --- | --- | --- |\n| koine/0.1/C00/T05 | 2026-11-18 | 旧迁移 | `koine/0.1/C00/T00` |\n');
    page(t, register([finding('DD-01', { assignee: '`koine/0.1/C00/T09`' }), finding('DD-02', { assignee: '`koine/0.1/C00/T05`' }),
      finding('DD-03', { assignee: '`koine/0.1/C00/T00`、`koine/0.1/C00/T00`' })]));
    for (const fragment of ['承接任务 of DD-01 names the undefined task koine/0.1/C00/T09', '承接任务 of DD-02 names the cancelled task koine/0.1/C00/T05',
      '承接任务 of DD-03 names koine/0.1/C00/T00 twice']) {
      t.assertError(fragment);
    }
  });

  it('runnable reserved task takes the active slot', () => {
    // S7, koine: an OPEN finding names the reserved task and its dependencies are COMPLETE.
    const t = koine();
    reserve(t);
    page(t, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { assignee: '`koine/0.1/A00/T01`' })]));
    t.assertError('reserved task koine/0.1/A00/T01 is runnable');
    const listed = koine();
    reserve(listed);
    page(listed, nextSteps('koine/0.1/A00/T01', 'koine/0.1/G00/T00'), register([finding('DD-01', { assignee: '`koine/0.1/A00/T01`' })]));
    expect(listed.errors()).toEqual([]);
  });

  it('reserved task waiting on a dependency is not listed', () => {
    // S7, koine: the dependency koine/0.1/G00/T00 is not COMPLETE.
    const t = koine();
    reserve(t, 'PLANNED', '`koine/0.1/G00/T00`');
    page(t, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { assignee: '`koine/0.1/A00/T01`' })]));
    expect(t.errors()).toEqual([]);
  });

  it('idle reserved task is not listed', () => {
    // S8: no OPEN finding names it, yet 下一步 starts an item with it.
    const t = koine();
    reserve(t);
    page(t, nextSteps('koine/0.1/A00/T01'), register([finding('DD-01', { assignee: '`koine/0.1/C00/T00`' })]));
    t.assertError('reserved task koine/0.1/A00/T01 is idle: no OPEN finding names it in 承接任务');
    // Naming it later in an item does not list it.
    const later = koine();
    reserve(later);
    page(later, '\n## 下一步\n\n1. `koine/0.1/A00/T00`：之后才是 `koine/0.1/A00/T01`。\n', register());
    expect(later.errors()).toEqual([]);
  });

  it('the reserved task of the 预留 column, the SR line naming none, is checked as the line\'s (S7, S8; koine/0.3/A02/T00 no 71)', () => {
    const runnable = koine();
    reserveByColumn(runnable);
    page(runnable, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { assignee: '`koine/0.1/A00/T01`' })]));
    runnable.assertError('reserved task koine/0.1/A00/T01 is runnable');
    const idle = koine();
    reserveByColumn(idle);
    page(idle, nextSteps('koine/0.1/A00/T01'), register([finding('DD-01', { assignee: '`koine/0.1/C00/T00`' })]));
    idle.assertError('reserved task koine/0.1/A00/T01 is idle: no OPEN finding names it in 承接任务');
    const listed = koine();
    reserveByColumn(listed);
    page(listed, nextSteps('koine/0.1/A00/T01', 'koine/0.1/G00/T00'), register([finding('DD-01', { assignee: '`koine/0.1/A00/T01`' })]));
    expect(listed.errors()).toEqual([]);
  });

  it('the reserved task of the 预留 column is checked where the plan has no SR line too, as Task.reserved and the checkpoints read it (koine/0.3/A02/T00 no 71)', () => {
    const t = koine();
    reserveByColumn(t);
    t.replace(KOINE_PLAN, '**SR：预留任务的规则**：推进队列中“预留”一列写 `是` 的任务\n\n', '');
    page(t, nextSteps('koine/0.1/A00/T01'), register([finding('DD-01', { assignee: '`koine/0.1/C00/T00`' })]));
    t.assertError('reserved task koine/0.1/A00/T01 is idle: no OPEN finding names it in 承接任务');
  });

  it('disposed findings leave the reserved task idle', () => {
    // S10: the finding that names it is RESOLVED in the disposed table.
    const t = koine();
    reserve(t);
    page(t, nextSteps('koine/0.1/A00/T01'), register([], [finding('DD-01', { status: 'RESOLVED', assignee: '`koine/0.1/A00/T01`' })]));
    t.assertError('reserved task koine/0.1/A00/T01 is idle');
    const unlisted = koine();
    reserve(unlisted);
    page(unlisted, nextSteps('koine/0.1/A00/T00'), register([], [finding('DD-01', { status: 'RESOLVED', assignee: '`koine/0.1/A00/T01`' })]));
    expect(unlisted.errors()).toEqual([]);
  });

  it('reserved task in progress is listed', () => {
    // S12 (the ABSORBED entry under ### 已处置, as ADR-0070 decision 15 requires)
    const t = koine();
    reserve(t, 'IN PROGRESS');
    page(t, nextSteps('koine/0.1/A00/T00'), register([], [finding('DD-01', { status: 'ABSORBED', assignee: '`koine/0.1/A00/T01`' })]));
    t.assertError('reserved task koine/0.1/A00/T01 is IN PROGRESS, but no item of 下一步 starts with it');
    const listed = koine();
    reserve(listed, 'IN PROGRESS');
    page(listed, nextSteps('koine/0.1/A00/T01'), register([], [finding('DD-01', { status: 'ABSORBED', assignee: '`koine/0.1/A00/T01`' })]));
    expect(listed.errors()).toEqual([]);
  });

  // The 状态 of an entry and its table, and the two cases of reassignment (ADR-0070 decisions 13–15, OD-D94).

  it('states match their tables', () => {
    const t = koine();
    page(t, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01')],
      ['ABSORBED', 'RESOLVED', 'TRANSFERRED', 'DEFERRED'].map((status, i) => finding(`DD-0${i + 2}`, { status }))));
    expect(t.errors()).toEqual([]);
    for (const status of ['ABSORBED', 'RESOLVED', 'TRANSFERRED', 'DEFERRED', 'CLOSED']) {
      const open = koine();
      page(open, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { status })]));
      open.assertError(`DD-01 is '${status}' in the open findings table; a disposed entry moves under ### 已处置`);
    }
    for (const status of ['OPEN', 'CLOSED']) {
      const disposed = koine();
      page(disposed, nextSteps('koine/0.1/A00/T00'), register([], [finding('DD-01', { status })]));
      disposed.assertError(`DD-01 is '${status}' under ### 已处置, which holds ABSORBED, RESOLVED, TRANSFERRED, DEFERRED`);
    }
  });

  it('new entries are high or medium', () => {
    // ADR-0073 decisions 6 and 7: entries dated SEVERITY_FROM or later start 发现 with （高） or （中）, in either table;
    // earlier entries are not graded.
    const day = SEVERITY_FROM;
    const before = new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    const t = koine();
    page(t, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { date: before }), finding('DD-02', { text: '（高）缺陷', date: day })],
      [finding('DD-03', { status: 'RESOLVED', text: '（中）漂移', date: day })]));
    expect(t.errors()).toEqual([]);
    for (const [text, disposed] of [['文档漂移', false], ['（低）措辞', false], ['漂移（中）', false], ['文档漂移', true]] as const) {
      const u = koine();
      const entry = finding('DD-01', { status: disposed ? 'RESOLVED' : 'OPEN', text, date: day });
      page(u, nextSteps('koine/0.1/A00/T00'), disposed ? register([], [entry]) : register([entry]));
      u.assertError(`DD-01 is dated ${day}, on or after ${day}, so its 发现 cell starts with （高） or （中）`);
    }
    for (const [cell, repr] of [['2026-11-31', "'2026-11-31'"], ['2026-12-5', "'2026-12-5'"], ['2026-12-05（补登）', "'2026-12-05（补登）'"],
      ['`2026-12-05`', "'`2026-12-05`'"], ['２０２６-１２-０５', "'２０２６-１２-０５'"]]) {
      const u = koine();
      page(u, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { text: '（高）缺陷', date: cell })]));
      u.assertError(`DD-01 has the 日期 ${repr}; write a valid date as YYYY-MM-DD`);
    }
  });

  it('reassigned open entry stays open', () => {
    // Case (i): another PR writes the new handling task, or —, into an OPEN entry; it stays in the open table.
    for (const cell of ['`koine/0.1/G00/T00`', '—', '`krepi/0.1/F00/T02`']) {
      const t = koine();
      page(t, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { assignee: cell, owner: '改归：`koine/0.1/C00/T00` → 新值（OD-D70，实例化记录）' })]));
      expect(t.errors()).toEqual([]);
    }
  });

  it('released deferred entry moves back open', () => {
    // Case (ii), (B): moved back as OPEN with the named task, the entry makes the named reserved task runnable.
    const t = koine();
    reserve(t);
    page(t, nextSteps('koine/0.1/A00/T00'), register([finding('DD-01', { assignee: '`koine/0.1/A00/T01`', owner: '解除条件已满足：由 `koine/0.1/A00/T01` 承接；移回本表' })]));
    t.assertError('reserved task koine/0.1/A00/T01 is runnable');
    // Left under ### 已处置 as DEFERRED (the writing (B) replaces), it neither counts nor passes the state check once it
    // is OPEN there.
    const deferred = koine();
    reserve(deferred);
    page(deferred, nextSteps('koine/0.1/A00/T00'), register([], [finding('DD-01', { status: 'DEFERRED', assignee: '`koine/0.1/A00/T01`' })]));
    expect(deferred.errors()).toEqual([]);
    const open = koine();
    reserve(open);
    page(open, nextSteps('koine/0.1/A00/T00'), register([], [finding('DD-01', { status: 'OPEN', assignee: '`koine/0.1/A00/T01`' })]));
    open.assertError("DD-01 is 'OPEN' under ### 已处置");
  });

  it('old columns are checked for states too', () => {
    // kalyx 0.1 keeps the six columns; its states still match their tables.
    const t = koine();
    page(t, register([finding('DD-01', { status: 'RESOLVED', assignee: null })], [], OLD_HEADER));
    legacy(KOINE_STATE, () => t.assertError("DD-01 is 'RESOLVED' in the open findings table"));
  });
});

describe('KrepiFindings', () => {
  // The 承接任务 column on a krepi page: krepi/0.1/F00/T00 is the reserved task (its SR rule added).
  function krepi(): Tree {
    const t = new Tree([[PLAN, FIXTURE_PLAN], [STATE, FIXTURE_STATE], [OVERVIEW, FIXTURE_OVERVIEW], [MIGRATION, FIXTURE_MIGRATION]], 'krepi');
    t.replace(PLAN, '## 推进队列\n', '**SR：预留任务的规则**（适用 `krepi/0.1/F00/T00`）\n\n## 推进队列\n');
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 队列第 1 位 |', '| krepi/0.1/F00/T00 | PLANNED | NOT RUN | 预留，已处置 0 项 |');
    return t;
  }
  const page = (t: Tree, ...sections: string[]) => t.append(STATE, sections.join(''));

  it('legacy pages accept both headers', () => {
    // S3: koine/0.1/C00/T02 added the column to krepi 0.1 and took it out of LEGACY_FINDING_HEADER, so the old header is an
    // error there; a page of the list (kalyx 0.1 only, here the fixture page in its place) accepts both.
    const t = krepi();
    page(t, register([finding('KD-01', { assignee: null })], [], OLD_HEADER));
    t.assertError('progress/projects/krepi-0.1.md:11: the findings register lacks the 承接任务 column (ADR-0056)');
    legacy(STATE, () => {
      expect(t.errors()).toEqual([]);
      const fresh = krepi();
      page(fresh, register([finding('KD-01')]));
      expect(fresh.errors()).toEqual([]);
    });
  });

  it('runnable krepi reserved task waits for its position', () => {
    // S7, krepi: whether it is in the active slot depends on the runnable entries before it.
    const t = krepi();
    page(t, nextSteps('krepi/0.1/F00/T01'), register([finding('KD-01', { assignee: '`krepi/0.1/F00/T00`' })]));
    expect(t.errors()).toEqual([]);
  });

  it('example in the text does not assign', () => {
    // S9, the regression of KD-189: the text names the reserved task only as an example.
    const row = finding('KD-189', { text: '重跑之后仍未通过，例如由 `krepi/0.1/F00/T00` 重验', assignee: '—', owner: '负责人决定；`krepi/0.1/F00/T00` 只是例句' });
    const t = krepi();
    page(t, nextSteps('krepi/0.1/F00/T01'), register([row]));
    expect(t.errors()).toEqual([]);
    const listed = krepi();
    page(listed, nextSteps('krepi/0.1/F00/T00'), register([row]));
    listed.assertError('reserved task krepi/0.1/F00/T00 is idle');
  });

  it('old header is not computed', () => {
    // S11: the reserved task of a page with the old header (a page of LEGACY_FINDING_HEADER; the fixture page stands in
    // for kalyx 0.1) is not checked.
    const t = krepi();
    page(t, nextSteps('krepi/0.1/F00/T00'), register([finding('KD-01', { assignee: null })], [], OLD_HEADER));
    legacy(STATE, () => expect(t.errors()).toEqual([]));
  });
});

describe('entry dates of the first century', () => {
  // Review 1 L1 of koine/0.3/A01/T01 batch 2: the checker's datetime.date takes the years 1–9999 as written, so an entry
  // dated 0099-12-03 is a valid date before SEVERITY_FROM and is not reported; year 0 is no date. (Date.UTC reads the years
  // 0–99 as 1900–1999.)
  const koine = () => new Tree([[KOINE_PLAN, KOINE_FIXTURE_PLAN], [KOINE_STATE, KOINE_FIXTURE_STATE], [KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW]], 'koine');

  it('reads the years 1–99 as written', () => {
    expect(['0099-12-03', '0001-01-01', '0004-02-29', '0100-12-31'].map(entryDate)).toEqual(['0099-12-03', '0001-01-01', '0004-02-29', '0100-12-31']);
    expect(['0000-01-01', '0099-02-29', '0100-02-29'].map(entryDate)).toEqual([undefined, undefined, undefined]);
  });

  it('reports no entry dated 0099-12-03, and one dated 0000-12-03', () => {
    const t = koine();
    t.append(KOINE_STATE, register([finding('DD-01', { date: '0099-12-03' })]));
    expect(t.errors()).toEqual([]);
    const u = koine();
    u.append(KOINE_STATE, register([finding('DD-01', { date: '0000-12-03' })]));
    u.assertError("DD-01 has the 日期 '0000-12-03'; write a valid date as YYYY-MM-DD");
  });
});
