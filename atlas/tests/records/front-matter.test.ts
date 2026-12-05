// sources/front-matter.ts: where front matter is used and required, and the values of its keys
// (koine/0.3/A01/T00 batch 2: the tests of scripts/test_check_metadata.py that moved here, one `it` each,
// under the names the port map progress/data/koine-0.3/a01-t00-port-map.tsv gives them).

import { describe, expect, it } from 'vitest';
import { location } from '../../extractor/sources/front-matter.ts';
import { ADR_FRONT, adr, BATCH, check, messages, PLAN, RECORD, record } from './front-matter-harness.ts';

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
      rejected({ [path]: record(undefined, undefined, '# 记录') }, `front-matter-required ${path}: missing front matter`);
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
  it('owner decision ids take two or three digits', () => {
    // OD-D108: owner-decision IDs take 2–3 digits, as finding IDs do; OD-D104 is one ID.
    accepted({ [RECORD]: record(`${BATCH}resolves: [OD-D99, OD-D104, OD-K03, OD-108, DD-160]\n`),
      'docs/decisions/0002-second.md': adr(`${ADR_FRONT}concludes: [OD-D104, OD-D99]\n`) });
    for (const value of ['OD-D1000', 'OD-D1', 'OD-X104']) {
      rejected({ [RECORD]: record(`${BATCH}resolves: [${value}]\n`) }, `front-matter-value ${RECORD}:1: resolves: '${value}' is neither a finding nor an owner-decision ID`);
    }
    rejected({ 'docs/decisions/0002-second.md': adr(`${ADR_FRONT}concludes: [OD-D1000]\n`) }, "concludes: 'OD-D1000' is not an owner-decision ID");
    // The finding prefixes are the project key table's, ED and DS among them.
    accepted({ [RECORD]: record(`${BATCH}resolves: [ED-03, DS-12]\nfindings: [DS-04]\n`) });
  });

  it('history references', () => {
    const front = 'kind: plan-change\ndate: 2026-11-20\ntasks: [krepi/0.1/F00/T02, krepi/0.1/F00, system/M05/T05, cas/0.5/F00/T00, kyma/0.1/E00/T00]\n';
    const path = 'progress/history/krepi/2026-11-20-plan-change.md';
    accepted({ [path]: record(front, undefined, '# 计划变更') });
    rejected({ [path]: record(front.replace('system/M05/T05', 'system/M05/T09'), undefined, '# 计划变更') }, 'undefined archived System ID system/M05/T09');
    // Outside history a cancelled ID, a CAS ID and a retired kyto ID are errors.
    const page = { 'docs/proposals/x.md': '---\nkind: proposal\nstatus: open\ntask: krepi/0.1/F00/T02\n---\n\n# 提案\n' };
    rejected(page, 'cancelled ID krepi/0.1/F00/T02 is named only in history and ADRs');
  });

  it('a task on a milestone page is defined', () => {
    // A stage split by milestone defines its tasks on its milestone pages (ADR-0066; DD-176).
    const path = 'progress/history/kalyx/2026-11-20-release-each-tag.md';
    const change = { [path]: record('kind: plan-change\ndate: 2026-11-20\ntasks: [krepi/0.1/F09/T00]\n', undefined, '# 计划变更') };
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
    const reopen = (entries: string, tasks = task) => ({ ...first, [change]: record(`kind: plan-change\ndate: 2026-11-20\ntasks: [${tasks}]\ncriteria_reopened:\n${entries}`, undefined, '# 计划变更') });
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
    const close = (keys: string) => ({ 'progress/history/krepi/2026-11-20-f00-t01-close.md': record(`${batch(2, keys).replace('kind: batch', 'kind: close')}closes: true\n`, '本批勾选：D3') });
    rejected({ ...reopen(`  - {task: ${task}, after_batch: 1, criteria: [D1]}\n`), ...close('D3, D4') }, `${task} is closed, but D1, reopened after batch 1, was not checked again`);
    accepted({ ...reopen(`  - {task: ${task}, after_batch: 1, criteria: [D1]}\n`), ...close('D1, D3, D4') });
  });
});

describe('templates', () => {
  it('template context is a placeholder', () => {
    const placeholder = 'kind: start\ndate: "待填写"\ntask: "待填写"\nbaseline: ["待填写"]\ndenominators: {Dk: "待填写"}\n';
    const start = (context: string) => ({ 'templates/task-start.md': record(`${placeholder}context: [${context}]\n`, undefined, '# 开工记录') });
    accepted(start('"待填写"'));
    rejected(start('plans/krepi-0.1.md'), 'template-front-matter templates/task-start.md:1: context: template values are placeholders, not paths');
    rejected(start('README.md'), 'context: template values are placeholders, not paths');
    rejected(start('krepi@1234567:docs/x.md'), 'not concrete identifiers');
    // A date is concrete.
    rejected({ 'templates/task-start.md': record(placeholder.replace('date: "待填写"', 'date: 2026-11-20'), undefined, '# 开工记录') }, "date: template values are placeholders, not concrete identifiers: '2026-11-20'");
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
    const placeholder = 'kind: batch\ndate: "待填写"\ntask: "待填写"\nbatch: "待填写"\ncriteria_checked: ["待填写"]\ncriteria_unchecked: "待填写"\nprs: []\n';
    accepted({ 'templates/step-record.md': record(placeholder, '本批勾选：待填写', '# 批次记录') });
    for (const [front, fragment] of [
      [placeholder.replace('"待填写"\nbatch', 'krepi/0.1/F00/T01\nbatch'), 'krepi/0.1/F00/T01'],
      [placeholder.replace('date: "待填写"', 'date: 2026-11-20'), "'2026-11-20'"],
      [`${placeholder}adrs: [ADR-0001]\n`, "'ADR-0001'"],
      [placeholder.replace('prs: []', 'prs: [krepi#4]'), "'krepi#4'"],
      [`${placeholder}findings: [KD-65]\n`, "'KD-65'"],
    ]) {
      rejected({ 'templates/step-record.md': record(front, '本批勾选：待填写', '# 批次记录') }, fragment);
      expect(check({ 'templates/step-record.md': record(front, '本批勾选：待填写', '# 批次记录') }).map(d => d.code)).toEqual(['template-front-matter']);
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
