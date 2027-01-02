// The criteria that a task has in the plan, as `origin/main` of koine's main checkout has it (koine/0.4/A02/T02, design row 66), read with the
// extractor's own reading (ledger/plan.ts); and by which prefix the project's decisions are numbered (koine/0.4/A02/T03, design row 14). It is a part of the
// program that writes one event (writer-main.ts) and is loaded for `batch.open` and for the numbers of the questions alone.
//
// Several sessions and the pusher go by that checkout. So nothing but its object store and that one reference is read: nothing is fetched, no
// index, work tree or reference is touched, and no hook or program that is configured there is run. What was merged a moment ago is not there
// yet: the checkout follows main every few minutes.

import { setTimeout as delay } from 'node:timers/promises';
import { leadGroups } from '../ledger/exec.ts';
import { GitTree, resolveCommit } from '../ledger/import/tree.ts';
import { readPlan } from '../ledger/plan.ts';
import { tableSpecOf } from '../ledger/table-spec.ts';

/** How long it may take: of the minute that the writing of an event has in all. */
const LIMIT_MS = 10_000;
/** All that git has of an environment: it fetches nothing that the checkout lacks, by no protocol, and two of its settings that name programs count for nothing. */
const ENV = {
  PATH: '/usr/bin:/bin', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: 'none', GIT_NO_REPLACE_OBJECTS: '1',
  GIT_CONFIG_COUNT: '2', GIT_CONFIG_KEY_0: 'core.fsmonitor', GIT_CONFIG_VALUE_0: 'false', GIT_CONFIG_KEY_1: 'core.hooksPath', GIT_CONFIG_VALUE_1: '/dev/null',
};

/** The plan alone: `readPlan` reads the overview and the records besides, where they are there, which takes three times as long. */
class PlanTree extends GitTree {
  override async read(file: string): Promise<string | undefined> {
    return file.startsWith('progress/') ? undefined : super.read(file);
  }
  override async list(dir: string): ReturnType<GitTree['list']> {
    return dir.startsWith('progress/') ? [] : super.list(dir);
  }
}

export interface Planned {
  /** The commit that was read. */
  commit: string;
  /** None: the plan of the task's stage is not there, or cannot be read. `null`: it is, and has no such task. */
  criteria?: readonly string[] | null;
  /** `OD-D`, by the project key table; none: that cannot be read, or has none of the project. */
  decisions?: string;
}
/** None when it takes too long. For a process that only writes its event after this: its environment is git's from here on, and the gits that still run end with it. */
export function criteriaOf(koine: string, task: string): Promise<Planned | undefined> {
  for (const k of Object.keys(process.env)) delete process.env[k];
  Object.assign(process.env, ENV);
  leadGroups();
  return Promise.race([read(koine, task), delay(LIMIT_MS, undefined)]);
}
async function read(koine: string, task: string): Promise<Planned> {
  const [project, stage] = task.split('/'), commit = await resolveCommit(koine, 'refs/remotes/origin/main');
  // Whatever is wrong there, the commit is said.
  const tree = new PlanTree(koine, commit), plan = await readPlan(tree, undefined, [[project, stage]]).then(p => p.stages[0], () => undefined);
  const letter = await tree.read('docs/governance/metadata.md').then(text => tableSpecOf(text!, commit).projectKeys.find(p => p.key === project)?.decisionLetter, () => undefined);
  return { commit, ...(plan && { criteria: plan.tasks.find(t => t.id === task)?.criteria ?? null }), ...(letter !== undefined && { decisions: `OD-${letter}` }) };
}
