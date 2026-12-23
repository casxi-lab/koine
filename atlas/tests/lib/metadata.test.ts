// The tables of koine's docs/governance/metadata.md (extractor/lib/metadata.ts) and the keys the
// extractor checks with them: they come only from the page, so a key added to the page's table is
// known, a key taken out is reported, and without the page nothing is checked. The values of three
// keys come only from it too: an ADR's `status`, the `lifecycle` of the four kinds and a sample
// record's `event`; a value taken out of the page's cell is no longer written into the entity, and
// a value the model's type does not have is an error.
//
// Fixtures: tests/fixtures/lib/metadata.md is koine's docs/governance/metadata.md as koine@5de7af56 has it (koine/0.3/A01/T00
// batch 1, before the ## 台账 section and T55–T60 of koine#886,
// but for krino's row, as spec-setup.ts says)
// (the table spec, ADR-0078; its tables are found as the spec gives them);
// tests/fixtures/lib/documents.md is docs/governance/documents.md at koine 0efdaeba.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx, Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import type { GitRepo } from '../../extractor/lib/git.ts';
import { docScopeOf, enumeration, parseMetadataRules, readMetadataRules } from '../../extractor/lib/metadata.ts';
import { parseAdr } from '../../extractor/sources/adrs.ts';
import { extractDocs, parseDoc } from '../../extractor/sources/docs.ts';
import { parseRecord } from '../../extractor/sources/records.ts';
import { extractFrontMatter } from '../../extractor/sources/front-matter.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import type { Doc } from '../../shared/model.ts';
import { ADR_FRONT, adr as adrOf, BATCH, check, DOCUMENT_RULES, REAL_PAGE, RECORD, record } from '../records/front-matter-harness.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const ctx = parseCtx(SHA);
const PAGE = readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8');
const rulesOf = (text: string) => parseMetadataRules(text, ctx);

/** The page with one row inserted after the row that starts with `after`, or with that row removed. */
const withRow = (after: string, row: string) => PAGE.replace(`${after}\n`, `${after}\n${row}\n`);
const withoutRow = (start: string) => PAGE.split('\n').filter(l => !l.startsWith(start)).join('\n');

const START = 'progress/history/koine/2026-11-20-a02-t00-start.md';
const startRecord = (extra: string) => `---\nkind: start\ndate: 2026-11-20\ntask: koine/0.1/A02/T00\nbaseline: [koine@ad2567b9]\n${extra}---\n\n# 开工记录：koine/0.1/A02/T00\n`;
const recordKeyErrors = (text: string, page: string) =>
  check({ [START]: text }, { page }).filter(d => d.code === 'front-matter-key').map(d => d.message.replace(`${START}:1: `, ''));

const ADR_PATH = 'docs/decisions/0099-x.md';
const adr = (extra: string) => `---\nkind: adr\ndate: 2026-11-20\nstatus: accepted\nprojects: [koine]\n${extra}---\n\n# ADR-0099：x\n\n- 日期：2026-11-20\n- 状态：已采纳。\n\n## 决策\n\n决策。\n`;
const adrKeyWarnings = (text: string, page: string) =>
  parseAdr(text, ADR_PATH, ctx, rulesOf(page).rules).diagnostics.filter(d => d.code === 'adr-front-matter-field').map(d => d.message);

describe('the tables of docs/governance/metadata.md', () => {
  it('reads the five key tables, the field tables and the groups', () => {
    const { rules, diagnostics } = rulesOf(PAGE);
    expect(diagnostics).toEqual([]);
    expect([...rules.adrKeys!]).toEqual(['kind', 'date', 'status', 'projects', 'relations', 'delivers', 'concludes', 'basis']);
    expect(rules.adrRelationTypes!.size).toBe(14);
    expect(rules.adrRelationTypes!.has('consistent-with')).toBe(true);
    expect(rules.recordKinds!.size).toBe(17);
    expect(['step', 'integration'].every(k => rules.recordKinds!.has(k))).toBe(true);
    expect(rules.recordKinds!.has('ledger')).toBe(false);
    const recordKeys = new Set([...rules.recordSchemas!.values()].flatMap(s => [...s]));
    expect(recordKeys.size).toBe(11 + 14);
    expect(['context', 'criteria_reopened', 'date_end'].every(k => recordKeys.has(k))).toBe(true);
    expect(rules.docFields!.map(f => [f.key, f.scopes.length])).toEqual([
      ['kind', 6], ['date', 3], ['baseline', 3], ['codes', 1], ['lifecycle', 6], ['successor', 6], ['projects', 4],
    ]);
    expect(rules.docFields!.find(f => f.key === 'projects')!.scopes).toEqual(['research-topic', 'architecture', 'governance', 'product']);
    expect(rules.researchGroups).toEqual([
      { dir: 'docs/research/krepi-target/', project: 'krepi', codeTable: { path: 'plans/krepi-target-codes.md', anchor: '代码目录' } },
      { dir: 'docs/research/kosmo-target/', project: 'kosmo', codeTable: { path: 'plans/kosmo-target-scope.md', anchor: '代码目录' } },
      { dir: 'docs/research/kyto-target/', project: 'kyto', codeTable: { path: 'plans/kyto-target-scope.md', anchor: '代码目录' } },
      // The CAS target research: the cell links a page, not a section, so there is no code table.
      { dir: 'docs/research/cas-target/', project: 'kalyx' },
    ]);
    expect(rules.repoKeys).toEqual([
      'casxi-build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'kyma', 'ktema', 'casxi-cas', 'casxi-system',
      'casxi-atlas', 'koine',
    ]);
  });

  it('reads the project keys from the first column of the project key table (ADR-0078 decision 5, R2)', () => {
    expect(rulesOf(PAGE).rules.projectKeys).toEqual([
      'build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'kyma', 'ktema', 'koine', 'system', 'cas',
    ]);
    // The table's header is not T27's columns: no table, no keys.
    expect(rulesOf(PAGE.replace('| 项目键 | 项目 |', '| 项目的键 | 项目 |')).rules.projectKeys).toBeUndefined();
    // The two sentences that listed the keys before the tables are gone; the page has the keys once.
    expect(PAGE).not.toMatch(/^仓库键：|项目键（`projects` 的值）：/m);
  });

  it('R2: an ADR may name every project key of the page, ktema too, and no other', () => {
    const text = adr('').replace('projects: [koine]', 'projects: [koine, ktema]');
    // ktema is a project key of the page (the checker's) though no project of the site: no warning, no project.
    expect(adrKeyWarnings(text, PAGE)).toEqual([]);
    expect(parseAdr(text, ADR_PATH, ctx, rulesOf(PAGE).rules).adr.projects).toEqual(['koine']);
    // A row of the project key table taken out (its rows start "| `<key>` | <name> |").
    const without = (key: string) => withoutRow(`| \`${key}\` | ${key} |`);
    expect(adrKeyWarnings(text, without('ktema'))).toEqual(['ADR-0099: front matter projects names an unknown project ktema']);
    expect(adrKeyWarnings(text, without('koine'))).toEqual(['ADR-0099: front matter projects names an unknown project koine']);
    expect(adrKeyWarnings(adr('').replace('projects: [koine]', 'projects: [koine, gui]'), PAGE)).toEqual([
      'ADR-0099: front matter projects names an unknown project gui']);
    // Only the first column of the project key table: an old repository key is no alias (DD-149, OD-D185
    // question 11; koine/0.3/A01/T00 batch 2), nor is a name every object has.
    expect(adrKeyWarnings(adr('').replace('projects: [koine]', 'projects: [koine, casxi-build, constructor, toString]'), PAGE)).toEqual([
      'ADR-0099: front matter projects names an unknown project casxi-build',
      'ADR-0099: front matter projects names an unknown project constructor',
      'ADR-0099: front matter projects names an unknown project toString']);
  });

  it('reads a code table only from a link to a section, and the keys only from the repository key table', () => {
    const krepi = '| `docs/research/krepi-target/` | `krepi` | [krepi 代码目录](../../plans/krepi-target-codes.md#代码目录) 一节 |';
    const noAnchor = rulesOf(PAGE.replace(krepi, '| `docs/research/krepi-target/` | `krepi` | [krepi 代码目录](../../plans/krepi-target-codes.md) |'));
    expect(noAnchor.diagnostics).toEqual([]);
    expect(noAnchor.rules.researchGroups![0]).toEqual({ dir: 'docs/research/krepi-target/', project: 'krepi' });
    const encoded = rulesOf(PAGE.replace(krepi, '| `docs/research/krepi-target/` | `krepi` | [x](https://example.org/a#b)、[y](../../plans/krepi-target-codes.md#%E4%BB%A3%E7%A0%81%E7%9B%AE%E5%BD%95) |'));
    expect(encoded.rules.researchGroups![0].codeTable).toEqual({ path: 'plans/krepi-target-codes.md', anchor: '代码目录' });
    expect(rulesOf(PAGE).rules.repoKeys).toHaveLength(14);
    expect(rulesOf(PAGE.replace('| 仓库键 | 仓库 | 用于 |', '| 仓库的键 | 仓库 | 用于 |')).rules.repoKeys).toBeUndefined();
  });

  it('knows a record key only when the page\'s table has it', () => {
    const text = startRecord('owner_note: "x"\n');
    expect(recordKeyErrors(text, PAGE)).toEqual(['unknown keys for kind start: owner_note']);
    // One row added to the common key table: the key is known.
    expect(recordKeyErrors(text, withRow('| `resolves` | 本记录解决的发现与负责人决定项 |', '| `owner_note` | 说明 |'))).toEqual([]);
    // The context row and its name in the kind's row taken out: a start record's context is unknown again.
    const context = startRecord('context:\n  - plans/koine.md\n');
    expect(recordKeyErrors(context, PAGE)).toEqual([]);
    expect(recordKeyErrors(context, withoutRow('| `context` | `start` |').replace('| `denominators`、`context` |', '| `denominators` |'))).toEqual(['unknown keys for kind start: context']);
  });

  it('knows an ADR key only when the page\'s table has it', () => {
    const text = adr('reviewers: [koine]\n');
    expect(adrKeyWarnings(text, PAGE)).toEqual(['ADR-0099: front matter has unknown key reviewers']);
    expect(adrKeyWarnings(text, withRow('| `basis` | 否 | “依据”中本仓库的记录与提案（文档路径） |', '| `reviewers` | 否 | 审阅者 |'))).toEqual([]);
    expect(adrKeyWarnings(adr('basis: [plans/koine.md]\n'), withoutRow('| `basis` |'))).toEqual(['ADR-0099: front matter has unknown key basis']);
    // A relation type the page's table has, and one it does not.
    const rel = (type: string) => adr(`relations:\n  - {type: ${type}, adr: ADR-0042}\n`);
    expect(adrKeyWarnings(rel('implements'), PAGE)).toEqual([]);
    expect(adrKeyWarnings(rel('implements'), withoutRow('| `implements` |'))).toHaveLength(1);
  });

  it('knows a field of the four kinds only when the page\'s table has it', () => {
    // D4 of koine/0.2/A00/T01: the same row added to the sample page makes the key known to the checker
    // too (scripts/test_check_metadata.py, RulesFromThePage).
    const fieldWarnings = (page: string) => parseDoc('docs/architecture/x.md', '---\nkind: architecture\nprojects: [krepi]\nowner: koine\n---\n\n# x\n', ctx, undefined, rulesOf(page).rules)
      .diagnostics.filter(d => d.code === 'doc-front-matter-key').map(d => d.message);
    expect(fieldWarnings(PAGE)).toEqual(['docs/architecture/x.md: front matter key owner is not a field of architecture']);
    const successor = PAGE.split('\n').find(l => l.startsWith('| `successor` | 四类 |'))!;
    expect(fieldWarnings(withRow(successor, '| `owner` | 架构 | 否 | 负责的项目 |'))).toEqual([]);
  });

  it('reports a table it cannot find and checks nothing that depends on it', () => {
    const page = PAGE.replace('| 键 | 值 |\n', '| 键名 | 值 |\n');
    const { rules, diagnostics } = rulesOf(page);
    expect(diagnostics.map(d => [d.level, d.code])).toEqual([['warning', 'table-header-drift']]);
    expect(rules.recordSchemas).toBeUndefined();
    expect(rules.recordKinds?.size).toBe(17);
    expect(recordKeyErrors(startRecord('owner_note: "x"\n'), page)).toEqual([]);
  });

  it('reports a 适用 term or a group row it cannot read and leaves it out', () => {
    const term = rulesOf(PAGE.replace('| `codes` | 目标研究的域文档 |', '| `codes` | 目标研究的附录 |'));
    expect(term.diagnostics.map(d => [d.level, d.code])).toEqual([['warning', 'metadata-rules-unread']]);
    expect(term.rules.docFields!.find(f => f.key === 'codes')!.scopes).toEqual([]);
    const group = rulesOf(PAGE.replace('| `docs/research/kyto-target/` | `kyto` |', '| `docs/research/kyto-target` | `kyto` |'));
    expect(group.diagnostics.map(d => [d.level, d.code])).toEqual([['warning', 'metadata-rules-unread']]);
    expect(group.rules.researchGroups!.map(g => g.project)).toEqual(['krepi', 'kosmo', 'kalyx']);
  });

  it('without the page: one info, and no key is checked', async () => {
    const missing = { snap: { readText: async () => undefined }, src: ctx.src } as unknown as ExtractCtx;
    const got = await readMetadataRules(missing);
    expect(got.rules).toBeUndefined();
    expect(got.diagnostics.map(d => [d.level, d.code])).toEqual([['info', 'metadata-rules-missing']]);
    // Read once per context.
    expect(await readMetadataRules(missing)).toBe(got);
    expect(parseAdr(adr('reviewers: [koine]\n'), ADR_PATH, ctx).diagnostics.filter(d => d.code === 'adr-front-matter-field')).toEqual([]);
  });
});

describe('the values of an ADR\'s status, the lifecycles and a sample record\'s event', () => {
  // The three 值 cells of the page, as the fixture has them.
  const STATUS = '`proposed`、`accepted`、`superseded` 或 `partially-superseded`；';
  const LIFECYCLE = '`active`、`reference` 或 `legacy`，';
  const EVENT = '| `event` | `sample` | `ordered`、`arrived` 或 `unboxed` |';
  const page = (status = STATUS, lifecycle = LIFECYCLE, event = EVENT) => PAGE.replace(STATUS, status).replace(LIFECYCLE, lifecycle).replace(EVENT, event);
  const DOCUMENTS = readFileSync(new URL('../fixtures/lib/documents.md', import.meta.url), 'utf8');

  /** An ADR whose front matter gives `status` and whose 状态 bullet reads as accepted. */
  const adrWith = (status: string) => adr('').replace('status: accepted', `status: ${status}`);
  const SAMPLE = 'progress/history/kyto/2026-11-12-cm5-unboxing.md';
  /** A sample record whose H1 names no event: the event can only come from the front matter. */
  const sample = (event: string) => `---\nkind: sample\ndate: 2026-11-12\nsample: "CM5"\nevent: ${event}\n---\n\n# 样件记录：CM5\n`;
  const eventOf = (event: string, text: string) => parseRecord(SAMPLE, sample(event), ctx, { rules: rulesOf(text).rules }).record!.extra.event;
  const ARCH = 'docs/architecture/boot.md';
  const archDoc = (lifecycle: string) => `---\nkind: architecture\nprojects: [krepi]\nlifecycle: ${lifecycle}\nsuccessor: [krepi:docs/boot.md]\n---\n\n# 启动\n`;

  /** The document ARCH as the extractor reads it at a commit holding the two rules pages and the document. */
  async function archAt(metadata: string, lifecycle: string): Promise<Doc> {
    const files = [['docs/governance/metadata.md', metadata], ['docs/governance/documents.md', DOCUMENTS], [ARCH, archDoc(lifecycle)]];
    const blobs = new Map(files.map(([path, text], i) => [String(i + 1).padStart(40, 'b'), { path, text }]));
    const build = {
      key: 'casxi-build',
      lsTree: async () => [...blobs].map(([b, f]) => ({ path: f.path, blob: b, mode: '100644' })),
      readBlob: async (b: string) => blobs.get(b)?.text,
      firstParentLog: async () => [],
    } as unknown as GitRepo;
    const snap = new Snapshot(build, SHA);
    const at: ExtractCtx = { buildHead: SHA, build, repos: {}, infos: [], snap, src: (p, l, e, a) => snap.src(p, l, e, a) };
    return (await extractDocs(at)).part.entities.find(e => e.id === ARCH) as Doc;
  }

  it('reads them from the start of the 值 cells, as the checker\'s enumeration does', () => {
    const { rules, diagnostics } = rulesOf(PAGE);
    expect(diagnostics).toEqual([]);
    expect(rules.adrStatus!.read).toEqual(['proposed', 'accepted', 'superseded', 'partially-superseded']);
    expect([...rules.adrStatus!.values]).toEqual(['proposed', 'accepted', 'superseded', 'partially-superseded']);
    expect(rules.lifecycle!.read).toEqual(['active', 'reference', 'legacy']);
    expect([...rules.lifecycle!.values]).toEqual(['active', 'reference', 'legacy']);
    expect(rules.sampleEvent!.read).toEqual(['ordered', 'arrived', 'unboxed']);
    expect([...rules.sampleEvent!.values]).toEqual(['ordered', 'arrived', 'unboxed']);
    // Values joined by 、 or 或 at the very start of the cell; what follows is not read.
    expect(enumeration('`a`、`b` 或 `c`；合并时为 `d`')).toEqual(['a', 'b', 'c']);
    expect(enumeration('`a`或`b`')).toEqual(['a', 'b']);
    expect(enumeration('`a`，`b`')).toEqual(['a']);
    expect(enumeration('取 `a` 或 `b`')).toEqual([]);
  });

  it('writes an ADR\'s front matter status only when the page gives the value', () => {
    expect(parseAdr(adrWith('superseded'), ADR_PATH, ctx, rulesOf(PAGE).rules).adr.status).toBe('superseded');
    const without = parseAdr(adrWith('superseded'), ADR_PATH, ctx, rulesOf(page('`proposed`、`accepted` 或 `partially-superseded`；')).rules);
    // The 状态 bullet gives the status instead.
    expect(without.adr.status).toBe('accepted');
    expect(without.diagnostics.filter(d => d.code === 'adr-front-matter-field').map(d => d.message)).toEqual([
      'ADR-0099: front matter status "superseded" is not one of proposed, accepted, partially-superseded']);
  });

  it('gives a document the lifecycle of its field only when the page gives the value', async () => {
    expect(await archAt(PAGE, 'legacy')).toMatchObject({ category: 'architecture', lifecycle: 'legacy', successor: ['krepi:docs/boot.md'] });
    const without = await archAt(page(STATUS, '`active` 或 `reference`，'), 'legacy');
    // The category's default instead, and no successors (they belong to a legacy document).
    expect([without.category, without.lifecycle, without.successor]).toEqual(['architecture', 'active', undefined]);
    // The categories' defaults are the page's values too: with active taken out, neither the field
    // nor the architecture category's default gives it.
    expect((await archAt(page(STATUS, '`reference` 或 `legacy`，'), 'active')).lifecycle).toBeUndefined();
  });

  it('writes a sample record\'s front matter event only when the page gives the value', () => {
    expect(eventOf('unboxed', PAGE)).toBe('unboxed');
    expect(eventOf('unboxed', page(STATUS, LIFECYCLE, '| `event` | `sample` | `ordered` 或 `arrived` |'))).toBeUndefined();
    expect(eventOf('arrived', page(STATUS, LIFECYCLE, '| `event` | `sample` | `ordered` 或 `arrived` |'))).toBe('arrived');
  });

  it('reports a value outside the model\'s type as an error and writes it into no entity', async () => {
    const odd = page('`proposed`、`accepted`、`withdrawn` 或 `superseded`；', '`active`、`retired` 或 `legacy`，', '| `event` | `sample` | `ordered`、`returned` 或 `unboxed` |');
    const { rules, diagnostics } = rulesOf(odd);
    expect(diagnostics.map(d => [d.level, d.code, d.message])).toEqual([
      ['error', 'metadata-value-untyped', 'docs/governance/metadata.md: status value withdrawn is not in the model\'s type (shared/model.ts); it is not written into any entity'],
      ['error', 'metadata-value-untyped', 'docs/governance/metadata.md: event value returned is not in the model\'s type (shared/model.ts); it is not written into any entity'],
      ['error', 'metadata-value-untyped', 'docs/governance/metadata.md: lifecycle value retired is not in the model\'s type (shared/model.ts); it is not written into any entity'],
    ]);
    expect(diagnostics.map(d => d.src?.line)).toEqual([PAGE.split('\n').findIndex(l => l.startsWith('| `status` | 是 |')) + 1,
      PAGE.split('\n').indexOf(EVENT) + 1, PAGE.split('\n').findIndex(l => l.startsWith('| `lifecycle` |')) + 1]);
    // Read as the page gives them, written only when typed.
    expect(rules.adrStatus!.read).toEqual(['proposed', 'accepted', 'withdrawn', 'superseded']);
    expect([...rules.adrStatus!.values]).toEqual(['proposed', 'accepted', 'superseded']);
    expect(parseAdr(adrWith('withdrawn'), ADR_PATH, ctx, rules).adr.status).toBe('accepted');
    expect(eventOf('returned', odd)).toBeUndefined();
    expect((await archAt(odd, 'retired')).lifecycle).toBe('active');
    expect((await archAt(odd, 'legacy')).lifecycle).toBe('legacy');
  });

  it('reads none of a key whose row gives no values, and says so', () => {
    const { rules, diagnostics } = rulesOf(page(STATUS, LIFECYCLE, '| `event` | `sample` | 见正文 |'));
    expect(diagnostics.map(d => [d.level, d.code, d.message])).toEqual([
      ['warning', 'metadata-rules-unread', 'docs/governance/metadata.md: the table of record keys by kind gives no values of event; front matter event is not read']]);
    expect(rules.sampleEvent).toBeUndefined();
    expect(eventOf('unboxed', page(STATUS, LIFECYCLE, '| `event` | `sample` | 见正文 |'))).toBeUndefined();
  });
});

describe('research, architecture, governance and product documents', () => {
  const { rules } = rulesOf(PAGE);
  const read = (path: string, fm: string) => parseDoc(path, `---\n${fm}---\n\n# 标题\n`, ctx, undefined, rules);

  it('tells the kind of a document and the project of a target-research document by its group', () => {
    const g = rules.researchGroups;
    expect(docScopeOf('docs/research/cas-target/a-special-functions.md', g)).toEqual({ scope: 'research-domain', project: 'kalyx' });
    expect(docScopeOf('docs/research/cas-target-foundations.md', g)).toEqual({ scope: 'research-foundations', project: 'kalyx' });
    expect(docScopeOf('docs/research/verified-kernel-processes.md', g)).toEqual({ scope: 'research-topic' });
    expect(docScopeOf('docs/research/other/x.md', g)).toEqual({ scope: 'research' });
    expect(docScopeOf('docs/governance/metadata.md', g)).toEqual({ scope: 'governance' });
    expect(docScopeOf('docs/governance/sub/x.md', g)).toEqual({});
    expect(docScopeOf('AGENTS.md', g)).toEqual({});
    // Without the groups the directory name is the project, as before the table (cas).
    expect(parseDoc('docs/research/cas-target/x.md', '# x\n', ctx).doc.project).toBe('cas');
    expect(parseDoc('docs/research/cas-target/x.md', '# x\n', ctx, undefined, rules).doc.project).toBe('kalyx');
    expect(parseDoc('docs/research/cas-target-foundations.md', '# x\n', ctx, undefined, rules).doc.project).toBe('kalyx');
  });

  it('reads the seven fields as written', () => {
    const r = read('docs/research/krepi-target/ap-application.md', 'kind: research\ndate: 2026-11-16\nbaseline: [koine@3b869cb, krepi@ab35317]\ncodes: [AP01, AP02]\n');
    expect(r.doc.fields).toEqual({ kind: 'research', date: '2026-11-16', baseline: ['casxi-build@3b869cb', 'krepi@ab35317'], codes: ['AP01', 'AP02'] });
    expect(r.diagnostics).toEqual([]);
    const a = read('docs/architecture/x.md', 'kind: architecture\nprojects: [krepi]\nlifecycle: legacy\nsuccessor: [krepi:docs/conventions/smp.md]\n');
    expect(a.doc.fields).toEqual({ kind: 'architecture', projects: ['krepi'], lifecycle: 'legacy', successor: ['krepi:docs/conventions/smp.md'] });
    expect(a.diagnostics).toEqual([]);
    // Other documents keep their front matter but get no fields.
    expect(read('plans/koine.md', 'kind: research\n').doc.fields).toBeUndefined();
  });

  it('warns when kind is not the category or a key is not a field of the document\'s kind', () => {
    const w = (path: string, fm: string) => read(path, fm).diagnostics.map(d => [d.code, d.message]);
    expect(w('docs/governance/x.md', 'kind: research\nprojects: [koine]\n')).toEqual([['doc-front-matter-kind', 'docs/governance/x.md: front matter kind research, the category is governance']]);
    expect(w('docs/research/krepi-target-foundations.md', 'kind: research\ndate: 2026-11-16\ncodes: [AP01]\nprojects: [krepi]\n')).toEqual([
      ['doc-front-matter-key', 'docs/research/krepi-target-foundations.md: front matter key codes is not a field of a target-research shared-conventions page'],
      ['doc-front-matter-key', 'docs/research/krepi-target-foundations.md: front matter key projects is not a field of a target-research shared-conventions page'],
    ]);
    expect(w('docs/product/x.md', 'kind: product\nprojects: [kyto]\nowner: x\n')).toEqual([['doc-front-matter-key', 'docs/product/x.md: front matter key owner is not a field of product']]);
    // Without the tables the keys are not checked; kind still is.
    expect(parseDoc('docs/product/x.md', '---\nkind: governance\nowner: x\n---\n\n# x\n', ctx).diagnostics.map(d => d.code)).toEqual(['doc-front-matter-kind']);
  });
});

// koine/0.3/A01/T00 batch 3: RulesFromThePage of scripts/test_check_metadata.py (D4 of koine/0.2/A00/T01, Y04) for the
// front matter checks that moved to sources/front-matter.ts: the kinds, keys and values come from the rules page,
// so a key added there alone is known, a table missing there is named, and without the page nothing is checked.
describe('the front matter checks read the rules page', () => {
  const FRONT_MATTER = readFileSync(new URL('../../extractor/sources/front-matter.ts', import.meta.url), 'utf8');

  it('no key tables in the module', () => {
    // No array literal of the module lists two values of one of the page's enumerations or lists. A subset taken by
    // another rule is not a copy of a table (D2 of the start record): this repository's two keys (THIS_REPOSITORY); the
    // record directories are the staged projects of the key table (recordDirs, koine/0.3/A02/T02).
    const { rules } = rulesOf(REAL_PAGE);
    const lists: Record<string, readonly string[]> = {
      'ADR status': [...rules.adrStatus!.values], 'proposal status': [...rules.proposalStatus!], 'relation types': [...rules.adrRelationTypes!],
      'noted relations': [...rules.notedRelations!], 'relation keys': [...rules.relationKeys!.all], 'reopened keys': [...rules.reopenedKeys!],
      'record kinds': [...rules.recordKinds!], 'sample events': [...rules.sampleEvent!.values], 'four kinds': [...rules.fourKinds!],
      lifecycles: [...rules.lifecycle!.values], 'repository keys': [...rules.repoKeys!], 'project keys': [...rules.projectKeys!],
    };
    const arrays = FRONT_MATTER.split('\n').filter(line => !/^(export )?const THIS_REPOSITORY = /.test(line))
      .flatMap(line => [...line.matchAll(/\[([^\]]*)\]/g)].map(m => m[1]));
    const found = arrays.flatMap(a => Object.entries(lists).filter(([, values]) => values.filter(v => a.includes(`'${v}'`)).length >= 2).map(([name]) => `${name}: [${a}]`));
    expect(found).toEqual([]);
  });

  it('the page gives what the constants gave', () => {
    const { rules, diagnostics } = rulesOf(REAL_PAGE);
    expect(diagnostics).toEqual([]);
    // The two key tables by their shape, not their rows (koine/0.3/A02/T02 no 131): the keys the spec reads (lib/spec.ts), in
    // its order, each once and of a key's shape.
    const spec = parseTableSpec(REAL_PAGE, ctx).spec!;
    expect(rules.repoKeys).toEqual(spec.repoKeys.map(k => k.key));
    expect(rules.projectKeys).toEqual(spec.projectKeys.map(k => k.key));
    for (const keys of [rules.repoKeys!, rules.projectKeys!]) {
      expect(keys.length).toBeGreaterThan(0);
      expect(new Set(keys).size).toBe(keys.length);
      for (const k of keys) expect(k).toMatch(/^[a-z][a-z0-9-]*$/);
    }
    expect([...rules.adrStatus!.values]).toEqual(['proposed', 'accepted', 'superseded', 'partially-superseded']);
    expect([...rules.proposalStatus!]).toEqual(['open', 'decided', 'superseded', 'withdrawn']);
    expect(rules.adrRelationTypes!.size).toBe(14);
    expect([...rules.notedRelations!]).toEqual(['revises', 'reinterprets', 'supersedes', 'partially-supersedes']);
    expect([[...rules.relationKeys!.all], rules.relationKeys!.required]).toEqual([['type', 'adr', 'part'], ['type', 'adr']]);
    expect([...rules.reopenedKeys!]).toEqual(['task', 'after_batch', 'criteria']);
    expect([...rules.batchKinds!]).toEqual(['batch', 'close', 'stop', 'decision', 'single']);
    expect([...rules.sampleEvent!.values]).toEqual(['ordered', 'arrived', 'unboxed']);
    expect([...rules.fourKinds!]).toEqual(['research', 'architecture', 'governance', 'product']);
    expect([...rules.lifecycle!.values]).toEqual(['active', 'reference', 'legacy']);
    // The target-research groups by the shape of the page's group table (T26), not its rows (koine/0.3/A02/T02 no 130): a
    // group per row, its directory a docs/research/ one, its project a key of the project key table, its code table a
    // section of a plan page where the row links one.
    const rows = REAL_PAGE.split('\n').filter(l => /^\| `docs\/research\/[^`]*` \| `[a-z]+` \|/.test(l));
    expect(rows.length).toBeGreaterThan(0);
    expect(rules.researchGroups!.map(g => g.dir)).toEqual(rows.map(l => /^\| `([^`]*)`/.exec(l)![1]));
    for (const g of rules.researchGroups!) {
      expect(g.dir).toMatch(/^docs\/research\/[a-z][a-z0-9-]*\/$/);
      expect(rules.projectKeys).toContain(g.project);
      if (g.codeTable) expect([g.codeTable.path, g.codeTable.anchor]).toEqual([expect.stringMatching(/^plans\/[a-z0-9-]+\.md$/), expect.any(String)]);
    }
    expect(rules.researchGroups!.filter(g => g.codeTable).length).toBe(rows.filter(l => /\]\(\.\.\/\.\.\/plans\/[^)#]+#[^)]+\)/.test(l)).length);
    expect(rules.recordKinds!.size).toBe(18);
    expect(rules.recordSchemas!.size).toBe(18);
    // The required keys: 必填 of the key tables; T22's parenthesised additions ("自生效日起另加 …", ADR-0081) are not required.
    const required = (kind: string) => [...rules.requiredKeys!.get(kind)!].sort();
    expect(required('close')).toEqual(['batch', 'closes', 'date', 'task']);
    expect(required('plan-change')).toEqual(['date']);
    expect(required('research')).toEqual(['date']);
    expect(required('architecture')).toEqual(['projects']);
    expect(rules.recordSchemas!.get('plan-change')!.has('criteria_reopened')).toBe(true);
    expect(rules.docFields!.find(f => f.key === 'codes')!.scopes.every(s => s.startsWith('research'))).toBe(true);
  });

  it('a key added to the page alone is known', () => {
    // An ADR, a history record and an architecture page that use a key the page does not have yet.
    const files = {
      'docs/decisions/0002-second.md': adrOf(`${ADR_FRONT}reviewers: [KD-12]\n`), [RECORD]: record(`${BATCH}audience: [KD-12]\n`),
      'docs/governance/documents.md': DOCUMENT_RULES, 'docs/architecture/a.md': '---\nkind: architecture\nprojects: [krepi]\nowner: koine\n---\n\n# 页\n\n本页写甲。\n',
    };
    expect(check(files, { page: PAGE }).map(d => `${d.code} ${d.message}`).sort()).toEqual([
      'front-matter-key docs/architecture/a.md:1: unknown keys for kind architecture: owner',
      'front-matter-key docs/decisions/0002-second.md:1: unknown keys for kind adr: reviewers',
      `front-matter-key ${RECORD}:1: unknown keys for kind batch: audience`,
    ]);
    const successor = PAGE.split('\n').find(l => l.startsWith('| `successor` | 四类 |'))!;
    const page = [
      ['| `basis` | 否 | “依据”中本仓库的记录与提案（文档路径） |', '| `reviewers` | 否 | 审阅者 |'],
      ['| `resolves` | 本记录解决的发现与负责人决定项 |', '| `audience` | 读者 |'],
      [successor, '| `owner` | 架构 | 否 | 负责的项目 |'],
    ].reduce((text, [after, row]) => text.replace(`${after}\n`, `${after}\n${row}\n`), PAGE);
    expect(check(files, { page })).toEqual([]);
  });

  it('a table the page lacks is named', () => {
    const page = PAGE.replace('| `type` | 正文中的说法 | 被关系的 ADR 要加注记 |', '| `type` | 说法 | 注记 |').replace('| 项目键 | 项目 |', '| 项目的键 | 项目 |');
    const { rules, diagnostics } = rulesOf(page);
    // The relation type table is named by the rules, the project key table by the table spec (lib/spec.ts).
    expect(diagnostics.map(d => [d.level, d.code, d.message.match(/T21/)?.[0]])).toEqual([['warning', 'table-header-drift', 'T21']]);
    expect(parseTableSpec(page, ctx).diagnostics.map(d => [d.level, d.code, d.message.split(' (')[0]])).toEqual([
      ['warning', 'spec-type-unread', 'docs/governance/metadata.md: no project key table']]);
    expect([rules.adrRelationTypes, rules.notedRelations, rules.projectKeys]).toEqual([undefined, undefined, undefined]);
    // What depends on the two tables is not checked: an unknown relation type and project key pass.
    expect(check({ 'docs/decisions/0002-second.md': adrOf(`${ADR_FRONT.replace('[build]', '[nobody]')}relations:\n  - {type: amends, adr: ADR-0001}\n`) }, { page })).toEqual([]);
  });

  it('without the page nothing is checked', async () => {
    const missing = { snap: { readText: async () => undefined }, src: ctx.src } as unknown as ExtractCtx;
    expect((await extractFrontMatter(missing)).diagnostics).toEqual([]);
  });
});
