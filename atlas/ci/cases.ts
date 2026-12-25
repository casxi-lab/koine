// The changes of one file koine/0.4/A00/T02 measures and compares, as commits for `npm run incremental -- --cases`
// (incremental.ts). The table CASES_TABLE at the commit they are made on lists them: the change by its name (`case`),
// the repository and the file. What each does to the file is in EDITS.
//
// Each is what main would be after one pull request: a merge commit on the base with the change as its other parent, a
// minute after the base. Its number is the next after those merged there, the same for each case of a repository, as each
// is on the base alone: old records are read against the highest merged number (extractor/sources/records.ts), and one far
// above it has them all read again, which no merge does. No branch has the commits, but their objects are written to the
// repository that is read (git gc removes them), so the repositories are clones of the command's own, as those of
// .github/workflows/incremental.yml.
//
// The row `ledger` changes no file: the `ledger` branch goes one export forward (incremental.ts reads it at two). After the
// rows of the table comes the step `rebuild` (rebuild.ts).
//
// `makeChain` puts changes one after another instead, each taken back by the next merge, for a session that reads them in
// turn (wake-cases.ts): each step is ahead of the last one on the first-parent chain, as main's are.

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { parsePr, type GitRepo } from '../extractor/lib/git.ts';
import { readTsv } from '../extractor/lib/tsv.ts';

export const CASES_TABLE = 'progress/data/koine-0.4/a00-t02-cases.tsv';

/** The row whose file is the record that the row `record` copies. */
const COPIED = 'delete';
const LEDGER = 'ledger';

/** One change: its file, and the commit that has it, in the repository of the key `repository`; of the ledger's, none. */
export interface Case { name: string; repository: string; path: string; commit?: string }

const NOTE = '\n本段只为对照而加，不改别的内容。\n';

/** What a change makes of the text of its file; undefined deletes the file. */
const EDITS: Readonly<Record<string, ((text: string) => string | undefined) | undefined>> = {
  // The first sentence of the page: a line that is no heading, list, table or quote.
  plan: text => text.replace(/^(?![#|>\s-]|\d+\.)(.*)。$/m, '$1（此处改了一句）。'),
  record: text => text.replace(/^# .*$/m, '# 对照用的记录'),
  // Outside the tables, before one: the tables stay as they are, on other lines.
  spec: text => text.replace('\n## 表类型\n', `${NOTE}\n## 表类型\n`),
  [COPIED]: () => undefined,
  adr: text => text + NOTE,
  overview: text => text + NOTE,
  data: text => text.replace(/[^\n]+\n$/, ''),
  contract: text => `${text}\nThis paragraph is there for a comparison and changes nothing else.\n`,
};

/**
 * The cases of the table at the commit `base` of koine, made on `base` and, for a file of another repository, on the head
 * `other` gives for its key. Throws when the table is not there or a change finds nothing to change. `dir`: a directory
 * for git's index files. `only`: the one case to make, `after` seconds after what it is made on.
 */
export async function makeCases(koine: GitRepo, base: string, other: (key: string) => Promise<{ repo: GitRepo; head: string } | undefined>, dir: string, only?: string, after = 60): Promise<Case[]> {
  const text = await koine.readFile(base, CASES_TABLE);
  if (text === undefined) throw new Error(`${base.slice(0, 7)} has no ${CASES_TABLE}`);
  const { table } = readTsv(text);
  const cells = (name: string) => table.rows.map(r => r.fields[table.header.indexOf(name)] ?? '');
  const [names, keys, paths] = [cells('case'), cells('repository'), cells('path')];
  const out: Case[] = [];
  if (only !== undefined && !names.includes(only)) throw new Error(`${CASES_TABLE} has no case ${only}`);
  for (const [i, name] of names.entries()) {
    if (only !== undefined && name !== only) continue;
    if (name === LEDGER) {
      out.push({ name, repository: keys[i], path: paths[i] });
      continue;
    }
    const at = keys[i] === 'koine' ? { repo: koine, head: base } : await other(keys[i]);
    if (!at) throw new Error(`the case ${name} is of ${keys[i]}, which is not read`);
    const edit = EDITS[name];
    if (!edit) throw new Error(`the case ${name} of ${CASES_TABLE} is not one of ${Object.keys(EDITS).join(', ')}`);
    const from = name === 'record' ? paths[names.indexOf(COPIED)] : paths[i];
    const before = await at.repo.readFile(at.head, from);
    const edited = before === undefined ? undefined : edit(before);
    if (before === undefined || edited === before) throw new Error(`the case ${name}: ${from} of ${keys[i]} is not there, or has nothing to change`);
    out.push({ name, repository: at.repo.key, path: paths[i], commit: await commitOf(at.repo, at.head, { name, path: paths[i], text: edited }, join(dir, name), after) });
  }
  return out;
}

/** A change of a chain, and the merge after it that takes it back. */
export interface ChainStep extends Case { commit: string; undo: string }

/**
 * The cases `names`, one after another: each is made on the merge that takes the one before back, in koine from `base` on
 * and in another repository from the head `other` gives. The merges are a second apart: a clock of a minute each would run
 * ahead of the reader's.
 */
export async function makeChain(koine: GitRepo, base: string, other: (key: string) => Promise<{ repo: GitRepo; head: string } | undefined>, dir: string, names: readonly string[]): Promise<ChainStep[]> {
  const ends = new Map<string, { repo: GitRepo; head: string }>([[koine.key, { repo: koine, head: base }]]);
  const end = async (key: string) => {
    const at = ends.get(key) ?? await other(key);
    if (at) ends.set(key, at);
    return at;
  };
  const out: ChainStep[] = [];
  for (const name of names) {
    const [made] = await makeCases(koine, ends.get(koine.key)!.head, end, dir, name, 1);
    if (made.commit === undefined) throw new Error(`the case ${name} is no commit`);
    const at = ends.get(made.repository)!;
    at.head = await mergeOf(at.repo, made.commit, (await at.repo.run(['rev-parse', `${at.head}^{tree}`])).trim(), `${name}-back`, 1);
    out.push({ ...made, commit: made.commit, undo: at.head });
  }
  return out;
}

/** The number of the pull request merged after `head`: one more than the highest on its first-parent chain. */
async function nextPr(repo: GitRepo, head: string): Promise<number> {
  const subjects = (await repo.run(['log', '--first-parent', '--format=%s', '--end-of-options', head])).split('\n');
  return Math.max(0, ...subjects.map(s => parsePr(s)?.number ?? 0)) + 1;
}

/** Run git in `repo` with `env` besides the process's, and give what it prints. */
const gitIn = (repo: GitRepo, env: NodeJS.ProcessEnv) => (args: string[], input = '') =>
  execFileSync('git', args, { cwd: repo.dir, env: { ...process.env, ...env }, input, encoding: 'utf8', maxBuffer: 1 << 26 }).trim();

/** The merge on `base`, `after` seconds later, of the pull request that gives the file `path` the text `text` (undefined: none). */
export function commitOf(repo: GitRepo, base: string, { name, path, text }: { name: string; path: string; text: string | undefined }, index: string, after = 60): Promise<string> {
  const git = gitIn(repo, { GIT_INDEX_FILE: index });
  git(['read-tree', base]);
  if (text === undefined) git(['update-index', '--force-remove', '--', path]);
  else git(['update-index', '--add', '--cacheinfo', `100644,${git(['hash-object', '-w', '--stdin'], text)},${path}`]);
  return mergeOf(repo, base, git(['write-tree']), name, after);
}

/** The merge on `base`, `after` seconds later, of a pull request that leaves the tree `tree`. */
async function mergeOf(repo: GitRepo, base: string, tree: string, name: string, after: number): Promise<string> {
  const [at, n] = await Promise.all([repo.commit(base), nextPr(repo, base)]);
  if (!at) throw new Error(`${base} is no commit of ${repo.dir}`);
  const who = { NAME: 'incremental', EMAIL: 'incremental@invalid', DATE: `${at.ct + after} +0000` };
  const git = gitIn(repo, Object.fromEntries(['AUTHOR', 'COMMITTER'].flatMap(role => Object.entries(who).map(([k, v]) => [`GIT_${role}_${k}`, v]))));
  const title = `docs(koine): ${name}`;
  const change = git(['commit-tree', tree, '-p', base, '-m', title]);
  return git(['commit-tree', tree, '-p', base, '-p', change, '-m', `Merge pull request #${n} from casxi-lab/docs/case-${name}`, '-m', title]);
}
