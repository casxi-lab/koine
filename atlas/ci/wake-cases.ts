// The changes of cases.ts one after another, for the measurement of the pusher's updates (deploy/measure_wake.py;
// koine/0.4/A00/T02 D3): `tsx ci/wake-cases.ts <directory> <case>...` makes them on `origin/main` of the repositories in
// the directory of the environment's CASXI_REPOS and prints a line for each: the case, its repository, its commit and the
// commit after it that takes the change back (`makeChain`). Only objects are written, which git gc removes, so the
// repositories are clones of the command's own; `<directory>`: a new one, for git's index files, removed at the end.

import { mkdirSync, rmSync } from 'node:fs';
import { BUILD } from '../extractor/lib/context.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { repoDir } from '../extractor/lib/repos.ts';
import { makeChain } from './cases.ts';

export async function wakeCases([dir, ...names]: readonly string[], env: NodeJS.ProcessEnv = process.env): Promise<string[]> {
  if (dir === undefined || names.length === 0) throw new Error('usage: tsx ci/wake-cases.ts <directory> <case>...');
  const readers = new Map<string, GitRepo>();
  const at = async (key: string) => {
    const repo = readers.get(key) ?? new GitRepo(repoDir(key, env), key);
    readers.set(key, repo);
    const head = await repo.resolveHead();
    return head && { repo, head: head.sha };
  };
  mkdirSync(dir);
  try {
    const koine = await at(BUILD);
    if (!koine) throw new Error(`${repoDir(BUILD, env)} has no main`);
    const steps = await makeChain(koine.repo, koine.head, at, dir, names);
    return steps.map(s => [s.name, s.repository, s.commit, s.undo].join('\t'));
  } finally {
    for (const r of readers.values()) r.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

if (isEntryPoint(import.meta.url)) {
  for (const line of await wakeCases(process.argv.slice(2))) console.log(line);
}
