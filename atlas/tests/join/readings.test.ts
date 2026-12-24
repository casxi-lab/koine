// Four readings of the extractor on an invented koine and two invented frozen trees (git
// repositories made here, tests/lib/temp-repo.ts: fixed identities and dates), each read through
// the whole extractor (`npm run sync`) into a bundle:
// - `main@<sha>` without a written repository in the frozen trees' archived records is the
//   directory's repository (casxi-cas, casxi-system), unless koine's first-parent history read has
//   the commit: then it stays koine's (casxi-build).
// - One commit is one commit entity: a record's front matter that writes it with 8 digits and a
//   text reference with 7 name the same `casxi-build@<7>`; so does a checkpoint record's `commit`, by either key of the
//   repository and with any number of digits (0.3's DD-524).
// - A link pinned to a koine commit (`koine@<commit>:<path>`, a GitHub link at a commit) is a
//   backlink of the document it names, a current one or an archived one, with the commit.
// - A record's batch number is its front matter's; one without the key has none (the error front-matter-required, the
//   one error). The coordination project `build` takes its source and repository from the repository table's row of
//   casxi-lab/koine (原 `casxi-build`).
// The sample tree is tests/fixtures/sample-tree/ (tests/lib/sample-tree.ts) plus the
// files below. No network.

import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { sync } from '../../extractor/main.ts';
import { BUILD } from '../../extractor/lib/context.ts';
import type { Backlinks, Commit, Core, Diagnostic, HistoryRecord, Project } from '../../shared/model.ts';
import { SAMPLE_TREE_ERRORS, sampleRepo } from '../lib/sample-tree.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const tmp = tempDir('readings');
afterAll(() => tmp.remove());

const CAS_RECORD = 'progress/history/cas/2026-10-10-sample.md';
const SYSTEM_RECORD = 'progress/history/system/2026-10-11-sample.md';
const BATCH = 'progress/history/koine/2026-11-30-g00-t00-batch1.md';
const CLOSE = 'progress/history/koine/2026-11-30-g00-t00-close.md';
const CHECKPOINT = 'progress/history/koine/2026-11-30-checkpoint-v0.1.0.md';
const RETAG = 'progress/history/koine/2026-11-30-checkpoint-v0.1.0-retag.md';
const RESEARCH = 'docs/research/kosmo-target/c-controls.md';
const REPOSITORIES = 'docs/governance/repositories.md';

/** A frozen tree with one tagged commit (a tag makes the commit known to the extractor). */
function frozenTree(dir: string, key: string): string {
  initRepo(dir, `https://github.com/erthoaers/${key}.git`);
  const sha = commitFiles(dir, { 'README.md': `# ${key}\n` }, `${key}: the frozen tree`);
  git(dir, 'tag', 'legacy/2026-11-05');
  return sha;
}

let core: Core;
let backlinks: Backlinks;
let code = -1;
let koine1 = '', cas = '', system = '';

beforeAll(async () => {
  const repos = join(tmp.dir, 'repos');
  mkdirSync(repos, { recursive: true });
  cas = frozenTree(join(tmp.dir, 'casxi-cas'), 'casxi-cas');
  system = frozenTree(join(tmp.dir, 'casxi-system'), 'casxi-system');
  const koine = join(tmp.dir, 'koine');
  koine1 = sampleRepo(koine);
  const checkpoint = (commit: string) => ['---', 'kind: checkpoint', 'date: 2026-11-30', 'tag: koine@v0.1.0', `commit: koine@${commit}`, '---', '', '# 检查点记录：koine v0.1.0', ''].join('\n');
  const head = commitFiles(koine, {
    [CHECKPOINT]: checkpoint(koine1.slice(0, 8)),
    [RETAG]: checkpoint(koine1),
    [`archive/${CAS_RECORD}`]: [
      '# CAS 样例记录', '',
      `- 合并为 main@\`${cas.slice(0, 8)}\`。`,
      `- 协调仓库的分支（自 main@\`${koine1.slice(0, 8)}\`）。`, '',
    ].join('\n'),
    [`archive/${SYSTEM_RECORD}`]: ['# System 样例记录', '', `- 合并为 main@\`${system.slice(0, 8)}\`。`, ''].join('\n'),
    [BATCH]: [
      '---', 'kind: batch', 'date: 2026-11-30', 'task: koine/0.1/G00/T00', 'batch: 1', 'criteria_checked: [D1]',
      `merges: [koine@${koine1.slice(0, 8)}]`, '---', '',
      '本批勾选：D1', '',
      '# 批次记录：koine/0.1/G00/T00', '',
      `- 合并为 main@\`${koine1.slice(0, 7)}\`。`,
      `- 依据：koine@\`${koine1.slice(0, 8)}\`:${RESEARCH}#控件 与 [归档的记录](https://github.com/casxi-lab/koine/blob/${koine1}/${CAS_RECORD})。`, '',
    ].join('\n'),
    // Front matter without a batch (the key a close record needs): the front matter checks report the key
    // (front-matter-required, the one error of the run).
    [CLOSE]: ['---', 'kind: close', 'date: 2026-11-30', 'task: koine/0.1/G00/T00', 'criteria_checked: [D1]', 'closes: true', '---', '',
      '本批勾选：D1', '', '# 关闭记录：koine/0.1/G00/T00', '', '- 本批勾选：D1。', ''].join('\n'),
    [REPOSITORIES]: [
      '# 仓库', '', '## 产品名', '',
      '| 产品名 | 是什么 | 仓库 | 登记方式 |', '| --- | --- | --- | --- |',
      '| koine | 文档治理与工具 | `casxi-lab/koine`（私有） | 立项 |', '',
      '## 仓库', '',
      '| 仓库 | 职责 | 本仓测试/验证 | 创建触发点 | 创建状态 |', '| --- | --- | --- | --- | --- |',
      '| `casxi-lab/koine`（原 `casxi-build`） | 阶段计划与进度 | 文档链接 | 规划初始化 | 已建立，私有；由 `erthoaers/casxi-build` 转移并改名 |', '',
    ].join('\n'),
  }, 'the records, links and repository table of the four readings');
  for (const [key, dir] of [[BUILD, koine], ['casxi-cas', join(tmp.dir, 'casxi-cas')], ['casxi-system', join(tmp.dir, 'casxi-system')]]) symlinkSync(dir, join(repos, key), 'dir');
  const out = join(tmp.dir, 'data');
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    code = await sync(['--ref', `${BUILD}=${head}`, '--ref', `casxi-cas=${cas}`, '--ref', `casxi-system=${system}`, '--out', out], { ...process.env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' });
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
  }
  core = JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core;
  backlinks = JSON.parse(readFileSync(join(out, 'backlinks.json'), 'utf8')) as Backlinks;
}, 120_000);

const entity = <T>(id: string) => core.entities.find(e => e.id === id) as T | undefined;
const from = (target: string, doc: string) => (backlinks[target] ?? []).filter(b => b.from === doc);
const diagnostics = (code: string, path: string) => core.diagnostics.filter((d: Diagnostic) => d.code === code && d.src?.path === path);

describe('the four readings, through the whole extractor', () => {
  it('extracts with one error, the close record\'s missing batch', () => {
    expect(code).toBe(1);
    // The stage checks (extractor/sources/stages.ts, stage-pages.ts, id-ledger.ts) report what the sample tree is not:
    // a consistent koine; tests/stages/sample-tree.test.ts lists them.
    expect(core.diagnostics.filter(d => d.level === 'error' && !SAMPLE_TREE_ERRORS.has(d.code)).map(d => `${d.code} ${d.message}`)).toEqual([
      `front-matter-required ${CLOSE}:1: missing keys for kind close: batch`,
    ]);
  });

  it('reads main@ in a frozen tree\'s record as that tree\'s commit, and a koine commit as koine\'s', () => {
    expect(from(`casxi-cas@${cas.slice(0, 7)}`, CAS_RECORD)).toEqual([{ from: CAS_RECORD, line: 3 }]);
    expect(from(`casxi-system@${system.slice(0, 7)}`, SYSTEM_RECORD)).toEqual([{ from: SYSTEM_RECORD, line: 3 }]);
    // On koine's first-parent history: still koine's, not a commit of casxi-cas.
    expect(from(`${BUILD}@${koine1.slice(0, 7)}`, CAS_RECORD)).toEqual([{ from: CAS_RECORD, line: 4 }]);
    expect(backlinks[`${BUILD}@${cas.slice(0, 7)}`]).toBeUndefined();
  });

  it('makes one commit entity of a commit written with 7 and 8 digits', () => {
    const ids = core.entities.filter(e => e.kind === 'commit' && e.id.startsWith(`${BUILD}@${koine1.slice(0, 7)}`)).map(e => e.id);
    expect(ids).toEqual([`${BUILD}@${koine1.slice(0, 7)}`]);
    expect(entity<Commit>(ids[0])?.sha).toBe(koine1);
    expect(entity<HistoryRecord>(BATCH)?.merges).toEqual([`${BUILD}@${koine1.slice(0, 7)}`]);
    // The front matter (line 7), the text (line 14) and the pinned link's commit (line 15).
    expect(from(`${BUILD}@${koine1.slice(0, 7)}`, BATCH)).toEqual([{ from: BATCH, line: 7 }, { from: BATCH, line: 14 }, { from: BATCH, line: 15 }]);
  });

  it('names the tag and the commit of a checkpoint record by the bundle\'s ids, so its commit is an entity (DD-524)', () => {
    for (const path of [CHECKPOINT, RETAG]) {
      const r = entity<HistoryRecord>(path)!;
      expect([r.tag, r.commit], path).toEqual([`${BUILD}@v0.1.0`, `${BUILD}@${koine1.slice(0, 7)}`]);
      expect(entity<Commit>(r.commit!)?.sha, path).toBe(koine1);
    }
    expect(core.diagnostics.filter(d => d.code === 'join-dangling-ref' && d.message.startsWith('record.commit')).map(d => [d.level, d.message])).toEqual([]);
  });

  it('lists links pinned to a koine commit as backlinks of the current and the archived document, with the commit', () => {
    expect(from(RESEARCH, BATCH)).toEqual([{ from: BATCH, line: 15, commit: koine1.slice(0, 8) }]);
    expect(from(CAS_RECORD, BATCH)).toEqual([{ from: BATCH, line: 15, commit: koine1 }]);
  });

  it('takes a batch number from the front matter only; a record without the key has none, the front matter checks\' error', () => {
    expect(entity<HistoryRecord>(BATCH)?.batch).toBe(1);
    expect(entity<HistoryRecord>(CLOSE)?.batch).toBeUndefined();
    expect([BATCH, CLOSE].flatMap(p => diagnostics('record-batch-missing', p))).toEqual([]);
  });

  it('gives the row of casxi-lab/koine to koine, and build its fixed role and the repository of koine\'s row of the key table', () => {
    expect(entity<Project>('koine')).toMatchObject({ repo: { owner: 'casxi-lab', name: 'koine' } });
    expect(entity<Project>('koine')?.repo).not.toHaveProperty('visibility');
    expect(entity<Project>('build')).toMatchObject({ role: '协调仓库', src: { path: 'docs/governance/metadata.md' }, repo: { owner: 'casxi-lab', name: 'koine' } });
  });
});
