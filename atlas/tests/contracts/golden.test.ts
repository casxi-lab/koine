// The contract-type document reader on its golden samples (tests/fixtures/contracts/): one component
// of each implementation repository, reduced to its heading lines. A repository of each component's
// samples is built in a temporary directory, read as the extractor reads it, and the component and
// its sections are compared byte for byte with the golden `npm run contracts:golden` wrote
// (scripts/write-contract-golden.ts). The test only reads the fixtures: a missing golden fails it,
// and only the update command writes them. CASXI_REPOS is an empty directory, so no real
// repository is in reach.

import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FIXTURE, GOLDEN, goldenFile, goldenText, headingSample, headingsOf, samplesOf, sampleFile } from '../../scripts/write-contract-golden.ts';
import { tempDir } from '../lib/temp-repo.ts';

/** SHA-256 of every file under `dir`, by relative path. */
function hashes(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const p = join(e.parentPath, e.name);
    out[relative(dir, p)] = createHash('sha256').update(readFileSync(p)).digest('hex');
  }
  return out;
}

describe('golden contract components', () => {
  const empty = tempDir('contracts-golden-env');
  const saved = process.env.CASXI_REPOS;
  let before: Record<string, string>;
  beforeAll(() => {
    mkdirSync(join(empty.dir, 'repos'));
    process.env.CASXI_REPOS = join(empty.dir, 'repos');
    before = hashes(FIXTURE);
  });
  afterAll(() => {
    expect(hashes(FIXTURE)).toEqual(before);
    if (saved === undefined) delete process.env.CASXI_REPOS;
    else process.env.CASXI_REPOS = saved;
    empty.remove();
  });

  it('has the samples and a golden of each component, and nothing else', () => {
    const goldens = GOLDEN.map(g => relative(FIXTURE, goldenFile(g)));
    const samples = Object.keys(before).filter(f => !goldens.includes(f));
    expect(Object.keys(before).filter(f => goldens.includes(f)).sort()).toEqual([...goldens].sort());
    expect(samples.every(f => GOLDEN.some(g => f.startsWith(`${g.repo}/`)))).toBe(true);
  });

  it('keeps only heading lines in a sample, at their lines', () => {
    const text = '---\nkind: x\n---\n# A\n\nbody ```\n```\n# not\n```\n  \n## B\n';
    expect(headingSample(text)).toBe('x\nx\nx\n# A\n\nx\nx\nx\nx\n  \n## B\n');
    expect(headingsOf(headingSample(text))).toEqual(headingsOf(text));
  });

  for (const g of GOLDEN) {
    it(`reads ${g.repo} ${g.name} as its golden has it`, async () => {
      const samples = await samplesOf(g.repo);
      for (const [path, text] of Object.entries(samples)) {
        expect(readFileSync(sampleFile(g.repo, path), 'utf8')).toBe(text);
        expect(headingSample(text), path).toBe(text);
      }
      expect(await goldenText(g, samples)).toBe(readFileSync(goldenFile(g), 'utf8'));
    });
  }
});
