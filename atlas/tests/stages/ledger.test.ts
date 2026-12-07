// The retired krepi ID ledger (ADR-0071; extractor/sources/id-ledger.ts), which koine/0.3/A01/T01 batch 3 moved from
// scripts/check_krepi_stages.py (check_ledger): the cases of the checker's LedgerRetirement and RepositoryStages's
// ledger case, as scripts/test_krepi_stages.py had them at koine@60e34d26 (progress/data/koine-0.3/a01-t01-port-map.tsv).
// After the retirement the page changes only by the migration exceptions and by pinning its path:line citations
// (koine/0.2/G00/T01 start record, D1). The fixture ledger's digest plays LEDGER_SHA256 (tests/stages/tree.ts).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ledgerDigest, ledgerNormal, ledgerProse, LEDGER, pyNormpath, pySplitlines } from '../../extractor/sources/id-ledger.ts';
import { FIXTURE_MIGRATION, FIXTURE_OVERVIEW, FIXTURE_PLAN, FIXTURE_STATE, MIGRATION, OVERVIEW, PLAN, STATE } from './fixture.ts';
import { LEDGER_DIGEST, Tree } from './tree.ts';

const ARCHIVED = `archive/${MIGRATION}`;
const RETIRED = 'plans/krepi-id-migration.md: the krepi ID ledger is retired since ADR-0071';

const fixture = () => new Tree([[PLAN, FIXTURE_PLAN], [STATE, FIXTURE_STATE], [OVERVIEW, FIXTURE_OVERVIEW], [MIGRATION, FIXTURE_MIGRATION]], 'krepi');
const ledgerErrors = (t: Tree) => t.errors().filter(e => e.includes('krepi ID ledger'));

describe('LedgerRetirement', () => {
  // Changes that the check reports.

  it('appended section', () => {
    const t = fixture();
    t.replace(MIGRATION, '### 新增编号\n\n无。\n', '### 新增编号\n\n无。\n\n## 0.2 计划变更\n\n无。\n');
    t.assertError(RETIRED);
  });

  it('table cell changed', () => {
    const t = fixture();
    t.replace(MIGRATION, '| 旧证明目标 | krepi/0.1/V00/T00 |', '| 旧证明目的 | krepi/0.1/V00/T00 |');
    t.assertError(RETIRED);
  });

  it('line number changed', () => {
    const t = fixture();
    t.replace(MIGRATION, '`plans/krepi-0.1.md:3`', '`plans/krepi-0.1.md:4`');
    t.assertError(RETIRED);
  });

  it('anchor changed', () => {
    const t = fixture();
    t.replace(MIGRATION, 'documents.md#迁移的例外', 'documents.md#冻结清单');
    t.assertError(RETIRED);
  });

  it('link to another file', () => {
    const t = fixture();
    t.replace(MIGRATION, '](krepi.md#里程碑编号)', '](krepi-0.1.md#里程碑编号)');
    t.assertError(RETIRED);
  });

  it('line deleted', () => {
    const t = fixture();
    t.replace(MIGRATION, '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |\n', '');
    t.assertError(RETIRED);
  });

  it('message gives the diff command', () => {
    const t = fixture();
    t.replace(MIGRATION, '### 新增编号\n\n无。', '### 新增编号\n\n有。');
    const r = t.result();
    // The command finds the commit that wrote the constant into the module that holds it now.
    t.assertError(`git diff $(git log -1 --format=%H -S ${LEDGER_DIGEST} -- atlas/extractor/sources/id-ledger.ts) -- ${MIGRATION} ${ARCHIVED}`);
    expect([r.levels, r.codes]).toEqual([['error'], ['ledger-retired']]);
  });

  it('both places', () => {
    const t = fixture();
    t.write(ARCHIVED, FIXTURE_MIGRATION);
    expect(ledgerErrors(t)).toEqual([`${MIGRATION}: the retired krepi ID ledger stays at exactly one of ${MIGRATION} and ${ARCHIVED}, found ${MIGRATION} and ${ARCHIVED} (ADR-0071)`]);
    // (The copy under archive/ names the cancelled ID outside the cancelled-task tables too: another check's concern.)
    expect(t.result().codes.filter(c => c.startsWith('ledger-'))).toEqual(['ledger-place']);
  });

  it('neither place', () => {
    const t = fixture();
    t.remove(MIGRATION);
    expect(ledgerErrors(t)).toEqual([`${MIGRATION}: the retired krepi ID ledger stays at exactly one of ${MIGRATION} and ${ARCHIVED}, found neither (ADR-0071)`]);
  });

  // Changes that the check admits.

  it('unchanged', () => {
    expect(fixture().errors()).toEqual([]);
  });

  it('link target moved into archive', () => {
    const t = fixture();
    t.replace(MIGRATION, '](../docs/governance/documents.md#', '](../archive/docs/governance/documents.md#');
    expect(t.errors()).toEqual([]);
  });

  it('code span path moved into archive', () => {
    const t = fixture();
    t.replace(MIGRATION, '`plans/krepi-target-scope.md`', '`archive/plans/krepi-target-scope.md`');
    t.replace(MIGRATION, '`plans/krepi-0.1.md:3`', '`archive/plans/krepi-0.1.md:3`');
    t.replace(MIGRATION, ' plans/krepi.md:5', ' archive/plans/krepi.md:5');
    expect(t.errors()).toEqual([]);
  });

  it('citations pinned', () => {
    const t = fixture();
    t.replace(MIGRATION, '`plans/krepi-0.1.md:3`', '`koine@0123abcd:plans/krepi-0.1.md:3`');
    t.replace(MIGRATION, ' plans/krepi.md:5', ' koine@0123abcd:plans/krepi.md:5');
    expect(t.errors()).toEqual([]);
  });

  it('trailing blank line', () => {
    // check-docs passed the page as prose, its lines joined without the last separator, and ledger_normal split it
    // again: one blank line more at the end reads the same (review 1 of batch 3, M1).
    const t = fixture();
    t.write(MIGRATION, `${FIXTURE_MIGRATION}\n`);
    expect(t.errors()).toEqual([]);
    t.write(MIGRATION, `${FIXTURE_MIGRATION}\n\n`);
    t.assertError(RETIRED);
  });

  it('page moved into archive', () => {
    // Moved under archive/, its links to files that stay are one ../ longer and same-directory links name plans/
    // (migration exception 3). The cancelled-ID table at the old path is another check's concern.
    const moved = FIXTURE_MIGRATION.replace('](../docs/', '](../../docs/').replace('](krepi.md#', '](../../plans/krepi.md#');
    expect(moved).not.toBe(FIXTURE_MIGRATION);
    const t = fixture();
    t.remove(MIGRATION);
    t.write(ARCHIVED, moved);
    expect(ledgerErrors(t)).toEqual([]);
  });

  it('root without stage plans', () => {
    const t = fixture();
    t.remove(PLAN);
    t.remove(MIGRATION);
    expect(ledgerErrors(t)).toEqual([]);
  });

  it('normal form', () => {
    // (1) links resolved from the page's directory without archive/, anchors kept; (2) archive/ dropped from code-span
    // paths and before ":<line>"; (3) "<key>@<commit>:" before a path removed.
    const text = '[a](../../archive/docs/x.md#b) [c](krepi.md) [d](#e) [f](https://example.org/g)\n'
      + '`archive/plans/x.md` archive/plans/y.md:3 `koine@0123abcd:plans/z.md:4` 见 archive/ 目录\n';
    expect(ledgerNormal(text, ARCHIVED)).toBe('[a](docs/x.md#b) [c](plans/krepi.md) [d](#e) [f](https://example.org/g)\n'
      + '`plans/x.md` plans/y.md:3 `plans/z.md:4` 见 archive/ 目录');
  });
});

describe('RepositoryStages', () => {
  it('ledger reads the same in check docs', () => {
    // check-docs passed the ledger as prose (front matter and fences blanked), as the check reads it now; it has
    // neither, so the digest is that of the file.
    const text = readFileSync(new URL(`../../../${LEDGER}`, import.meta.url), 'utf8');
    expect(ledgerDigest(ledgerProse(text), LEDGER)).toBe(ledgerDigest(text, LEDGER));
    expect(LEDGER).toBe(MIGRATION);
  });
});

describe('the readings the check ports from Python', () => {
  // The normalisation splits lines as Python's str.splitlines() and resolves paths as posixpath.normpath (the checker's
  // ledger_normal), so a digest is the checker's for any text.
  it('splits lines as str.splitlines()', () => {
    expect(pySplitlines('')).toEqual([]);
    expect(pySplitlines('a\nb\n')).toEqual(['a', 'b']);
    expect(pySplitlines('a\r\nb\rc\vd\fe\x1cf\x1dg\x1eh\x85i\u2028j\u2029k')).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k']);
    expect(pySplitlines('a\n\n')).toEqual(['a', '']);
  });

  it('reads the page as check-docs\'s prose() passed it', () => {
    // The outputs of scripts/check-docs.py's prose() at koine@60e34d26 for the same texts: the last separator dropped,
    // front matter and fenced code blanked (a fence indented by a tab too, one closed only by a fence line with nothing
    // after it), CRLF read as a line break, and a front matter that is never closed read as text.
    expect([
      'A\nB\n\n', '---\nkind: x\n---\n# T\nbody\n', '# T\n\t```\ncode\n\t```\nafter\n', '# T\n```\ncode\n``` x\nstill\n```\nafter\n',
      '# T\n~~~~\na\n~~~\nb\n~~~~\nc\n', 'a\r\nb\r\n', '---\nkind: x\n# T\n',
    ].map(ledgerProse)).toEqual([
      'A\nB\n', '\n\n\n# T\nbody', '# T\n\n\n\nafter', '# T\n\n\n\n\n\nafter', '# T\n\n\n\n\n\nc', 'a\nb', '---\nkind: x\n# T',
    ]);
  });

  it('normalises a path as posixpath.normpath', () => {
    expect(['', '.', 'a/./b/', 'a/../..', '//a', '///a', 'plans/../archive/x.md', '../a/b/..'].map(pyNormpath))
      .toEqual(['.', '.', 'a/b', '..', '//a', '/a', 'archive/x.md', '../a']);
  });

  it('leaves a link with a scheme, an absolute path or only an anchor as written', () => {
    for (const link of ['[x](mailto:a@b.c)', '[x](/abs/y.md)', '[x](#z)', '[x](<https://example.org/a b>)', '[x](< http://example.org>)']) {
      expect(ledgerNormal(link, MIGRATION), link).toBe(link);
    }
    // A reference definition indented by up to three spaces, its target in angle brackets.
    expect(ledgerNormal('   [r]: <../archive/docs/a.md#b>', MIGRATION)).toBe('   [r]: docs/a.md#b');
  });
});
