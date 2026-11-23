// The project rows of progress/README.md as extractStatus judges them, against the stage status
// pages it reads. The rule is docs/governance/tracking.md#工作状态与验证结果 and the checker is
// scripts/check_krepi_stages.py (validate_overview); the extractor reports the same rows, as warnings.
//
// Fixtures (tests/fixtures/status/overview/) are SYNTHETIC, in the shape of the checker's own
// overview cases (scripts/test_krepi_stages.py, OverviewStates): projects/kosmo-0.1.md,
// kyto-0.1.md and krepi-0.1.md have started work, every status row of koine-0.1.md is PLANNED,
// kalyx-0.2.md has no status rows. Each README-*.md is read as progress/README.md with those pages;
// its project rows are lines 7 onwards.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { extractStatus, parseProgressReadme } from '../../extractor/sources/status.ts';

const SHA = 'f'.repeat(40);
const DIR = new URL('../fixtures/status/overview/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, DIR), 'utf8');

/** extractStatus on the fixture pages with `readme` as progress/README.md. */
async function judge(readme: string) {
  const files = new Map<string, string>([['progress/README.md', read(readme)]]);
  for (const name of readdirSync(new URL('projects/', DIR))) files.set(`progress/projects/${name}`, read(`projects/${name}`));
  const md = [...files.keys()].sort();
  const snap = {
    worktree: false,
    listMarkdown: async (prefix = '') => md.filter(p => p.startsWith(prefix)),
    listMarkdownByOriginalPath: async (prefix = '') => md.filter(p => p.startsWith(prefix)),
    readText: async (path: string) => files.get(path),
  };
  const ctx = { buildHead: SHA, snap, src: (p: string, l?: number, e?: number, a?: string) => sourceRef('casxi-build', SHA, p, l, e, a) };
  const r = await extractStatus(ctx as unknown as ExtractCtx);
  return r.diagnostics
    .filter(d => d.src?.path === 'progress/README.md' && d.src.line !== undefined)
    .map(d => [d.src!.line, d.level, d.code, d.message] as const);
}

const rows = (diags: Awaited<ReturnType<typeof judge>>) => diags.map(([line, level, code]) => [line, level, code]);

describe('the overview project rows', () => {
  it('reports a row written BLOCKED, COMPLETE or CANCELLED, with the value the page gives', async () => {
    const diags = await judge('README-values.md');
    expect(rows(diags)).toEqual([
      [7, 'warning', 'readme-state-value'], [8, 'warning', 'readme-state-value'],
      [9, 'warning', 'readme-state-value'], [10, 'warning', 'readme-state-value'],
    ]);
    expect(diags.map(d => d[3])).toEqual([
      'progress/README.md shows kosmo as BLOCKED, but a project row is PLANNED or IN PROGRESS; progress/projects/kosmo-0.1.md gives IN PROGRESS (it has started work)',
      'progress/README.md shows kyto as COMPLETE, but a project row is PLANNED or IN PROGRESS; progress/projects/kyto-0.1.md gives IN PROGRESS (it has started work)',
      'progress/README.md shows koine as CANCELLED, but a project row is PLANNED or IN PROGRESS; progress/projects/koine-0.1.md gives PLANNED (every status row of it is PLANNED)',
      // A page without status rows gives PLANNED, as the checker reads it.
      'progress/README.md shows kalyx as COMPLETE, but a project row is PLANNED or IN PROGRESS; progress/projects/kalyx-0.2.md gives PLANNED (every status row of it is PLANNED)',
    ]);
  });

  it('reports a row whose first link is not a stage status page that exists, and judges nothing else on it', async () => {
    const diags = await judge('README-links.md');
    // No link; a stage plan before the status page; a stage without a page; the delivery plan; a
    // URL. The later links of the cell are not read for the status page.
    expect(rows(diags)).toEqual([7, 8, 9, 10, 11].map(line => [line, 'warning', 'readme-record-link']));
    expect(diags[0][3]).toBe('progress/README.md: the first link of the record cell of kosmo is not a stage status page progress/projects/<project>-<stage>.md');
  });

  it('takes the status page of a row from the first link of its record cell only', () => {
    const r = parseProgressReadme(read('README-links.md'), sourceRef('casxi-build', SHA, 'progress/README.md'));
    expect(r.projects.map(p => [p.project, p.statusPage ?? null])).toEqual([
      ['kosmo', null], ['kyto', null], ['koine', 'progress/projects/koine-0.2.md'], ['kalyx', null], ['krepi', null],
    ]);
    // Every link of the cell is still a link of the row.
    expect(r.projects.find(p => p.project === 'kyto')?.links).toEqual(['plans/kyto-0.1.md', 'progress/projects/kyto-0.1.md']);
  });

  it('reports both rows of the two-row reproduction: one written BLOCKED, one with its first two links swapped', async () => {
    expect(rows(await judge('README-dd65.md'))).toEqual([[7, 'warning', 'readme-state-value'], [8, 'warning', 'readme-record-link']]);
  });

  it('judges PLANNED and IN PROGRESS as before', async () => {
    // kosmo PLANNED on a started page and koine IN PROGRESS on an all-PLANNED page are stale. An
    // IN PROGRESS row on a page without status rows is not judged, and a cell with text after the
    // value is read by its leading value (lines 10 and 11): the checker reports both, the extractor
    // keeps its reading of the two values.
    const diags = await judge('README-planned-in-progress.md');
    expect(rows(diags)).toEqual([[7, 'warning', 'readme-state-stale'], [9, 'warning', 'readme-state-stale']]);
  });
});
