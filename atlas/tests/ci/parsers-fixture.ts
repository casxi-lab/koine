// The sample tree of the two-parser comparison, shared with koine's own test of the Python side
// (scripts/test_parser_facts.py): koine's scripts/fixtures/parsers/. `tree/` is a minimal koine
// tree whose files carry ".txt" after their names, so that koine's check-docs does not read them
// as documents; expected.json holds the tuples both sides must give for it (guardrail 8 of koine's
// plans/koine.md: both tests compare with the same file).

import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sync } from '../../extractor/main.ts';
import { BUILD } from '../../extractor/lib/context.ts';
import type { Core } from '../../shared/model.ts';
import { commitFiles, initRepo } from '../lib/temp-repo.ts';

/** koine's top level, the checkout that holds this atlas/. */
export const KOINE = fileURLToPath(new URL('../../../', import.meta.url));
/** The fixture directory. */
export const PARSERS = join(KOINE, 'scripts', 'fixtures', 'parsers');
const SUFFIX = '.txt';

/** The sample tree as files (path without ".txt" → text). */
export function sampleFiles(): Record<string, string> {
  const root = join(PARSERS, 'tree');
  const files: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(SUFFIX)) files[relative(root, path).split('\\').join('/').slice(0, -SUFFIX.length)] = readFileSync(path, 'utf8');
    }
  };
  walk(root);
  return files;
}

/** The text of expected.json. */
export const expectedText = () => readFileSync(join(PARSERS, 'expected.json'), 'utf8');

/** A git repository at `dir` whose one commit is the sample tree with `extra` files; returns the commit. */
export function sampleRepo(dir: string, extra: Record<string, string> = {}): string {
  initRepo(dir, 'https://github.com/casxi-lab/koine.git');
  return commitFiles(dir, { ...sampleFiles(), ...extra }, 'the sample tree of the two-parser comparison');
}

/**
 * Run the extractor (`npm run sync -- --ref casxi-build=<rev> --out <out>`) on the repository
 * `repo`, the only one of its CASXI_REPOS (`<scratch>/repos`, created here), with the parse cache
 * off; returns its exit code and the bundle.
 */
export async function extractSample(repo: string, rev: string, out: string): Promise<{ code: number; core: Core }> {
  const repos = mkdtempSync(join(out, '..', 'repos-'));
  symlinkSync(repo, join(repos, BUILD), 'dir');
  mkdirSync(out, { recursive: true });
  const cache = process.env.ATLAS_CACHE;
  process.env.ATLAS_CACHE = 'off';
  try {
    const code = await sync(['--ref', `${BUILD}=${rev}`, '--out', out], { ...process.env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' });
    return { code, core: JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core };
  } finally {
    if (cache === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cache;
    rmSync(repos, { recursive: true, force: true });
  }
}
