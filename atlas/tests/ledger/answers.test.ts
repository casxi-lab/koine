// The answer files the import reads (koine/0.3/A05/T03 D1; ledger/import/answers.ts): the reading
// frozen row by row in koine's progress/data/koine-0.3/a05-t03-d1.tsv, named here as "no n". The
// samples are an artifacts directory in miniature, tests/fixtures/answers/ (护栏 8), each file named
// after the row it stands for; the conversion manifest is written here from their bytes, as
// c00-t05-converted.tsv is (output relative to `converted/`, the SHA-256 of all bytes). The import,
// the mirror and the command on the five projects' samples are in import.test.ts.

import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  AnswerDirError, answeredInterval, answerFills, answerFilesTsv, answerReport, answersSummary, answersTsv, CONVERTED, importAnswersConfig,
  parseManifest, readAnswerFiles, resolveDirs, type AnswerDir, type AnswerReport,
} from '../../ledger/import/answers.ts';
import { answerSourceOf } from '../../ledger/import/main.ts';

const SAMPLES = fileURLToPath(new URL('../fixtures/answers/', import.meta.url));
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'an-'));
  dirs.push(d);
  return d;
};
const sha = (p: string) => createHash('sha256').update(readFileSync(path.join(SAMPLES, p))).digest('hex');
const C = (name: string) => `${CONVERTED}/koine/${name}`;

/** The manifest of the samples: conv-1 converted from line/owner-answers-orig.json (a JSON original, whole), conv-2 from a page's line. */
function manifestText(): string {
  return [
    'answer_id\tproject\tsource\tlocator\tsource_sha256\toutput\toutput_sha256\tnumber\tnone_fields\tdisposition',
    `conv-1\tkoine\tline/owner-answers-orig.json\t整个文件\t${sha('line/owner-answers-orig.json')}\tkoine/owner-answers-conv-1.json\t${sha(C('owner-answers-conv-1.json'))}\tOD-D9\t-\t转出`,
    `conv-2\tkoine\tkoine-03/STATE.md\t第 2 行\t${'1'.repeat(64)}\tkoine/owner-answers-conv-2.json\t${sha(C('owner-answers-conv-2.json'))}\tOD-D8\t-\t转出`,
    // an answer merged into another: no output
    `conv-3\tkoine\tkoine-03/STATE.md\t第 3 行\t${'3'.repeat(64)}\t-\t-\t-\t-\t合在另一次作答中：conv-2（同一题）`,
    '',
  ].join('\n');
}

/** The decided decisions of the samples (the import's decided decision.row, here given). */
const DECIDED = new Map([...Array.from({ length: 13 }, (_, i) => [`OD-D${i + 1}`, 'koine'] as [string, string]), ['OD-K1', 'krepi']]);

const LINE: AnswerDir = { dir: 'line', recursive: false };
const ALL: AnswerDir[] = [LINE, { dir: 'copy-a', recursive: false }, { dir: 'copy-b', recursive: false }, { dir: `${CONVERTED}/koine`, recursive: false }, { dir: 'deep', recursive: true }];

function report(given: AnswerDir[] = ALL, decided: ReadonlyMap<string, string> = DECIDED): AnswerReport {
  const src = resolveDirs(SAMPLES, given);
  return answerReport({ given: src.dirs.slice(), files: readAnswerFiles(src), manifest: parseManifest(manifestText()) }, decided);
}
const of = (r: AnswerReport, id: string) => r.decisions.find(d => d.decision === id)!;
const fileOf = (r: AnswerReport, p: string) => r.files.find(f => f.path === p);

describe('reading the answer files (d1 no 1–19)', () => {
  it('one file names the decision: filled, with its path in the artifacts directory and the SHA-256 of all its bytes (no 14, 21)', () => {
    const r = report();
    expect(of(r, 'OD-D1')).toEqual({ project: 'koine', decision: 'OD-D1', result: 'filled', file: 'line/owner-answers-one.json', sha256: sha('line/owner-answers-one.json'), others: [], reason: '' });
    expect(answerFills(r).get('OD-D1')).toEqual({ file: 'line/owner-answers-one.json', sha256: sha('line/owner-answers-one.json') });
  });

  it('two files, the later certain to the second: latest, the earlier in others (no 15, 22; OD-D381)', () => {
    expect(of(report(), 'OD-D2')).toMatchObject({ result: 'latest', file: 'line/owner-answers-two-b.json', others: ['line/owner-answers-two-a.json'] });
  });

  it('two files of the same day only: undecidable, not filled (no 23)', () => {
    const d = of(report(), 'OD-D3');
    expect(d).toMatchObject({ result: 'undecidable', file: null, sha256: null, others: ['line/owner-answers-day-a.json', 'line/owner-answers-day-b.json'], reason: 'the latest of 2 is not certain' });
    expect(answerFills(report()).has('OD-D3')).toBe(false);
  });

  it('one of two reads 原文无: undecidable, not filled (no 24); 原文无 is allowed where the file is converted (`source`; no 6)', () => {
    const r = report();
    expect(of(r, 'OD-D4')).toMatchObject({ result: 'undecidable', file: null, reason: 'answered_before does not read: line/owner-answers-none-a.json' });
    expect(fileOf(r, 'line/owner-answers-none-a.json')).toMatchObject({ conforming: true, reason: '' });
  });

  it('number written as a string, beside a conforming file: nonconforming, the file is the cause, the conforming one in others, not filled (no 7, 17, 25)', () => {
    const r = report();
    expect(of(r, 'OD-D5')).toMatchObject({ result: 'nonconforming', file: 'line/owner-answers-string.json', others: ['line/owner-answers-string-ok.json'], reason: 'number not a list or -' });
    expect(answerFills(r).has('OD-D5')).toBe(false);
    expect(fileOf(r, 'line/owner-answers-string.json')).toMatchObject({ conforming: false, number: ['OD-D5'] });
  });

  it('a file with no answer_id and no number: only in answer-files.tsv, names no decision (no 8, 26)', () => {
    const r = report();
    expect(fileOf(r, 'line/owner-answers-bare.json')).toMatchObject({ conforming: false, reason: 'answer_id missing or not text', answer_id: null, number: [] });
    expect(r.decisions.some(d => d.file === 'line/owner-answers-bare.json' || d.others.includes('line/owner-answers-bare.json'))).toBe(false);
  });

  it('`<name>.v1.json` beside its file is not read, nor a name that is not owner-answers-*.json (no 4, 27)', () => {
    const r = report();
    expect(fileOf(r, 'line/owner-answers-one.v1.json')).toBeUndefined();
    expect(fileOf(r, 'line/notes-owner-answers.json')).toBeUndefined();
    expect(of(r, 'OD-D12').result).toBe('no-file');
    expect(of(r, 'OD-D13').result).toBe('no-file');
  });

  it('the same answer, byte for byte, in two directories counts once: the later directory\'s is duplicate, the decision filled (no 9, 28)', () => {
    const r = report();
    expect(fileOf(r, 'copy-a/owner-answers-copy.json')!.copy).toBe('-');
    expect(fileOf(r, 'copy-b/owner-answers-copy.json')!.copy).toBe('duplicate');
    expect(of(r, 'OD-D6')).toMatchObject({ result: 'filled', file: 'copy-a/owner-answers-copy.json' });
    // given the other way round, the other one counts
    const back = report([{ dir: 'copy-b', recursive: false }, { dir: 'copy-a', recursive: false }]);
    expect(of(back, 'OD-D6')).toMatchObject({ result: 'filled', file: 'copy-b/owner-answers-copy.json' });
    expect(fileOf(back, 'copy-a/owner-answers-copy.json')!.copy).toBe('duplicate');
  });

  it('an answer id of the manifest, the same bytes in several places: the one at converted/<output> counts wherever it is given, the rest duplicate as no 9 (no 11, 28)', () => {
    const art = tmp();
    cpSync(SAMPLES, art, { recursive: true });
    for (const d of ['early', 'late']) {
      mkdirSync(path.join(art, d));
      cpSync(path.join(SAMPLES, C('owner-answers-conv-2.json')), path.join(art, d, 'owner-answers-conv-2.json'));
    }
    const read = (given: AnswerDir[]) => {
      const src = resolveDirs(art, given);
      return answerReport({ given: src.dirs.slice(), files: readAnswerFiles(src), manifest: parseManifest(manifestText()) }, DECIDED);
    };
    const r = read([{ dir: 'early', recursive: false }, { dir: `${CONVERTED}/koine`, recursive: false }, { dir: 'late', recursive: false }]);
    expect(fileOf(r, C('owner-answers-conv-2.json'))!.copy).toBe('-');
    expect(fileOf(r, 'early/owner-answers-conv-2.json')!.copy).toBe('duplicate');
    expect(fileOf(r, 'late/owner-answers-conv-2.json')!.copy).toBe('duplicate');
    expect(of(r, 'OD-D8')).toMatchObject({ result: 'filled', file: C('owner-answers-conv-2.json'), sha256: sha(C('owner-answers-conv-2.json')) });
    // converted/ not given: the rest as no 9, the first directory given
    const r2 = read([{ dir: 'late', recursive: false }, { dir: 'early', recursive: false }]);
    expect(fileOf(r2, 'early/owner-answers-conv-2.json')!.copy).toBe('duplicate');
    expect(of(r2, 'OD-D8')).toMatchObject({ result: 'filled', file: 'late/owner-answers-conv-2.json' });
  });

  it('the same answer id, bytes not the same, not in the manifest: both conflict, the decision not filled (no 10, 29)', () => {
    const r = report();
    expect(fileOf(r, 'line/owner-answers-conflict-a.json')!.copy).toBe('conflict');
    expect(fileOf(r, 'copy-b/owner-answers-conflict-b.json')!.copy).toBe('conflict');
    expect(of(r, 'OD-D7')).toMatchObject({ result: 'conflict', file: 'copy-b/owner-answers-conflict-b.json', others: ['line/owner-answers-conflict-a.json'] });
    expect(answerFills(r).has('OD-D7')).toBe(false);
  });

  it('an answer id of the manifest whose bytes are not its output_sha256: sha-mismatch wherever it lies, the decision not filled (no 11, 30)', () => {
    const r = report();
    expect(fileOf(r, 'line/owner-answers-conv-2-stale.json')!.copy).toBe('sha-mismatch');
    expect(fileOf(r, C('owner-answers-conv-2.json'))!.copy).toBe('-');
    expect(of(r, 'OD-D8')).toMatchObject({ result: 'sha-mismatch', file: 'line/owner-answers-conv-2-stale.json', others: [C('owner-answers-conv-2.json')] });
    // only the output in converted/: filled from it
    expect(of(report([{ dir: `${CONVERTED}/koine`, recursive: false }]), 'OD-D8')).toMatchObject({ result: 'filled', file: C('owner-answers-conv-2.json') });
  });

  it('an original C00/T05 converted (its SHA-256 a row\'s source_sha256) is converted-source and names nothing; the decision is filled from the output (no 12, 31)', () => {
    const r = report();
    expect(fileOf(r, 'line/owner-answers-orig.json')).toMatchObject({ copy: 'converted-source', conforming: false });
    expect(of(r, 'OD-D9')).toMatchObject({ result: 'filled', file: C('owner-answers-conv-1.json') });
    // without the manifest the original would make the decision nonconforming
    const src = resolveDirs(SAMPLES, ALL);
    expect(of(answerReport({ given: src.dirs.slice(), files: readAnswerFiles(src), manifest: parseManifest(undefined) }, DECIDED), 'OD-D9').result).toBe('nonconforming');
  });

  it('a file below a directory given: --answers reads only that level, --answers-recursive reads it (no 1, 32)', () => {
    expect(of(report([{ dir: 'deep', recursive: false }]), 'OD-D10').result).toBe('no-file');
    expect(of(report([{ dir: 'deep', recursive: true }]), 'OD-D10')).toMatchObject({ result: 'filled', file: 'deep/nested/owner-answers-deep.json' });
  });

  it('short of the minute, the span written: 13:0x and 14:xx, the later certain (no 41, the task row\'s reading)', () => {
    expect(of(report(), 'OD-D11')).toMatchObject({ result: 'latest', file: 'line/owner-answers-hour-b.json', others: ['line/owner-answers-hour-a.json'] });
  });

  it('a decided decision no file names: no-file; the order of the results is the first that holds (no 16)', () => {
    const r = report();
    expect(of(r, 'OD-K1')).toMatchObject({ project: 'krepi', result: 'no-file', file: null, others: [] });
    expect(r.decisions.map(d => d.decision)).toEqual([...Array.from({ length: 13 }, (_, i) => `OD-D${i + 1}`), 'OD-K1']);
    // a file that does not conform comes before a conforming later one: OD-D5 is nonconforming though string-ok conforms
    expect(of(r, 'OD-D5').result).toBe('nonconforming');
  });

  it('a path met through two directories given is read once, through the first (no 5); symbolic links are not followed', () => {
    const art = tmp();
    cpSync(SAMPLES, art, { recursive: true });
    symlinkSync(path.join(art, 'deep'), path.join(art, 'line', 'deep-link'));
    const src = resolveDirs(art, [{ dir: 'deep', recursive: true }, { dir: '.', recursive: true }]);
    const files = readAnswerFiles(src);
    const deep = files.filter(f => f.path === 'deep/nested/owner-answers-deep.json');
    expect(deep.map(f => f.dir)).toEqual(['deep/**']);
    expect(files.some(f => f.path.includes('deep-link'))).toBe(false);
  });

  it('the reports: answers.tsv one row per decided decision, answer-files.tsv one row per file with its SHA-256; the summary counts by project and result (no 17–19)', () => {
    const r = report();
    const answers = answersTsv(r).split('\n');
    expect(answers[0]).toBe('project\tdecision\tresult\tfile\tsha256\tothers\treason');
    expect(answers).toContain(`koine\tOD-D2\tlatest\tline/owner-answers-two-b.json\t${sha('line/owner-answers-two-b.json')}\tline/owner-answers-two-a.json\t-`);
    expect(answers).toContain('koine\tOD-D5\tnonconforming\tline/owner-answers-string.json\t' + `${sha('line/owner-answers-string.json')}\tline/owner-answers-string-ok.json\tnumber not a list or -`);
    expect(answers.length - 2).toBe(DECIDED.size);
    const files = answerFilesTsv(r).split('\n');
    expect(files[0]).toBe('dir\tpath\tsha256\tconforming\tcopy\treason\tanswer_id\tnumber');
    expect(files).toContain(`copy-b\tcopy-b/owner-answers-copy.json\t${sha('copy-b/owner-answers-copy.json')}\tyes\tduplicate\t-\tcopy\tOD-D6`);
    expect(files).toContain(`deep/**\tdeep/nested/owner-answers-deep.json\t${sha('deep/nested/owner-answers-deep.json')}\tyes\t-\t-\tdeep\tOD-D10`);
    expect(files.length - 2).toBe(r.files.length);
    expect(answersSummary(r, ['koine', 'krepi'], '/a')).toEqual({
      artifacts: '/a', given: ALL, files: 21, conforming: 18, copies: { 'converted-source': 1, duplicate: 1, conflict: 2, 'sha-mismatch': 1 },
      results: {
        koine: { nonconforming: 1, conflict: 1, 'sha-mismatch': 1, 'no-file': 2, filled: 4, latest: 2, undecidable: 2 },
        krepi: { nonconforming: 0, conflict: 0, 'sha-mismatch': 0, 'no-file': 1, filled: 0, latest: 0, undecidable: 0 },
      },
    });
  });

  it('no directory given: nothing read, the summary says 未给目录, every count 0 (no 2, 33; OD-D389)', () => {
    expect(answersSummary(undefined, ['koine'])).toEqual({
      given: '未给目录', files: 0, conforming: 0, results: { koine: { nonconforming: 0, conflict: 0, 'sha-mismatch': 0, 'no-file': 0, filled: 0, latest: 0, undecidable: 0 } },
    });
    expect(answerSourceOf(['--repo', '/r', '--out', '/o'], {})).toBeUndefined();
  });
});

describe('answered_before as an interval (no 15; the task row\'s reading)', () => {
  const t = (s: string) => Date.parse(s);
  it('to the second, the minute, ten minutes, the hour; a date alone widened by a day on either side', () => {
    expect(answeredInterval('2026-12-01T10:00:05Z')).toEqual({ from: t('2026-12-01T10:00:05Z'), to: t('2026-12-01T10:00:06Z') });
    expect(answeredInterval('2026-12-01T10:07Z')).toEqual({ from: t('2026-12-01T10:07:00Z'), to: t('2026-12-01T10:08:00Z') });
    expect(answeredInterval('2026-11-28T13:0xZ')).toEqual({ from: t('2026-11-28T13:00:00Z'), to: t('2026-11-28T13:10:00Z') });
    expect(answeredInterval('2026-11-28T14:xxZ')).toEqual({ from: t('2026-11-28T14:00:00Z'), to: t('2026-11-28T15:00:00Z') });
    expect(answeredInterval('2026-12-01')).toEqual({ from: t('2026-11-30T00:00:00Z'), to: t('2026-12-03T00:00:00Z') });
    expect(answeredInterval('2026-12-01 America/Los_Angeles')).toEqual(answeredInterval('2026-12-01'));
  });
  it('Pacific time as the converted files write it: PST, PDT, PT and America/Los_Angeles by the rule since 2007 (设计定)', () => {
    expect(answeredInterval('2026-11-20T13:0x PST')).toEqual({ from: t('2026-11-20T21:00:00Z'), to: t('2026-11-20T21:10:00Z') });
    expect(answeredInterval('2026-11-20T13:05 PT')).toEqual({ from: t('2026-11-20T21:05:00Z'), to: t('2026-11-20T21:06:00Z') });
    expect(answeredInterval('2026-07-01T13:05 America/Los_Angeles')).toEqual({ from: t('2026-07-01T20:05:00Z'), to: t('2026-07-01T20:06:00Z') });
    expect(answeredInterval('2026-07-01T13:05 PDT')).toEqual({ from: t('2026-07-01T20:05:00Z'), to: t('2026-07-01T20:06:00Z') });
  });
  it('anything else does not read: 原文无, prose after the time, seconds after a masked minute, a day that is not one', () => {
    for (const v of ['原文无', '2026-12-01T10:00:00Z（本文件写成的时刻）', '2026-12-01T10:0x:05Z', '2026-02-30', '2026-12-01T10:00', 'today', 7, null]) {
      expect(answeredInterval(v)).toBeUndefined();
    }
  });
});

describe('the directories given and the agent\'s config (no 1, 3)', () => {
  it('a directory outside the artifacts directory, or not there, is a usage error (exit 2 of the command)', () => {
    const art = tmp();
    mkdirSync(path.join(art, 'in'));
    const outside = tmp();
    expect(resolveDirs(art, [{ dir: 'in', recursive: false }]).dirs).toEqual([{ dir: 'in', recursive: false }]);
    expect(resolveDirs(art, [{ dir: path.join(art, 'in'), recursive: true }]).dirs).toEqual([{ dir: 'in', recursive: true }]);
    expect(() => resolveDirs(art, [{ dir: outside, recursive: false }])).toThrow(AnswerDirError);
    expect(() => resolveDirs(art, [{ dir: '../x', recursive: false }])).toThrow(AnswerDirError);
    expect(() => resolveDirs(art, [{ dir: 'missing', recursive: false }])).toThrow(AnswerDirError);
    writeFileSync(path.join(art, 'file'), '');
    expect(() => resolveDirs(art, [{ dir: 'file', recursive: false }])).toThrow(AnswerDirError);
  });

  it('the command line: --answers and --answers-recursive in the order given, mixed; --artifacts, else the writing tool\'s (beside the worktrees)', () => {
    const art = tmp();
    for (const d of ['a', 'b', 'c']) mkdirSync(path.join(art, d));
    const src = answerSourceOf(['--repo', '/r', '--answers', 'b', '--answers-recursive', 'a', '--answers=c', '--artifacts', art], {});
    expect(src?.dirs).toEqual([{ dir: 'b', recursive: false }, { dir: 'a', recursive: true }, { dir: 'c', recursive: false }]);
    // by default the artifacts directory beside the worktrees (ATLAS_LEDGER_WORKTREES, as the writing tool reads it)
    const root = tmp();
    mkdirSync(path.join(root, 'worktrees'));
    mkdirSync(path.join(root, 'artifacts', 'x'), { recursive: true });
    expect(answerSourceOf(['--answers', 'x'], { ATLAS_LEDGER_WORKTREES: path.join(root, 'worktrees') })?.artifacts).toBe(path.join(root, 'artifacts'));
    expect(() => answerSourceOf(['--answers', path.dirname(root), '--artifacts', art], {})).toThrow(AnswerDirError);
  });

  it('the agent\'s `import`: answers as { dir, recursive }, artifacts absolute (default beside worktrees); checked at the start', () => {
    const root = tmp();
    mkdirSync(path.join(root, 'artifacts', 'k'), { recursive: true });
    const worktrees = path.join(root, 'worktrees');
    expect(importAnswersConfig(undefined, worktrees)).toBeUndefined();
    expect(importAnswersConfig({ answers: [] }, worktrees)).toBeUndefined();
    expect(importAnswersConfig({ answers: [{ dir: 'k', recursive: true }, { dir: 'k' }] }, worktrees)).toEqual({ artifacts: path.join(root, 'artifacts'), dirs: [{ dir: 'k', recursive: true }, { dir: 'k', recursive: false }] });
    expect(() => importAnswersConfig({ answers: ['k'] }, worktrees)).toThrow(/import.answers/);
    expect(() => importAnswersConfig({ artifacts: 'rel', answers: [{ dir: 'k' }] }, worktrees)).toThrow(/absolute/);
    expect(() => importAnswersConfig({ answers: [{ dir: 'nope' }] }, worktrees)).toThrow(AnswerDirError);
  });
});
