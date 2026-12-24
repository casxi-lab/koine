// DD-194 as OD-D254 reads it (sources/front-matter.ts committedTrees): the paths of this repository in a
// document's artifacts, basis and context are judged at the first-parent commit that last changed one of
// these three keys, or that added the document; a change of other keys does not move that commit, a rename
// is followed back to the old path, and in a working tree three keys that differ from HEAD's are judged
// there. An invented koine (tests/lib/temp-repo.ts), read at its head, as a working tree and as the working
// tree of a branch that merged main in.

import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Diagnostic } from '../../shared/model.ts';
import { createContext } from '../../extractor/lib/context.ts';
import { extractFrontMatter } from '../../extractor/sources/front-matter.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { commitFiles, git, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';
import { adr, PLAN } from './front-matter-harness.ts';

const tmp = tempDir('front-matter-history');
const root = join(tmp.dir, 'repos');
const build = join(root, 'casxi-build');
let cacheBefore: string | undefined;

const H = 'progress/history/maintenance';
/** A maintenance record dated 2026-11-20 with `keys` in its front matter. */
const maintenance = (keys: string) => `---\nkind: maintenance\ndate: 2026-11-20\n${keys}---\n\n# 维护\n`;
const START = 'progress/history/krepi/2026-11-20-f00-t01-start.md';
const start = (extra = '') => `---\nkind: start\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbaseline: [krepi@1234567]\n${extra}context: [docs/six.md]\n---\n\n# 开工记录\n`;
const ADR = 'docs/decisions/0001-first.md';
const adrWith = (status: string, basis: string) => adr(`kind: adr\ndate: 2026-11-20\nstatus: ${status}\nprojects: [krepi]\nbasis: [${basis}]\n`, 1);

/** The path diagnostics (front-matter-path, record-context) of a read (of the working tree `worktree`), as "path: message after the path". */
async function pathErrors(worktree?: string): Promise<string[]> {
  const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: root }, ...(worktree !== undefined ? { worktree } : {}) });
  try {
    const part = await extractFrontMatter(opened.ctx!);
    return part.diagnostics.filter((d: Diagnostic) => d.code === 'front-matter-path' || d.code === 'record-context')
      .map(d => `${d.src?.path}: ${d.message.slice(d.message.indexOf(': ') + 2)}`).sort();
  } finally {
    opened.close();
  }
}

let atHead: string[] = [];

beforeAll(async () => {
  cacheBefore = process.env.ATLAS_CACHE;
  process.env.ATLAS_CACHE = 'off';
  initRepo(build, 'https://github.com/casxi-lab/koine.git');
  commitFiles(build, {
    'docs/governance/metadata.md': SPEC_PAGE_TEXT, 'plans/krepi-0.1.md': PLAN,
    'docs/a.md': '# a\n', 'docs/one.md': '# one\n', 'docs/three.md': '# three\n', 'docs/four.md': '# four\n',
    'docs/five.md': '# five\n', 'docs/six.md': '# six\n', 'docs/seven.md': '# seven\n',
  }, 'files');
  commitFiles(build, {
    // 1. Added and never changed; its file is deleted later.
    [`${H}/2026-11-20-one.md`]: maintenance('artifacts: [docs/one.md]\n'),
    // 2. The reviewer's case: a path added to the key after its file was added.
    [`${H}/2026-11-20-two.md`]: maintenance('artifacts: [docs/a.md]\n'),
    // 3. The ADR's basis: its file is deleted, then the ADR's status changes (another key).
    [ADR]: adrWith('accepted', 'docs/three.md'),
    // 4. A record renamed into the archive after its file was deleted.
    [`${H}/2026-11-20-four.md`]: maintenance('artifacts: [docs/four.md]\n'),
    // 5. A record whose artifacts change after its file was deleted.
    [`${H}/2026-11-20-five.md`]: maintenance('artifacts: [docs/five.md]\n'),
    // 6. A start record whose other keys are backfilled after the context file was deleted.
    [START]: start(),
    // 7. A record for the working tree.
    [`${H}/2026-11-20-seven.md`]: maintenance('artifacts: [docs/seven.md]\n'),
  }, 'records');
  commitFiles(build, { 'docs/two.md': '# two\n' }, 'two');
  commitFiles(build, { [`${H}/2026-11-20-two.md`]: maintenance('artifacts: [docs/a.md, docs/two.md]\n') }, 'two listed');
  for (const f of ['one', 'three', 'four', 'five', 'six', 'seven']) rmSync(join(build, `docs/${f}.md`));
  commitFiles(build, {}, 'files deleted');
  commitFiles(build, {
    [ADR]: adrWith('superseded', 'docs/three.md'),
    [`${H}/2026-11-20-five.md`]: maintenance('artifacts: [docs/five.md, docs/a.md]\n'),
    [START]: start('denominators: {D1: 3}\n'),
  }, 'other keys and five');
  mkdirSync(join(build, 'archive', H), { recursive: true });
  renameSync(join(build, H, '2026-11-20-four.md'), join(build, 'archive', H, '2026-11-20-four.md'));
  git(build, 'add', '--all');
  commitFiles(build, {}, 'four archived');
  git(build, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  atHead = await pathErrors();
}, 60_000);

afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
  tmp.remove();
});

describe('the commit the paths of a document are judged at (DD-194, OD-D254)', () => {
  it('a document added and never changed: its adding commit, so a file deleted later is no error', () => {
    expect(atHead.filter(e => e.includes('one.md'))).toEqual([]);
  });

  it('a path added to the key later: the commit that added it, where the file exists', () => {
    expect(atHead.filter(e => e.includes('two.md'))).toEqual([]);
  });

  it('a change of other keys does not move the commit: an ADR\'s status, a start record\'s backfilled key', () => {
    expect(atHead.filter(e => e.startsWith(ADR) || e.startsWith(START))).toEqual([]);
  });

  it('a rename into the archive is followed back to the old path', () => {
    expect(atHead.filter(e => e.includes('four.md'))).toEqual([]);
  });

  it('the three keys changed after the file was deleted: that commit, where it is missing', () => {
    expect(atHead).toEqual([`${H}/2026-11-20-five.md: artifacts: 'docs/five.md' is neither repo@sha:path, repo:path nor an existing file of this repository`]);
  });

  it('in a working tree: three keys that differ from HEAD\'s are judged there, other changes keep the commit', async () => {
    writeFiles(build, {
      [`${H}/2026-11-20-seven.md`]: maintenance('artifacts: [docs/seven.md, docs/a.md]\n'),
      [`${H}/2026-11-20-one.md`]: maintenance('artifacts: [docs/one.md]\nadrs: [ADR-0001]\n'),
    });
    try {
      expect(await pathErrors(build)).toEqual([
        `${H}/2026-11-20-five.md: artifacts: 'docs/five.md' is neither repo@sha:path, repo:path nor an existing file of this repository`,
        `${H}/2026-11-20-seven.md: artifacts: 'docs/seven.md' is neither repo@sha:path, repo:path nor an existing file of this repository`,
      ]);
    } finally {
      git(build, 'checkout', '--quiet', '--', '.');
    }
  });

  it('on a branch that merged main in: a commit of the branch has its own files, not those main added since', async () => {
    const wt = join(tmp.dir, 'wt');
    git(build, 'worktree', 'add', '--quiet', '-b', 'work', wt, 'main');
    commitFiles(wt, { [`${H}/2026-11-20-eight.md`]: maintenance('artifacts: [docs/eight.md, docs/nine.md]\n'), 'docs/eight.md': '# eight\n' }, 'eight');
    rmSync(join(wt, 'docs/eight.md'));
    commitFiles(wt, {}, 'eight deleted');
    commitFiles(build, { 'docs/nine.md': '# nine\n' }, 'nine');
    git(build, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    git(wt, 'merge', '--quiet', '--no-ff', '-m', "Merge branch 'main' into work", 'main');
    expect(await pathErrors(wt)).toEqual([
      `${H}/2026-11-20-eight.md: artifacts: 'docs/nine.md' is neither repo@sha:path, repo:path nor an existing file of this repository`,
      `${H}/2026-11-20-five.md: artifacts: 'docs/five.md' is neither repo@sha:path, repo:path nor an existing file of this repository`,
    ]);
  });
});
