// The parse layer over a working tree: which files it has, their facts, and the files that differ
// between two commits.
//
// The working tree's files are those of its index (`git ls-files -s`: staged new files included, and
// tracked files a `.gitignore` matches; untracked files are not), that are still regular files or
// symbolic links on disk: the files the extractor reads of a working tree, by the same function
// (GitRepo.worktreePaths; 0.3's DD-267). Content is read from the working tree; a symbolic link's
// content is its target, as git stores it, and it is never parsed. Git is only read (lib/git.ts:
// `ls-files`, `rev-parse`, `diff`, with GIT_OPTIONAL_LOCKS=0): nothing is written to the working
// tree, its index or the repository. Parse results go to the blob cache (lib/cache.ts).

import { readFile, readlink } from 'node:fs/promises';
import { join } from 'node:path';
import { GitRepo } from '../extractor/lib/git.ts';
import { PARSE_VERSION, type ChangedFiles, type ParsedFile, type ParsedWorkspace } from '../shared/parse.ts';
import { blobId, parseFileCached } from './file.ts';

export interface WorkspaceFile {
  path: string;
  /** A symbolic link (its content is the link target). */
  link: boolean;
}

/** Git's order: by the UTF-8 bytes of the path. */
function byPath(a: { path: string }, b: { path: string }): number {
  return Buffer.compare(Buffer.from(a.path, 'utf8'), Buffer.from(b.path, 'utf8'));
}

/** The files of the index of the working tree whose top level is `dir`, in git's order. */
export async function listWorkspace(dir: string): Promise<WorkspaceFile[]> {
  const repo = new GitRepo(dir);
  try {
    return (await repo.worktreePaths()).map(e => ({ path: e.path, link: e.mode === '120000' })).sort(byPath);
  } finally {
    repo.close();
  }
}

export interface ParseOptions {
  /** Only these paths, and the files under these directories (`/`-separated, from the top). */
  paths?: string[];
  /**
   * Content to use instead of the working tree's (`null`: as if the file were deleted). A path not
   * in the index is added (`tracked` false). Nothing is written.
   */
  overrides?: ReadonlyMap<string, string | null>;
  /** Called once per file whose facts were computed rather than read from the cache. */
  onParse?: (path: string) => void;
  /** Files read and parsed at once (default 16). */
  concurrency?: number;
}

function selected(path: string, paths: string[] | undefined): boolean {
  return !paths || paths.some(p => {
    const q = p.replace(/^\.\//, '').replace(/\/+$/, '');
    return q === '' || q === '.' || path === q || path.startsWith(`${q}/`);
  });
}

/** The parse layer's output for the working tree whose top level is `dir`. */
export async function parseWorkspace(dir: string, opts: ParseOptions = {}): Promise<ParsedWorkspace> {
  const overrides = opts.overrides ?? new Map<string, string | null>();
  const listed = await listWorkspace(dir);
  const files = listed.filter(f => overrides.get(f.path) !== null).map(f => ({ ...f, tracked: true }));
  const known = new Set(listed.map(f => f.path));
  for (const [path, text] of overrides) {
    if (text !== null && !known.has(path)) files.push({ path, tracked: false, link: false });
  }
  files.sort(byPath);
  const todo = files.filter(f => selected(f.path, opts.paths));

  const out: ParsedFile[] = new Array(todo.length);
  let next = 0;
  const worker = async () => {
    for (let i = next++; i < todo.length; i = next++) {
      const f = todo[i];
      const override = overrides.get(f.path);
      const full = join(dir, f.path);
      if (f.link && override === undefined) {
        // A link's content is its target text (git's blob of it); it is not parsed, whatever its name.
        const target = new TextEncoder().encode(await readlink(full));
        out[i] = { path: f.path, blob: blobId(target), bytes: target.byteLength, tracked: f.tracked, kind: 'other' };
        continue;
      }
      const content = override ?? new Uint8Array(await readFile(full));
      out[i] = await parseFileCached(f.path, content, f.tracked, () => opts.onParse?.(f.path));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, opts.concurrency ?? 16) }, worker));

  const head = await headOf(dir);
  return { version: PARSE_VERSION, ...(head ? { head } : {}), files: out };
}

async function headOf(dir: string): Promise<string | undefined> {
  const repo = new GitRepo(dir);
  try {
    return await repo.resolveRef('HEAD');
  } finally {
    repo.close();
  }
}

/** Files whose content differs between commits `from` and `to` of the repository at `dir`. */
export async function changedFiles(dir: string, from: string, to: string): Promise<ChangedFiles> {
  const repo = new GitRepo(dir);
  try {
    const [a, b] = await Promise.all([repo.resolveRef(from), repo.resolveRef(to)]);
    if (!a) throw new Error(`not a commit: ${from}`);
    if (!b) throw new Error(`not a commit: ${to}`);
    const status = { A: 'added', M: 'modified', D: 'deleted' } as const;
    const files = (await repo.changedPaths(a, b)).map(c => ({ path: c.path, status: status[c.status] }));
    return { from: a, to: b, files };
  } finally {
    repo.close();
  }
}
