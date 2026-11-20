// The slice command on its golden samples (tests/fixtures/slice/): one closed task of each
// implementation project, sliced from a bundle cut from a real one, compared byte for byte with the
// text and JSON outputs `npm run slice:golden` wrote (scripts/write-slice-golden.ts). The test only
// reads: a missing golden file fails it, and only the update command writes them. CASXI_REPOS is an
// empty directory, as when the goldens were written.

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FIXTURE, GOLDEN, goldenEnv, goldenFile } from '../../scripts/write-slice-golden.ts';
import { slice } from '../../slice/main.ts';
import { tempDir } from '../lib/temp-repo.ts';

const DATA = join(FIXTURE, 'data');

/** SHA-256 of every file under `dir`, by relative path. */
async function hashes(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const name of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!name.isFile()) continue;
    const path = join(name.parentPath, name.name);
    out[relative(dir, path)] = createHash('sha256').update(await readFile(path)).digest('hex');
  }
  return out;
}

describe('golden slices', () => {
  const empty = tempDir('slice-golden');
  let env: Record<string, string>;
  let before: Record<string, string>;
  beforeAll(async () => {
    await mkdir(join(empty.dir, 'repos'));
    env = goldenEnv(join(empty.dir, 'repos'));
    before = await hashes(FIXTURE);
  });
  afterAll(async () => {
    // Slicing reads the fixture only.
    expect(await hashes(FIXTURE)).toEqual(before);
    empty.remove();
  });

  it('has a text and a JSON golden for each task, and nothing else beside the bundle', async () => {
    const files = (await readdir(FIXTURE)).filter(f => f !== 'data').sort();
    expect(files).toEqual(GOLDEN.flatMap(t => [goldenFile(t, 'json'), goldenFile(t, 'txt')]).map(f => relative(FIXTURE, f)).sort());
  });

  for (const task of GOLDEN) {
    it(`slices ${task} as its goldens have it`, async () => {
      const json = await slice([task, '--data', DATA, '--json'], env);
      expect(json.stderr).toBe('');
      expect(json.code).toBe(0);
      expect(json.stdout).toBe(await readFile(goldenFile(task, 'json'), 'utf8'));
      const text = await slice([task, '--data', DATA], env);
      expect(text.code).toBe(0);
      expect(text.stdout).toBe(await readFile(goldenFile(task, 'txt'), 'utf8'));
    });
  }
});
