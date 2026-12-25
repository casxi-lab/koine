// The gate on records and data files (extractor/record-gate.ts, koine/0.3/A00/T02 D2 and D3): the
// required and new keys of dated records from the effective day, DD-206's mentions, the declarations
// of artifact_rows and artifact_sha256, and the data files of progress/data/ with their README file
// tables. The spec is tests/fixtures/spec-gate/metadata.md (koine's docs/governance/metadata.md as
// koine@593e2a72 has it); records, data files and READMEs are written here. The mechanism runs on an
// invented repository with injected commit dates.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import {
  dataFileProblems, datedRecordDay, newKeyProblem, recordProblems, registeredFiles, registerProblems, REVIEWS_ALWAYS, REVIEWS_WHEN,
} from '../../extractor/record-gate.ts';
import { budgetUnit, rulesFromTexts, specGate, type GateRules } from '../../extractor/spec-gate.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const FIX = fileURLToPath(new URL('../fixtures/spec-gate/', import.meta.url));
const SPEC = readFileSync(join(FIX, 'metadata.md'), 'utf8');
const DOCS = readFileSync(join(FIX, 'documents.md'), 'utf8');
const README = [
  '# 进度总览', '', '## 已启动项目', '',
  '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |',
  '| casξ · koine | IN PROGRESS | [koine 0.3 状态](projects/koine-0.3.md) |',
  '| casξ · kosmo | IN PROGRESS | [kosmo 0.2 状态](projects/kosmo-0.2.md) |', '',
].join('\n');
const task = (id: string, path: string, budget: string) => ({ kind: 'task', id, work: 'IN PROGRESS', project: id.split('/')[0], src: { repo: 'casxi-build', path, sha: '0'.repeat(40), line: 1 }, budget: { raw: budget } });
const ENTITIES = [
  task('koine/0.3/A00/T02', 'plans/koine-0.3.md', 'M；≤2 个 `atlas/` 的 PR'),
  task('kyto/0.2/E00/T00', 'plans/kyto-0.2.md', 'S，1 批（只改 kyto）；用尽按 TS-07 停止'),
  task('kyto/0.2/E00/T01', 'plans/kyto-0.2.md', 'S，1 PR；用尽按 TS-07 停止'),
  // On the page of a closed stage (kosmo 0.1; the overview names kosmo 0.2): its unit is not read, though its first
  // clause is migrated.
  task('kosmo/0.1/F09/T05', 'plans/kosmo-0.1.md', 'S，1 批'),
  { kind: 'task', id: 'koine/0.3/A00/T09', work: 'CANCELLED', project: 'koine' },
  { kind: 'finding', id: 'DD-212', project: 'koine' },
  { kind: 'owner-decision', id: 'OD-D257', project: 'koine' },
] as unknown as Entity[];
const pctx = parseCtx('0'.repeat(40));
const rules = (): GateRules => rulesFromTexts({ spec: SPEC, documents: DOCS, readme: README }, ENTITIES, pctx)!;
const show = (ps: { code: string; line: number; message: string }[]) => ps.map(p => `${p.line} ${p.code} ${p.message}`);
const FROM = '2026-12-07';
const SHA = 'a'.repeat(64);

/** A record's text: front matter lines, an empty line and the rest. */
const record = (front: string[], ...body: string[]) => ['---', ...front, '---', '', ...body, ''].join('\n');
const noFiles = async () => undefined;

describe('the record rules the spec gives', () => {
  const r = rules();

  it('reads the keys required from the effective day, the kinds that name reviews and the values of result', () => {
    expect(Object.fromEntries(r.records!.requiredFrom)).toEqual({ start: ['batches'], batch: ['budget_used'], close: ['budget_used', 'result'] });
    expect([...r.records!.reviewKinds].sort()).toEqual(['batch', 'close', 'decision', 'stop']);
    expect(r.records!.results).toEqual(['PASS', 'FAILED', 'QUALIFIED']);
    expect([...REVIEWS_ALWAYS]).toEqual(['batch', 'close', 'single']);
    expect([...REVIEWS_WHEN]).toEqual(['stop', 'decision']);
  });

  it('has a reading of reviews for every kind koine\'s page requires it of (OD-D257 question 3)', () => {
    // koine's own docs/governance/metadata.md: a kind added there that names reviews in its 必填的键
    // cell fails here until its reading is decided (koine#948's single is read by REVIEWS_ALWAYS).
    const page = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    const live = rulesFromTexts({ spec: page, documents: DOCS, readme: README }, ENTITIES, pctx)!;
    expect([...live.records!.reviewKinds].filter(k => !REVIEWS_ALWAYS.has(k) && !REVIEWS_WHEN.has(k))).toEqual([]);
  });

  it('knows the dated records and reads a budget unit only from a migrated first clause', () => {
    expect(datedRecordDay('progress/history/koine/2026-12-07-a00-t02-close.md')).toBe('2026-12-07');
    expect(datedRecordDay('progress/history/cas/2026-12-07-x.md')).toBeUndefined();
    expect(datedRecordDay('progress/data/koine-0.3/x.tsv')).toBeUndefined();
    expect([budgetUnit('S，1 批（只改 kyto）；用尽', r), budgetUnit('M，≤2 个 atlas/ 的 PR', r), budgetUnit('M；≤2 PR', r)]).toEqual(['批', 'atlas/ 的 PR', undefined]);
  });
});

describe('records from the effective day (D2)', () => {
  const r = rules();
  const judge = (path: string, text: string, lines?: Set<number>, read: (p: string) => Promise<string | undefined> = noFiles) =>
    recordProblems({ path, text, ...(lines ? { lines } : {}), read }, FROM, r).then(show);
  const REVIEWS = `reviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: changes, sha256: ${SHA}}]`;

  it('reports the keys required from the effective day, not before it', async () => {
    const batch = record(['kind: batch', 'date: 2026-12-07', 'task: koine/0.3/A00/T02', 'batch: 2', 'criteria_checked: [D2]'], '本批勾选：D2', '', '# x');
    expect(await judge('progress/history/koine/2026-12-07-a00-t02-batch2.md', batch)).toEqual([
      '1 spec-record-required a batch record from 2026-12-07 on has no budget_used (ADR-0081, required from the effective day)',
      '1 spec-record-required a batch record from 2026-12-07 on has no reviews (OD-D257 question 3, ADR-0083: batch, close and single records always)',
    ]);
    expect(await judge('progress/history/koine/2026-12-06-a00-t02-batch2.md', batch.replace('2026-12-07', '2026-12-06'))).toEqual([]);
    const close = record(['kind: close', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'batch: 2', 'closes: true', 'criteria_checked: [D2]', 'budget_used: 2', REVIEWS]);
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-close.md', close)).toEqual([
      '1 spec-record-required a close record from 2026-12-07 on has no result (ADR-0081, required from the effective day)',
    ]);
    // A close record without reviews: required in every one (OD-D257 question 3).
    const closeNoReviews = record(['kind: close', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'batch: 2', 'closes: true', 'criteria_checked: [D2]', 'budget_used: 2', 'result: PASS']);
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-close.md', closeNoReviews)).toEqual([
      '1 spec-record-required a close record from 2026-12-07 on has no reviews (OD-D257 question 3, ADR-0083: batch, close and single records always)',
    ]);
    const start = record(['kind: start', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'baseline: [koine@abcdef12]']);
    expect(await judge('progress/history/koine/2026-12-08-x-start.md', start)).toEqual([
      '1 spec-record-required a start record from 2026-12-07 on has no batches (ADR-0081, required from the effective day)',
    ]);
  });

  it('requires reviews in stop and decision records when merges is not empty or the unit is 批', async () => {
    const stop = (task: string, merges: boolean) => record(['kind: stop', 'date: 2026-12-08', `task: ${task}`, 'batch: 1', 'criteria_unchecked: 1', ...(merges ? ['merges: [kyto@abcdef12]'] : [])]);
    expect(await judge('progress/history/kyto/2026-12-08-e00-t01-stop.md', stop('kyto/0.2/E00/T01', false))).toEqual([]);
    expect(await judge('progress/history/kyto/2026-12-08-e00-t01-stop.md', stop('kyto/0.2/E00/T01', true))).toEqual([
      '1 spec-record-required a stop record from 2026-12-07 on has no reviews, and merges is not empty (OD-D257 question 3)',
    ]);
    expect(await judge('progress/history/kyto/2026-12-08-e00-t00-stop.md', stop('kyto/0.2/E00/T00', false))).toEqual([
      '1 spec-record-required a stop record from 2026-12-07 on has no reviews, and its task\'s budget unit is 批 (OD-D257 question 3)',
    ]);
    // A task whose unit is not read, only merges counts: its first clause not migrated (koine/0.3/A00/T02), or its
    // plan page judged by header only (a closed stage's), also when its first clause is written as migrated (S，1 批).
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-decision.md', stop('koine/0.3/A00/T02', false).replace('kind: stop', 'kind: decision'))).toEqual([]);
    expect(await judge('progress/history/kosmo/2026-12-08-f09-t05-stop.md', stop('kosmo/0.1/F09/T05', false))).toEqual([]);
    expect(await judge('progress/history/kosmo/2026-12-08-f09-t05-stop.md', stop('kosmo/0.1/F09/T05', true))).toEqual([
      '1 spec-record-required a stop record from 2026-12-07 on has no reviews, and merges is not empty (OD-D257 question 3)',
    ]);
  });

  it('judges the values of the keys ADR-0081 added or widened', async () => {
    const text = record(['kind: batch', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'batch: 2', 'criteria_checked: [D2]', 'budget_used: two',
      'budget_prs: ["koine#949", "koine-949"]', 'batches: {3: [D4], x: []}', 'absorbs: [DD-212]', 'defers: [XX-1]', 'criteria_others: ["koine/0.3/A00/T09#D1"]',
      `reviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: maybe, sha256: ${SHA}}, {round: 0, role: verify, draft_sha256: ${SHA}, verdict: pass, sha256: ${SHA}}]`],
    'DD-212');
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-batch2.md', text)).toEqual([
      '9 spec-record-value batches: x is not a batch number (a positive integer)',
      '7 spec-record-value budget_used: two is not a non-negative integer',
      '8 spec-record-value budget_prs: koine-949 is not a PR reference (repo#n)',
      '13 spec-record-value reviews: an entry\'s verdict maybe is not one of pass, changes, fail',
      '11 spec-record-value defers: XX-1 is not a finding number',
      '12 spec-record-value criteria_others: koine/0.3/A00/T09 is not defined in a stage plan',
      '11 spec-record-unmentioned defers: XX-1 occurs neither in the body, nor in a file of this repository the body links, nor in a data file of artifacts (DD-206)',
    ]);
    expect(newKeyProblem('result', 'NOT RUN', r, r.records!)).toBe('NOT RUN is not one of PASS, FAILED, QUALIFIED');
    expect(newKeyProblem('reviews', [{ round: 1, role: 'review', commit: 'koine@abcdef12', draft_sha256: SHA, verdict: 'pass', sha256: SHA }], r, r.records!)).toBe('an entry has exactly one of commit and draft_sha256');
    expect(newKeyProblem('reviews', [{ round: 1, role: 'review', commit: 'koine@abcdef12', verdict: 'pass' }], r, r.records!)).toBe('an entry\'s sha256 is not 64 lowercase hexadecimal digits');
    expect(newKeyProblem('reviews', [{ round: 1, role: 'verify', commit: 'koine@abcdef12', verdict: 'pass', sha256: SHA, lens: 'recheck', pr: 'koine#954' }], r, r.records!)).toBeUndefined();
    expect(newKeyProblem('batches', { 2: [] }, r, r.records!)).toBeUndefined();
    expect(newKeyProblem('gate_runs_used', 0, r, r.records!)).toBeUndefined();
    // review_limits (koine/0.4/A01/T01 D3): batch number → review rounds, both positive integers.
    expect([{ 1: 3, 2: 2 }, {}, [3], { D1: 3 }, { 1: 0 }, { 2: '3' }].map(v => newKeyProblem('review_limits', v, r, r.records!))).toEqual([
      undefined, 'must be a non-empty mapping of batch numbers to review rounds', 'must be a non-empty mapping of batch numbers to review rounds', 'D1 is not a batch number (a positive integer)',
      'batch 1 must map to its number of review rounds (a positive integer)', 'batch 2 must map to its number of review rounds (a positive integer)',
    ]);
    const limits = record(['kind: stop', 'date: 2026-12-08', 'task: kyto/0.2/E00/T01', 'batch: 1', 'criteria_unchecked: 1', 'review_limits: {2: 0}']);
    expect(await judge('progress/history/kyto/2026-12-08-e00-t01-stop.md', limits)).toEqual(['7 spec-record-value review_limits: batch 2 must map to its number of review rounds (a positive integer)']);
    // 0 is a value, not a missing key.
    const zero = record(['kind: batch', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'batch: 1', 'criteria_checked: [D1]', 'budget_used: 0', REVIEWS]);
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-batch1.md', zero)).toEqual([]);
  });

  it('finds the ids of absorbs, rejects and defers in the body, a linked file or a data file of artifacts (DD-206), when their lines change', async () => {
    const files: Record<string, string> = { 'progress/projects/koine-0.3.md': 'DD-212 一行', 'progress/data/koine-0.3/x.tsv': 'id\nDD-213\n' };
    const read = async (p: string) => files[p];
    const text = record(['kind: start', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'baseline: [koine@abcdef12]', 'batches: {1: [D1]}',
      'absorbs: [DD-212, DD-213]', 'rejects: [DD-21]', 'defers: [DD-214]', 'artifacts: [progress/data/koine-0.3/x.tsv]'],
    '见 [状态页](../../projects/koine-0.3.md#发现登记)；DD-214 延后。DD-210');
    expect(await judge('progress/history/koine/2026-12-08-x-start.md', text, undefined, read)).toEqual([
      '8 spec-record-unmentioned rejects: DD-21 occurs neither in the body, nor in a file of this repository the body links, nor in a data file of artifacts (DD-206)',
    ]);
    // Only when a line of the three keys is added or changed (here the title only).
    expect(await judge('progress/history/koine/2026-12-08-x-start.md', text, new Set([14]), read)).toEqual([]);
    // A block list: an item added on a line of its own is a change of its key; a change of the body alone is not.
    const block = record(['kind: start', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'baseline: [koine@abcdef12]', 'batches: {1: [D1]}',
      'absorbs:', '  - DD-212', '  - DD-299', 'defers: [DD-214]'], 'DD-212、DD-214。');
    expect(await judge('progress/history/koine/2026-12-08-x-start.md', block, new Set([9]), read)).toEqual([
      '7 spec-record-unmentioned absorbs: DD-299 occurs neither in the body, nor in a file of this repository the body links, nor in a data file of artifacts (DD-206)',
    ]);
    expect(await judge('progress/history/koine/2026-12-08-x-start.md', block, new Set([13]), read)).toEqual([]);
    // The next key's line is not the block list's: a change of defers alone does not judge absorbs.
    expect(await judge('progress/history/koine/2026-12-08-x-start.md', block, new Set([10]), read)).toEqual([]);
  });

  it('checks the declarations of artifact_rows and artifact_sha256 against the files, when their lines change', async () => {
    const data = 'id\ttask\nDD-212\tkoine/0.3/A00/T02\nDD-213\t-\n';
    const sha = createHash('sha256').update(data).digest('hex');
    const files: Record<string, string> = { 'progress/data/koine-0.3/a.tsv': data, 'docs/x.md': 'x' };
    const read = async (p: string) => files[p];
    const head = ['kind: batch', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'batch: 2', 'criteria_checked: [D2]', 'budget_used: 2', REVIEWS];
    const good = record([...head, 'artifacts: [progress/data/koine-0.3/a.tsv, docs/x.md]', 'artifact_rows: {progress/data/koine-0.3/a.tsv: 2}', `artifact_sha256: {progress/data/koine-0.3/a.tsv: ${sha}}`]);
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-batch2.md', good, undefined, read)).toEqual([]);
    const bad = record([...head, 'artifacts: [progress/data/koine-0.3/a.tsv, docs/x.md, progress/data/koine-0.3/gone.tsv]',
      'artifact_rows: {progress/data/koine-0.3/a.tsv: 3, docs/x.md: 1, progress/data/koine-0.3/gone.tsv: 0, progress/data/koine-0.3/b.tsv: 1}', `artifact_sha256: {progress/data/koine-0.3/a.tsv: ${SHA}}`]);
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-batch2.md', bad, undefined, read)).toEqual([
      '10 spec-record-declaration artifact_rows: progress/data/koine-0.3/a.tsv: declares 3 data rows, the file has 2',
      '10 spec-record-declaration artifact_rows: docs/x.md: is not a data file of this repository (progress/data/<dir>/*.tsv, citations-known.tsv, extractor-warnings.tsv)',
      '10 spec-record-declaration artifact_rows: progress/data/koine-0.3/gone.tsv: does not exist at the commit read',
      '10 spec-record-declaration artifact_rows: progress/data/koine-0.3/b.tsv: is not in artifacts',
      `11 spec-record-declaration artifact_sha256: progress/data/koine-0.3/a.tsv: declares SHA-256 ${SHA.slice(0, 12)}…, the file's is ${sha.slice(0, 12)}…`,
    ]);
    // Only when a line of the declarations is added or changed.
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-batch2.md', bad, new Set([2]), read)).toEqual([]);
    // A flow mapping continued on the next line: a change there is a change of its key.
    const wrapped = record([...head, 'artifacts: [progress/data/koine-0.3/a.tsv]', 'artifact_rows: {', '  progress/data/koine-0.3/a.tsv: 3}']);
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-batch2.md', wrapped, new Set([11]), read)).toEqual([
      '10 spec-record-declaration artifact_rows: progress/data/koine-0.3/a.tsv: declares 3 data rows, the file has 2',
    ]);
  });
});

describe('reviews of the kinds a spec adds (koine#948\'s single, ADR-0083)', () => {
  // The fixture spec with koine#948's T22 row of single (koine@74ec2fc6:docs/governance/metadata.md:171)
  // and an invented kind whose 必填的键 cell names reviews too.
  const single = '| `single` | S 级任务的单份记录：开工与关闭合成一份（[ADR-0083](../decisions/0083-koine-single-record.md)，见 [单份记录](#单份记录)） | `task`、`baseline`、`frozen`、`batch`、`criteria_checked`，加 `closes`（自生效日起另加 `budget_used`、`result`；`reviews` 同批次记录） | `denominators`、`context`、`absorbs`、`rejects`、`defers`、`criteria_progress`、`criteria_others`、`budget_used`、`budget_prs`、`gate_runs_used`、`reviews`、`result` | [单份记录](../../templates/single-record.md) |';
  const probe = '| `probe` | 探针 | `task`（`reviews` 有则写） | `reviews` | 同上 |';
  const closeRow = SPEC.split('\n').find(l => l.startsWith('| `close` | '))!;
  const spec = SPEC.replace(closeRow, `${closeRow}\n${single}\n${probe}`);
  const r = rulesFromTexts({ spec, documents: DOCS, readme: README }, ENTITIES, pctx)!;
  const judge = (path: string, text: string) => recordProblems({ path, text, read: noFiles }, FROM, r).then(show);

  it('reads single like a close record: budget_used and result from the effective day, reviews in every one', async () => {
    expect(r.records!.requiredFrom.get('single')).toEqual(['budget_used', 'result']);
    expect(r.records!.reviewKinds.has('single')).toBe(true);
    const text = record(['kind: single', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'baseline: [koine@abcdef12]', 'frozen: koine@abcdef12', 'batch: 1',
      'criteria_checked: [D1]', 'closes: true', 'budget_used: 1', 'result: PASS'], '本批勾选：D1', '', '# 单份记录');
    expect(await judge('progress/history/koine/2026-12-08-a00-t02-single.md', text)).toEqual([
      '1 spec-record-required a single record from 2026-12-07 on has no reviews (OD-D257 question 3, ADR-0083: batch, close and single records always)',
    ]);
  });

  it('does not judge reviews of a kind in neither set, though its cell names reviews', async () => {
    expect(r.records!.reviewKinds.has('probe')).toBe(true);
    const text = record(['kind: probe', 'date: 2026-12-08', 'task: kyto/0.2/E00/T00', 'merges: [kyto@abcdef12]']);
    expect(await judge('progress/history/kyto/2026-12-08-e00-t00-probe.md', text)).toEqual([]);
  });
});

describe('data files and their register (D3)', () => {
  const r = rules();
  const README_TABLE = ['# 数据', '', '| 文件 | 内容 | 列 | 维护 |', '| --- | --- | --- | --- |',
    '| [a.tsv](a.tsv) | x | `id`、`task`、`tasks`（列表）、`date`、`sha256`、`location`、`count`、`note` | y |', '| [b.tsv](b.tsv) | x | `path`、`rows` | y |', ''].join('\n');
  const reg = registeredFiles(README_TABLE, 'progress/data/koine-0.3', r);

  it('reads the file table of a data directory', () => {
    expect(reg.map(x => [x.line, x.file, x.columns.join(' '), [...x.lists].join(' ')])).toEqual([
      [5, 'progress/data/koine-0.3/a.tsv', 'id task tasks date sha256 location count note', 'tasks'],
      [6, 'progress/data/koine-0.3/b.tsv', 'path rows', ''],
    ]);
  });

  it('judges a new data file whole: dialect, header against the register and the general columns', () => {
    const text = ['id\ttask\ttasks\tdate\tsha256\tlocation\tcount\tnote',
      `DD-212\tkoine/0.3/A00/T02\tkoine/0.3/A00/T02;koine/0.3/A00/T09\t2026-12-31\t${SHA}\tplans/koine-0.3.md:12\t3\t任意`,
      `OD-D257\t-\t-\t2026-02-30\tabc\tkoine@abcdef12:plans/koine-0.3.md:1–2\t-1\t\\x`,
      'DD-999\tkoine/0.3/A00\t-\t-\t-\tplans/x.md\t-\t-', ''].join('\n');
    expect(show(dataFileProblems('progress/data/koine-0.3/a.tsv', text, reg[0], r))).toEqual([
      '3 field note has the escape \\x, which the dialect does not know',
    ].map(s => s.replace(/^(\d+) /, '$1 spec-data-dialect ')).concat([
      '2 spec-data-value column tasks: koine/0.3/A00/T09 is cancelled',
      '3 spec-data-value column date: "2026-02-30" is not a calendar day YYYY-MM-DD',
      '3 spec-data-value column sha256: "abc" is not 64 lowercase hexadecimal digits',
      '3 spec-data-value column count: "-1" is not a non-negative integer',
      '4 spec-data-value column id: DD-999 is not defined (no finding or owner decision of that number)',
      '4 spec-data-value column task: "koine/0.3/A00" is not a task id',
      '4 spec-data-value column location: "plans/x.md" is not path:line or repo@commit:path:line',
    ]));
  });

  it('reads “—” as a value and a list column of the register item by item in a new file', () => {
    const text = ['id\ttask\ttasks\tdate\tsha256\tlocation\tcount\tnote', '—\t—\tkoine/0.3/A00/T02;koine/0.3/A99\t—\t—\t—\t—\t—', ''].join('\n');
    const dash = '"—" is a value, not empty (an empty value is written -)';
    expect(show(dataFileProblems('progress/data/koine-0.3/a.tsv', text, reg[0], r))).toEqual([
      `2 spec-data-value column id: ${dash}`, `2 spec-data-value column task: ${dash}`,
      '2 spec-data-value column tasks: "koine/0.3/A99" is not a task id',
      `2 spec-data-value column date: ${dash}`, `2 spec-data-value column sha256: ${dash}`, `2 spec-data-value column location: ${dash}`,
      `2 spec-data-value column count: ${dash}`,
    ]);
    // A column the register writes （列表） is a list too: its items are judged one by one.
    const listed = registeredFiles(README_TABLE.replace('`path`、`rows`', '`path`（列表）、`rows`'), 'progress/data/koine-0.3', r)[1];
    expect(show(dataFileProblems('progress/data/koine-0.3/b.tsv', 'path\trows\nok.md;/abs\t2\n', listed, r))).toEqual([
      '2 spec-data-value column path: "/abs" is not a repository path',
    ]);
  });

  it('judges a changed data file by its header and the dialect of its changed lines, not the general columns (OD-D280)', () => {
    const text = 'path\trows\n/abs\tx\nok.md\t\\q\n';
    // As a new file, every line by the general columns too.
    expect(show(dataFileProblems('progress/data/koine-0.3/b.tsv', text, reg[1], r))).toEqual([
      '3 spec-data-dialect field rows has the escape \\q, which the dialect does not know',
      '2 spec-data-value column path: "/abs" is not a repository path',
      '2 spec-data-value column rows: "x" is not a non-negative integer',
      '3 spec-data-value column rows: "\\q" is not a non-negative integer',
    ]);
    // Changed: the dialect of the changed lines only; the value types of the general columns are not judged.
    expect(show(dataFileProblems('progress/data/koine-0.3/b.tsv', text, reg[1], r, new Set([2])))).toEqual([]);
    expect(show(dataFileProblems('progress/data/koine-0.3/b.tsv', text, reg[1], r, new Set([3])))).toEqual([
      '3 spec-data-dialect field rows has the escape \\q, which the dialect does not know',
    ]);
    expect(show(dataFileProblems('progress/data/koine-0.3/c.tsv', 'x\n1\n', undefined, r, new Set([2])))).toEqual([
      '1 spec-data-header progress/data/koine-0.3/c.tsv has no row in the file table of progress/data/koine-0.3/README.md',
    ]);
    expect(show(dataFileProblems('progress/data/koine-0.3/b.tsv', 'path\trows\tmore\nok.md\t2\tz\n', reg[1], r, new Set([2])))).toEqual([
      '1 spec-data-header the header is path rows more, the README\'s file table registers path rows',
    ]);
  });

  it('compares a changed row of the file table with its file’s line 1', async () => {
    const files: Record<string, string> = { 'progress/data/koine-0.3/a.tsv': 'id\ttask\n', 'progress/data/koine-0.3/b.tsv': 'path\trows\n' };
    const read = async (p: string) => files[p];
    expect(show(await registerProblems(README_TABLE, 'progress/data/koine-0.3', r, read))).toEqual([
      '5 spec-data-register registers id task tasks date sha256 location count note for progress/data/koine-0.3/a.tsv, whose line 1 is id task',
    ]);
    expect(await registerProblems(README_TABLE, 'progress/data/koine-0.3', r, read, new Set([6]))).toEqual([]);
    expect(show(await registerProblems(README_TABLE, 'progress/data/koine-0.3', r, async () => undefined, new Set([6])))).toEqual(['6 spec-data-register progress/data/koine-0.3/b.tsv does not exist']);
  });
});

describe('the mechanism, on an invented repository', () => {
  const tmp = tempDir('record-gate');
  const root = join(tmp.dir, 'repos');
  const build = join(root, 'casxi-build');
  const cacheBefore = process.env.ATLAS_CACHE;
  const readmeData = ['# 数据', '', '| 文件 | 内容 | 列 | 维护 |', '| --- | --- | --- | --- |', '| [a.tsv](a.tsv) | x | `id`、`date` | y |', ''].join('\n');
  const base = {
    'docs/governance/metadata.md': SPEC, 'docs/governance/documents.md': DOCS, 'progress/README.md': README,
    'progress/data/koine-0.3/README.md': readmeData, 'progress/data/koine-0.3/a.tsv': 'id\tdate\nDD-212\t2026-12-01\nOD-D257\tx\n',
    'progress/data/koine-0.3/old.tsv': 'id\tdate\n1\t2026-12-01\n2\t2026-12-02\n3\t2026-12-03\n4\t2026-12-04\n',
  };
  let commit = '';
  beforeAll(() => {
    process.env.ATLAS_CACHE = 'off';
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    commitFiles(build, base, 'before', '2026-12-08T08:00:00Z');
    // old.tsv renamed to new.tsv with a line added (git diff -M pairs them).
    git(build, 'mv', 'progress/data/koine-0.3/old.tsv', 'progress/data/koine-0.3/new.tsv');
    commit = commitFiles(build, {
      'progress/data/koine-0.3/new.tsv': `${base['progress/data/koine-0.3/old.tsv']}5\t\\q\n`,
      'progress/history/koine/2026-12-08-a00-t02-batch2.md': record(['kind: batch', 'date: 2026-12-08', 'task: koine/0.3/A00/T02', 'batch: 2', 'criteria_checked: [D2]'], '本批勾选：D2', '', '# 批次记录'),
      'progress/data/koine-0.3/a.tsv': 'id\tdate\nDD-212\t2026-12-01\nOD-D257\tx\nDD-212\t2026-13-01\nDD-212\t\\q\n',
      'progress/data/koine-0.3/c.tsv': 'id\nDD-212\n',
      'progress/data/koine-0.3/README.md': `${readmeData.trimEnd()}\n| [d.tsv](d.tsv) | x | \`id\`、\`date\` | y |\n| [new.tsv](new.tsv) | x | \`id\`、\`date\` | y |\n`,
      'progress/data/koine-0.3/d.tsv': 'id\tdate\nDD-212\t2026-13-01\n',
    }, 'after', '2026-12-08T09:00:00Z');
    git(build, 'log', '--oneline', '-1');
  });
  afterAll(() => {
    if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cacheBefore;
    tmp.remove();
  });

  it('judges a new record from the day, a changed data file by its header and changed lines’ dialect, a new one whole', async () => {
    const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: root }, revs: { 'casxi-build': commit } });
    try {
      const ds = await specGate(opened.ctx!, ENTITIES, { from: FROM });
      expect(ds.map(d => `${d.src?.path}:${d.src?.line} ${d.code}`).sort()).toEqual([
        // a.tsv changed: line 4's bad date is not judged (OD-D280), line 5's escape is.
        'progress/data/koine-0.3/a.tsv:5 spec-data-dialect',
        'progress/data/koine-0.3/c.tsv:1 spec-data-header',
        // d.tsv new and registered by the changed README row: whole, by the general columns too.
        'progress/data/koine-0.3/d.tsv:2 spec-data-value',
        // new.tsv renamed from old.tsv with a line added: a changed file, only the dialect of line 6 (its ids are not judged).
        'progress/data/koine-0.3/new.tsv:6 spec-data-dialect',
        'progress/history/koine/2026-12-08-a00-t02-batch2.md:1 spec-record-required',
        'progress/history/koine/2026-12-08-a00-t02-batch2.md:1 spec-record-required',
      ]);
    } finally {
      opened.close();
    }
  });
});
