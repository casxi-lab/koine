// The entry-point check of the command-line programs (extractor/lib/entry.ts): a module runs its
// command when the script node runs is the module, named by a relative path, an absolute path or
// an absolute path through a symbolic link; `npm run sync` (extractor/main.ts) uses it, so a usage
// error through a linked path exits 2 like any other.

import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isEntryPoint } from '../../extractor/lib/entry.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TSX = join(ROOT, 'node_modules', '.bin', 'tsx');

/** Run a program; resolves with its exit code and output (never rejects on a non-zero exit). */
function exec(file: string, args: string[], cwd = ROOT): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise(done => {
    execFile(file, args, { cwd, encoding: 'utf8', env: { ...process.env, CASXI_REPOS: join(tmp, 'no-repos') } }, (error, stdout, stderr) => {
      done({ code: error ? (typeof error.code === 'number' ? error.code : -1) : 0, stdout, stderr });
    });
  });
}

let tmp: string;
let link: string;
beforeAll(async () => {
  tmp = await mkdtemp(join(tmpdir(), 'atlas-entry-'));
  link = join(tmp, 'atlas-link');
  await symlink(ROOT, link, 'dir');
});
afterAll(async () => {
  await rm(tmp, { recursive: true, force: true });
});

describe('isEntryPoint', () => {
  it('compares real paths', async () => {
    const dir = join(tmp, 'real');
    await mkdir(dir);
    await symlink(dir, join(tmp, 'linked'), 'dir');
    const file = join(dir, 'script.ts');
    await writeFile(file, '');
    await writeFile(join(dir, 'other.ts'), '');
    const url = pathToFileURL(file).href;
    expect(isEntryPoint(url, file)).toBe(true);
    expect(isEntryPoint(url, join(tmp, 'linked', 'script.ts'))).toBe(true);
    expect(isEntryPoint(url, relative(process.cwd(), file))).toBe(true);
    expect(isEntryPoint(url, join(dir, 'other.ts'))).toBe(false);
    expect(isEntryPoint(url, join(dir, 'missing.ts'))).toBe(false);
    expect(isEntryPoint(url, undefined)).toBe(false);
    expect(isEntryPoint(url, '')).toBe(false);
  });
});

describe('npm run sync through a linked path', () => {
  it('exits 2 on an unknown option, as through the real path', async () => {
    for (const script of [join(link, 'extractor', 'main.ts'), join(ROOT, 'extractor', 'main.ts'), 'extractor/main.ts']) {
      const r = await exec(TSX, [script, '--bogus'], script === 'extractor/main.ts' ? link : ROOT);
      expect(r.code, script).toBe(2);
      expect(r.stdout, script).toBe('');
      expect(r.stderr, script).toMatch(/Unknown option '--bogus'[\s\S]*usage: npm run sync --/);
    }
  });
});
