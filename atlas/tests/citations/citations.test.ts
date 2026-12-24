// The check of the "path:line" citations (extractor/sources/citations.ts) that koine/0.3/A01/T02 batch 3 moved from
// scripts/check_citations.py: the cases of scripts/test_check_citations.py (the describe and test names are the Python
// classes and tests; progress/data/koine-0.3/a01-t02-port-map.tsv rows 79–100 map them), with the checker's messages,
// then 0.2's DD-156 (a path that starts with "."; D2), the known list read as T40 gives it, and the run.
//
// Fixtures: FILES and the page "# 页" with twenty lines are the Python tests'; the known list's header is T40's columns
// of the fixture spec (tests/fixtures/lib/metadata.md).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContext, isMarkdownDocument, parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec, tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { checkCitations, citationCountLine, citationsOf, extractCitations, KNOWN_LIST, KNOWN_TYPE, readKnown } from '../../extractor/sources/citations.ts';
import { checkDocsProse } from '../../extractor/lib/prose.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { commitFiles, initRepo, tempDir } from '../lib/temp-repo.ts';

const ctx = parseCtx('0'.repeat(40));
const HEADER_COLUMNS = tableSpec()!.names(KNOWN_TYPE);
const FILES = ['plans/koine-0.2.md', 'docs/governance/metadata.md', 'README.md', 'atlas/slice/main.ts', 'archive/plans/archive/kyma-0.1.md',
  'progress/history/koine/2026-11-28-x.md', 'progress/projects/a.md'];
const HEADER = `${HEADER_COLUMNS.join('\t')}\n`;
const PAGE = `# 页\n\n${'行\n'.repeat(20)}`;
const cacheBefore = process.env.ATLAS_CACHE;
beforeAll(() => {
  process.env.ATLAS_CACHE = 'off';
});
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
});

const entry = (file: string, cited: string, o: { target?: string; group?: string; dd?: string; origin?: string } = {}) =>
  `${[file, cited, o.target ?? cited.slice(0, cited.lastIndexOf(':')), o.group ?? 'current', o.dd ?? '-', o.origin ?? 'g00-t02-d2'].join('\t')}\n`;

/**
 * The check on the Python tests' tree (with the files `extra` besides) with `body` at `source` and the known list `known`
 * (none when undefined), as `path:line: message`.
 */
function run(body: string, source = 'progress/projects/a.md', known: string | undefined = HEADER, extra: readonly string[] = []) {
  const docs = new Map(FILES.filter(isMarkdownDocument).map(f => [f, PAGE] as [string, string]));
  docs.set(source, body);
  const files = new Set([...FILES, ...extra, source, ...(known === undefined ? [] : [KNOWN_LIST])]);
  const result = checkCitations({ docs, files, ...(known === undefined ? {} : { known }), header: HEADER_COLUMNS }, ctx);
  return { errors: result.diagnostics.map(d => `${d.src?.path}:${d.src?.line}: ${d.message}`), counts: result.counts };
}
const reported = (body: string, source?: string, known?: string) => run(body, source, known).errors;
const hits = (body: string, cited: string, known?: string) => reported(`# 页\n\n${body}`, undefined, known).filter(e => e.includes(`the line citation ${cited} names`)).length;
const clean = (body: string, known?: string) => expect(reported(`# 页\n\n${body}`, undefined, known)).toEqual([]);

describe('Citations', () => {
  // Positive cases: an unpinned citation of this repository's file outside the list is an error.

  it('unpinned citation in prose is reported', () => {
    expect(reported('# 页\n\n见 plans/koine-0.2.md:12。\n')).toEqual([
      'progress/projects/a.md:3: the line citation plans/koine-0.2.md:12 names plans/koine-0.2.md without a commit; write it pinned, '
      + 'koine@<commit>:plans/koine-0.2.md:12 (docs/governance/metadata.md#引用的写法)',
    ]);
  });

  it('inline code and tables are read', () => {
    expect(hits('见 `plans/koine-0.2.md:12`。\n', 'plans/koine-0.2.md:12')).toBe(1);
    expect(hits('| a | b |\n| --- | --- |\n| `plans/koine-0.2.md:3` | plans/koine-0.2.md:3 |\n', 'plans/koine-0.2.md:3')).toBe(2);
  });

  it('ranges with either dash', () => {
    expect(hits('`plans/koine-0.2.md:3-5`、`plans/koine-0.2.md:7–9`\n', 'plans/koine-0.2.md:3-5')).toBe(1);
    expect(hits('`plans/koine-0.2.md:7–9`\n', 'plans/koine-0.2.md:7–9')).toBe(1);
  });

  it('relative paths resolve like links', () => {
    expect(hits('`../../plans/koine-0.2.md:4`\n', '../../plans/koine-0.2.md:4')).toBe(1);
    expect(hits('`./plans/koine-0.2.md:4`\n', './plans/koine-0.2.md:4')).toBe(1);
  });

  it('root names this repository keys atlas and archive', () => {
    // A root file name without a key is read as this repository's file (write krepi@<commit>:README.md:3).
    expect(hits('`README.md:3`\n', 'README.md:3')).toBe(1);
    expect(hits('`koine:plans/koine-0.2.md:3`、`casxi-build:plans/koine-0.2.md:3`\n', 'plans/koine-0.2.md:3')).toBe(2);
    expect(hits('`atlas/slice/main.ts:447`\n', 'atlas/slice/main.ts:447')).toBe(1);
    // A path moved into the archive directory is still this repository's file.
    expect(hits('`plans/archive/kyma-0.1.md:61`\n', 'plans/archive/kyma-0.1.md:61')).toBe(1);
  });

  it('history records and decisions are checked too', () => {
    expect(reported('# 记录\n\n`plans/koine-0.2.md:3`\n', 'progress/history/koine/2026-11-28-x.md')).toHaveLength(1);
  });

  // Negative cases: pinned, other repositories, anchors, unresolvable paths, listed citations.

  it('pinned citations are not reported', () => {
    clean('`koine@8977aa64:plans/koine-0.2.md:12`、`casxi-build@1234567:plans/koine-0.2.md:3–4`、'
      + '`krepi@abcdef0:README.md:3`、只写提交号 `0123456789abcdef:plans/koine-0.2.md:5`\n');
  });

  it('continuation follows its citation', () => {
    clean('`koine@8977aa64:plans/koine-0.2.md:12` 与 `:14`\n');
  });

  it('other repositories and aliases are not reported', () => {
    clean('`krepi:plans/koine-0.2.md:3`、`K:plans/koine-0.2.md:3`、`kyto:README.md:3`\n');
  });

  it('anchors and links are not citations', () => {
    clean(`[节](../../plans/koine-0.2.md#推进队列)、\`plans/koine-0.2.md#推进队列\`、[行](https://github.com/casxi-lab/koine/blob/${'0'.repeat(40)}/plans/koine-0.2.md#L3)\n`);
  });

  it('unresolvable paths are not this repositorys files', () => {
    clean('`src/lib.rs:10`、`plans/missing.md:3`、`12:30`、`docs/governance/:3`\n');
  });

  it('fenced blocks and front matter are skipped', () => {
    clean('```text\nplans/koine-0.2.md:3\n```\n\n~~~\n`README.md:4`\n~~~\n');
    expect(reported('---\nkind: batch\nnote: plans/koine-0.2.md:3\n---\n\n# 记录\n', 'progress/history/koine/2026-11-28-x.md')).toEqual([]);
  });

  it('listed citations pair by file and text not line', () => {
    const known = HEADER + entry('progress/projects/a.md', 'plans/koine-0.2.md:12');
    clean('`plans/koine-0.2.md:12`\n', known);
    // The line moved: still paired.
    clean('\n\n\n更多的行。\n\n`plans/koine-0.2.md:12`\n', known);
  });

  // Counting and stale entries.

  it('pairs are counted', () => {
    const errors = reported('# 页\n\n`plans/koine-0.2.md:12`\n\n`plans/koine-0.2.md:12`\n', undefined, HEADER + entry('progress/projects/a.md', 'plans/koine-0.2.md:12'));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^progress\/projects\/a\.md:5: the line citation/);
  });

  it('stale entries are reported', () => {
    expect(reported('# 页\n\n`plans/koine-0.2.md:12`\n', undefined, HEADER + entry('progress/projects/a.md', 'plans/koine-0.2.md:12').repeat(2))).toEqual([
      'citations-known.tsv:3: progress/projects/a.md no longer holds the listed citation plans/koine-0.2.md:12; delete the entry in the PR that rewrites or deletes the citation',
    ]);
  });

  it('a renumbered citation is stale and new', () => {
    // Changing the line number in place (as the krepi status page did) leaves a stale entry and a new citation.
    const errors = reported('# 页\n\n`plans/koine-0.2.md:13`\n', undefined, HEADER + entry('progress/projects/a.md', 'plans/koine-0.2.md:12'));
    expect(errors).toHaveLength(2);
    expect(errors.some(e => e.includes('no longer holds'))).toBe(true);
  });

  it('counts', () => {
    const { counts } = run('# 页\n\n`plans/koine-0.2.md:12`、`plans/koine-0.2.md:14`\n', undefined, HEADER + entry('progress/projects/a.md', 'plans/koine-0.2.md:12'));
    expect(counts).toEqual({ citations_known: 1, citations_unpinned: 2, citations_unlisted: 1, citations_stale: 0 });
    expect(citationCountLine(counts)).toBe('citations_known=1, citations_unpinned=2, citations_unlisted=1, citations_stale=0');
  });

  // The known list itself.

  it('without the known list every citation is reported', () => {
    const { errors, counts } = run('# 页\n\n`plans/koine-0.2.md:12`\n', undefined, undefined);
    expect(errors).toHaveLength(1);
    expect(counts.citations_known).toBe(0);
  });

  it('the known list format', () => {
    for (const [known, fragment] of [
      ['file\tcited\n', 'the header is file cited target group dd origin'],
      [`${HEADER}a.md\tx:1\n`, 'an entry has 6 non-empty fields'],
      [`${HEADER}a.md\tx:1\tx\tcurrent\t-\t\n`, 'an entry has 6 non-empty fields'],
      [HEADER + entry('a.md', 'x:1', { group: 'other' }), 'group is current or record'],
      [HEADER + entry('a.md', 'x:1', { dd: 'D-1' }), 'dd is - or a finding'],
      [HEADER + entry('a.md', 'x:1', { origin: 'OD-D87' }), 'origin is a lowercase token'],
    ] as const) {
      expect(readKnown(known, HEADER_COLUMNS).problems.some(p => p.message.includes(fragment)), known).toBe(true);
    }
  });

  it('dd names a finding by the prefixes of the project key table of the run (DD-537)', () => {
    const problems = (dd: string) => readKnown(HEADER + entry('a.md', 'x:1', { dd }), HEADER_COLUMNS).problems.map(p => `${p.line} ${p.message}`);
    const reported = ['2 group is current or record, dd is - or a finding, origin is a lowercase token'];
    // The fixture page's table gives krino FD and kamp none; with WD in kamp's row, as koine's page has it now, WD is one too.
    const page = SPEC_PAGE_TEXT.replace(/^(\| `kamp` \| kamp \|) — \| — \|/m, '$1 `WD` | `W` |');
    expect(page).not.toBe(SPEC_PAGE_TEXT);
    expect([problems('FD-03'), problems('WD-12')]).toEqual([[], reported]);
    withTableSpec(parseTableSpec(page, ctx).spec, () => {
      for (const dd of ['WD-12', 'FD-03', 'KD-1000']) expect(problems(dd), dd).toEqual([]);
      for (const dd of ['XD-12', 'WD-1', 'wd-12']) expect(problems(dd), dd).toEqual(reported); // no prefix of the table, no number
    });
  });

  it('citations returns line text and target', () => {
    expect(citationsOf('progress/projects/a.md', checkDocsProse('\n`plans/koine-0.2.md:3` 与 `../../README.md:4–5`\n').lines, new Set(FILES))).toEqual([
      { line: 2, cited: 'plans/koine-0.2.md:3', target: 'plans/koine-0.2.md' },
      { line: 2, cited: '../../README.md:4–5', target: 'README.md' },
    ]);
  });
});

describe('Repository', () => {
  it('the committed known list parses', () => {
    const { entries, problems } = readKnown(readFileSync(new URL('../../../citations-known.tsv', import.meta.url), 'utf8'), HEADER_COLUMNS);
    expect(problems).toEqual([]);
    expect(entries.length).toBeGreaterThan(0);
  });

  it('the extractor runs the check', async () => {
    // The check of check-docs (validate_citations) is the extractor's: a run reads the documents and the known list at
    // the commit read, not on a head read as history.
    const tmp = tempDir('citations');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      const rev = commitFiles(dir, {
        'README.md': '# R\n\n`plans/a.md:3`、`plans/a.md:4`\n', 'plans/a.md': '# A\n', [KNOWN_LIST]: HEADER + entry('README.md', 'plans/a.md:3') + entry('README.md', 'plans/b.md:1'),
      }, 'first');
      const judged = async (history: boolean) => {
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') }, revs: { 'casxi-build': rev } });
        try {
          return await withTableSpec(tableSpec(), async () => {
            const docs = new Map([['README.md', '# R\n\n`plans/a.md:3`、`plans/a.md:4`\n'], ['plans/a.md', '# A\n']]);
            const { part, counts } = await extractCitations(opened.ctx!, { files: ['README.md', 'plans/a.md', KNOWN_LIST], docs });
            return [...part.diagnostics.map(d => `${d.src?.path}:${d.src?.line} ${d.code}`), ...counts];
          }, history);
        } finally {
          opened.close();
        }
      };
      expect(await judged(false)).toEqual([
        'README.md:3 citation-unpinned', 'citations-known.tsv:3 citation-known-stale',
        'citations_known=2, citations_unpinned=2, citations_unlisted=1, citations_stale=1',
      ]);
      expect(await judged(true)).toEqual([]);
    } finally {
      tmp.remove();
    }
  });
});

describe('DD-156: a path that starts with "."', () => {
  const files = new Set([...FILES, '.github/workflows/check.yml', 'docs/.hidden/x.md']);
  const found = (line: string) => citationsOf('docs/proposals/p.md', [line], files).map(c => `${c.cited} ${c.target}`);

  it('is a citation of this repository\'s file (the checker did not take it)', () => {
    // At koine@92369afa: docs/proposals/kyto-cad-tools.md and progress/projects/krepi-0.1.md, in the known list since.
    expect(found('见 `.github/workflows/check.yml:28–29`')).toEqual(['.github/workflows/check.yml:28–29 .github/workflows/check.yml']);
    expect(found('`.github/workflows/check.yml:46` 与 `../../.github/workflows/check.yml:3`')).toEqual([
      '.github/workflows/check.yml:46 .github/workflows/check.yml', '../../.github/workflows/check.yml:3 .github/workflows/check.yml',
    ]);
    expect(found('`docs/.hidden/x.md:2`、`./.github/workflows/check.yml:1`')).toEqual([
      'docs/.hidden/x.md:2 docs/.hidden/x.md', './.github/workflows/check.yml:1 .github/workflows/check.yml',
    ]);
  });

  it('pinned, after another repository\'s key or naming no file it is not reported', () => {
    expect(found('`kyto@f447c36:.github/workflows/check.yml:28`、`krepi:.github/workflows/check.yml:4`、`.github/missing.yml:3`、`..github/x:1`')).toEqual([]);
  });

  it('listed with dd DD-156 they are not reported', () => {
    // As the start commit's two (koine@92369afa: docs/proposals/kyto-cad-tools.md and progress/projects/krepi-0.1.md),
    // merged into the known list with dd DD-156 and origin a01-t02-d2 (D2). A sample list, not the committed one: the PRs
    // that move or rewrite those citations change its rows (docs/governance/metadata.md#引用的写法).
    const body = '# 页\n\n见 `.github/workflows/check.yml:28–29`。\n\n见 `.github/workflows/check.yml:46`。\n';
    const ci = ['.github/workflows/check.yml'];
    const listed = HEADER
      + entry('progress/projects/a.md', '.github/workflows/check.yml:28–29', { dd: 'DD-156', origin: 'a01-t02-d2' })
      + entry('progress/projects/a.md', '.github/workflows/check.yml:46', { dd: 'DD-156', origin: 'a01-t02-d2' });
    expect(run(body, undefined, listed, ci)).toEqual({
      errors: [], counts: { citations_known: 2, citations_unpinned: 2, citations_unlisted: 0, citations_stale: 0 },
    });
    expect(run(body, undefined, HEADER, ci).errors.map(e => e.slice(0, e.indexOf(': ')))).toEqual(['progress/projects/a.md:3', 'progress/projects/a.md:5']);
  });
});

describe('the known list as T40 gives it', () => {
  it('takes the escapes of the data files\' dialect and keeps "-" as a value; reports an unknown escape, a CR and a byte order mark', () => {
    const ok = readKnown(`${HEADER}a.md\tx\\\\y.md:1\tx\\\\y.md\trecord\t-\tod-d87\n`, HEADER_COLUMNS);
    expect(ok.problems).toEqual([]);
    expect(ok.entries.map(e => [e.cited, e.target, e.dd])).toEqual([['x\\y.md:1', 'x\\y.md', '-']]);
    expect(readKnown(`${HEADER}a.md\tx\\q.md:1\tx.md\trecord\t-\tod-d87\n`, HEADER_COLUMNS).problems.map(p => `${p.line} ${p.message}`)).toEqual(['2 an entry has 6 non-empty fields separated by tabs']);
    expect(readKnown(`${HEADER}a.md\tx.md:1\tx.md\trecord\t-\tod-d87\r\n`, HEADER_COLUMNS).problems.map(p => p.line)).toEqual([2]);
    expect(readKnown(`﻿${HEADER}`, HEADER_COLUMNS).problems.map(p => `${p.line} ${p.message}`)).toEqual(['1 the header is file cited target group dd origin, separated by tabs']);
  });
});
