// The checks of the frozen CAS material (extractor/sources/cas.ts; koine/0.3/A01/T03 batch 1) in a run of the whole
// extractor (`npm run sync`) on the sample tree (tests/lib/sample-tree.ts) with a lock, a locked proposal record and a
// current page: an edit of the locked file is an error, and so is an undefined reference on the current page, as the
// Python checks of check-docs judged them and the extractor did not before. This file reaches the checks through the
// run only (no import of their module). No network.

import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { extractSample, sampleRepo } from '../lib/sample-tree.ts';
import { commitFiles, tempDir } from '../lib/temp-repo.ts';

const tmp = tempDir('cas-run');
afterAll(() => tmp.remove());

const LOCK = 'progress/data/koine-0.3/a01-t03-frozen-lock.tsv';
const RECORD = 'archive/docs/proposals/cas-sample.md';
const PAGE = 'docs/governance/cas-sample.md';
const CODES = new Set(['frozen-digest', 'cas-ref-undefined', 'cas-range-invalid', 'cas-range-undefined']);

/** The run's errors of the four codes at `rev`, as `code path[:line] message`. */
async function run(repo: string, rev: string, name: string): Promise<string[]> {
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    mkdirSync(join(tmp.dir, name));
    const { core } = await extractSample(repo, rev, join(tmp.dir, name, 'data'));
    return core.diagnostics.filter(d => d.level === 'error' && CODES.has(d.code))
      .map(d => `${d.code} ${d.src?.path}${d.src?.line ? `:${d.src.line}` : ''} ${d.message}`);
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
    err.mockRestore();
  }
}

describe('the frozen CAS material in a run', () => {
  it('reports an edit of a locked file, and an undefined reference of a current page', async () => {
    const repo = join(tmp.dir, 'koine');
    const record = '# CAS-SAMPLE-001 样例\n';
    const lock = `path\tsha256\trole\tchecks\n${RECORD}\t${createHash('sha256').update(record).digest('hex')}\tdefinition\trecords\n`;
    const held = sampleRepo(repo, { [LOCK]: lock, [RECORD]: record, [PAGE]: '# CAS\n\nSee cas/F99.\n' });
    const edited = commitFiles(repo, { [RECORD]: '# CAS-SAMPLE-001 样例，改过\n' }, 'edit a locked file');
    const undefinedReference = `cas-ref-undefined ${PAGE}:3 undefined CAS reference cas/F99`;
    expect(await run(repo, held, 'held')).toEqual([undefinedReference]);
    expect(await run(repo, edited, 'edited')).toEqual([
      `frozen-digest ${RECORD} frozen file changed: its SHA-256 differs from the locked one; restore it: neither the frozen files nor the lock`
        + ' are changed (ADR-0055 decision 7; the lock changes only with a decision ADR)',
      undefinedReference,
    ]);
  });
});
