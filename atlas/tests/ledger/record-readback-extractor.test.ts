// `record new`'s readback that runs the extractor (koine/0.3/A03/T00 batch 1; ledger/write/readback.ts): on an invented
// koine with the record held in memory (GitRepo.useOverlay), each of the seven records reads back with no new error
// (inventory no 1–8), and the new errors are those the record brings, to itself or to another file, not the old ones
// (no 23). These cases are a file of their own, apart from record.test.ts (the rest of `record new`, the readback
// injected), so that the two run in different unit-test shards: while the time table lists neither, the hash rule puts
// this file in shard 1 and record.test.ts in shard 2 (README, Unit test shards). The invented koine, the agent and the
// tool are record-fixture.ts's; the extractor's run without the record is taken once per state of the invented koine
// (`Setup.extract`), and `Setup.baselines` counts the runs that ran.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { readback } from '../../ledger/write/readback.ts';
import { KINDS } from '../../ledger/write/record.ts';
import { SINGLE_FROM } from '../../shared/single.ts';
import { commitFiles, git } from '../lib/temp-repo.ts';
import { DAY, MERGED, PLAN, removeDirs, REVIEW, SAMPLES, setup, status, T, tool } from './record-fixture.ts';

afterEach(removeDirs);

const live = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

describe('the seven records previewed and written (inventory no 1–8)', () => {
  it('each kind reads back with no new error: the extractor on an invented koine, from the gate\'s effective days (SPEC_GATE_FROM, SINGLE_FROM)', async () => {
    const s = setup();
    const adr = 'docs/decisions/0083-koine-single-record.md';
    commitFiles(s.koine, { 'plans/koine-0.3.md': PLAN, [adr]: live(adr) }, 'plan and the ADR the decision names');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    for (const kind of KINDS) {
      // On S05's effective day (a single record dated before it is the gate's spec-record-single-early, batch 3).
      const r = await tool(s, ['record', 'new', kind, ...SAMPLES[kind].argv], { now: `${SINGLE_FROM}T20:00:00Z`, real: true });
      expect(r.code, `${kind}: ${r.text}`).toBe(0);
      // The invented koine has errors of its own (pages it lacks): the run without the record takes them away. At
      // --freeze the single record is in its draft stage, which the gate reads itself (batch 2, inventory no 34): its
      // close side's keys and its criteria line are not judged, and nothing is set aside by the tool.
      expect(r.text, kind).toMatch(new RegExp(`readback: [0-9.]+ s \\(two runs, with the record [0-9.]+ s and without it [0-9.]+ s\\), 0 new error\\(s\\), 0 warning\\(s\\) of progress/history/koine/${SINGLE_FROM}-[a-z0-9-]+\\.md`));
      expect(r.text, kind).not.toContain('not judged at the draft stage');
    }
    expect(status(s)).toBe('');
    // The previews change nothing: the seven runs with a record, the run without one once.
    expect(s.baselines).toBe(1);
  }, 240_000);
});

describe('the readback (inventory no 23)', () => {
  it('the extractor on an invented koine, the record held in memory: its new errors, not the old ones of a file there, nothing written', async () => {
    const s = setup();
    commitFiles(s.koine, { 'plans/koine-0.3.md': PLAN }, 'plan');
    const rec = `progress/history/koine/${SAMPLES.batch.file}`;
    const good = `---\nkind: batch\ndate: ${DAY}\ntask: ${T}\nbatch: 2\ncriteria_checked: [D1]\nbudget_used: 2\nreviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: pass, sha256: ${'a'.repeat(64)}}]\n---\n\n本批勾选：D1\n\n# 批次记录：${T} 批 2\n\n- 日期：${DAY}\n`;
    // Another criterion in the criteria line, no H1 (a warning of the record reader) and a broken link.
    const bad = `${good.replace('本批勾选：D1', '本批勾选：D2').replace('# 批次记录', '## 批次记录')}\n见 [x](../../nowhere.md)。\n`;
    // Not committed yet, the file has no first-parent commit that adds it: that warning (timeline-path-unknown) is not told.
    // The invented koine's own errors (pages it lacks) are the run without the record's too: not new.
    const g = await readback(s.koine, new Map([[rec, good]]), s.env, s.extract);
    expect(g.ran && [g.errors, g.warnings, g.baseline, g.runs.length]).toEqual([[], [], true, 2]);
    const b = await readback(s.koine, new Map([[rec, bad]]), s.env, s.extract);
    expect(b.ran && b.errors.map(d => d.code).sort()).toEqual(['doc-title-count', 'link-target-missing', 'record-criteria-line']);
    expect(b.ran && b.warnings.map(d => d.code)).toEqual(['record-no-h1']);
    expect(status(s)).toBe('');
    // The file there with the broken link: only the criteria line's error and the missing title's are new.
    commitFiles(s.koine, { [rec]: good.replace('- 日期', '见 [x](../../nowhere.md)。\n\n- 日期') }, 'record');
    const again = await readback(s.koine, new Map([[rec, bad]]), s.env, s.extract);
    expect(again.ran && [again.errors.map(d => d.code).sort(), again.baseline]).toEqual([['doc-title-count', 'record-criteria-line'], true]);
    // The run without the record ran once before the commit, for the two above, and once after it.
    expect(s.baselines).toBe(2);
  }, 120_000);

  it('an error the record brings to another file refuses the write, named with its file; the branch\'s errors before do not (R1-1)', async () => {
    const s = setup();
    const b1 = `---\nkind: batch\ndate: ${DAY}\ntask: ${T}\nbatch: 1\ncriteria_checked: [D1]\nbudget_used: 1\nreviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: pass, sha256: ${'a'.repeat(64)}}]\n---\n\n本批勾选：D1\n\n# 批次记录：${T} 批 1\n\n- 日期：${DAY}\n`;
    const pc = `progress/history/koine/${DAY}-a03-t01-reopen-plan-change.md`;
    commitFiles(s.koine, {
      'plans/koine-0.3.md': PLAN, [MERGED]: b1,
      [pc]: `---\nkind: plan-change\ndate: ${DAY}\ntask: ${T}\ntasks: [${T}]\ncriteria_reopened: [{task: ${T}, after_batch: 1, criteria: [D1]}]\n---\n\n# 计划变更记录：重开 D1\n\n- 日期/时区：${DAY}\n`,
      // An error of the branch that the record has nothing to do with.
      'docs/broken.md': '# 断链\n\n见 [x](nowhere.md)。\n',
    }, 'a batch, a plan change reopening D1, a broken link');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    const close = (checked: string) => ['record', 'new', 'close', T, '--batch', '2', '--criteria-checked', checked, '--result', 'PASS', '--budget-used', '2', '--reviews', REVIEW, '--write'];
    // The close leaves D1 unchecked: criteria_reopened of the plan change fails, reported at the plan change.
    const r = await tool(s, close('D2,D3,D4'), { real: true });
    expect(r.code, r.text).toBe(1);
    expect(r.text).toMatch(/readback: [0-9.]+ s \(two runs, [^)]*\), 1 new error\(s\), 0 warning\(s\) of progress\/history\/koine\/2026-12-07-a03-t01-close\.md/);
    const errors = r.err.filter(l => l.startsWith('  error: '));
    expect(errors.length, r.text).toBe(1);
    expect(errors[0]).toMatch(new RegExp(`^  error: record-criteria-reopened: .*${T}.* D1, reopened after batch 1, was not checked again .*\\(${pc}(:[0-9]+)?\\)$`));
    expect(r.text).toContain('the readback finds new errors the record brings (1 of other files); nothing written');
    expect(r.text).not.toContain('link-target-missing');
    expect(s.server.events).toEqual([]);
    expect(status(s)).toBe('');
    // Checking D1 again: no new error; the broken link (the branch's) does not refuse it.
    const ok = await tool(s, close('D1,D2,D3,D4'), { real: true });
    expect(ok.code, ok.text).toBe(0);
    expect(ok.text).toMatch(/readback: [0-9.]+ s \(two runs, [^)]*\), 0 new error\(s\), 0 warning\(s\)/);
    expect(status(s)).toBe('?? progress/history/koine/2026-12-07-a03-t01-close.md\n');
    // Nothing was written before the second readback: one run without the record for the two.
    expect(s.baselines).toBe(1);
  }, 120_000);
});
