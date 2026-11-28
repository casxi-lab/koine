// The tables of koine's docs/governance/metadata.md (extractor/lib/metadata.ts) and the keys the
// extractor checks with them: they come only from the page, so a key added to the page's table is
// known, a key taken out is reported, and without the page nothing is checked.
//
// Fixture: tests/fixtures/lib/metadata.md is docs/governance/metadata.md at koine 10790da4.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx, type ExtractCtx } from '../../extractor/lib/context.ts';
import { docScopeOf, parseMetadataRules, readMetadataRules } from '../../extractor/lib/metadata.ts';
import { parseAdr } from '../../extractor/sources/adrs.ts';
import { parseDoc } from '../../extractor/sources/docs.ts';
import { parseRecord } from '../../extractor/sources/records.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const ctx = parseCtx(SHA);
const PAGE = readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8');
const rulesOf = (text: string) => parseMetadataRules(text, ctx);

/** The page with one row inserted after the row that starts with `after`, or with that row removed. */
const withRow = (after: string, row: string) => PAGE.replace(`${after}\n`, `${after}\n${row}\n`);
const withoutRow = (start: string) => PAGE.split('\n').filter(l => !l.startsWith(start)).join('\n');

const START = 'progress/history/koine/2026-11-20-a02-t00-start.md';
const startRecord = (extra: string) => `---\nkind: start\ndate: 2026-11-20\ntask: koine/0.1/A02/T00\nbaseline: [koine@ad2567b9]\n${extra}---\n\n# 开工记录：koine/0.1/A02/T00\n`;
const recordKeyWarnings = (text: string, page: string) =>
  parseRecord(START, text, ctx, { rules: rulesOf(page).rules }).diagnostics.filter(d => d.code === 'record-front-matter-key').map(d => d.message.replace(`${START}: `, ''));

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
    expect(rules.recordKeys!.size).toBe(11 + 14);
    expect(['context', 'criteria_reopened', 'date_end'].every(k => rules.recordKeys!.has(k))).toBe(true);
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

  it('reads the project keys from the 项目键 sentence (koine/0.2/A00/T01 D3, R2)', () => {
    expect(rulesOf(PAGE).rules.projectKeys).toEqual([
      'build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'kyma', 'ktema', 'koine', 'system', 'cas',
    ]);
    const sentence = PAGE.split('\n').find(l => l.includes('项目键（`projects` 的值）：'))!;
    expect(rulesOf(PAGE.replace(sentence, sentence.replace('项目键（`projects` 的值）：', '项目的键：'))).rules.projectKeys).toBeUndefined();
  });

  it('R2: an ADR may name every project key of the page, ktema too, and no other', () => {
    const text = adr('').replace('projects: [koine]', 'projects: [koine, ktema]');
    // ktema is a project key of the page (the checker's) though no project of the site: no warning, no project.
    expect(adrKeyWarnings(text, PAGE)).toEqual([]);
    expect(parseAdr(text, ADR_PATH, ctx, rulesOf(PAGE).rules).adr.projects).toEqual(['koine']);
    const sentence = PAGE.split('\n').find(l => l.includes('项目键（`projects` 的值）：'))!;
    const [head, tail] = sentence.split('项目键（');
    const without = (key: string) => PAGE.replace(sentence, `${head}项目键（${tail.replace(`、\`${key}\``, '')}`);
    expect(adrKeyWarnings(text, without('ktema'))).toEqual(['ADR-0099: front matter projects names an unknown project ktema']);
    expect(adrKeyWarnings(text, without('koine'))).toEqual(['ADR-0099: front matter projects names an unknown project koine']);
    expect(adrKeyWarnings(adr('').replace('projects: [koine]', 'projects: [koine, gui]'), PAGE)).toEqual([
      'ADR-0099: front matter projects names an unknown project gui']);
    // The old repository keys are aliases (DD-149); a name every object has is no alias.
    expect(adrKeyWarnings(adr('').replace('projects: [koine]', 'projects: [koine, casxi-build, constructor, toString]'), PAGE)).toEqual([
      'ADR-0099: front matter projects names an unknown project constructor',
      'ADR-0099: front matter projects names an unknown project toString']);
  });

  it('reads a code table only from a link to a section, and the keys only from the 仓库键 sentence', () => {
    const krepi = '| `docs/research/krepi-target/` | `krepi` | [krepi 代码目录](../../plans/krepi-target-codes.md#代码目录) 一节 |';
    const noAnchor = rulesOf(PAGE.replace(krepi, '| `docs/research/krepi-target/` | `krepi` | [krepi 代码目录](../../plans/krepi-target-codes.md) |'));
    expect(noAnchor.diagnostics).toEqual([]);
    expect(noAnchor.rules.researchGroups![0]).toEqual({ dir: 'docs/research/krepi-target/', project: 'krepi' });
    const encoded = rulesOf(PAGE.replace(krepi, '| `docs/research/krepi-target/` | `krepi` | [x](https://example.org/a#b)、[y](../../plans/krepi-target-codes.md#%E4%BB%A3%E7%A0%81%E7%9B%AE%E5%BD%95) |'));
    expect(encoded.rules.researchGroups![0].codeTable).toEqual({ path: 'plans/krepi-target-codes.md', anchor: '代码目录' });
    const keys = PAGE.split('\n').find(l => l.startsWith('仓库键：'))!;
    expect(rulesOf(PAGE.replace(keys, keys.replace('仓库键：', '仓库的键：'))).rules.repoKeys).toBeUndefined();
  });

  it('knows a record key only when the page\'s table has it', () => {
    const text = startRecord('owner_note: "x"\n');
    expect(recordKeyWarnings(text, PAGE)).toEqual(['unknown front matter key owner_note']);
    // One row added to the common key table: the key is known.
    expect(recordKeyWarnings(text, withRow('| `resolves` | 本记录解决的发现与负责人决定项 |', '| `owner_note` | 说明 |'))).toEqual([]);
    // The context row taken out: a start record's context is unknown again.
    const context = startRecord('context:\n  - plans/koine.md\n');
    expect(recordKeyWarnings(context, PAGE)).toEqual([]);
    expect(recordKeyWarnings(context, withoutRow('| `context` | `start` |'))).toEqual(['unknown front matter key context']);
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
    expect(rules.recordKeys).toBeUndefined();
    expect(rules.recordKinds?.size).toBe(17);
    expect(recordKeyWarnings(startRecord('owner_note: "x"\n'), page)).toEqual([]);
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
    expect(parseRecord(START, startRecord('owner_note: "x"\n'), ctx).diagnostics.filter(d => d.code === 'record-front-matter-key')).toEqual([]);
    expect(parseAdr(adr('reviewers: [koine]\n'), ADR_PATH, ctx).diagnostics.filter(d => d.code === 'adr-front-matter-field')).toEqual([]);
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
