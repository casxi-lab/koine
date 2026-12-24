// The plan views of ledger/plan.ts (readPlan) at each commit given, one JSON line per commit, project and stage: the
// five projects' current stages by the overview. Usage (cwd: the atlas/ whose reader is run): npx tsx plan-views.mts <repo> <commits file> <out.jsonl>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const [repo, commits, out] = process.argv.slice(2);
const mod = (p: string) => import(pathToFileURL(join(process.cwd(), p)).href);
const { readPlan, PlanCache, AddOrder } = await mod('ledger/plan.ts'), { GitTree } = await mod('ledger/import/tree.ts');
const cache = new PlanCache(), order = new AddOrder(repo), lines: string[] = [];
for (const commit of readFileSync(commits, 'utf8').trim().split('\n')) {
  const p = await readPlan(new GitTree(repo, commit, cache.blobs), cache, [], undefined, order);
  lines.push(JSON.stringify({ commit, current: [...p.current] }));
  for (const s of p.stages) lines.push(JSON.stringify({ commit, ...s }));
}
writeFileSync(out, `${lines.join('\n')}\n`);
console.log(`${lines.length} lines`);
