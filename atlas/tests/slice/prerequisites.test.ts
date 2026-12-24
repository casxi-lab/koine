// The slice command's `prerequisite` segments (slice/main.ts, shared/slice.ts): the rows of the
// prerequisite tables (T06) in which a task or one of its criteria waits, read from the bundle's
// edges: a row of the project's own table (前提, and 锁定 as `locks`), one segment however many of
// the task's criteria wait in it, in the order of the rows; rows of kyto 0.1's variant whose
// prerequisite is in another project, written 同上, or in which the task itself waits (no criterion
// named); a prerequisite that is also an acceptance dependency (its dependency segments once, the
// row once, before them and the context segments); the edges that give no row (a mention in the
// task's own row, a version summary, another task's rows, rows in which others wait on the task); the cap
// (the dependencies and the context segments cut before the rows, a dropped row listed with its note);
// the text output; and the slices of tasks without prerequisites, unchanged. Inputs: small bundles
// built here (core.json with the edges the extractor reads from such tables, and text shards);
// CASXI_REPOS is an empty directory, so no repository is read.

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Core, Edge, Entity } from '../../shared/model.ts';
import type { Slice } from '../../shared/slice.ts';
import { CAP, slice } from '../../slice/main.ts';
import { at, doc, record, SHA, writeBundle, type DocSpec } from './bundle.ts';

let tmp: string;
let ENV: Record<string, string>;
beforeAll(async () => {
  tmp = await mkdtemp(join(tmpdir(), 'atlas-slice-prereq-'));
  await mkdir(join(tmp, 'no-repos'));
  ENV = { CASXI_REPOS: join(tmp, 'no-repos') };
});
afterAll(async () => {
  await rm(tmp, { recursive: true, force: true });
});

// ------------------------------------------------------------------------------------------------
// koine 0.9: a prerequisite table of the header T06 has after the migration

const X = 'koine/0.9/A00/T00', T = 'koine/0.9/A00/T01', Y = 'koine/0.9/A00/T02', Z = 'koine/0.9/A00/T03', D = 'koine/0.9/A00/T04';
const KPLAN = 'plans/koine-0.9.md', KSTATUS = 'progress/projects/koine-0.9.md';

const PLAN = [
  '# koine 0.9',                                                                                       // 1
  '',
  '## 依赖',                                                                                           // 3
  '',
  '| 等待的判据 | 前提 | 关系 | 未满足时 |',                                                         // 5
  '| --- | --- | --- | --- |',
  `| \`${T}#D3\` | \`kalyx@v0.1.0\` | 锁定 | 标签未出时记 BLOCKED |`,                                // 7: T locks a tag
  `| \`${Y}#D1\` | \`${X}#D1\` | 前提 | Y 不开工 |`,                                                    // 8: another task's row
  `| \`${T}#D1\`、\`${T}#D2\` | \`${X}#D1\`、\`krepi「存储栈」\` | 前提 | T 不开工 |`,                 // 9: two of T's criteria
  `| \`${D}#D1\` | \`${X}#D1\` | 前提 | D 等 X 的 D1 |`,                                               // 10: D's, X is also its dependency
  '',
  '## 任务',                                                                                           // 12
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  `| ${X} | 读法 | — | D1：读出。 | — | S |`,                                                         // 16
  `| ${T} | 接入 | — | D1：前提：\`kyto/0.1/H00\` 可用。<br>D2：等 \`kosmo/0.1/F00/T00\` 合入（跨项目）。<br>D3：锁定 kalyx 标签 \`v0.1.0\`。 | — | S |`, // 17
  `| ${Y} | 别的 | — | D1：写完。 | — | S |`,                                                         // 18
  `| ${Z} | 无前提 | \`${X}\` | D1：写完。 | — | S |`,                                                 // 19
  `| ${D} | 依赖且前提 | \`${X}\` | D1：写完。 | — | S |`,                                             // 20
];
const STATUS = [
  '# koine 0.9 阶段：当前状态', '', '## 任务', '',                                                      // 1–4
  '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
  `| ${X} | IN PROGRESS | NOT RUN | 批 1 |`,                                                          // 7
  `| ${T} | PLANNED | NOT RUN | 等前提 |`,                                                            // 8
  `| ${D} | PLANNED | NOT RUN | 等 X |`,                                                              // 9
];
const XB1 = record('progress/history/koine/2026-12-01-a00-t00-batch1.md', 'batch', '2026-12-01', X, '本批勾选：D1');
const DSTART = record('progress/history/koine/2026-12-02-a00-t04-start.md', 'start', '2026-12-02', D, undefined,
  { context: ['docs/notes.md'] }, ['context:', '  - docs/notes.md']);
const NOTES = ['# Notes', '', ...Array.from({ length: 8 }, (_, i) => `- note ${i + 1}`)];
// The start-record template has the `context` key, so D's start record is read for it.
const TEMPLATE = doc('templates/task-start.md', ['---', 'context: []', '---', '', '# 开工记录'], { frontMatter: { context: [] } });

const edge = (from: string, to: string, kind: Edge['kind'], line: number, extra: Partial<Edge> = {}): Edge =>
  ({ from, to, kind, structured: true, label: to, src: at(KPLAN, line), ...extra });
/** The edges of the koine page as the extractor gives them (extractor/sources/plans-stage.ts), and others that give no row. */
const KEDGES: Edge[] = [
  edge(`${T}#D3`, 'kalyx@v0.1.0', 'locks', 7, { unmet: '标签未出时记 BLOCKED' }),
  edge(`${Y}#D1`, `${X}#D1`, 'criterion-prereq', 8, { unmet: 'Y 不开工' }),
  edge(`${T}#D1`, `${X}#D1`, 'criterion-prereq', 9, { unmet: 'T 不开工' }),
  edge(`${T}#D1`, 'scope:krepi:存储栈', 'criterion-prereq', 9, { label: 'krepi「存储栈」（跨项目）', unmet: 'T 不开工' }),
  edge(`${T}#D2`, `${X}#D1`, 'criterion-prereq', 9, { unmet: 'T 不开工' }),
  edge(`${T}#D2`, 'scope:krepi:存储栈', 'criterion-prereq', 9, { label: 'krepi「存储栈」（跨项目）', unmet: 'T 不开工' }),
  edge(`${D}#D1`, `${X}#D1`, 'criterion-prereq', 10, { unmet: 'D 等 X 的 D1' }),
  // T's own row: what its text names is a mention and gives no row.
  edge(T, 'kyto/0.1/H00', 'cross-ref', 17, { structured: false }),
  edge(T, 'kosmo/0.1/F00/T00', 'cross-ref', 17, { structured: false }),
  // A version summary, and the acceptance dependencies.
  { from: 'koine@0.9', to: 'krepi@0.1', kind: 'criterion-prereq', structured: true, aggregate: { count: 2, structured: 2 }, label: '判据级前提 ×2', src: at(KPLAN, 9) },
  { from: Z, to: X, kind: 'depends', structured: true, src: at(KPLAN, 19) },
  { from: D, to: X, kind: 'depends', structured: true, src: at(KPLAN, 20) },
];

const version = (id: string, plan: string, statusPage?: string) =>
  ({ id, kind: 'version', title: id, project: id.split('@')[0], milestones: [], checkpoints: [], scopeItems: [], stages: [], plan, ...(statusPage ? { statusPage } : {}) }) as unknown as Entity;
function task(id: string, line: number, fields: Record<string, unknown> = {}, plan = KPLAN): Entity {
  const [project, v, m] = id.split('/');
  return {
    id, kind: 'task', title: `task ${id.slice(-3)}`, project, version: `${project}@${v}`, milestone: `${project}/${v}/${m}`, stream: m[0],
    deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '', budget: { raw: '' }, work: 'PLANNED', result: 'NOT RUN',
    statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at(plan, line), ...fields,
  } as unknown as Entity;
}
const crit = (id: string, n: number) => Array.from({ length: n }, (_, i) => `${id}#D${i + 1}`);

const KDOCS: DocSpec[] = [doc(KPLAN, PLAN), doc(KSTATUS, STATUS), doc('docs/notes.md', NOTES), TEMPLATE, XB1, DSTART];
const KENTITIES: Entity[] = [
  version('koine@0.9', KPLAN, KSTATUS),
  task(X, 16, { criteria: crit(X, 1), records: [XB1.entity.id] }),
  task(T, 17, { criteria: crit(T, 3) }),
  task(Y, 18, { criteria: crit(Y, 1) }),
  task(Z, 19, { criteria: crit(Z, 1), deps: [X] }),
  task(D, 20, { criteria: crit(D, 1), deps: [X], records: [DSTART.entity.id] }),
  ...KDOCS.map(d => d.entity),
];

// ------------------------------------------------------------------------------------------------
// kyto 0.1: the variant without 关系, a prerequisite in another project, 同上

const K0 = 'kyto/0.1/E00/T00', K1 = 'kyto/0.1/E00/T01', KM = 'kyto/0.1/M00/T01', KB = 'kyto/0.1/M00/T02', KR = 'krepi/0.1/F01/T04';
const YPLAN = 'plans/kyto-0.1.md';
const KYTO = [
  '# kyto 0.1', '', '## 依赖', '',                                                                      // 1–4
  '| 等待的判据 | 前提 | 未满足时 |', '| --- | --- | --- |',
  `| 横握产品屏的选型 ADR（\`${K0}\` D5） | \`${KR}\` 的 ADR（其 D4）已合入（跨项目）；横握形态 ADR（\`${KM}\` D4）已合入（项目内） | 交付 D1–D4 后记 BLOCKED |`, // 7
  `| 横握键盘的选型 ADR（\`${K1}\` D5） | 同上 | 同上 |`,                                              // 8
  `| 翻盖形态（\`${KB}\`） | \`${K0}\` 的提案已合入（项目内） | 同上 |`,                                // 9: no criterion, the task waits
  '', '## 任务', '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
  `| ${K0} | 屏 | — | D5：选型 ADR。 | — | S |`,                                                       // 15
  `| ${K1} | 键盘 | — | D5：选型 ADR。 | — | S |`,                                                     // 16
  `| ${KM} | 形态 | — | D4：形态 ADR。 | — | S |`,                                                     // 17
  `| ${KB} | 形态 | — | D1：尺寸。 | — | S |`,                                                         // 18
];
const yedge = (from: string, to: string, line: number, lbl: string): Edge =>
  ({ from, to, kind: 'criterion-prereq', structured: true, label: lbl, src: at(YPLAN, line), unmet: '交付 D1–D4 后记 BLOCKED' });
const YEDGES: Edge[] = [
  yedge(`${K0}#D5`, `${KR}#D4`, 7, `${KR} 的 ADR（其 D4）已合入（跨项目）`), yedge(`${K0}#D5`, `${KM}#D4`, 7, `横握形态 ADR（${KM} D4）已合入（项目内）`),
  // 同上: the extractor gives the row above's prerequisites, from this row's line.
  yedge(`${K1}#D5`, `${KR}#D4`, 8, `${KR} 的 ADR（其 D4）已合入（跨项目）`), yedge(`${K1}#D5`, `${KM}#D4`, 8, `横握形态 ADR（${KM} D4）已合入（项目内）`),
  // A waiting cell that names no criterion: the edge starts at the task.
  yedge(KB, K0, 9, `${K0} 的提案已合入（项目内）`),
];
const YDOCS: DocSpec[] = [doc(YPLAN, KYTO)];
const YENTITIES: Entity[] = [
  version('kyto@0.1', YPLAN),
  task(K0, 15, { criteria: [`${K0}#D5`] }, YPLAN), task(K1, 16, { criteria: [`${K1}#D5`] }, YPLAN), task(KM, 17, { criteria: [`${KM}#D4`] }, YPLAN),
  task(KB, 18, { criteria: [`${KB}#D1`] }, YPLAN),
  ...YDOCS.map(d => d.entity),
];

// ------------------------------------------------------------------------------------------------

/** A bundle of `entities` and `docs` with `edges`. */
async function bundle(name: string, entities: Entity[], docs: DocSpec[], edges: Edge[]): Promise<string> {
  const dir = await writeBundle(join(tmp, name, 'data'), entities, docs);
  const core = JSON.parse(await readFile(join(dir, 'core.json'), 'utf8')) as Core;
  await writeFile(join(dir, 'core.json'), JSON.stringify({ ...core, edges }));
  return dir;
}
async function json(id: string, dir: string): Promise<Slice> {
  const r = await slice([id, '--data', dir, '--json'], ENV);
  expect(r.stderr).toBe('');
  expect(r.code).toBe(0);
  return JSON.parse(r.stdout) as Slice;
}
const text = async (id: string, dir: string) => (await slice([id, '--data', dir], ENV)).stdout.split('\n');

/** The source fields and size of one line of a document at SHA, kept whole. */
function line(path: string, all: string[], n: number) {
  const t = `${all[n - 1]}\n`;
  const bytes = Buffer.byteLength(t);
  return { repo: 'casxi-build', path, sha: SHA, line: n, endLine: n, bytes, keptBytes: bytes, text: t };
}
const prereqs = (s: Slice) => s.segments.filter(x => x.kind === 'prerequisite');

describe('prerequisite segments', () => {
  let kdata: string, ydata: string;
  beforeAll(async () => {
    kdata = await bundle('koine', KENTITIES, KDOCS, KEDGES);
    ydata = await bundle('kyto', YENTITIES, YDOCS, YEDGES);
  });

  it('takes each row of the project\'s table in which the task\'s criteria wait, once, in the order of the rows', async () => {
    const s = await json(T, kdata);
    expect(prereqs(s)).toEqual([
      { kind: 'prerequisite', id: `${T}#D3`, prerequisite: { waiting: [`${T}#D3`], on: ['kalyx@v0.1.0'], relation: 'locks' }, ...line(KPLAN, PLAN, 7) },
      // Two criteria and two prerequisites, one row: one segment. Not Y's row, and nothing of T's own row.
      {
        kind: 'prerequisite', id: `${T}#D1`, prerequisite: { waiting: [`${T}#D1`, `${T}#D2`], on: [`${X}#D1`, 'scope:krepi:存储栈'], relation: 'criterion-prereq' },
        ...line(KPLAN, PLAN, 9),
      },
    ]);
    // After the task's own segments, as the last ones here; what the task row's text says stays in it.
    expect(s.segments.map(x => x.kind)).toEqual(['task-row', 'status-row', 'prerequisite', 'prerequisite']);
    expect(s.bytes).toBe(s.segments.reduce((n, x) => n + x.bytes, 0));
    // Y's row is Y's.
    expect(prereqs(await json(Y, kdata)).map(x => [x.line, x.prerequisite])).toEqual([[8, { waiting: [`${Y}#D1`], on: [`${X}#D1`], relation: 'criterion-prereq' }]]);
  });

  it('takes the row of a prerequisite in another project as written, 同上 too, with what it stands for', async () => {
    const own = await json(K0, ydata);
    expect(prereqs(own)).toEqual([
      { kind: 'prerequisite', id: `${K0}#D5`, prerequisite: { waiting: [`${K0}#D5`], on: [`${KR}#D4`, `${KM}#D4`], relation: 'criterion-prereq' }, ...line(YPLAN, KYTO, 7) },
    ]);
    const same = await json(K1, ydata);
    expect(prereqs(same)).toEqual([
      { kind: 'prerequisite', id: `${K1}#D5`, prerequisite: { waiting: [`${K1}#D5`], on: [`${KR}#D4`, `${KM}#D4`], relation: 'criterion-prereq' }, ...line(YPLAN, KYTO, 8) },
    ]);
    expect(prereqs(same)[0].text).toContain('| 同上 | 同上 |');
    // A row in which the task itself waits.
    expect(prereqs(await json(KB, ydata)).map(x => [x.id, x.line, x.prerequisite])).toEqual([[KB, 9, { waiting: [KB], on: [K0], relation: 'criterion-prereq' }]]);
  });

  it('gives a prerequisite that is also a dependency its row and its dependency segments once each, in that order, before the context', async () => {
    const s = await json(D, kdata);
    const shape = s.segments.map(x => [x.kind, x.part ?? '', x.path, x.line]);
    expect(shape).toEqual([
      ['task-row', '', KPLAN, 20],
      ['status-row', '', KSTATUS, 9],
      ['record', '', DSTART.entity.id, 9],
      ['prerequisite', '', KPLAN, 10],
      ['dependency', 'row', KPLAN, 16],
      ['dependency', 'status', KSTATUS, 7],
      ['dependency', 'record', XB1.entity.id, 9],
      ['context', '', 'docs/notes.md', 1],
    ]);
    expect(prereqs(s)[0].prerequisite).toEqual({ waiting: [`${D}#D1`], on: [`${X}#D1`], relation: 'criterion-prereq' });
  });

  it('writes each row under its line, with who waits on what; a dropped row is listed with the same note', async () => {
    const t = await text(T, kdata);
    expect(t).toContain(`=== prerequisite  casxi-build ${KPLAN}:7 @${SHA.slice(0, 7)}  ${line(KPLAN, PLAN, 7).bytes} bytes; waiting ${T}#D3; locks kalyx@v0.1.0`);
    const row = `=== prerequisite  casxi-build ${KPLAN}:9 @${SHA.slice(0, 7)}  ${line(KPLAN, PLAN, 9).bytes} bytes; waiting ${T}#D1, ${T}#D2; on ${X}#D1, scope:krepi:存储栈`;
    expect(t[t.indexOf(row) + 1]).toBe(PLAN[8]);
    // D's row filled to the cap: the prerequisite row and the context segment are dropped.
    const [head, tail] = [`| ${D} | `, ` | \`${X}\` | D1：写完。 | — | S |`];
    const big = PLAN.map((l, i) => (i === 19 ? `${head}${'x'.repeat(CAP - 10 - Buffer.byteLength(`${head}${tail}\n`))}${tail}` : l));
    const docs = KDOCS.map(d => (d.entity.id === KPLAN ? doc(KPLAN, big) : d));
    const full = await bundle('koine-full', [...KENTITIES.filter(e => e.id !== KPLAN), docs[0].entity], docs, KEDGES);
    const s = await json(D, full);
    expect(s.segments.filter(x => x.cut === 'dropped').map(x => x.kind)).toEqual(['status-row', 'record', 'prerequisite', 'dependency', 'dependency', 'dependency', 'context']);
    expect(await text(D, full)).toContain(`dropped  prerequisite  casxi-build ${KPLAN}:10 @${SHA.slice(0, 7)}  ${line(KPLAN, big, 10).bytes} bytes; waiting ${D}#D1; on ${X}#D1`);
  });

  it('keeps the rows within the cap ahead of the context segments, which are cut first', async () => {
    // D's notes grown past the cap: the context segment is cut, the row kept whole.
    const notes = ['# Notes', '', ...Array.from({ length: 4000 }, (_, i) => `- note ${i + 1} ${'y'.repeat(20)}`)];
    const docs = KDOCS.map(d => (d.entity.id === 'docs/notes.md' ? doc('docs/notes.md', notes) : d));
    const over = await bundle('koine-over', [...KENTITIES.filter(e => e.id !== 'docs/notes.md'), docs[2].entity], docs, KEDGES);
    const s = await json(D, over);
    expect(s.truncated).toBe(true);
    expect(s.segments.map(x => [x.kind, x.cut ?? 'whole'])).toEqual([
      ['task-row', 'whole'], ['status-row', 'whole'], ['record', 'whole'], ['prerequisite', 'whole'],
      ['dependency', 'whole'], ['dependency', 'whole'], ['dependency', 'whole'], ['context', 'truncated'],
    ]);
    expect(s.keptBytes).toBeLessThanOrEqual(CAP);
  });

  it('over the cap, keeps the rows whole and cuts the dependencies (DD-375)', async () => {
    // X's plan row filled to the cap: what D waits on is kept, the row of its dependency is not.
    const big = PLAN.map((l, i) => (i === 15 ? `| ${X} | ${'x'.repeat(CAP)} | — | D1：读出。 | — | S |` : l));
    const docs = KDOCS.map(d => (d.entity.id === KPLAN ? doc(KPLAN, big) : d));
    const over = await bundle('koine-dep-over', [...KENTITIES.filter(e => e.id !== KPLAN), docs[0].entity], docs, KEDGES);
    const s = await json(D, over);
    expect(prereqs(s)).toEqual([
      { kind: 'prerequisite', id: `${D}#D1`, prerequisite: { waiting: [`${D}#D1`], on: [`${X}#D1`], relation: 'criterion-prereq' }, ...line(KPLAN, big, 10) },
    ]);
    expect(s.segments.filter(x => x.kind === 'dependency').map(x => [x.part, x.cut])).toEqual([['row', 'dropped'], ['status', 'dropped'], ['record', 'dropped']]);
    // The text output: the row under its line, then the dependencies as dropped.
    const t = await text(D, over);
    expect(t[t.findIndex(l => l.startsWith('=== prerequisite ')) + 1]).toBe(big[9]);
    expect(t.filter(l => l.startsWith('dropped  ')).map(l => l.split('  ')[1])).toEqual([`dependency ${X} row`, `dependency ${X} status`, `dependency ${X} record`, 'context docs/notes.md']);
  });

  it('leaves the slices of tasks without prerequisite rows as they were, byte for byte', async () => {
    // Without the edges, the same bundle: no prerequisite segments anywhere.
    const none = await bundle('koine-none', KENTITIES, KDOCS, KEDGES.filter(e => e.kind === 'depends'));
    const ynone = await bundle('kyto-none', YENTITIES, YDOCS, []);
    // Z waits on nothing; X and KM are only waited on (the rows in which others wait on a task are
    // not its). The others have rows of their own, and none without the edges.
    for (const [id, a, b] of [[Z, kdata, none], [X, kdata, none], [KM, ydata, ynone]] as const) {
      for (const flag of [[], ['--json']]) {
        const with_ = await slice([id, '--data', a, ...flag], ENV);
        const without = await slice([id, '--data', b, ...flag], ENV);
        expect(with_.code).toBe(0);
        expect(with_.stdout).toBe(without.stdout);
      }
    }
    for (const [id, dir] of [[T, none], [Y, none], [D, none], [K0, ynone], [K1, ynone], [KB, ynone]] as const) {
      expect(prereqs(await json(id, dir))).toEqual([]);
    }
  });
});
