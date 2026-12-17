// The structure of the workflow check, .github/workflows/check.yml (koine/0.3/A04/T04 D2 (a); ADR-0101 decisions 1–6
// and 13, design rows 3–6 and 9 of the task's start record): the workflow read through the parse layer
// (parse/yaml.ts) has the jobs, needs and if, time limits, PostgreSQL service and checkouts ci/workflow.ts checks; a
// sample whose summary job leaves a job out of its needs gives exactly that problem; and the summary job's one step,
// run with bash on every combination of the other jobs' results and the scope, passes exactly the two of decision 13.

import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { checkWorkflow, envReads, JOBS, summaryStep, WORKFLOW } from '../../ci/workflow.ts';
import { readYaml } from '../../parse/yaml.ts';
import { tempDir } from '../lib/temp-repo.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const workflow = readYaml(readFileSync(join(ROOT, WORKFLOW), 'utf8'), WORKFLOW);
const sample = (name: string) => readFileSync(new URL(`../fixtures/ci/${name}`, import.meta.url), 'utf8');
const tmp = tempDir('workflow');
afterAll(() => tmp.remove());

/**
 * The shells the summary step is run with: bash on PATH, and macOS's /bin/bash (3.2) when it is another binary: the same
 * real path is one shell (on a runner with a merged /usr, /bin/bash and /usr/bin/bash are one bash 5, so bash 3.2 is
 * covered only on macOS).
 */
function shells(): string[] {
  const out: string[] = [];
  const real = new Set<string>();
  for (const s of ['bash', '/bin/bash']) {
    const r = spawnSync('/bin/sh', ['-c', `command -v ${s}`], { encoding: 'utf8' });
    if (r.status !== 0) continue;
    const p = r.stdout.trim();
    if (real.has(realpathSync(p))) continue;
    real.add(realpathSync(p));
    out.push(p);
  }
  return out;
}

type Results = { changes: string; scope: string; extractor: string; vitest: string; deploy: string; 'vitest-checkout': string };
const FULL: Results = { changes: 'success', scope: 'full', extractor: 'success', vitest: 'success', deploy: 'success', 'vitest-checkout': 'skipped' };
const RECORDS: Results = { changes: 'success', scope: 'records', extractor: 'success', vitest: 'skipped', deploy: 'skipped', 'vitest-checkout': 'success' };
/** What GitHub gives the summary job when changes did not succeed: no scope, and the three jobs that need it skipped. */
const NO_CHANGES = (result: string): Results => ({ changes: result, scope: '', extractor: 'success', vitest: 'skipped', deploy: 'skipped', 'vitest-checkout': 'skipped' });
/** The combinations that fail (decision 13: every one but the two above), with what each stands for. */
const FAILING: [string, Results][] = [
  ['changes failed', NO_CHANGES('failure')],
  ['changes cancelled', NO_CHANGES('cancelled')],
  ['changes skipped', NO_CHANGES('skipped')],
  ['changes succeeded without a scope', { ...NO_CHANGES('success') }],
  ['another scope', { ...FULL, scope: 'all' }],
  ['full, extractor failed', { ...FULL, extractor: 'failure' }],
  ['full, extractor cancelled', { ...FULL, extractor: 'cancelled' }],
  ['records, extractor failed', { ...RECORDS, extractor: 'failure' }],
  ['full, a shard failed', { ...FULL, vitest: 'failure' }],
  ['full, the shards cancelled', { ...FULL, vitest: 'cancelled' }],
  ['full, the shards skipped', { ...FULL, vitest: 'skipped' }],
  ['full, deploy failed', { ...FULL, deploy: 'failure' }],
  ['full, deploy skipped', { ...FULL, deploy: 'skipped' }],
  ['full, vitest-checkout ran', { ...FULL, 'vitest-checkout': 'success' }],
  ['full, vitest-checkout failed', { ...FULL, 'vitest-checkout': 'failure' }],
  ['records, a shard ran', { ...RECORDS, vitest: 'success' }],
  ['records, deploy ran', { ...RECORDS, deploy: 'success' }],
  ['records, a shard failed', { ...RECORDS, vitest: 'failure' }],
  ['records, vitest-checkout failed', { ...RECORDS, 'vitest-checkout': 'failure' }],
  ['records, vitest-checkout skipped', { ...RECORDS, 'vitest-checkout': 'skipped' }],
  ['records, vitest-checkout cancelled', { ...RECORDS, 'vitest-checkout': 'cancelled' }],
];

/** Runs the summary step of `wf` with `shell` as GitHub runs it (`bash --noprofile --norc -eo pipefail <file>`). */
function summary(wf: unknown, shell: string, results: Results): { status: number | null; out: string } {
  const step = summaryStep(wf)!;
  const file = join(tmp.dir, 'summary.sh');
  writeFileSync(file, step.run);
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, LC_ALL: 'C' };
  for (const [name, value] of Object.entries(step.env)) {
    const reads = envReads(value);
    env[name] = reads === undefined ? '' : results[reads as keyof Results];
  }
  const r = spawnSync(shell, ['--noprofile', '--norc', '-eo', 'pipefail', file], { encoding: 'utf8', env });
  return { status: r.status, out: r.stdout + r.stderr };
}

describe('the workflow check (koine/0.3/A04/T04 D2 (a))', () => {
  it('has the structure of ADR-0101: jobs, needs and if, time limits, PostgreSQL in the shards and deploy, checkouts with all history', () => {
    expect(checkWorkflow(workflow)).toEqual([]);
    expect(Object.keys((workflow as { jobs: object }).jobs)).toEqual(Object.keys(JOBS));
  });

  it('the sample whose summary job leaves deploy out of its needs gives exactly that problem', () => {
    const problems = checkWorkflow(readYaml(sample('check-needs-missing.yml'), 'check-needs-missing.yml'));
    expect(problems).toEqual(['job check: needs is not every other job (missing deploy)']);
  });

  it('each other structural fault is named', () => {
    const wf = structuredClone(workflow) as { jobs: Record<string, Record<string, unknown>> };
    wf.jobs.vitest['timeout-minutes'] = 25;
    wf.jobs.extractor['continue-on-error'] = true;
    wf.jobs.extractor.services = { postgres: {} };
    wf.jobs.deploy.if = "${{ needs.changes.outputs.scope == 'records' }}";
    delete wf.jobs.deploy.services;
    wf.jobs.check.if = '${{ success() }}';
    (wf.jobs.vitest.steps as { run?: string }[]).at(-2)!.run += ' --maxWorkers=2';
    (wf.jobs.vitest.steps as Record<string, unknown>[]).at(-2)!['continue-on-error'] = true;
    const env = (wf.jobs.check.steps as { env: Record<string, string> }[])[0].env;
    delete env.DEPLOY;
    expect(checkWorkflow(wf)).toEqual([
      'job extractor: continue-on-error is set',
      'job extractor has services; only vitest and deploy have the PostgreSQL service',
      'job vitest: timeout-minutes 25 is not an integer from 5 to 20',
      `job vitest, step ${(wf.jobs.vitest.steps as unknown[]).length - 1}: a run sets --maxWorkers`,
      `job vitest, step ${(wf.jobs.vitest.steps as unknown[]).length - 1}: continue-on-error is set`,
      'job deploy has no services.postgres',
      "job deploy: if is not ${{ needs.changes.outputs.scope == 'full' }}",
      'job check: if is not ${{ always() }}',
      'job check: the step\'s env does not read needs.deploy.result',
    ]);
    const gone = structuredClone(workflow) as { jobs: Record<string, unknown> };
    delete gone.jobs['vitest-checkout'];
    gone.jobs.extra = {};
    expect(checkWorkflow(gone)).toEqual(expect.arrayContaining(['job vitest-checkout is missing', expect.stringMatching(/^job extra is not one of the jobs of ADR-0101/)]));
  });

  it('the start commit\'s single job: the jobs are missing (the reading before the fix)', () => {
    const single = readYaml(
      ['on:', '  pull_request:', '  merge_group:', '  push:', 'jobs:', '  check:', '    name: check', '    runs-on: ubuntu-24.04-arm', '    timeout-minutes: 20',
        '    permissions:', '      contents: read', '    steps:', '      - run: true', ''].join('\n'), 'single.yml');
    expect(checkWorkflow(single).slice(0, 5)).toEqual(['changes', 'extractor', 'vitest', 'deploy', 'vitest-checkout'].map(j => `job ${j} is missing`));
  });

  it('reads YAML 1.2 core through the parse layer: `on` is a key, a duplicate key and an alias are errors with the line', () => {
    expect(Object.keys(readYaml('on:\n  push:\n', 'x.yml') as object)).toEqual(['on']);
    expect(() => readYaml('jobs:\n  a: 1\n  a: 2\n', 'dup.yml')).toThrow(/^dup\.yml:3: /);
    expect(() => readYaml('a: &x 1\nb: *x\n', 'alias.yml')).toThrow(/^alias\.yml: /);
  });

  const sh = shells();
  it('the shells: bash is there', () => expect(sh.length).toBeGreaterThan(0));
  for (const shell of sh) {
    it(`the summary step with ${shell}: the two combinations of decision 13 pass, the ${FAILING.length} others fail`, () => {
      expect(FAILING.length).toBeGreaterThanOrEqual(14);
      for (const ok of [FULL, RECORDS]) {
        const r = summary(workflow, shell, ok);
        expect(r.status, r.out).toBe(0);
        expect(r.out).toContain('结论：通过');
      }
      for (const [what, results] of FAILING) {
        const r = summary(workflow, shell, results);
        expect(r.status, `${what}\n${r.out}`).not.toBe(0);
        expect(r.out, what).toContain('结论：失败');
      }
    });
  }
});
