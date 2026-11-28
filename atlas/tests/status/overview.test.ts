// The project rows of progress/README.md as extractStatus judges them, against the stage status
// pages it reads. The rule is docs/governance/tracking.md#工作状态与验证结果 and the checker is
// scripts/check_krepi_stages.py (validate_overview); the extractor reports the same rows, as warnings.
//
// Fixtures (tests/fixtures/status/overview/) are SYNTHETIC, in the shape of the checker's own
// overview cases (scripts/test_krepi_stages.py, OverviewStates): projects/kosmo-0.1.md,
// kyto-0.1.md and krepi-0.1.md have started work, every status row of koine-0.1.md is PLANNED,
// kalyx-0.2.md has no status rows. Each README-*.md is read as progress/README.md with those pages
// and a stage plan plans/<project>-<x.y>.md for each of them; its project rows are lines 7 onwards.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { extractStatus, parseProgressReadme } from '../../extractor/sources/status.ts';

const SHA = 'f'.repeat(40);
const DIR = new URL('../fixtures/status/overview/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, DIR), 'utf8');

/**
 * extractStatus on the fixture pages with the fixture `readme` (or `opts.text`) as progress/README.md,
 * a stage plan for each page except the pages of `noPlan`, and the `extra` files (path → text).
 */
async function judge(readme: string, opts: { text?: string; noPlan?: string[]; extra?: Record<string, string> } = {}) {
  const files = new Map<string, string>([['progress/README.md', opts.text ?? read(readme)]]);
  for (const name of readdirSync(new URL('projects/', DIR))) {
    files.set(`progress/projects/${name}`, read(`projects/${name}`));
    if (!opts.noPlan?.includes(name)) files.set(`plans/${name}`, '# 阶段计划\n');
  }
  for (const [path, text] of Object.entries(opts.extra ?? {})) files.set(path, text);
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
    expect(diags[0][3]).toBe('progress/README.md: the first link of the record cell of kosmo is not a stage status page progress/projects/<project>-<stage>.md with the stage plan plans/<project>-<stage>.md');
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

  it('judges PLANNED and IN PROGRESS against the status rows', async () => {
    // kosmo PLANNED on a started page and koine IN PROGRESS on an all-PLANNED page are stale (lines 7 and 9).
    const diags = await judge('README-planned-in-progress.md');
    expect(rows(diags).filter(([line]) => line === 7 || line === 9)).toEqual([[7, 'warning', 'readme-state-stale'], [9, 'warning', 'readme-state-stale']]);
  });

  // D3 of koine/0.2/A00/T01 (progress/data/koine-0.2/a00-t01-d3-differences.tsv), as the checker
  // judges the same rows (scripts/test_krepi_stages.py, OverviewStates, the k1–k5 cases).

  it('K1: judges a page without status rows as PLANNED (OD-D90, DD-141 (1))', async () => {
    // Line 10: kalyx IN PROGRESS, and kalyx-0.2.md has no status rows.
    const diags = await judge('README-planned-in-progress.md');
    expect(rows(diags).filter(([line]) => line === 10)).toEqual([[10, 'warning', 'readme-state-stale']]);
    expect(diags.find(d => d[0] === 10)?.[3]).toBe('progress/README.md shows kalyx as IN PROGRESS, but every row of progress/projects/kalyx-0.2.md is PLANNED');
  });

  it('K2: reports text after the value as a third value', async () => {
    // Line 11: krepi IN PROGRESS（试）.
    const diags = await judge('README-planned-in-progress.md');
    expect(rows(diags).filter(([line]) => line === 11)).toEqual([[11, 'warning', 'readme-state-value']]);
    expect(diags.find(d => d[0] === 11)?.[3]).toBe('progress/README.md shows krepi as IN PROGRESS（试）, but a project row is PLANNED or IN PROGRESS; progress/projects/krepi-0.1.md gives IN PROGRESS (it has started work)');
  });

  it('K5: takes only a page with the stage plan of the same name as a stage status page (OD-D90, DD-141 (2))', async () => {
    expect(rows(await judge('README-dd65.md', { noPlan: ['kosmo-0.1.md'] }))).toEqual([[7, 'warning', 'readme-record-link'], [8, 'warning', 'readme-record-link']]);
    // A project whose pages the extractor does not otherwise read: its page is a status page once its
    // plan exists, and its status rows are read as the checker reads them.
    const kamp = '# kamp 0.1\n\n| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n| kamp/0.1/F00 | IN PROGRESS | NOT RUN | — |\n';
    const text = read('README-dd65.md').replace('| casξ · koine | PLANNED | [koine 0.1 状态](projects/koine-0.1.md)', '| casξ · kamp | PLANNED | [kamp 0.1 状态](projects/kamp-0.1.md)');
    const line9 = async (extra: Record<string, string>) =>
      rows(await judge('', { text, extra: { 'progress/projects/kamp-0.1.md': kamp, ...extra } })).filter(([line]) => line === 9);
    expect(await line9({})).toEqual([[9, 'warning', 'readme-record-link']]);
    expect(await line9({ 'plans/kamp-0.1.md': '# kamp 0.1\n' })).toEqual([[9, 'warning', 'readme-state-stale']]);
  });
});
