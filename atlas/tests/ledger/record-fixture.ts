// The fixture of the `record new` tests (koine/0.3/A03/T00 batch 1): record.test.ts, and record-readback-extractor.test.ts,
// which holds the cases that run the extractor (a file of its own so that the two run in different unit-test shards;
// README, Unit test shards). koine is an invented repository (tests/lib/temp-repo.ts) that holds the live metadata.md and
// the four templates the command reads; the ledger agent is the real one over the in-memory server of agent-fixture.ts,
// asked in-process as in write.test.ts. The readback is injected, or with `real` the tool's own (readback.ts) with the
// extractor's run without the record taken once per state of the invented koine (`Setup.extract`).

import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Agent, type AgentDeps, type Answer } from '../../ledger/agent/agent.ts';
import type { MainPages } from '../../ledger/agent/koine-main.ts';
import { Store } from '../../ledger/agent/store.ts';
import type { PlanAt } from '../../ledger/plan.ts';
import { AgentUnreachable, NoAnswer } from '../../ledger/write/client.ts';
import type { Local } from '../../ledger/write/local.ts';
import { run } from '../../ledger/write/main.ts';
import { extract, readback, type Extract, type Readback } from '../../ledger/write/readback.ts';
import type { Kind } from '../../ledger/write/record.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { commitFiles, git, initRepo } from '../lib/temp-repo.ts';
import { FakeServer, samplePlan, sampleEffectivity, spec } from './agent-fixture.ts';

export const T = 'koine/0.3/A03/T01';
export const NOW = '2026-12-07T20:00:00Z';
/** NOW's day in America/Los_Angeles. */
export const DAY = '2026-12-07';
export const REVIEW = `round=1,role=review,commit=koine@abcdef12,verdict=pass,sha256=${'a'.repeat(64)}`;
const live = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
/** What the command reads of koine: the live metadata.md and the four templates (RECORD_KINDS; compared in record.test.ts). */
export const PAGES: Record<string, string> = { 'docs/governance/metadata.md': live('docs/governance/metadata.md') };
for (const t of ['templates/task-start.md', 'templates/batch-record.md', 'templates/plan-change-record.md', 'templates/single-record.md']) PAGES[t] = live(t);
/** A record merged into main. */
export const MERGED = `progress/history/koine/${DAY}-a03-t01-batch1.md`;
/** koine's plan with T, for the extractor's reading of a record of it (the readback). */
export const PLAN = ['# koine 0.3', '', '| ID | 名称 | 退出 |', '| --- | --- | --- |', '| koine/0.3/A03 | 甲 | 全部 COMPLETE |', '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', `| ${T} | 甲 | — | D1–D4 | — | 2 个 PR |`, ''].join('\n');

const dirs: string[] = [];
/** The invented repositories' directories made since the last call, removed (each test file's afterEach). */
export function removeDirs(): void {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}

export interface Setup {
  root: string; w: string; koine: string; server: FakeServer; agent: Agent; deps: AgentDeps; local: Local;
  /** What the injected readback was given, and what it answers. */
  reads: Map<string, string>[]; answer: Readback;
  /** The environment of the tool's readback on the invented koine: no component repository, no parse cache. */
  env: NodeJS.ProcessEnv;
  /** readback.ts's run of the extractor, the run without the record shared (`sharedBaseline`). */
  extract: Extract;
  /** The runs without the record that ran (not given again). */
  baselines: number;
}

/**
 * readback.ts's run of the extractor, but the run without the record (no overlay) taken once while the invented koine
 * stays as it was: what that run reads (the files of the working tree, the index, the commits, the refs and the
 * repository's configuration) is the same when HEAD, every ref and the configuration are and the worktree is clean
 * (`git status` lists nothing, ignored files too), so its diagnostics are. A worktree with changes runs again each
 * time. The run with the record runs each time.
 */
function sharedBaseline(s: Pick<Setup, 'baselines'>): Extract {
  let kept: { state: string; diagnostics: Promise<Awaited<ReturnType<Extract>>> } | undefined;
  return async (koine, env, overlay) => {
    if (overlay) return extract(koine, env, overlay);
    const clean = git(koine, 'status', '--porcelain', '--untracked-files=all', '--ignored') === '';
    const state = clean ? [git(koine, 'rev-parse', 'HEAD', '--symbolic-full-name', 'HEAD'), git(koine, 'for-each-ref', '--format=%(refname) %(objectname)'),
      git(koine, 'config', '--local', '--list')].join('\n') : undefined;
    if (state === undefined || kept?.state !== state) {
      s.baselines++;
      const diagnostics = extract(koine, env);
      if (state === undefined) return diagnostics;
      kept = { state, diagnostics };
    }
    return kept.diagnostics;
  };
}

/**
 * koine (an invented repository at a worktree of koine: `dir` under the worktrees, a worktree of koine's own by default,
 * `koine/krepi-…` one of krepi's), the agent over the in-memory server, and the checkout's reading.
 */
export function setup(o: { state?: LedgerState | null; dir?: string } = {}): Setup {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'rn-')));
  dirs.push(root);
  const w = path.join(root, 'w');
  const koine = path.join(w, o.dir ?? 'koine/0.3-a03-t01-b9');
  for (const d of ['kalyx/f04-t00', '../repos/koine']) mkdirSync(path.join(w, d), { recursive: true });
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  commitFiles(koine, { ...PAGES, [MERGED]: `---\nkind: batch\ntask: ${T}\n---\n\n# b\n` }, 'pages');
  git(koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const rows: Record<string, LedgerState> = o.state === null ? {} : { koine: o.state ?? '台账' };
  const server = new FakeServer();
  let t = 0;
  let id = 0;
  const deps: AgentDeps = {
    spec, store: new Store(path.join(root, 'state')), server, key: generateKeyPairSync('ed25519').privateKey, worktrees: w,
    plan: samplePlan({ slots: [T], complete: [T], merged: [T], defined: [T] }),
    effectivity: sampleEffectivity(rows), now: () => `2026-12-07T11:${String(t++ % 60).padStart(2, '0')}:00Z`,
    newId: () => `record-test-${String(++id).padStart(6, '0')}`, mirrored: () => true,
  };
  const planAt: PlanAt = { commit: 'a'.repeat(40), current: new Map([['koine', '0.3']]), stages: [] };
  const local: Local = {
    pages: { spec, effectivity: new Map(Object.entries(rows)), stages: new Map([['koine', '0.3']]), plan: planAt } as unknown as MainPages,
    events: server.events,
  };
  const s: Setup = {
    root, w, koine, server, agent: new Agent(deps), deps, local, reads: [], answer: { ran: true, errors: [], warnings: [], ms: 7, runs: [7], baseline: false },
    env: { ...process.env, CASXI_REPOS: path.join(root, 'no-repos'), ATLAS_CACHE: 'off' }, extract, baselines: 0,
  };
  s.extract = sharedBaseline(s);
  return s;
}

export interface Ran { code: number; out: string[]; err: string[]; text: string }

/**
 * The tool in-process from `o.cwd` (default the koine worktree), the agent asked in-process, the readback injected (`real`:
 * readback.ts's on the invented koine, with `Setup.extract`).
 */
export async function tool(s: Setup, argv: string[], o: { cwd?: string; unreachable?: boolean; singleFrom?: string; now?: string; real?: boolean; submit?: 'unreachable' | 'taken' | 'dropped' | ((a: Answer) => Answer) } = {}): Promise<Ran> {
  const out: string[] = [];
  const err: string[] = [];
  const cwd = o.cwd ?? s.koine;
  const code = await run({
    argv: [...argv, '--koine', s.koine, '--worktrees', s.w], cwd, now: () => o.now ?? NOW, out: l => out.push(l), err: l => err.push(l),
    env: { ATLAS_SESSION_LABEL: 'calculator-12', ATLAS_LEDGER_SOCKET: path.join(s.root, 'sock'), ATLAS_LEDGER_AGENT_USER: '4242' },
    local: async () => s.local,
    ask: async (_o, request) => {
      if (o.unreachable) throw new AgentUnreachable('connect ENOENT (test)');
      // The agent answers the preview, not the write (or the write's answer changed).
      if (o.submit === 'unreachable' && request.op === 'submit') throw new AgentUnreachable('connect ECONNRESET (test)');
      // The write sent and not answered (client.ts NoAnswer), taken by the agent or not (koine/0.3/A05/T08).
      if (request.op === 'submit' && (o.submit === 'taken' || o.submit === 'dropped')) {
        if (o.submit === 'taken') await s.agent.handle(request, realpathSync(cwd));
        throw new NoAnswer('the ledger agent did not answer within 60 s (test)', request);
      }
      const a = await s.agent.handle(request, realpathSync(cwd));
      return typeof o.submit === 'function' && request.op === 'submit' ? o.submit(a) : a;
    },
    readPeer: () => () => ({ uid: 4242, gid: 20, pid: 1 }),
    readback: o.real ? (k, files) => readback(k, files, s.env, s.extract) : async (_k, files) => {
      s.reads.push(new Map(files));
      return s.answer;
    },
    ...(o.singleFrom ? { singleFrom: o.singleFrom } : {}),
  });
  return { code, out, err, text: [...out, ...err].join('\n') };
}

export const status = (s: Setup) => git(s.koine, 'status', '--porcelain');

/** Each kind with the keys it must have (metadata.md's kind table and key tables) and its file name. */
export const SAMPLES: Record<Kind, { argv: string[]; file: string; title: string }> = {
  start: { argv: [T, '--baseline', 'koine@abcdef12', '--context', 'docs/governance/metadata.md', '--batches', '1=D1,D2', '--batches', '2=D3,D4'], file: `${DAY}-a03-t01-start.md`, title: `开工记录：${T}` },
  batch: { argv: [T, '--batch', '2', '--criteria-checked', 'D1,D2,D3', '--budget-used', '2', '--reviews', REVIEW], file: `${DAY}-a03-t01-batch2.md`, title: `批次记录：${T} 批 2` },
  close: { argv: [T, '--batch', '3', '--criteria-checked', 'D4', '--result', 'PASS', '--budget-used', '3', '--reviews', REVIEW], file: `${DAY}-a03-t01-close.md`, title: `关闭记录：${T}` },
  stop: { argv: [T, '--batch', '3', '--criteria-unchecked', '2'], file: `${DAY}-a03-t01-stop.md`, title: `停止记录：${T} 批 3` },
  decision: { argv: [T, '--batch', '3', '--criteria-unchecked', '1', '--adrs', 'ADR-0083'], file: `${DAY}-a03-t01-decision.md`, title: `决策记录：${T} 批 3` },
  'plan-change': { argv: ['--title', 'A03 拆分', '--slug', 'a03-split', '--tasks', T], file: `${DAY}-a03-split-plan-change.md`, title: '计划变更记录：A03 拆分' },
  single: { argv: [T, '--freeze', '--baseline', 'koine@abcdef12'], file: `${DAY}-a03-t01-single.md`, title: `单份记录：${T}` },
};
