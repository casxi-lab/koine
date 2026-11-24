// The replay command's readings that need no repository (replay/main.ts): the command line; each
// citation form of a start record (koine documents by link, backticked path and ADR number; context
// entries; `<repository>@<commit>:<path>` and GitHub blob links, after a letter or not; backticked
// paths of an implementation project's records, outside code blocks, not koine files), each with
// what is not one; the population (start and close records, the first start record by path); the
// routine documents; the coverage of a counted pair from a slice (segment, pointer, named, uncovered;
// a truncated and a dropped segment; reading B with a citation only in a code block); and the
// figures (median of an even and an odd count, the must-read, the shares). Inputs: invented paths,
// texts and slices.

import { describe, expect, it } from 'vitest';
import type { ReplayPair, ReplayTask } from '../../shared/replay.ts';
import type { Slice, SlicePointer, SliceSegment } from '../../shared/slice.ts';
import {
  backtickRefs, citations, closedTasks, judge, koineRefs, parseReplayArgs, RepoReader, repoRefs, routineFiles, share, spread, stats, stripFences,
  taskFigures, taskPairs, Tree, UsageError, type Paths,
} from '../../replay/main.ts';
import { GitRepo } from '../../extractor/lib/git.ts';

/** Paths of an invented commit, resolved as the command resolves them. */
function paths(files: string[]): Paths & Tree {
  return new Tree(new GitRepo('/nonexistent', 'casxi-build'), '0'.repeat(40), new Map(files.map(f => [f, 10])));
}

const KOINE = paths([
  'AGENTS.md', 'README.md', 'plans/krepi.md', 'plans/krepi-0.1.md', 'plans/kalyx-0.1.md', 'progress/projects/krepi-0.1.md',
  'docs/decisions/0001-a.md', 'docs/decisions/0009-native-runtime-providers.md', 'docs/decisions/0010-b.md', 'docs/decisions/0010-c.md',
  'docs/architecture/overview.md', 'docs/research/r.md', 'docs/governance/tracking.md', 'templates/task-start.md',
  'docs/proposals/p.md', 'docs/unique.md', 'docs/a/twin.md', 'docs/b/twin.md', 'archive/docs/old.md', 'progress/data/t.tsv',
  'progress/history/krepi/2026-11-01-f00-t00-start.md',
]);

describe('the command line', () => {
  it('takes --ref, --work and --json', () => {
    expect(parseReplayArgs(['--work', 'w', '--ref', 'casxi-build=3e71f3ca', '--ref', 'krepi=main', '--json'])).toEqual(expect.objectContaining({
      revs: { 'casxi-build': '3e71f3ca', krepi: 'main' }, json: true,
    }));
    expect(parseReplayArgs(['--work', 'w']).json).toBe(false);
  });

  it('rejects a missing --work, an unknown or repeated repository, a positional and an unknown option', () => {
    for (const argv of [[], ['--json'], ['--work', 'w', '--ref', 'kyma=main'], ['--work', 'w', '--ref', 'krepi=a', '--ref', 'krepi=b'],
      ['--work', 'w', '--ref', 'krepi'], ['--work', 'w', 'extra'], ['--work', 'w', '--out', 'x']]) {
      expect(() => parseReplayArgs(argv), argv.join(' ')).toThrow(UsageError);
    }
  });
});

describe('koine documents a text cites', () => {
  const refs = (text: string, dir = 'progress/history/krepi') => [...koineRefs(text, dir, KOINE)].sort();

  it('reads inline links from the directory, without the anchor', () => {
    expect(refs('[a](../../../docs/unique.md#x) [b](../../projects/krepi-0.1.md)')).toEqual(['docs/unique.md', 'progress/projects/krepi-0.1.md']);
    expect(refs('[t](../../data/t.tsv)')).toEqual(['progress/data/t.tsv']);       // any type of file
    expect(refs('[old](../../../archive/docs/old.md)')).toEqual(['archive/docs/old.md']);
  });

  it('does not read a link with a scheme, an anchor alone, an absolute path, a missing file or a reference link', () => {
    expect(refs('[a](https://example.org/docs/unique.md) [b](#x) [c](/docs/unique.md) [d](../../../docs/gone.md) [e][ref]\n\n[ref]: ../../../docs/unique.md')).toEqual([]);
  });

  it('reads backticked .md paths, with a line suffix, and a bare file name only when one file has it', () => {
    expect(refs('`docs/unique.md` `docs/research/r.md:12` `docs/proposals/p.md:3–5` `unique.md` `twin.md`')).toEqual([
      'docs/proposals/p.md', 'docs/research/r.md', 'docs/unique.md',
    ]);
    expect(refs('`docs/gone.md` `docs/unique.md#x` `progress/data/t.tsv` `docs/unique.md:a`')).toEqual([]);
  });

  it('reads ADR numbers as the first file of the number, but not native-runtime-providers', () => {
    expect(refs('ADR-0001、ADR-0010；ADR-0009；ADR-0002')).toEqual(['docs/decisions/0001-a.md', 'docs/decisions/0010-b.md']);
  });
});

describe('implementation repositories a text cites', () => {
  it('reads <repository>@<commit>:<path> and blob links, without the anchor or the line', () => {
    expect(repoRefs('see krepi@0699670:docs/x.md#a and `kalyx@146cb00a:docs/components/c/contract.md:12`.')).toEqual([
      { repo: 'krepi', commit: '0699670', path: 'docs/x.md' }, { repo: 'kalyx', commit: '146cb00a', path: 'docs/components/c/contract.md' },
    ]);
    expect(repoRefs('[x](https://github.com/casxi-lab/kosmo/blob/69a75fc/docs/architecture.md#l3)')).toEqual([
      { repo: 'kosmo', commit: '69a75fc', path: 'docs/architecture.md' },
    ]);
  });

  it('does not read one after a letter, a number or _, another repository, a short commit or a tree link', () => {
    expect(repoRefs('见krepi@0699670:docs/x.md 1krepi@0699670:docs/x.md _krepi@0699670:docs/x.md koine@0699670:docs/x.md krepi@06996:docs/x.md')).toEqual([]);
    expect(repoRefs('https://github.com/casxi-lab/krepi/tree/main/docs https://github.com/other/krepi/blob/main/docs/x.md')).toEqual([]);
    // After punctuation or a full-width bracket it is one.
    expect(repoRefs('（krepi@0699670:docs/x.md）').map(r => r.path)).toEqual(['docs/x.md']);
  });

  it('reads backticked .md paths with a slash outside code blocks', () => {
    const body = ['`docs/kernel-state.md` and `docs/x.md:3`, `README.md`, `docs/y.txt`', '```', '`docs/in-code.md`', '```', '~~~md', '`docs/tilde.md`', '~~~', '`docs/after.md`'].join('\n');
    expect(backtickRefs(body)).toEqual(['docs/kernel-state.md', 'docs/x.md', 'docs/after.md']);
    expect(stripFences('a\n  ```\nb\n```\nc')).toBe('a\nc');
  });
});

describe('the documents a start record cites', () => {
  const START = 'progress/history/krepi/2026-11-01-f00-t00-start.md';
  const record = (fm: string[], body: string[]) => ['---', ...fm, '---', '', ...body].join('\n');

  it('reads the text, then the context entries, then the repositories, then (for an implementation project) backticked paths', () => {
    const text = record(
      ['kind: start', 'task: krepi/0.1/F00/T00', 'baseline: [koine@14f9895b, krepi@0699670, kalyx@146cb00]',
        'context:', '  - "docs/research/r.md#x"', '  - ./docs/proposals/p.md', '  - docs/old.md', '  - krepi@0699670:docs/a.md#y', '  - docs/gone.md'],
      ['[u](../../../docs/unique.md) `docs/research/r.md` kalyx@146cb00:docs/c.md', '`docs/kernel-state.md` `docs/unique.md` `docs/old.md` `docs/a.md`',
        '```', '`docs/in-code.md`', '```'],
    );
    expect(citations(text, START, 'krepi/0.1/F00/T00', KOINE)).toEqual([
      { repo: 'casxi-build', path: 'docs/old.md', form: 'context', at: 'archive/docs/old.md' },
      { repo: 'casxi-build', path: 'docs/proposals/p.md', form: 'context', at: 'docs/proposals/p.md' },
      { repo: 'casxi-build', path: 'docs/research/r.md', form: 'text', at: 'docs/research/r.md' },
      { repo: 'casxi-build', path: 'docs/unique.md', form: 'text', at: 'docs/unique.md' },
      { repo: 'kalyx', path: 'docs/c.md', form: 'commit', commit: '146cb00' },
      // The context entry's commit wins over the baseline for the same file.
      { repo: 'krepi', path: 'docs/a.md', form: 'commit', commit: '0699670' },
      { repo: 'krepi', path: 'docs/kernel-state.md', form: 'backtick', commit: '0699670' },
    ]);
  });

  it('reads no backticked paths in a koine record, and has no commit when the baseline names none', () => {
    const body = ['`docs/kernel-state.md`'];
    expect(citations(record(['task: koine/0.1/A01/T00'], body), 'progress/history/koine/2026-11-01-a01-t00-start.md', 'koine/0.1/A01/T00', KOINE)).toEqual([]);
    expect(citations(record(['task: krepi/0.1/F00/T00', 'baseline: [koine@14f9895b]'], body), START, 'krepi/0.1/F00/T00', KOINE)).toEqual([
      { repo: 'krepi', path: 'docs/kernel-state.md', form: 'backtick' },
    ]);
  });
});

describe('the tasks replayed', () => {
  it('are those with a start and a close record, the first start record by path', () => {
    const recs = new Map([
      ['krepi/0.1/F00/T01', [{ path: 'progress/history/krepi/b-start.md', kind: 'start' }, { path: 'progress/history/krepi/a-start.md', kind: 'start' }, { path: 'progress/history/krepi/c.md', kind: 'close' }]],
      ['krepi/0.1/F00/T00', [{ path: 'progress/history/krepi/s.md', kind: 'start' }, { path: 'progress/history/krepi/z.md', kind: 'close' }]],
      ['krepi/0.1/F00/T02', [{ path: 'progress/history/krepi/s2.md', kind: 'start' }, { path: 'progress/history/krepi/b2.md', kind: 'batch' }]],
      ['krepi/0.1/F00/T03', [{ path: 'progress/history/krepi/c3.md', kind: 'close' }]],
    ]);
    expect(closedTasks(recs)).toEqual([
      { task: 'krepi/0.1/F00/T00', start: 'progress/history/krepi/s.md', records: ['progress/history/krepi/s.md', 'progress/history/krepi/z.md'] },
      { task: 'krepi/0.1/F00/T01', start: 'progress/history/krepi/a-start.md', records: ['progress/history/krepi/b-start.md', 'progress/history/krepi/a-start.md', 'progress/history/krepi/c.md'] },
    ]);
  });

  it('read routinely the fixed files, the project and stage pages, governance and templates', () => {
    expect(routineFiles(KOINE, 'krepi/0.1/F00/T00')).toEqual([
      'AGENTS.md', 'README.md', 'docs/governance/tracking.md', 'plans/krepi-0.1.md', 'plans/krepi.md', 'progress/projects/krepi-0.1.md', 'templates/task-start.md',
    ]);
    // Another project's stage plan is not routine for it.
    expect(routineFiles(KOINE, 'kalyx/0.1/F00/T00')).toEqual(['AGENTS.md', 'README.md', 'docs/governance/tracking.md', 'plans/kalyx-0.1.md', 'templates/task-start.md']);
  });
});

describe('the status of a pair', () => {
  it('is own for the task\'s records and what S does not have, routine for the routine reading, else counted', async () => {
    const S = paths(['AGENTS.md', 'plans/krepi-0.1.md', 'docs/unique.md', 'archive/docs/old.md', 'progress/history/krepi/2026-11-01-f00-t00-start.md',
      'progress/history/krepi/2026-10-30-f00-t00-decision.md']);
    const routine = new Set(routineFiles(S, 'krepi/0.1/F00/T00'));
    const text = ['---', 'task: krepi/0.1/F00/T00', '---', '',
      '[a](../../../AGENTS.md) [b](../../../docs/unique.md) [c](../../../archive/docs/old.md) [d](../../../docs/proposals/p.md)',
      '[e](2026-11-01-f00-t00-start.md) [f](2026-10-30-f00-t00-decision.md)'].join('\n');
    const C = paths([...KOINE.sizes.keys(), 'progress/history/krepi/2026-10-30-f00-t00-decision.md']);
    const c = { task: 'krepi/0.1/F00/T00', start: 'progress/history/krepi/2026-11-01-f00-t00-start.md',
      records: ['progress/history/krepi/2026-11-01-f00-t00-start.md', 'progress/history/krepi/2026-10-30-f00-t00-decision.md'] };
    const pairs = await taskPairs(c, text, C, S, routine, new RepoReader(new Map(), {}));
    expect(pairs.map(p => [p.path, p.status])).toEqual([
      ['AGENTS.md', 'routine'],
      ['docs/old.md', 'counted'],                                         // archived at C and at S, by its original path
      ['docs/proposals/p.md', 'own'],                                      // not at S
      ['docs/unique.md', 'counted'],
      ['progress/history/krepi/2026-10-30-f00-t00-decision.md', 'own'],    // the task's record, also at S
      ['progress/history/krepi/2026-11-01-f00-t00-start.md', 'own'],
    ]);
  });
});

// ------------------------------------------------------------------------------------------------
// Coverage

function seg(kind: SliceSegment['kind'], path: string, text: string, fields: Partial<SliceSegment> = {}): SliceSegment {
  const bytes = Buffer.byteLength(text);
  return { kind, id: path, repo: 'casxi-build', path, sha: 'f'.repeat(40), line: 1, endLine: 1, bytes, keptBytes: bytes, text, ...fields };
}
const ptr = (kind: SlicePointer['kind'], path: string, repo = 'casxi-build'): SlicePointer => ({ kind, id: path, repo, path, sha: 'f'.repeat(40), bytes: 1 });
const counted = (repo: string, path: string): ReplayPair => ({ task: 't', repo, path, form: 'text', status: 'counted' });

describe('the coverage of a counted pair', () => {
  const slice = (segments: SliceSegment[], pointers: SlicePointer[]): Slice => ({
    task: 't', title: 't', cap: 65_536, bytes: 0, keptBytes: 0, truncated: false, segments, context: { state: 'skipped', text: '' }, components: [], pointers,
  });

  it('is a segment, a pointer, named or uncovered, in that order of precedence', () => {
    const s = slice([
      seg('task-row', 'plans/krepi-0.1.md', '| t | 见 ADR-0001、[p](../docs/proposals/p.md) 与 krepi@0699670:docs/n.md |\n'),
      seg('dependency', 'progress/history/krepi/2026-11-01-f00-t00-start.md', '# start\n'),
      seg('dependency', 'archive/docs/old.md', '# old\n'),
      seg('component', 'docs/domains/m/pt/contract.md', '## Entry points\n', { repo: 'krepi' }),
      seg('dependency', 'progress/history/krepi/2026-11-01-f00-t08-start.md', '# kept\n', { cut: 'truncated', bytes: 40 }),
      seg('status-row', 'progress/projects/krepi-0.1.md', '| t | `docs/unique.md` |\n', { cut: 'dropped', keptBytes: 0, text: '' }),
      seg('dependency', 'progress/history/krepi/2026-11-01-f00-t09-start.md', '# dropped\n', { cut: 'dropped', keptBytes: 0, text: '' }),
    ], [ptr('adr', 'docs/decisions/0001-a.md'), ptr('architecture', 'archive/docs/architecture/overview.md'), ptr('contract', 'docs/c/contract.md', 'kalyx'),
      ptr('contract', 'docs/domains/m/pt/contract.md', 'krepi'), ptr('context', 'docs/research/r.md')]);
    const pairs: ReplayPair[] = [
      counted('casxi-build', 'docs/decisions/0001-a.md'), counted('casxi-build', 'progress/history/krepi/2026-11-01-f00-t00-start.md'),
      counted('casxi-build', 'docs/old.md'), counted('casxi-build', 'docs/architecture/overview.md'), counted('casxi-build', 'docs/proposals/p.md'),
      counted('casxi-build', 'docs/unique.md'), counted('casxi-build', 'docs/research/r.md'), counted('krepi', 'docs/domains/m/pt/contract.md'),
      counted('kalyx', 'docs/c/contract.md'), counted('krepi', 'docs/n.md'), { ...counted('casxi-build', 'AGENTS.md'), status: 'routine' },
      counted('casxi-build', 'progress/history/krepi/2026-11-01-f00-t09-start.md'),
      counted('casxi-build', 'progress/history/krepi/2026-11-01-f00-t08-start.md'),
    ];
    judge(pairs, s, KOINE);
    expect(pairs.map(p => [p.path, p.coverage, p.kind, p.coveredB, p.namedBy])).toEqual([
      ['docs/decisions/0001-a.md', 'pointer', 'adr', true, ['task-row']],
      ['progress/history/krepi/2026-11-01-f00-t00-start.md', 'segment', 'dependency', true, []],
      ['docs/old.md', 'segment', 'dependency', true, []],                        // an archived segment by its original path
      ['docs/architecture/overview.md', 'pointer', 'architecture', false, []],    // a pointer the kept text does not cite: not in reading B
      ['docs/proposals/p.md', 'named', undefined, false, ['task-row']],
      ['docs/unique.md', 'uncovered', undefined, false, []],                    // only in a dropped segment
      ['docs/research/r.md', 'uncovered', undefined, false, []],                // a context pointer is no coverage
      ['docs/domains/m/pt/contract.md', 'segment', 'component', true, undefined],  // a segment before a pointer of the same file
      ['docs/c/contract.md', 'pointer', 'contract', false, undefined],
      ['docs/n.md', 'named', undefined, false, undefined],
      ['AGENTS.md', undefined, undefined, undefined, undefined],                // not counted: not judged
      ['progress/history/krepi/2026-11-01-f00-t09-start.md', 'uncovered', undefined, false, []],  // its only segment was dropped
      ['progress/history/krepi/2026-11-01-f00-t08-start.md', 'segment', 'dependency', true, []],   // a truncated segment covers
    ]);
  });

  it('in reading B counts a pointer only when the kept text cites it outside code blocks', () => {
    const block = '**AT：** 见\n\n```\nADR-0001 kalyx@146cb00:docs/c/contract.md\n```\n';
    const pairs = [counted('casxi-build', 'docs/decisions/0001-a.md'), counted('kalyx', 'docs/c/contract.md'), counted('kalyx', 'docs/d/contract.md')];
    judge(pairs, slice([seg('shared-criteria', 'plans/krepi-0.1.md', `${block}\`d/contract.md\`\n`)],
      [ptr('adr', 'docs/decisions/0001-a.md'), ptr('contract', 'docs/c/contract.md', 'kalyx'), ptr('contract', 'docs/d/contract.md', 'kalyx')]), KOINE);
    expect(pairs.map(p => [p.coverage, p.coveredB])).toEqual([['pointer', false], ['pointer', false], ['pointer', true]]);
  });
});

// ------------------------------------------------------------------------------------------------
// Figures

const task = (id: string, mustRead: number, bytes = 10, truncated = false): ReplayTask => ({
  task: id, project: id.split('/')[0] as ReplayTask['project'], start: 's', records: 2, added: 'a', s: 'b', bytes, keptBytes: bytes, truncated,
  routineBytes: mustRead - bytes, mustRead, pairs: { counted: 0, own: 0, routine: 0, unreadable: 0 }, coverage: { segment: 0, pointer: 0, named: 0, uncovered: 0 }, coveredB: 0,
});

describe('the figures', () => {
  it('give a task the bytes kept plus the routine bytes as its must-read, not the whole slice', () => {
    const sl = { task: 't', title: 't', cap: 65_536, bytes: 70_000, keptBytes: 65_000, truncated: true, segments: [], context: { state: 'skipped', text: '' }, components: [], pointers: [] } as Slice;
    const pairs: ReplayPair[] = [{ ...counted('casxi-build', 'a.md'), coverage: 'pointer', coveredB: false }, { ...counted('krepi', 'b.md'), status: 'own' }];
    expect(taskFigures({ task: 'krepi/0.1/F00/T00', start: 's.md', records: ['s.md', 'c.md'] }, 'a', 'b', sl, pairs, 1_000)).toEqual({
      task: 'krepi/0.1/F00/T00', project: 'krepi', start: 's.md', records: 2, added: 'a', s: 'b', bytes: 70_000, keptBytes: 65_000, truncated: true,
      routineBytes: 1_000, mustRead: 66_000, pairs: { counted: 1, own: 1, routine: 0, unreadable: 0 }, coverage: { segment: 0, pointer: 1, named: 0, uncovered: 0 }, coveredB: 0,
    });
  });

  it('take the median of the middle two for an even count', () => {
    expect(spread([5, 1, 3])).toEqual({ median: 3, max: 5 });
    expect(spread([4, 1, 2, 3])).toEqual({ median: 2.5, max: 4 });
    expect(spread([])).toEqual({ median: null, max: null });
  });

  it('round the share to two decimals, and have none without counted pairs', () => {
    expect(share(156, 727)).toEqual({ covered: 156, counted: 727, percent: 21.46 });
    expect(share(0, 0).percent).toBeNull();
  });

  it('count pairs by status and coverage, the two parts, and the first task of the largest must-read', () => {
    const tasks = [task('krepi/0.1/F00/T00', 300, 40, true), task('krepi/0.1/F00/T01', 500), task('krepi/0.1/F00/T02', 500)];
    const pairs: ReplayPair[] = [
      { ...counted('casxi-build', 'a.md'), task: 'krepi/0.1/F00/T00', coverage: 'segment', coveredB: true },
      { ...counted('krepi', 'b.md'), task: 'krepi/0.1/F00/T01', coverage: 'pointer', coveredB: false },
      { ...counted('krepi', 'c.md'), task: 'krepi/0.1/F00/T01', coverage: 'named', coveredB: false },
      { ...counted('casxi-build', 'd.md'), task: 'krepi/0.1/F00/T02', coverage: 'uncovered', coveredB: false },
      { ...counted('casxi-build', 'e.md'), task: 'krepi/0.1/F00/T02', status: 'own' },
      { ...counted('krepi', 'f.md'), task: 'krepi/0.1/F00/T02', status: 'unreadable' },
      { ...counted('casxi-build', 'g.md'), task: 'kalyx/0.1/F00/T00', coverage: 'segment', coveredB: true },
    ];
    expect(stats('krepi', tasks, 1, pairs)).toEqual({
      project: 'krepi', tasks: 3, excluded: 1,
      pairs: { counted: 4, own: 1, routine: 0, unreadable: 1 }, coverage: { segment: 1, pointer: 1, named: 1, uncovered: 1 },
      recall: { covered: 2, counted: 4, percent: 50 }, recallB: { covered: 1, counted: 4, percent: 25 },
      koine: { covered: 1, counted: 2, percent: 50 }, repos: { covered: 1, counted: 2, percent: 50 },
      bytes: { median: 10, max: 40 }, keptBytes: { median: 10, max: 40 }, truncated: 1,
      mustRead: { median: 500, max: 500, task: 'krepi/0.1/F00/T01' },
    });
    expect(stats('kosmo', [], 0, pairs).mustRead).toEqual({ median: null, max: null });
  });
});
