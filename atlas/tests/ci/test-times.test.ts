// The reporter of the test files' times (ci/test-times.ts), on a vitest run of its own: invented test files in a
// temporary directory, two workers, the verbose reporter beside it as in the workflow check. Two of the files are at
// work at once, since each waits for the other; the time of the third is spent in `beforeAll`, that of the fourth in
// loading, and the fifth's tests are all skipped.

import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { tempDir, writeFiles } from '../lib/temp-repo.ts';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const tmp = tempDir('test-times');
afterAll(() => tmp.remove());

/** The least the slow parts of the files take, in milliseconds: they go on until the clock has moved so far. */
const SLOW = 300;
const busy = `const until = performance.now() + ${SLOW}; while (performance.now() < until);`;
/** A file with one test, which says that it is there and waits until the other file has said so. */
const meets = (mine: string, theirs: string) => `
import { existsSync, writeFileSync } from 'node:fs';
it('meets ${theirs}', async () => {
  writeFileSync(new URL('${mine}', import.meta.url), '');
  while (!existsSync(new URL('${theirs}', import.meta.url))) await new Promise(next => setImmediate(next));
});
`;
const FILES = {
  'tests/a.test.js': meets('a', 'b'),
  'tests/b.test.js': meets('b', 'a'),
  'tests/sub/hook.test.js': `beforeAll(() => { ${busy} });\nit('one', () => {});\nit('two', () => {});\n`,
  'tests/sub/load.test.js': `${busy}\nit('one', () => {});\n`,
  'tests/skipped.test.js': `it.skip('one', () => {});\n`,
};

describe('the times of the test files', () => {
  it('are one line per file, with the time of its hooks and of loading it, though files run at once', async () => {
    writeFiles(tmp.dir, FILES);
    const run = await new Promise<{ code: number; stdout: string }>(done => {
      execFile(process.execPath, [
        join(ATLAS, 'node_modules', 'vitest', 'vitest.mjs'), 'run', '--root', tmp.dir, '--globals', '--maxWorkers=2',
        '--reporter=verbose', `--reporter=${join(ATLAS, 'ci', 'test-times.ts')}`,
      ], { cwd: tmp.dir, encoding: 'utf8' }, (err, stdout) => done({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, stdout }));
    });
    expect(run.code, run.stdout).toBe(0);
    const times = run.stdout.split('\n').filter(l => l.startsWith('test-time\t')).map(l => l.split('\t').slice(1));
    expect(times.map(([file]) => file).sort()).toEqual(Object.keys(FILES).sort());
    for (const [file, ms] of times) expect(ms, file).toMatch(/^\d+$/);
    const ms = Object.fromEntries(times);
    expect(Number(ms['tests/sub/hook.test.js'])).toBeGreaterThanOrEqual(SLOW);
    expect(Number(ms['tests/sub/load.test.js'])).toBeGreaterThanOrEqual(SLOW);
  });
});
