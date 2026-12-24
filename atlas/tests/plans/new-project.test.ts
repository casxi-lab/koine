// A project founded by its row of the project key table, with no tables of its own (koine/0.3/A02/T02 D3): its target
// scope is read as the spec's L02 and L07 say, by the generic reader (extractor/sources/plans-scope.ts parseCodeScope),
// into the shared model (shared/model.ts ScopeItem, ScopeCells), and the gate places L02 and L07 on its page by the
// path patterns of the summary's 所在页 (extractor/spec-gate.ts typesOn). The project is kamp, a repository-only
// project of the key table, founded here by filling in its row as a founding PR would (the D4 fixture of batch 2 is
// another); the spec is the fixture page with that row changed, the pages are invented.

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity, ScopeItem } from '../../shared/model.ts';
import { configureIds, idKeys, parseWorkId, type IdKeys } from '../../shared/ids.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { foundedProjects, projectNames } from '../../extractor/lib/projects.ts';
import { parseTableSpec, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { vocab } from '../../extractor/lib/vocab.ts';
import { parsePlans } from '../../extractor/sources/plans.ts';
import { rulesFromTexts, tableProblems, typesOn } from '../../extractor/spec-gate.ts';
import { parseMd } from '../../parse/md.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';

const ctx = parseCtx('0'.repeat(40));
const KAMP_ROW = '| `kamp` | kamp | — | — | — | — | — |';
/** kamp's row as a founding PR writes it: finding prefix, decision letter, stream letters and code shape. */
const FOUNDED_ROW = '| `kamp` | kamp | `QD` | `Q` | `N`、`W` | `[A-Z]{1}[0-9]{2}` | 否 |';
const found = (text: string) => {
  expect(text.split(KAMP_ROW).length).toBe(2);
  return text.replace(KAMP_ROW, FOUNDED_ROW);
};
const specOf = (text: string): TableSpec => parseTableSpec(text, ctx).spec!;

const PLAN = [
  '# kamp 交付计划', '', '## 版本', '',
  '| 版本 | 主题 | 要点 | 配对与外部前提 | 计划与状态 |', '| --- | --- | --- | --- | --- |',
  '| 0.1 | 地基 | 数值核心与二维绘图 | — | [阶段计划](kamp-0.1.md)，已实例化 |',
  '| 0.2 | 扩展 | 三维绘图 | — | [目标全集](kamp-target-scope.md)，未实例化 |', '',
].join('\n');
const SCOPE = [
  '# kamp 目标全集', '', '## 代码目录', '', '### N 数值', '',
  '| 代码 | 名称 | 落点 |', '| --- | --- | --- |',
  '| N01 | 数值核心 | 0.1（`kamp/0.1/N00/T01`） |',
  '| N02 | 绘图 | 0.1、0.2 |',
  '| NX1 | 形状不对 | 0.2 |', '',
  '## 拆分的代码', '', '| 代码 | 名称 | 各部分的落点 |', '| --- | --- | --- |',
  '| N02 | 绘图 | 0.1：二维（`kamp/0.1/W00`）；0.2：三维 |', '',
].join('\n');
const FILES = { 'plans/kamp.md': PLAN, 'plans/kamp-target-scope.md': SCOPE };

/** Run `fn` as a run on `spec` does: the spec the run's, shared/ids.ts configured from it (extractor/main.ts buildBundle). */
function onSpec<T>(spec: TableSpec, fn: () => T): T {
  const before: IdKeys = idKeys();
  configureIds(vocab(spec).ids);
  try {
    return withTableSpec(spec, fn);
  } finally {
    configureIds(before);
  }
}

const item = (items: readonly ScopeItem[], id: string) => {
  const i = items.find(x => x.id === id);
  expect(i, id).toBeDefined();
  return i!;
};

describe('a founded project without tables of its own: its target scope read by L02 and L07 (D3)', () => {
  const founded = specOf(found(SPEC_PAGE_TEXT));

  it('is founded by its row of the key table, after kyto in the table\'s order', () => {
    expect(foundedProjects(founded)).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'koine']);
    expect(projectNames(founded).streams.kamp).toBe('NW');
    expect(onSpec(founded, () => parseWorkId('kamp/0.1/N00/T01'))).toMatchObject({ project: 'kamp', stage: '0.1', isTask: true });
  });

  it('reads its codes, landings, split parts and instantiation ids into the model', () => {
    const part = onSpec(founded, () => parsePlans(FILES, ctx));
    const items = part.entities.filter((e): e is ScopeItem & Entity => e.kind === 'scope-item' && e.project === 'kamp');
    expect(items.map(i => i.id)).toEqual(['scope:kamp:N01', 'scope:kamp:N02']);
    const n01 = item(items, 'scope:kamp:N01'), n02 = item(items, 'scope:kamp:N02');
    expect([n01.code, n01.domain, n01.versions]).toEqual(['N01', 'N 数值', ['kamp@0.1']]);
    expect(n01.cells?.landing).toEqual([
      { items: [{ kind: 'version', text: '0.1', versions: ['kamp@0.1'] }], versions: ['kamp@0.1'], instantiatedAs: ['kamp/0.1/N00/T01'] },
    ]);
    expect(n02.cells?.versions).toEqual(['kamp@0.1', 'kamp@0.2']);
    expect(n02.cells?.split?.map(p => [p.name, p.versions, p.instantiatedAs ?? null])).toEqual([
      ['二维', ['kamp@0.1'], ['kamp/0.1/W00']], ['三维', ['kamp@0.2'], null],
    ]);
    // The code shape is the key table's: NX1 is not a code of kamp, and the page gives nothing else.
    expect(part.diagnostics.filter(d => d.src?.path === 'plans/kamp-target-scope.md').map(d => `${d.code} ${d.message}`)).toEqual([
      'scope-code plans/kamp-target-scope.md: "NX1" is not a code',
    ]);
  });

  it('does not read the pages of a project not founded (OD-D356)', () => {
    const part = onSpec(specOf(SPEC_PAGE_TEXT), () => parsePlans(FILES, ctx));
    expect(part.entities.filter(e => e.project === 'kamp')).toEqual([]);
  });
});

describe('the gate on its target scope: L02 and L07 placed by the 所在页 path patterns (D3)', () => {
  const SPEC = found(readFileSync(new URL('../fixtures/spec-gate/metadata.md', import.meta.url), 'utf8'));
  const DOCS = readFileSync(new URL('../fixtures/spec-gate/documents.md', import.meta.url), 'utf8');
  const ENTITIES = [
    { kind: 'version', id: 'kamp@0.1', project: 'kamp', version: '0.1' },
    { kind: 'version', id: 'kamp@0.2', project: 'kamp', version: '0.2' },
  ] as unknown as Entity[];
  const r = rulesFromTexts({ spec: SPEC, documents: DOCS }, ENTITIES, ctx)!;
  let before: IdKeys;
  beforeAll(() => {
    before = idKeys();
    configureIds(vocab(r.spec).ids);
  });
  afterAll(() => configureIds(before));

  it('places L02 and L07 on plans/<项目>-target-scope.md', () => {
    expect(r.places.get('L02')!.patterns.map(p => p.source)).toEqual(['^plans\\/[a-z]+-target-scope\\.md$']);
    expect(typesOn('plans/kamp-target-scope.md', r)).toEqual(expect.arrayContaining(['L02', 'L07']));
    expect(typesOn('plans/kosmo-target-scope.md', r)).toEqual(expect.arrayContaining(['L02', 'L07']));
    expect(typesOn('plans/krepi-target-codes.md', r)).toContain('L07');
  });

  it('judges its codes by its row of the key table and its landings by 三格的文法', () => {
    const problems = tableProblems('plans/kamp-target-scope.md', parseMd(SCOPE), r, false);
    expect(problems.map(p => `${p.line} ${p.code} ${p.message}`)).toEqual([
      '11 spec-cell-value L02: column 代码 (代码): "NX1" is not a code of kamp',
    ]);
  });
});
