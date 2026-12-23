// The mutation tests of the table types batch 3 reads differently (koine/0.3/A02/T01 D5, no 26–34 and 60–67 of the frozen
// list; harness.ts): the status page's (T08–T15, T54), the overview's (T16), the effectivity table (T55) and the ledger's
// snapshots (T56–T61), of a switched project. The narrative cells are reworded around their ids where the facts are now
// written, in the events the export holds and so on the rendered page, in the pointer page, and in the snapshot's files;
// a type without one has a paragraph before and after its table reworded, and one without text columns is read once.
// Nothing the readers make of them changes but the text shown, and the old reading is called for no switched project.
//
// The export is the importer's samples after koine's cutover (tests/ledger/fixture-read.ts), written as the agent writes it
// and read, like the pages, from memory: extractStatus, parsePlans and the join, without git and the other sources.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { Extras, snapshotFiles, type ExportView } from '../../ledger/export/snapshot.ts';
import { exportRenderer } from '../../ledger/import/render.ts';
import { join } from '../../extractor/join.ts';
import { parseCtx, Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import type { GitRepo } from '../../extractor/lib/git.ts';
import { ledgerViewOf } from '../../extractor/lib/ledger-view.ts';
import { withTableSpec } from '../../extractor/lib/spec.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { parsePlans } from '../../extractor/sources/plans.ts';
import { extractStatus } from '../../extractor/sources/status.ts';
import { findingRows } from '../../shared/ledger/findings.ts';
import { replay } from '../../shared/ledger/projection.ts';
import { spec } from '../ledger/agent-fixture.ts';
import { koineEvent, koinePlan, METADATA, openFinding, pointerPage, ReadRepo, sinceCutover, STAGES, tracking, TS, UNDONE } from '../ledger/fixture-read.ts';
import { joinInput } from '../lib/join-input.ts';
import { branchFiles, chain, type EventDraft } from '../lib/ledger-branch.ts';
import { differences, IDS, samples, statusWordings, type Reading } from './harness.ts';
import '../lib/spec-setup.ts';

type Files = Record<string, string>;
const PAGE = 'progress/projects/koine-0.3.md';
const PLAN = 'plans/koine-0.3.md';
const TABLE = 'docs/governance/tracking.md';
const OVERVIEW = 'progress/README.md';
const SNAPSHOT = 'snapshot/koine-0.3';
const RENDERED = `${SNAPSHOT}/status.md`;
const TASKS = ['G00/T03', 'G00/T04', 'A05/T00', 'A05/T01', 'A05/T02', 'C00/T05'].map(t => `koine/0.3/${t}`);

/** What one case changes: the events before the export is written, the branch's files after, and main's pages. */
interface Edit {
  events?(ev: EventDraft[]): void;
  add?: EventDraft[];
  ledger?(f: Files): void;
  main?(f: Files): void;
  /** The export writes no T56 (no plan view): the rendered page's rows are the import's, with its notes. */
  noTasks?: true;
}

let imported: EventDraft[] = [];
let head = '';
let main: Files = {};
beforeAll(async () => {
  const r = new ReadRepo();
  try {
    head = r.git('rev-parse', 'HEAD').trim();
    imported = (await r.exportAt(head)).events.map(e => ({ type: e.type, project: e.project, subject: e.subject, payload: e.payload as Record<string, unknown>, mode: e.mode, source: e.source as string }));
    main = {
      'docs/governance/metadata.md': METADATA, [TABLE]: tracking({ koine: ['0.3', '台账'] }), [PLAN]: koinePlan(), [PAGE]: pointerPage('koine', '0.3'),
      [OVERVIEW]: r.read(OVERVIEW).replace(/(\| casξ · koine \| )IN PROGRESS( \|)/, '$1见台账$2'),
    };
  } finally {
    r.remove();
  }
}, 120_000);

/** What the extractor reads of `e`'s files, and the calls of the old reading for koine. */
async function read(e: Edit): Promise<Reading & { old: string[] }> {
  const drafts = [...structuredClone(imported), ...sinceCutover(head), koineEvent('slots.set', 'koine', { slots: 5, decision: 'OD-D274', date: '2026-12-08', stage: '0.3' }), ...(e.add ?? [])];
  e.events?.(drafts);
  const events = chain(drafts);
  const view: ExportView = {
    columns: t => TS.names(t), stages: new Map(Object.entries(STAGES)), planTasks: (p, s) => (!e.noTasks && p === 'koine' && s === '0.3' ? TASKS : undefined),
    inActiveSlot: () => (e.noTasks ? undefined : true), render: exportRenderer(() => ({ spec, names: t => TS.names(t) })), findings: (p, i) => (p === 'koine' ? findingRows(spec, i.group, p) : undefined),
  };
  const ledger = branchFiles(events, Object.fromEntries(snapshotFiles(spec, replay(spec, events), Extras.from(spec, events), view, events).files));
  e.ledger?.(ledger);
  const pages = { ...main };
  e.main?.(pages);

  const [at, branch] = ['a'.repeat(40), 'b'.repeat(40)];
  const trees: Record<string, Files> = { [at]: pages, [branch]: ledger };
  const blob = (text: string) => createHash('sha1').update(text).digest('hex');
  const blobs = new Map(Object.values(trees).flatMap(t => Object.values(t)).map(t => [blob(t), t]));
  const build = {
    key: 'casxi-build', dir: '/invented',
    lsTree: async (sha: string) => Object.entries(trees[sha]).map(([path, text]) => ({ path, blob: blob(text), mode: '100644' })),
    readBlob: async (id: string) => blobs.get(id),
    readFile: async (sha: string, path: string) => trees[sha]?.[path],
    resolveHead: async () => ({ ref: 'ledger', sha: branch }),
    tryRun: async () => undefined,
  } as unknown as GitRepo;
  const snap = new Snapshot(build, at);
  const ctx = { build, buildHead: at, repos: {}, infos: [], snap, src: snap.src.bind(snap) } as unknown as ExtractCtx;
  return withTableSpec(TS, async () => {
    const export_ = await ledgerViewOf(ctx, {});
    const old = new OldReading(export_.rows);
    const status = await extractStatus(ctx, old);
    const plans = parsePlans({ [PLAN]: pages[PLAN], [OVERVIEW]: pages[OVERVIEW] }, parseCtx(at));
    const base = joinInput({ tasks: [{ id: IDS.task }], records: [], prs: [IDS.pr], adrs: [{ id: IDS.adr }], findings: [] });
    const others = base.plans.entities.filter(x => !plans.entities.some(y => y.id === x.id));
    const { core } = join({ ...base, plans: { ...plans, entities: [...plans.entities, ...others] }, status, ledger: export_, old });
    return { entities: core.entities, edges: core.edges, old: old.counts().filter(c => c.project === undefined && c.reason !== 'before-switch' || c.project === 'koine').map(c => `${c.name} ${c.reason}`) };
  });
}

// ---- where the wording goes ----

/** `text` after the heading `h` of a page. */
const after = (page: string, h: string, text: string) => {
  if (!`${page}\n`.includes(`\n${h}\n`)) throw new Error(`the page has no ${h}`);
  return page.replace(`\n${h}\n`, () => `\n${h}\n\n${text}\n`);
};
/** The imported rows of `fact` that `which` picks, their cell `col` set to the wording. */
const cell = (fact: string, which: (id: string, cells: string[]) => boolean, col: number) => (w: string): Edit => ({ events: ev => {
  const rows = ev.filter(x => x.type === 'genesis' && x.project === 'koine' && x.payload.fact === fact).map(x => x.payload.value as { id?: string; cells: string[] } & Record<string, unknown>).filter(v => which(v.id ?? '', v.cells));
  if (rows.length === 0) throw new Error(`no imported ${fact}`);
  for (const v of rows) {
    v.cells[col] = w;
    if (fact === 'finding.row') v[['origin', 'text', 'suggestion'][col - 3]] = w;
  }
} });
const every = () => true;
/** A paragraph under `h` of the pointer page and of the rendered page. */
const under = (h: string) => (w: string): Edit => ({ ledger: f => { f[RENDERED] = after(f[RENDERED], h, w); }, main: f => { f[PAGE] = after(f[PAGE], h, w); } });
const ASKED = { question: '甲', options: ['甲', '乙'], tasks: [UNDONE], criteria: [], asked_by: 'koine' };
const FOUND = { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: '`koine/0.3/A05/T01` 批 2', text: '甲', suggestion: '乙', assignees: [] };
const found = (payload: Record<string, unknown>) => openFinding('DD-234', '中', '甲', { payload: { ...FOUND, ...payload } });
/** The text columns `cols` of every row of the snapshot's file `name`. */
const column = (name: string, cols: readonly string[], add: EventDraft[] = []) => (w: string): Edit => ({ add, ledger: f => {
  const path = Object.keys(f).find(p => p === `${SNAPSHOT}/${name}`) ?? `snapshot/${name}`;
  const [header, ...rows] = f[path].trimEnd().split('\n').map(l => l.split('\t'));
  const at = cols.map(c => header.indexOf(c));
  if (rows.length === 0 || at.includes(-1)) throw new Error(`${path}: no row, or not the columns ${cols.join(', ')}`);
  f[path] = `${[header, ...rows.map(r => r.map((x, i) => (at.includes(i) ? w : x)))].map(r => r.join('\t')).join('\n')}\n`;
} });
const checkpoint = (w: string): Edit => ({ main: f => {
  f[PLAN] = f[PLAN].replace('\n## 推进队列\n', () => `\n## 版本检查点\n\n| ${TS.names('T03').join(' | ')} |\n| --- | --- | --- | --- | --- |\n| \`v0.3.0-dev.1\` | 规则 | G00/T03、G00/T04 | #1–#2 | — |\n\n## 推进队列\n`);
  f[PAGE] += `\n## 版本检查点\n\n${w}\n\n| ${TS.names('T11').join(' | ')} |\n| --- | --- | --- |\n| \`v0.3.0-dev.1\` | \`v0.3.0-dev.1\` → \`933c5aa\` | [记录](../history/koine/2026-12-08-checkpoint.md) |\n\n${w}\n`;
} });
const sampleRow = (w: string): Edit => ({ main: f => { f[PAGE] += `\n## 样件登记\n\n| ${TS.names('T15').join(' | ')} |\n| --- | --- | --- | --- | --- |\n| 开发板甲（样例） | ${w} | ${w} | 已开箱 | — |\n`; } });
/** The overview in the columns of the migration (状态, 继任), with a frozen project, and the two sentences `w` after its table. */
const overview = (w: string): Edit => ({ main: f => {
  f[OVERVIEW] = f[OVERVIEW].replace('| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n', '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n')
    .replace(/^\| (casξ · [a-z]+) \| ([^|]*) \| /gm, '| $1 | 进行 | $2 | 2026-11-05 | — | casxi-build | ')
    .replace(/\n*$/, `\n| casxi · System | 冻结 | — | 2026-11-03 | krepi | casxi-system | [归档](../docs/decisions/0074-a.md) |\n\n${w}\n`);
} });
/** The two sentences of the overview before the migration, and other wordings of them. */
const SENTENCES = [
  '各项目见上表（[ADR-0074](../docs/decisions/0074-a.md)）。',
  'casxi · System 于 2026-11-04 冻结，重新立项为 kalyx（[ADR-0074](../docs/decisions/0074-a.md)）。',
  'casxi · CAS 于 2026-11-06 冻结，在 kosmo 从地基重建（[ADR-0074](../docs/decisions/0074-a.md)）。',
  'casξ · kyma 于 2026-11-11 并入 krepi 并归档（[ADR-0074](../docs/decisions/0074-a.md)）。',
  'kamp、krino 与 kyklo 按 [ADR-0074](../docs/decisions/0074-a.md) 建仓，三者没有计划与进度页。',
];
const nextStep = (w: string) => `${w}\n\n1. \`${UNDONE}\`（${w.replace(/（.*?）/g, '')}）：${w}；剩余预算 M，≤3 PR，用 1。`;

/** A case: where the wording goes, by what the place is; a value that shows the table is read; the fields that show the text. */
interface Case { places: Record<string, (w: string) => Edit>; gives?: readonly [id: string, field: string]; shown?: readonly string[]; wordings?: readonly string[] }
const DECISION = ['owner-decision.title', 'owner-decision.question', 'owner-decision.recommendation'];
const wait = koineEvent('wait.set', UNDONE, { reason: 'ci', criteria: [], on: 'koine#893', until: 'CI 结果' });
const notice = koineEvent('notice.send', 'koine', { to: ['krepi'], about: 'koine#893', kind: 'consult' });
const CASES: Record<string, Case> = {
  T08: { places: { 'imported 说明': w => ({ ...cell('milestone.row', every, 3)(w), noTasks: true }), 'imported 说明, with T56': cell('milestone.row', every, 3) }, gives: ['koine/0.3/A05', 'note'], shown: ['milestone.note'] },
  T09: { places: { 'imported 说明': w => ({ ...cell('task.row', every, 3)(w), noTasks: true }), 'imported 说明, with T56': cell('task.row', every, 3) }, gives: [UNDONE, 'work'], shown: ['task.note'] },
  T10: { places: { 'a section on both pages': w => ({ ledger: f => { f[RENDERED] += `\n## 下一步\n\n${nextStep(w)}\n`; }, main: f => { f[PAGE] = after(f[PAGE], '## 下一步', nextStep(w)); } }) }, gives: [UNDONE, 'active'] },
  T11: { places: { 'before and after the table': checkpoint }, gives: ['koine@v0.3.0-dev.1', 'tagged'] },
  T12: {
    places: {
      'imported 待决定事项': cell('decision.row', id => id === 'OD-D290', 1), 'imported 推荐默认值': cell('decision.row', id => id === 'OD-D290', 3),
      'question and options': w => ({ add: [koineEvent('decision.open', 'OD-D292', { ...ASKED, question: w, options: [w, '乙'] })] }), 'before the table': under('## 待负责人决定'),
    },
    gives: ['OD-D290', 'question'], shown: DECISION,
  },
  T13: {
    places: {
      'imported 结论': cell('decision.row', id => id === 'OD-D274', 2), 'before the table': under('### 已决定'),
      answer: w => ({ add: [koineEvent('decision.open', 'OD-D292', ASKED), koineEvent('decision.answer', 'OD-D292', { answer: w, answered_by: 'owner', file: 'a.json', sha256: 'a'.repeat(64) })] }),
    },
    gives: ['OD-D274', 'decidedText'], shown: ['owner-decision.title', 'owner-decision.decidedText'],
  },
  T14: {
    places: {
      'imported 发现': cell('finding.row', id => id === 'DD-200', 4), 'imported 建议归属': cell('finding.row', id => id === 'DD-200', 5),
      来源: w => ({ add: [found({ origin: w })] }), 发现: w => ({ add: [found({ text: w })] }), 建议归属: w => ({ add: [found({ suggestion: w })] }),
      // the paragraph gave the source of a finding whose 来源 names no task and no PR
      'before the table': w => ({ ...under('## 发现登记')(w), add: [found({ origin: '（样例）' })] }),
    },
    gives: ['DD-200', 'text'], shown: ['finding.sourceText', 'finding.text', 'finding.title', 'finding.owner'],
  },
  T15: { places: { '依据 and 数量': sampleRow }, gives: ['sample:koine:1', 'basis'], shown: ['sample.basis', 'sample.quantity'] },
  T16: { places: { 'the sentences after the table': overview }, gives: ['system', 'frozenAt'], wordings: SENTENCES },
  T54: { places: { 'before the table': under('## 活动位数') }, gives: ['koine@0.3', 'activeSlots'] },
  T55: { places: { 'before and after the table': w => ({ main: f => { f[TABLE] = `${after(f[TABLE], '## 台账生效表', w)}\n${w}\n`; } }) }, gives: ['koine@0.3', 'activeSlots'] },
  T56: { places: { 'wait_on and until': column('tasks.tsv', ['wait_on', 'until'], [wait]) }, gives: [UNDONE, 'ledger.wait.on'], shown: ['task.ledger.wait.on', 'task.ledger.wait.until'] },
  T57: { places: { 'read once': () => ({}) }, gives: ['OD-D291', 'decidedText'] },
  T58: { places: { 'read once': () => ({}) } },
  T59: { places: { about: column('notices.tsv', ['about'], [notice]) } },
  T60: { places: { 'read once': () => ({}) }, gives: ['koine@0.3', 'activeSlots'] },
  T61: { places: { 'origin, text and suggestion': column('findings.tsv', ['origin', 'text', 'suggestion']) }, gives: ['DD-200', 'assignees'] },
};
/**
 * The frozen fields the parsers' results had at the start commit, by what the model has of them: a status row's 说明 is
 * the milestone's or the task's, and 下一步 is not read for a switched project.
 */
const NOW: Record<string, readonly string[]> = { T08: ['milestone.note'], T09: ['task.note'], T10: [] };

/** The value at the path `field` of the entity `id`. */
const valueOf = (r: Reading, [id, field]: readonly [string, string]): unknown =>
  field.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], r.entities.find(e => e.id === id));

describe('a table of a switched project, its narrative cells reworded', () => {
  const cases = samples(readFileSync(new URL('../../../progress/data/koine-0.3/a02-t01-samples.tsv', import.meta.url), 'utf8'), '表类型')
    .map(c => ({ ...c, type: c.name.split(' ')[0] })).filter(c => CASES[c.type] !== undefined);

  it('has a case for the 17 types of the batch', () => {
    expect(cases.map(c => Number(c.no))).toEqual([26, 27, 28, 29, 30, 31, 32, 33, 34, 60, 61, 62, 63, 64, 65, 66, 67]);
    expect(cases.map(c => c.type)).toEqual(Object.keys(CASES));
    // every field the frozen list says may show the text is one the case expects to
    for (const c of cases) expect([c.no, (NOW[c.type] ?? c.verbatim).filter(f => !(CASES[c.type].shown ?? []).includes(f))]).toEqual([c.no, []]);
  });

  it.each(cases)('no $no: $name', async ({ type }) => {
    const { places, gives, shown = [], wordings } = CASES[type];
    const verbatim = new Set<string>(), other: string[] = [];
    for (const [place, edit] of Object.entries(places)) {
      for (const words of wordings ? [wordings] : [statusWordings(IDS.finding, IDS.decision), statusWordings('DD-200', 'OD-D290')]) {
        const at = new Map<string, Awaited<ReturnType<typeof read>>>();
        for (const w of words) at.set(w, await read(edit(w)));
        if (gives) expect(valueOf(at.get(words[0])!, gives), `${place}: ${gives.join(' ')}`).toBeTruthy();
        expect([...at.values()].flatMap(r => r.old), `${place}: calls of the old reading`).toEqual([]);
        const got = differences(w => at.get(w)!, shown, words);
        got.verbatim.forEach(f => verbatim.add(f));
        other.push(...got.other.map(o => `${place}, ${o}`));
      }
    }
    expect({ verbatim: [...verbatim].sort(), other }).toEqual({ verbatim: [...shown].sort(), other: [] });
  }, 60_000);
});
