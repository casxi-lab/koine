// PUBLIC_REPOS (extractor/lib/repos.ts) is the one list of the public implementation repositories: every reader of them
// is given all the repositories of REPO_KEYS here and takes exactly those on the list. What CI clones: tests/ci/main.test.ts
// and tests/ci/incremental.test.ts.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Component, Entity, RepoInfo } from '../../shared/model.ts';
import type { Slice } from '../../shared/slice.ts';
import { componentIndex, taskComponents, textRefs } from '../../extractor/component-refs.ts';
import { BUILD } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { PUBLIC_REPOS, REPO_KEYS } from '../../extractor/lib/repos.ts';
import { extractContracts } from '../../extractor/sources/contracts.ts';
import { citations, repoRefs, Tree } from '../../replay/main.ts';
import { bundleComponents, slice } from '../../slice/main.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { at, doc, koineRepo, SHA, writeBundle, type DocSpec } from '../slice/bundle.ts';
import { commitFiles, initRepo, tempDir } from './temp-repo.ts';

const PUBLIC: readonly string[] = PUBLIC_REPOS;
/** A contract of every repository, koine's own too, cited with its commit and by a GitHub link. */
const CONTRACT = 'docs/components/c/contract.md';
const AT = REPO_KEYS.map(k => `\`${k}@1234567:${CONTRACT}\``).join('；');
const LINKS = REPO_KEYS.map(k => `[${k}](https://github.com/casxi-lab/${k}/blob/1234567/${CONTRACT})`).join('；');

const tmp = tempDir('public-repos');
afterAll(() => tmp.remove());

describe('the public implementation repositories', () => {
  it('are repositories the extractor knows, in its order, krino among them and koine not', () => {
    expect(REPO_KEYS.filter(k => PUBLIC.includes(k))).toEqual([...PUBLIC_REPOS]);
    expect(PUBLIC).toContain('krino');
    expect(PUBLIC).not.toContain(BUILD);
  });

  it('are those whose contract-type documents are read, each the project of its key', async () => {
    const repos: Record<string, GitRepo> = {}, infos: RepoInfo[] = [];
    for (const key of REPO_KEYS) {
      const dir = join(tmp.dir, key);
      initRepo(dir, `https://github.com/casxi-lab/${key}.git`);
      const head = commitFiles(dir, { 'docs/architecture.md': `# ${key}\n` }, key);
      repos[key] = new GitRepo(dir, key);
      infos.push({ key, owner: 'casxi-lab', name: key, head, ref: 'origin/main', url: `https://github.com/casxi-lab/${key}` });
    }
    try {
      const part = await extractContracts({ repos, infos });
      expect(part.repos).toEqual([...PUBLIC_REPOS]);
      expect(part.entities.filter((e): e is Component => e.kind === 'component').map(c => [c.id, c.project])).toEqual(PUBLIC_REPOS.map(k => [`component:${k}/architecture`, k]));
    } finally {
      for (const r of Object.values(repos)) r.close();
    }
  });

  it('are those a task names components of', () => {
    expect(textRefs(AT).map(r => r.repo)).toEqual([...PUBLIC_REPOS]);
    expect(textRefs(LINKS).map(r => r.repo)).toEqual([...PUBLIC_REPOS]);
    // Every repository read: the tasks that are to name a component are those of the public ones' projects.
    const none = (project: string) => taskComponents({ id: `${project}/0.1/F00/T00`, project, deliverable: '—', src: at('plans/p.md', 1) }, [], [], componentIndex([], REPO_KEYS)).none;
    expect(REPO_KEYS.filter(none)).toEqual([...PUBLIC_REPOS]);
  });

  it('are those the replay reads the files of', () => {
    expect(repoRefs(AT).map(r => r.repo)).toEqual([...PUBLIC_REPOS]);
    expect(repoRefs(LINKS).map(r => r.repo)).toEqual([...PUBLIC_REPOS]);
    // A backticked path in a record of an implementation project is a file of its repository.
    const paths = new Tree(new GitRepo('/nonexistent', BUILD), SHA, new Map());
    const cited = (p: string) => citations(`---\nkind: start\n---\n\n\`${CONTRACT}\`\n`, `progress/history/${p}/2026-11-01-f00-t00-start.md`, `${p}/0.1/F00/T00`, paths);
    expect(REPO_KEYS.filter(k => cited(k).length > 0)).toEqual([...PUBLIC_REPOS]);
  });

  describe('in the slice command', () => {
    const LINE = 5;
    const plan = (key: string): DocSpec => doc(`plans/${key}-0.1.md`, ['# plan', '', '## 任务', '', `| ${key}/0.1/F00/T00 | \`${CONTRACT}\` | — | D1：写完。 | — | S |`],
      { docKind: 'stage-plan', project: key });
    const task = (project: string, src: Entity['src']): Entity => ({
      id: `${project}/0.1/F00/T00`, kind: 'task', title: 't', project, version: `${project}@0.1`, milestone: `${project}/0.1/F00`, stream: 'F',
      deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '', budget: { raw: '' }, work: 'PLANNED', result: 'NOT RUN',
      statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src,
    }) as unknown as Entity;
    const repos: RepoInfo[] = REPO_KEYS.map(key => (key === BUILD ? koineRepo() : { key, owner: 'casxi-lab', name: key, head: SHA, ref: 'origin/main', url: `https://github.com/casxi-lab/${key}` }));
    const cites = doc('plans/koine-0.1.md', ['# plan', '', '## 任务', '', `| koine/0.1/F00/T00 | ${AT}；${LINKS.replaceAll('1234567', 'main')} | — | D1：写完。 | — | S |`],
      { docKind: 'stage-plan', project: 'koine' });
    const others = REPO_KEYS.filter(k => k !== BUILD);
    const docs = [cites, ...others.map(plan)];
    const entities = [task('koine', at('plans/koine-0.1.md', LINE)), ...others.map(k => task(k, at(`plans/${k}-0.1.md`, LINE))), ...docs.map(d => d.entity)];
    let data: string;
    beforeAll(async () => {
      data = await writeBundle(join(tmp.dir, 'data'), entities, docs, repos);
    });
    /** The repositories of the contracts the slice of `project`'s task points at; no checkout is there to read them. */
    const contracts = async (project: string) => {
      const r = await slice([`${project}/0.1/F00/T00`, '--data', data, '--json'], { CASXI_REPOS: join(tmp.dir, 'none') });
      expect([r.code, r.stderr]).toEqual([0, '']);
      return (JSON.parse(r.stdout) as Slice).pointers.filter(p => p.kind === 'contract').map(p => `${p.repo}@${p.sha?.slice(0, 7) ?? ''}`);
    };

    it('are those whose contracts are pointers, by commit, by link and by a path on a plan of their project', async () => {
      const both = await contracts('koine');
      expect(both).toHaveLength(2 * PUBLIC_REPOS.length);
      expect([...new Set(both.map(c => c.split('@')[0]))]).toEqual([...PUBLIC_REPOS]);
      const named: string[] = [];
      for (const k of others) if ((await contracts(k)).length > 0) named.push(k);
      expect(named).toEqual([...PUBLIC_REPOS]);
    });

    it('are those whose components it reads', () => {
      const atlas = buildAtlas({ schema: 1, generatedAt: '2026-11-19T00:00:00-08:00', edges: [], diagnostics: [], entities, repos });
      expect([...bundleComponents(atlas).read]).toEqual([...PUBLIC_REPOS]);
    });
  });
});
