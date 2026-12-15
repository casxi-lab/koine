// The checks of the document categories, the frozen list, the archive directory and entry reachability
// (extractor/sources/documents.ts, with the tables read by extractor/lib/documents.ts) that koine/0.3/A01/T02 batch 2
// moved from scripts/check_documents.py and the reachability of scripts/check-docs.py: the cases of
// scripts/test_check_documents.py (the describe and test names are the Python classes and tests;
// progress/data/koine-0.3/a01-t02-port-map.tsv maps them), then 0.2 DD-169's glob (one matcher of the path rules, the
// rules the checker rejected reported again) and the projects in the ledger (D3: their records and pointer pages count
// as reached; 影子 and 已回退 do not).
//
// Fixtures: CATEGORIES and FROZEN are the Python tests' page; tests/fixtures/lib/documents.md is koine's page at
// koine 0efdaeba (21 categories, 13 frozen groups, as the page has them today), whose current text the extractor judges
// on every PR (the job check); the lifecycles are those of tests/fixtures/lib/metadata.md; the effectivity table (T55) is read
// with the table spec of koine's own docs/governance/metadata.md (the fixture page predates T55).

import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import { globMatch, isFrozenMaterial, lifecycleOf, parseDocumentRules, readDocumentTables, type DocumentRules } from '../../extractor/lib/documents.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { parseTableSpec, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { ledgerOf } from '../../extractor/spec-gate.ts';
import { checkDocuments, documentCountLine, extractDocuments, linkTargets } from '../../extractor/sources/documents.ts';
import { extractLinks, linkFacts } from '../../extractor/sources/links.ts';
import { commitFiles, git, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';

const ctx = parseCtx('0'.repeat(40));
const RULES_PAGE = 'docs/governance/documents.md';
const PAGE = readFileSync(new URL('../fixtures/lib/documents.md', import.meta.url), 'utf8');
const LIFECYCLES = parseMetadataRules(readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8'), ctx).rules.lifecycle!.values;
const METADATA = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
const TABLE = parseTableSpec(METADATA, ctx).spec!;
const cacheBefore = process.env.ATLAS_CACHE;

// Keep the invented repositories' parses out of the shared parse cache.
beforeAll(() => {
  process.env.ATLAS_CACHE = 'off';
});
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
});

const CATEGORIES = `# Rules

| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |
| --- | --- | --- | --- | --- |
| \`entry\` | 入口页 | \`README.md\` | — | \`active\` |
| \`plan\` | 计划 | \`plans/*.md\`、\`plans/archive/*.md\` | \`plans/*-old.md\` | \`active\` |
| \`record\` | 记录 | \`progress/history/*/*.md\` | — | \`reference\` |
| \`check\` | 检查 | \`scripts/*.py\` | — | \`active\` |
| \`tool\` | 工具 | \`tools/*/**\` | — | \`active\` |
`;
const FROZEN = `
| 组 | 路径规则 | 依据 |
| --- | --- | --- |
| 旧记录 | \`progress/history/system/**\` | 决策 |
| 旧计划 | \`plans/archive/**\`、\`plans/legacy.md\` | 决策 |
`;
const FILES = ['README.md', 'plans/a.md', 'plans/legacy.md', 'plans/archive/s.md', 'progress/history/koine/x.md',
  'progress/history/system/y.md', 'scripts/check.py', 'tools/heavy/heavy.sh', 'tools/heavy/tests/t.sh'];
const UNREACHABLE = 'not reachable through links from README.md';

/** checkDocuments on `files`, with the Markdown documents `docs` (path → text), the page and the projects in the ledger. */
function check(files: readonly string[], page: string = CATEGORIES + FROZEN, docs: Record<string, string> = {}, ledger: ReadonlyMap<string, string> = new Map()) {
  const facts = new Map(Object.entries(docs).map(([p, t]) => [p, linkFacts(t)]));
  return checkDocuments({ page, lifecycles: LIFECYCLES, files, facts, ledger }, ctx);
}
type Result = ReturnType<typeof check>;
/** `code path[:line] message` of every diagnostic. */
const found = (r: Result) => r.diagnostics.map(d => `${d.code} ${d.src?.path}${d.src?.line ? `:${d.src.line}` : ''} ${d.message}`);
/** The diagnostics but those of reachability (the Python tests set them apart the same way). */
const structural = (r: Result) => found(r).filter(x => !x.startsWith('doc-unreachable '));
const unreachable = (r: Result) => r.diagnostics.filter(d => d.code === 'doc-unreachable').map(d => d.src?.path);
/** The rules of a page as the check reads them (both tables there). */
const rulesOf = (page: string): DocumentRules => {
  const t = readDocumentTables(page, LIFECYCLES);
  return { categories: t.categories!, frozen: t.frozen!, lifecycles: LIFECYCLES };
};

describe('GlobRules', () => {
  it('single and double star', () => {
    const cases: [string, string, boolean][] = [
      ['plans/a.md', 'plans/*.md', true],
      ['plans/archive/a.md', 'plans/*.md', false],
      ['tools/heavy/tests/t.sh', 'tools/*/**', true],
      ['tools/heavy', 'tools/*/**', true],
      ['tools/README.md', 'tools/*/**', true],
      ['progress/history/system/x.md', 'progress/history/system/**', true],
      ['progress/history/systemx/x.md', 'progress/history/system/**', false],
      ['plans/krepi-0.1.md', 'plans/*-[0-9]*.md', true],
      ['plans/krepi-id-migration.md', 'plans/*-[0-9]*.md', false],
      ['plans/kalyx-target-v0.3.md', 'plans/*-[0-9]*.md', false],
      ['README.md', '*.md', true],
      ['docs/README.md', '*.md', false],
    ];
    for (const [path, pattern, want] of cases) expect(globMatch(path, pattern), `${path} ~ ${pattern}`).toBe(want);
  });
});

describe('RulesPage', () => {
  it('repository rules page parses', () => {
    const t = readDocumentTables(PAGE, LIFECYCLES);
    expect(t.problems).toEqual([]);
    expect(t.categories).toHaveLength(21);
    expect(new Set(t.categories!.map(c => c.key)).size).toBe(21);
    expect(t.frozen).toHaveLength(13);
    expect(t.frozen!.every(g => g.patterns.length > 0)).toBe(true);
  });

  it('repository frozen list keeps the shared founding record in place', () => {
    // The founding record that kyma and kyto share stays in place (ADR-0036 decision 2): it is reference, not frozen
    // material, while the archived kyma plans and state are frozen (ADR-0055 decision 7).
    const rules = parseDocumentRules(PAGE, ctx, LIFECYCLES).rules!;
    expect(lifecycleOf('progress/history/kyma/2026-11-08-founding.md', rules).lifecycle).toBe('reference');
    expect(isFrozenMaterial('archive/progress/history/kyma/2026-11-08-founding.md', rules)).toBe(false);
    expect(lifecycleOf('plans/archive/kyma.md', rules).lifecycle).toBe('frozen');
    expect(lifecycleOf('progress/archive/kyma-0.1.md', rules).lifecycle).toBe('frozen');
  });

  it('separator row is not a category', () => {
    const t = readDocumentTables(CATEGORIES + FROZEN, LIFECYCLES);
    expect(t.problems).toEqual([]);
    expect(t.categories!.map(c => c.key)).toEqual(['entry', 'plan', 'record', 'check', 'tool']);
    expect(t.frozen!.map(g => g.group)).toEqual(['旧记录', '旧计划']);
  });

  it('invalid rows are rejected', () => {
    for (const [row, message] of [
      ['| `Bad` | 坏 | `x/*.md` | — | `active` |', "'Bad' is not a category key"],
      ['| `entry` | 重复 | `x/*.md` | — | `active` |', 'duplicate category entry'],
      ['| `x` | 坏 | `x/*.md` | — | `frozen` |', "default lifecycle 'frozen' is not one of active, reference, legacy"],
      ['| `x` | 坏 | x/*.md | — | `active` |', 'write the path rules as backticked patterns separated by 、'],
      ['| `x` | 坏 | `x/*.md` 与 `y/*.md` | — | `active` |', 'write the path rules as backticked patterns separated by 、'],
      ['| `x` | 坏 | `../x.md` | — | `active` |', "'../x.md' is not a relative glob pattern outside the archive directory"],
      ['| `x` | 坏 | `/x.md` | — | `active` |', "'/x.md' is not a relative glob pattern outside the archive directory"],
      ['| `x` | 坏 | `archive/x.md` | — | `active` |', "'archive/x.md' is not a relative glob pattern outside the archive directory"],
      ['| `x` | 坏 | `x/a**/b` | — | `active` |', "'x/a**/b' is not a relative glob pattern outside the archive directory"],
      ['| `x` | 坏 | `x/*.md` | `active` |', 'category row has 4 cells, expected 5'],
    ]) {
      expect(readDocumentTables(`${CATEGORIES}${row}\n${FROZEN}`, LIFECYCLES).problems, row).toEqual([{ line: 10, message }]);
    }
    for (const [text, message, line] of [
      ['# Rules\n', 'missing the category table (header 类别 | 名称 | 路径规则 | 不含 | 默认生命周期)', undefined],
      [CATEGORIES, 'missing the frozen list (header 组 | 路径规则 | 依据)', undefined],
      [`${CATEGORIES}${FROZEN}| 坏 | \`x.md\` |\n`, 'frozen-list row has 2 cells, expected 3', 15],
    ] as const) {
      expect(readDocumentTables(text, LIFECYCLES).problems).toContainEqual({ ...(line ? { line } : {}), message });
    }
    // In a run they are errors on the page, at the row's line.
    expect(found(check(FILES, `${CATEGORIES}| \`Bad\` | 坏 | \`x/*.md\` | — | \`active\` |\n${FROZEN}`)).filter(x => x.startsWith('documents-table'))).toEqual([
      `documents-table ${RULES_PAGE}:10 'Bad' is not a category key`,
    ]);
  });

  it('reads the rows as the parse layer does: a row without its closing pipe, a line right after the table (port map row 26)', () => {
    // The checker's table ended at a line that does not start and end with a pipe; GFM reads both as rows.
    const t = readDocumentTables(`${CATEGORIES}| \`y\` | Y | \`y/*.md\` | — | \`active\`\n${FROZEN}foo\n`, LIFECYCLES);
    expect(t.categories!.map(c => c.key)).toEqual(['entry', 'plan', 'record', 'check', 'tool', 'y']);
    expect(t.problems).toEqual([{ line: 16, message: 'frozen-list row has 1 cells, expected 3' }]);
  });
});

describe('Categories', () => {
  it('every file matches exactly one category', () => {
    const r = check(FILES);
    expect(structural(r)).toEqual([]);
    expect(r.diagnostics.every(d => d.level === 'error')).toBe(true);
    expect(r.diagnostics).toHaveLength(r.counts!.document_unreachable);
    expect(r.counts).toEqual({ document_files: 9, document_categories: 5, document_frozen: 3, document_archived: 0, document_unreachable: 3 });
  });

  it('unmatched excluded and doubly matched files are errors', () => {
    expect(structural(check([...FILES, 'docs/x.md', 'plans/b-old.md']))).toEqual([
      `doc-category-count docs/x.md no document category matches; add a path rule to ${RULES_PAGE}#类别表`,
      `doc-category-count plans/b-old.md no document category matches; add a path rule to ${RULES_PAGE}#类别表`,
    ]);
    const rules = `${CATEGORIES}| \`other\` | 其他 | \`plans/a.md\` | — | \`active\` |\n${FROZEN}`;
    expect(structural(check(FILES, rules))).toEqual(['doc-category-count plans/a.md matches more than one document category: plan, other']);
  });

  it('archive directory keeps categories and holds only frozen material', () => {
    const files = [...FILES.filter(p => p !== 'plans/archive/s.md' && p !== 'progress/history/system/y.md'), 'archive/plans/archive/s.md', 'archive/progress/history/system/y.md'];
    const r = check(files);
    expect(structural(r)).toEqual([]);
    expect([r.counts!.document_frozen, r.counts!.document_archived]).toEqual([1, 2]);
    expect(structural(check([...files, 'archive/plans/a.md', 'archive/README.md']))).toEqual([
      `doc-archive-frozen archive/plans/a.md the archive directory holds only frozen material (${RULES_PAGE}#冻结清单)`,
      `doc-archive-frozen archive/README.md the archive directory holds only frozen material (${RULES_PAGE}#冻结清单)`,
    ]);
  });

  it('frozen entry without files is an error', () => {
    expect(structural(check(FILES.filter(p => !p.startsWith('progress/history/system/'))))).toEqual([
      `documents-frozen-unmatched ${RULES_PAGE}:13 frozen-list entry 旧记录 matches no file: progress/history/system/**`,
    ]);
    // Each path rule of a row counts: a misspelt or missing file in a row that lists files is an error even when the
    // other rules of the row match.
    expect(structural(check(FILES.filter(p => p !== 'plans/legacy.md')))).toEqual([
      `documents-frozen-unmatched ${RULES_PAGE}:14 frozen-list entry 旧计划 matches no file: plans/legacy.md`,
    ]);
  });

  it('lifecycle order', () => {
    const rules = rulesOf(CATEGORIES + FROZEN);
    for (const [path, want] of [['archive/plans/archive/s.md', 'archived'], ['plans/archive/s.md', 'frozen'], ['plans/legacy.md', 'frozen'],
      ['plans/a.md', 'active'], ['progress/history/koine/x.md', 'reference'], ['docs/x.md', undefined]] as const) {
      expect(lifecycleOf(path, rules).lifecycle, path).toBe(want);
    }
  });

  it('missing rules page', () => {
    // The checker reported the missing page as an error, and judged the Markdown documents' reachability still. A commit
    // without the page gives that error and none of the other checks, nor counts (port map row 36: docs/x.md is not
    // judged here); the info documents-rules-missing of lib/documents.ts is the pages' and the front matter's.
    const facts = new Map([['README.md', linkFacts('# R\n')], ['docs/x.md', linkFacts('# X\n')]]);
    const r = checkDocuments({ lifecycles: LIFECYCLES, files: FILES, facts, ledger: new Map() }, ctx);
    expect(found(r)).toEqual([`documents-table ${RULES_PAGE} missing; it holds the category table and the frozen list`]);
    expect(r.diagnostics[0].level).toBe('error');
    expect(r.counts).toBeUndefined();
  });

  it('a commit without the page, a run without a table spec and a head read as history', async () => {
    // At a commit with the table spec, the page missing is the one error (above). A run without a table spec reads none
    // of the tables the spec gives (lib/spec.ts), T28 and T29 neither, and a head read as history was checked by the
    // checker of its time: nothing is judged then, with the page or without it (port map row 36).
    const tmp = tempDir('documents-spec');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      const without = commitFiles(dir, { 'README.md': '# R\n', 'x.md': '# X\n' }, 'first');
      const withPage = commitFiles(dir, { [RULES_PAGE]: CATEGORIES + FROZEN }, 'the page');
      const judged = async (rev: string, spec: TableSpec | undefined, history = false) => {
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') }, revs: { 'casxi-build': rev } });
        try {
          return await withTableSpec(spec, async () => {
            const { part, counts } = await extractDocuments(opened.ctx!, await extractLinks(opened.ctx!));
            return [...part.diagnostics.map(d => `${d.level} ${d.code} ${d.src?.path}`), ...counts];
          }, history);
        } finally {
          opened.close();
        }
      };
      expect(await judged(without, TABLE)).toEqual([`error documents-table ${RULES_PAGE}`]);
      expect(await judged(withPage, TABLE)).toContain('error doc-category-count x.md');
      for (const rev of [without, withPage]) {
        expect(await judged(rev, undefined), rev).toEqual([]);
        expect(await judged(rev, TABLE, true), rev).toEqual([]);
      }
    } finally {
      tmp.remove();
    }
  });

  it('tracked files in git', async () => {
    // The files are those of the commit read, or of a working tree's index (staged new files too); not the untracked
    // files the checker added (port map row 32), not atlas/.
    const tmp = tempDir('documents-git');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      const page = `${CATEGORIES.replace('`README.md`', '`README.md`、`docs/governance/documents.md`')}${FROZEN}`;
      commitFiles(dir, { 'README.md': '# R\n', [RULES_PAGE]: page, 'kept.txt': 'x\n', 'deleted.txt': 'x\n', 'atlas/a.ts': 'x\n', '.gitignore': '*.log\n/.venv/\n' }, 'first');
      rmSync(join(dir, 'deleted.txt'));
      writeFiles(dir, { 'new.md': '# new\n', 'ignored.log': 'x\n', '.venv/x.py': 'x\n' });
      const judged = async () => {
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') }, worktree: dir });
        try {
          const links = await extractLinks(opened.ctx!);
          const { part } = await extractDocuments(opened.ctx!, links);
          return part.diagnostics.filter(d => d.code === 'doc-category-count').map(d => d.src?.path);
        } finally {
          opened.close();
        }
      };
      expect(await judged()).toEqual(['.gitignore', 'kept.txt']);
      git(dir, 'add', 'new.md');
      expect(await judged()).toEqual(['.gitignore', 'kept.txt', 'new.md']);
    } finally {
      tmp.remove();
    }
  });

  it('tracked files outside git', () => {
    // A commit's files are all judged, those under work/, artifacts/ and __pycache__ too (the checker left them out only
    // outside git); atlas/ never.
    const files = ['README.md', 'atlas/a.ts', 'work/x.md', 'artifacts/y.md', 'scripts/__pycache__/z.pyc', 'scripts/check.py'];
    expect(structural(check(files)).filter(x => x.startsWith('doc-category-count')).map(x => x.split(' ')[1])).toEqual(['work/x.md', 'artifacts/y.md', 'scripts/__pycache__/z.pyc']);
    expect(check(files).counts!.document_files).toBe(5);
  });
});

describe('Reachability', () => {
  it('links directories and html attributes', () => {
    const body = '[脚本](scripts/)\n[工具][t]\n\n[t]: tools/heavy/heavy.sh\n'
      + '<img src="assets/a.svg" srcset="assets/b.svg 1x, assets/c.svg 2x">\n'
      + '<a href="data/d.tsv">d</a>\n[根](./)\n[外](../x.sh)\n[绝对](/etc/hosts)\n';
    expect([...linkTargets(new Set(['README.md']), new Map([['README.md', linkFacts(body)]]))].sort())
      .toEqual(['assets/a.svg', 'assets/b.svg', 'assets/c.svg', 'data/d.tsv', 'scripts', 'tools/heavy/heavy.sh']);
    expect([...linkTargets(new Set(['docs/a.md']), new Map([['docs/a.md', linkFacts('[上](../scripts/x.py#L1)\n')]]))]).toEqual(['scripts/x.py']);
  });

  it('only reachable markdown counts and markdown is not judged', () => {
    // Which documents are reached is the links' (the checker's check-docs.py gave the set): docs/hidden.md first not
    // linked, then linked.
    const files = ['README.md', 'docs/hidden.md', 'scripts/a.py', 'scripts/sub/b.py', 'tools/t.sh', 'other.txt', 'root.txt'];
    const page = '| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |\n| --- | --- | --- | --- | --- |\n| `all` | 全部 | `**` | — | `active` |\n\n| 组 | 路径规则 | 依据 |\n| --- | --- | --- |\n';
    const hidden = { 'docs/hidden.md': '[t](../tools/t.sh)\n' };
    expect(unreachable(check(files, page, { 'README.md': '[s](scripts)\n[r](./)\n', ...hidden }))).toEqual(['docs/hidden.md', 'tools/t.sh', 'other.txt', 'root.txt']);
    expect(unreachable(check(files, page, { 'README.md': '[s](scripts)\n[r](./)\n[h](docs/hidden.md)\n', ...hidden }))).toEqual(['other.txt', 'root.txt']);
  });

  it('errors since the switch', () => {
    const r = check(FILES, CATEGORIES + FROZEN, { 'README.md': '[检查](scripts/check.py)\n' });
    expect(r.diagnostics.filter(d => d.code === 'doc-unreachable').map(d => [d.level, d.src?.path, d.message])).toEqual([
      ['error', 'tools/heavy/heavy.sh', UNREACHABLE],
      ['error', 'tools/heavy/tests/t.sh', UNREACHABLE],
    ]);
    expect(r.diagnostics.some(d => d.level !== 'error')).toBe(false);
    expect(r.counts!.document_unreachable).toBe(2);
  });
});

describe('LinkTargets', () => {
  it('check docs reports document warnings and errors', () => {
    const page = `# 规则\n\n${CATEGORIES.replace('# Rules\n', '')}${FROZEN}`;
    const docs = { 'README.md': '# Fixture\n\n- [规则](docs/governance/documents.md)\n', [RULES_PAGE]: page, 'progress/history/system/y.md': '# Y\n' };
    const r = check([...Object.keys(docs), 'scripts/check.py', 'unknown.txt'], page, docs);
    expect(found(r)).toContain(`doc-category-count unknown.txt no document category matches; add a path rule to ${RULES_PAGE}#类别表`);
    expect(found(r)).toContain(`doc-unreachable scripts/check.py ${UNREACHABLE}`);
  });
});

describe('0.2 DD-169: one matcher of the path rules', () => {
  it('reports the path rules the checker rejected, and matches them as fnmatch does', () => {
    // Each was accepted silently before (a01-t02/b2/before-fix/); the matches are those of the start commit's glob_match.
    for (const [pattern, matches] of [
      ['x/?.md', [['x/a.md', true], ['x/ab.md', false]]],
      ['x/!.md', [['x/!.md', true], ['x/a.md', false]]],
      ['x/[!a]*.md', [['x/b.md', true], ['x/a.md', false]]],
      ['archive/x.md', [['archive/x.md', true], ['x.md', false]]],
      ['../x.md', [['../x.md', true], ['x.md', false]]],
      ['x/../y.md', [['x/../y.md', true], ['y.md', false]]],
      ['/x.md', [['/x.md', true], ['x.md', false]]],
      ['x//y.md', [['x//y.md', true], ['x/y.md', false]]],
      ['x/a**/b', [['x/ab/b', true], ['x/a/b', true], ['x/a/c/b', false]]],
    ] as const) {
      const t = readDocumentTables(`${CATEGORIES}| \`x\` | X | \`${pattern}\` | — | \`active\` |\n${FROZEN}`, LIFECYCLES);
      expect(t.problems, pattern).toEqual([{ line: 10, message: `'${pattern}' is not a relative glob pattern outside the archive directory` }]);
      expect(t.categories!.at(-1)!.patterns).toEqual([pattern]);
      for (const [path, want] of matches) expect(globMatch(path, pattern), `${path} ~ ${pattern}`).toBe(want);
    }
    // The same in the frozen list and the exclusions.
    expect(readDocumentTables(`${CATEGORIES}| \`x\` | X | \`x/*.md\` | \`x/?.md\` | \`active\` |\n${FROZEN}| g | \`y//z\` | d |\n`, LIFECYCLES).problems).toEqual([
      { line: 10, message: "'x/?.md' is not a relative glob pattern outside the archive directory" },
      { line: 16, message: "'y//z' is not a relative glob pattern outside the archive directory" },
    ]);
  });

  it('matches the 18 cases of the start commit as both matchers did (a01-t02/scan/glob-*.tsv)', () => {
    for (const [path, pattern, want] of [
      ['].md', '[]a].md', true], ['a.md', '[]a].md', true], ['-.md', '[a-].md', true], ['-.md', '[-a].md', true],
      ['b.md', '[z-a].md', false], ['[.md', '[.md', true], ['a].md', 'a].md', true], ['.x', '*x', true], ['.x', '.*', true],
      ['x.', '*.', true], ['ab', 'a*b*', true], ['.a/b', '*/b', true], ['a.b', 'a[.]b', true], ['.github', '.*', true],
      ['a', '[a]', true], ['A', '[a]', false], ['1', '[0-9]', true], ['x', '[0-9]', false],
    ] as const) expect(globMatch(path, pattern), `${path} ~ ${pattern}`).toBe(want);
  });
});

describe('projects in the ledger (D3)', () => {
  /** tracking.md with the effectivity table (T55): project → [stage, state]. */
  const tracking = (rows: Record<string, [string, string]>) => [
    '# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |',
    ...Object.entries(rows).map(([p, [stage, state]]) => `| ${p} | ${stage} | ${state} |`), '',
  ].join('\n');
  const page = '| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |\n| --- | --- | --- | --- | --- |\n| `all` | 全部 | `**` | — | `active` |\n\n| 组 | 路径规则 | 依据 |\n| --- | --- | --- |\n';
  const docs = {
    'README.md': '# R\n',
    'progress/history/kyto/2026-12-08-e00-t00-batch1.md': '# 批次\n\n[表](../../data/kyto-0.1/a.tsv)\n',
    'progress/projects/kyto-0.1.md': '# kyto 0.1\n',
    'progress/projects/kyto-0.2.md': '# kyto 0.2\n',
    'progress/projects/krepi-0.1.md': '# krepi 0.1\n',
    'progress/projects/krepi-0.1-f00.md': '# F00\n',
    'progress/history/kosmo/2026-12-08-x.md': '# x\n',
    'progress/history/kalyx/2026-12-08-x.md': '# x\n',
    'progress/history/kyto/old/x.md': '# x\n',
  };
  const files = [...Object.keys(docs), 'progress/data/kyto-0.1/a.tsv'];
  const states = { kyto: ['0.1', '台账'], krepi: ['0.1', '台账'], kosmo: ['0.1', '影子'], kalyx: ['0.2', '已回退'] } as Record<string, [string, string]>;

  it('count the records and current pointer pages of a project in 台账 as reached, not those of 影子 or 已回退', () => {
    const ledger = ledgerOf(tracking(states), TABLE);
    expect([...ledger]).toEqual([['kyto', '0.1'], ['krepi', '0.1']]);
    expect(unreachable(check(files, page, docs, ledger))).toEqual([
      'progress/history/kalyx/2026-12-08-x.md', 'progress/history/kosmo/2026-12-08-x.md', 'progress/history/kyto/old/x.md', 'progress/projects/kyto-0.2.md',
    ]);
    // Without a row, as at the start commit, the checker's reading: none of them.
    const none = unreachable(check(files, page, docs, ledgerOf(tracking({}), TABLE)));
    expect(none).toEqual([...Object.keys(docs).filter(p => p !== 'README.md').sort(), 'progress/data/kyto-0.1/a.tsv']);
    // A table that does not read gives no project (the gate on tables judges its cells).
    expect(ledgerOf(tracking({ kyto: ['0.1', '切换中'] }), TABLE).size).toBe(0);
  });

  it('reads the table at the commit of the run', async () => {
    const tmp = tempDir('documents-ledger');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      commitFiles(dir, { ...docs, 'progress/data/kyto-0.1/a.tsv': 'a\n', [RULES_PAGE]: page, 'docs/governance/tracking.md': tracking(states) }, 'first');
      git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
      const run = async () => {
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') } });
        try {
          return await withTableSpec(TABLE, async () => {
            const links = await extractLinks(opened.ctx!);
            const out = await extractDocuments(opened.ctx!, links);
            return { unreachable: out.part.diagnostics.filter(d => d.code === 'doc-unreachable').map(d => d.src?.path), counts: out.counts };
          });
        } finally {
          opened.close();
        }
      };
      const first = await run();
      expect(first.unreachable).toEqual(['docs/governance/documents.md', 'docs/governance/tracking.md', 'progress/history/kalyx/2026-12-08-x.md',
        'progress/history/kosmo/2026-12-08-x.md', 'progress/history/kyto/old/x.md', 'progress/projects/kyto-0.2.md']);
      expect(first.counts).toEqual([documentCountLine({ document_files: 12, document_categories: 1, document_frozen: 0, document_archived: 0, document_unreachable: 0 })]);
      commitFiles(dir, { 'docs/governance/tracking.md': tracking({ ...states, kyto: ['0.1', '影子'] }) }, 'kyto back to 影子');
      git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
      expect((await run()).unreachable).toContain('progress/history/kyto/2026-12-08-e00-t00-batch1.md');
    } finally {
      tmp.remove();
    }
  });
});

describe('maintenance records while a project is in the ledger (koine/0.3/A04/T03 D2, 0.3\'s DD-369)', () => {
  // The rehearsal's r17 (koine/0.3/C01/T00 batch 2): a pull request that adds one maintenance record, linked from
  // nowhere. Once a project reads 台账 its pointer page links no record, so the effectivity table is the entry for the
  // maintenance records too (documents.md#入口可达, OD-D564); with none in 台账 the current pages link them, as before.
  const tracking = (rows: Record<string, [string, string]>) => [
    '# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |',
    ...Object.entries(rows).map(([p, [stage, state]]) => `| ${p} | ${stage} | ${state} |`), '',
  ].join('\n');
  const page = '| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |\n| --- | --- | --- | --- | --- |\n| `all` | 全部 | `**` | — | `active` |\n\n| 组 | 路径规则 | 依据 |\n| --- | --- | --- |\n';
  const MAINT = 'progress/history/maintenance/2026-12-15-rehearsal-maint.md';
  const docs = { 'README.md': '# R\n', [MAINT]: '# 维护记录\n\n[表](../../data/maintenance/a.tsv)\n' };
  const files = [...Object.keys(docs), 'progress/data/maintenance/a.tsv'];
  const states = (state: string): Record<string, [string, string]> => ({ koine: ['0.3', state], kalyx: ['0.3', '影子'] });

  it('count as reached while the table has a project in 台账, and what they link too; not with 影子, 已回退 or no table', () => {
    expect(unreachable(check(files, page, docs, ledgerOf(tracking(states('台账')), TABLE)))).toEqual([]);
    for (const rows of [states('影子'), states('已回退'), {}]) {
      expect(unreachable(check(files, page, docs, ledgerOf(tracking(rows), TABLE)))).toEqual([MAINT, 'progress/data/maintenance/a.tsv']);
    }
    expect(unreachable(check(files, page, docs))).toEqual([MAINT, 'progress/data/maintenance/a.tsv']);
  });

  it('reads the table at the commit of the run, not its first parent: a rollback reports them on itself', async () => {
    const tmp = tempDir('documents-maintenance');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      const run = async () => {
        git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') } });
        try {
          return await withTableSpec(TABLE, async () => {
            const out = await extractDocuments(opened.ctx!, await extractLinks(opened.ctx!));
            return out.part.diagnostics.filter(d => d.code === 'doc-unreachable').map(d => d.src?.path).filter(p => p?.startsWith('progress/'));
          });
        } finally {
          opened.close();
        }
      };
      commitFiles(dir, { ...docs, 'progress/data/maintenance/a.tsv': 'a\n', [RULES_PAGE]: page, 'docs/governance/tracking.md': tracking(states('台账')) }, 'koine in 台账');
      expect(await run()).toEqual([]);
      commitFiles(dir, { 'docs/governance/tracking.md': tracking(states('已回退')) }, 'koine rolled back');
      expect(await run()).toEqual([MAINT, 'progress/data/maintenance/a.tsv']);
    } finally {
      tmp.remove();
    }
  });
});
