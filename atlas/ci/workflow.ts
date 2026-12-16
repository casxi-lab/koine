// The structure of the workflow check, `.github/workflows/check.yml` (koine/0.3/A04/T04 D2; ADR-0101 decisions
// 1–6 and 13): its jobs, their `needs` and `if`, the summary job's inputs, the time limits, the PostgreSQL service,
// the checkouts and no `continue-on-error` (on a job it shows a failed job as a success to `needs.<id>.result`, on a
// step it lets the job succeed past a failed step: either way the summary job would pass). `checkWorkflow` takes the
// workflow as read by the parse layer (`parse/yaml.ts`) and returns the problems, one line each (none: the workflow
// has this structure); `summaryStep` gives the summary job's one step, which `tests/ci/workflow.test.ts` runs with
// bash on every combination of the other jobs' results. The jobs' own commands are not checked here, only what holds
// the structure together, so that adding a job without writing it into the summary job's `needs` and env fails.

/** The workflow's file, relative to the checkout's top level. */
export const WORKFLOW = '.github/workflows/check.yml';

/** The jobs, by id, and the name each one shows. */
export const JOBS: Readonly<Record<string, string>> = {
  changes: 'changes',
  extractor: 'extractor',
  vitest: 'vitest ${{ matrix.shard }}/4',
  deploy: 'deploy',
  'vitest-checkout': 'vitest-checkout',
  check: 'check',
};

/** The summary job, the one check the ruleset requires. */
export const SUMMARY = 'check';
/** The jobs that run whatever the scope, and those that run only when it is full (the rest but the summary: records). */
const ALWAYS = ['changes', 'extractor'];
const FULL = ['vitest', 'deploy'];
const RUNNER = 'ubuntu-24.04-arm';
const IF_FULL = "${{ needs.changes.outputs.scope == 'full' }}";
const IF_RECORDS = "${{ needs.changes.outputs.scope == 'records' }}";
const IF_ALWAYS = '${{ always() }}';
const SCOPE_OUTPUT = 'needs.changes.outputs.scope';
const PINNED = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40}$/;

const isMap = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined ? [] : [v]);
const sameSet = (a: readonly unknown[], b: readonly string[]) => a.length === b.length && b.every(x => a.includes(x));

/** The summary job's step: its `run` and its env, each variable with the expression it reads. */
export interface SummaryStep {
  run: string;
  env: Record<string, string>;
}

/** The summary job's one step, or undefined when the job or the step is not there. */
export function summaryStep(workflow: unknown): SummaryStep | undefined {
  const job = isMap(workflow) && isMap(workflow.jobs) ? workflow.jobs[SUMMARY] : undefined;
  const steps = isMap(job) ? asList(job.steps) : [];
  const step = steps.length === 1 ? steps[0] : undefined;
  if (!isMap(step) || typeof step.run !== 'string') return undefined;
  const env: Record<string, string> = {};
  if (isMap(step.env)) for (const [k, v] of Object.entries(step.env)) env[k] = String(v);
  return { run: step.run, env };
}

/** What an env value reads: `needs.<job>.result` gives the job, the scope output gives `scope`; else undefined. */
export function envReads(value: string): string | undefined {
  const m = /^\$\{\{ *needs\.([a-z][a-z0-9-]*)\.result *\}\}$/.exec(value);
  if (m) return m[1];
  return new RegExp(`^\\$\\{\\{ *${SCOPE_OUTPUT.replace(/\./g, '\\.')} *\\}\\}$`).test(value) ? 'scope' : undefined;
}

/** The problems of the workflow `workflow` (as `readYaml` gives it); empty when it has the structure. */
export function checkWorkflow(workflow: unknown): string[] {
  const out: string[] = [];
  if (!isMap(workflow) || !isMap(workflow.jobs)) return ['the workflow has no jobs'];
  const jobs = workflow.jobs;
  const on = workflow.on;
  if (!isMap(on) || !('pull_request' in on) || !('merge_group' in on) || !('push' in on)) out.push('on: is not pull_request, merge_group and push');
  for (const id of Object.keys(JOBS)) if (!(id in jobs)) out.push(`job ${id} is missing`);
  for (const id of Object.keys(jobs)) if (!(id in JOBS)) out.push(`job ${id} is not one of the jobs of ADR-0101 (${Object.keys(JOBS).join(', ')})`);
  for (const [id, job] of Object.entries(jobs)) {
    if (!(id in JOBS)) continue;
    if (!isMap(job)) {
      out.push(`job ${id} is not a mapping`);
      continue;
    }
    if (job.name !== JOBS[id]) out.push(`job ${id}: name is ${JSON.stringify(job.name)}, not ${JSON.stringify(JOBS[id])}`);
    if (job['runs-on'] !== RUNNER) out.push(`job ${id}: runs-on is ${JSON.stringify(job['runs-on'])}, not ${RUNNER}`);
    const t = job['timeout-minutes'];
    if (typeof t !== 'number' || !Number.isInteger(t) || t < 5 || t > 20) out.push(`job ${id}: timeout-minutes ${JSON.stringify(t)} is not an integer from 5 to 20`);
    if ('continue-on-error' in job) out.push(`job ${id}: continue-on-error is set`);
    if ('services' in job && !FULL.includes(id)) out.push(`job ${id} has services; only ${FULL.join(' and ')} have the PostgreSQL service`);
    if (FULL.includes(id) && !(isMap(job.services) && isMap(job.services.postgres))) out.push(`job ${id} has no services.postgres`);
    const steps = asList(job.steps);
    for (const [i, step] of steps.entries()) {
      if (!isMap(step)) continue;
      const where = `job ${id}, step ${i + 1}`;
      if (typeof step.uses === 'string') {
        if (!PINNED.test(step.uses)) out.push(`${where}: ${step.uses} is not pinned to a full commit SHA`);
        if (step.uses.startsWith('actions/checkout@')) {
          const w = isMap(step.with) ? step.with : {};
          if (w['fetch-depth'] !== 0) out.push(`${where}: the checkout's fetch-depth is ${JSON.stringify(w['fetch-depth'])}, not 0`);
          if (w.ref !== '${{ github.sha }}') out.push(`${where}: the checkout's ref is not \${{ github.sha }}`);
          if (w['persist-credentials'] !== false) out.push(`${where}: the checkout persists credentials`);
        }
      }
      if (typeof step.run === 'string' && step.run.includes('--maxWorkers')) out.push(`${where}: a run sets --maxWorkers`);
      if ('continue-on-error' in step) out.push(`${where}: continue-on-error is set`);
    }
    if (id === SUMMARY) {
      if (!sameSet(asList(job.needs), Object.keys(JOBS).filter(j => j !== SUMMARY))) {
        const missing = Object.keys(JOBS).filter(j => j !== SUMMARY && !asList(job.needs).includes(j));
        out.push(`job ${id}: needs is not every other job${missing.length ? ` (missing ${missing.join(', ')})` : ''}`);
      }
      if (job.if !== IF_ALWAYS) out.push(`job ${id}: if is not ${IF_ALWAYS}`);
      if (!isMap(job.permissions) || Object.keys(job.permissions).length !== 0) out.push(`job ${id}: permissions is not {}`);
      if (steps.length !== 1) out.push(`job ${id}: ${steps.length} steps, not one`);
      if (steps.some(s => isMap(s) && typeof s.uses === 'string')) out.push(`job ${id} checks out or uses an action`);
      const step = summaryStep(workflow);
      if (step) {
        const read = new Set(Object.values(step.env).map(envReads).filter(x => x !== undefined));
        for (const need of asList(job.needs)) if (!read.has(String(need))) out.push(`job ${id}: the step's env does not read needs.${String(need)}.result`);
        if (!read.has('scope')) out.push(`job ${id}: the step's env does not read ${SCOPE_OUTPUT}`);
      } else if (steps.length === 1) {
        out.push(`job ${id}: the step has no run`);
      }
      continue;
    }
    const perm = job.permissions;
    if (!isMap(perm) || perm.contents !== 'read' || Object.keys(perm).length !== 1) out.push(`job ${id}: permissions is not contents: read`);
    if (!isMap(job.env) || job.env.PYTHONDONTWRITEBYTECODE !== '1') out.push(`job ${id}: env has no PYTHONDONTWRITEBYTECODE "1"`);
    if (!steps.some(s => isMap(s) && typeof s.uses === 'string' && s.uses.startsWith('actions/checkout@'))) out.push(`job ${id} does not check out`);
    if (ALWAYS.includes(id)) {
      if ('needs' in job) out.push(`job ${id}: has needs; it starts with the run`);
      if ('if' in job) out.push(`job ${id}: has an if; it runs every time`);
    } else {
      if (!sameSet(asList(job.needs), ['changes'])) out.push(`job ${id}: needs is not changes`);
      const want = FULL.includes(id) ? IF_FULL : IF_RECORDS;
      if (job.if !== want) out.push(`job ${id}: if is not ${want}`);
    }
    if (id === 'changes') {
      const outputs = isMap(job.outputs) ? job.outputs : {};
      if (typeof outputs.scope !== 'string' || !/^\$\{\{ *steps\.[a-z][a-z0-9-]*\.outputs\.scope *\}\}$/.test(outputs.scope)) out.push('job changes: outputs.scope is not a step\'s output scope');
    }
    if (id === 'vitest') {
      const s = isMap(job.strategy) ? job.strategy : {};
      const m = isMap(s.matrix) ? s.matrix : {};
      if (s['fail-fast'] !== false) out.push('job vitest: strategy.fail-fast is not false');
      if (JSON.stringify(m.shard) !== '[1,2,3,4]') out.push('job vitest: matrix.shard is not [1, 2, 3, 4]');
    }
  }
  return out;
}
