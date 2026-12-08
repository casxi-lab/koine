// The checks of the frozen CAS material (extractor/sources/cas.ts; koine/0.3/A01/T03 batch 1) in a run of the whole
// extractor (`npm run sync`) on the sample tree (tests/lib/sample-tree.ts) with a lock, a locked proposal record and a
// current page: an edit of the locked file is an error, and so is an undefined reference on the current page, as the
// Python checks of check-docs judged them and the extractor did not before; so is an edit of the locked file that
// changes its row of the lock too, as the lock is pinned (DD-261). The run is given the pin of the invented lock
// (ATLAS_FROZEN_LOCK_SHA256). This file reaches the checks through the run only (no import of their module). No
// network.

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

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
/** The end of the messages on the lock and the locked files. */
const UNCHANGED = 'neither the frozen files nor the lock are changed (ADR-0055 decisions 4 and 12; the lock and its pinned SHA-256'
  + ' change only with a decision ADR, ADR-0086 decision 3)';

/** The run's errors of the four codes at `rev` with the lock pinned to `pin`, as `code path[:line] message`. */
async function run(repo: string, rev: string, name: string, pin: string): Promise<string[]> {
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    mkdirSync(join(tmp.dir, name));
    const { core } = await extractSample(repo, rev, join(tmp.dir, name, 'data'), { ATLAS_FROZEN_LOCK_SHA256: pin });
    return core.diagnostics.filter(d => d.level === 'error' && CODES.has(d.code))
      .map(d => `${d.code} ${d.src?.path}${d.src?.line ? `:${d.src.line}` : ''} ${d.message}`);
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
    err.mockRestore();
  }
}

describe('the frozen CAS material in a run', () => {
  const record = '# CAS-SAMPLE-001 样例\n';
  const changed = '# CAS-SAMPLE-001 样例，改过\n';
  const lockOf = (text: string) => `path\tsha256\trole\tchecks\n${RECORD}\t${sha256(text)}\tdefinition\trecords\n`;
  const lock = lockOf(record);
  const undefinedReference = `cas-ref-undefined ${PAGE}:3 undefined CAS reference cas/F99`;
  /** A sample repository with the lock, the locked record and the current page, as `held`. */
  const held = (name: string) => {
    const repo = join(tmp.dir, name);
    return { repo, rev: sampleRepo(repo, { [LOCK]: lock, [RECORD]: record, [PAGE]: '# CAS\n\nSee cas/F99.\n' }) };
  };

  it('reports an edit of a locked file and an undefined reference of a current page', async () => {
    const { repo, rev } = held('koine-edit');
    const edited = commitFiles(repo, { [RECORD]: changed }, 'edit a locked file');
    expect(await run(repo, rev, 'held', sha256(lock))).toEqual([undefinedReference]);
    expect(await run(repo, edited, 'edited', sha256(lock))).toEqual([
      `frozen-digest ${RECORD} frozen file changed: its SHA-256 differs from the locked one; restore it: ${UNCHANGED}`,
      undefinedReference,
    ]);
  });

  it('reports the lock when the same change rewrites the locked file\'s row of it (DD-261)', async () => {
    const { repo } = held('koine-relock');
    commitFiles(repo, { [RECORD]: changed }, 'edit a locked file');
    const relocked = commitFiles(repo, { [LOCK]: lockOf(changed) }, 'and its row of the lock');
    expect(await run(repo, relocked, 'relocked', sha256(lock))).toEqual([
      `frozen-digest ${LOCK} changed: its SHA-256 differs from the pinned one (FROZEN_LOCK_SHA256 of atlas/extractor/sources/cas.ts); restore it: ${UNCHANGED}`,
      undefinedReference,
    ]);
  });
});
