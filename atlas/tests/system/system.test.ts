// The checks of the System IDs (extractor/sources/system.ts) that koine/0.3/A01/T02 batch 3 moved from
// scripts/check-docs.py: the cases of tests/test_check_docs.py's PlanningChecks on them (the test names are the Python
// tests'; progress/data/koine-0.3/a01-t02-port-map.tsv rows 110–120 map them), with the checker's messages, then the
// readings the port map lists as differences and the run.
//
// The fixture is the Python tests' (two milestones, four tasks, the dependencies across the namespaces), its tables
// written with the headers of T01, T02 and T08 (the Python fixture's one header, `| ID | Name | Dependency | Contract |`,
// is no table type: the check reads the tables the spec names, port map row 8).

import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import { PY_B, PY_E, pyInt } from '../../extractor/lib/py.ts';
import { tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { checkSystem, extractSystem, SYSTEM_PLAN, SYSTEM_STATE, systemCountLine, systemReferencesJudged } from '../../extractor/sources/system.ts';
import { commitFiles, initRepo, tempDir } from '../lib/temp-repo.ts';

const ctx = parseCtx('0'.repeat(40));
const spec = tableSpec()!;
const WORK = new Set(spec.enumeration('工作状态'));
const RESULT = new Set(spec.enumeration('验证结果'));

const MILESTONES = `| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n| system/M00 | Functional | Scope |\n| system/V00 | Verification | Scope |\n`;
const TASK_HEADER = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n';
const task = (id: string, dep = '—') => `| ${id} | Task | ${dep} | D1：x | — | S |\n`;
const PLAN = `# Plan\n\n${MILESTONES}\n${TASK_HEADER}${task('system/M00/T00')}${task('system/M00/T01', 'system/V00/T00')}`
  + `${task('system/V00/T00', 'system/M00/T00')}${task('system/V00/T01', 'system/V00/T00')}`;
const STATE_HEADER = '| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n';
const STATE = `# State\n\n${STATE_HEADER}| system/M00 | IN PROGRESS | QUALIFIED | Scope |\n| system/V00 | IN PROGRESS | QUALIFIED | Scope |\n`;

/** The check on the plan `plan`, the state `state` (null: not at the commit) and the other documents `docs`: its messages and counts. */
function run(plan: string | null = PLAN, state: string | null = STATE, docs: Record<string, string> = {}) {
  const all = new Map(Object.entries({ 'README.md': '# Fixture\n', ...docs }));
  if (plan !== null) all.set(SYSTEM_PLAN, plan);
  if (state !== null) all.set(SYSTEM_STATE, state);
  const result = checkSystem({ docs: all, work: WORK, result: RESULT }, ctx);
  return { messages: result.diagnostics.map(d => d.message), diagnostics: result.diagnostics, counts: result.counts };
}
const rejects = (message: string, plan?: string, state?: string, docs?: Record<string, string>) => {
  const { messages } = run(plan, state, docs);
  expect(messages.some(m => m.includes(message)), messages.join('\n')).toBe(true);
};

describe('PlanningChecks', () => {
  it('independent verification with bidirectional task dependencies', () => {
    const { messages, counts } = run();
    expect(messages).toEqual([]);
    expect(counts).toEqual({ milestones: 2, tasks: 4 });
    expect(systemCountLine(counts)).toBe('milestones=2, tasks=4');
  });

  it('wrong task parent is rejected in both namespaces', () => {
    for (const letter of ['M', 'V']) rejects(`system/${letter}01/T00: missing parent milestone`, PLAN + task(`system/${letter}01/T00`));
  });

  it('undefined dependencies and prose references', () => {
    for (const letter of ['M', 'V']) {
      rejects(`undefined dependency system/${letter}00/T99`, PLAN.replace('| system/V00/T01 | Task | system/V00/T00 |', `| system/V00/T01 | Task | system/${letter}00/T99 |`));
      const plan = `${PLAN}\nSee system/${letter}02 and system/${letter}00/T98.\n`;
      rejects(`undefined plan reference system/${letter}02`, plan);
      rejects(`undefined plan reference system/${letter}00/T98`, plan);
    }
  });

  it('cross namespace dependency cycle is rejected', () => {
    rejects('dependency cycle:', PLAN.replace('| system/M00/T00 | Task | — |', '| system/M00/T00 | Task | system/V00/T01 |'));
  });

  it('completed task requires completed dependency', () => {
    rejects('system/V00/T01: COMPLETE but dependency system/V00/T00 is not COMPLETE', undefined, `${STATE}| system/V00/T01 | COMPLETE | PASS | Scope |\n`);
  });

  it('completed verification milestone requires all owned tasks', () => {
    rejects('system/V00: COMPLETE but dependency system/V00/T00 is not COMPLETE', undefined,
      STATE.replace('| system/V00 | IN PROGRESS | QUALIFIED |', '| system/V00 | COMPLETE | PASS |'));
  });

  it('missing undefined duplicate and invalid verification states', () => {
    for (const [state, message] of [
      [STATE.replace('| system/V00 | IN PROGRESS | QUALIFIED | Scope |\n', ''), 'system/V00: milestone missing from current status'],
      [`${STATE}| system/V01 | PLANNED | NOT RUN | Scope |\n`, 'undefined state ID system/V01'],
      [`${STATE}| system/V00 | PLANNED | NOT RUN | Scope |\n`, 'duplicate state system/V00'],
      [STATE.replace('| system/V00 | IN PROGRESS |', '| system/V00 | DONE |'), 'invalid status row'],
    ]) rejects(message, undefined, state);
  });

  it('status note length is limited', () => {
    const note = (n: number) => STATE.replace('| system/V00 | IN PROGRESS | QUALIFIED | Scope |', `| system/V00 | IN PROGRESS | QUALIFIED | ${'x'.repeat(n)} |`);
    expect(run(undefined, note(300)).messages).toEqual([]);
    rejects('status note for system/V00 has 301 characters, limit 300', undefined, note(301));
  });

  it('duplicate verification definition is rejected', () => {
    rejects('duplicate definition system/V00/T00', PLAN + task('system/V00/T00'));
  });

  it('valid verification task and milestone ranges', () => {
    const plan = PLAN.replace('| system/V00 | Verification | Scope |\n', '| system/V00 | Verification | Scope |\n| system/V01 | Further verification | Scope |\n')
      + '\nSee system/V00/T00–T01 and system/V00–V01.\n';
    expect(run(plan, `${STATE}| system/V01 | PLANNED | NOT RUN | Scope |\n`).messages).toEqual([]);
  });

  it('invalid and missing verification range members', () => {
    for (const [text, message] of [
      ['system/V00/T01–T00', 'invalid ID range'],
      ['system/V00–M01', 'invalid ID range'],
      ['system/M00–V01', 'invalid ID range'],
      ['system/V00/T00–T02', 'range contains undefined ID system/V00/T02'],
      ['system/V00–V01', 'range contains undefined ID system/V01'],
      ['system/M00/T00–T02', 'range contains undefined ID system/M00/T02'],
    ]) rejects(message, `${PLAN}\n${text}\n`);
  });
});

describe('where the diagnostics are', () => {
  it('a definition, a state and a reference at their lines; an ID\'s at the row that defines it', () => {
    const { diagnostics } = run(PLAN + task('system/V00/T00') + task('system/M01/T00'), `${STATE}| system/V09 | PLANNED | NOT RUN | Scope |\n`,
      { 'docs/a.md': '# A\n\nsystem/M07 与 system/M07、system/V00–V03\n' });
    expect(diagnostics.map(d => `${d.code} ${d.src?.path}:${d.src?.line ?? '-'} ${d.message}`)).toEqual([
      'system-definition-duplicate archive/plans/archive/system.md:14 duplicate definition system/V00/T00',
      'system-parent-missing archive/plans/archive/system.md:15 system/M01/T00: missing parent milestone',
      'system-state-undefined archive/progress/archive/system.md:7 undefined state ID system/V09',
      'system-reference-undefined archive/progress/archive/system.md:7 undefined plan reference system/V09',
      'system-reference-undefined docs/a.md:3 undefined plan reference system/M07',
      'system-range-undefined docs/a.md:3 range contains undefined ID system/V01',
      'system-range-undefined docs/a.md:3 range contains undefined ID system/V02',
      'system-range-undefined docs/a.md:3 range contains undefined ID system/V03',
    ]);
  });

  it('the legacy work-package codes in docs/architecture/ and docs/governance/, once per document', () => {
    const page = '# A\n\nM05-A1、M06-B、SL-01、RT-02 与 M05-A1\n';
    expect(run(undefined, undefined, { 'docs/governance/a.md': page, 'docs/architecture/b.md': page, 'docs/product/c.md': page }).messages).toEqual([
      'legacy work-package reference M05-A1', 'legacy work-package reference M06-B', 'legacy work-package reference SL-01', 'legacy work-package reference RT-02',
      'legacy work-package reference M05-A1', 'legacy work-package reference M06-B', 'legacy work-package reference SL-01', 'legacy work-package reference RT-02',
    ]);
  });

  it('history records, ADRs and the ID migration pages are not judged; fenced code and front matter are not read', () => {
    expect(['progress/history/koine/x.md', 'docs/decisions/0001-x.md', 'archive/docs/id-migration.md'].map(systemReferencesJudged)).toEqual([false, false, false]);
    expect(systemReferencesJudged('docs/governance/a.md')).toBe(true);
    const page = '---\nnote: system/M09\n---\n\n# A\n\n```\nsystem/M09\n```\n';
    expect(run(undefined, undefined, { 'progress/history/koine/x.md': '# R\n\nsystem/M09\n', 'docs/a.md': page }).messages).toEqual([]);
  });
});

describe('the readings the port map lists (row 8)', () => {
  it('a missing plan or state is one error, and the checks after it still run', () => {
    // The checker returned after the error (check-docs.py:207–209), and judged nothing after it: no state, reference,
    // capability, interface, ADR, citation or CAS check.
    expect(run(undefined, null).messages).toEqual([
      'missing archived System plan or state file', 'system/M00: milestone missing from current status', 'system/V00: milestone missing from current status',
    ]);
    const { diagnostics } = run(null, undefined, { 'docs/a.md': '# A\n\nsystem/M00\n' });
    expect(diagnostics.map(d => `${d.code} ${d.src?.path}`)).toEqual([
      'system-plan-missing archive/plans/archive/system.md',
      'system-state-undefined archive/progress/archive/system.md', 'system-state-undefined archive/progress/archive/system.md',
      'system-reference-undefined archive/progress/archive/system.md', 'system-reference-undefined archive/progress/archive/system.md',
      'system-reference-undefined docs/a.md',
    ]);
  });

  it('reads the tables of T01, T02, T08 and T09 and the plan\'s old milestone header; a table of another header is not read', () => {
    const old = '| ID | 成果名称 | 范围与关闭边界 |\n| --- | --- | --- |\n| system/M00 | Functional | Scope |\n| system/V00 | Verification | Scope |\n';
    expect(run(PLAN.replace(MILESTONES, old)).messages).toEqual([]);
    const other = `${PLAN}\n| ID | Name | Dependency | Contract |\n| --- | --- | --- | --- |\n| system/M02 | Other | — | Scope |\n`;
    expect(run(other).counts).toEqual({ milestones: 2, tasks: 4 });
    const otherState = `${STATE}\n| ID | Work | Result | Scope |\n| --- | --- | --- | --- |\n| system/V00 | DONE | X | Scope |\n`;
    expect(run(undefined, otherState).messages).toEqual([]);
  });

  it('a status row is valid with as many cells as the header', () => {
    rejects('invalid status row', undefined, `${STATE}| system/M00/T00 | PLANNED | NOT RUN |\n`);
    expect(run(undefined, STATE.replace('| Scope |\n| system/V00', '| Scope \\| more |\n| system/V00')).messages).toEqual([]);
  });

  it('a cell is its text without the backticks at its ends', () => {
    expect(run(PLAN.replace('| system/M00/T00 |', '| `system/M00/T00` |'), STATE.replace('| system/M00 |', '| `system/M00` |')).messages).toEqual([]);
  });
});

describe('Python\'s \\b and \\d (lib/py.ts)', () => {
  it('a word character of any script ends no reference; a digit of any script is a digit', () => {
    const b = new RegExp(`${PY_B}system/M00${PY_E}`, 'u');
    expect(['见system/M00', 'system/M00号', 'a system/M00 b', '（system/M00）'].map(t => b.test(t))).toEqual([false, false, true, true]);
    expect(run(undefined, undefined, { 'docs/a.md': '# A\n\n见system/M09、system/M٠٩\n' }).messages).toEqual(['undefined plan reference system/M٠٩']);
    expect([pyInt('07'), pyInt('٠٩'), pyInt('１２')]).toEqual([7, 9, 12]);
  });
});

describe('the run', () => {
  it('judges koine at the commit read, not a head read as history', async () => {
    const tmp = tempDir('system');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      const rev = commitFiles(dir, { 'README.md': '# R\n', [SYSTEM_PLAN]: PLAN, [SYSTEM_STATE]: STATE }, 'first');
      const judged = async (history: boolean) => {
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') }, revs: { 'casxi-build': rev } });
        try {
          return await withTableSpec(spec, async () => {
            const docs = new Map([['README.md', '# R\n\nsystem/M05\n'], [SYSTEM_PLAN, PLAN], [SYSTEM_STATE, STATE]]);
            const { part, counts } = await extractSystem(opened.ctx!, { docs });
            return [...part.diagnostics.map(d => `${d.src?.path}:${d.src?.line} ${d.code}`), ...counts];
          }, history);
        } finally {
          opened.close();
        }
      };
      expect(await judged(false)).toEqual(['README.md:3 system-reference-undefined', 'milestones=2, tasks=4']);
      expect(await judged(true)).toEqual([]);
    } finally {
      tmp.remove();
    }
  });
});
