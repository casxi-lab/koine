// The process that starts the git commands of a session (extractor/lib/git-child.ts; koine/0.4/A00/T02): a command gives
// what it gives when it is started here, its errors included, many at a time; and when that process ends, a command that
// waits for it is run here.

import { execFileSync } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GitChild } from '../../extractor/lib/git-child.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir } from './temp-repo.ts';

const tmp = tempDir('git-child');
const dir = `${tmp.dir}/repo`;
beforeAll(() => {
  initRepo(dir, 'https://github.com/casxi-lab/koine.git');
  commitFiles(dir, { 'a.md': '# 甲\n', 'b.md': 'x\n'.repeat(50_000) }, 'first');
});
afterAll(() => tmp.remove());

describe('GitChild', () => {
  it('gives the output, the errors and the exit code of each command, whatever runs beside it', async () => {
    const child = new GitChild(GIT_ENV);
    const commands: [args: string[], input?: string][] = [
      [['show', 'HEAD:a.md']], [['show', 'HEAD:b.md']], [['cat-file', '--batch-check'], 'HEAD:a.md\nHEAD:none\n'], [['log', '--format=%s']], [['rev-parse', '--verify', 'none']], [['hash-object', '--stdin'], ''],
    ];
    const got = await Promise.all(commands.map(([args, input]) => child.run(dir, args, input)));
    for (const [i, [args, input]] of commands.entries()) {
      const { code, out, err } = got[i]!;
      if (args[0] === 'rev-parse') expect([code, out.length, err.toString('utf8')]).toEqual([128, 0, 'fatal: Needed a single revision\n']);
      else expect([code, out.toString('utf8'), err.length]).toEqual([0, execFileSync('git', args, { cwd: dir, env: GIT_ENV, input: input ?? '', encoding: 'utf8' }), 0]);
    }
    expect(await child.run(`${dir}/none`, ['log'])).toMatchObject({ code: null });
  });

  it('answers nothing when its process ends first, and starts another for the next command', async () => {
    const child = new GitChild(GIT_ENV);
    const waiting = child.run(dir, ['cat-file', '--batch-check'], 'HEAD\n');
    (child as unknown as { child: { kill(signal: string): void } }).child.kill('SIGKILL');
    expect(await waiting).toBeUndefined();
    expect((await child.run(dir, ['log', '--format=%s']))?.out.toString('utf8')).toBe('first\n');
  });
});

describe('a reader that keeps', () => {
  it('gives the answers and the errors of one that does not', async () => {
    const kept = new GitRepo(dir, 'koine').keep(), plain = new GitRepo(dir, 'koine');
    for (const args of [['log', '--format=%H'], ['ls-tree', '-r', 'HEAD']]) expect(await kept.run(args)).toBe(await plain.run(args));
    const failure = async (r: GitRepo) => r.run(['rev-parse', '--verify', 'none']).then(() => 'none', (e: Error) => [e.constructor.name, e.message]);
    expect(await failure(kept)).toEqual(await failure(plain));
    expect(await kept.resolveRef('main')).toBe(git(dir, 'rev-parse', 'HEAD').trim());
  });
});
