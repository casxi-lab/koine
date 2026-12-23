// Commits and PRs of the repository a document writes (koine is casxi-build): invented records and
// documents, one per reading.
// - A baseline that writes `koine main@…` in a record of another project.
// - `main@…` in a koine record: casxi-build, unless another repository is written before it.
// - `main@…` after a written repository name, in records of other projects and in documents that
//   are not records.
// - A record's own PR written as a link to koine; a data file only the record's PR added; a record
//   whose own PRs include another koine PR.

import { describe, expect, it } from 'vitest';
import type { Artifact, HistoryRecord } from '../../shared/model.ts';
import { scanRefs } from '../../shared/ids.ts';
import { checkRecordArtifacts, type ArtifactGit } from '../../extractor/artifacts.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import type { GitCommit } from '../../extractor/lib/git.ts';
import { parseMd } from '../../parse/md.ts';
import { docRefs, mainRepoOf } from '../../extractor/sources/docs.ts';
import { attachRecordGit, parseRecord } from '../../extractor/sources/records.ts';
import type { ParsedRecord } from '../../extractor/lib/records.ts';

const ctx = parseCtx('0123456789abcdef0123456789abcdef01234567');
const HINTS = { prs: { buildFloor: 160, maxMerged: { 'casxi-build': 620, krepi: 44, kalyx: 34, kosmo: 20, kyto: 3 } } };
const parse = (path: string, lines: string[]) => parseRecord(`progress/history/${path}`, lines.join('\n'), ctx, HINTS).record!;
/** Commit targets of the body refs of a document, as extractDocs reads them. */
const commits = (path: string, lines: string[]) =>
  docRefs(path, parseMd(lines.join('\n')), { mainRepo: mainRepoOf(path) }).filter(r => /@[0-9a-f]{7}$/.test(r.target)).map(r => [r.line, r.target]);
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
    const refs = scanRefs('krepi main@`3128d4a7`，main@`52c4a30b`');
    expect(refs.map(r => [r.id, r.inferredRepo])).toEqual([['krepi@3128d4a', false], ['casxi-build@52c4a30', true]]);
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
