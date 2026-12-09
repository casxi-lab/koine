// A minimal koine tree for runs of the whole extractor: tests/fixtures/sample-tree/, its files with ".txt" after their
// names, so that no reader of koine takes them for documents of this checkout. It was the sample of the two-parser
// comparison (scripts/fixtures/parsers/tree/ in koine, shared with scripts/test_parser_facts.py) until
// koine/0.3/A01/T01 batch 3 retired the comparison (ADR-0074 decision 5) and moved it here; each page still says what
// its rows try (tests/stages/sample-tree.test.ts lists what the stage checks report on it).

import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sync } from '../../extractor/main.ts';
import { BUILD } from '../../extractor/lib/context.ts';
import type { Core } from '../../shared/model.ts';
import { commitFiles, initRepo } from './temp-repo.ts';

/**
 * The codes of the errors the stage checks, the link checks, the document checks and the checks of the frozen IDs give
 * on the sample tree as it is (tests/stages/sample-tree.test.ts): it is no consistent koine, so a run on it exits 1
 * (other tests filter these out). It has no docs/governance/documents.md: the document checks give that one error
 * (documents-table) and judge nothing. It has neither the archived System plan and status page, nor the capability and
 * interface pages, nor an ADR: one error each (system-plan-missing, catalog-ids twice, adr-numbering; koine/0.3/A01/T02
 * batch 3). Nor has it the lock of the frozen CAS files: one error (frozen-digest; koine/0.3/A01/T03 batch 1).
 */
export const SAMPLE_TREE_ERRORS: ReadonlySet<string> = new Set([
  'stage-reference-undefined', 'stage-range-undefined', 'stage-status-missing', 'stage-milestone-note', 'next-step-shape', 'ledger-place',
  'readme-record-link', 'readme-state-value', 'readme-state-stale', 'link-target-missing', 'link-anchor-missing', 'documents-table',
  'system-plan-missing', 'catalog-ids', 'adr-numbering', 'frozen-digest',
]);

/** The fixture directory. */
export const SAMPLE_TREE = fileURLToPath(new URL('../fixtures/sample-tree/', import.meta.url));
const SUFFIX = '.txt';

/** The sample tree as files (path without ".txt" → text). */
export function sampleFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(SUFFIX)) files[relative(SAMPLE_TREE, path).split('\\').join('/').slice(0, -SUFFIX.length)] = readFileSync(path, 'utf8');
    }
  };
  walk(SAMPLE_TREE);
  return files;
}

/** A git repository at `dir` whose one commit is the sample tree with `extra` files; returns the commit. */
export function sampleRepo(dir: string, extra: Record<string, string> = {}): string {
  initRepo(dir, 'https://github.com/casxi-lab/koine.git');
  return commitFiles(dir, { ...sampleFiles(), ...extra }, 'the sample tree');
}

/**
 * Run the extractor (`npm run sync -- --ref casxi-build=<rev> --out <out>`) on the repository
 * `repo`, the only one of its CASXI_REPOS (`<scratch>/repos`, created here), with the parse cache
 * off and the variables `env` (such as the pin of the repository's own lock of the frozen CAS
 * files, ATLAS_FROZEN_LOCK_SHA256); returns its exit code and the bundle.
 */
export async function extractSample(repo: string, rev: string, out: string, env: Readonly<NodeJS.ProcessEnv> = {}): Promise<{ code: number; core: Core }> {
  const repos = mkdtempSync(join(out, '..', 'repos-'));
  symlinkSync(repo, join(repos, BUILD), 'dir');
  mkdirSync(out, { recursive: true });
  const cache = process.env.ATLAS_CACHE;
  process.env.ATLAS_CACHE = 'off';
  try {
    const code = await sync(['--ref', `${BUILD}=${rev}`, '--out', out], { ...process.env, ...env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' });
    return { code, core: JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core };
  } finally {
    if (cache === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cache;
    rmSync(repos, { recursive: true, force: true });
  }
}
