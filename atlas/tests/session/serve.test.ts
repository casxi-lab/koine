// The resident generator (extractor/serve.ts; koine/0.4/A00/T02) on an invented koine: an answer for each request, in turn,
// with the bundle one run of the extractor gives; what it refuses and what fails; and that it ends with its input.

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { bundleHashes } from '../../ci/incremental.ts';
import { serve, type Answer, type Done } from '../../extractor/serve.ts';
import type { Core } from '../../shared/model.ts';
import { commitFiles, tempDir } from '../lib/temp-repo.ts';
import { oneRun, RUN_ENV, smallKoine } from './small-koine.ts';

const LIMIT = { timeout: 300_000 };
const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const tmp = tempDir('serve');
const koine = join(tmp.dir, 'repos', 'casxi-build');
const env: NodeJS.ProcessEnv = { ...process.env, ...RUN_ENV, CASXI_REPOS: join(tmp.dir, 'repos') };
const at = (name: string) => join(tmp.dir, name, 'data');

beforeAll(() => smallKoine(koine));
afterAll(() => tmp.remove());

/** A server in this process, its log kept: `ask` gives the answer to a line. */
function start() {
  const input = new PassThrough(), output = new PassThrough(), log: string[] = [];
  const said = vi.spyOn(console, 'error').mockImplementation((...x: unknown[]) => { log.push(x.join(' ')); });
  const ended = serve(input, output, undefined, env).finally(() => said.mockRestore());
  const answers = createInterface({ input: output })[Symbol.asyncIterator]();
  const ask = async (line: string): Promise<Answer> => {
    input.write(`${line}\n`);
    return JSON.parse((await answers.next()).value as string) as Answer;
  };
  return { input, ended, log, ask };
}

describe('the resident generator', () => {
  it('writes the bundle of one run for each request, and goes on from the last', LIMIT, async () => {
    const s = start();
    const bundle = async (request: object): Promise<Done> => {
      const a = await s.ask(JSON.stringify({ out: at('next'), ...request }));
      expect(a).toMatchObject({ ok: true, errors: [] });
      return a as Done;
    };
    const first = await bundle({});
    expect([first.mode, first.cause, first.leaves.doc.reused, first.rest]).toEqual(['full', 'start', 0, undefined]);
    expect(first.ms > 0 && first.write > 0 && first.memory.rss > 0).toBe(true);
    const single = await oneRun(at('single'), env);
    expect(single.code).toBe(0);
    expect(await bundleHashes(at('next'))).toEqual(single.files);
    // The bundle is moved to its place; the next one links to the files there that hold the same.
    renameSync(join(tmp.dir, 'next'), join(tmp.dir, 'place'));
    commitFiles(koine, { 'docs/a.md': '# A\n\n另一句话。\n' }, 'second');
    const second = await bundle({ last: at('place') });
    // The pusher's limit at rest goes by the heap and what is outside it (deploy/atlas_pusher/resident.py `weigh`).
    expect([second.mode, second.leaves.doc.read, second.rest && second.rest.heap > 0 && second.rest.external > 0]).toEqual(['incremental', 1, true]);
    expect(await bundleHashes(at('next'))).toEqual((await oneRun(at('twice'), env)).files);
    const shared = [...single.files.keys()].filter(f => f.startsWith('docs/') && statSync(join(at('next'), f), { throwIfNoEntry: false })?.ino === statSync(join(at('place'), f)).ino);
    expect(shared.length).toBeGreaterThan(0);

    // The review's result: one that does not read is refused, and nothing is lost by it; one that does is in the bundle.
    const review = join(tmp.dir, 'review.json');
    expect(await s.ask(JSON.stringify({ out: at('refused'), review }))).toMatchObject({ ok: false, refused: true, error: expect.stringContaining('review.json') as string });
    writeFileSync(review, JSON.stringify({ main: 'a'.repeat(40), ledger: null, diagnostics: [{ level: 'error', code: 'ledger-reconcile-mismatch', message: 'm' }] }));
    const third = await bundle({ review });
    expect(third.mode).toBe('incremental');
    expect((JSON.parse(readFileSync(join(at('next'), 'core.json'), 'utf8')) as Core).diagnostics.map(d => d.code)).toContain('ledger-reconcile-mismatch');

    // A request that is none, and a run that fails: answered, and the next one is served.
    expect(await s.ask('{')).toMatchObject({ ok: false, error: expect.any(String) as string });
    expect(await s.ask('{}')).toEqual({ ok: false, error: 'a request names the directory `out`', detail: expect.any(String) as string });
    const failed = await s.ask(JSON.stringify({ out: join(tmp.dir, 'elsewhere') }));
    expect(failed).toMatchObject({ ok: false, error: expect.stringContaining('the bundle directory must be named data') as string });
    expect(failed).not.toHaveProperty('refused');
    // An error of the repository comes with its bundle.
    commitFiles(koine, { 'docs/a.md': '# A\n\n见 [没有](none.md)。\n' }, 'a link to nothing');
    const wrong = await s.ask(JSON.stringify({ out: at('next') })) as Done;
    expect([wrong.ok, wrong.errors.length > 0, wrong.errors.every(e => e.startsWith('error: '))]).toEqual([true, true, true]);
    expect((await oneRun(at('wrong'), env)).code).toBe(1);

    s.input.end();
    await s.ended;
    expect(s.log.some(l => l.includes('incremental in '))).toBe(true);
    expect(s.log.some(l => l.includes('at rest: '))).toBe(true);
  });

  it('ends with its input, a run being made included', LIMIT, async () => {
    const child = spawn(join(ATLAS, 'node_modules', '.bin', 'tsx'), ['extractor/serve.ts'], { cwd: ATLAS, env, stdio: ['pipe', 'pipe', 'ignore'] });
    let out = '';
    child.stdout.on('data', (b: Buffer) => { out += b.toString(); });
    child.stdin.end(`${JSON.stringify({ out: at('never') })}\n`);
    const [code] = await once(child, 'close') as [number | null];
    expect([code, out]).toEqual([0, '']);
  });
});
