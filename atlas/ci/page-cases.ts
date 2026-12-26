// The changes of one page of a plan whose upload is measured (deploy/measure_page.py; koine/0.4/A00/T03, case 10): `tsx
// ci/page-cases.ts <directory>` makes them on koine's `origin/main` in the directory of the environment's CASXI_REPOS, each on
// the one before, and prints a line for each: its name and its commit. The first is the change `plan` of cases.ts. The others
// put a line at the start of the two largest pages of plans/, which moves every line after it. Only objects are written, as
// by wake-cases.ts; `<directory>`: a new one, for git's index files, removed at the end.

import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD } from '../extractor/lib/context.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { repoDir } from '../extractor/lib/repos.ts';
import { commitOf, makeCases } from './cases.ts';

export async function pageCases(dir: string | undefined, env: NodeJS.ProcessEnv = process.env): Promise<string[]> {
  if (dir === undefined) throw new Error('usage: tsx ci/page-cases.ts <directory>');
  const koine = new GitRepo(repoDir(BUILD, env), BUILD);
  mkdirSync(dir);
  try {
    const head = await koine.resolveHead();
    if (!head) throw new Error(`${koine.dir} has no main`);
    const [plan] = await makeCases(koine, head.sha, () => Promise.resolve(undefined), dir, 'plan', 1);
    const out = [[plan.name, plan.commit!]];
    const listed = (await koine.run(['ls-tree', '-r', '-l', head.sha, 'plans/'])).trim().split('\n');
    const pages = listed.map(line => {
      const [entry, path] = line.split('\t');
      return { path, size: Number(entry.split(/ +/)[3]) };
    });
    const largest = pages.filter(p => p.path.endsWith('.md')).sort((a, b) => b.size - a.size).slice(0, 2);
    for (const { path } of largest) {
      const base = out[out.length - 1][1];
      const text = `本行只为对照而加，其后各行都往下移。\n${(await koine.readFile(base, path))!}`;
      out.push([path, await commitOf(koine, base, { name: path, path, text }, join(dir, 'page'), 1)]);
    }
    return out.map(row => row.join('\t'));
  } finally {
    koine.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

if (isEntryPoint(import.meta.url)) {
  for (const line of await pageCases(process.argv[2])) console.log(line);
}
