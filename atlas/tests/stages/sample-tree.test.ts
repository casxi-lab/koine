// The stage checks in a run of the whole extractor on the sample tree (tests/lib/sample-tree.ts), a git repository made
// here: what they report on it, which is no consistent koine. Moved from the extractor's side of the two-parser
// comparison (tests/ci/facts.test.ts) when koine/0.3/A01/T01 batch 3 retired the comparison; the overview rows of the
// sample, written one way each, are judged by the stage checks now (sources/stage-pages.ts checkOverview, error level),
// where the comparison compared the checker's verdicts with the extractor's warnings. No network.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { tempDir } from '../lib/temp-repo.ts';
import { extractSample, SAMPLE_TREE_ERRORS, sampleRepo } from '../lib/sample-tree.ts';

const tmp = tempDir('sample-tree');
let core: Core;
let code = -1;

beforeAll(async () => {
  const repo = join(tmp.dir, 'koine');
  const rev = sampleRepo(repo);
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    ({ code, core } = await extractSample(repo, rev, join(tmp.dir, 'data')));
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
  }
});

afterAll(() => tmp.remove());

describe('the extractor on the sample tree', () => {
  it('writes a bundle, with the errors of a tree that is no consistent koine', () => {
    // Its metadata.md is koine's page, naming koine's and krepi's IDs; its kyto and koine stages have no milestone
    // status rows (the koine status page has no status rows at all); the current pages of kalyx 0.2 and kyto 0.1 write
    // their milestone notes and kyto's 下一步 item short (the checker reported the same on the sample, koine/0.3/A01/T01
    // batch 2); it has krepi stages but no krepi ID ledger; and four of its overview rows are written wrong on purpose.
    expect(code).toBe(1);
    const errors = core.diagnostics.filter(d => d.level === 'error');
    expect(new Set(errors.map(d => d.code))).toEqual(SAMPLE_TREE_ERRORS);
    expect(errors.filter(d => d.code.startsWith('stage-r')).every(d => d.src?.path === 'docs/governance/metadata.md')).toBe(true);
    expect(errors.filter(d => d.code === 'stage-status-missing').map(d => d.message)).toEqual([
      'kyto/0.1/E00: kyto stage milestone missing from current status', 'koine/0.1/G00: koine stage milestone missing from current status',
    ]);
    expect(errors.filter(d => d.code === 'stage-milestone-note' || d.code === 'next-step-shape').map(d => `${d.src?.path}:${d.src?.line}`)).toEqual([
      'progress/projects/kalyx-0.2.md:9', 'progress/projects/kyto-0.1.md:9', 'progress/projects/kyto-0.1.md:20',
    ]);
    expect(errors.filter(d => d.code === 'ledger-place').map(d => d.message)).toEqual([
      'plans/krepi-id-migration.md: the retired krepi ID ledger stays at exactly one of plans/krepi-id-migration.md and archive/plans/krepi-id-migration.md, found neither (ADR-0071)',
    ]);
  });

  it('judges the overview rows as the page says (the comparison\'s overview item)', () => {
    // progress/README.md: krepi's first link is a status page without its stage plan, kalyx's a reference link to its
    // status page (not judged), kosmo's an autolink, kyto's work state a third value, koine's page without status rows
    // gives PLANNED (expected.json's overview item: 9 record-link, 11 record-link, 12 state-value, 13 state-stale).
    const rows = core.diagnostics.filter(d => d.src?.path === 'progress/README.md' && d.code.startsWith('readme-') && d.level === 'error');
    expect(rows.map(d => [d.src?.line, d.code])).toEqual([[9, 'readme-record-link'], [11, 'readme-record-link'], [12, 'readme-state-value'], [13, 'readme-state-stale']]);
  });
});
