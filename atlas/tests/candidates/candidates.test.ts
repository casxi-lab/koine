// The candidates command (candidates/main.ts, `npm run candidates`): the backfill values of the four
// document kinds' front matter (kind, date, baseline, codes) and of the 承接任务 column, read from an
// existing bundle; text or --json (shared/candidates.ts); exit codes 0, 1 (--page not a current
// stage status page), 2 (usage, no bundle) and 3 (any other failure); the same output on every run.
//
// Inputs: a bundle built here and written to a temporary directory, with the rules pages
// tests/fixtures/lib/metadata.md (koine's docs/governance/metadata.md beside atlas/) and tests/fixtures/lib/documents.md (koine
// 0efdaeba) as its texts; invented repositories (tests/lib/temp-repo.ts) as the checkouts.

import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Core, Entity } from '../../shared/model.ts';
import type { Candidates } from '../../shared/candidates.ts';
import { candidates, headingAnchors, leadLines, proseLines, type CandidatesRun } from '../../candidates/main.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TSX = join(ROOT, 'node_modules', '.bin', 'tsx');
const METADATA = readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8');
const DOCUMENTS = readFileSync(new URL('../fixtures/lib/documents.md', import.meta.url), 'utf8');
const HEAD = '0123456789abcdef0123456789abcdef01234567';

/** Run a program; resolves with its exit code and output (never rejects on a non-zero exit). */
function exec(file: string, args: string[], env: NodeJS.ProcessEnv): Promise<CandidatesRun> {
  return new Promise(done => {
    execFile(file, args, { cwd: ROOT, encoding: 'utf8', env }, (error, stdout, stderr) => {
      done({ code: error ? (typeof error.code === 'number' ? error.code : -1) : 0, stdout, stderr });
    });
  });
}

const tmp = tempDir('candidates');
afterAll(() => tmp.remove());

/** Commits of the invented checkouts, filled in beforeAll. */
const sha: Record<'build' | 'krepi' | 'kalyx' | 'shared' | 'shared2', string> = { build: '', krepi: '', kalyx: '', shared: '', shared2: '' };
const short = (s: string) => s.slice(0, 7);
let repos: string;

// ------------------------------------------------------------------------------------------------
// The bundle

interface DocSpec { path: string; category?: string; lifecycle?: string; kind?: 'doc' | 'record'; text: string }

const docEntity = (d: DocSpec, shard: string): Entity => ({
  id: d.path.replace(/^archive\//, ''), kind: d.kind ?? 'doc', title: d.path, path: d.path, docKind: 'other',
  ...(d.category ? { category: d.category } : {}), ...(d.lifecycle ? { lifecycle: d.lifecycle } : {}),
  headings: [], bytes: d.text.length, contentShard: shard,
} as unknown as Entity);

/** What a variant bundle leaves out of the rules pages. */
interface Variant { noRepoKeys?: boolean; noDocumentsPage?: boolean }

/** The research and other documents of the bundle (texts use the checkouts' commits). */
function documents(variant: Variant = {}): DocSpec[] {
  const ap = [
    '# krepi 目标域 AP：应用平台服务',
    '',
    '整理日期：2026-11-16（America/Los_Angeles）。本文展开 AP 域。',
    '',
    `本文所据的 casxi-build 快照是 main@\`${short(sha.build)}\`，krepi 快照 main@\`${short(sha.krepi)}\`；`,
    `引文 \`krepi@${short(sha.krepi)}:docs/a.md\` 不进 baseline，casxi-build 快照 main@\`${short(sha.build)}\` 再写一次。`,
    '',
    '## AP01 应用登记',
    '',
    '### AP02 应用沙箱',
    '',
    '#### AP03 不是代码小节（四级标题）',
    '',
    '```',
    '## AP04 围栏中的标题不算',
    '```',
    '',
  ].join('\n');
  const bad = [
    '---',
    'kind: research',
    '---',
    '# krepi 目标域 X：横切',
    '',
    '本文没有日期行。',
    '',
    `快照 main@\`${short(sha.krepi)}\`；kalyx 写 main@\`fedcba98\` 不是同一个；`,
    `kalyx 快照 main@${short(sha.kalyx)}，krepi 快照 main@${short(sha.kalyx)}，kosmo 快照 main@\`${short(sha.shared)}\`。`,
    `另一行 krepi 快照 main@\`${short(sha.shared2)}\`，再写一次 main@\`${short(sha.shared)}\`。`,
    '',
    '## XC01 横切一',
    '',
    '## XC01 横切一',
    '',
    '## AP09 别组的代码',
    '',
    '## XC02 横切二',
    '',
    '## XC03 横切三',
    '',
  ].join('\n');
  // Without the repository key table (its header is not T27's columns any more).
  const metadata = variant.noRepoKeys ? METADATA.replace('| 仓库键 | 仓库 | 用于 |', '| 仓库的键 | 仓库 | 用于 |') : METADATA;
  return [
    { path: 'docs/governance/metadata.md', category: 'governance', lifecycle: 'active', text: metadata },
    ...(variant.noDocumentsPage ? [] : [{ path: 'docs/governance/documents.md', category: 'governance', lifecycle: 'active', text: DOCUMENTS }]),
    { path: 'docs/architecture/overview.md', category: 'architecture', lifecycle: 'active', text: '# 总体架构\n\n日期：2026-11-01\n' },
    { path: 'docs/product/capabilities.md', category: 'product', lifecycle: 'legacy', text: '# 能力目录\n' },
    { path: 'docs/research/krepi-target/ap-application.md', category: 'research', lifecycle: 'reference', text: ap },
    { path: 'docs/research/krepi-target/xc-cross.md', category: 'research', lifecycle: 'reference', text: bad },
    { path: 'docs/research/krepi-target/b-empty.md', category: 'research', lifecycle: 'reference', text: '# 空\n\n- 研究日期：2026-11-02\n\n## 说明\n' },
    { path: 'docs/research/cas-target/a-functions.md', category: 'research', lifecycle: 'reference', text: `# A\n\n- 研究日期：2026-10-13\n- 实现现状依据 \`casxi-cas\` 的 main@\`${short(sha.build)}\`\n\n## A1 初等函数\n\n## A2 特殊函数\n` },
    { path: 'docs/research/krepi-target-foundations.md', category: 'research', lifecycle: 'reference', text: `\n\n# 共用约定\n\n\n整理日期：2026-11-16\n\nkoine 快照 main@\`${short(sha.build)}\`。\n\n## AP01 不是域文档\n` },
    { path: 'docs/research/topic.md', category: 'research', lifecycle: 'reference', text: '# 专题\n\n```\n整理日期：2026-01-01\n```\n日期 2026-11-03\n整理日期：2026-11-05\n\n## 正文\n\n整理日期：2026-11-04\n' },
    { path: 'docs/research/notitle.md', category: 'research', lifecycle: 'reference', text: '没有标题\n' },
    { path: 'docs/research/kyto-target/frozen.md', category: 'research', lifecycle: 'frozen', text: '# 冻结\n\n整理日期：2026-11-05\n' },
    { path: 'archive/docs/research/old.md', category: 'research', lifecycle: 'archived', text: '# 归档\n\n整理日期：2026-11-06\n' },
    { path: 'docs/governance/no-category.md', text: '# 没有类别\n' },
    { path: 'progress/history/koine/2026-11-20-x-start.md', kind: 'record', category: 'record', lifecycle: 'reference', text: '# 记录\n' },
    {
      path: 'plans/krepi-target-codes.md', category: 'plan', lifecycle: 'active', text: [
        '# krepi 目标全集的代码目录', '', '## 代码目录', '',
        '| 代码 | 名称 |', '| --- | --- |',
        '| [AP01](../docs/research/krepi-target/ap-application.md#ap01-应用登记) | 应用登记 |',
        '| [AP02](../docs/research/krepi-target/ap-application.md#ap02-应用沙箱) | 应用沙箱 |',
        '| [XC01](../docs/research/krepi-target/xc-cross.md#xc01-横切一) | 横切一 |',
        '| [XC02](../docs/research/krepi-target/xc-cross.md#xc02-横切三) | 横切二 |',
        '| [XC04](../docs/research/krepi-target/xc-cross.md#xc04-横切四) | 横切四 |',
        '| [XC03](<../docs/research/krepi-target/xc-cross.md#xc03-横切三>) | 横切三 |',
        '| [XC03](../docs/research/krepi-target/xc-cross.md#xc03-横切三) | 横切三，又一行 |',
        '', '## 附录', '', '| [XC05](../docs/research/krepi-target/xc-cross.md#xc05) | 节外的行不算 |', '',
      ].join('\n'),
    },
  ];
}

const KOINE_PAGE = 'progress/projects/koine-0.1.md';
const KREPI_PAGE = 'progress/projects/krepi-0.1.md';

/** The koine page: a register with the 承接任务 column (rows on lines 7–9 and 15). */
const koinePage = [
  '# koine 0.1 阶段状态', '', '## 发现登记', '',
  '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| DD-10 | 2026-11-17 | OPEN | — | 一 | `koine/0.1/A02/T00` 承接 | `koine/0.1/A02/T00` |',
  '| DD-11 | 2026-11-17 | OPEN | — | 二 | 不改，交负责人决定 | `koine/0.1/A02/T00` |',
  '| DD-12 | 2026-11-17 | OPEN | — | 三 | `koine/0.1/A02/T00` 承接 | koine/0.1/A02/T00 |',
  '', '### 已处置', '',
  '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| DD-09 | 2026-11-17 | RESOLVED | — | 四 | 写明不属于本版 | — |',
  '',
].join('\n');

const finding = (id: string, page: string, line: number, owner: string, extra: Record<string, unknown> = {}): Entity => ({
  id, kind: 'finding', title: id, number: id, project: page.includes('koine') ? 'koine' : 'krepi', text: '', owner, state: 'open',
  stateSource: 'column', ownerTasks: [], present: true, src: { repo: 'casxi-build', path: page, sha: HEAD, line }, ...extra,
} as unknown as Entity);

const task = (id: string, extra: Record<string, unknown> = {}): Entity => ({ id, kind: 'task', title: id, work: 'PLANNED', ...extra } as unknown as Entity);

/** Write the bundle to `<dir>/data` (core.json and one shard per document); returns the data directory. */
function writeBundle(dir: string, variant: Variant = {}): string {
  const data = join(dir, 'data');
  mkdirSync(join(data, 'docs'), { recursive: true });
  const docs = documents(variant);
  docs.push({ path: KOINE_PAGE, category: 'status', lifecycle: 'active', text: koinePage });
  docs.push({ path: KREPI_PAGE, category: 'status', lifecycle: 'active', text: '# krepi 0.1 阶段状态\n' });
  docs.push({ path: 'progress/projects/kalyx-0.1.md', category: 'status', lifecycle: 'active', text: '# kalyx 0.1\n' });
  const shard: Record<string, string> = {};
  const entities: Entity[] = [];
  for (const d of docs) {
    const e = docEntity(d, 'docs-0');
    shard[e.id] = d.text;
    entities.push(e);
  }
  entities.push(
    { id: 'krepi', kind: 'project', title: 'krepi', project: 'krepi', currentVersion: 'krepi@0.1', versions: ['krepi@0.1'] } as unknown as Entity,
    { id: 'koine', kind: 'project', title: 'koine', project: 'koine', currentVersion: 'koine@0.1', versions: ['koine@0.1'] } as unknown as Entity,
    { id: 'kalyx', kind: 'project', title: 'kalyx', project: 'kalyx', currentVersion: 'kalyx@0.2', versions: ['kalyx@0.1', 'kalyx@0.2'] } as unknown as Entity,
    { id: 'cas', kind: 'project', title: 'cas', project: 'cas', versions: [] } as unknown as Entity,
    { id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', statusPage: KREPI_PAGE, assigneeColumn: false } as unknown as Entity,
    { id: 'koine@0.1', kind: 'version', title: 'koine 0.1', project: 'koine', statusPage: KOINE_PAGE, assigneeColumn: true } as unknown as Entity,
    { id: 'kalyx@0.1', kind: 'version', title: 'kalyx 0.1', project: 'kalyx', statusPage: 'progress/projects/kalyx-0.1.md' } as unknown as Entity,
    // kalyx 0.2 has no status page in this bundle: the project has no current stage status page.
    { id: 'kalyx@0.2', kind: 'version', title: 'kalyx 0.2', project: 'kalyx' } as unknown as Entity,
    task('krepi/0.1/F02/T00'), task('krepi/0.1/F02/T01'), task('krepi/0.1/F03/T07'), task('koine/0.1/A02/T00'),
    // A task of the archived cas 0.5: defined, but not one the 承接任务 column can name.
    task('cas/0.5/F00/T00', { work: 'COMPLETE' }),
    task('krepi/0.1/F01/T09', { work: 'CANCELLED', cancelled: { day: '2026-11-10' } }),
    { id: 'krepi/0.1/F02', kind: 'milestone', title: 'F02' } as unknown as Entity,
    // krepi: no column; the rows in the order of their lines, the 已处置 table after the main table.
    finding('KD-03', KREPI_PAGE, 30, '`krepi/0.1/F02/T00` 开工时纳入或拒绝'),
    finding('KD-01', KREPI_PAGE, 10, '`krepi/0.1/F02/T00` 开工时拒绝；改由下一个改动该页的任务处理'),
    finding('KD-02', KREPI_PAGE, 11, '宜在 main 上处理，例如已由 `krepi/0.1/F03/T07` 条目承接的豁免目标'),
    finding('KD-04', KREPI_PAGE, 12, '`krepi/0.1/F02` 的某个任务'),
    finding('KD-05', KREPI_PAGE, 13, '`krepi/0.1/F02/T00` 或 `krepi/0.1/F02/T01` 开工时纳入'),
    finding('KD-06', KREPI_PAGE, 14, '`krepi/0.1/F09/T00` 开工时纳入'),
    finding('KD-07', KREPI_PAGE, 15, '`krepi/0.1/F01/T09` 开工时纳入'),
    finding('KD-08', KREPI_PAGE, 16, '是否改写交负责人决定'),
    finding('KD-09', KREPI_PAGE, 17, '已处置：随 [记录](../history/x.md) 改写'),
    finding('KD-12', KREPI_PAGE, 19, '`krepi/0.1/F02/T00` 是否改写交负责人决定'),
    finding('KD-13', KREPI_PAGE, 20, '`krepi/0.1/F02/T00`–`T01` 开工时纳入'),
    finding('KD-14', KREPI_PAGE, 21, '`cas/0.5/F00/T00` 开工时纳入'),
    finding('KD-15', KREPI_PAGE, 22, '`krepi/0.1/F02/T00` 开工时纳入；它关闭之前仍未纳入的，改由同一里程碑中下一个开工、并且会改动这一页的发现登记与下一步两处的任务纳入，现在看是 `krepi/0.1/F02/T01` 纳入'),
    finding('KD-10', KREPI_PAGE, 40, '`krepi/0.1/F02/T01` 开工时纳入', { resolvedTable: true, state: 'resolved' }),
    finding('KD-11', KREPI_PAGE, 18, '`krepi/0.1/F02/T00` 开工时纳入', { present: false }),
    // koine: the column, rows on the lines of koinePage.
    finding('DD-10', KOINE_PAGE, 7, '`koine/0.1/A02/T00` 承接', { assignees: ['koine/0.1/A02/T00'], ownerTasks: ['koine/0.1/A02/T00'] }),
    finding('DD-11', KOINE_PAGE, 8, '不改，交负责人决定', { assignees: ['koine/0.1/A02/T00'], ownerTasks: ['koine/0.1/A02/T00'] }),
    finding('DD-12', KOINE_PAGE, 9, '`koine/0.1/A02/T00` 承接', { assignees: [] }),
    finding('DD-09', KOINE_PAGE, 15, '写明不属于本版', { assignees: [], resolvedTable: true, state: 'resolved' }),
  );
  const core: Core = {
    schema: 1, generatedAt: '2026-11-21T00:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: HEAD, ref: 'worktree', url: 'https://github.com/casxi-lab/koine' }],
    entities, edges: [], diagnostics: [],
  };
  writeFileSync(join(data, 'core.json'), JSON.stringify(core));
  writeFileSync(join(data, 'docs', 'docs-0.json'), JSON.stringify(shard));
  return data;
}

let data: string;
const env = () => ({ CASXI_REPOS: repos });
const run = (...argv: string[]) => candidates([...argv, '--data', data], env());
async function json(...argv: string[]): Promise<Candidates> {
  const r = await run(...argv, '--json');
  expect(r.stderr).toBe('');
  expect(r.code).toBe(0);
  return JSON.parse(r.stdout) as Candidates;
}

beforeAll(() => {
  repos = join(tmp.dir, 'repos');
  initRepo(join(repos, 'casxi-build'), 'https://github.com/casxi-lab/koine.git');
  sha.build = commitFiles(join(repos, 'casxi-build'), { 'README.md': 'koine\n' }, 'koine');
  initRepo(join(repos, 'krepi'), 'https://github.com/casxi-lab/krepi.git');
  sha.krepi = commitFiles(join(repos, 'krepi'), { 'README.md': 'krepi\n' }, 'krepi');
  initRepo(join(repos, 'kalyx'), 'https://github.com/casxi-lab/kalyx.git');
  sha.kalyx = commitFiles(join(repos, 'kalyx'), { 'README.md': 'kalyx\n' }, 'kalyx');
  // One commit in two checkouts: a root commit on another branch of krepi, which kosmo clones alone.
  git(join(repos, 'krepi'), 'checkout', '--quiet', '--orphan', 'shared');
  sha.shared = commitFiles(join(repos, 'krepi'), { 'b.md': 'b\n' }, 'shared');
  sha.shared2 = commitFiles(join(repos, 'krepi'), { 'c.md': 'c\n' }, 'shared 2');
  git(join(repos, 'krepi'), 'checkout', '--quiet', 'main');
  git(repos, 'clone', '--quiet', '--no-local', '--single-branch', '--branch', 'shared', join(repos, 'krepi'), join(repos, 'kosmo'));
  data = writeBundle(join(tmp.dir, 'bundle'));
});

// ------------------------------------------------------------------------------------------------

describe('reading a document as check_metadata.py does', () => {
  it('blanks the front matter and fenced code, and keeps line numbers', () => {
    expect(proseLines(['---', 'kind: research', '---', '# t', '```', '## x', '````', 'a', '~~~', 'b', '~~~', 'c'])).toEqual(
      ['', '', '', '# t', '', '', '', 'a', '', '', '', 'c']);
    // A fence closes only with the same character, at least as long, with nothing after it.
    expect(proseLines(['````', '```', '~~~~', '```` x', 'in', '````', 'out'])).toEqual(['', '', '', '', '', '', 'out']);
    // No closing --- : no front matter.
    expect(proseLines(['---', 'a'])).toEqual(['---', 'a']);
  });

  it('takes the lead between the first title and the first level-2 heading', () => {
    expect(leadLines(['x', '# t', '', 'a', '### b', '## c', 'd'])).toEqual([
      { line: 3, text: '' }, { line: 4, text: 'a' }, { line: 5, text: '### b' }]);
    expect(leadLines(['no title'])).toEqual([]);
  });

  it('makes anchors as check-docs.py does', () => {
    const a = headingAnchors(['## AP01 应用登记', '## AP01 应用登记', '### [链接](x.md) 与 <b>标签</b>：甲、乙', '#### A–B (c) d_e', 'x', '#没有空格']);
    expect([...a]).toEqual([[1, 'ap01-应用登记'], [2, 'ap01-应用登记-1'], [3, '链接-与-标签甲乙'], [4, 'ab-c-d_e']]);
    // GitHub's anchors, as scripts/heading_anchors.py makes them: circled digits are dropped, text in angle brackets
    // that is no tag stays, code spans keep their content, and a repeat skips an anchor already used.
    const b = headingAnchors(['## ① 项表示', '## a', '## a', '## a-1', '# CAS-<主题>-<序号>：<标题>', '## `Vec<T>` 与 [x](y.md)']);
    expect([...b]).toEqual([[1, '-项表示'], [2, 'a'], [3, 'a-1'], [4, 'a-1-1'], [5, 'cas-主题-序号标题'], [6, 'vect-与-x']]);
  });
});

describe('four-kinds', () => {
  it('gives kind, date, baseline and codes, by path, as text', async () => {
    const r = await run('four-kinds');
    expect(r.stderr).toBe('');
    expect(r.code).toBe(0);
    const lines = r.stdout.split('\n');
    expect(lines[0]).toBe('target\tfield\tcandidate\tbasis');
    expect(lines.at(-1)).toBe('');
    const rows = lines.slice(1, -1).map(l => l.split('\t'));
    expect(rows.every(c => c.length === 4)).toBe(true);
    // Frozen, archived, uncategorised and non-four-kind documents are left out.
    expect([...new Set(rows.map(c => c[0]))]).toEqual([
      'docs/architecture/overview.md', 'docs/governance/documents.md', 'docs/governance/metadata.md', 'docs/product/capabilities.md',
      'docs/research/cas-target/a-functions.md', 'docs/research/krepi-target-foundations.md', 'docs/research/krepi-target/ap-application.md',
      'docs/research/krepi-target/b-empty.md', 'docs/research/krepi-target/xc-cross.md', 'docs/research/notitle.md', 'docs/research/topic.md',
    ]);
    const get = (target: string, field: string) => rows.find(c => c[0] === target && c[1] === field)?.slice(2);
    expect(get('docs/architecture/overview.md', 'kind')).toEqual(['architecture', 'category table row architecture, path rule docs/architecture/*.md']);
    // Only research gets date (an architecture page's date line is not read).
    expect(get('docs/architecture/overview.md', 'date')).toBeUndefined();
    expect(get('docs/product/capabilities.md', 'kind')![0]).toBe('product');
    expect(get('docs/research/krepi-target/ap-application.md', 'kind')).toEqual(['research', 'category table row research, path rule docs/research/*/*.md']);
    expect(get('docs/research/topic.md', 'kind')).toEqual(['research', 'category table row research, path rule docs/research/*.md']);
  });

  it('reads the date line, else needs the owner', async () => {
    const c = await json('four-kinds');
    const date = (t: string) => c.rows.find(r => r.target === t && r.field === 'date');
    expect(date('docs/research/krepi-target/ap-application.md')).toEqual({
      target: 'docs/research/krepi-target/ap-application.md', field: 'date', candidate: '2026-11-16', status: 'mechanical',
      path: 'docs/research/krepi-target/ap-application.md', line: 3, basis: 'date line 3: "整理日期：2026-11-16"',
    });
    expect(date('docs/research/cas-target/a-functions.md')).toMatchObject({ candidate: '2026-10-13', basis: 'date line 3: "- 研究日期：2026-10-13"' });
    // Blank lines before the title and after it are skipped.
    expect(date('docs/research/krepi-target-foundations.md')).toMatchObject({ candidate: '2026-11-16', line: 6 });
    // The front matter is blank lines; the first non-empty line of the lead is not a date line.
    expect(date('docs/research/krepi-target/xc-cross.md')).toMatchObject({
      candidate: '?', status: 'needs-owner', line: 6,
      basis: 'the lead\'s first line 6 is not a date line: "本文没有日期行。"; research without a date line still writes date (metadata.md)',
    });
    // A date line in a fence is not one; nor is one without the full-width colon, one after the first non-empty line,
    // or one after the first ## heading.
    expect(date('docs/research/topic.md')).toMatchObject({ candidate: '?', line: 6 });
    expect(date('docs/research/notitle.md')).toMatchObject({
      candidate: '?', basis: 'no lead (no title, or nothing before the first ## heading); research without a date line still writes date (metadata.md)',
    });
    expect(date('docs/research/notitle.md')!.line).toBeUndefined();
  });

  it('gives the snapshot commits under the repository the line names and only that checkout has', async () => {
    const c = await json('four-kinds');
    const baseline = (t: string) => c.rows.find(r => r.target === t && r.field === 'baseline');
    const [b, k, l, s, s2] = [short(sha.build), short(sha.krepi), short(sha.kalyx), short(sha.shared), short(sha.shared2)];
    expect(baseline('docs/research/krepi-target/ap-application.md')).toEqual({
      target: 'docs/research/krepi-target/ap-application.md', field: 'baseline', candidate: `[casxi-build@${b}, krepi@${k}]`,
      status: 'mechanical', path: 'docs/research/krepi-target/ap-application.md', line: 5,
      basis: `snapshot commits of the lead: ${b} line 5 casxi-build, ${k} line 5 krepi; the repository is the key nearest before the commit on its line and the only checkout that has it; 1 quotation repo@commit:path left out`,
    });
    expect(baseline('docs/research/krepi-target/xc-cross.md')).toMatchObject({
      candidate: `[?@${k}, ?@fedcba98, kalyx@${l}, ?@${s}, ?@${s2}]`, status: 'needs-owner', line: 8,
      basis: `snapshot commits of the lead: ${k} line 8 ? (no repository key before it on line 8), `
        + `fedcba98 line 8 ? (line 8 names kalyx; checkouts that have it: none), ${l} line 9 kalyx, `
        + `${s} line 9 ? (line 9 names kosmo; checkouts that have it: krepi, kosmo), `
        // The key's checkout has it, but so does another: not the only one.
        + `${s2} line 10 ? (line 10 names krepi; checkouts that have it: krepi, kosmo); `
        + 'the repository is the key nearest before the commit on its line and the only checkout that has it',
    });
    // koine is the koine checkout (the renamed casxi-build).
    expect(baseline('docs/research/krepi-target-foundations.md')).toMatchObject({ candidate: `[koine@${b}]`, status: 'mechanical', line: 8 });
    // casxi-cas has no checkout here, and the commit is koine's.
    expect(baseline('docs/research/cas-target/a-functions.md')).toMatchObject({ candidate: `[?@${b}]`, status: 'needs-owner' });
    expect(baseline('docs/research/cas-target/a-functions.md')!.basis).toContain('line 4 names casxi-cas; checkouts that have it: casxi-build');
    // No commit in the lead: no baseline row.
    expect(baseline('docs/research/krepi-target/b-empty.md')).toBeUndefined();
  });

  it('writes ?@ without the repository key table, and reads kind from the bundle without documents.md', async () => {
    const other = writeBundle(join(tmp.dir, 'variant'), { noRepoKeys: true, noDocumentsPage: true });
    const r = await candidates(['four-kinds', '--json', '--data', other], env());
    expect([r.code, r.stderr]).toEqual([0, '']);
    const c = JSON.parse(r.stdout) as Candidates;
    const row = (t: string, field: string) => c.rows.find(x => x.target === t && x.field === field);
    const [b, k] = [short(sha.build), short(sha.krepi)];
    expect(row('docs/research/krepi-target/ap-application.md', 'baseline')).toMatchObject({
      candidate: `[?@${b}, ?@${k}]`, status: 'needs-owner',
      basis: `snapshot commits of the lead: ${b} line 5 ? (metadata.md names no repository keys), ${k} line 5 ? (metadata.md names no repository keys); `
        + 'the repository is the key nearest before the commit on its line and the only checkout that has it; 1 quotation repo@commit:path left out',
    });
    expect(row('docs/research/krepi-target/ap-application.md', 'kind')).toEqual({
      target: 'docs/research/krepi-target/ap-application.md', field: 'kind', candidate: 'research', status: 'mechanical',
      path: 'docs/governance/documents.md', basis: 'category research of the bundle',
    });
    expect(row('docs/governance/documents.md', 'kind')).toBeUndefined();
  });

  it('gives the codes of a domain document, checked against the code table', async () => {
    const c = await json('four-kinds');
    const codes = (t: string) => c.rows.find(r => r.target === t && r.field === 'codes');
    expect(codes('docs/research/krepi-target/ap-application.md')).toEqual({
      target: 'docs/research/krepi-target/ap-application.md', field: 'codes', candidate: '[AP01, AP02]', status: 'mechanical',
      path: 'docs/research/krepi-target/ap-application.md', line: 8,
      basis: '2 code sections, lines 8–10; plans/krepi-target-codes.md rows 7–8 link each to its section',
    });
    expect(codes('docs/research/cas-target/a-functions.md')).toMatchObject({
      candidate: '[A1, A2]', status: 'mechanical',
      basis: '2 code sections, lines 6–8; docs/research/cas-target/ has no code table, so codes are read from the body only (metadata.md)',
    });
    expect(codes('docs/research/krepi-target/b-empty.md')).toMatchObject({ candidate: '?', status: 'needs-owner', basis: 'no code section' });
    expect(codes('docs/research/krepi-target/xc-cross.md')).toMatchObject({
      candidate: '?', status: 'needs-owner', line: 12,
      basis: [
        'code section XC01 twice (lines 12, 14)',
        'AP09 (line 16) is not a code of the domain XC',
        // A code has krepi's shape (the project key table, DD-149). The second XC01 section has the anchor xc01-横切一-1, so the table's link is not to it.
        'plans/krepi-target-codes.md:9 links XC01 to docs/research/krepi-target/xc-cross.md#xc01-横切一, not to its section here (#xc01-横切一-1)',
        'AP09 is not in the code table plans/krepi-target-codes.md',
        'plans/krepi-target-codes.md:10 links XC02 to docs/research/krepi-target/xc-cross.md#xc02-横切三, not to its section here (#xc02-横切二)',
        'the code table lists XC03 2 times (plans/krepi-target-codes.md:12, plans/krepi-target-codes.md:13)',
        'plans/krepi-target-codes.md:11 links XC04 to this document, which has no such section',
      ].join('; '),
    });
    // Not a domain document: no codes row.
    expect(codes('docs/research/krepi-target-foundations.md')).toBeUndefined();
    expect(codes('docs/research/topic.md')).toBeUndefined();
  });
});

describe('assignees', () => {
  it('reads 建议归属 on a page without the column', async () => {
    const c = await json('assignees', '--page', KREPI_PAGE);
    expect(c.page).toBe(KREPI_PAGE);
    expect(c.rows.map(r => [r.target, r.candidate, r.status])).toEqual([
      ['KD-01', '—', 'mechanical'], ['KD-02', '—', 'mechanical'], ['KD-04', '?', 'needs-owner'], ['KD-05', '?', 'needs-owner'],
      ['KD-06', '?', 'needs-owner'], ['KD-07', '?', 'needs-owner'], ['KD-08', '—', 'mechanical'], ['KD-09', '—', 'mechanical'],
      ['KD-12', '`krepi/0.1/F02/T00`', 'mechanical'], ['KD-13', '?', 'needs-owner'], ['KD-14', '?', 'needs-owner'], ['KD-15', '?', 'needs-owner'],
      ['KD-03', '`krepi/0.1/F02/T00`', 'mechanical'], ['KD-10', '`krepi/0.1/F02/T01`', 'mechanical'],
    ]);
    const basis = Object.fromEntries(c.rows.map(r => [r.target, r.basis]));
    expect(basis['KD-01']).toBe('建议归属 names krepi/0.1/F02/T00 only to say it did not take it: "krepi/0.1/F02/T00 开工时拒绝；改由下一个改动该页的任务处理"');
    expect(basis['KD-02']).toBe('建议归属 names krepi/0.1/F03/T07 only in an example: "宜在 main 上处理，例如已由 krepi/0.1/F03/T07 条目承接的豁免目标"');
    expect(basis['KD-03']).toBe('建议归属 names krepi/0.1/F02/T00: "krepi/0.1/F02/T00 开工时纳入或拒绝"');
    expect(basis['KD-04']).toBe('建议归属 names krepi/0.1/F02, which is not a task: "krepi/0.1/F02 的某个任务"');
    expect(basis['KD-05']).toBe('建议归属 names 2 tasks, krepi/0.1/F02/T00, krepi/0.1/F02/T01: which of them handle it is judged row by row (ADR-0056 复核条件): '
      + '"krepi/0.1/F02/T00 或 krepi/0.1/F02/T01 开工时纳入"');
    expect(basis['KD-06']).toBe('建议归属 names krepi/0.1/F09/T00, which no stage plan defines (or it is cancelled): "krepi/0.1/F09/T00 开工时纳入"');
    expect(basis['KD-07']).toMatch(/^建议归属 names krepi\/0\.1\/F01\/T09, which no stage plan defines \(or it is cancelled\)/);
    expect(basis['KD-08']).toBe('建议归属 names no task and leaves it to the owner: "是否改写交负责人决定"');
    expect(basis['KD-09']).toBe('建议归属 names no task: "已处置：随 [记录] 改写"');
    // A task named and the decision left to the owner as well: the reading names the task.
    expect(basis['KD-12']).toBe('建议归属 names krepi/0.1/F02/T00: "krepi/0.1/F02/T00 是否改写交负责人决定"');
    // A range is the tasks in it; only the first is written out, so the quotation is around it.
    expect(basis['KD-13']).toBe('建议归属 names 2 tasks, krepi/0.1/F02/T00, krepi/0.1/F02/T01: which of them handle it is judged row by row (ADR-0056 复核条件): '
      + '"krepi/0.1/F02/T00–T01 开工时纳入"');
    expect(basis['KD-14']).toBe('建议归属 names cas/0.5/F00/T00, which the 承接任务 column cannot name: "cas/0.5/F00/T00 开工时纳入"');
    // Tasks far apart: the quotation runs from before the first to after the last, uncut.
    expect(basis['KD-15']).toBe('建议归属 names 2 tasks, krepi/0.1/F02/T00, krepi/0.1/F02/T01: which of them handle it is judged row by row (ADR-0056 复核条件): '
      + '"krepi/0.1/F02/T00 开工时纳入；它关闭之前仍未纳入的，改由同一里程碑中下一个开工、并且会改动这一页的发现登记与下一步两处的任务纳入，现在看是 krepi/0.1/F02/T01 纳入"');
    expect(c.rows.every(r => r.path === KREPI_PAGE && r.written === undefined)).toBe(true);
    expect(c.rows.find(r => r.target === 'KD-10')!.line).toBe(40);
  });

  it('compares the cell as written on a page with the column', async () => {
    const c = await json('assignees', '--page', `./${KOINE_PAGE}`);
    expect(c.page).toBe(KOINE_PAGE);
    expect(c.rows.map(r => [r.target, r.written, r.candidate, r.status])).toEqual([
      ['DD-10', '`koine/0.1/A02/T00`', '`koine/0.1/A02/T00`', 'matches'],
      ['DD-11', '`koine/0.1/A02/T00`', '—', 'differs'],
      ['DD-12', 'koine/0.1/A02/T00', '`koine/0.1/A02/T00`', 'differs'],
      ['DD-09', '—', '—', 'matches'],
    ]);
    expect(c.rows[0].basis).toBe('column as written; 建议归属 names koine/0.1/A02/T00: "koine/0.1/A02/T00 承接"');
    expect(c.rows[1].basis).toBe('column `koine/0.1/A02/T00`, not as 建议归属 gives; 建议归属 names no task and leaves it to the owner: "不改，交负责人决定"');
  });

  it('gives every current stage status page, by path, without --page', async () => {
    const c = await json('assignees');
    expect(c.page).toBeUndefined();
    expect([...new Set(c.rows.map(r => r.path))]).toEqual([KOINE_PAGE, KREPI_PAGE]);
    expect(c.rows).toHaveLength(18);
  });
});

describe('output, exit codes and runs', () => {
  it('writes the JSON of shared/candidates.ts with the repositories\' heads', async () => {
    const c = await json('four-kinds');
    expect(c.kind).toBe('four-kinds');
    expect(c.repos).toEqual([{ key: 'casxi-build', head: HEAD }]);
    expect(new Set(c.rows.map(r => r.status))).toEqual(new Set(['mechanical', 'needs-owner']));
    expect(c.rows.filter(r => r.status === 'needs-owner').every(r => r.candidate.includes('?'))).toBe(true);
    expect(c.rows.filter(r => r.status === 'mechanical').every(r => !r.candidate.includes('?'))).toBe(true);
    const a = await json('assignees');
    expect(new Set(a.rows.map(r => r.status))).toEqual(new Set(['mechanical', 'needs-owner', 'matches', 'differs']));
  });

  it('exits 1 when --page is not a current stage status page', async () => {
    for (const page of ['progress/projects/kalyx-0.1.md', 'plans/koine.md']) {
      const r = await run('assignees', '--page', page);
      expect(r.code).toBe(1);
      expect(r.stdout).toBe('');
      expect(r.stderr).toBe(`not a current stage status page: ${page} (pages: ${KOINE_PAGE}, ${KREPI_PAGE})\n`);
    }
  });

  it('exits 2 on a usage error or without a bundle', async () => {
    for (const [argv, why] of [
      [[], /^missing command\n/], [['five-kinds'], /^unknown command five-kinds/], [['four-kinds', 'x'], /^four-kinds: unexpected argument x/],
      [['four-kinds', '--page', KREPI_PAGE], /^--page is an option of assignees, not of four-kinds/], [['assignees', '--level', 'info'], /Unknown option '--level'/],
      [['assignees', '--page'], /--page/],
    ] as [string[], RegExp][]) {
      const r = await candidates(argv, env());
      expect(r.code).toBe(2);
      expect(r.stdout).toBe('');
      expect(r.stderr).toMatch(why);
      expect(r.stderr).toContain('usage: npm run candidates --');
    }
    const missing = await candidates(['four-kinds', '--data', join(tmp.dir, 'none', 'data')], env());
    expect([missing.code, missing.stdout]).toEqual([2, '']);
    expect(missing.stderr).toMatch(/^no bundle in .*core\.json is missing; run npm run sync\n$/);
    const broken = join(tmp.dir, 'broken', 'data');
    mkdirSync(broken, { recursive: true });
    writeFileSync(join(broken, 'core.json'), JSON.stringify({ schema: 1, repos: [], edges: [], diagnostics: [], entities: [docEntity({ path: 'docs/research/x.md', category: 'research', lifecycle: 'reference', text: '' }, 'gone')] }));
    const shardless = await candidates(['four-kinds', '--data', broken], env());
    expect([shardless.code, shardless.stdout]).toEqual([2, '']);
    expect(shardless.stderr).toMatch(/docs\/gone\.json is missing/);
  });

  it('exits 3 on any other failure, with the message and the stack trace (DD-96)', async () => {
    // A finding of a current stage status page without 建议归属 (Finding.owner), which assignees reads.
    const broken = writeBundle(join(tmp.dir, 'no-owner'));
    const core = JSON.parse(readFileSync(join(broken, 'core.json'), 'utf8')) as Core;
    for (const e of core.entities) if (e.id === 'DD-10') delete (e as { owner?: string }).owner;
    writeFileSync(join(broken, 'core.json'), JSON.stringify(core));
    const r = await candidates(['assignees', '--data', broken], env());
    expect(r.code).toBe(3);
    expect(r.stdout).toBe('');
    const [message, first, ...rest] = r.stderr.split('\n');
    expect(message).toMatch(/undefined/);
    expect(first).toBe(`TypeError: ${message}`);
    expect(rest[0]).toMatch(/^\s+at /);
    // From the entry point too: the exit status is 3, not Node's 1 for an exception.
    const e = await exec(TSX, ['candidates/main.ts', 'assignees', '--data', broken], { ...process.env, CASXI_REPOS: repos });
    expect([e.code, e.stdout, e.stderr.split('\n')[0]]).toEqual([3, '', message]);
  });

  it('writes the same bytes on every run, also as the entry point', async () => {
    const e = { ...process.env, CASXI_REPOS: repos };
    for (const kind of ['four-kinds', 'assignees']) {
      const first = await exec(TSX, ['candidates/main.ts', kind, '--data', data], e);
      const second = await exec(TSX, ['candidates/main.ts', kind, '--data', data], e);
      expect(first.code).toBe(0);
      expect(first.stderr).toBe('');
      expect(second).toEqual(first);
      expect(first.stdout).toBe((await run(kind)).stdout);
    }
    const usage = await exec(TSX, ['candidates/main.ts'], e);
    expect(usage.code).toBe(2);
  });
});
