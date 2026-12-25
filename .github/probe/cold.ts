// koine/0.4/A00/T02 的探测（不合并）：一个会话逐步读 main 的最近几次合并，隔着一种干扰，记下各段用时与每次更新问了 git 什么。
// 用法：tsx ci/cold.ts <rev> <steps> <warm|cold> <占 CPU 的进程数> <out>；CASXI_REPOS 同 incremental。复制进 atlas/ci/ 再跑。
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ledgerPin } from '../diff/ledger.ts';
import { BUILD } from '../extractor/lib/context.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { repoDir } from '../extractor/lib/repos.ts';
import { reportLines, Session } from '../extractor/session.ts';
import { laTime } from '../extractor/timeline.ts';
import { lastMerges } from './incremental.ts';

const [rev, steps, mode, burners, out] = process.argv.slice(2);
const burning: ChildProcess[] = [];
mkdirSync(out, { recursive: true });
interface Ask { kind: string; what: string; repo: string; from: number; to: number; stack?: string }
let asks: Ask[] = [], zero = 0;
const proto = GitRepo.prototype as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>;
const watch = (name: string, what: (...a: unknown[]) => string, stack: boolean) => {
  const was = proto[name];
  proto[name] = function (this: GitRepo, ...a: unknown[]) {
    const ask: Ask = { kind: name, what: what(...a), repo: this.key, from: performance.now() - zero, to: -1 };
    if (stack) ask.stack = (new Error().stack ?? '').split('\n').slice(2).filter(l => !l.includes('lib/git.ts')).slice(0, 5).map(l => l.trim().replace(/\(?file:.*\/atlas\//, '')).join(' < ');
    asks.push(ask);
    const p = was.apply(this, a);
    void p.then(() => { ask.to = performance.now() - zero; }, () => { ask.to = performance.now() - zero; });
    return p;
  };
};
Error.stackTraceLimit = 40;
watch('run', a => (a as string[]).join(' ').slice(0, 200), true);
watch('lookup', s => String(s), false);
watch('readObject', s => String(s), false);

const disk = () => Number(/^pgpgin (\d+)/m.exec(readFileSync('/proc/vmstat', 'utf8'))![1]) / 1024;
const env = process.env;
const koine = new GitRepo(repoDir(BUILD, env), BUILD);
const merges = await lastMerges(koine, (await koine.resolveRef(rev))!, Number(steps));
const session = new Session();
const side = (commit: string) => ({ kind: 'rev' as const, rev: commit, label: `rev=${commit}` });
for (const [i, commit] of merges.entries()) {
  const ledger = (await ledgerPin(side(commit), side(commit), env))?.sha;
  // The children of the readers are ended by the session itself after each run.
  if (i > 0 && mode === 'cold') execFileSync('sudo', ['sh', '-c', 'sync; echo 3 > /proc/sys/vm/drop_caches']);
  // The other work of the machine, from the second reading on.
  if (i === 1) for (let b = 0; b < Number(burners); b++) burning.push(spawn('sh', ['-c', 'while :; do :; done'], { stdio: 'ignore' }));
  asks = [];
  zero = performance.now();
  const before = disk();
  const generatedAt = laTime(Math.floor(Date.now() / 1000));
  const result = await session.run({ revs: { [BUILD]: commit }, env: { ...env, ...(ledger ? { ATLAS_LEDGER_REF: ledger } : {}) }, generatedAt });
  const read = disk() - before;
  const t = performance.now();
  const dir = join(out, `bundle-${i % 2}`, 'data');
  execFileSync('rm', ['-rf', dir]);
  mkdirSync(dir, { recursive: true });
  await session.write(dir, result, generatedAt);
  const lines = [...reportLines(result.report), `  write ${(performance.now() - t).toFixed(0)} ms`, `  disk ${read.toFixed(0)} MB`];
  await session.rest();
  writeFileSync(join(out, `${String(i + 1).padStart(2, '0')}.log`), lines.join('\n') + '\n');
  writeFileSync(join(out, `${String(i + 1).padStart(2, '0')}.asks.jsonl`), asks.map(a => JSON.stringify(a)).join('\n') + '\n');
  const at = (l: string) => (result.report.timings.find(([n]) => n === l)?.[1] ?? 0) / 1000;
  const n = (k: string) => asks.filter(a => a.kind === k).length;
  console.log([i + 1, commit.slice(0, 9), result.report.mode, (result.report.ms / 1000).toFixed(1), ...result.report.timings.map(([l, ms]) => `${l.split(' ')[0]}=${(ms / 1000).toFixed(1)}`), `records=${at('records').toFixed(1)}`, `disk=${read.toFixed(0)}MB`, `run=${n('run')}`, `lookup=${n('lookup')}`, `readObject=${n('readObject')}`].join('\t'));
}
for (const b of burning) b.kill('SIGKILL');
session.close();
koine.close();
execFileSync('rm', ['-rf', join(out, 'bundle-0'), join(out, 'bundle-1')]);
