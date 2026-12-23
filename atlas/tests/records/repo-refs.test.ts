// Commits and PRs of the repository a document writes (koine is casxi-build): invented records and
// documents, one per reading.
// - A baseline that writes `koine main@…` in a record of another project.
// - `main@…` in a koine record: casxi-build, unless another repository is written before it.
// - `main@…` after a written repository name, in records of other projects and in documents that
//   are not records.
// - A `#N`, `PR #N` or `main@…` without a repository: no reference (koine/0.3/A02/T01, inference 22) but in the archive and
//   the records without front matter, which the old reading reads; the site marks it as unresolved.
// - A record's own PR written as a link to koine; a data file only the record's PR added; a record
//   whose own PRs include another koine PR.

import type { Nodes, Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import type { Artifact, HistoryRecord } from '../../shared/model.ts';
import { scanRefs } from '../../shared/ids.ts';
import { checkRecordArtifacts, type ArtifactGit } from '../../extractor/artifacts.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import type { GitCommit } from '../../extractor/lib/git.ts';
import { parseMd } from '../../parse/md.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { docRefs } from '../../extractor/sources/docs.ts';
import { attachRecordGit, parseRecord } from '../../extractor/sources/records.ts';
import type { ParsedRecord } from '../../extractor/lib/records.ts';

const ctx = parseCtx('0123456789abcdef0123456789abcdef01234567');
const HINTS = { prs: { buildFloor: 160, maxMerged: { 'casxi-build': 620, krepi: 44, kalyx: 34, kosmo: 20, kyto: 3 } } };
const parse = (path: string, lines: string[]) => parseRecord(`progress/history/${path}`, lines.join('\n'), ctx, HINTS).record!;
/** The leave to read the bare references of a page, as extractDocs asks for it (`head`: whether it has front matter), koine switched or not. */
const permit = (path: string, head: boolean, switched: boolean) => {
  const old = new OldReading(switched ? [{ project: 'koine', stage: '0.3', state: '台账' }] : []);
  return old.permit({ kind: 'reference', file: path }) ?? (/(^|\/)progress\/history\//.test(path) ? old.permit({ kind: 'record', file: path, head }) : undefined);
};
/** Commit targets of the body refs of a document read the old way, as extractDocs reads those of a record without front matter. */
const commits = (path: string, lines: string[]) =>
  docRefs(path, parseMd(lines.join('\n')), { permit: permit(path, false, false) }).filter(r => /@[0-9a-f]{7}$/.test(r.target)).map(r => [r.line, r.target]);
const merge = (n: number, sha: string, path: string): GitCommit => ({
  sha, parents: [], t: '2026-11-21T10:00:00-08:00', ct: 1, author: '', authorEmail: '', subject: `Merge pull request #${n} from casxi-lab/x`, body: '',
  pr: { number: n }, changes: [{ status: 'A', path, blob: 'b'.repeat(40), oldBlob: '0'.repeat(40), mode: '100644', oldMode: '000000' }],
});

describe('baseline', () => {
  it('a koine baseline of another project\'s record is a koine commit, and so is a bare main@ after it', () => {
    const r = parse('kalyx/2026-11-21-slot-check-plan-change.md', [
      '# 计划变更记录：kalyx 0.2 的检查（2026-11-21）', '',
      '- 基线：koine main@`2ae35743`；kalyx main@`146cb000`。',
    ]);
    expect(r.baseline).toEqual(['casxi-build@2ae3574', 'kalyx@146cb00']);
  });
});

describe('main@ in koine records', () => {
  it('is a koine commit when no repository is written before it, else the written one', () => {
    expect(commits('progress/history/koine/2026-11-21-a02-t00-batch2.md', [
      '# 批次记录', '',
      '- 合并为 main@`85452625`，之前在 main@`0efdaeba` 上取数。',
      '- 基线：casxi-atlas main@`2d93946`；krepi 的 main@`3128d4a7`。',
    ])).toEqual([[3, 'casxi-build@0efdaeb'], [3, 'casxi-build@8545262'], [4, 'casxi-atlas@2d93946'], [4, 'krepi@3128d4a']]);
  });
});

describe('main@ after a written repository', () => {
  it('reads the written repository in records of other projects; koine and build are casxi-build', () => {
    expect(commits('progress/history/kalyx/2026-11-20-f03-t04-batch1.md', [
      '# 批次记录', '',
      '- koine main@`ced404e2`；casxi-build main@`120fde78`；build main@`1e2bf375`。',
      '- `casxi-lab/kosmo` 的 main@`701c3aa2`；krepi origin/main@`3128d4a7`；casxi-cas `main@27702c8c`。',
      '- 本仓库 main@`146cb000`；krepi 仓库的 main@`abcdef12`。',
    ])).toEqual([
      [3, 'casxi-build@120fde7'], [3, 'casxi-build@1e2bf37'], [3, 'casxi-build@ced404e'],
      [4, 'casxi-cas@27702c8'], [4, 'kosmo@701c3aa'], [4, 'krepi@3128d4a'],
      // No repository right before main@: the record's project, as before.
      [5, 'kalyx@146cb00'], [5, 'kalyx@abcdef1'],
    ]);
  });

  it('reads the written repository in documents that are not records (default: casxi-build)', () => {
    expect(commits('docs/research/kosmo-shell.md', [
      '# 研究', '',
      '- kosmo main@`701c3aa2` 与 kyma main@`3dd6dd9`；main@`52c4a30b`。',
    ])).toEqual([[3, 'casxi-build@52c4a30'], [3, 'kosmo@701c3aa'], [3, 'kyma@3dd6dd9']]);
    const refs = scanRefs('krepi main@`3128d4a7`，main@`52c4a30b`', { mainRepo: 'casxi-build' });
    expect(refs.map(r => [r.id, r.inferredRepo])).toEqual([['krepi@3128d4a', false], ['casxi-build@52c4a30', true]]);
  });
});

describe('a PR or commit without a repository (inference 22)', () => {
  const BARE = '合并为 main@`85452625`，PR #41、#42；写了仓库的 krepi#43、krepi main@`3128d4a7`。';
  const targets = (path: string, head: boolean, switched = true) => docRefs(path, parseMd(BARE), { permit: permit(path, head, switched) }).map(r => r.target);
  const WRITTEN = ['krepi#43', 'krepi@3128d4a'];

  it('is no reference in a record with front matter, an ADR, a page and any text', () => {
    expect(scanRefs(BARE).map(r => r.id)).toEqual(WRITTEN);
    expect(targets('progress/history/koine/2026-12-08-x.md', true)).toEqual(WRITTEN);
    for (const p of ['docs/decisions/0099-x.md', 'docs/architecture/overview.md', 'progress/projects/koine-0.2.md']) expect(targets(p, true), p).toEqual(WRITTEN);
  });

  it('nor does a repository before “的”: the word between it and main@ is text', () => {
    expect(scanRefs('`casxi-cas` 的 `main@d87d2bc5`；krepi 的 origin/main@`3128d4a7`；kosmo `main@701c3aa2`').map(r => r.id)).toEqual(['kosmo@701c3aa']);
    expect(targets('docs/research/cas-target/a-functions.md', true)).toEqual(WRITTEN);
  });

  it('is koine\'s PR, and a commit of the record\'s repository, in the archive and in a frozen record without front matter', () => {
    const old = (repo: string) => ['casxi-build#41', 'casxi-build#42', `${repo}@8545262`, ...WRITTEN];
    expect(targets('archive/plans/archive/system.md', false)).toEqual(old('casxi-build'));
    expect(targets('progress/history/cas/2026-10-10-x.md', false)).toEqual(old('casxi-cas'));
    // “仓库 的 main@…” is the repository's there, as it was.
    const said = '现状依据 `casxi-cas` 的 `main@d87d2bc5`；krepi 的 origin/main@`3128d4a7`。';
    const of = (path: string, head: boolean, switched = true) => docRefs(path, parseMd(said), { permit: permit(path, head, switched) }).map(r => r.target);
    expect(of('archive/plans/archive/cas-target-scope.md', false)).toEqual(['casxi-cas@d87d2bc', 'krepi@3128d4a']);
    expect(of('docs/research/cas-target/a-functions.md', true, false)).toEqual(['casxi-cas@d87d2bc', 'krepi@3128d4a']);
    // At a commit before koine's switch, every page.
    expect(targets('docs/architecture/overview.md', true, false)).toEqual(old('casxi-build'));
  });

  it('a repository key within a longer name is none: homelab-build#136 is not koine\'s (0.2\'s DD-196)', () => {
    const text = 'homelab-build#136、homelab-build PR #12、homelab-build@`85452625`、homelab-build main@`3128d4a7` 与 my-krepi#7；build#5、`casxi-lab/krepi#34`';
    expect(scanRefs(text).map(r => r.id)).toEqual(['casxi-build#5', 'krepi#34']);
    expect(docRefs('docs/x.md', parseMd(text), {}).map(r => r.target)).toEqual(['casxi-build#5', 'krepi#34']);
  });

  /** The site's reading of a text: the references it links, those it marks as unresolved with their title, the text shown. */
  async function site(written: string) {
    const { remarkEntityRefs } = await (import(/* @vite-ignore */ new URL('../../src/components/markdown/plugins.ts', import.meta.url).pathname) as Promise<{ remarkEntityRefs(o: { resolve: (id: string) => boolean }): (t: Root) => void }>);
    const doc = parseMd(`${written}\n`);
    const linked: string[] = [];
    remarkEntityRefs({ resolve: id => { linked.push(id); return true; } })(doc.root);
    const marked: [string, string][] = [];
    let text = '';
    const walk = (n: Nodes) => {
      const p = (n.data as { hProperties?: { dataUnresolved?: string; title?: string } } | undefined)?.hProperties;
      if (p?.dataUnresolved && 'children' in n) marked.push([(n.children[0] as { value: string }).value, p.title!]);
      if ('value' in n && typeof n.value === 'string') text += n.value;
      if ((n.type as string) === 'entityRef') text += (n.data as unknown as { hProperties: { dataLabel: string } }).hProperties.dataLabel;
      if ('children' in n) for (const c of n.children as Nodes[]) walk(c);
    };
    walk(doc.root);
    return { linked, marked, text };
  }

  it('is marked as unresolved on the site, in text and as inline code; a bare #N stays text', async () => {
    const { linked, marked, text } = await site('排在 #3；PR #41 与 krepi#43，合并为 main@85452625，即 `main@85452625`、`krepi@3128d4a7` 与 `#41`。');
    expect(linked).toEqual(['krepi#43', 'krepi@3128d4a']);
    expect(marked).toEqual(['PR #41', 'main@85452625', 'main@85452625'].map(x => [x, '没有写仓库，未解析']));
    expect(text).toBe('排在 #3；PR #41 与 krepi#43，合并为 main@85452625，即 main@85452625、krepi@3128d4a7 与 #41。');
  });

  it('the numbers of a list or a range after PR #N are marked with it; a number after other text is not', async () => {
    expect((await site('PR #17–#29、PR #341、#342、#343，#5 与 #6；main@85452625、#7；#8、PR #9')).marked.map(m => m[0])).toEqual(['PR #17', '#29', 'PR #341', '#342', '#343', 'main@85452625', 'PR #9']);
  });
});

describe('the merge of a pull request of a repository atlas does not read', () => {
  it('is no commit of the record\'s component, in an archived record without front matter', () => {
    const r = parse('cas/2026-10-09-integration.md', [
      '# CAS 集成记录', '',
      '两个 PR 核对后，homelab-build #127 合并为 `ae648f240a40fde2430a6225b6fa400ae393c2ae`，Homelab #151 合并为 `3eb2917022bc71f9c23dccac621cddbd5681c97e`。casxi-cas PR #12 合并为 `0abcdef1`。',
    ]);
    expect(r.merges).toEqual(['casxi-cas@0abcdef']);
    // Nor by the fallback of a 合并 bullet, "main `sha`" on a line without a merge found.
    expect(parse('cas/2026-10-09-integration.md', ['# CAS 集成记录', '', '- 合并：homelab-build #127 合并为 main `ae648f240a40`。']).merges).toEqual([]);
  });
});

describe('a record\'s own PRs', () => {
  it('a link to a koine PR reads as koine#N does', () => {
    const link = parse('koine/2026-11-21-a02-t00-batch2.md', [
      '# 批次记录：koine/0.1/A02/T00 批 2', '', '本批勾选：D2。', '',
      '- 交付：[koine#588](https://github.com/casxi-lab/koine/pull/588)，合并为 main@`85452625`。',
    ]);
    const plain = parse('koine/2026-11-21-a02-t00-batch2.md', [
      '# 批次记录：koine/0.1/A02/T00 批 2', '', '本批勾选：D2。', '',
      '- 交付：koine#588，合并为 main@`85452625`。',
    ]);
    expect(link.prs).toEqual(['casxi-build#588']);
    expect([link.prs, link.extra.selfPr]).toEqual([plain.prs, plain.extra.selfPr]);
  });

  it('a record whose own PRs include another koine PR is that PR\'s work, not its adding PR\'s', () => {
    // An A-line batch record of koine: its atlas/ PR, written as a link, and "本记录所在的 PR".
    const koine = parse('koine/2026-11-21-a02-t00-batch2.md', [
      '# 批次记录：koine/0.1/A02/T00 批 2', '', '本批勾选：D2。', '',
      '- 交付：[koine#588](https://github.com/casxi-lab/koine/pull/588)；附表随本记录所在的 PR 提交。',
    ]);
    // A kyto stop record whose front matter names a koine PR, and whose text says "本 PR 的".
    const kyto = parse('kyto/2026-11-15-e00-t02-stop.md', [
      '---', 'kind: stop', 'date: 2026-11-15', 'task: kyto/0.1/E00/T02', 'batch: 1', 'criteria_checked: [D1]', 'prs: [koine#448]', '---', '',
      '# 停止记录：kyto/0.1/E00/T02 批 1', '', '- 检查：本 PR 的 `scripts/check-docs.py` 通过。',
    ]);
    attachRecordGit([koine, kyto], [merge(591, 'c06e47d9'.padEnd(40, '0'), koine.id), merge(449, 'f43600b0'.padEnd(40, '0'), kyto.id)]);
    expect([koine.addedBy, koine.prs, koine.extra.selfPr]).toEqual(['casxi-build#591', ['casxi-build#588'], undefined]);
    expect([kyto.addedBy, kyto.prs, kyto.extra.selfPr]).toEqual(['casxi-build#449', ['casxi-build#448'], undefined]);
  });
});

describe('a data file only the record\'s PR added', () => {
  const PATH = 'progress/data/koine-0.1/a02-t00-batch2-checks.tsv';
  const record = (over: Partial<ParsedRecord> = {}): HistoryRecord => ({
    id: 'progress/history/koine/2026-11-21-a02-t00-batch2.md', kind: 'record', title: 'b2', project: 'koine', dir: 'koine', recordKind: 'batch',
    tasks: [], checked: [], progress: {}, closes: false, prs: ['casxi-build#588'], merges: ['casxi-build@85452625'], baseline: [],
    artifacts: [{ repo: 'casxi-build', path: PATH } as Artifact], adrs: [], findings: [], resolves: [], amendedBy: [], fromFrontMatter: false,
    confidence: 'high', addedBy: 'casxi-build#591', ...over,
  } as HistoryRecord);
  const git = (branch = false): ArtifactGit => ({
    head: () => 'head',
    changed: async (_repo, sha) => new Set(sha.startsWith('c06e47d9') ? [PATH, 'progress/history/koine/2026-11-21-a02-t00-batch2.md'] : ['atlas/README.md']),
    exists: async (_repo, rev, path) => (rev === 'head' ? path === PATH : false),
    ever: async () => true,
    lastAt: async () => undefined,
    branchChanged: async (_repo, _record, path) => branch && path === PATH,
  });

  it('is kept, pinned to the merge of the PR that added the record', async () => {
    const r = record({ extra: { addedCommit: 'c06e47d9'.padEnd(40, '0') } } as Partial<ParsedRecord>);
    expect(await checkRecordArtifacts([r], git())).toEqual([]);
    expect(r.artifacts).toEqual([{ repo: 'casxi-build', path: PATH, sha: 'c06e47d9' }]);
  });

  it('is kept unpinned while the record is still on the branch read from a working tree that changed it', async () => {
    const r = record({ addedBy: undefined });
    expect(await checkRecordArtifacts([r], git(true))).toEqual([]);
    expect(r.artifacts).toEqual([{ repo: 'casxi-build', path: PATH }]);
    const other = record({ addedBy: undefined });
    expect((await checkRecordArtifacts([other], git(false))).map(d => d.code)).toEqual(['artifact-dropped']);
    expect(other.artifacts).toEqual([]);
  });
});
