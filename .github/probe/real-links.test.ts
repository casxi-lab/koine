// The links of every finding's and decision's cells and lifecycle steps on a real bundle (DATA), by the site's own code:
// each points at an entry of the site or a file of koine at the commit it names (REPO). A probe of koine/0.4/A05/T04, not merged.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const { DATA, REPO } = process.env as { DATA: string; REPO: string };
const SRC = path.resolve(import.meta.dirname, '../../src');
const load = (file: string): Promise<any> => import(/* @vite-ignore */ path.join(SRC, file));
const trees = new Map<string, Set<string>>();
const holds = (rev: string, file: string) => {
  if (!trees.has(rev)) trees.set(rev, new Set(execFileSync('git', ['-C', REPO, '-c', 'core.quotePath=false', 'ls-tree', '-r', '-t', '--name-only', rev], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n')));
  return trees.get(rev)!.has(file.replace(/\/$/, ''));
};

it('links', { timeout: 600_000 }, async () => {
  const [{ buildAtlas }, { cellSrc, statusPageAt }, { askedSrc }, { makeLinkRewriter }] = await Promise.all(['data/atlas.ts', 'lib/ledger.ts', 'lib/entity.ts', 'components/markdown/MarkdownView.tsx'].map(load));
  const core = JSON.parse(readFileSync(path.join(DATA, 'core.json'), 'utf8'));
  const atlas = buildAtlas(core);
  const ids = new Set(core.entities.map((e: any) => e.id));
  const main = core.repos.find((r: any) => r.key === 'casxi-build').head;
  const docs = [...atlas.docs.values()];
  const count = { ledger: { links: 0, bad: 0 }, page: { links: 0, bad: 0 } }, bad: string[] = [], steps = { all: 0, bad: 0 }, badSteps: string[] = [];
  for (const e of core.entities) {
    if (e.kind !== 'finding' && e.kind !== 'owner-decision') continue;
    const of = /^(?:snapshot|events)\//.test(e.src?.path ?? '') ? 'ledger' as const : 'page' as const;
    const cells = e.kind === 'finding' ? [e.text, e.owner, e.sourceText].map(t => [t, cellSrc(e)]) : [...[e.question, e.concerns, e.recommendation].map(t => [t, askedSrc(e)]), [e.decidedText, cellSrc(e)]];
    for (const [text, src] of cells) for (const [, label, url] of (text ?? '').matchAll(/\[([^\]]*)\]\(([^()\s]+)\)/g)) {
      const to = makeLinkRewriter(atlas, src?.path, 'casxi-build', src?.sha)(url, label);
      if (!to) continue;
      const file = decodeURIComponent(to.href.split('#')[0]);
      const blob = /^https:\/\/github\.com\/casxi-lab\/([^/]+)\/(?:blob|tree)\/([^/]+)\/(.+)$/.exec(file);
      const good = to.internal ? ids.has(file.slice(3)) || holds(main, file.slice(3)) : !blob || !['koine', 'casxi-build'].includes(blob[1]) || holds(/^[0-9a-f]{7,40}$/.test(blob[2]) ? blob[2] : main, blob[3]);
      count[of].links += 1;
      if (!good) { count[of].bad += 1; bad.push(`${of} ${e.id} ${url} -> ${to.href}`); }
    }
    for (const x of [e.addedIn, ...(e.stateHistory ?? []), e.removedIn]) {
      if (!x?.commit) continue;
      const page = statusPageAt(e, x.t, docs);
      steps.all += 1;
      if (page === undefined || !holds(x.commit, page)) { steps.bad += 1; badSteps.push(`${e.id} ${x.t} ${x.commit} ${page}`); }
    }
  }
  console.log(JSON.stringify({ count, steps }));
  console.log(bad.slice(0, 60).join('\n')); console.log(badSteps.slice(0, 40).join('\n'));
  expect(count.ledger.links).toBeGreaterThan(100);
  expect([count.ledger.bad, steps.bad]).toEqual([0, 0]);
});
