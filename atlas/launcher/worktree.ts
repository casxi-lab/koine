// From which worktree the event of a task's session is written (koine/0.4/A02/T02, design rows 61 to 63). The ledger agent takes the
// project of an event from the working directory of the process that writes it, and nothing else of that directory counts: so one of the
// task's own is taken where there is one, and else another of the project's. Nothing is written there, nor is anything run that lies there.
// The task is the launcher's word; no path is ever a session's.

import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { recognise } from '../ledger/agent/worktree.ts';

export interface Worktree {
  dir: string;
  /** Whether it is the task's own, by its name. */
  own: boolean;
}

/**
 * Whether the name of a worktree in `<worktrees>/<repository>/` is one of the task's: `0.4-a02-t02` in koine, with the project's key before it where
 * the task is another project's, and in that project's own repository `f02-t03-b2` too, without the version.
 */
export function isOf(name: string, repository: string, task: string): boolean {
  const [project, version, milestone, number] = task.toLowerCase().split('/'), id = `${milestone}-${number}`;
  const names = repository !== 'koine' ? [`${version}-${id}`, id] : [`${project === 'koine' ? '' : `${project}-`}${version}-${id}`];
  return names.some(n => name === n || name.startsWith(`${n}-`));
}

/** The last by name of those that will do, the task's own before the others of its project; none, where there is none. */
export function worktreeFor(task: string, root: string, projects: readonly string[]): Worktree | undefined {
  const project = task.slice(0, task.indexOf('/')), real = resolved(root);
  if (real === undefined || !projects.includes(project)) return undefined;
  const found = [...new Set(['koine', project])].flatMap(repository => namesIn(path.join(real, repository)).map(name => ({ name, dir: path.join(real, repository, name), own: isOf(name, repository, task) })));
  found.sort((a, b) => Number(b.own) - Number(a.own) || (a.name < b.name ? 1 : a.name > b.name ? -1 : 0));
  for (const { dir, own } of found) {
    const at = resolved(dir), is = at === undefined ? undefined : recognise(at, real, projects);
    if (at !== undefined && is?.kind === 'project' && is.project === project && isWorktree(at)) return { dir: at, own };
  }
  return undefined;
}

function resolved(dir: string): string | undefined {
  try {
    return realpathSync(dir);
  } catch {
    return undefined;
  }
}
function namesIn(dir: string): string[] {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}
/** Whether git keeps it as a worktree of some checkout: its `.git` names a directory of git's, and that names it. No git is run, for that would read what is configured there. */
function isWorktree(dir: string): boolean {
  try {
    const at = /^gitdir: (.+)$/m.exec(readFileSync(path.join(dir, '.git'), 'utf8'))![1];
    return resolved(readFileSync(path.join(path.resolve(dir, at), 'gitdir'), 'utf8').trim()) === path.join(dir, '.git');
  } catch {
    return false;
  }
}
