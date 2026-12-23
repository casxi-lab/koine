// A record with front matter is read from it only (koine/0.3/A02/T01 D2; koine's docs/governance/metadata.md#历史记录):
// a key it does not write is none, whatever its text says, and its text contradicts no key. One case for each finding
// the reading of the text gave a wrong fact for: 0.2's DD-166 (five records), 0.3's DD-250, DD-338, DD-345 and DD-445.
// The texts are the lines of the records named, in blocks without the key.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseProposal, parseRecord } from '../../extractor/sources/records.ts';
import { BATCH, check, RECORD, record as krepiBatch, RULES } from './front-matter-harness.ts';

const ctx = parseCtx('0'.repeat(40));
const H = 'progress/history';
const read = (path: string, front: string, body: string) => parseRecord(`${H}/${path}`, `---\n${front}---\n\n${body}`, ctx);
const record = (path: string, front: string, body: string) => read(path, front, body).record!;

describe('0.2 DD-166: five records whose text was read as disposing of or registering a finding', () => {
  it('a plan change that says it writes no `resolves` for DD-138 resolves nothing', () => {
    const r = record('koine/2026-12-01-g01-t00-dd138-plan-change.md', 'kind: plan-change\ndate: 2026-12-01\ntasks: [koine/0.2/G01/T00]\n',
      '# 计划变更记录：DD-138\n\n- 本变更不处置 DD-138（行仍 OPEN），不写 `resolves`。\n');
    expect(r.resolves).toEqual([]);
  });

  it('a start record that names the merge disposing of DD-14 resolves nothing', () => {
    const r = record('koine/2026-11-18-c00-t00-start.md', 'kind: start\ndate: 2026-11-18\ntask: koine/0.1/C00/T00\nbaseline: [koine@4d5d455]\n',
      '# 开工记录：koine/0.1/C00/T00\n\n- 判据：\n  - **上线**：处置 DD-14 的 `atlas/` 合并提交是服务器报告的提交。\n');
    expect(r.resolves).toEqual([]);
  });

  it('nor does its batch 1', () => {
    const r = record('koine/2026-11-18-c00-t00-batch1.md', 'kind: batch\ndate: 2026-11-18\ntask: koine/0.1/C00/T00\nbatch: 1\ncriteria_unchecked: 1\n',
      '本批未勾选（第 1 次）\n\n# 批次记录：koine/0.1/C00/T00 批 1\n\n- 处置 DD-14 的合并提交：koine@`d7374bb6`（koine#499）。\n');
    expect(r.resolves).toEqual([]);
  });

  it('a start record that waits for a row to dispose of DD-32 and DD-33 resolves neither', () => {
    const r = record('koine/2026-11-20-a01-t04-start.md', 'kind: start\ndate: 2026-11-20\ntask: koine/0.1/A01/T04\nbaseline: [koine@334849c1]\n',
      '# 开工记录：koine/0.1/A01/T04\n\n- 依赖核对：预留行 `koine/0.1/A02/T01` 处置 DD-32、DD-33 之后回到 PLANNED。\n');
    expect(r.resolves).toEqual([]);
  });

  it('a plan change that quotes the option "登记 DD-114" registers nothing', () => {
    const r = record('koine/2026-11-24-a00-t01-plan-change.md', 'kind: plan-change\ndate: 2026-11-24\ntasks: [koine/0.1/A00/T01]\n',
      '# 计划变更记录：DD-114 并入 koine/0.1/A00/T01\n\n- 依据：OD-D64 第 2 题。负责人选“计划变更并入批 1”；另一项为推荐的“登记 DD-114，留给以后 (Recommended)”。\n- 出处：DD-114 由本任务的开工记录登记（复核之前的草稿），本记录不另登记发现。\n');
    expect(r.findings).toEqual([]);
  });
});

describe('a key against the text', () => {
  it('a decision record by its text that writes kind: plan-change is a plan change, and nothing else is read of it', () => {
    const r = record('krepi/2026-11-03-layout-tiers-checkpoints.md', 'kind: plan-change\ndate: 2026-11-03\n',
      '# 决定记录：krepi/0.1/F00/T00 批 3\n\n- 性质：决定记录，不是计划变更；勾选 D1，D2 3/4；任务 COMPLETE。\n- 随本 PR 提交 ADR-0019；由 krepi#7 交付，合并提交 krepi@`abc1234`。\n');
    expect([r.recordKind, r.fieldConfidence.kind]).toEqual(['plan-change', 'front-matter']);
    expect({ task: r.task, tasks: r.tasks, batch: r.batch, checked: r.checked, progress: r.progress, closes: r.closes, prs: r.prs, merges: r.merges, adrs: r.adrs })
      .toEqual({ task: undefined, tasks: [], batch: undefined, checked: [], progress: {}, closes: false, prs: [], merges: [], adrs: [] });
    // What the text names is only named.
    expect([r.mentionedPrs, r.citedAdrs]).toEqual([['krepi#7'], ['ADR-0019']]);
  });

  it('what a key does write stands against the text: the ticks, the batch and the task of the block', () => {
    const r = record('krepi/2026-11-20-f00-t01-batch2.md', 'kind: batch\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbatch: 2\ncriteria_checked: [D2]\nprs: [krepi#9]\n',
      '本批勾选：D1、D3，任务 COMPLETE\n\n# 批次记录：krepi/0.1/F00/T02 批 3\n\n- 由 krepi#8 交付；处置 KD-07；登记 KD-08。\n');
    expect({ task: r.task, tasks: r.tasks, batch: r.batch, checked: r.checked, closes: r.closes, prs: r.prs, findings: r.findings, resolves: r.resolves })
      .toEqual({ task: 'krepi/0.1/F00/T01', tasks: ['krepi/0.1/F00/T01'], batch: 2, checked: ['D2'], closes: false, prs: ['krepi#9'], findings: [], resolves: [] });
  });

  it('the same text without a block, before the switch, is read as before; with one, only its keys are', () => {
    const body = '本批勾选：D1\n\n# 批次记录：krepi/0.1/F00/T01 批 2\n\n- 登记 KD-08。\n';
    const frozen = parseRecord(`${H}/krepi/2026-11-05-f00-t01-batch2.md`, body, ctx).record!;
    expect([frozen.fromFrontMatter, frozen.recordKind, frozen.batch, frozen.checked, frozen.findings]).toEqual([false, 'batch', 2, ['D1'], ['KD-08']]);
    const headed = record('krepi/2026-11-05-f00-t01-batch2.md', 'kind: review\ndate: 2026-11-05\n', body);
    expect([headed.fromFrontMatter, headed.recordKind, headed.batch, headed.checked, headed.prs, headed.findings]).toEqual([true, 'review', undefined, [], [], []]);
  });

  it('front matter that does not parse is front matter: nothing is read of the text, and the record says so', () => {
    const { record: r, diagnostics } = read('koine/2026-12-08-a02-t00-batch2.md', 'kind: batch\ntask: [koine/0.3/A02/T00\n', '本批勾选：D1\n\n# 批次记录：koine/0.3/A02/T00 批 2\n');
    expect([r!.fromFrontMatter, r!.recordKind, r!.task, r!.checked]).toEqual([true, 'evidence', undefined, []]);
    expect(diagnostics.map(d => d.code)).toEqual(['record-front-matter-invalid']);
  });
});

describe('baselines (0.3 DD-338, DD-345)', () => {
  it('DD-338: the closing record of kosmo/0.1/F00/T04 has the commits of kamp, krino and kyklo in its baseline', () => {
    const path = `${H}/kosmo/2026-11-14-f00-t04-close.md`;
    const r = parseRecord(path, readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'), ctx).record!;
    expect(r.baseline).toEqual(['kosmo@147918b', 'kalyx@a7f9b4e', 'krepi@437315b', 'kamp@1d11cc0', 'krino@ccea756', 'kyklo@dca28ef']);
  });

  it('DD-345: a tool\'s commit in the line of the baseline is no commit of the project before it', () => {
    const plan = record('krepi/2026-11-05-proof-gate-plan-change.md', 'kind: plan-change\ndate: 2026-11-05\ntasks: [krepi/0.1/V00/T00]\n',
      '# krepi 证明门计划变更（2026-11-05）\n\n- 基线：casxi-build main@`c5c17af`；krepi main@`80b53df`；CAS 项目冻结点 casxi-cas@`f2d2fba`；Aeneas main@`4acbb6d`。\n');
    expect(plan.baseline).toEqual([]);
    const start = record('krepi/2026-12-01-f02-t02-start.md', 'kind: start\ndate: 2026-12-01\ntask: krepi/0.1/F02/T02\n',
      '# 开工记录：krepi/0.1/F02/T02\n\n- 基线：krepi `111e71c`；koine `72ca580c`；cargo-geiger `22e4278c`。\n');
    expect(start.baseline).toEqual([]);
  });
});

describe('the keys\' diagnostics (0.3 DD-250)', () => {
  it('a key that is not one of the kind is reported once, by the check of the front matter', () => {
    const text = krepiBatch(`${BATCH}reviewer: x\n`);
    const all = [...parseRecord(RECORD, text, ctx, { rules: RULES }).diagnostics, ...check({ [RECORD]: text })];
    expect(all.filter(d => d.message.includes('reviewer')).map(d => d.code)).toEqual(['front-matter-key']);
  });
});

describe('a single record (0.3 DD-445)', () => {
  const FRONT = 'kind: single\ndate: 2026-12-20\ntask: koine/0.3/A02/T06\nbaseline: [koine@05c5689d]\n';
  const BODY = '# 单份记录：koine/0.3/A02/T06\n\n- 性质：开工记录与关闭记录合写。\n\n## 冻结\n\n- 基线：koine@`05c5689d`。\n\n## 实现与关闭\n\n- 本批勾选：D1；由 koine#1500 交付；登记 DD-500；预算：用 1 个 PR。\n';
  it('its kind is single, in the draft and when it is finished; its text gives no batch, tick or PR', () => {
    const draft = record('koine/2026-12-20-a02-t06-single.md', FRONT, BODY);
    expect({ kind: draft.recordKind, batch: draft.batch, checked: draft.checked, prs: draft.prs, findings: draft.findings, stated: draft.budgetStated })
      .toEqual({ kind: 'single', batch: undefined, checked: [], prs: [], findings: [], stated: undefined });
    const done = record('koine/2026-12-20-a02-t06-single.md', `${FRONT}frozen: koine@05c5689d\nbatch: 1\ncriteria_checked: [D1, D2]\ncloses: true\nresult: PASS\n`, BODY);
    expect([done.recordKind, done.batch, done.checked, done.closes, done.prs]).toEqual(['single', 1, ['D1', 'D2'], true, []]);
  });
});

describe('proposals (0.2 DD-168)', () => {
  const read = (path: string, front: string, body: string) => parseProposal(path, `---\n${front}---\n\n${body}`, ctx).doc.proposal;
  it('task, batch, criteria and decided_by are the front matter\'s, none when it does not write them', () => {
    const none = read('docs/proposals/object-wait.md', 'status: superseded\n', '# 对象等待：比较提案（krepi/0.1/F02/T00 批 2）\n\n- 性质：比较提案，供 `krepi/0.1/F02/T00` D1、D3 用。\n- 决定：ADR-0017。\n');
    expect([none.task, none.tasks, none.batch, none.criteria, none.decidedBy]).toEqual([undefined, [], undefined, [], undefined]);
    const written = read('docs/proposals/kosmo-display-stack.md', 'status: decided\ntask: kosmo/0.1/F02/T00\nbatch: 1\ncriteria: [D1, D2]\ndecided_by: [ADR-0051]\n', '# 显示栈（kosmo/0.1/F09/T09 批 3）\n\n- 性质：比较提案，供 D4 用。\n');
    expect([written.task, written.tasks, written.batch, written.criteria, written.decidedBy]).toEqual(['kosmo/0.1/F02/T00', ['kosmo/0.1/F02/T00'], 1, ['D1', 'D2'], ['ADR-0051']]);
  });
});
