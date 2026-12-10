// The unit tests' sequencer (vitest.config.ts, `sequence.sequencer`): with `--shard=<i>/<n>` it keeps the files
// that the time table and the hash rule put in shard i (test-shards.ts; README, Unit test shards), instead of
// vitest's own split of the sorted path hashes, which moves files between shards as files are added or removed.
// Without `--shard` vitest does not call `shard`, so `vitest run` runs every file. The order within a run is
// vitest's own (`sort`, inherited).
import { readFileSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import { TIME_TABLE, parseTimeTable, shardOf } from './test-shards.ts';

/** A test file's path relative to `root` (the directory of vitest.config.ts), `/`-separated. */
export function testPath(root: string, moduleId: string): string {
  const rel = relative(root, moduleId);
  if (rel === '' || isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) {
    throw new Error(`test file ${moduleId} is not under ${root}`);
  }
  return rel.split(sep).join('/');
}

export class ShardSequencer extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { root, shard } = this.ctx.config;
    if (!shard) return files;
    const table = parseTimeTable(readFileSync(join(root, TIME_TABLE), 'utf8'));
    const paths = files.map((spec) => testPath(root, spec.moduleId));
    const shards = shardOf(paths, table, shard.count);
    return files.filter((_, i) => shards.get(paths[i]) === shard.index);
  }
}
