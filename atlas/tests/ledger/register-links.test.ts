// The links of the findings and the decisions of a switched project, on the bundle the extractor writes of the
// importer's samples (fixture-read.ts), resolved by the site's own code (koine/0.4/A05/T04 D1; 0.3's DD-502): every link
// in their cells points at a file of the repository or an entry of the site, whether the row is read from the rendered
// page of its stage or, once the project has left the stage, from the event's line; and so does each link of a
// decision's page to its status page at the commit that added the row or changed its state. So does each step of a task and
// a milestone (koine/0.4/A01/T02 D2; DD-543: the plan's place was taken for the page's). And the search shard of a
// decision that names no task: its stage's (0.3's DD-505). And an answer the owner signed, whatever he wrote in it, is one
// cell of plain text (koine/0.4/A02/T00, the task's case 45).
//
// The site modules are loaded by computed paths, as in the other site tests.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Core, Finding, Milestone, OwnerDecision, SearchManifest, Task } from '../../shared/model.ts';
import { searchGroupOf } from '../../extractor/search-shards.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { tempDirs } from '../lib/temp-dirs.ts';
import { commandFor, commandDigest } from '../../ledger/fixtures.ts';
import { citationsOf } from '../../extractor/sources/citations.ts';
import { ownerEvent } from '../../shared/ledger/owner.ts';
import { exportKoine, instantiateKoine, koineEvent, openFinding, ReadRepo, sinceCutover, stagePlan } from './fixture-read.ts';

const LIMIT = { timeout: 300_000 };
const temp = tempDirs();
const SRC = fileURLToPath(new URL('../../src/', import.meta.url));

interface AtlasLike { repos: Map<string, unknown>; docs: Map<string, { path: string; created?: { t: string; commit: string } }> }
type Row = Finding | OwnerDecision;
type Src = { path: string; sha?: string } | undefined;
const load = <T>(file: string) => import(/* @vite-ignore */ path.join(SRC, file)) as Promise<T>;
const site = async () => ({
  ...await load<{ buildAtlas(core: Core): AtlasLike }>('data/atlas.ts'),
  ...await load<{ cellSrc(e: Row): Src; sourcePageAt(e: Row | Task | Milestone, t: string | undefined, atlas: AtlasLike): string | undefined }>('lib/ledger.ts'),
  ...await load<{ askedSrc(e: OwnerDecision): Src }>('lib/entity.ts'),
  ...await load<{ pathUrl(repo: string, sha: string | undefined, file: string, repos: unknown): string }>('lib/github.ts'),
  ...await load<{ makeLinkRewriter(atlas: AtlasLike, docPath: string | undefined, repo: string, sha: string | undefined): (url: string, text?: string) => { href: string; internal: boolean } | undefined }>('components/markdown/MarkdownView.tsx'),
});

const START = '/progress/history/koine/2026-12-06-a05-t01-start.md', CLOSE = '/progress/history/koine/2026-12-05-a05-t00-close.md';
/** A signed answer that no session's draft could hold: a column break, links to no file, HTML, code and a citation without a commit. */
const HOSTILE = 'a | b \\| c，见 [页](../不在.md)、![图](x.png)、<b>粗</b>、`码`、*斜* 与 docs/governance/metadata.md:12&nbsp;|';
const SIGNED = commandFor('answer', { decision: 'OD-D293' }, { chosen: ['好'], own: HOSTILE }, 'e'.repeat(64), '2026-12-08T21:30:00Z');
const { type: _type, subject: _subject, payload: signedPayload, ...signedMore } = ownerEvent(SIGNED, { digest: commandDigest(SIGNED), key: 'k1', project: 'koine' });
/** What koine's ledger takes after the cutover: sinceCutover's, a finding and a decision without tasks whose cells hold each form of link, and a signed answer. */
const drafts = (cutover: string) => [
  ...sinceCutover(cutover),
  openFinding('DD-234', '低', `读数见 [表](/progress/data/koine-0.3/sample.tsv)，起因见 [关闭记录](${CLOSE}#负责人的决定)，另见 [本页](#已决定) 与 [DD-224](/progress/projects/koine-0.3.md#发现登记)`),
  koineEvent('decision.open', 'OD-D292', { question: `照 [开工记录](${START}) 还是另定`, options: ['照开工记录', '另定'], tasks: [], criteria: [], asked_by: 'koine' }),
  koineEvent('decision.answer', 'OD-D292', { answer: `照 [开工记录](${START})`, answered_by: 'owner', file: 'owner-answers.json', sha256: 'b'.repeat(64) }, { at: '2026-12-08T21:00:00Z' }),
  koineEvent('decision.open', 'OD-D293', { question: '还有别的吗', options: ['好'], tasks: [], criteria: [], asked_by: 'koine' }),
  koineEvent('decision.answer', 'OD-D293', signedPayload, { ...signedMore, source: 'signed', at: '2026-12-08T21:31:00Z' }),
];

interface Read { core: Core; out: string; rev: string }
/** The bundle of `rev`, and where it is written. */
async function read(r: ReadRepo, rev: string): Promise<Read> {
  const out = path.join(temp('rl'), 'data');
  return { core: (await extractSample(r.work, rev, out)).core, out, rev };
}
const registers = (c: Core) => c.entities.filter((e): e is Row => (e.kind === 'finding' || e.kind === 'owner-decision') && e.project === 'koine');

describe('the links of a switched project\'s findings and decisions (DD-502), and a decision\'s search shard (DD-505)', () => {
  const r = new ReadRepo();
  /** koine 0.3 read from its rendered page; then from the events, 0.4 its current stage. */
  let current: Read, left: Read;
  beforeAll(async () => {
    const at = r.git('rev-parse', 'HEAD').trim();
    const cutover = r.cutover('koine');
    await exportKoine(r, at, cutover, '0.3', drafts(cutover));
    current = await read(r, r.merge({ 'progress/data/koine-0.3/sample.tsv': 'id\tvalue\na\t1\n' }));
    const next = instantiateKoine(r, '0.3', '0.4', stagePlan('0.4'));
    await exportKoine(r, at, next, '0.4', drafts(cutover));
    left = await read(r, r.merge({ 'docs/x.md': '# x\n' }));
  }, LIMIT.timeout);
  afterAll(() => r.remove());

  const holds = (commit: string, file: string) => r.git('ls-tree', '--name-only', commit, '--', file).trim() === file;

  /** Each link of the cells of koine's findings and decisions, and what it points at, by the site's code. */
  async function links({ core, rev }: Read): Promise<{ id: string; url: string; to: string; found: boolean }[]> {
    const s = await site();
    const atlas = s.buildAtlas(core);
    const ids = new Set(core.entities.map(e => e.id));
    return registers(core).flatMap(e => {
      const cells: [string | undefined, Src][] = e.kind === 'finding' ? [e.text, e.owner, e.sourceText].map(t => [t, s.cellSrc(e)])
        : [...[e.question, e.concerns, e.recommendation].map((t): [string | undefined, Src] => [t, s.askedSrc(e)]), [e.decidedText, s.cellSrc(e)]];
      return cells.flatMap(([text, src]) => [...(text ?? '').matchAll(/\[([^\]]*)\]\(([^()\s]+)\)/g)].flatMap(([, label, url]) => {
        const to = s.makeLinkRewriter(atlas, src?.path, 'casxi-build', src?.sha)(url, label);
        if (!to) return [];
        const file = decodeURIComponent(to.href.split('#')[0]);
        const blob = /\/blob\/([0-9a-f]{40})\/(.+)$/.exec(file);
        const found = to.internal ? ids.has(file.slice('/e/'.length)) || holds(rev, file.slice('/e/'.length)) : blob !== null && holds(blob[1], blob[2]);
        return [{ id: e.id, url, to: to.href, found }];
      }));
    });
  }

  it('every link of a cell points at a file of the repository, on the rendered page\'s rows and on the events\'', LIMIT, async () => {
    for (const [b, from] of [[current, 'snapshot/koine-0.3/status.md'], [left, 'events/']] as const) {
      expect(registers(b.core).find(e => e.id === 'DD-234')?.src?.path.startsWith(from)).toBe(true);
      const all = await links(b);
      expect(all.filter(l => !l.found)).toEqual([]);
      // the four forms: a data file at main's commit, a record's heading, the page's own heading, and a finding's row (its entry)
      expect(all.filter(l => l.id === 'DD-234').map(l => l.to)).toEqual([
        expect.stringMatching(new RegExp(`/blob/${b.rev}/progress/data/koine-0\\.3/sample\\.tsv$`)),
        `/e${CLOSE}#${encodeURIComponent('负责人的决定')}`, `/e/progress/projects/koine-0.3.md#${encodeURIComponent('已决定')}`, '/e/DD-224',
      ]);
      expect(all.filter(l => l.id === 'OD-D292').map(l => l.to)).toEqual([`/e${START}`, `/e${START}`]);
    }
  });

  it('case 45: a signed answer is one cell of plain text: what the owner wrote, no link, no other cell, no diagnostic', LIMIT, async () => {
    const page = r.git('show', 'ledger:snapshot/koine-0.4/status.md');
    expect(page).toContain('| OD-D293 | 2026-12-08 | 好；自填：a \\| b \\\\\\| c，见 \\[页\\]\\(../不在.md)');
    for (const b of [current, left]) {
      const od = registers(b.core).find((e): e is OwnerDecision => e.id === 'OD-D293')!;
      expect(od.title).toMatch(/^好；自填：a \| b \\\| c，见 \[页\]/);
      expect((await links(b)).filter(l => l.id === 'OD-D293')).toEqual([]);
      expect(citationsOf('progress/projects/koine-0.3.md', [od.decidedText!], new Set(['docs/governance/metadata.md']))).toEqual([]);
      expect(b.core.diagnostics.filter(d => JSON.stringify(d).includes('OD-D293') || JSON.stringify(d).includes('不在'))).toEqual([]);
    }
  });

  it('each step of a decision or a finding links its status page at a commit that holds the page', LIMIT, async () => {
    const s = await site();
    for (const b of [current, left]) {
      const atlas = s.buildAtlas(b.core);
      const steps = registers(b.core).flatMap(e => [...(e.addedIn ? [e.addedIn] : []), ...(e.stateHistory ?? []), ...(e.removedIn ? [e.removedIn] : [])]
        .map(x => ({ id: e.id, commit: x.commit, page: s.sourcePageAt(e, x.t, atlas) })));
      expect(steps.length).toBeGreaterThan(10);
      expect(steps.filter(x => x.page === undefined || !holds(x.commit, x.page))).toEqual([]);
      // an imported row was on the page it was added to
      const od = steps.find(x => x.id === 'OD-D274')!;
      expect(r.git('show', `${od.commit}:${od.page}`)).toContain('| OD-D274 |');
    }
  });

  it('each step of a task or a milestone links its status page, not its plan, at a commit that holds the page (DD-543)', LIMIT, async () => {
    const s = await site();
    for (const b of [current, left]) {
      const atlas = s.buildAtlas(b.core);
      const planned = b.core.entities.filter((e): e is Task | Milestone => (e.kind === 'task' || e.kind === 'milestone') && e.project === 'koine');
      const steps = planned.flatMap(e => e.statusHistory.map(x => ({ id: e.id, commit: x.commit, page: s.sourcePageAt(e, x.t, atlas) })));
      expect(steps.length).toBeGreaterThan(0);
      expect(steps.filter(x => !x.page?.startsWith('progress/projects/koine-0.') || !holds(x.commit, x.page))).toEqual([]);
    }
  });

  it('a decision that names no task is in the shard of the stage whose register holds it', LIMIT, () => {
    for (const [b, asked] of [[current, 'koine@0.3'], [left, 'koine@0.4']] as const) {
      const groupOf = searchGroupOf(b.core.entities);
      const none = registers(b.core).filter(e => e.kind === 'owner-decision' && e.ledger !== undefined && e.tasks.length === 0).map(e => [e.id, groupOf(e.id)]);
      // imported with 0.3's page; asked in the ledger, so on the register of the current stage
      expect(Object.fromEntries(none)).toMatchObject({ 'OD-D274': 'koine@0.3', 'OD-D292': asked });
      expect(none.filter(([, group]) => group === 'nostage')).toEqual([]);
      const { shards } = JSON.parse(readFileSync(path.join(b.out, 'search.json'), 'utf8')) as SearchManifest;
      const holding = shards.filter(x => (JSON.parse(readFileSync(path.join(b.out, x.file), 'utf8')) as { id: string }[]).some(d => d.id === 'OD-D292'));
      expect(holding.map(x => x.group)).toEqual([asked]);
    }
  });

  it('every page of the site resolves the links of such a cell by cellSrc or askedSrc, and the history panel its pages by sourcePageAt', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.tsx'));
    const source = (f: string) => readFileSync(path.join(SRC, f), 'utf8');
    // `f` is a finding's name in every page; the other fields are no other entity's
    const cell = /^(?:f\.text|\w+\.(?:owner|sourceText|question|concerns|recommendation|decidedText)\b.*|questionRest\(\w+\)!|concerns)$/;
    const shown = files.flatMap(f => [...source(f).matchAll(/<MarkdownView\b[\s\S]*?\/>/g)].map(([element]) => ({
      file: f, text: /\btext=\{([^}]*)\}/.exec(element)?.[1] ?? '', docPath: /\bdocPath=\{([^}]*)\}/.exec(element)?.[1],
    }))).filter(x => cell.test(x.text));
    expect(shown.length).toBeGreaterThanOrEqual(18);
    expect(shown.filter(x => !/^(?:cellSrc|askedSrc)\(\w+\)\?\.path$/.test(x.docPath ?? ''))).toEqual([]);
    expect(source('views/timeline/EntityTimeline.tsx')).toContain('const srcPath = sourcePageAt(e, it.t, atlas);');
  });
});
