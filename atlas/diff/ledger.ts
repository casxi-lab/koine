// The ledger export both sides of `npm run diff` read (0.3's DD-412).
//
// The extractor reads a switched project's current stage at the tip of the `ledger` branch, and its
// replay gives each commit the last export not later than that commit (extractor/timeline.ts
// gitLedgerHistory). A side with commits of a branch would so record on them what the ledger changed
// after the branch's base, and the comparison would show it as the branch's doing. So the command
// takes one commit of the branch for both sides and gives it to each extractor as ATLAS_LEDGER_REF:
//
// - ATLAS_LEDGER_REF in the environment is kept as it is;
// - with a data= side, the export its bundle was read with (Core.ledger.sha);
// - otherwise the last commit on the branch's first-parent chain whose committer time is not later than
//   that of the base: the merge base of the two koine commits (a worktree= side's HEAD), or, for a data=
//   side whose bundle names no export, of the other side's commit and origin/main.
//
// Without such a commit nothing is given and each side reads the tip, as it did. Read-only git commands.

import { BUILD } from '../extractor/lib/context.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { LEDGER_REFS } from '../extractor/lib/ledger-view.ts';
import { repoDir } from '../extractor/lib/repos.ts';
import { isCore, NoBundleError, readBundleFile } from '../query/main.ts';
import type { Side } from './main.ts';

/** What both sides read the ledger at (`sha`; absent when the command gives nothing), and the line that says so. */
export interface LedgerPin { sha?: string; line: string }

/** The export a bundle was read with; undefined without one (no switched project, or no bundle there, which the command reports itself). */
async function exportOf(dir: string): Promise<string | undefined> {
  try {
    return (await readBundleFile(dir, 'core.json', isCore, 'a bundle')).ledger?.sha;
  } catch (e) {
    if (e instanceof NoBundleError) return undefined;
    throw e;
  }
}

/** The pin for the two sides, or undefined when neither is extracted. */
export async function ledgerPin(from: Side, to: Side, env: NodeJS.ProcessEnv): Promise<LedgerPin | undefined> {
  const extracted = [from, to].flatMap(side => (side.kind === 'data' ? [] : [{ side, git: new GitRepo(side.kind === 'worktree' ? side.dir : repoDir(BUILD, env), BUILD) }]));
  if (extracted.length === 0) return undefined;
  if (env.ATLAS_LEDGER_REF) return { line: `ledger: ${env.ATLAS_LEDGER_REF} on each side extracted, as ATLAS_LEDGER_REF gives it` };
  const none = (why: string): LedgerPin => ({ line: `ledger: not pinned, each side extracted reads the tip of the branch: ${why}` });
  const data = [from, to].find(side => side.kind === 'data');
  if (data) {
    const sha = await exportOf(data.dir);
    if (sha && await extracted[0].git.resolveRef(sha)) return { sha, line: `ledger: ${sha} on the side extracted, the export ${data.label} was read with` };
  }

  const commits = await Promise.all(extracted.map(x => x.git.resolveRef(x.side.kind === 'rev' ? x.side.rev : 'HEAD')));
  if (data) commits.push((await extracted[0].git.resolveHead())?.sha);
  const [a, b] = commits;
  if (!a || !b) return none('a side\'s commit does not resolve');
  // A working tree is as a rule one of the repository the revisions are read from; a clone of its own may hold the commits the other lacks.
  let base: string | undefined, git = extracted[0].git;
  for (const x of extracted) {
    base = (await x.git.tryRun(['merge-base', a, b]))?.trim();
    git = x.git;
    if (base) break;
  }
  const at = base ? await git.commit(base) : undefined;
  if (!at) return none(`${a.slice(0, 8)} and ${b.slice(0, 8)} have no merge base`);
  const tip = await git.resolveHead(LEDGER_REFS);
  if (!tip) return none(`${git.dir} has no ledger branch`);
  const sha = (await git.run(['rev-list', '--max-count=1', '--first-parent', `--min-age=${at.ct}`, tip.sha])).trim();
  if (!sha) return none(`every export of ${tip.ref} is later than the base ${at.sha.slice(0, 8)} (${at.t})`);
  for (const x of extracted) if (!(await x.git.resolveRef(sha))) return none(`${x.git.dir} does not hold ${tip.ref}'s ${sha.slice(0, 8)}`);
  return { sha, line: `ledger: ${sha} on ${data ? 'the side extracted' : 'both sides'}, the last export of ${tip.ref} not later than the base ${at.sha.slice(0, 8)} (${at.t})` };
}
