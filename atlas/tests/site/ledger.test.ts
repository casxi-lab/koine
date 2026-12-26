// What the site shows of the ledger (koine/0.3/A05/T02 D3, inventory no 38–47; src/lib/ledger.ts and the Markdown
// plugins): the source mark (`台账#seq` or a commit), the criteria's 待证 and 驳回, the links of ledger references,
// a link naming a finding into a switched project's register going to the finding's entry, the 在台账 mark of a closed
// koine stage's rows the ledger imported, and the ledger group of /quality. The site modules are loaded by computed
// paths, as in the other site tests.

import type { Nodes, Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import type { Core, Diagnostic, LedgerInfo, RepoInfo, SourceRef } from '../../shared/model.ts';
import { parseMd } from '../../parse/md.ts';

type Repos = Map<string, RepoInfo>;
type Mark = { text: string; href: string; title: string; ledger: boolean };
type Ledger = {
  sourceMark(e: { src?: SourceRef; ledger?: { seq?: number } }, info: LedgerInfo | undefined, repos?: Repos): Mark | undefined;
  criterionLedgerLabel(c: { ledger?: { state: 'pending' | 'rejected'; seq: number; reason?: string } }): string | undefined;
  ledgerRefHref(id: string, info: LedgerInfo | undefined, repos?: Repos): string | undefined;
  findingRelink(target: string, anchor: string | undefined, finding: string | undefined, info: LedgerInfo | undefined): string | undefined;
  inLedgerMark(docPath: string | undefined, id: string, info: LedgerInfo | undefined): string | undefined;
  cellSrc(e: Row): { path: string; sha?: string } | undefined;
  statusPageAt(e: Row, t: string | undefined, docs: Iterable<{ path: string; created?: { t: string; commit: string } }>): string | undefined;
  sourcePageAt(e: Row | { kind: 'task' | 'milestone'; project: string; version: string; milestone?: string; src?: SourceRef }, t: string | undefined, atlas: AtlasLike): string | undefined;
};
/** What sourcePageAt reads of the bundle. */
interface AtlasLike {
  docs: Map<string, { path: string; created?: { t: string; commit: string } }>;
  getAs(id: string, kind: string): { statusPage?: string } | undefined;
  ofKind(kind: string): { mergedAt?: string; files?: string[] }[];
}
/** What of a finding or a decision says where its row is. */
type Row = { kind: 'finding' | 'owner-decision'; project: string; src?: SourceRef; version?: string; ledger?: { seq?: number; stage?: string } };
type Plugins = {
  remarkEntityRefs(opts: { resolve: (id: string) => boolean; ledgerHref?: (id: string) => string | undefined }): (tree: Root) => void;
  remarkLinks(opts: { rewrite: (url: string, text?: string) => { href: string; internal: boolean } | undefined }): (tree: Root) => void;
  remarkRowMarks(opts: { mark: (cell: string) => { href: string; label: string } | undefined }): (tree: Root) => void;
};
type Quality = {
  ledgerGroups(ds: readonly Diagnostic[]): { code: string; label: string; items: Diagnostic[] }[];
  reviewLine(core: Pick<Core, 'ledger' | 'ledgerReview'>): string;
  CODE_LABEL: Record<string, string>;
};
const load = <T>(p: string) => import(/* @vite-ignore */ new URL(p, import.meta.url).pathname) as Promise<T>;
const ledger = () => load<Ledger>('../../src/lib/ledger.ts');
const plugins = () => load<Plugins>('../../src/components/markdown/plugins.ts');
const quality = () => load<Quality>('../../src/views/lists/quality/model.ts');

const L = 'a'.repeat(40);
const INFO: LedgerInfo = {
  ref: 'origin/ledger', sha: L, seq: 12, files: [{ file: 'events/2026-12-07.jsonl', first: 1, last: 10 }, { file: 'events/2026-12-08.jsonl', first: 11, last: 12 }],
  switched: [{ project: 'koine', stage: '0.3', dir: 'snapshot/koine-0.3' }], closedStageFindings: { 'DD-150': 'koine/0.2', 'DD-90': 'koine/0.1' },
};
const BASE = 'https://github.com/casxi-lab/koine';
const REPOS: Repos = new Map([['casxi-build', { key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: 'c'.repeat(40), ref: 'origin/main', url: BASE }]]);

describe('the source mark (no 39; ADR-0076 decision 15)', () => {
  it('台账#seq for a fact the ledger gives, linked to its line; the commit for one read from git', async () => {
    const { sourceMark } = await ledger();
    const src = { repo: 'casxi-build', sha: L, path: 'snapshot/koine-0.3/status.md', line: 12 };
    expect(sourceMark({ src, ledger: { seq: 11 } }, INFO, REPOS)).toMatchObject({ text: '台账#11', href: `${BASE}/blob/${L}/events/2026-12-08.jsonl#L1`, ledger: true });
    // a switched fact without a seq (no T61 yet): the ledger commit of its rendered page
    expect(sourceMark({ src, ledger: {} }, INFO, REPOS)).toMatchObject({ text: `ledger@${L.slice(0, 7)}`, href: `${BASE}/blob/${L}/snapshot/koine-0.3/status.md?plain=1#L12`, ledger: true });
    const main = 'b'.repeat(40);
    expect(sourceMark({ src: { repo: 'casxi-build', sha: main, path: 'progress/projects/kalyx-0.2.md', line: 3 } }, INFO, REPOS)).toMatchObject({ text: `main@${main.slice(0, 7)}`, href: `${BASE}/commit/${main}`, ledger: false });
    expect(sourceMark({ src: { repo: 'krepi', sha: main, path: 'README.md' } }, undefined)?.text).toBe(`krepi@${main.slice(0, 7)}`);
    // another file of the branch: not a page, and not main's
    expect(sourceMark({ src: { repo: 'casxi-build', sha: L, path: 'HEAD.json' } }, INFO, REPOS)).toMatchObject({ text: `ledger@${L.slice(0, 7)}`, href: `${BASE}/blob/${L}/HEAD.json`, title: `读自 ledger 分支的提交 ${L.slice(0, 7)}`, ledger: true });
    expect(sourceMark({}, INFO)).toBeUndefined();
  });

  it('a criterion reads 待证 or 驳回 (no 38)', async () => {
    const { criterionLedgerLabel } = await ledger();
    expect([criterionLedgerLabel({ ledger: { state: 'pending', seq: 3 } }), criterionLedgerLabel({ ledger: { state: 'rejected', seq: 4, reason: 'x' } }), criterionLedgerLabel({})])
      .toEqual(['待证', '驳回', undefined]);
  });
});

describe('where the row of a finding or a decision is (0.3\'s DD-502)', () => {
  const main = 'b'.repeat(40);
  const at = (path: string, sha = L): SourceRef => ({ repo: 'casxi-build', sha, path, line: 12 });
  const page = at('progress/projects/kosmo-0.1.md', main);

  it('the links of its cells start from the status page of its stage when the ledger holds it, else from its source', async () => {
    const { cellSrc } = await ledger();
    // the rendered page, and the event's line of a stage the project left; no commit, so a data file is taken at main's
    expect(cellSrc({ kind: 'finding', project: 'koine', version: 'koine@0.3', src: at('snapshot/koine-0.3/status.md') })).toEqual({ path: 'progress/projects/koine-0.3.md' });
    expect(cellSrc({ kind: 'finding', project: 'kosmo', version: 'kosmo@0.2', src: at('events/2026-12-16.jsonl') })).toEqual({ path: 'progress/projects/kosmo-0.2.md' });
    expect(cellSrc({ kind: 'owner-decision', project: 'koine', src: at('snapshot/koine-0.4/status.md'), ledger: { seq: 4, stage: '0.4' } })).toEqual({ path: 'progress/projects/koine-0.4.md' });
    // a row of a page in git, a decision a data file states, and nothing read
    const stated = at('progress/data/koine-0.3/od-d532-cleared.tsv', main);
    expect([cellSrc({ kind: 'finding', project: 'kosmo', version: 'kosmo@0.1', src: page, ledger: { seq: 1 } }), cellSrc({ kind: 'owner-decision', project: 'koine', src: stated }), cellSrc({ kind: 'finding', project: 'koine' })])
      .toEqual([page, stated, undefined]);
  });

  it('a bundle written before the decision had its stage: its source, as before', async () => {
    const { cellSrc } = await ledger();
    const src = at('snapshot/koine-0.3/status.md');
    expect([cellSrc({ kind: 'owner-decision', project: 'koine', src, ledger: { seq: 4 } }), cellSrc({ kind: 'owner-decision', project: 'koine', src })]).toEqual([src, src]);
  });

  it('the status page a row was on at a time: its source\'s, else the one the project began last by then', async () => {
    const { statusPageAt } = await ledger();
    const doc = (path: string, t?: string) => ({ path, ...(t ? { created: { t, commit: main } } : {}) });
    const docs = [
      doc('progress/projects/koine-0.3.md', '2026-12-03T03:29:07-08:00'), doc('progress/projects/koine-0.4.md', '2026-12-24T06:00:00Z'), doc('progress/projects/koine-0.2.md', '2026-11-24T10:00:00-08:00'),
      doc('progress/projects/koine-0.5.md'), doc('progress/projects/kosmo-0.3.md', '2026-12-01T00:00:00Z'), doc('progress/projects/koine-0.3-a00.md', '2026-12-20T00:00:00Z'), doc('plans/koine-0.3.md', '2026-12-20T00:00:00Z'),
    ];
    const row: Row = { kind: 'owner-decision', project: 'koine', src: at('snapshot/koine-0.4/status.md'), ledger: { stage: '0.4' } };
    // the times are compared as instants: the page's own first commit, just before it, and after the last page
    expect(['2026-12-03T11:29:07Z', '2026-12-03T11:29:06Z', '2026-12-25T00:00:00Z', '2026-11-01T00:00:00Z', undefined].map(t => statusPageAt(row, t, docs)))
      .toEqual(['progress/projects/koine-0.3.md', 'progress/projects/koine-0.2.md', 'progress/projects/koine-0.4.md', undefined, undefined]);
    expect(statusPageAt({ kind: 'owner-decision', project: 'koine', src: at('progress/data/koine-0.3/od-d532-cleared.tsv', main) }, '2026-12-10T00:00:00Z', docs)).toBe('progress/projects/koine-0.3.md');
    // two pages one commit added: the later stage's, by number
    const both = ['0.10', '0.9'].map(v => doc(`progress/projects/kamp-${v}.md`, '2026-12-01T00:00:00Z'));
    for (const order of [both, [...both].reverse()]) expect(statusPageAt({ ...row, project: 'kamp' }, '2026-12-02T00:00:00Z', order)).toBe('progress/projects/kamp-0.10.md');
    // a row read from a status page: that page at every step, an archived one too
    expect(statusPageAt({ kind: 'finding', project: 'kosmo', src: page }, '2026-12-25T00:00:00Z', docs)).toBe('progress/projects/kosmo-0.1.md');
    expect(statusPageAt({ kind: 'finding', project: 'cas', src: at('archive/progress/projects/cas.md', main) }, undefined, docs)).toBe('archive/progress/projects/cas.md');
  });

  /** A bundle with the pages, the versions by their status page, and the pull requests given. */
  const bundle = (pages: [path: string, since: string][], versions: Record<string, string | undefined>, prs: { mergedAt?: string; files?: string[] }[] = []): AtlasLike => ({
    docs: new Map(pages.map(([path, t]) => [path, { path, created: { t, commit: main } }])),
    getAs: (id, kind) => (kind === 'version' && Object.hasOwn(versions, id) ? { statusPage: versions[id] } : undefined),
    ofKind: kind => (kind === 'pr' ? prs : []),
  });

  it('the page of an entity\'s history: the status page of its stage at that time, for a task and a milestone too (DD-543)', async () => {
    const { sourcePageAt } = await ledger();
    const atlas = bundle([['progress/projects/koine-0.3.md', '2026-12-03T00:00:00Z'], ['progress/projects/koine-0.4.md', '2026-12-24T00:00:00Z']],
      { 'koine@0.3': 'progress/projects/koine-0.3.md', 'koine@0.5': undefined });
    const row = { project: 'koine', src: at('snapshot/koine-0.3/status.md') };
    expect((['finding', 'owner-decision'] as const).map(kind => sourcePageAt({ kind, ...row }, '2026-12-10T00:00:00Z', atlas))).toEqual(['progress/projects/koine-0.3.md', 'progress/projects/koine-0.3.md']);
    // Their source is the plan, whose place the notes were never written for.
    const planned = { project: 'koine', version: 'koine@0.3', src: at('plans/koine-0.3.md', main) };
    expect(sourcePageAt({ kind: 'task', milestone: 'koine/0.3/A05', ...planned }, '2026-12-25T00:00:00Z', atlas)).toBe('progress/projects/koine-0.3.md');
    expect(sourcePageAt({ kind: 'milestone', ...planned }, '2026-12-10T00:00:00Z', atlas)).toBe('progress/projects/koine-0.3.md');
    // A version that does not link its page: the page of that name.
    expect(sourcePageAt({ kind: 'milestone', ...planned, version: 'koine@0.4' }, '2026-12-25T00:00:00Z', atlas)).toBe('progress/projects/koine-0.4.md');
    // A stage without a status page: the source, as for every other entity.
    expect(sourcePageAt({ kind: 'milestone', ...planned, version: 'koine@0.5' }, '2026-12-10T00:00:00Z', atlas)).toBe('plans/koine-0.3.md');
  });

  it('a task\'s page is its milestone\'s own from when there is one, and an archived page the one it was before (DD-543)', async () => {
    const { sourcePageAt } = await ledger();
    const [stage, own, archived] = ['progress/projects/krepi-0.1.md', 'progress/projects/krepi-0.1-f03.md', 'progress/archive/cas-0.5.md'];
    const atlas = bundle([[stage, '2026-11-03T00:00:00Z'], [own, '2026-12-02T00:00:00Z'], [archived, '2026-10-13T00:00:00Z']], { 'krepi@0.1': stage, 'cas@0.5': archived }, [
      { mergedAt: '2026-11-19T00:00:00Z', files: [archived, `archive/${archived}`] },
      { mergedAt: '2026-11-06T00:00:00Z', files: ['progress/projects/cas-0.5.md', archived] }, { files: [archived] }, { mergedAt: '2026-10-14T00:00:00Z' },
    ]);
    const page = (kind: 'task' | 'milestone', version: string, milestone: string, t: string) => sourcePageAt({ kind, project: version.split('@')[0], version, milestone }, t, atlas);
    expect(['2026-12-01T00:00:00Z', '2026-12-02T00:00:00Z'].map(t => page('task', 'krepi@0.1', 'krepi/0.1/F03', t))).toEqual([stage, own]);
    // The milestones' rows stayed on the stage's page, and F04 has no page of its own.
    expect([page('milestone', 'krepi@0.1', 'krepi/0.1/F03', '2026-12-05T00:00:00Z'), page('task', 'krepi@0.1', 'krepi/0.1/F04', '2026-12-05T00:00:00Z')]).toEqual([stage, stage]);
    expect(['2026-11-05T00:00:00Z', '2026-11-06T00:00:00Z', '2026-12-01T00:00:00Z'].map(t => page('task', 'cas@0.5', 'cas/0.5/F01', t))).toEqual(['progress/projects/cas-0.5.md', archived, archived]);
  });
});

describe('ledger references, finding links and the 在台账 mark (no 36, 46, 47)', () => {
  it('台账#seq and a pinned line of the export link to the ledger branch', async () => {
    const { ledgerRefHref } = await ledger();
    expect(ledgerRefHref('台账#2', INFO, REPOS)).toBe(`${BASE}/blob/${L}/events/2026-12-07.jsonl#L2`);
    expect(ledgerRefHref('台账#99', INFO)).toBeUndefined();
    expect(ledgerRefHref('台账#2', undefined)).toBeUndefined();
    expect(ledgerRefHref(`casxi-build@${L.slice(0, 8)}:snapshot/koine-0.3/status.md:7`, undefined, REPOS)).toBe(`${BASE}/blob/${L.slice(0, 8)}/snapshot/koine-0.3/status.md?plain=1#L7`);
  });

  it('the Markdown: a ledger reference becomes a link, in text and as inline code; without a target it stays text', async () => {
    const { remarkEntityRefs } = await plugins();
    const doc = parseMd('见 台账#2 与 `台账#3`，及 PR #5。\n');
    remarkEntityRefs({ resolve: () => false, ledgerHref: id => (id === '台账#2' || id === '台账#3' ? `https://x/${id}` : undefined) })(doc.root);
    const links: [string, string][] = [];
    const walk = (n: Nodes) => {
      if (n.type === 'link') links.push([n.url, (n.children[0] as { value: string }).value]);
      if ('children' in n) for (const c of n.children as Nodes[]) walk(c);
    };
    walk(doc.root);
    expect(links).toEqual([['https://x/台账#2', '台账#2'], ['https://x/台账#3', '台账#3']]);
    const plain = parseMd('见 台账#2。\n');
    remarkEntityRefs({ resolve: () => false })(plain.root);
    links.length = 0;
    walk(plain.root);
    expect(links).toEqual([]);
  });

  it('a link naming a finding into a switched project\'s register goes to the finding (OD-D250 question 1)', async () => {
    const { findingRelink } = await ledger();
    expect(findingRelink('progress/projects/koine-0.3.md', '发现登记', 'DD-224', INFO)).toBe('DD-224');
    expect(findingRelink('progress/projects/koine-0.3.md', '已处置', 'DD-214', INFO)).toBe('DD-214');
    expect(findingRelink('progress/projects/koine-0.3.md', '下一步', 'DD-224', INFO)).toBeUndefined();
    expect(findingRelink('progress/projects/kalyx-0.2.md', '发现登记', 'CD-10', INFO)).toBeUndefined();
    expect(findingRelink('progress/projects/koine-0.3.md', '发现登记', undefined, INFO)).toBeUndefined();
    // a stage closed after the switch is a pointer page too (since … stage; review 1 L5), one before it is not
    const since: LedgerInfo = { ...INFO, switched: [{ project: 'koine', stage: '0.4', dir: 'snapshot/koine-0.4', since: '0.3' }] };
    expect(['0.2', '0.3', '0.4', '0.5'].map(v => findingRelink(`progress/projects/koine-${v}.md`, '发现登记', 'DD-224', since))).toEqual([undefined, 'DD-224', 'DD-224', undefined]);
    // the plugin gives the rewriter the link's text
    const { remarkLinks } = await plugins();
    const doc = parseMd('[DD-224 的行](../projects/koine-0.3.md#发现登记)\n');
    const seen: [string, string | undefined][] = [];
    remarkLinks({ rewrite: (url, text) => { seen.push([url, text]); return undefined; } })(doc.root as Root);
    expect(seen).toEqual([['../projects/koine-0.3.md#发现登记', 'DD-224 的行']]);
  });

  it('a closed koine stage\'s row of a finding the ledger imported is marked 在台账 (OD-D248 question 6)', async () => {
    const { inLedgerMark } = await ledger();
    expect(inLedgerMark('progress/projects/koine-0.2.md', 'DD-150', INFO)).toBe('DD-150');
    expect(inLedgerMark('progress/projects/koine-0.1.md', 'DD-150', INFO)).toBeUndefined();
    expect(inLedgerMark('progress/projects/koine-0.3.md', 'DD-224', INFO)).toBeUndefined();
    expect(inLedgerMark('progress/projects/koine-0.2.md', 'DD-150', { ...INFO, closedStageFindings: undefined })).toBeUndefined();
    const { remarkRowMarks } = await plugins();
    const doc = parseMd('| 编号 | 状态 |\n| --- | --- |\n| `DD-150` | OPEN |\n| DD-151 | OPEN |\n');
    remarkRowMarks({ mark: cell => (inLedgerMark('progress/projects/koine-0.2.md', cell, INFO) ? { href: `/e/${cell}`, label: '在台账' } : undefined) })(doc.root);
    const marks: [string, string][] = [];
    const walk = (n: Nodes) => {
      if (n.type === 'link') marks.push([n.url, (n.children[0] as { value: string }).value]);
      if ('children' in n) for (const c of n.children as Nodes[]) walk(c);
    };
    walk(doc.root);
    expect(marks).toEqual([['/e/DD-150', '在台账']]);
  });
});

describe('the ledger group of /quality (no 40–45)', () => {
  it('six items in the task row\'s order, each with the diagnostics of its code; the reconciler\'s too (no 40)', async () => {
    const { ledgerGroups } = await quality();
    const d = (code: string): Diagnostic => ({ level: 'info', code, message: code });
    // a sample of the reconciler's diagnostic (koine/0.3/A05/T01: its self-check and review; injected until wired)
    const groups = ledgerGroups([d('ledger-claim-rejected'), d('ledger-reconcile-mismatch'), d('stage-depth'), d('ledger-claim-rejected')]);
    expect(groups.map(g => [g.label, g.items.length])).toEqual([
      ['对账不符', 1], ['被驳回的宣称', 2], ['待证过久而 PR 已关闭', 0], ['导出滞后', 0], ['影子差异', 0], ['未关联的 PR', 0],
    ]);
  });

  it('says which export the periodic review read, beside the one the other diagnostics come from; or that it did not run to its end, or gave nothing (0.3\'s DD-506)', async () => {
    const { reviewLine } = await quality();
    const R = 'b'.repeat(40);
    const review = { main: 'c'.repeat(40), ledger: R, seq: 9, exportedAt: '2026-12-07T08:00:30-08:00' };
    expect(reviewLine({ ledger: INFO, ledgerReview: review })).toBe('定时复核读的是导出 seq 9（ledger@bbbbbbb，2026-12-07 08:00）；本页其余诊断读的是 seq 12。');
    // no switched project: the bundle names no export of its own; an export commit the repository read has not: no time
    expect(reviewLine({ ledgerReview: { ledger: R, seq: 9 } })).toBe('定时复核读的是导出 seq 9（ledger@bbbbbbb）。');
    expect(reviewLine({ ledger: INFO, ledgerReview: { ledger: R, exportedAt: review.exportedAt, failed: true } })).toBe('定时复核没有跑完（导出 ledger@bbbbbbb，2026-12-07 08:00），原因见提取诊断中的 ledger-review-failed。');
    expect(reviewLine({ ledger: INFO, ledgerReview: { failed: true } })).toBe('定时复核没有跑完，原因见提取诊断中的 ledger-review-failed。');
    expect(reviewLine({ ledgerReview: { main: review.main } })).toBe('定时复核时还没有台账的导出。');
    expect(reviewLine({ ledger: INFO })).toBe('数据包没有带定时复核的结果。');
  });

  it('the readings of the two diagnostics of the export name every case they report (0.3\'s DD-483)', async () => {
    const { CODE_LABEL } = await quality();
    expect([CODE_LABEL['ledger-export-missing'], CODE_LABEL['ledger-export-unreadable']])
      .toEqual(['已切换或已回退的项目没有 ledger 分支可读', 'ledger 分支不是导出写的样子，或有文件读不出']);
  });
});
