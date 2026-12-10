// Which project a writer works for (写入者, 认项目; ADR-0076 decision 5): the ledger agent reads it
// from the working directory of the process on its socket (inventory rows 51–54; koine/0.3/A05/T03 D3,
// DD-278: socket.ts, through the working-directory helper), the writing tool from its own. The path must be
// absolute and normalised (no `.`, `..`, doubled or trailing `/`) and lie in a worktree
// `<worktrees>/<repository>/<topic>`:
// - an implementation repository's worktree is that repository's project (`worktrees/kalyx/x`);
// - a koine worktree whose name starts with a project key and `-` is that project's
//   (`kalyx-0.2-cd57`, `kosmo-f08-t01-b2`), any other is koine's (`0.3-a05-t00`);
// - anything else is outside a worktree (a main checkout `repos/<repository>`, `Calculator/`): task
//   events are refused there, events of no task wait unsigned for the next run in a worktree;
// - from `tools/skills/` or the `skills-live` worktree the writer is refused outright.
// The agent's own user cannot read the owner's processes' working directories (OD-D232 question 1,
// OD-D380): the helper that runs as the owner's user reads them for it (OD-D388).

import path from 'node:path';

export type Recognised =
  | { kind: 'project'; project: string; repository: string; topic: string }
  | { kind: 'outside' }
  | { kind: 'refused'; code: string; reason: string };

/** The project a working directory belongs to; `projects` are the project keys, `worktrees` the root's real path. */
export function recognise(cwd: unknown, worktrees: string, projects: readonly string[]): Recognised {
  if (typeof cwd !== 'string' || !path.isAbsolute(cwd)) return { kind: 'refused', code: 'cwd-not-absolute', reason: 'the working directory is not an absolute path' };
  if (path.normalize(cwd) !== cwd || (cwd.length > 1 && cwd.endsWith('/')) || cwd.split('/').some(s => s === '.' || s === '..')) {
    return { kind: 'refused', code: 'cwd-not-normal', reason: `the working directory ${cwd} is not normalised` };
  }
  const parts = cwd.split('/');
  const skills = parts.some((s, i) => s === 'tools' && parts[i + 1] === 'skills') || parts.includes('skills-live');
  if (skills) return { kind: 'refused', code: 'skills', reason: 'the writer runs from tools/skills/ or skills-live' };
  const rel = path.relative(worktrees, cwd);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return { kind: 'outside' };
  const [repository, topic] = rel.split('/');
  if (!topic) return { kind: 'outside' };
  if (repository === 'koine') {
    const owner = projects.find(p => p !== 'koine' && topic.startsWith(`${p}-`));
    return { kind: 'project', project: owner ?? 'koine', repository, topic };
  }
  if (projects.includes(repository)) return { kind: 'project', project: repository, repository, topic };
  return { kind: 'refused', code: 'no-project', reason: `${repository} is no project's repository` };
}
