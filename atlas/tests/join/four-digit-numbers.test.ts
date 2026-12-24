// Finding and owner-decision numbers of four digits through the whole extractor (`npm run sync`; koine/0.4/A00/T00 D5):
// the pattern of each reader has its row in tests/lib/number-forms.test.ts, here one number of each kind goes from the
// pages and a record into the bundle. The sample tree (tests/lib/sample-tree.ts) gets, in two commits:
// 1. a status page with the rows of OD-D1000, DD-1000 and DD-1001, the batch record that registers both findings
//    (`findings`) and names OD-D1000 in its text, and a target-scope entry whose prerequisite is OD-D1000;
// 2. the page without the row of DD-1001.
// Every number is invented. No network.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Backlinks, Core, ScopeItem, Timeline } from '../../shared/model.ts';
import { extractSample, sampleFiles, sampleRepo } from '../lib/sample-tree.ts';
import { commitFiles, tempDir } from '../lib/temp-repo.ts';

const STATE = 'progress/projects/koine-0.1.md';
const SCOPE = 'plans/kyto-target-scope.md';
const RECORD = 'progress/history/koine/2026-11-20-g00-t00-batch1.md';

const text = (...lines: string[]) => `${lines.join('\n')}\n`;
const finding = (id: string) => `| ${id} | 2026-11-20 | OPEN | 开工 | 样例 | 建议 | — |`;
const statePage = (...findings: string[]) => text(
  '# koine 0.1 阶段：当前状态', '',
  '## 待负责人决定', '', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |',
  '| OD-D1000 | 规则页写在哪里 | `koine/0.1/G00/T00` D1 | 推荐甲 |', '',
  '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |',
  ...findings.map(finding),
);
const scopeEntries = text(
  '', '## 条目', '', '| 条目 | 内容 | 代码 | 需求编号 | 前提 | 落点（横握；翻盖；共用） | 状态 |', '| --- | --- | --- | --- | --- | --- | --- |',
  '| 显示验收 | 屏的验收 | S01 | — | 前提：`OD-D1000` | 横握 —；翻盖 —；共用 0.1 | 未实例化 |',
);
const record = text(
  '---', 'kind: batch', 'date: 2026-11-20', 'task: koine/0.1/G00/T00', 'batch: 1', 'criteria_checked: [D1]',
  'findings: [DD-1000, DD-1001]', '---', '',
  '本批勾选：D1', '', '# 批次记录：koine/0.1/G00/T00', '',
  '- 规则页照 OD-D1000 的推荐写。',
);
const lineOf = (page: string, part: string) => page.split('\n').findIndex(l => l.includes(part)) + 1;

const tmp = tempDir('four-digits');
let core: Core, backlinks: Backlinks, timeline: Timeline;
let scopePage = '';

beforeAll(async () => {
  const koine = join(tmp.dir, 'koine'), out = join(tmp.dir, 'data');
  scopePage = `${sampleFiles()[SCOPE]}${scopeEntries}`;
  sampleRepo(koine);
  commitFiles(koine, { [STATE]: statePage('DD-1000', 'DD-1001'), [RECORD]: record, [SCOPE]: scopePage }, 'the numbers', '2026-11-20T12:00:00Z');
  const head = commitFiles(koine, { [STATE]: statePage('DD-1000') }, 'the row of DD-1001 deleted', '2026-11-30T12:00:00Z');
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    ({ core } = await extractSample(koine, head, out));
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
    error.mockRestore();
  }
  const bundle = <T>(file: string) => JSON.parse(readFileSync(join(out, file), 'utf8')) as T;
  backlinks = bundle('backlinks.json');
  timeline = bundle('timeline.json');
}, 120_000);
afterAll(() => tmp.remove());

const entity = (id: string) => core.entities.find(e => e.id === id);

describe('four-digit numbers in a run of the extractor', () => {
  it('are entities: the rows of the page, and the finding whose row was deleted', () => {
    expect(entity('OD-D1000')).toMatchObject({ kind: 'owner-decision', project: 'koine', state: 'open', present: true });
    expect(entity('DD-1000')).toMatchObject({ kind: 'finding', project: 'koine', state: 'open', present: true });
    expect(entity('DD-1001')).toMatchObject({ kind: 'finding', project: 'koine', state: 'resolved', present: false });
  });

  it('have the record whose front matter registers them as their source', () => {
    for (const id of ['DD-1000', 'DD-1001']) expect(entity(id), id).toMatchObject({ sourceRecord: RECORD });
  });

  it('are linked where the record and the prerequisite cell name them', () => {
    for (const id of ['DD-1000', 'DD-1001']) expect(backlinks[id], id).toContainEqual({ from: RECORD, line: lineOf(record, 'findings:') });
    expect(backlinks['OD-D1000']).toContainEqual({ from: RECORD, line: lineOf(record, 'OD-D1000') });
    expect(backlinks['OD-D1000']).toContainEqual({ from: SCOPE, line: lineOf(scopePage, 'OD-D1000') });
    expect((entity('scope:kyto:显示验收') as ScopeItem | undefined)?.cells?.prerequisites?.map(c => c.refs.map(r => [r.relation, r.text]))).toEqual([[['前提', 'OD-D1000']]]);
  });

  it('have their events in the timeline', () => {
    const of = (id: string) => timeline.events.filter(e => e.entity === id).map(e => e.kind);
    expect(of('OD-D1000')).toEqual(['od-added']);
    expect(of('DD-1000')).toEqual(['finding-added']);
    expect(of('DD-1001')).toEqual(['finding-added', 'finding-removed']);
  });

  it('are no malformed numbers to any reader', () => {
    const codes = new Set(['od-bad-id', 'finding-bad-id', 'front-matter-value', 'join-finding-history-missing']);
    expect(core.diagnostics.filter(d => codes.has(d.code)).map(d => `${d.code} ${d.message}`)).toEqual([]);
  });
});
