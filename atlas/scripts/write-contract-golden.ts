// Writes the golden samples of the contract-type document reader (extractor/sources/contracts.ts)
// under tests/fixtures/contracts/, which tests/contracts/golden.test.ts compares the reader with:
//
//   npm run contracts:golden      (repositories under $CASXI_REPOS, else the default location; lib/repos.ts)
//
// GOLDEN names one component of each implementation repository at a fixed commit. For each, the
// command reads the component's files from the local checkout at that commit with read-only git
// (`rev-parse`, `ls-tree`, `cat-file`; nothing is fetched or written there) and turns each into a
// sample, tests/fixtures/contracts/<repo>/<path>: heading lines as written, every other line that
// is not blank replaced by one `x`, blank lines kept, so the line numbers stay and no document text
// is copied. Each sample's headings (depth, line, text, anchor, as lib/md.ts reads them) must be
// the original's; when one is not, the command exits 1 and writes nothing. Then it builds a
// repository of each component's samples (tests/lib/temp-repo.ts: fixed identity and date, so the
// commit is the same every time), reads it as the extractor does, and writes the component and its
// sections as tests/fixtures/contracts/<repo>-<name>.json. It prints the commits and the SHA-256 of
// every file written. Running it twice writes the same bytes. Exit code 2: a usage error.

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Component, Entity, Section } from '../shared/model.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { parseMd } from '../extractor/lib/md.ts';
import { repoDir } from '../extractor/lib/repos.ts';
import { readContracts } from '../extractor/sources/contracts.ts';
import { commitFiles, initRepo, tempDir } from '../tests/lib/temp-repo.ts';

/** The golden components: one of each implementation repository, at the commit its samples come from. */
export const GOLDEN = [
  { repo: 'krepi', commit: '61d38d3f42126ffe48b8958154e0286f3196bf30', name: 'page-tables' },
  { repo: 'kalyx', commit: '146cb000a2fa9719ad57b3c5155ca84bde8ec29e', name: 'polynomials' },
  { repo: 'kosmo', commit: '701c3aa2b718ff25e12e4fa3fac4e65b0e8121d1', name: 'architecture' },
  { repo: 'kyto', commit: '855423c0d39dfb8a862ce06feab9ffea78258741', name: 'bench' },
] as const;

export type Golden = (typeof GOLDEN)[number];

/** The directory of the samples and the goldens. */
export const FIXTURE = fileURLToPath(new URL('../tests/fixtures/contracts/', import.meta.url));

/** The golden file of a component. */
export const goldenFile = (g: Pick<Golden, 'repo' | 'name'>) => join(FIXTURE, `${g.repo}-${g.name}.json`);

/** The sample of a file of a component. */
export const sampleFile = (repo: string, path: string) => join(FIXTURE, repo, path);

/** A document reduced to its heading lines: every other non-blank line is one `x` (line numbers kept). */
export function headingSample(text: string): string {
  const keep = new Set<number>();
  for (const h of parseMd(text).headings) for (let n = h.line; n <= h.endLine; n++) keep.add(n);
  return text.split('\n').map((l, i) => (keep.has(i + 1) || /^[ \t]*$/.test(l) ? l : 'x')).join('\n');
}

/** Depth, line, text and anchor of each heading, as lib/md.ts reads them. */
export function headingsOf(text: string): [number, number, string, string][] {
  return parseMd(text).headings.map(h => [h.depth, h.line, h.text, h.anchor]);
}

/** Every sample file of `repo` under FIXTURE, by repository path. */
export async function samplesOf(repo: string): Promise<Record<string, string>> {
  const root = join(FIXTURE, repo);
  const out: Record<string, string> = {};
  for (const e of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = join(e.parentPath, e.name);
    out[relative(root, full).split('\\').join('/')] = await readFile(full, 'utf8');
  }
  return out;
}

/**
 * The golden text of a component: a repository holding `files` (path → text) is built in a
 * temporary directory, read as the extractor reads it, and the component named `g.name` with its
 * sections written as JSON.
 */
export async function goldenText(g: Pick<Golden, 'repo' | 'name'>, files: Record<string, string>): Promise<string> {
  const tmp = tempDir('contracts-golden');
  const repo = new GitRepo(tmp.dir, g.repo);
  try {
    initRepo(tmp.dir, `https://github.com/casxi-lab/${g.repo}.git`);
    const head = commitFiles(tmp.dir, files, 'samples');
    const part = await readContracts(repo, { key: g.repo, head });
    const component = part.entities.find((e): e is Component => e.kind === 'component' && e.name === g.name);
    if (!component) throw new Error(`${g.repo}: no component ${g.name} in the samples`);
    const ids = new Set(component.sections);
    const sections = part.entities.filter((e: Entity): e is Section => e.kind === 'section' && ids.has(e.id));
    return `${JSON.stringify({ component, sections, diagnostics: part.diagnostics }, null, 2)}\n`;
  } finally {
    repo.close();
    tmp.remove();
  }
}

const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');

/** `npm run contracts:golden` with `argv`; returns the exit code. */
export async function writeContractGolden(argv: readonly string[], env: NodeJS.ProcessEnv = process.env): Promise<number> {
  try {
    parseArgs({ args: [...argv], options: {}, strict: true, allowPositionals: false });
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\nusage: npm run contracts:golden\n`);
    return 2;
  }
  const writes: [path: string, text: string][] = [];
  for (const g of GOLDEN) {
    const repo = new GitRepo(repoDir(g.repo, env), g.repo);
    try {
      const head = await repo.resolveRef(g.commit);
      if (head !== g.commit) {
        process.stderr.write(`${g.repo}: commit ${g.commit} not found in ${repo.dir}\n`);
        return 1;
      }
      const part = await readContracts(repo, { key: g.repo, head });
      const component = part.entities.find((e): e is Component => e.kind === 'component' && e.name === g.name);
      if (!component) {
        process.stderr.write(`${g.repo}@${g.commit}: no component ${g.name}\n`);
        return 1;
      }
      const samples: Record<string, string> = {};
      for (const d of component.documents) {
        const text = await repo.readFile(head, d.path);
        if (text === undefined) {
          process.stderr.write(`${g.repo}@${g.commit}: ${d.path} cannot be read\n`);
          return 1;
        }
        const sample = headingSample(text);
        if (JSON.stringify(headingsOf(sample)) !== JSON.stringify(headingsOf(text))) {
          process.stderr.write(`${g.repo}@${g.commit}: the headings of the sample of ${d.path} differ from the file's; nothing written\n`);
          return 1;
        }
        samples[d.path] = sample;
        writes.push([sampleFile(g.repo, d.path), sample]);
        process.stdout.write(`${g.repo}@${g.commit}:${d.path} sha256 ${d.sha256}\n`);
      }
      writes.push([goldenFile(g), await goldenText(g, samples)]);
    } finally {
      repo.close();
    }
  }
  for (const [path, text] of writes) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
    process.stdout.write(`wrote ${relative(FIXTURE, path)} sha256 ${sha256(text)}\n`);
  }
  return 0;
}

if (isEntryPoint(import.meta.url)) {
  process.exitCode = await writeContractGolden(process.argv.slice(2));
}
