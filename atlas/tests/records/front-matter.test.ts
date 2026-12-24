// sources/front-matter.ts: where front matter is used and required, and the values of its keys
// (koine/0.3/A01/T00 batch 2: the tests of scripts/test_check_metadata.py that moved here, one `it` each,
// under the names the port map progress/data/koine-0.3/a01-t00-port-map.tsv gives them).

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { location } from '../../extractor/sources/front-matter.ts';
import { ADR_FRONT, adr, BATCH, check, DOCUMENT_RULES, messages, PLAN, REAL_PAGE, RECORD, record } from './front-matter-harness.ts';

const errors = (files: Record<string, string | undefined>, opts = {}) => check(files, opts).filter(d => d.level === 'error');
const accepted = (files: Record<string, string | undefined>, opts = {}) => expect(messages(files, opts)).toEqual([]);
const rejected = (files: Record<string, string | undefined>, fragment: string, opts = {}) => {
  const found = messages(files, opts);
  expect(found.some(m => m.includes(fragment)), `${fragment}\n${found.join('\n')}`).toBe(true);
};

describe('places', () => {
  it('judges no page outside the other places without the category table', () => {
    // documents-rules-missing says the table is missing; a page it would place is not judged then.
    expect(messages({ 'docs/research/x.md': '---\nkind: research\n---\n\n# 甲\n', 'plans/kyto.md': '---\nkind: maintenance\n---\n\n# 甲\n' }, { documents: null })).toEqual([]);
  });

  it('documents skip atlas and node modules', () => {
    // ADR-0054: atlas/ holds the tracker's code and fixtures; node_modules is never a document.
    const front = '---\nkind: maintenance\ndate: 2026-11-20\n---\n\n# 甲\n';
    expect(messages({ 'atlas/tests/fixtures/plans/x.md': front, 'atlas/node_modules/x/README.md': front, 'tools/node_modules/y.md': front })).toEqual([]);
    // Only the top-level atlas/ is left out.
    rejected({ 'progress/atlas/b.md': front }, 'front-matter-place progress/atlas/b.md: front matter is used only in');
  });

  it('canonical adrs may carry front matter but not the alias', () => {
    accepted({ 'docs/decisions/0008-kernel-formal-verification.md': adr(ADR_FRONT, 8), 'docs/decisions/0009-x.md': adr(ADR_FRONT, 9) });
    rejected({ 'docs/decisions/0008-native-runtime-providers.md': '---\nkind: adr\n---\n\n# ADR-0009：运行时\n' },
      'front-matter-place docs/decisions/0008-native-runtime-providers.md: the historical decision alias carries no front matter');
  });

  it('adr required from its number', () => {
    rejected({ 'docs/decisions/0002-second.md': adr(undefined) }, 'front-matter-required docs/decisions/0002-second.md: missing front matter');
    accepted({});
  });

  it('every numbered adr requires front matter after the backfill', () => {
    const alias = { 'docs/decisions/0008-native-runtime-providers.md': '# ADR-0008：别名\n' };
    rejected(alias, 'front-matter-required docs/decisions/0001-first.md: missing front matter', { adrRequiredFrom: 1 });
    accepted({ ...alias, 'docs/decisions/0001-first.md': adr(ADR_FRONT, 1) }, { adrRequiredFrom: 1 });
  });

  it('every dated record requires front matter', () => {
    // Whatever the date and in every record directory.
    for (const path of ['progress/history/krepi/2026-11-15-new.md', 'progress/history/krepi/2026-11-14-old.md',
      'progress/history/kyma/2026-11-08-founding.md', 'progress/history/maintenance/2026-10-09-x.md']) {
      rejected({ [path]: record(undefined, null, '# 记录') }, `front-matter-required ${path}: missing front matter`);
    }
    accepted({ 'progress/history/krepi/ledger.md': '# 台账\n', 'progress/history/system/2026-10-12-x.md': '# System 的记录\n' });
  });

  it('front matter only where allowed', () => {
    // docs/research/x.md, other in the Python test's repository without a category table, is research here.
    for (const path of ['plans/kyto.md', 'progress/projects/krepi-0.1.md', 'docs/proposals/cas-x.md',
      'progress/history/system/2026-11-20-x.md', 'templates/cas-proposal-record.md', 'docs/decisions/0008-native-runtime-providers.md']) {
      const found = errors({ [path]: '---\nkind: maintenance\ndate: 2026-11-20\n---\n\n# 甲\n' });
      expect(found.map(d => [d.code, d.src?.path, d.src?.line])).toEqual([['front-matter-place', path, 1]]);
    }
  });

  it('archived files are placed by their original path', () => {
    for (const path of ['docs/decisions/0002-second.md', 'docs/decisions/0008-native-runtime-providers.md', 'docs/proposals/object-wait.md',
      'docs/proposals/cas-x.md', RECORD, 'progress/history/maintenance/2026-11-20-x.md', 'progress/history/system/2026-10-26-x.md',
      'progress/history/roadmap/R01-system-foundation.md', 'templates/step-record.md', 'templates/cas-proposal-record.md',
      'plans/archive/system.md', 'progress/archive/cas.md']) {
      expect(location(`archive/${path}`)).toBe(location(path));
    }
    expect(location('archive/docs/proposals/object-wait.md')).toBe('proposal');
    // Only the leading archive/ is removed; plans/archive/ and progress/archive/ keep their own place.
    for (const path of ['plans/archive/docs/proposals/x.md', 'progress/archive/docs/decisions/0002-x.md',
      'archive/archive/docs/proposals/x.md', 'docs/archive/proposals/x.md', 'archive.md']) {
      expect(location(path)).toBe('other');
    }
  });

  it('before the move nothing changes', () => {
    // Files at their original paths are judged as without the archive rule, beside an archive directory.
    const found = errors({
      'docs/proposals/object-wait.md': '# 等待\n',
      'docs/proposals/cas-x.md': '---\nkind: proposal\nstatus: open\n---\n\n# CAS 提案记录\n',
      'progress/history/system/2026-10-26-x.md': '# System 记录\n',
      'archive/progress/history/cas/2026-10-27-y.md': '# CAS 记录\n',
      'archive/plans/archive/cas.md': '# CAS 计划归档\n',
    });
    expect(found.map(d => `${d.code} ${d.src?.path}`)).toEqual([
      'front-matter-place docs/proposals/cas-x.md', 'front-matter-required docs/proposals/object-wait.md']);
  });

  it('committed uncommitted and shallow alike', () => {
    // The add date of a file is not read: every file of the four kinds without front matter is reported.
    const message = (p: string) => `front-matter-required ${p}: missing front matter (ADR-0057; see docs/governance/metadata.md#哪里必需)`;
    expect(messages({ 'docs/research/a.md': '# 甲\n', 'docs/architecture/d.md': '# 丁\n', 'docs/product/e.md': '# 戊\n' }))
      .toEqual(['docs/architecture/d.md', 'docs/product/e.md', 'docs/research/a.md'].map(message));
  });
});

describe('values and references', () => {
  it('owner decision ids take two to four digits', () => {
    // As finding IDs do (koine/0.4/A00/T00 D5; two or three before, OD-D108); OD-D1000 is one ID.
    accepted({ [RECORD]: record(`${BATCH}resolves: [OD-D99, OD-D104, OD-D1000, OD-K03, OD-108, DD-160, DD-1000]\n`),
      'docs/decisions/0002-second.md': adr(`${ADR_FRONT}concludes: [OD-D104, OD-D99, OD-D1000]\n`) });
    for (const value of ['OD-D10000', 'OD-D1', 'OD-X104', 'DD-10000']) {
      rejected({ [RECORD]: record(`${BATCH}resolves: [${value}]\n`) }, `front-matter-value ${RECORD}:1: resolves: '${value}' is neither a finding nor an owner-decision ID`);
    }
    rejected({ 'docs/decisions/0002-second.md': adr(`${ADR_FRONT}concludes: [OD-D10000]\n`) }, "concludes: 'OD-D10000' is not an owner-decision ID");
    // The finding prefixes are the project key table's, ED and DS among them.
    accepted({ [RECORD]: record(`${BATCH}resolves: [ED-03, DS-12]\nfindings: [DS-04]\n`) });
  });

  it('history references', () => {
    const front = 'kind: plan-change\ndate: 2026-11-20\ntasks: [krepi/0.1/F00/T02, krepi/0.1/F00, system/M05/T05, cas/0.5/F00/T00, kyma/0.1/E00/T00]\n';
    const path = 'progress/history/krepi/2026-11-20-plan-change.md';
    accepted({ [path]: record(front, null, '# 计划变更') });
    rejected({ [path]: record(front.replace('system/M05/T05', 'system/M05/T09'), null, '# 计划变更') }, 'undefined archived System ID system/M05/T09');
    // Outside history a cancelled ID, a CAS ID and a retired kyto ID are errors.
    const page = { 'docs/proposals/x.md': '---\nkind: proposal\nstatus: open\ntask: krepi/0.1/F00/T02\n---\n\n# 提案\n' };
    rejected(page, 'cancelled ID krepi/0.1/F00/T02 is named only in history and ADRs');
  });

  it('a task on a milestone page is defined', () => {
    // A stage split by milestone defines its tasks on its milestone pages (ADR-0066; DD-176).
    const path = 'progress/history/kalyx/2026-11-20-release-each-tag.md';
    const change = { [path]: record('kind: plan-change\ndate: 2026-11-20\ntasks: [krepi/0.1/F09/T00]\n', null, '# 计划变更') };
    rejected(change, 'undefined krepi stage ID krepi/0.1/F09/T00');
    accepted({ ...change, 'plans/krepi-0.1-f09.md': '# krepi/0.1/F09 补充\n\n| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n'
      + '| --- | --- | --- | --- | --- | --- |\n| krepi/0.1/F09/T00 | 补充 | — | D1：甲 | — | S |\n' });
    expect(PLAN).toContain('krepi/0.1/F00/T01');
  });

  it('checks the shapes of the other keys', () => {
    const cases: [string, string][] = [
      ['batch: 0\n', 'batch must be a positive integer'],
      ['criteria_progress: {D1: "3/2"}\n', 'criteria_progress: D1 must map to "k/n" with k at most n'],
      ['prs: [krepi#0]\n', "prs: 'krepi#0' is not a PR reference (repo#n)"],
      ['merges: [krepi@12345]\n', "merges: 'krepi@12345' is not a commit reference (repo@sha)"],
      ['adrs: [ADR-0099]\n', 'adrs: ADR-0099 does not exist'],
      ['findings: [XD-12]\n', "findings: 'XD-12' is not a finding ID"],
      ['prs: [krepi#3, krepi#3]\n', "prs lists 'krepi#3' twice"],
      ['prs: []\n', 'prs is empty; a key without content is left out'],
    ];
    for (const [extra, fragment] of cases) rejected({ [RECORD]: record(BATCH.replace('batch: 1\n', extra.startsWith('batch') ? '' : 'batch: 1\n') + extra) }, fragment);
    rejected({ [RECORD]: record(BATCH.replace('date: 2026-11-20', 'date: "2026-11-20"')) }, 'date must be an unquoted date YYYY-MM-DD');
    rejected({ 'docs/decisions/0002-second.md': adr(ADR_FRONT.replace('accepted', 'open')) }, "status: 'open' is not one of");
  });
});

describe('reopened criteria', () => {
  it('plan change reopens checked criteria', () => {
    const task = 'krepi/0.1/F00/T01';
    const batch = (n: number, keys: string) => `kind: batch\ndate: 2026-11-20\ntask: ${task}\nbatch: ${n}\ncriteria_checked: [${keys}]\n`;
    const first = { 'progress/history/krepi/2026-11-20-f00-t01-batch1.md': record(batch(1, 'D1, D2'), '本批勾选：D1、D2') };
    const change = 'progress/history/krepi/2026-11-20-f00-t01-plan-change.md';
    const reopen = (entries: string, tasks = task) => ({ ...first, [change]: record(`kind: plan-change\ndate: 2026-11-20\ntasks: [${tasks}]\ncriteria_reopened:\n${entries}`, null, '# 计划变更') });
    accepted(reopen(`  - {task: ${task}, after_batch: 1, criteria: [D1]}\n`));
    for (const [entries, tasks, fragment] of [
      [`  - {task: ${task}, after_batch: 1, criteria: [D3]}\n`, task, `no record of ${task} up to batch 1 checked D3`],
      [`  - {task: ${task}, after_batch: 2, criteria: [D1]}\n`, task, `${task} has no batch 2 record`],
      [`  - {task: ${task}, after_batch: 1, criteria: [D1]}\n`, 'krepi/0.1/F00/T00', `${task} is not one of tasks`],
      [`  - {task: ${task}, criteria: [D1]}\n`, task, 'needs exactly the keys'],
      [`  - {task: ${task}, after_batch: 1, criteria: [D1, D1]}\n`, task, 'distinct criterion keys'],
      [`  - {task: ${task}, after_batch: 0, criteria: [D1]}\n`, task, 'after_batch must be a positive integer'],
      [`  - {task: ${task}, after_batch: 1, criteria: [X1]}\n`, task, 'distinct criterion keys'],
      ['  []\n', task, 'criteria_reopened must be a non-empty list'],
      ['  - {task: krepi/0.1/F00, after_batch: 1, criteria: [D1]}\n', 'krepi/0.1/F00', 'is a milestone, not a task'],
    ] as const) {
      const found = check(reopen(entries, tasks)).filter(d => d.message.includes(fragment));
      expect(found.map(d => d.code), fragment).toEqual(['record-criteria-reopened']);
    }
    // Only records up to after_batch count; decision records tick criteria too.
    const decision = { 'progress/history/krepi/2026-11-20-f00-t01-decision.md': record(batch(2, 'D3').replace('kind: batch', 'kind: decision'), '本批勾选：D3') };
    rejected({ ...reopen(`  - {task: ${task}, after_batch: 1, criteria: [D3]}\n`), ...decision }, `no record of ${task} up to batch 1 checked D3`);
    accepted({ ...reopen(`  - {task: ${task}, after_batch: 2, criteria: [D3]}\n`), ...decision });
    // Once the task closes, the reopened criterion must have been checked again by a later batch.
    const close = (keys: string) => ({ 'progress/history/krepi/2026-11-20-f00-t01-close.md': record(`${batch(2, keys).replace('kind: batch', 'kind: close')}closes: true\n`, `本批勾选：${keys.replace(/, /g, '、')}`) });
    rejected({ ...reopen(`  - {task: ${task}, after_batch: 1, criteria: [D1]}\n`), ...close('D3, D4') }, `${task} is closed, but D1, reopened after batch 1, was not checked again`);
    accepted({ ...reopen(`  - {task: ${task}, after_batch: 1, criteria: [D1]}\n`), ...close('D1, D3, D4') });
  });
});

describe('templates', () => {
  it('template context is a placeholder', () => {
    const placeholder = 'kind: start\ndate: "待填写"\ntask: "待填写"\nbaseline: ["待填写"]\ndenominators: {Dk: "待填写"}\n';
    const start = (context: string) => ({ 'templates/task-start.md': record(`${placeholder}context: [${context}]\n`, null, '# 开工记录') });
    accepted(start('"待填写"'));
    rejected(start('plans/krepi-0.1.md'), 'template-front-matter templates/task-start.md:1: context: template values are placeholders, not paths');
    rejected(start('README.md'), 'context: template values are placeholders, not paths');
    rejected(start('krepi@1234567:docs/x.md'), 'not concrete identifiers');
    // A date is concrete.
    rejected({ 'templates/task-start.md': record(placeholder.replace('date: "待填写"', 'date: 2026-11-20'), null, '# 开工记录') }, "date: template values are placeholders, not concrete identifiers: '2026-11-20'");
  });
});

// The assertions of the Python tests that stay until batch 3 (they check the parse, kinds and keys too) and that
// asserted what moved here; batch 2 took them out of scripts/test_check_metadata.py (start record D5).
describe('assertions moved from the tests that stay until batch 3', () => {
  it('adr fields', () => {
    for (const [front, fragment] of [
      [ADR_FRONT.replace('2026-11-20', '"2026-11-20"'), 'unquoted date'],
      [ADR_FRONT.replace('accepted', 'adopted'), "'adopted' is not one of"],
      [ADR_FRONT.replace('[build]', '[krepi, gui]'), "'gui' is not one of"],
      [`${ADR_FRONT}delivers: [krepi/0.1/F00#D1]\n`, 'is a milestone, not a task'],
      [`${ADR_FRONT}delivers: [krepi/0.1/F00/T01#X1]\n`, 'is not a criterion reference'],
      [`${ADR_FRONT}concludes: [OD-1]\n`, 'not an owner-decision ID'],
    ]) rejected({ 'docs/decisions/0002-second.md': adr(front) }, fragment);
  });

  it('koine records and prefixes', () => {
    const plan = '# koine 0.1\n\n| ID | 名称 | 退出 |\n| --- | --- | --- |\n| koine/0.1/G00 | 文档模型 | 全部 COMPLETE |\n\n'
      + '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n| koine/0.1/G00/T00 | 甲 | — | D1 | — | S |\n';
    const batch = (task: string) => record(`kind: batch\ndate: 2026-11-20\ntask: ${task}\nbatch: 1\ncriteria_checked: [D1]\nfindings: [DD-01]\nresolves: [OD-D01]\nprs: ["koine#470"]\nmerges: [koine@0123abc]\n`);
    accepted({ 'plans/koine-0.1.md': plan, 'progress/history/koine/2026-11-20-g00-t00-batch1.md': batch('koine/0.1/G00/T00') });
    rejected({ 'plans/koine-0.1.md': plan, 'progress/history/koine/2026-11-20-g00-t00-batch1.md': batch('koine/0.1/G00/T01') }, 'undefined koine stage ID koine/0.1/G00/T01');
  });

  it('record fields and the criteria keys', () => {
    for (const [front, fragment] of [
      [BATCH.replace('batch: 1', 'batch: 0'), 'batch must be a positive integer'],
      [BATCH.replace('krepi/0.1/F00/T01', 'krepi/0.1/F09/T00'), 'undefined krepi stage ID krepi/0.1/F09/T00'],
      [`${BATCH}prs: ["#43"]\n`, 'not a PR reference'],
      [`${BATCH}prs: [krepi#43, krepi#43]\n`, "lists 'krepi#43' twice"],
      [`${BATCH}merges: [build@7b131a5]\n`, 'not a commit reference'],
      [`${BATCH}findings: [KD-1]\n`, 'not a finding ID'],
      [`${BATCH}resolves: [X-01]\n`, 'neither a finding nor an owner-decision ID'],
      [`${BATCH}criteria_progress: {D3: "9/8"}\n`, 'k at most n'],
      [BATCH.replace('[D1]', '[1]'), 'criteria_checked: 1 is not a criterion key'],
    ]) rejected({ [RECORD]: record(front) }, fragment);
  });

  it('proposals and templates need front matter, and their values', () => {
    rejected({ 'docs/proposals/new.md': '# 新提案\n' }, 'front-matter-required docs/proposals/new.md: missing front matter');
    accepted({ 'docs/proposals/cas-x.md': '# CAS 提案记录\n', 'templates/cas-proposal-record.md': '# CAS 提案记录模板\n' });
    rejected({ 'docs/proposals/new.md': '---\nkind: proposal\nid: WAIT-1\nstatus: open\n---\n\n# 新提案\n' }, 'not a stable proposal ID');
    rejected({ 'templates/step-record.md': '# 步骤记录\n' }, 'front-matter-required templates/step-record.md: missing front matter');
    // A batch template where the kind table links it, with the keys the fixture page gives kind batch (template-keys, template-layout).
    const placeholder = 'kind: batch\ndate: "待填写"\ntask: "待填写"\nbatch: "待填写"\ncriteria_checked: ["待填写"]\ncriteria_unchecked: "待填写"\ncriteria_progress: {Dk: "待填写"}\nprs: []\n';
    accepted({ 'templates/batch-record.md': record(placeholder, '本批勾选：待填写', '# 批次记录') });
    for (const [front, fragment] of [
      [placeholder.replace('"待填写"\nbatch', 'krepi/0.1/F00/T01\nbatch'), 'krepi/0.1/F00/T01'],
      [placeholder.replace('date: "待填写"', 'date: 2026-11-20'), "'2026-11-20'"],
      [`${placeholder}adrs: [ADR-0001]\n`, "'ADR-0001'"],
      [placeholder.replace('prs: []', 'prs: [krepi#4]'), "'krepi#4'"],
      [`${placeholder}findings: [KD-65]\n`, "'KD-65'"],
    ]) {
      rejected({ 'templates/batch-record.md': record(front, '本批勾选：待填写', '# 批次记录') }, fragment);
      expect(check({ 'templates/batch-record.md': record(front, '本批勾选：待填写', '# 批次记录') }).map(d => d.code)).toEqual(['template-front-matter']);
    }
  });

  it('archived files keep the front matter rules of their original path', () => {
    const moved = 'archive/docs/proposals/object-wait.md';
    accepted({ [moved]: '---\nkind: proposal\nstatus: superseded\ndecided_by: [ADR-0001]\n---\n\n# 等待\n' });
    rejected({ [moved]: '---\nkind: proposal\nstatus: adopted\ndecided_by: [ADR-0001]\n---\n\n# 等待\n' }, `${moved}:1: status: 'adopted' is not one of`);
    rejected({ [moved]: '# 等待\n' }, `front-matter-required ${moved}: missing front matter`);
    for (const path of ['archive/docs/proposals/cas-x.md', 'archive/progress/history/system/2026-10-26-x.md', 'archive/progress/history/roadmap/R01-system-foundation.md',
      'archive/templates/cas-proposal-record.md', 'archive/plans/archive/kyma.md']) {
      accepted({ [path]: '# 冻结\n' });
      rejected({ [path]: '---\nkind: maintenance\ndate: 2026-11-20\n---\n\n# 冻结\n' }, `front-matter-place ${path}: front matter is used only in`);
    }
  });
});

// koine/0.3/A01/T00 batch 3: the rest of MetadataChecks of scripts/test_check_metadata.py, one `it` each under the
// port map's name. The criteria line is in criteria-line.test.ts, the size in size.test.ts, the templates in
// templates.test.ts, the four kinds in docs-front-matter.test.ts and the rules page in tests/lib/metadata.test.ts.
// The Python harness set REQUIRED_FROM to 2026-11-15 and CONTEXT_FROM to 2026-11-20; the dates here are on the
// same sides of the extractor's constants (2026-11-13 and 2026-11-19).

const SECOND = 'docs/decisions/0002-second.md';
const START = 'progress/history/krepi/2026-11-20-f00-t01-start.md';
const START_FRONT = 'kind: start\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbaseline: [krepi@1234567, koine@abcdef0]\n';
/** A start record at `path`, dated by its file name, with `entries` after the front matter's keys. */
const startAt = (entries: string, path = START, front = START_FRONT) =>
  ({ [path]: record(front.replace('date: 2026-11-20', `date: ${path.split('/').at(-1)!.slice(0, 10)}`) + entries, null, '# 开工记录：krepi/0.1/F00/T01') });

describe('the block', () => {
  it('block position', () => {
    for (const [text, fragment] of [['---\nkind: adr\n', 'unclosed front matter'], ['﻿---\nkind: adr\n---\n\n# 甲\n', 'front matter starts at line 1 without a byte-order mark'],
      ['\n---\nkind: adr\n---\n\n# 甲\n', 'front matter starts at line 1; nothing precedes it']]) {
      rejected({ [SECOND]: text }, `front-matter-invalid ${SECOND}:1: ${fragment}`);
    }
  });

  it('layout after the block', () => {
    rejected({ [SECOND]: adr(ADR_FRONT).replace('---\n\n# ADR', '---\n# ADR') }, `front-matter-layout ${SECOND}:7: the front matter is followed by an empty line and the title`);
  });

  it('restricted syntax', () => {
    for (const [extra, fragment] of [
      ['# 注释\n', 'YAML comment'], ['note: "$x$"\n', 'dollar sign'], ['note: "`x`"\n', 'backtick'], ['note: "[a](b.md)"\n', 'Markdown link'],
      ["note: 'x'\n", 'double quotes'], ['note: |\n  x\n', 'block scalars'], ['a: &x y\nb: *x\n', 'YAML anchor'],
      ['nested:\n  a: b\n', 'nested block mappings'], ['note: 中文\n', 'not an ASCII token'], ['note: two words\n', 'not an ASCII token'],
      ['status: accepted\n', 'duplicate key'], ['Bad-Key: x\n', 'snake_case'], ['note: [a\n', 'not valid YAML'],
    ]) rejected({ [SECOND]: adr(ADR_FRONT + extra) }, fragment);
    rejected({ [SECOND]: '---\n- a\n- b\n---\n\n# ADR-0002：乙\n' }, `front-matter-invalid ${SECOND}:2: front matter must be a mapping`);
    // The other features YAML has and the page does not use: a tag, a directive and the document end marker.
    for (const [extra, fragment] of [['note: !!str x\n', 'YAML tag'], ['...\n', 'YAML documentend']]) rejected({ [SECOND]: adr(ADR_FRONT + extra) }, fragment);
  });

  it('error lines are file lines', () => {
    expect(messages({ [SECOND]: adr(`${ADR_FRONT}# 注释\n`) })).toContain(`front-matter-invalid ${SECOND}:6: front matter contains a YAML comment`);
  });
});

describe('adrs, records and proposals', () => {
  it('valid adr', () => {
    accepted({ [SECOND]: adr(`${ADR_FRONT}relations:\n  - {type: supplements, adr: ADR-0001, part: "决策 1"}\n`
      + 'delivers: [krepi/0.1/F00/T01#D2]\nconcludes: [OD-K03]\nbasis: [plans/krepi-0.1.md]\n') });
  });

  it('adr fields', () => {
    for (const [front, fragment] of [
      [ADR_FRONT.replace('2026-11-20', '2026-11-21'), 'front-matter-value docs/decisions/0002-second.md:1: date 2026-11-21 differs from the 日期 bullet'],
      [ADR_FRONT.replace('status: accepted\n', ''), 'front-matter-required docs/decisions/0002-second.md:1: missing keys for kind adr: status'],
      [`${ADR_FRONT}title: "甲"\n`, 'front-matter-key docs/decisions/0002-second.md:1: unknown keys for kind adr: title'],
      [ADR_FRONT.replace('kind: adr\n', ''), 'front-matter-kind docs/decisions/0002-second.md:1: front matter has no kind'],
      [ADR_FRONT.replace('kind: adr', 'kind: batch'), "front-matter-kind docs/decisions/0002-second.md:1: kind 'batch' is not used here"],
      [`${ADR_FRONT}relations:\n  - {type: revises, adr: ADR-0009}\n`, 'ADR-0009 does not exist'],
      [`${ADR_FRONT}relations:\n  - {type: revises, adr: ADR-0002}\n`, 'does not relate to itself'],
      [`${ADR_FRONT}relations:\n  - {type: amends, adr: ADR-0001}\n`, "'amends' is not a relation type"],
      [`${ADR_FRONT}relations:\n  - {type: revises, adr: ADR-0001, what: x}\n`, 'unknown keys what'],
      [`${ADR_FRONT}relations:\n  - {type: revises}\n`, 'each entry has type and adr'],
      [`${ADR_FRONT}basis: [plans/missing.md]\n`, 'is not an existing file'],
      [`${ADR_FRONT}basis: []\n`, 'basis is empty'],
      [`${ADR_FRONT}projects: [krepi]\n`, 'duplicate key'],
    ]) rejected({ [SECOND]: adr(front) }, fragment);
  });

  it('later change note', () => {
    // Inference list item 21 (koine/0.3/A01/T00 D4): the four noted relation types are read from relations; the
    // target's 后续变更 names the relating ADR, or it is an error at the relating ADR.
    const revises = adr(`${ADR_FRONT}relations:\n  - {type: revises, adr: ADR-0001, part: "决策 1"}\n`);
    expect(errors({ [SECOND]: revises }).map(d => `${d.code} ${d.src?.path}:${d.src?.line} ${d.message}`)).toEqual([
      `adr-later-change ${SECOND}:1 ${SECOND}:1: ADR-0001 has no 后续变更 note naming ADR-0002 (revises); add the note to its 后续变更 bullet in the same PR`]);
    for (const type of ['reinterprets', 'supersedes', 'partially-supersedes']) {
      rejected({ [SECOND]: adr(`${ADR_FRONT}relations:\n  - {type: ${type}, adr: ADR-0001}\n`) }, `ADR-0001 has no 后续变更 note naming ADR-0002 (${type})`);
    }
    accepted({ [SECOND]: adr(`${ADR_FRONT}relations:\n  - {type: supplements, adr: ADR-0001}\n`) });
    accepted({ [SECOND]: revises, 'docs/decisions/0001-first.md': adr(undefined, 1, '2026-11-20', '2026-11-20 ADR-0002 修订决策 1。') });
    // The note may also be in a closing 后续变更 section.
    accepted({ [SECOND]: revises, 'docs/decisions/0001-first.md': `${adr(undefined, 1)}\n## 后续变更\n\n- ADR-0002 修订决策 1。\n` });
    // An ADR with errors of its own is not checked for the note, as the checker did.
    expect(messages({ [SECOND]: revises.replace('status: accepted', 'status: adopted') }).filter(m => m.startsWith('adr-later-change'))).toEqual([]);
  });

  it('valid batch record', () => {
    accepted({ [RECORD]: record(`${BATCH.replace('[D1]', '[D1, D2, D4]')}criteria_progress: {D3: "8/16"}\nprs: [krepi#43, casxi-build#319]\n`
      + 'merges: [krepi@7b131a5]\nartifacts: [krepi@7b131a5:docs/security.md, plans/krepi-0.1.md]\nadrs: [ADR-0001]\nfindings: [KD-65]\nresolves: [KD-60, OD-K03]\n',
    '本批勾选：D1–D2、D4（另见下文）') });
  });

  it('koine records and prefixes', () => {
    const plan = '# koine 0.1\n\n| ID | 名称 | 退出 |\n| --- | --- | --- |\n| koine/0.1/G00 | 文档模型 | 全部 COMPLETE |\n\n'
      + '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n| koine/0.1/G00/T00 | 甲 | — | D1 | — | S |\n';
    const batch = 'kind: batch\ndate: 2026-11-20\ntask: koine/0.1/G00/T00\nbatch: 1\ncriteria_checked: [D1]\n';
    const files = { 'plans/koine-0.1.md': plan, 'progress/history/koine/2026-11-20-founding.md': '---\nkind: founding\ndate: 2026-11-20\nprojects: [koine]\n---\n\n# koine 立项\n' };
    accepted({ ...files, 'progress/history/koine/2026-11-20-g00-t00-batch1.md': record(`${batch}findings: [DD-01]\nresolves: [OD-D01]\nprs: ["koine#470"]\nmerges: [koine@0123abc]\n`, undefined, '# 批次记录：koine/0.1/G00/T00 批 1') });
    // koine is this repository under its new name: an unpinned koine:path is written as a path.
    rejected({ ...files, 'progress/history/koine/2026-11-20-g00-t00-batch1.md': record(`${batch}artifacts: ["koine:plans/koine-0.1.md"]\n`, undefined, '# 批次记录：koine/0.1/G00/T00 批 1') },
      'write files of this repository as repository paths');
  });

  it('record fields', () => {
    for (const [front, fragment] of [
      [BATCH.replace('date: 2026-11-20', 'date: 2026-11-19'), "front-matter-value progress/history/krepi/2026-11-20-f00-t01-batch1.md:1: date must be the file name's date 2026-11-20"],
      [`${BATCH}date_end: 2026-11-20\n`, 'date_end is later than date'],
      [`${BATCH}artifacts: [plans/missing.md]\n`, 'neither repo@sha:path'],
      [`${BATCH}artifacts: [casxi-build:plans/krepi-0.1.md]\n`, 'write files of this repository as repository paths'],
      [`${BATCH}context: [plans/krepi-0.1.md]\n`, 'front-matter-key progress/history/krepi/2026-11-20-f00-t01-batch1.md:1: unknown keys for kind batch: context'],
      [BATCH.replace('kind: batch', 'kind: maintenance'), "kind 'maintenance' is not used here"],
    ]) rejected({ [RECORD]: record(front) }, fragment);
  });

  it('other kinds', () => {
    for (const [path, front, line] of [
      ['progress/history/krepi/2026-11-20-f00-t01-start.md', 'kind: start\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbaseline: [krepi@7b131a5, casxi-build@c7bdb98]\ndenominators: {D3: 16}\n', null],
      ['progress/history/krepi/2026-11-20-f00-t01-close.md', `${BATCH.replace('kind: batch', 'kind: close')}closes: true\n`, '本批勾选：D1'],
      ['progress/history/kyto/2026-11-20-e00-owner-pause.md', 'kind: owner-pause\ndate: 2026-11-20\ntasks: [krepi/0.1/F00/T01]\n', null],
      ['progress/history/kalyx/2026-11-20-v0.1.0-checkpoint.md', 'kind: checkpoint\ndate: 2026-11-20\ntag: kalyx@v0.1.0\ncommit: kalyx@0cd7971\n', null],
      ['progress/history/kyto/2026-11-20-cm5-arrival.md', 'kind: sample\ndate: 2026-11-20\nsample: "CM5 8GB"\nevent: arrived\n', null],
      ['progress/history/maintenance/2026-11-20-x.md', 'kind: maintenance\ndate: 2026-11-20\nadrs: [ADR-0001]\n', null],
      ['progress/history/kosmo/2026-11-20-founding.md', 'kind: founding\ndate: 2026-11-20\nprojects: [kosmo]\n', null],
    ] as const) accepted({ [path]: record(front, line, '# 记录') });
    rejected({ 'progress/history/krepi/2026-11-20-f00-t01-close.md': record(BATCH.replace('kind: batch', 'kind: close')) }, 'missing keys for kind close: closes');
  });

  it('plan change tasks only when task rows change', () => {
    accepted({ 'progress/history/kalyx/2026-11-20-release-each-tag.md': record('kind: plan-change\ndate: 2026-11-20\n', null, '# 计划变更') });
    rejected({ 'progress/history/kyto/2026-11-20-e00-owner-pause.md': record('kind: owner-pause\ndate: 2026-11-20\n', null, '# 暂停') }, 'missing keys for kind owner-pause: tasks');
  });

  it('proposals', () => {
    accepted({ 'docs/proposals/cas-x.md': '# CAS 提案记录\n' });
    const good = 'kind: proposal\nid: SYS-WAIT-001\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria: [D1, D2]\nstatus: decided\ndecided_by: [ADR-0001]\n';
    accepted({ 'docs/proposals/new.md': `---\n${good}---\n\n# 新提案\n` });
    for (const [front, fragment] of [[good.replace('decided_by: [ADR-0001]\n', ''), 'names the ADRs in decided_by'],
      [good.replace('status: decided', 'status: open'), 'only for decided or superseded'], [good.replace('task: krepi/0.1/F00/T01\n', ''), 'only with task']]) {
      rejected({ 'docs/proposals/new.md': `---\n${front}---\n\n# 新提案\n` }, fragment);
    }
  });

  it('archived files keep the front matter rules of their original path', () => {
    const maintenance = 'archive/progress/history/maintenance/2026-11-20-x.md';
    accepted({ [maintenance]: '---\nkind: maintenance\ndate: 2026-11-20\n---\n\n# 维护\n' });
    rejected({ [maintenance]: record(BATCH) }, `front-matter-kind ${maintenance}:1: kind 'batch' is not used here; expected maintenance`);
  });

  it('path values name archived files by their original path', () => {
    // As the basis values of ADR-0013–0016 name frozen records: after the move they keep the original path.
    const frozen = 'progress/history/system/2026-10-26-rust-test-rewrite-plan.md';
    const proposal = 'docs/proposals/object-wait.md';
    const files = { [SECOND]: adr(`${ADR_FRONT}basis: [${frozen}]\n`), [RECORD]: record(`${BATCH}artifacts: [${proposal}]\n`) };
    const proposalText = '---\nkind: proposal\nstatus: superseded\ndecided_by: [ADR-0001]\n---\n\n# 等待\n';
    accepted({ ...files, [frozen]: '# System 记录\n', [proposal]: proposalText });
    accepted({ ...files, [`archive/${frozen}`]: '# System 记录\n', [`archive/${proposal}`]: proposalText });
    rejected(files, `basis: '${frozen}' is not an existing file`);
    rejected(files, `artifacts: '${proposal}' is neither`);
  });
});

describe('context entries of start records', () => {
  it('context entries', () => {
    // M1: both kinds of entries, atlas/ paths of this repository, quoted Chinese and plain English anchors.
    accepted({ 'atlas/extractor/join.ts': 'export {};\n', ...startAt('context:\n  - plans/krepi-0.1.md\n  - "plans/krepi-0.1.md#取消的任务"\n'
      + '  - atlas/extractor/join.ts\n  - krepi@1234567:docs/formal-verification.md#test-vectors\n  - krepi@1234567:src/lib.rs\n') });
  });

  it('context is optional from its date and absent before', () => {
    // M2: a start record dated before CONTEXT_FROM was written without the key and is not backfilled.
    const before = 'progress/history/krepi/2026-11-18-f00-t01-start.md';
    accepted(startAt('', before));
    rejected(startAt('context: [plans/krepi-0.1.md]\n', before), `record-context ${before}:1: context is used in start records dated 2026-11-19 or later`);
    // M3: from CONTEXT_FROM on the key is left out when nothing is listed.
    accepted(startAt(''));
    accepted(startAt('context: [plans/krepi-0.1.md]\n'));
  });

  it('context only in start records', () => {
    // M4
    rejected({ [RECORD]: record(`${BATCH}context: [plans/krepi-0.1.md]\n`) }, 'unknown keys for kind batch: context');
  });

  it('context entries are strings in a non empty list', () => {
    // M5 and M12.
    for (const [entries, fragment] of [['context: []\n', 'context is empty; a key without content is left out'], ['context: plans/krepi-0.1.md\n', 'context must be a list'],
      ['context: [{a: b}]\n', 'is not a context entry'], ['context: [12]\n', '12 is not a context entry'],
      ['context: [plans/krepi-0.1.md, plans/krepi-0.1.md]\n', "context lists 'plans/krepi-0.1.md' twice"]]) {
      rejected(startAt(entries), fragment);
    }
  });

  it('context paths of this repository', () => {
    // M6: the file exists, at its path or moved into the archive directory under its original path.
    rejected(startAt('context: [plans/missing.md]\n'), "record-context progress/history/krepi/2026-11-20-f00-t01-start.md:1: context: 'plans/missing.md' is not an existing file of this repository");
    rejected(startAt('context: [plans/archive/kyma.md]\n'), "'plans/archive/kyma.md' is not an existing file");
    accepted({ ...startAt('context: [plans/archive/kyma.md]\n'), 'archive/plans/archive/kyma.md': '# kyma 计划归档\n' });
    // M7: inside the repository, a file rather than a directory.
    for (const [entry, fragment] of [['/Volumes/x.md', 'is not a path inside this repository'], ['../x.md', 'is not a path inside this repository'], ['plans/', 'names a directory']]) {
      rejected(startAt(`context: [${entry}]\n`), `context: '${entry}' ${fragment}`);
    }
    // M8: this repository's files are not pinned to a commit.
    for (const entry of ['koine@abcdef0:plans/krepi-0.1.md', 'casxi-build@1234567:plans/krepi-0.1.md']) {
      rejected(startAt(`context: [${entry}]\n`), 'write files of this repository as repository paths');
    }
  });

  it('context files of other repositories', () => {
    // M9: repo@commit:path with a known repository key and a commit of baseline.
    for (const [entry, fragment] of [['krepi:docs/x.md', "write another repository's file as repo@commit:path"], ['krepi@abcdef0:docs/x.md', 'krepi@abcdef0 is not one of baseline'],
      ['krepi@12345:docs/x.md', 'the commit is 7–40 lowercase hexadecimal digits'], ['kalyx@1234567:docs/x.md', 'kalyx@1234567 is not one of baseline'],
      ['atlasx@1234567:docs/x.md', 'atlasx is not a repository key']]) rejected(startAt(`context: [${entry}]\n`), fragment);
  });

  it('context anchors and lines', () => {
    // M10: an anchor is non-empty, without spaces, and follows a Markdown file only.
    for (const [entry, fragment] of [['plans/krepi-0.1.md#', 'the anchor after # is a heading anchor without spaces'], ['"plans/krepi-0.1.md#a b"', 'the anchor after # is a heading anchor without spaces'],
      ['krepi@1234567:src/lib.rs#x', 'anchors are used only with Markdown files'], ['requirements.txt#x', 'anchors are used only with Markdown files']]) {
      rejected({ 'requirements.txt': 'PyYAML==6.0.3\n', ...startAt(`context: [${entry}]\n`) }, fragment);
    }
  });

  it('context lines', () => {
    // M11, as ADR-0070 decision 4 revises it (OD-D93, (a)): an entry may name lines instead of a section; this
    // repository's file is then pinned to the commit of baseline, koine@commit:path:lines.
    for (const entry of ['krepi@1234567:src/lib.rs:10', 'krepi@1234567:src/lib.rs:10-12', '"krepi@1234567:src/lib.rs:10–12"',
      'koine@abcdef0:plans/krepi-0.1.md:12', '"koine@abcdef0:plans/krepi-0.1.md:3–9"']) accepted(startAt(`context: [${entry}]\n`));
    for (const [entry, fragment] of [
      ['plans/krepi-0.1.md:12', "write lines of this repository's file as koine@commit:path:lines"],
      ['koine:plans/krepi-0.1.md:12', "write lines of this repository's file as koine@commit:path:lines"],
      ['koine@1234567:plans/krepi-0.1.md:12', 'koine@1234567 is not one of baseline'],
      ['casxi-build@abcdef0:plans/krepi-0.1.md:12', 'casxi-build@abcdef0 is not one of baseline'],
      ['koine@abcdef0:plans/missing.md:12', 'plans/missing.md is not an existing file of this repository'],
      ['koine@abcdef0:plans/krepi-0.1.md', 'pin a commit only to name lines'],
      ['krepi:src/lib.rs:10', "write another repository's file as repo@commit:path"],
      ['"krepi@1234567:docs/x.md:10#a"', 'an entry names lines or a section, not both'],
      ['"koine@abcdef0:plans/krepi-0.1.md:12#取消的任务"', 'an entry names lines or a section, not both'],
      ['krepi@1234567:src/lib.rs:12-10', 'the lines are a line number or an ascending range'],
      ['krepi@1234567:src/lib.rs:0', 'the lines are a line number or an ascending range'],
    ]) rejected(startAt(`context: [${entry}]\n`), fragment);
  });

  it('context limit', () => {
    // M13: at most 20 entries (ADR-0056 decision 5).
    const entries = Array.from({ length: 20 }, (_, n) => `krepi@1234567:docs/f${n}.md`);
    accepted(startAt(`context: [${entries.join(', ')}]\n`));
    rejected(startAt(`context: [${[...entries, 'krepi@1234567:docs/extra.md'].join(', ')}]\n`), 'context lists 21 entries; at most 20');
  });
});

// The three committed fixtures of ADR-0057 decision 20 (D5 of koine/0.1/G00/T01), moved here from
// scripts/fixtures/four-kinds/ in batch 3: each, back at its original path, passes the front matter checks of this
// repository's rules page, and a problem planted in its block is reported at that line of the file.
const FIXTURES = new URL('../fixtures/four-kinds/', import.meta.url);
const ORIGINAL_PATHS: Record<string, string> = {
  'j-optimization.md.txt': 'docs/research/cas-target/j-optimization.md',
  'formula-conversion.md.txt': 'docs/architecture/formula-conversion.md',
  'submodules.md.txt': 'docs/governance/submodules.md',
};

describe('fixtures', () => {
  it('fixtures', () => {
    expect(readdirSync(FIXTURES).sort()).toEqual(Object.keys(ORIGINAL_PATHS).sort());
    for (const [name, path] of Object.entries(ORIGINAL_PATHS)) {
      const text = readFileSync(new URL(name, FIXTURES), 'utf8');
      const files = { [path]: text, 'docs/governance/documents.md': DOCUMENT_RULES };
      expect(errors(files, { page: REAL_PAGE }).map(d => `${d.code} ${d.message}`), name).toEqual([]);
      // A dollar sign planted in the last line of the block is reported at that line of the file.
      const lines = text.split('\n');
      const last = lines.indexOf('---', 1);
      lines[last - 1] += ' # $x$';
      const found = errors({ ...files, [path]: lines.join('\n') }, { page: REAL_PAGE });
      expect(found.length > 0 && found.every(d => d.src?.path === path && d.src?.line === last), `${name}\n${found.map(d => d.message).join('\n')}`).toBe(true);
    }
  });
});

// ADR-0081 decisions 7 and 9 (0.3's DD-205): another task's count in criteria_progress, and in a plan
// change another task's denominator, are keyed by the criterion reference.
describe('counters keyed by criterion reference (0.3\'s DD-205)', () => {
  const CHANGE = 'progress/history/krepi/2026-11-20-f00-t01-plan-change.md';
  // The rules of this repository's page: the fixture page's plan change has no denominators.
  const real = { page: REAL_PAGE };
  const change = (extra: string) => record(`kind: plan-change\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\ntasks: [krepi/0.1/F00/T01]\n${extra}`, null, '# 计划变更');
  it('accepts another task\'s count in criteria_progress and its denominator in a plan change', () => {
    accepted({ [RECORD]: record(`${BATCH}criteria_progress: {D1: "1/4", krepi/0.1/F00/T00#D1: "2/3"}\n`) }, real);
    accepted({ [CHANGE]: change('denominators: {D2: 5, krepi/0.1/F00/T00#D1: 3}\n') }, real);
  });
  it('rejects a reference to an undefined task, a malformed one, and one in the denominators of another kind', () => {
    rejected({ [RECORD]: record(`${BATCH}criteria_progress: {krepi/0.1/F00/T09#D1: "2/3"}\n`) }, 'criteria_progress: undefined krepi stage ID krepi/0.1/F00/T09', real);
    rejected({ [RECORD]: record(`${BATCH}criteria_progress: {krepi/0.1/F00/T00#X1: "2/3"}\n`) }, 'is not a criterion reference (task ID#Dn)', real);
    rejected({ [CHANGE]: change('denominators: {krepi/0.1/F00#D1: 3}\n') }, 'krepi/0.1/F00 is a milestone, not a task', real);
    rejected({ 'progress/history/krepi/2026-11-20-f00-t01-start.md': record('kind: start\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbaseline: [krepi@7b131a5]\ndenominators: {krepi/0.1/F00/T00#D1: 3}\n', null, '# 开工记录：krepi/0.1/F00/T01') },
      "denominators: 'krepi/0.1/F00/T00#D1' is not a criterion key", real);
  });
});
