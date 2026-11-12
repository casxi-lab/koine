// The bundle directory of `npm run sync` (extractor/main.ts) and the writer's safety check.

import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { outputDir } from '../../extractor/main.ts';
import { clearDir } from '../../extractor/write.ts';

describe('bundle directory', () => {
  it('is --out, else ATLAS_DATA_OUT, else public/data', () => {
    expect(outputDir(['--out', 'x/data'], { ATLAS_DATA_OUT: 'ignored/data' })).toBe(resolve('x/data'));
    expect(outputDir([], { ATLAS_DATA_OUT: 'scratch/data' })).toBe(resolve('scratch/data'));
    expect(outputDir([], {})).toBe(resolve(new URL('../..', import.meta.url).pathname, 'public/data'));
  });

  it('must be named data before it is cleared', async () => {
    await expect(clearDir(resolve('scratch/not-data'))).rejects.toThrow(/must be named data/);
  });
});
