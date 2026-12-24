// The active slots of every stage in the plan view (activeSlots over planView's inputs), one JSON line per stage.
// Usage (cwd: the atlas/ whose code is run): node --import tsx slots.mts <repo> <main commit> <ledger commit> <out.jsonl>
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const [repo, main, ledger, out] = process.argv.slice(2);
const mod = (p: string) => import(pathToFileURL(join(process.cwd(), p)).href);
const git = (...a: string[]) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const { readPlan, viewOn, PlanCache, AddOrder } = await mod('ledger/plan.ts'), { GitTree } = await mod('ledger/import/tree.ts');
const { tableSpecOf } = await mod('ledger/import/read.ts'), { ledgerSpec } = await mod('ledger/spec-json.ts');
const { replay } = await mod('shared/ledger/projection.ts'), { activeSlots, nextSteps } = await mod('shared/ledger/next.ts');
const { ledgerFacts, factsIndex } = await mod('shared/ledger/facts.ts');
const spec = ledgerSpec(tableSpecOf(git('show', `${main}:docs/governance/metadata.md`), '0'.repeat(40)));
const events = git('ls-tree', '-r', '--name-only', ledger, 'events/').trim().split('\n').sort().flatMap(f => git('show', `${ledger}:${f}`).split('\n').filter(Boolean).map(l => JSON.parse(l)));
const group = replay(spec, events).groups.main, index = factsIndex(spec, events), cache = new PlanCache();
const plan = await readPlan(new GitTree(repo, main, cache.blobs), cache, [], undefined, new AddOrder(repo));
const plain = (v: unknown): unknown => (v instanceof Map ? [...v].map(([k, x]) => [k, plain(x)]) : v instanceof Set ? [...v] : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x !== 'function').map(([k, x]) => [k, plain(x)])) : v);
const lines = plan.stages.map((s: { project: string; stage: string }) => {
  const facts = ledgerFacts(spec, group, s.project, index, s.stage);
  return JSON.stringify({ project: s.project, stage: s.stage, current: plan.current.get(s.project) === s.stage, slots: plain(activeSlots(s, facts, spec)), next: plain(nextSteps(s, facts, spec)) });
});
void viewOn;
writeFileSync(out, `${lines.join('\n')}\n`);
console.log(`${events.length} events; ${lines.length} stages; current: ${[...plan.current].map(x => x.join(' ')).join(', ')}`);
