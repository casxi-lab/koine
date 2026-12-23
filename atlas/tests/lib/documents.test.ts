// The tables of koine's docs/governance/documents.md (extractor/lib/documents.ts) and what the
// extractor derives from them (extractor/sources/docs.ts): the path rules in every form the page
// uses, exclusions, the archive prefix, a file that matches no row or two, each step of the
// lifecycle order, the documents' category, lifecycle and successors, the page or a table missing,
// and the two warnings on frozen material, on an invented repository: a frozen file changed after
// it was frozen (its content, only its link paths, a rename only, a change in the commit that froze
// it) and links of current pages to frozen material (not pinned, pinned, marked as history, on a
// reference page, on a legacy page, a reference definition, a GitHub link at a branch).
//
// Fixtures: tests/fixtures/lib/documents.md is docs/governance/documents.md at koine 0efdaeba; the
// lifecycles a category or a field can give are those of tests/fixtures/lib/metadata.md (the page beside atlas/).

import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Diagnostic, Doc } from '../../shared/model.ts';
import { createContext, parseCtx, type ExtractCtx } from '../../extractor/lib/context.ts';
import { categoriesOf, globMatch, lifecycleOf, parseDocumentRules, readDocumentRules } from '../../extractor/lib/documents.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { extractDocs, migrationMasked, onlyMigrationChanges, parseDoc } from '../../extractor/sources/docs.ts';
import { commitFiles, git, initRepo, tempDir } from './temp-repo.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const ctx = parseCtx(SHA);
const PAGE = readFileSync(new URL('../fixtures/lib/documents.md', import.meta.url), 'utf8');
const METADATA = readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8');
/** active, reference and legacy: the lifecycle row of metadata.md's field tables. */
const LIFECYCLES = parseMetadataRules(METADATA, ctx).rules.lifecycle!.values;
const RULES = parseDocumentRules(PAGE, ctx, LIFECYCLES).rules!;
const GOV_ROW = '| CAS 治理页 | `docs/governance/cas-*.md` | ADR-0055 决策 8 |';

describe('the tables of docs/governance/documents.md', () => {
  it('reads the category table and the frozen list', () => {
    const { rules, diagnostics } = parseDocumentRules(PAGE, ctx, LIFECYCLES);
    expect(diagnostics).toEqual([]);
    expect(rules!.categories.map(c => c.key)).toEqual([
      'entry', 'overview', 'product', 'architecture', 'governance', 'research', 'decision', 'proposal', 'project-plan', 'stage-plan',
      'target-scope', 'roadmap', 'ledger', 'status', 'record', 'data', 'template', 'check', 'tool', 'repo-config', 'asset',
    ]);
    expect(rules!.categories.find(c => c.key === 'project-plan')).toMatchObject({
      patterns: ['plans/*.md', 'plans/archive/*.md'], exclusions: ['plans/*-*.md', 'plans/archive/*-*.md', 'plans/roadmap.md'], lifecycle: 'active',
    });
    expect(rules!.categories.find(c => c.key === 'record')).toMatchObject({ exclusions: [], lifecycle: 'reference' });
    expect(rules!.frozen).toHaveLength(13);
    expect(rules!.frozen[0]).toMatchObject({ group: 'System 的历史记录', patterns: ['progress/history/system/**'] });
    // Without metadata.md's lifecycles no default is read, and a field gives none either.
    const bare = parseDocumentRules(PAGE, ctx).rules!;
    expect(bare.categories.filter(c => c.lifecycle !== undefined)).toEqual([]);
    expect(lifecycleOf('docs/research/x.md', bare, 'legacy')).toEqual({ category: 'research', categories: ['research'] });
    expect(lifecycleOf('progress/history/cas/x.md', bare)).toMatchObject({ lifecycle: 'frozen' });
  });

  it('gives no rules and one info without either table or without the page', async () => {
    for (const page of [PAGE.replace('| 组 | 路径规则 | 依据 |', '| 组 | 规则 | 依据 |'), PAGE.replace('| 类别 | 名称 |', '| 类 | 名称 |')]) {
      const { rules, diagnostics } = parseDocumentRules(page, ctx);
      expect(rules).toBeUndefined();
      expect(diagnostics).toEqual([expect.objectContaining({ level: 'info', code: 'documents-rules-missing' })]);
    }
    const missing = { ...ctx, snap: { readText: async () => undefined } } as unknown as ExtractCtx;
    const read = await readDocumentRules(missing);
    expect(read.rules).toBeUndefined();
    expect(read.diagnostics).toEqual([expect.objectContaining({ level: 'info', code: 'documents-rules-missing' })]);
  });
});

describe('path rules', () => {
  it('match segment by segment: *, **, sets, leading dots and case as fnmatch has them', () => {
    const cases: [string, string, boolean][] = [
      ['plans/koine.md', 'plans/*.md', true],
      ['plans/archive/x.md', 'plans/*.md', false],                         // * stays within one segment
      ['progress/history/cas/a/b.md', 'progress/history/cas/**', true],    // ** any number of segments
      ['progress/history/cas', 'progress/history/cas/**', true],           // ... none too
      ['scripts/fixtures/four-kinds/x.md', 'scripts/fixtures/**', true],
      ['tools/heavy/tests/x.py', 'tools/*/**', true],
      ['tools/README.md', 'tools/*/**', true],                             // ** may match nothing after */
      ['plans/kyto-0.1.md', 'plans/*-[0-9]*.md', true],                    // a set
      ['plans/kyto-target-scope.md', 'plans/*-[0-9]*.md', false],
      ['tools/heavy/tests/.gitignore', 'tools/*/**', true],                // a leading dot under **
      ['.githooks/pre-commit', '.githooks/*', true],
      ['progress/data/x/.keep', 'progress/data/*/*', true],                // a leading dot under *
      ['README.md', 'readme.md', false],                                   // case matters
      ['progress/history/roadmap/R00-planning.md', 'progress/history/*/r*.md', false],
      ['DOCS/A.MD', 'DOCS/*.md', false],
      ['DOCS/A.md', 'DOCS/*.md', true],
      // Ranges across the case of letters, as fnmatch reads them: [0-Z] is 0-9, :;<=>?@ and A-Z;
      // [a-Z] is empty; [Z-a] is Z, [\]^_` and a; a - first or last is itself.
      ['docs/Abc.md', 'docs/[0-Z]*.md', true],
      ['docs/abc.md', 'docs/[0-Z]*.md', false],
      ['docs/_x.md', 'docs/[0-Z]*.md', false],
      ['docs/abc.md', 'docs/[a-Z]*.md', false],
      ['docs/Abc.md', 'docs/[a-Z]*.md', false],
      ['docs/_x.md', 'docs/[Z-a]*.md', true],
      ['docs/b.md', 'docs/[Z-a]*.md', false],
      ['docs/中.md', 'docs/[A-z]*.md', false],
      ['docs/-x.md', 'docs/[-a]*.md', true],
      ['docs/-x.md', 'docs/[a-]*.md', true],
      ['docs/b.md', 'docs/[!a-c]*.md', false],
      ['docs/d.md', 'docs/[!a-c]*.md', true],
    ];
    for (const [path, pattern, want] of cases) expect(globMatch(path, pattern), `${path} ~ ${pattern}`).toBe(want);
  });

  it('give a file the rows it matches: exclusions, the archive prefix, none, two', () => {
    expect(categoriesOf('plans/koine.md', RULES)).toEqual(['project-plan']);
    expect(categoriesOf('plans/koine-0.1.md', RULES)).toEqual(['stage-plan']);
    expect(categoriesOf('plans/roadmap.md', RULES)).toEqual(['roadmap']);
    expect(categoriesOf('progress/archive/workspace.md', RULES)).toEqual(['overview']);
    expect(categoriesOf('progress/archive/cas-0.5.md', RULES)).toEqual(['status']);
    expect(categoriesOf('archive/plans/archive/cas-0.5.md', RULES)).toEqual(['stage-plan']);
    expect(categoriesOf('archive/progress/history/cas/x.md', RULES)).toEqual(['record']);
    expect(categoriesOf('notes/x.md', RULES)).toEqual([]);
    const two = parseDocumentRules(PAGE.replace('| `asset` |', '| `extra` | 额外 | `plans/*.md` | — | `active` |\n| `asset` |'), ctx).rules!;
    expect(categoriesOf('plans/koine.md', two)).toEqual(['project-plan', 'extra']);
  });

  it('give the lifecycle by the first step that applies: archive directory, frozen list, field, category', () => {
    const life = (path: string, field?: string) => lifecycleOf(path, RULES, field);
    expect(life('archive/progress/history/cas/x.md')).toMatchObject({ category: 'record', lifecycle: 'archived' });
    expect(life('archive/somewhere/x.md')).toEqual({ categories: [], lifecycle: 'archived' });
    expect(life('progress/history/cas/x.md')).toMatchObject({ category: 'record', lifecycle: 'frozen' });
    expect(life('docs/research/cas-optimization.md', 'active')).toMatchObject({ category: 'research', lifecycle: 'frozen' });
    expect(life('docs/research/x.md', 'legacy')).toMatchObject({ category: 'research', lifecycle: 'legacy' });
    expect(life('docs/research/x.md', 'frozen')).toMatchObject({ lifecycle: 'reference' });   // not a value the field can take
    expect(life('docs/research/x.md')).toMatchObject({ lifecycle: 'reference' });
    expect(life('plans/koine.md')).toMatchObject({ category: 'project-plan', lifecycle: 'active' });
    expect(life('notes/x.md')).toEqual({ categories: [] });
  });
});

describe('documents', () => {
  it('carry their category and lifecycle, a legacy one its successors', () => {
    const legacy = parseDoc('docs/research/old.md', '---\nkind: research\nlifecycle: legacy\nsuccessor: [krepi:docs/x.md]\n---\n\n# 旧\n', ctx, undefined, undefined, RULES);
    expect(legacy.doc).toMatchObject({ category: 'research', lifecycle: 'legacy', successor: ['krepi:docs/x.md'] });
    expect(legacy.diagnostics).toEqual([]);
    const archived = parseDoc('archive/progress/history/cas/x.md', '# x\n', ctx, undefined, undefined, RULES).doc;
    expect(archived).toMatchObject({ id: 'progress/history/cas/x.md', category: 'record', lifecycle: 'archived' });
    expect(archived.successor).toBeUndefined();
    const plain = parseDoc('docs/governance/x.md', '# x\n', ctx, undefined, undefined, RULES).doc;
    expect([plain.category, plain.lifecycle]).toEqual(['governance', 'active']);
    // Only the four kinds read the field: a record or a template that writes it keeps its category's.
    const front = '---\nkind: research\nlifecycle: legacy\nsuccessor: [krepi:docs/x.md]\n---\n\n# x\n';
    for (const [path, category, lifecycle] of [['progress/history/koine/x.md', 'record', 'reference'], ['templates/x.md', 'template', 'active']]) {
      const other = parseDoc(path, front, ctx, undefined, undefined, RULES).doc;
      expect([other.category, other.lifecycle, other.successor], path).toEqual([category, lifecycle, undefined]);
    }
  });

  it('give a path that matches no category row or two no category (the check reports it); without the tables nothing is given', () => {
    // The error doc-category-count is the check's, for every file (sources/documents.ts, tests/documents/documents.test.ts).
    const none = parseDoc('notes/x.md', '# x\n', ctx, undefined, undefined, RULES);
    expect(none.doc.category).toBeUndefined();
    expect(none.doc.lifecycle).toBeUndefined();
    expect(none.diagnostics).toEqual([]);
    const two = parseDocumentRules(PAGE.replace('| `asset` |', '| `extra` | 额外 | `plans/*.md` | — | `active` |\n| `asset` |'), ctx).rules!;
    const both = parseDoc('plans/koine.md', '# x\n', ctx, undefined, undefined, two);
    expect([both.doc.category, both.doc.lifecycle, both.diagnostics]).toEqual([undefined, undefined, []]);
    const without = parseDoc('plans/koine.md', '# x\n', ctx).doc;
    expect(['category', 'lifecycle', 'successor'].filter(k => k in without)).toEqual([]);
  });
});

describe('the migration exception', () => {
  it('masks link destinations, reference targets, backticked paths and 路径:行 paths, nothing else', () => {
    expect(onlyMigrationChanges('见 [a](../x.md#y)。', '见 [a](../../archive/x.md#y)。')).toBe(true);
    expect(onlyMigrationChanges('[a]: ../x.md', '[a]: ../../x.md')).toBe(true);
    expect(onlyMigrationChanges('见 `progress/history/cas/x.md:12`。', '见 `archive/progress/history/cas/x.md:12`。')).toBe(true);
    expect(onlyMigrationChanges('见 `progress/history/cas/` 下。', '见 `archive/progress/history/cas/` 下。')).toBe(true);
    expect(onlyMigrationChanges('见 progress/history/cas/x.md:12。', '见 archive/progress/history/cas/x.md:12。')).toBe(true);
    // A path in the text that is neither backticked nor a 路径:行 quote, and a pinned reference's path.
    expect(onlyMigrationChanges('见 progress/history/cas/ 下。', '见 archive/progress/history/cas/ 下。')).toBe(false);
    expect(onlyMigrationChanges('见 `koine@abc1234:docs/a.md`。', '见 `koine@abc1234:docs/b.md`。')).toBe(false);
    expect(onlyMigrationChanges('见 koine@abc1234:docs/a.md:3。', '见 koine@abc1234:docs/b.md:3。')).toBe(false);
    expect(onlyMigrationChanges('见 `progress/history/cas/x.md:12`。', '见 `progress/history/cas/x.md:13`。')).toBe(false);
    expect(onlyMigrationChanges('任务 krepi/0.1/F00/T01。', '任务 krepi/0.1/F00/T02。')).toBe(false);
    expect(onlyMigrationChanges('见 [a](x.md)。', '见 [b](x.md)。')).toBe(false);
    expect(onlyMigrationChanges('一\n二', '一\n二\n三')).toBe(false);
    expect(migrationMasked('[a](x.md) 与 `docs/y.md` 和 F04/T08')).toBe('[a](·) 与 `·` 和 F04/T08');
  });
});

// ------------------------------------------------------------------------------------------------
// An invented koine: frozen files changed along its history, and current pages that link to them.

const tmp = tempDir('documents');
const root = join(tmp.dir, 'repos');
const build = join(root, 'casxi-build');
const commits: Record<string, string> = {};
let docs: Doc[] = [];
let diagnostics: Diagnostic[] = [];
const cacheBefore = process.env.ATLAS_CACHE;

/** A record long enough for git to see its move as a rename when one link of it changes. */
const R_TEXT = (link: string) => ['# r', '', `见 [x](${link})。`, '', ...Array.from({ length: 12 }, (_, i) => `- 第 ${i + 1} 条，照原样保留。`), ''].join('\n');

/** Move `from` to `to` (with new text when given) and commit. */
function move(from: string, to: string, message: string, text?: string): string {
  const old = readFileSync(join(build, from), 'utf8');
  rmSync(join(build, from));
  return commitFiles(build, { [to]: text ?? old }, message);
}

const RULES_PAGE = [
  '# rules', '',
  '- 依据 [r](../../archive/progress/history/cas/r.md)。',                                                         // 3: reported
  `- 见 [r](https://github.com/casxi-lab/koine/blob/${SHA}/archive/progress/history/cas/r.md)。`,                // 4: pinned
  '- 历史：旧的已归档，只作参考：[r](../../archive/progress/history/cas/r.md)。',                                     // 5: reported, whatever the words
  '- 依据 [s][s]，与 [x](x.md)。',                                                                              // 6: a reference (its definition counts) and an active file
  '- 依据 [a](https://github.com/casxi-lab/koine/blob/main/docs/governance/cas-a.md)。',                          // 7: a branch is no pin
  '',
  '[s]: ../../archive/progress/history/cas/s.md',                                                               // 9: reported
].join('\n');

beforeAll(async () => {
  process.env.ATLAS_CACHE = 'off';
  initRepo(build, 'https://github.com/casxi-lab/koine.git');
  commits.first = commitFiles(build, {
    'README.md': '# koine\n',
    'docs/governance/metadata.md': METADATA,
    'docs/governance/documents.md': PAGE.replace(`${GOV_ROW}\n`, ''),
    'docs/governance/x.md': '# x\n',
    'docs/governance/cas-a.md': '# CAS a\n\n第一版。\n',
    'progress/history/cas/r.md': R_TEXT('../../../docs/governance/x.md'),
    'progress/history/cas/s.md': '# s\n\n内容。\n',
  }, 'first');
  commits.before = commitFiles(build, { 'docs/governance/cas-a.md': '# CAS a\n\n第二版。\n' }, 'changed before it is frozen');
  commits.freeze = commitFiles(build, { 'docs/governance/documents.md': PAGE, 'docs/governance/cas-a.md': '# CAS a\n\n冻结时的版本。\n' }, 'frozen and changed at once');
  commits.edit = commitFiles(build, { 'docs/governance/cas-a.md': '# CAS a\n\n冻结之后又改。\n' }, 'changed after it is frozen');
  commits.links = move('progress/history/cas/r.md', 'archive/progress/history/cas/r.md', 'moved, links rewritten', R_TEXT('../../../../docs/governance/x.md'));
  commits.rename = move('progress/history/cas/s.md', 'archive/progress/history/cas/s.md', 'moved only');
  commits.archived = commitFiles(build, { 'archive/progress/history/cas/s.md': '# s\n\n新内容。\n' }, 'archived file changed');
  commits.pages = commitFiles(build, {
    'docs/governance/rules.md': `${RULES_PAGE}\n`,
    'progress/history/koine/2026-11-21-x.md': '# x\n\n依据 [r](../../../archive/progress/history/cas/r.md)。\n',
    // Legacy by its front matter: checked as a current page.
    'docs/research/legacy.md': '---\nkind: research\nlifecycle: legacy\nsuccessor: [krepi:docs/x.md]\n---\n\n# 遗留\n\n依据 [r](../../archive/progress/history/cas/r.md)。\n',
  }, 'pages');
  git(build, 'update-ref', 'refs/remotes/origin/main', commits.pages);
  const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: root } });
  try {
    const out = await extractDocs(opened.ctx!);
    docs = out.part.entities as Doc[];
    diagnostics = out.part.diagnostics;
  } finally {
    opened.close();
  }
});
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
  tmp.remove();
});

const of = (code: string) => diagnostics.filter(d => d.code === code);

describe('frozen material on an invented repository', () => {
  it('gives every document its category and lifecycle at the commit read', () => {
    const at = (id: string) => docs.find(d => d.id === id);
    expect(at('progress/history/cas/r.md')).toMatchObject({ path: 'archive/progress/history/cas/r.md', category: 'record', lifecycle: 'archived' });
    expect(at('docs/governance/cas-a.md')).toMatchObject({ category: 'governance', lifecycle: 'frozen' });
    expect(at('docs/governance/rules.md')).toMatchObject({ category: 'governance', lifecycle: 'active' });
    expect(at('progress/history/koine/2026-11-21-x.md')).toMatchObject({ category: 'record', lifecycle: 'reference' });
    expect(at('docs/research/legacy.md')).toMatchObject({ category: 'research', lifecycle: 'legacy', successor: ['krepi:docs/x.md'] });
    expect(of('documents-rules-missing')).toEqual([]);
  });

  it('reports a frozen file changed after it was frozen, not a move or a change in the commit that froze it (doc-frozen-edited)', () => {
    const edited = of('doc-frozen-edited');
    expect(edited.map(d => [d.level, d.src?.path])).toEqual([
      ['warning', 'docs/governance/cas-a.md'],
      ['warning', 'archive/progress/history/cas/s.md'],
    ]);
    expect(edited[0].message).toContain(`changed by ${commits.edit.slice(0, 7)}`);
    expect(edited[1].message).toContain(`changed by ${commits.archived.slice(0, 7)}`);
    for (const c of [commits.before, commits.freeze, commits.links, commits.rename]) {
      expect(edited.some(d => d.message.includes(c.slice(0, 7))), c).toBe(false);
    }
    // The move with rewritten links is a rename that changed the content, within the exception.
    expect(git(build, 'diff', '-M', '--name-status', `${commits.links}^`, commits.links).trim()).toMatch(/^R\d+\tprogress\/history\/cas\/r\.md\tarchive\/progress\/history\/cas\/r\.md$/);
  });

  it('reports links of current pages to frozen material that pin no commit, whatever the line says (doc-frozen-basis)', () => {
    const basis = of('doc-frozen-basis');
    expect(basis.map(d => [d.level, d.src?.path, d.src?.line])).toEqual([
      ['warning', 'docs/governance/rules.md', 3],
      ['warning', 'docs/governance/rules.md', 5],
      ['warning', 'docs/governance/rules.md', 7],
      ['warning', 'docs/governance/rules.md', 9],
      ['warning', 'docs/research/legacy.md', 9],
    ]);
    expect(basis[0].message).toContain('links to archive/progress/history/cas/r.md (archived)');
    expect(basis[2].message).toContain('links to docs/governance/cas-a.md (frozen)');
    expect(basis[3].message).toContain('links to archive/progress/history/cas/s.md (archived)');
  });
});
