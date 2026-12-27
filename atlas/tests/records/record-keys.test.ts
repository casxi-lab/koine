// The keys of ADR-0081 (S01 of the 0.3 target scope; koine/0.3/A02/T00 D1, inventory no 1–17) read into
// the record entity (sources/records.ts readRecordHead): each key from a record that writes it, a
// key a record does not write absent (none, not 0 or []), and nothing of it inferred from the text. Then the
// tag and the commit of a checkpoint record, by the ids the bundle gives them (0.3's DD-524).

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { normalizeCommitIds, parseRecord } from '../../extractor/sources/records.ts';

const ctx = parseCtx('0'.repeat(40));
const SHA = 'f72499d7ba8238346f9f6332d4c1f6e36740a190fa96ce2ac8f0d71bd02f98b6';
const H = 'progress/history/koine';
/** A record of `kind` with the front matter lines `front` (after kind and date) and a body. */
const read = (path: string, kind: string, front: string, body = '# 记录\n\n- 日期：2026-12-08。\n') =>
  parseRecord(`${H}/${path}`, `---\nkind: ${kind}\ndate: 2026-12-08\n${front}---\n\n${body}`, ctx).record!;
const BATCH = 'task: koine/0.3/A02/T00\nbatch: 2\ncriteria_unchecked: 1\n';
const batch = (front: string, body?: string) => read('2026-12-08-a02-t00-batch2.md', 'batch', `${BATCH}${front}`, body);

describe('the keys of ADR-0081 in the record entity', () => {
  it('no 1: baseline of a batch and a plan change', () => {
    expect(batch('baseline: [koine@5df9d298, krepi@0123abc]\n').baseline).toEqual(['casxi-build@5df9d298', 'krepi@0123abc']);
    expect(read('2026-12-08-a02-t00-plan-change.md', 'plan-change', 'task: koine/0.3/A02/T00\nbaseline: [koine@f372bbeb]\n').baseline).toEqual(['casxi-build@f372bbeb']);
  });

  it('no 2: the main task of a plan change, with tasks and alone', () => {
    const withTasks = read('2026-12-08-a02-t00-plan-change.md', 'plan-change', 'task: koine/0.3/A02/T00\ntasks: [koine/0.3/A02/T00, koine/0.3/A02/T01]\n');
    expect([withTasks.task, withTasks.tasks]).toEqual(['koine/0.3/A02/T00', ['koine/0.3/A02/T00', 'koine/0.3/A02/T01']]);
    // `tasks` of the entity is every task the head names, `task` first.
    const alone = read('2026-12-08-a02-t00-plan-change.md', 'plan-change', 'task: koine/0.3/A02/T00\n');
    expect([alone.task, alone.tasks, alone.fieldConfidence.task]).toEqual(['koine/0.3/A02/T00', ['koine/0.3/A02/T00'], 'front-matter']);
  });

  it('no 3: denominators of a batch and a plan change, a criterion reference kept as written', () => {
    expect(batch('denominators: {D1: 80}\n').denominators).toEqual({ D1: { total: 80 } });
    expect(read('2026-12-08-a02-t00-plan-change.md', 'plan-change', 'task: koine/0.3/A02/T00\ndenominators: {D4: 4, koine/0.3/A02/T01#D2: 9}\n').denominators)
      .toEqual({ D4: { total: 4 }, 'koine/0.3/A02/T01#D2': { total: 9 } });
  });

  it('no 4: criteria_checked of a start record, which has no criteria line (batch 0 in the join)', () => {
    const r = read('2026-12-08-a02-t00-start.md', 'start', 'task: koine/0.3/A02/T00\nbaseline: [koine@f372bbeb]\ncriteria_checked: [D2]\n', '# 开工记录：koine/0.3/A02/T00\n');
    expect([r.recordKind, r.checked, r.fieldConfidence.criteria, r.extra.criteriaLine]).toEqual(['start', ['D2'], 'front-matter', undefined]);
  });

  it('no 5–8: criteria_others, budget_used, budget_prs and gate_runs_used', () => {
    const r = batch('criteria_others: [koine/0.3/A01/T03#D3]\nbudget_used: 2\nbudget_prs: ["koine#1045", "krepi#7"]\ngate_runs_used: 1\n');
    expect([r.criteriaOthers, r.budgetUsed, r.budgetPrs, r.gateRunsUsed]).toEqual([['koine/0.3/A01/T03#D3'], 2, ['casxi-build#1045', 'krepi#7'], 1]);
    // budget_used 0 is a value; a record without the key has none (ADR-0081 decision 10: not 0).
    expect(batch('budget_used: 0\n').budgetUsed).toBe(0);
  });

  it('no 9, 10: artifact_rows and artifact_sha256', () => {
    const r = batch(`artifacts: [progress/data/koine-0.3/a02-t00-inventory.tsv]\nartifact_rows: {progress/data/koine-0.3/a02-t00-inventory.tsv: 104}\nartifact_sha256: {progress/data/koine-0.3/a02-t00-inventory.tsv: ${SHA}}\n`);
    expect([r.artifactRows, r.artifactSha256]).toEqual([{ 'progress/data/koine-0.3/a02-t00-inventory.tsv': 104 }, { 'progress/data/koine-0.3/a02-t00-inventory.tsv': SHA }]);
  });

  it('no 11–13: absorbs, rejects and defers', () => {
    const r = read('2026-12-08-a02-t00-start.md', 'start', 'task: koine/0.3/A02/T00\nbaseline: [koine@f372bbeb]\nabsorbs: [DD-200, DD-205]\nrejects: [DD-250]\ndefers: [DD-251]\n');
    expect([r.absorbs, r.rejects, r.defers]).toEqual([['DD-200', 'DD-205'], ['DD-250'], ['DD-251']]);
  });

  it('no 14: batches, a batch that ticks nothing included', () => {
    const r = read('2026-12-08-a02-t00-start.md', 'start', 'task: koine/0.3/A02/T00\nbaseline: [koine@f372bbeb]\nbatches: {1: [], 2: [], 3: [D1], 4: [D2, D3]}\n');
    expect(r.batchPlan).toEqual({ 1: [], 2: [], 3: ['D1'], 4: ['D2', 'D3'] });
  });

  it('review_limits (koine/0.4/A01/T01 D3), read as `batches` is: by batch number', () => {
    expect(read('2026-12-08-a02-t00-start.md', 'start', 'task: koine/0.3/A02/T00\nbaseline: [koine@f372bbeb]\nreview_limits: {1: 3, 2: 2}\n').reviewLimits).toEqual({ 1: 3, 2: 2 });
    // a key not written, or a value of the wrong shape, is none
    expect([batch('').reviewLimits, batch('review_limits: {1: three}\n').reviewLimits, batch('review_limits: 3\n').reviewLimits]).toEqual([undefined, undefined, undefined]);
  });

  it('no 15: reviews, each key, a recheck and a verify', () => {
    const r = batch([
      'reviews: [{round: 1, role: review, lens: code, commit: koine@0ad57572, verdict: changes, sha256: ' + SHA + ', pr: "koine#1045"},',
      '  {round: 1, role: review, lens: recheck, draft_sha256: ' + SHA + ', verdict: pass, sha256: ' + SHA + '},',
      '  {round: 1, role: verify, commit: koine@65569d35, verdict: pass, sha256: ' + SHA + '}]', '',
    ].join('\n'));
    expect(r.reviews).toEqual([
      { round: 1, role: 'review', lens: 'code', commit: 'casxi-build@0ad57572', verdict: 'changes', sha256: SHA, pr: 'casxi-build#1045' },
      { round: 1, role: 'review', lens: 'recheck', draftSha256: SHA, verdict: 'pass', sha256: SHA },
      { round: 1, role: 'verify', commit: 'casxi-build@65569d35', verdict: 'pass', sha256: SHA },
    ]);
  });

  it('no 16: result of a close record, PASS and QUALIFIED', () => {
    const close = (result: string) => read('2026-12-08-a02-t00-close.md', 'close', `task: koine/0.3/A02/T00\nbatch: 4\ncriteria_checked: [D1]\ncloses: true\nresult: ${result}\n`).result;
    expect([close('PASS'), close('QUALIFIED')]).toEqual(['PASS', 'QUALIFIED']);
  });

  it('no 17: answers, when written; commands (ADR-0122)', () => {
    expect(batch('answers: [K-A01]\n').answers).toEqual(['K-A01']);
    expect(batch('commands: [cmd-20270115T083012Z-1a2b3c4d]\n').commands).toEqual(['cmd-20270115T083012Z-1a2b3c4d']);
  });

  it('a key not written is none: no field, whatever the text says', () => {
    const r = batch('', '# 批次记录：koine/0.3/A02/T00 批 2\n\n- 预算：用 2 个 PR；纳入 DD-200；审查：复核 1 改后可合并。\n');
    for (const key of ['criteriaOthers', 'budgetUsed', 'budgetPrs', 'gateRunsUsed', 'artifactRows', 'artifactSha256', 'absorbs', 'rejects', 'defers', 'batchPlan', 'reviews', 'result', 'answers', 'commands'] as const) {
      expect(r[key], key).toBeUndefined();
    }
    // A value of the wrong shape is not read.
    const bad = batch('budget_used: two\nbatches: {1: D1}\nreviews: [{round: 1, role: review}]\nartifact_rows: {a.tsv: x}\n');
    expect([bad.budgetUsed, bad.batchPlan, bad.reviews, bad.artifactRows]).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe('the tag and the commit of a checkpoint record (0.3\'s DD-524)', () => {
  const checkpoint = (front: string) => read('2026-12-24-checkpoint-v0.4.0.md', 'checkpoint', front, '# 检查点记录\n');
  const FULL = '386aa19b0123456789abcdef0123456789abcdef';
  /** The commits a repository has: FULL of koine's, by any prefix. */
  const has = (repo: string, rev: string) => Promise.resolve(repo === 'casxi-build' && FULL.startsWith(rev) ? FULL : undefined);

  it('name their repository as every reference does: koine is casxi-build, another key stays', () => {
    const koine = checkpoint('tag: koine@v0.4.0\ncommit: koine@386aa19b\n').extra;
    expect([koine.tag, koine.commit]).toEqual(['casxi-build@v0.4.0', 'casxi-build@386aa19b']);
    const krepi = checkpoint('tag: krepi@v0.1.0\ncommit: krepi@0123abc\n').extra;
    expect([krepi.tag, krepi.commit]).toEqual(['krepi@v0.1.0', 'krepi@0123abc']);
    // a record without the keys has none
    expect(Object.keys(batch('').extra).filter(k => k === 'tag' || k === 'commit')).toEqual([]);
  });

  it('the commit is cut to 7 digits when the repository has it, and kept as written when it does not', async () => {
    const records = ['koine@386aa19b', `koine@${FULL}`, 'koine@386aa19', 'koine@deadbeef', 'krino@386aa19b'].map(c => checkpoint(`tag: koine@v0.4.0\ncommit: ${c}\n`));
    records.push(batch('merges: [koine@386aa19b]\n'));
    await normalizeCommitIds(records, has);
    expect(records.map(r => r.extra.commit)).toEqual(['casxi-build@386aa19', 'casxi-build@386aa19', 'casxi-build@386aa19', 'casxi-build@deadbeef', 'krino@386aa19b', undefined]);
    expect('commit' in records[5].extra).toBe(false);
    expect(records[5].merges).toEqual(['casxi-build@386aa19']);
  });
});
