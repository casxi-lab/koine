// The step `rebuild` of `npm run incremental -- --cases` (incremental.ts): a repository removed and cloned again at the same
// path while a session goes on, as the pusher does with a mirror of its own that is broken or whose remote had no main for a
// time (deploy/atlas_pusher/pusher.py sync_mirrors). It is no change of one file, so the table of cases.ts does not have it.
//
// The repositories that are read stay as they are. The step has a directory of repositories of its own in the work
// directory: links to those of the environment, but for the repository of the case `contract`, which is a clone of a bare
// copy. `next` merges one more paragraph of the case's file into the copy and clones it where the last clone was. The
// session reads the first clone; then the second takes its place, and the session and a new process read that.
//
// A session that keeps a `git cat-file` child of the first clone differs there: the first reading starts the child, as no
// run before has read the contract with the first paragraph, and the contract with both is an object the first clone never
// had. The child answers that it is missing, so the contract has no sections (`contract-read-failed`), and the bundle of
// the new process has them.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GitRepo } from '../extractor/lib/git.ts';
import { REPO_KEYS, repoDir } from '../extractor/lib/repos.ts';
import { commitOf } from './cases.ts';

const PARAGRAPH = '\nOne more paragraph, for a comparison only.\n';

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

export class Rebuild {
  /** The directory of repositories to read. */
  readonly repos: string;
  /** The bare copy, and the origin URL of the repository. */
  private made?: { copy: GitRepo; url: string };

  /** In the directory `dir`, which `done` removes, for the file `path` of the repository `key` of `env`. */
  constructor(private readonly dir: string, private readonly env: NodeJS.ProcessEnv, private readonly key: string, private readonly path: string) {
    this.repos = join(dir, 'repos');
  }

  /** One more change on main, and the clone made anew in its place. */
  async next(): Promise<void> {
    const { copy, url } = this.made ??= await this.make();
    const head = await copy.resolveRef('main'), text = head && await copy.readFile(head, this.path);
    if (!head || !text) throw new Error(`the step rebuild: ${this.path} of ${this.key} is not there`);
    git(copy.dir, 'update-ref', 'refs/heads/main', await commitOf(copy, head, { name: 'rebuild', path: this.path, text: text + PARAGRAPH }, join(this.dir, 'index')));
    const clone = join(this.repos, this.key);
    rmSync(clone, { recursive: true, force: true });
    git(this.dir, 'clone', '--quiet', '--no-checkout', copy.dir, clone);
    git(clone, 'remote', 'set-url', 'origin', url);
  }

  done(): void {
    this.made?.copy.close();
    rmSync(this.dir, { recursive: true, force: true });   // the links, not what they lead to
  }

  /** The links, and the copy with main as the extractor reads it. */
  private async make(): Promise<{ copy: GitRepo; url: string }> {
    mkdirSync(this.repos, { recursive: true });
    for (const key of REPO_KEYS) {
      const dir = resolve(repoDir(key, this.env));
      if (key !== this.key && existsSync(dir)) symlinkSync(dir, join(this.repos, key), 'dir');
    }
    const source = new GitRepo(resolve(repoDir(this.key, this.env)), this.key), head = await source.resolveHead();
    if (!head) throw new Error(`the step rebuild: ${this.key} has no main`);
    const dir = join(this.dir, 'copy');
    git(this.dir, 'init', '--quiet', '--bare', '--initial-branch=main', dir);
    git(dir, '-c', 'maintenance.auto=false', 'fetch', '--quiet', '--no-tags', source.dir, `+refs/${head.ref === 'main' ? 'heads' : 'remotes'}/${head.ref}:refs/heads/main`);
    return { copy: new GitRepo(dir, this.key), url: (await source.run(['config', '--get', 'remote.origin.url'])).trim() };
  }
}
