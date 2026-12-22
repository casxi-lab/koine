// Files in casxi-build's archive directory (extractor/lib/archive.ts): a file moved from <p> to
// archive/<p> keeps the id and the path rules of <p>; its path, sources and links are where it is,
// and the move is not a change unless the content changed too. Synthetic inputs and fixtures only.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkRecordArtifacts, type ArtifactGit } from '../../extractor/artifacts.ts';
import { byOriginalPath, isArchiveMove, isPureArchiveMove, originalPath } from '../../extractor/lib/archive.ts';
import { parseCtx, Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import { ZERO_SHA, type GitChange, type GitCommit, type GitRepo } from '../../extractor/lib/git.ts';
import { parseMd } from '../../parse/md.ts';
import { parseAdr } from '../../extractor/sources/adrs.ts';
import { docHistory, docRefs, extractDocs, parseDoc } from '../../extractor/sources/docs.ts';
import { extractPlans, planPaths, type PlanVersion } from '../../extractor/sources/plans.ts';
import { attachRecordGit, parseRecord } from '../../extractor/sources/records.ts';
import { dedupeFindingActs } from '../../extractor/old-reading/records.ts';
import { recordPathInfo } from '../../extractor/lib/records.ts';
import { parseRecordHead } from '../../extractor/old-reading/timeline.ts';
import { extractStatus, pageMeta, targetId } from '../../extractor/sources/status.ts';
import { isTrackedPage, parseStatusSnapshot, replayHistory, type RecordHead, type ReplayIO } from '../../extractor/timeline.ts';
import type { Doc, ScopeItem } from '../../shared/model.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const ctx = parseCtx(SHA);
const plansFixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');

const REC = 'progress/history/system/2026-10-10-capability-transfers.md';
const AREC = `archive/${REC}`;

const blob = (n: number) => n.toString(16).padStart(40, 'b');
const sha = (n: number) => n.toString(16).padEnd(40, 'c');
function change(status: GitChange['status'], path: string, b: string, old?: { path: string; blob: string; score: number }): GitChange {
  return {
    status, path, blob: b, oldBlob: status === 'A' ? ZERO_SHA : old?.blob ?? b, mode: '100644', oldMode: status === 'A' ? '000000' : '100644',
    ...(old ? { oldPath: old.path, score: old.score } : {}),
  };
}
/** `<p>` → `archive/<p>` with the content unchanged, or changed to `edited`. */
const archiveMove = (p: string, b: string, edited?: string) => change('R', `archive/${p}`, edited ?? b, { path: p, blob: b, score: edited ? 96 : 100 });
function commitOf(n: number, iso: string, changes: GitChange[], pr?: number): GitCommit {
  return {
    sha: sha(n), parents: n > 1 ? [sha(n - 1)] : [], t: iso, ct: Date.parse(iso) / 1000, author: 'A', authorEmail: 'a@example.org',
    subject: pr ? `Merge pull request #${pr} from o/b${n}` : `docs: commit ${n}`, body: '', ...(pr ? { pr: { number: pr, owner: 'o', branch: `b${n}` } } : {}),
    changes,
  };
}

/** casxi-build at one commit holding `files` (path → text), read through a Snapshot. */
function buildAt(files: Record<string, string>, log: GitCommit[] = []): ExtractCtx {
  const blobs = new Map(Object.entries(files).map(([path, text], i) => [blob(i + 1), { path, text }]));
  const build = {
    key: 'casxi-build',
    lsTree: async () => [...blobs].map(([b, f]) => ({ path: f.path, blob: b, mode: '100644' })),
    readBlob: async (b: string) => blobs.get(b)?.text,
    firstParentLog: async () => log,
  } as unknown as GitRepo;
  const snap = new Snapshot(build, SHA);
  return { buildHead: SHA, build, repos: {}, infos: [], snap, src: (p, l, e, a) => snap.src(p, l, e, a) };
}

describe('archive paths', () => {
  it('map archive/<p> to <p>', () => {
    expect(originalPath(AREC)).toBe(REC);
    expect(originalPath('archive/plans/archive/cas-0.5.md')).toBe('plans/archive/cas-0.5.md');
    expect(originalPath('plans/archive/cas-0.5.md')).toBe('plans/archive/cas-0.5.md');
  });

  it('recognise a move between <p> and archive/<p> and whether the content stayed', () => {
    expect(isArchiveMove(archiveMove(REC, blob(1)))).toBe(true);
    expect(isPureArchiveMove(archiveMove(REC, blob(1)))).toBe(true);
    expect(isArchiveMove(archiveMove(REC, blob(1), blob(2)))).toBe(true);
    expect(isPureArchiveMove(archiveMove(REC, blob(1), blob(2)))).toBe(false);
    expect(isArchiveMove(change('R', REC, blob(1), { path: AREC, blob: blob(1), score: 100 }))).toBe(true);
    expect(isArchiveMove(change('R', 'plans/archive/cas-0.5.md', blob(1), { path: 'plans/cas-0.5.md', blob: blob(1), score: 100 }))).toBe(false);
    expect(isArchiveMove(change('A', AREC, blob(1)))).toBe(false);
  });

  it('order paths by original path, one per original path', () => {
    expect(byOriginalPath(['progress/history/x.md', AREC, 'progress/history/cas/a.md'])).toEqual(['progress/history/cas/a.md', AREC, 'progress/history/x.md']);
    expect(byOriginalPath([AREC, REC])).toEqual([REC]);
  });
});

describe('documents in the archive directory', () => {
  it('keep the id, kind and project of the original path; path and source are where the file is', () => {
    const { doc } = parseDoc(AREC, '# 2026-10-10：能力转移\n', ctx);
    expect(doc).toMatchObject({ id: REC, kind: 'record', docKind: 'record', project: 'system', path: AREC, src: { path: AREC } });
    expect(parseDoc('archive/plans/archive/cas-0.5.md', '# cas 0.5\n', ctx).doc).toMatchObject({ id: 'plans/archive/cas-0.5.md', docKind: 'archive', project: 'cas' });
    expect(parseDoc('archive/docs/proposals/cas-ctx.md', '# CAS-CTX-001\n', ctx).doc).toMatchObject({ id: 'docs/proposals/cas-ctx.md', docKind: 'proposal' });
  });

  it('are link targets under their ids; their own links resolve where they are', () => {
    const paths = new Set([AREC, 'docs/decisions/0013-system-test.md', 'progress/projects/krepi-0.1.md']);
    const from = docRefs('progress/projects/krepi-0.1.md', parseMd('见 [记录](../../archive/progress/history/system/2026-10-10-capability-transfers.md)。\n'), { paths });
    expect(from.map(r => r.target)).toEqual([REC]);
    // A link of the moved record to a file that stayed has one more ../ (and none to itself).
    const own = docRefs(AREC, parseMd('[ADR](../../../../docs/decisions/0013-system-test.md) 与 [本页](2026-10-10-capability-transfers.md)\n'), { paths });
    expect(own.map(r => r.target)).toEqual(['ADR-0013', 'docs/decisions/0013-system-test.md']);
  });

  it('keep their creation and last change across a move that kept the content', () => {
    const log = [
      commitOf(1, '2026-10-10T10:00:00-07:00', [change('A', REC, blob(1))], 1),
      commitOf(2, '2026-10-11T10:00:00-07:00', [change('M', REC, blob(2), { path: REC, blob: blob(1), score: 0 })], 2),
      commitOf(3, '2026-11-18T18:05:00-08:00', [archiveMove(REC, blob(2))], 3),
    ];
    expect(docHistory(log).get(AREC)).toEqual({ created: { t: log[0].t, commit: sha(1), pr: 'casxi-build#1' }, lastChanged: { t: log[1].t, commit: sha(2), pr: 'casxi-build#2' } });
    const edited = [...log.slice(0, 2), commitOf(3, '2026-11-18T18:05:00-08:00', [archiveMove(REC, blob(2), blob(3))], 3)];
    expect(docHistory(edited).get(AREC)?.lastChanged.commit).toBe(sha(3));
  });

  it('are read once when a file is also at its original path, and the archived copy is reported', async () => {
    const b = buildAt({ 'README.md': '# casxi-build\n', [AREC]: '# 2026-10-10：能力转移（副本）\n', [REC]: '# 2026-10-10：能力转移\n' });
    expect(await b.snap.listMarkdownByOriginalPath()).toEqual(['README.md', REC]);
    expect(await b.snap.listMarkdownByOriginalPath('progress/history/')).toEqual([REC]);
    const out = await extractDocs(b);
    expect((out.part.entities as Doc[]).map(d => [d.id, d.path])).toEqual([['README.md', 'README.md'], [REC, REC]]);
    // The invented commit has no docs/governance/documents.md, which one info says.
    expect(out.part.diagnostics).toEqual([
      expect.objectContaining({ level: 'info', code: 'documents-rules-missing' }),
      expect.objectContaining({ level: 'warning', code: 'doc-archived-copy', src: expect.objectContaining({ path: AREC }) }),
    ]);
  });
});

describe('history records in the archive directory', () => {
  it('are records of their original directory, with the original path as id', () => {
    expect(recordPathInfo(AREC)).toMatchObject({ dir: 'system', project: 'system', fileDay: '2026-10-10', slug: 'capability-transfers' });
    const { record } = parseRecord(AREC, '# 2026-10-10：能力转移\n\n- 日期：2026-10-10\n', ctx);
    expect(record).toMatchObject({ id: REC, dir: 'system', project: 'system', day: '2026-10-10', src: { path: AREC } });
  });

  it('are neither added nor amended by a move that kept the content; a move that changed it amends them', () => {
    const { record } = parseRecord(AREC, '# 2026-10-10：能力转移\n', ctx);
    const added = commitOf(1, '2026-10-10T10:00:00-07:00', [change('A', REC, blob(1))], 1);
    attachRecordGit([record!], [added, commitOf(2, '2026-11-18T18:05:00-08:00', [archiveMove(REC, blob(1))], 2)]);
    expect(record).toMatchObject({ addedAt: added.t, addedBy: 'casxi-build#1', amendedBy: [] });
    const again = parseRecord(AREC, '# 2026-10-10：能力转移\n', ctx).record!;
    attachRecordGit([again], [added, commitOf(2, '2026-11-18T18:05:00-08:00', [archiveMove(REC, blob(1), blob(2))], 2)]);
    expect(again).toMatchObject({ addedBy: 'casxi-build#1', amendedBy: ['casxi-build#2'] });
  });

  it('name archived casxi-build files as casxi-build artifacts at their paths', () => {
    const proposal = 'archive/docs/proposals/cas-ctx.md', state = 'archive/progress/archive/system.md';
    const named = 'archive/docs/proposals/object-wait.md';
    const text = ['# 批次记录：krepi/0.1/F00/T09 批 1', '', '本批勾选：D1', '', `- 改动：\`${state}\`、\`${named}\` 与 [提案](../../../${proposal})。`].join('\n');
    const { record } = parseRecord('progress/history/krepi/2026-11-20-f00-t09-batch1.md', text, ctx, { paths: new Set([proposal, state, named]) });
    expect(record!.artifacts).toEqual(expect.arrayContaining([
      expect.objectContaining({ repo: 'casxi-build', path: state }),
      expect.objectContaining({ repo: 'casxi-build', path: named, role: 'proposal' }),
      expect.objectContaining({ repo: 'casxi-build', path: proposal, role: 'proposal' }),
    ]));
    const archived = parseRecord(AREC, '# 2026-10-10：能力转移\n\n- 交付：[提案](../../../docs/proposals/cas-ctx.md)\n', ctx, { paths: new Set([proposal]) }).record!;
    expect(archived.artifacts).toEqual([{ repo: 'casxi-build', path: proposal, role: 'proposal', record: REC }]);
  });

  it('have their diagnostics at the file, not at the id', async () => {
    const first = parseRecord(AREC, '# 2026-10-10：能力转移\n', ctx).record!;
    const later = parseRecord(`archive/${REC.replace('10-10', '10-11')}`, '# 2026-10-11：能力转移（续）\n', ctx).record!;
    first.findings = ['DS-01'];
    later.findings = ['DS-01'];
    expect(dedupeFindingActs([first, later], ctx)).toEqual([expect.objectContaining({ code: 'record-finding-repeated', src: expect.objectContaining({ path: later.src!.path }) })]);
    first.artifacts = [{ repo: 'casxi-build', path: 'gone.md', record: first.id }];
    const git: ArtifactGit = {
      changed: async () => undefined, exists: async () => false, ever: async () => false, lastAt: async () => undefined, head: () => SHA,
    };
    expect(await checkRecordArtifacts([first], git, ctx)).toEqual([expect.objectContaining({ code: 'artifact-dropped', src: expect.objectContaining({ path: AREC }) })]);
  });
});

describe('ADRs that cite archived files', () => {
  it('name records and proposals by id and other documents by path', () => {
    const text = [
      '# ADR-0099：示例', '', '- 日期：2026-11-18', '- 状态：ACCEPTED。过程见 [记录](../../archive/progress/history/system/2026-10-11-capability-transfers.md)。',
      '- 依据：[记录](../../archive/progress/history/system/2026-10-10-capability-transfers.md)、[提案](../../archive/docs/proposals/object-wait.md)、[计划](../../archive/plans/archive/system.md)。',
      '', '## 决策', '', '1. 示例。', '',
    ].join('\n');
    const { adr } = parseAdr(text, 'docs/decisions/0099-example.md', ctx);
    expect(adr.basis).toEqual([REC, 'docs/proposals/object-wait.md']);
    expect(adr.basisDocs).toEqual(['archive/plans/archive/system.md']);
    expect(adr.processRecords).toEqual(['progress/history/system/2026-10-11-capability-transfers.md']);
  });
});

describe('status pages in the archive directory', () => {
  it('are archived pages of their project; links to archived files name their ids', () => {
    expect(pageMeta('archive/progress/archive/system.md')).toEqual({ project: 'system', archived: true });
    expect(pageMeta('archive/progress/archive/cas-0.5.md')).toEqual({ project: 'cas', stage: '0.5', archived: true });
    expect(targetId(AREC)).toBe(REC);
    expect(targetId('docs/decisions/0013-system-test.md')).toBe('ADR-0013');
  });

  it('give the archived status of their rows', async () => {
    const page = ['# kyma 0.1 阶段：当前状态', '', '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', '| kyma/0.1/F00/T01 | COMPLETE | PASS | — |', ''].join('\n');
    const out = await extractStatus(buildAt({ 'archive/progress/archive/kyma-0.1.md': page }));
    expect(out.archived['kyma/0.1/F00/T01']).toMatchObject({ work: 'COMPLETE', result: 'PASS', src: { path: 'archive/progress/archive/kyma-0.1.md' } });
  });
});

describe('plans in the archive directory', () => {
  const files: Record<string, string> = {
    'archive/plans/archive/kyma-0.1.md': plansFixture('kyma-0.1-archived.md'),
    'archive/plans/archive/cas-target-scope.md': plansFixture('cas-target-scope-excerpt.md'),
    'plans/kalyx-target-scope.md': plansFixture('kalyx-target-scope-excerpt.md'),
    'plans/kyto.md': plansFixture('kyto.md'), 'plans/kyto-0.1.md': plansFixture('kyto-0.1.md'),
    'progress/README.md': plansFixture('progress-README.md'), 'docs/governance/repositories.md': plansFixture('repositories-excerpt.md'),
  };

  it('are chosen by their original paths', () => {
    expect(planPaths(Object.keys(files))).toEqual([
      'docs/governance/repositories.md', 'archive/plans/archive/cas-target-scope.md', 'archive/plans/archive/kyma-0.1.md',
      'plans/kalyx-target-scope.md', 'plans/kyto-0.1.md', 'plans/kyto.md', 'progress/README.md',
    ]);
  });

  it('give the frozen version and the archived code names, with sources where the files are', async () => {
    const part = await extractPlans(buildAt(files));
    const v = part.entities.find(e => e.id === 'kyma@0.1') as PlanVersion;
    expect(v).toMatchObject({ phase: 'frozen', plan: 'plans/archive/kyma-0.1.md', statusPage: 'progress/archive/kyma-0.1.md', src: { path: 'archive/plans/archive/kyma-0.1.md' } });
    expect(part.entities.find(e => e.id === 'kyma/0.1/F00/T01')).toMatchObject({ kind: 'task', version: 'kyma@0.1' });
    expect(part.edges.some(e => e.from.startsWith('kyma/') && !e.to.startsWith('kyma'))).toBe(false);
    expect(part.diagnostics.find(d => d.code === 'plan-archived-relation')).toMatchObject({ level: 'info', src: { path: 'archive/plans/archive/kyma-0.1.md' } });
    expect(part.diagnostics.filter(d => d.code === 'plan-ref-unresolved' && d.src?.path === 'archive/plans/archive/kyma-0.1.md').every(d => d.level === 'info')).toBe(true);
    const a1 = part.entities.find(e => e.id === 'scope:kalyx:A1') as ScopeItem | undefined;
    expect(a1?.title).toBe('A1 初等函数补全');
  });
});

describe('timeline across archive moves', () => {
  const PAGE = 'progress/archive/krepi-0.1.md';
  const RECORD = 'progress/history/krepi/2026-11-03-f00-t00-start.md';
  const PLAN = 'plans/archive/kyma-0.1.md';
  const page = ['# krepi 0.1 阶段：当前状态', '', '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
    '| krepi/0.1/F00/T00 | COMPLETE | PASS | — |', '| krepi/0.1/F00/T01 | PLANNED | NOT RUN | — |', ''].join('\n');
  const texts = new Map([
    [blob(1), page], [blob(2), '# 开工记录：krepi/0.1/F00/T00\n'], [blob(3), '# kyma 0.1 阶段里程碑\n'],
    [blob(4), '# 开工记录：krepi/0.1/F00/T00\n\n见 [计划](../../../../plans/krepi-0.1.md)。\n'],
    [blob(5), '# kyma 0.1 阶段里程碑\n\n见 [ADR](../../../docs/decisions/0036-kyma-into-kyto-and-hil.md)。\n'],
  ]);
  const io: ReplayIO = {
    async page(b) { return parseStatusSnapshot(texts.get(b) ?? ''); },
    async head(b): Promise<RecordHead> { return parseRecordHead(texts.get(b) ?? ''); },
  };
  const before = commitOf(1, '2026-11-03T10:00:00-08:00', [change('A', PAGE, blob(1)), change('A', RECORD, blob(2)), change('A', PLAN, blob(3))], 1);

  it('follows archived pages', () => {
    expect(isTrackedPage(`archive/${PAGE}`)).toBe(true);
    expect(isTrackedPage('archive/progress/history/krepi/x.md')).toBe(false);
  });

  it('has no events for pages, records and stage plans moved with their content', async () => {
    const moved = commitOf(2, '2026-11-18T18:05:00-08:00', [archiveMove(PAGE, blob(1)), archiveMove(RECORD, blob(2)), archiveMove(PLAN, blob(3))], 2);
    const r = await replayHistory([before, moved], io, { lastDay: '2026-11-18' });
    expect(r.events.filter(e => e.commit === sha(2))).toEqual([]);
    expect(r.events.filter(e => e.commit === sha(1)).map(e => `${e.kind} ${e.entity}`)).toContain(`record-added ${RECORD}`);
    expect(r.statusHistory['krepi/0.1/F00/T00'].map(c => c.commit)).toEqual([sha(1)]);
    expect(r.pathTimes[`archive/${RECORD}`]).toMatchObject({ created: { commit: sha(1) }, lastChanged: { commit: sha(1) }, prs: ['casxi-build#1'] });
    expect(r.pathTimes[RECORD]).toBeUndefined();
  });

  it('reads a move that changed the content as a change, not as a removal and an addition', async () => {
    const moved = commitOf(2, '2026-11-18T18:05:00-08:00', [archiveMove(RECORD, blob(2), blob(4)), archiveMove(PLAN, blob(3), blob(5))], 2);
    const r = await replayHistory([before, moved], io, { lastDay: '2026-11-18' });
    expect(r.events.filter(e => e.commit === sha(2)).map(e => [e.kind, e.entity, e.title])).toEqual([['plan-changed', 'kyma@0.1', 'kyma 0.1 阶段计划变更']]);
    expect(r.pathTimes[`archive/${RECORD}`]).toMatchObject({ created: { commit: sha(1) }, lastChanged: { commit: sha(2) }, prs: ['casxi-build#1', 'casxi-build#2'] });
  });
});
